// This route takes only a ChatGPT plan access token. No API-key fallback or automatic retries.
const descriptions={
  limit:'已达到 ChatGPT 套餐或此应用的用量上限。请到 ChatGPT 的用量设置中查看。',
  auth:'ChatGPT 授权无效或已过期。请检查账号并重新授权。',
  denied:'当前 ChatGPT 账号、工作区或地区不允许此次请求。请检查套餐使用权限。',
  temporary:'ChatGPT 暂时无法完成请求。请稍后继续。',
  unsupported:'当前模型或套餐不支持这份请求。请在套餐里换一个可用模型，或只查看基础年报。'
}
class PlanError extends Error {
  constructor(code,message=descriptions[code],status){
    super(message)
    this.code=code
    if(Number.isInteger(status))this.status=status
  }
}
function failure(status,code){
  let kind='temporary'
  switch(code){
    case 'subscription_sharing_usage_limit_exceeded':kind='limit';break
    case 'subscription_sharing_usage_unavailable':
    case 'subscription_sharing_user_unavailable':kind='temporary';break
    case 'subscription_sharing_user_not_eligible':
    case 'chatpass_v2_scope_not_authorized':
    case 'chatpass_v2_invalid_authorization_context':kind='denied';break
    case 'subscription_sharing_invalid_user':
    case 'invalid_token':
    case 'token_expired':kind='auth';break
    case 'subscription_sharing_unsupported_capability':
    case 'subscription_sharing_route_not_supported':
    case 'model_not_found':kind='unsupported';break
    default:
      if(status===401)kind='auth'
      else if(status===403)kind='denied'
      else if(status===429)kind='limit'
      else if([400,404,422].includes(status))kind='unsupported'
  }
  return new PlanError(kind,undefined,status)
}
export async function planFailure(response){
  // Admission failures may contain free text or arbitrary HTML. Do not surface the body.
  let body
  try{body=await response.json()}catch{}
  return failure(response.status,body?.error?.code??body?.code)
}
const interrupted=()=>new PlanError('temporary','没有收到完整的 ChatGPT 结果，本批已暂停。')
const refused=()=>new PlanError('denied','ChatGPT 未能处理本批内容。请检查所选范围。')

async function readEvents(response,signal){
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let pending='',data=[],eventName='',bytes=0,output=''
  // Event boundaries, UTF-8 code points and CRLF may all be split between chunks.
  for await(const chunk of response.body){
    signal?.throwIfAborted()
    bytes+=chunk.byteLength
    if(bytes>4*1024*1024)throw interrupted()
    pending+=decoder.decode(chunk,{stream:true})
    const lines=pending.split(/\r?\n/)
    pending=lines.pop()
    for(const line of lines){
      if(line.startsWith('data:'))data.push(line.slice(5).replace(/^ /,''))
      else if(line.startsWith('event:'))eventName=line.slice(6).trim()
      if(line!=='')continue
      const payload=data.join('\n'),name=eventName
      data=[];eventName=''
      if(!payload)continue
      if(payload==='[DONE]')throw interrupted()
      const event=JSON.parse(payload)
      const result=event.response
      const type=event.type||name
      if(type==='response.failed'||type==='error'||result?.error){
        throw failure(undefined,result?.error?.code??event.error?.code??event.code)
      }
      if(type==='response.incomplete'||type==='response.cancelled')throw interrupted()
      if(type==='response.refusal.delta'||type==='response.refusal.done')throw refused()
      if(type==='response.output_text.delta'&&typeof event.delta==='string')output+=event.delta
      if(type!=='response.completed')continue
      if(result?.status&&result.status!=='completed')throw interrupted()
      const content=(result?.output||[]).flatMap(item=>item.content||[])
      if(content.some(c=>c.type==='refusal'))throw refused()
      const final=content.filter(c=>c.type==='output_text').map(c=>c.text).join('')
      if(!final&&!output)throw interrupted()
      return final||output
    }
  }
  throw interrupted()
}

export async function streamPlan(body,accessToken,signal,request=fetch){
  if(typeof accessToken!=='string'||!accessToken.trim())throw new PlanError('auth')
  if(typeof body.model!=='string'||!body.model.trim())throw new PlanError('unsupported')
  try{
    signal?.throwIfAborted()
    const response=await request('https://api.openai.com/v1/responses',{
      method:'POST',redirect:'error',signal,body:JSON.stringify(body),
      headers:{'Content-Type':'application/json',Accept:'text/event-stream',Authorization:'Bearer '+accessToken}
    })
    if(!response.ok)throw await planFailure(response)
    return await readEvents(response,signal)
  }catch(error){
    if(signal?.aborted)throw new DOMException('已取消本批分析。','AbortError')
    if(error instanceof PlanError)throw error
    // Never include raw fetch/decoder messages, model text, or authorization details.
    throw interrupted()
  }
}

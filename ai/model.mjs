// Optional development adapters. Not part of the account-only distribution.
import {requestFor,decodeReport,analyze as analyzePlan} from './plan-model.mjs'
export {planFailure} from './stream.mjs'
export async function analyze({stage,rows,retry=false,angle='story'},config,signal,request=fetch){
  if(config.provider==='chatgpt')return analyzePlan({stage,rows,angle},config,signal,request)
  const cloud=config.provider==='openai'
  const spec=requestFor(stage,rows,angle,cloud)
  const {final,schema,instructions,input}=spec
  const body=cloud?{
    model:config.model,store:false,instructions,input,
    text:{format:{type:'json_schema',name:'echo_report',schema,strict:true}}
  }:{
    model:config.model,stream:false,think:false,keep_alive:'3m',format:schema,
    options:{num_ctx:16384,num_predict:final?1700:850,temperature:retry?0.22:angle==='growth'?0.12:0,seed:retry?Math.floor(Math.random()*100000):79},
    messages:[{role:'system',content:instructions},{role:'user',content:input}]
  }
  const headers={'Content-Type':'application/json'}
  if(cloud)headers.Authorization='Bearer '+config.key
  const url=cloud?'https://api.openai.com/v1/responses':config.url+'/api/chat'
  const r=await request(url,{method:'POST',redirect:'error',headers,signal,body:JSON.stringify(body)})
  if(!r.ok)throw Error((cloud?'OpenAI API':'本机模型')+' 返回 '+r.status+'。'+(cloud?'请检查模型名、调用权限和额度。':'请检查 Ollama 服务与本机 qwen3:4b。'))
  const data=await r.json()
  if(cloud ? data.status!=='completed':(!data.done||data.done_reason==='length'||data.prompt_eval_count>=16380))throw Error('模型没有读完或输出不完整，请重试。')
  const output=cloud?data.output?.flatMap(it=>it.content||[]).find(it=>it.type==='output_text')?.text:data.message?.content
  return decodeReport(output,spec)
}

import {randomBytes} from 'node:crypto'
import {createAccounts} from './account.mjs'
import {analyze} from './plan-model.mjs'

const results={
  connected:['ChatGPT 已连接','请切回「回声录」原标签页，选择模型并试读。还没有发送任何聊天记录。'],
  permission:['还没有套餐权限','已验证登录。请切回「回声录」原标签页，检查套餐权限。'],
  failed:['连接未完成','请切回「回声录」原标签页查看原因。没有启动分析。'],
  expired:['登录请求已失效','请回到刚才的年报页面，重新发起登录。']
}
function finish(result){
  const [title,body]=results[result]
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>'+title+' · 回声录</title><style>body{margin:0;color:#fff9e9;background:#204ad5;font:18px/1.7 system-ui;display:grid;place-items:center;min-height:100svh}main{max-width:24em;padding:28px}h1{font-size:1.7em;color:#ffe05b}</style>'+
    '<main>回声录　/　年度来信<h1>'+title+'</h1><p>'+body+'</p><small>可以关闭此标签页。</small></main></html>'
}
export function createPlanRoutes({origin,html,folder,request=fetch,desktop=false,native=false,voice,control,touch=()=>{}}){
  const accounts=createAccounts({origin,folder,request})
  const gc=setInterval(()=>accounts.clean(),60000)
  gc.unref()
  const pageHTML=html.replace("connect-src 'none'","connect-src 'self'")
    .replace('文件留在你的设备上','聊天什么时候会发送？')
    .replace('仅在本机分析，记录不上传','统计在本机完成，深读需你确认')
    .replace('这是独立制作的回顾工具，无需登录、密码或 API 密钥。程序仅在当前浏览器中分析所选对话，不上传文件，不连接模型，也不把报告写入浏览器存储。',
      '普通年报在浏览器内完成。登录由 OpenAI 处理，不会自动读取历史聊天。确认深读后，所选对话文字及阶段笔记会发给 OpenAI，并消耗你授权的 ChatGPT 套餐用量或可用点数。访问凭据仅留在本机服务内存中。本机保留设备标识、账号关联及掩码邮箱，方便下次连接。')
  return async function route(req,res,end){
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
    if(req.method==='GET'){
      if(req.url==='/chatgpt'){
        const token=randomBytes(32).toString('hex')
        touch()
        accounts.openPage(token)
        res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'})
        return res.end(pageHTML.replace('/*AI_SETTINGS*/null',()=>JSON.stringify({provider:'chatgpt',model:'',token,desktop,...(native?{native,voice:!!voice,neural:!!voice?.neural,systemVoice:!!voice?.system}: {})})))
      }
      if(req.url.startsWith('/auth/callback?')){
        const u=new URL(req.url,origin)
        const result=await accounts.callback(u.searchParams)
        res.writeHead(303,{Location:'/auth/end/'+result})
        return res.end()
      }
      const result=req.url.slice('/auth/end/'.length)
      if(req.url.startsWith('/auth/end/')&&Object.hasOwn(results,result)){
        res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'})
        const response=finish(result)
        return res.end(native?response.replace('原标签页','桌面版').replace('选择模型并试读','核对阅读范围和用量').replace('刚才的年报页面','回声录桌面版'):response)
      }
      return end(404,{})
    }
    if(!req.url.startsWith('/plan/'))return end(404,{})
    const p=accounts.getPage(req.headers['x-echo-token'])
    if(req.method!=='POST'||req.headers.origin!==origin||!p||req.headers['content-type']!=='application/json')return end(403,{})
    touch()
    const op=req.url.slice('/plan/'.length)
    if(native&&op==='pulse')return end(200,{ok:true})
    if(native&&voice&&op==='voice')return voice(req,res,end)
    if(desktop&&!native&&(op==='pulse'||op==='stop'))return control(op,res,end)
    if(op==='status')return end(200,accounts.status(p))
    if(op==='cancel'){accounts.cancel(p);return end(200,{ok:true})}
    if(op==='welcome'){p.welcome=false;return end(200,{ok:true})}
    if(!['begin','models','logout','analyze'].includes(op))return end(404,{})
    if(op==='logout')p.stop?.abort()
    if(p.busy&&op!=='logout')return end(429,{error:'前一项操作正在处理，请稍后继续。'})
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),420000)
    p.busy=true;p.stop=stop
    res.on('close',()=>{if(!res.writableEnded)stop.abort()})
    try{
      let length=0
      const chunks=[]
      for await(const chunk of req){
        length+=chunk.length
        if(length>24576)return end(413,{error:'本批文字过长。'})
        chunks.push(chunk)
      }
      const args=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}')
      if(op==='begin')return end(200,accounts.begin(p,args))
      if(op==='models')return end(200,await accounts.models(p))
      if(op==='logout')return end(200,await accounts.logout(p))
      const config=await accounts.forAnalysis(p,args)
      stop.signal.throwIfAborted()
      return end(200,await analyze(args,config,stop.signal,request))
    }finally{
      clearTimeout(timer)
      if(p.stop===stop){p.busy=false;p.stop=null}
    }
  }
}
export function planError(e){
  if(['auth','denied','limit','temporary','unsupported','expired','storage'].includes(e.code))return {code:e.code,error:e.message}
  if(e.constructor===Error&&/^[\u4e00-\u9fff]/.test(e.message))return {error:e.message}
  return {error:'没有收到完整结果，请检查本机服务和网络连接后再试。',code:'temporary'}
}

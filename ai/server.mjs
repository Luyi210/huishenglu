import http from 'node:http'
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { analyze } from './model.mjs'
import {createPlanRoutes,planError} from './plan-server.mjs'

const cloud=process.argv.includes('--openai')
const desktop=!cloud&&process.argv.includes('--desktop')
let activity=Date.now()
const touch=()=>{activity=Date.now()}
function control(op,res,end){
  if(!desktop)return end(404,{})
  touch()
  if(op==='stop'){
    res.once('finish',()=>setTimeout(shutdown,200))
    return end(200,{stopping:true})
  }
  return end(200,{ok:true})
}
const model=cloud?process.env.ECHO_OPENAI_MODEL:'qwen3:4b'
if(cloud&&(!model||!process.env.OPENAI_API_KEY))throw Error('必须在服务端配置 ECHO_OPENAI_MODEL 和 OPENAI_API_KEY。')
const port=Number(process.env.ECHO_PORT||37826)
const host='127.0.0.1',origin='http://'+host+':'+port
const token=randomBytes(24).toString('hex')
const localPort=Number(process.env.ECHO_TEST_OLLAMA_PORT||11589)
const config={provider:cloud?'openai':'ollama',model,url:'http://'+host+':'+localPort,key:cloud?process.env.OPENAI_API_KEY:undefined}
const publicSettings=JSON.stringify({provider:config.provider,model,token,desktop}).replaceAll('<','\\u003c')
const html=readFileSync(new URL('../年度故事.html',import.meta.url),'utf8')
const plan=cloud?null:createPlanRoutes({origin,html,desktop,control,touch})
const launchURL=origin+(plan&&process.argv.includes('--chatgpt')?'/chatgpt':'/')
const page=html
  .replace('/*DEV_ADAPTER*/null',()=>readFileSync(new URL('./private-ui.js',import.meta.url),'utf8'))
  .replace("connect-src 'none'","connect-src 'self'")
  .replace('/*AI_SETTINGS*/null',()=>publicSettings)
  .replace('文件留在你的设备上',cloud?'哪些文字会交给云端':'文件留在你的设备上')
  .replace('仅在本机分析，记录不上传',cloud?'基础统计在本机完成，云端深读需另行确认':'本机 Qwen 深读 · 不上传云端')
  .replace('程序仅在当前浏览器中分析所选对话，不上传文件，不连接模型，也不把报告写入浏览器存储。',cloud?
    '普通报告在本机处理。选择云端深读并确认后，会分批将所选对话文本交给 OpenAI API 处理，可能产生费用。':
    '普通报告在浏览器中处理。确认深读后，文本会交给此电脑上的 Ollama 模型，程序不保存聊天或报告。')
let child,starting
async function ensureModel(){
  if(cloud)return
  if(starting)return starting
  starting=(async()=>{
    if(!process.env.ECHO_TEST_OLLAMA_PORT){
      const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,OLLAMA_HOST:host+':'+localPort,OLLAMA_NO_CLOUD:'1',OLLAMA_KEEP_ALIVE:'3m',OLLAMA_NOPRUNE:'1'}
      child=spawn('ollama',['serve'],{env,stdio:'ignore'})
      let failed=false
      child.on('error',()=>{failed=true})
      await delay(500)
      if(failed||child.exitCode!==null)throw Error('无法启动专用 Ollama。请确认已安装，且端口 11589 未被占用。')
    }
    for(let i=0;i<24;i++){
      try{
        const reply=await fetch(config.url+'/api/tags',{signal:AbortSignal.timeout(1500),redirect:'error'})
        const {models}=await reply.json()
        if(!models.some(m=>m.name===model))throw Error('缺少本机 qwen3:4b 模型，请先运行 ollama pull qwen3:4b。')
        return
      }catch(e){
        if(e.message.startsWith('缺少'))throw e
        await delay(350)
      }
    }
    throw Error('本机模型服务暂时不可用。')
  })()
  try{await starting}catch(err){child?.kill();starting=null;throw err}
}
let busy=false
const server=http.createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Referrer-Policy','no-referrer')
  const end=(status,value)=>{
    if(res.destroyed)return
    res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'})
    res.end(JSON.stringify(value))
  }
  if(req.headers.host!==host+':'+port)return end(403,{})
  if(plan&&req.method==='GET'&&req.url==='/echo-version')return end(200,{app:'echo-personal-v4',desktop})
  if(plan&&(req.url==='/chatgpt'||req.url.startsWith('/auth/')||req.url.startsWith('/plan/'))){
    try{await plan(req,res,end)}catch(e){end(502,planError(e))}
    return
  }
  if(req.method==='GET'&&req.url==='/'){
    touch()
    res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'})
    return res.end(page)
  }
  if(req.method==='GET'&&req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
  if(req.method!=='POST'||!['/analyze','/pulse','/stop'].includes(req.url))return end(404,{})
  if(req.headers.origin!==origin||req.headers['x-echo-token']!==token||req.headers['content-type']!=='application/json')return end(403,{})
  touch()
  if(req.url!=='/analyze')return control(req.url.slice(1),res,end)
  if(busy)return end(429,{error:'本机还有一批正在处理，请稍后继续。'})
  busy=true
  const stop=new AbortController()
  const timer=setTimeout(()=>stop.abort(),420000)
  res.on('close',()=>{if(!res.writableEnded)stop.abort()})
  try{
    let length=0,chunks=[]
    for await(const chunk of req){
      length+=chunk.length
      if(length>24576)return end(413,{error:'数据包过大。'})
      chunks.push(chunk)
    }
    const args=JSON.parse(Buffer.concat(chunks).toString('utf8'))
    await ensureModel()
    if(child&&(child.exitCode!==null||child.signalCode!==null))throw Error('本机模型已退出，请重启深读服务。')
    end(200,await analyze(args,config,stop.signal))
  }catch(e){
    const safe=e instanceof SyntaxError || e instanceof TypeError || e.name==='AbortError'
    end(502,{error:safe?'未收到完整结果，请检查本机服务后继续。':e.message})
  }finally{clearTimeout(timer);busy=false}
})
function openPage(){
  if(process.argv.includes('--open')&&process.platform==='darwin'){
    const args=process.argv.includes('--edge')?['-a','Microsoft Edge',launchURL]:[launchURL]
    spawn('/usr/bin/open',args,{stdio:'ignore'}).on('error',()=>console.error('请用浏览器打开 '+launchURL))
  }
}
server.on('error',async e=>{
  if(e.code==='EADDRINUSE'&&plan&&process.argv.includes('--open')){
    try{
      const response=await fetch(origin+'/echo-version',{redirect:'error',signal:AbortSignal.timeout(1500)})
      if(response.ok&&(await response.json()).app==='echo-personal-v4'){
        openPage()
        return
      }
    }catch{}
  }
  console.error(e.code==='EADDRINUSE'?'本机端口已占用，请使用已有的服务窗口或另设 ECHO_PORT。':'服务没有启动。')
  process.exitCode=1
})
server.listen(port,host,()=>{
  console.log('回声录 · '+(cloud?'OpenAI API 云端模式':'本机模式')+'  '+origin+'/')
  if(plan)console.log('回声录 · 使用自己的 ChatGPT 套餐  '+origin+'/chatgpt')
  console.log('请保持此窗口打开。按 Control + C 可停止服务。')
  openPage()
})
function shutdown(){
  child?.kill()
  server.close()
  server.closeAllConnections()
  process.exit(0)
}
if(desktop){
  const idle=setInterval(()=>{if(!busy&&Date.now()-activity>=30*60000)shutdown()},30000)
  idle.unref()
}
for(const sig of ['SIGINT','SIGTERM','SIGHUP'])process.on(sig,shutdown)
process.on('exit',()=>child?.kill())

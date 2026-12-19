// A short-lived desktop launcher. No login item, no installation, no case where
// closing this Terminal is supposed to terminate an in-progress OAuth callback.
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {existsSync} from 'node:fs'

const base=Number(process.env.ECHO_PORT||37826)
if(!Number.isInteger(base)||base<1024||base>65530)throw Error('无效的本机端口。')
const directory=fileURLToPath(new URL('../',import.meta.url))
const service=fileURLToPath(new URL('./share-server.mjs',import.meta.url))
const host=port=>'http://127.0.0.1:'+port
const version='echo-account-v3'
async function check(port){
  try{
    const r=await fetch(host(port)+'/echo-version',{redirect:'error',signal:AbortSignal.timeout(900)})
    if(!r.ok)return 'taken'
    const app=await r.json()
    return app.app===version&&app.desktop===true?'ready':'taken'
  }catch(e){return e.cause?.code==='ECONNREFUSED'?'free':'taken'}
}
async function serve(){
  for(let port=base;port<base+5;port++){
    const status=await check(port)
    if(status==='ready')return port
    if(status!=='free')continue
    // Do not pass unrelated credentials or Node preload flags to the distribution.
    const env={ECHO_PORT:String(port)}
    for(const key of ['PATH','HOME','USERPROFILE','HOMEDRIVE','HOMEPATH','SYSTEMROOT','TEMP','TMP','TMPDIR','LANG','LC_ALL','NODE_EXTRA_CA_CERTS','NODE_USE_SYSTEM_CA','NODE_USE_ENV_PROXY','HTTPS_PROXY','NO_PROXY']){
      if(process.env[key])env[key]=process.env[key]
    }
    const child=spawn(process.execPath,[service,'--desktop'],{cwd:directory,env,detached:true,stdio:'ignore',windowsHide:true})
    let failed=false
    child.once('error',()=>{failed=true})
    child.unref()
    for(let attempt=0;attempt<45;attempt++){
      await delay(120)
      const result=await check(port)
      if(result==='ready')return port
      if(result==='taken')break
      if(failed||child.exitCode!==null)throw Error('服务启动失败，请完整解压体验包并检查 Node.js 版本。')
    }
    if(child.exitCode===null&&child.pid)child.kill()
  }
  throw Error('本机端口不可用，请关闭旧版回声录后重试。')
}
function run(program,args){
  return new Promise(resolve=>{
    const app=spawn(program,args,{stdio:'ignore',windowsHide:true})
    app.once('error',()=>resolve(false))
    app.once('exit',code=>resolve(code===0))
  })
}
async function open(url){
  if(process.platform==='darwin'){
    if(existsSync('/Applications/Microsoft Edge.app')&&await run('/usr/bin/open',['-a','Microsoft Edge',url]))return true
    return run('/usr/bin/open',[url])
  }
  if(process.platform==='win32')return run('rundll32.exe',['url.dll,FileProtocolHandler',url])
  return run('xdg-open',[url])
}
try{
  const url=host(await serve())+'/chatgpt'
  console.log('回声录已就绪　'+url)
  console.log('可以关闭启动窗口。年报页面关闭且无请求 30 分钟后，服务会自动停止。')
  if(!process.argv.includes('--no-open')&&!await open(url)){
    console.log('请将上方本机地址复制到浏览器。')
    process.exitCode=1
  }
}catch(e){
  console.error(e.message)
  process.exitCode=1
}

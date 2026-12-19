// The distributed launcher only serves the ChatGPT OAuth application.
// There is no general inference proxy, file upload route or API-key provider.
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {createPlanRoutes,planError} from './plan-server.mjs'

const host='127.0.0.1',native=process.env.ECHO_NATIVE==='1'
let port=native?0:Number(process.env.ECHO_PORT||37826)
const html=readFileSync(new URL('../年度故事.html',import.meta.url),'utf8')
let last=Date.now()
const touch=()=>{last=Date.now()}
function shutdown(){
  server.close()
  server.closeAllConnections()
  process.exit(0)
}
function control(op,res,end){
  if(op==='stop'){
    res.once('finish',()=>setTimeout(shutdown,180))
    return end(200,{stopping:true})
  }
  return end(200,{ok:true})
}
let plan
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Referrer-Policy','no-referrer')
  function end(status,value){
    if(res.destroyed||res.headersSent)return
    res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'})
    res.end(JSON.stringify(value))
  }
  if(!plan||req.headers.host!==host+':'+port)return end(403,{})
  if(req.method==='GET'&&req.url==='/echo-version')return end(200,{app:'echo-account-v3',desktop:true})
  if(req.method==='GET'&&req.url==='/'){
    res.writeHead(302,{Location:'/chatgpt'})
    return res.end()
  }
  if(req.method==='GET'&&req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
  if(req.url!=='/chatgpt'&&!req.url.startsWith('/auth/')&&!req.url.startsWith('/plan/'))return end(404,{})
  try{await plan(req,res,end)}catch(e){end(502,planError(e))}
})
server.on('error',()=>{process.exitCode=1})
server.listen(port,host,()=>{
  port=server.address().port
  const origin=`http://${host}:${port}`
  plan=createPlanRoutes({origin,html,desktop:true,native,touch,control})
  if(native)process.stdout.write('ECHO_READY '+origin+'/chatgpt\n')
})
if(native){
  process.stdin.once('end',shutdown)
  process.stdin.once('error',shutdown)
  process.stdin.resume()
}else setInterval(()=>{if(Date.now()-last>=30*60000)shutdown()},30000).unref()
for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.on(signal,shutdown)

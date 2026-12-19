import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'echo-smoke-'))
const occupied=createServer((req,res)=>{res.writeHead(404);res.end()})
occupied.listen(0,'127.0.0.1')
await once(occupied,'listening')
const port=occupied.address().port
const launch=()=>execFileSync(process.execPath,['ai/launch.mjs','--no-open'],{encoding:'utf8',env:{...process.env,HOME:dir,ECHO_PORT:String(port)}}).match(/http:\/\/127\.0\.0\.1:\d+/)[0]
let base,key
const call=async(op,site=base)=>fetch(base+'/plan/'+op,{method:'POST',headers:{'x-echo-token':key,'Content-Type':'application/json',Origin:site},body:'{}'})
async function open(){
 base=launch()
 assert.equal(base,'http://127.0.0.1:'+(port+1))
 assert.deepEqual(await (await fetch(base+'/echo-version')).json(),{app:'echo-account-v3',desktop:true})
 for(const path of ['/analyze','/archive/import','/import']){
   assert.equal((await fetch(base+path,{method:'POST',body:'{}'})).status,404)
 }
 assert.equal((await fetch(base+'/',{redirect:'manual'})).headers.get('location'),'/chatgpt')
 const html=await (await fetch(base+'/chatgpt')).text()
 assert.doesNotMatch(html,/本机模型|本机深读|Ollama|Qwen|qwen3|切到本机|启动AI深读/i)
 const cfg=JSON.parse(html.match(/const engine=(\{[^\n]+\})/)[1])
 assert.equal(cfg.desktop,true)
 assert.equal(cfg.provider,'chatgpt')
 key=cfg.token
 for(const op of ['rewind-start','rewind-status','rewind-take','rewind-cancel']){
   assert.equal((await call(op)).status,404)
 }
}
async function stop(){
 assert.ok((await call('stop')).ok)
 await wait(550)
 await assert.rejects(fetch(base+'/echo-version'))
 base=null
}
try{
 await open()
 await wait(900)
 assert.ok((await call('pulse')).ok)
 assert.equal((await call('stop','https://example.invalid')).status,403)
 assert.equal((await (await call('status')).json()).active,'')
 assert.equal(launch(),base)
 assert.ok((await call('pulse')).ok)
 const attempt=await (await call('begin')).json()
 const url=new URL(attempt.url)
 assert.equal(url.origin,'https://auth.openai.com')
 assert.equal(url.searchParams.get('redirect_uri'),base+'/auth/callback')
 const receipt=await fetch(base+'/auth/callback?error=access_denied&state='+url.searchParams.get('state'))
 assert.equal(receipt.url,base+'/auth/end/failed')
 assert.match((await (await call('status')).json()).message,/取消授权/)
 const before=key
 await stop()
 await open()
 const next=key
 key=before
 assert.equal((await call('status')).status,403)
 key=next
 assert.ok((await call('status')).ok)
 await stop()
 console.log('PASS extracted desktop server independent of launcher exit, port conflict, repeated launch, canceled authorization, stop, isolation, stale page and restart')
}finally{
 if(base&&key)await call('stop').catch(()=>{})
 occupied.close();occupied.closeAllConnections()
 rmSync(dir,{recursive:true,force:true})
}

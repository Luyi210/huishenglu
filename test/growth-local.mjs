// Uses only the fictional family interviews supplied with this app.
import {analyze} from '../ai/model.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const load=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const {makeCorpus,makeReader}=new Function(load('ai/corpus.js')+'\n'+load('ai/pipeline.js')+'\nreturn {makeCorpus,makeReader}')()
const chats=JSON.parse(load('ai/sample.json'))
const col=makeCorpus(0,true)
chats.forEach(col.add)
const dataset=col.finish()
const reader=makeReader(dataset,true)
const port=11591
const cfg={provider:'ollama',url:'http://127.0.0.1:'+port,model:'qwen3:4b'}
const host=spawn('ollama',['serve'],{stdio:'ignore',env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,OLLAMA_HOST:'127.0.0.1:'+port,OLLAMA_NO_CLOUD:'1',OLLAMA_KEEP_ALIVE:'1m'}})
try{
 for(let i=0;i<40;i++){
   await delay(250)
   assert.equal(host.exitCode,null)
   try{if((await fetch(cfg.url+'/api/tags')).ok)break}catch{}
 }
 const signal=AbortSignal.timeout(480000)
 const res=await reader.run((stage,rows,s)=>analyze({stage,rows,angle:'growth'},cfg,s),p=>console.log(p.stage),signal)
 assert.equal(res.counts.assistant,0)
 assert.equal(res.growth.notes.length,5)
 for(const item of [...res.growth.skills,...res.growth.notes]){
   for(const point of item.refs)assert.ok(chats[point.chat-1].messages.some(m=>m.role==='user'&&m.content.includes(point.excerpt)))
 }
 console.log(res.growth.notes.map(n=>n.body),res.growth.skills.map(n=>n.name))
 writeFileSync('/private/tmp/echo-growth-sample.json',JSON.stringify(res,null,2))
}finally{host.kill()}

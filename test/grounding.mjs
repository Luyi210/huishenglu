import {analyze} from '../ai/model.mjs'
import {readFileSync} from 'node:fs'
const cfg={provider:'ollama',url:'http://127.0.0.1:11589',model:'qwen3:4b'}
const items=JSON.parse(readFileSync(new URL('../ai/sample.json',import.meta.url)))
const rows=items.flatMap((t,i)=>t.messages.map(m=>({date:m.create_time.slice(0,10),chat:i+1,role:m.role,text:m.content})))
console.log(await analyze({stage:'write',angle:process.argv[2]||'story',rows:rows.filter(r=>r.role==='user')},cfg,AbortSignal.timeout(300000)))

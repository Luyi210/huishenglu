import {analyze} from '../ai/model.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const cfg={provider:'ollama',url:'http://127.0.0.1:11589',model:'qwen3:4b'}
const msg=(chat,date,role,text)=>({chat,date,role,text})
const inputs=[
 [msg(1,'2026-01-22','user','我和学生在操场量旗杆的高度，只有一根木棍和卷尺，怎么估测误差？'),msg(1,'2026-01-22','assistant','可以反复测量，用相似三角形计算。'),msg(2,'2026-04-11','user','我做了三次影长实验，孩子发现地面有坡，怎么修正？')],
 [msg(3,'2026-09-12','user','我把三次影长实验做成课件了，先别告诉学生答案，想让他们争论地面坡度是怎样影响结果的。'),msg(3,'2026-09-12','assistant','建议在下次教研会上分享。'),msg(4,'2026-12-01','user','下学期想试试让学生自己找一个测量问题。')]
]
const makeReader=new Function(readFileSync(new URL('../ai/pipeline.js',import.meta.url),'utf8')+'\nreturn makeReader')()
const reader=makeReader({files:inputs.map(rows=>new Blob([JSON.stringify(rows)])),counts:{user:4,assistant:2},year:2026})
const result=await reader.run((stage,rows,signal)=>analyze({stage,rows},cfg,signal),p=>console.log(p.stage),AbortSignal.timeout(360000))
console.log(result.report)
assert.equal(result.total,2)
assert.ok(result.report.chapters.every(c=>c.source.role==='user'))
assert.match(JSON.stringify(result.report),/测量|旗杆|坡度|影长/)

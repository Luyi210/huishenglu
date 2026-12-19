import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {analyze} from '../ai/model.mjs'
const scripts=['annual/metrics.js','src/stats.js','ai/corpus.js','ai/pipeline.js'].map(f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'))
const {makeReader,makeCorpus,exampleReport}=new Function(scripts.join('\n')+'\nreturn {makeReader,makeCorpus,exampleReport}')()
const sheet=makeCorpus()
exampleReport(sheet)
const demo=sheet.finish()
assert.equal(demo.counts.user,exampleReport().reports[0].total)
const tree={id:'tree',current_node:'a',mapping:{}}
function msg(k,role,text,date,other={}){
  tree.mapping[k]={parent:null,message:{author:{role},content:{parts:[text]},create_time:date,...other}}
}
msg('a','user','这条保留','2026-08-01')
msg('b','user','编辑分支','2025-07-01')
msg('c','user','无时间')
msg('d','assistant','跳过隐藏','2026-05-01',{metadata:{is_visually_hidden_from_conversation:true}})
msg('e','user',{asset_pointer:'img'},'2026-05-01')
msg('f','assistant','回复','2026-03-09')
msg('g','tool','工具','2026-06-01')
for(const year of [2026,0]){
  const x=makeCorpus(year)
  x.add(tree);x.add(tree)
  const {counts:c,files}=x.finish()
  assert.deepEqual([c.chats,c.user,c.assistant,c.unknown,c.empty,c.alt],year?[1,1,1,0,1,1]:[1,3,1,1,1,3])
  const rows=JSON.parse(await files[0].text())
  assert.ok(!rows.some(r=>/隐藏|工具/.test(r.text)))
}
const body='🐳\n引号"\\河水\t'.repeat(21500)
const big=makeCorpus()
big.add({messages:[{role:'user',content:body},{role:'assistant',content:body}]})
const corpus=big.finish()
assert.ok(corpus.files.length>32)
for(const f of corpus.files)assert.ok(f.size<=11200)
const reader=makeReader(corpus)
let calls=0,suspended=false,by={user:'',assistant:''}
const controller=new AbortController()
const ask=async(stage,rows)=>{
  if(stage==='merge'&&!suspended){suspended=true;controller.abort();throw controller.signal.reason}
  calls++
  if(stage==='read')for(const row of rows)by[row.role]+=row.text
  if(stage==='write'){
    assert.ok(rows.every(r=>r.role==='user'&&!r.note))
    return {title:'水',letter:'水',question:'水？',chapters:[{at:1,heading:'开头',body:'绝不能显示的虚构原话'}]}
  }
  return {facts:[{at:Math.max(0,rows.findIndex(r=>r.role==='user'))+1,point:'河水'}]}
}
await assert.rejects(reader.run(ask,()=>{},controller.signal),{name:'AbortError'})
assert.ok(suspended)
const result=await reader.run(ask,()=>{},new AbortController().signal)
assert.equal(calls,reader.estimated())
assert.equal(by.user,body);assert.equal(by.assistant,body)
assert.ok(result.journal.length>0)
assert.ok(result.report.chapters.every(c=>c.source.role==='user'&&c.source.excerpt.includes(c.body)))
assert.equal(corpus.files.length,0)
const cfg={provider:'openai',key:'mock-secret',model:'test'}
const rows=[{chat:1,date:'2026-03-09',role:'user',text:'要保留渡口的名字'},{chat:1,date:'2026-03-09',role:'assistant',text:'建议发布'}]
const mock=payload=>async(url,opt)=>{
  assert.equal(url,'https://api.openai.com/v1/responses')
  const data=JSON.parse(opt.body)
  assert.equal(data.store,false);assert.equal(data.text.format.strict,true)
  assert.equal(opt.headers.Authorization,'Bearer mock-secret')
  assert.ok(!opt.body.includes('mock-secret'))
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(payload)}]}]})
}
const run=payload=>analyze({stage:'read',rows},cfg,undefined,mock(payload))
assert.equal((await run({facts:[{point:'保留“渡口”',at:1}]})).facts[0].at,1)
await assert.rejects(run({facts:[{point:'发布',at:2}]}),/引用编号/)
await assert.rejects(run({facts:[{point:'他说“虚构的字句”',at:1}]}),/引语/)
await assert.rejects(run({facts:[{point:'30 天',at:1}]}),/数字/)
console.log('PASS full demo, branches, missing dates, hidden messages, UTF-8 reassembly, pause/resume, journal, verbatim citations, OpenAI mock and quote checks.',calls,'simulated calls')
const custom={title:'水上的名字',letter:'你想留下渡口。',chapters:[{heading:'渡口',body:'要保留渡口的名字',at:1}],question:'名字呢？'}
const final=await analyze({stage:'write',rows:rows.slice(0,1),angle:'choices'},cfg,undefined,async(url,opt)=>{
  assert.match(JSON.parse(opt.body).instructions,/不同之处/)
  assert.match(JSON.parse(opt.body).instructions,/反复坚持/)
  return mock(custom)(url,opt)
})
assert.deepEqual(final,custom)

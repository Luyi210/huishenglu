// Synthetic conversations only. The request adapter never contacts a model.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {analyze} from '../ai/model.mjs'

const scripts=['ai/corpus.js','ai/pipeline.js'].map(f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'))
const {makeCorpus,makeReader}=new Function(scripts.join('\n')+'\nreturn {makeCorpus,makeReader}')()
const config={provider:'openai',model:'mock',key:'mock'}
const titles={theme:'桥名',turn:'保留原稿',method:'核对地名',edge:'别称',next:'找出异名'}
const reflections=refs=>Object.fromEntries(Object.entries(titles).map(([k,title])=>[k,{title,body:'你问过桥名是否需要保留。',refs}]))
const skills=refs=>({skills:[{name:'地名校订',detail:'你提到桥名。',reuse:'请标出两稿中不同的桥名。',refs}]})
const request=payload=>async(_url,{body})=>{
  const data=JSON.parse(body)
  assert.equal(data.store,false)
  const material=JSON.parse(data.input.split('\n')[0])
  assert.ok(material.every((r,i)=>r.role==='user'&&r.id===i+1))
  const value=typeof payload==='function'?payload(material):payload
  return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(value)}]}]})
}
const runModel=(stage,rows,payload,signal)=>analyze({angle:'growth',stage,rows},config,signal,request(payload))
const msg=(role,content,create_time='2026-02-20T12:00:00')=>({role,content,create_time})
const point='保留原稿中的桥名'
const answer=(stage,rows,signal)=>runModel(stage,rows,material=>{
  assert.deepEqual(material,rows.map((r,i)=>({id:i+1,...r})))
  const refs=[material.length,1,1] // Unsorted, duplicate IDs must resolve to distinct dated sources.
  if(stage==='reflections')return reflections(refs)
  if(stage==='skills')return skills(refs)
  assert.ok(['read','merge'].includes(stage))
  return {facts:[{at:material.find(r=>r.text.includes(point)).id,point}]}
},signal)

// One batch still uses all available user evidence, even with one reading note.
const single=makeCorpus(2026,true)
const tree={id:'one',current_node:'a',mapping:{
  a:{message:msg('user','要不要保留原稿中的桥名？')},
  b:{message:msg('user','我记录了桥的别称。','2026-01-13T12:00:00')},
  c:{message:msg('assistant','助手提出的建议。')},
  d:{message:msg('tool','工具的输出。')},
  e:{message:{...msg('user','隐藏记录'),metadata:{is_visually_hidden_from_conversation:true}}},
  f:{message:msg('user','去年的文字','2025-12-24T12:00:00')},
  g:{message:msg('user','未知时间',null)}
}}
single.add(tree);single.add(tree)
const small=makeReader(single.finish(),true)
assert.deepEqual([small.total,small.counts.user,small.counts.assistant,small.counts.alt],[1,2,0,1])
// Even an adapter which bypasses the model validator cannot attach a missing source.
const invalid=(stage,rows,signal)=>stage==='skills'?skills([3]):answer(stage,rows,signal)
await assert.rejects(small.run(invalid,()=>{},new AbortController().signal),/引用编号/)
const one=await small.run(answer,()=>{},new AbortController().signal)
assert.equal(one.journal.length,1)
assert.equal(one.growth.sampled,2)
assert.deepEqual(one.growth.skills[0].refs,[
  {role:'user',chat:1,date:'2026-01-13（其他分支）',excerpt:tree.mapping.b.message.content},
  {role:'user',chat:1,date:'2026-02-20',excerpt:tree.mapping.a.message.content}
])
const none=makeCorpus(2026,true)
none.add({messages:[msg('assistant','只有建议')]})
assert.throws(()=>none.finish(),/用户文字/)

const escaped=makeCorpus(2026,true)
for(let i=0;i<24;i++)escaped.add({messages:[msg('user',point+'\u000b'.repeat(1300))]})
const padded=await makeReader(escaped.finish(),true).run(answer,()=>{},new AbortController().signal)
assert.equal(padded.growth.sampled,21)

// Reverse chronology, more than one merge level, a trailing singleton group,
// and more user sources than fit in the final evidence sample.
const collector=makeCorpus(2026,true), original=[]
for(let day=25;day>=1;day--){
  const date='2026-03-'+String(day).padStart(2,'0')
  const text='🌉'.repeat(1900)+'\n请'+point+'，标出第'+day+'页出现的异名。'
  collector.add({id:date,messages:[msg('assistant','不可作为本人经历。'),msg('user',text,date+'T12:00:00')]})
  original.push({chat:original.length+1,role:'user',text,date})
}
const corpus=collector.finish()
const reader=makeReader(corpus,true)
assert.equal(reader.total,original.length)
const read=[],completed=[],pauses=['merge','skills']
let controller,evidence
async function ask(stage,rows,signal){
  assert.equal(signal,controller.signal)
  if(stage==='read')read.push(...rows)
  if(stage==='reflections'||stage==='skills'){
    assert.ok(rows.every(r=>!('note' in r)&&Array.from(r.text).length<=120))
    if(!evidence)evidence=rows
    assert.deepEqual(rows,evidence)
  }
  const res=await answer(stage,rows,signal)
  // A response arriving during a pause must not advance the checkpoint.
  if(stage===pauses[0]&&(stage!=='merge'||completed.includes('merge'))){
    pauses.shift()
    controller.abort()
  }else completed.push(stage)
  return res
}
function run(){
  controller=new AbortController()
  return reader.run(ask,p=>{
    assert.equal(p.completed,completed.length)
    assert.equal(p.estimate,reader.estimated())
  },controller.signal)
}
await assert.rejects(run(),{name:'AbortError'})
await assert.rejects(run(),{name:'AbortError'})
const result=await run()
assert.equal(await run(),result)
assert.equal(completed.length,reader.estimated())
assert.deepEqual(completed.slice(-2),['reflections','skills'])
assert.equal(completed.filter(s=>s==='reflections').length,1)
assert.equal(completed.filter(s=>s==='merge').length,result.merged)
assert.deepEqual(read,original)
assert.equal(corpus.files.length,0)
assert.equal(result.year,2026)
assert.equal(result.counts.assistant,0)
const {notes,skills:branches,sampled}=result.growth
assert.deepEqual(notes.map(n=>n.title),Object.values(titles))
assert.equal(branches.length,1)
assert.equal(sampled,evidence.length)
assert.equal(sampled,21)
assert.equal(new Set(evidence.map(r=>r.chat)).size,sampled)
assert.deepEqual(result.journal.map(r=>r.source.chat),original.map(r=>r.chat).reverse())
for(const {date,chat,text} of evidence){
  const source=original[chat-1]
  assert.equal(date,source.date)
  assert.ok(source.text.includes(text)&&text.includes(point))
}
for(const row of [...notes,...branches]){
  assert.deepEqual(row.refs,[evidence[0],evidence.at(-1)].map(({date,chat,role,text})=>({date,chat,role,excerpt:text})))
  assert.deepEqual(row.refs.map(r=>r.chat),[25,1])
}

// A valid ID cannot justify a quotation or a number from a different message.
const rows=[{chat:5,date:'2026-02-13',role:'user',text:'要保留桥名。'},
            {chat:8,date:'2026-03-04',role:'user',text:'找到旧图 33 张。'}]
const mixed=[rows[0],{...rows[1],role:'assistant'}]
for(const stage of ['read','merge','reflections','skills']){
  await assert.rejects(runModel(stage,mixed,{}),/本人发言/)
}
for(const [stage,build] of [['reflections',reflections],['skills',skills]]){
  for(const refs of [[],[0],[3],['1'],[1.5],[1,2,1,2]]){
    await assert.rejects(runModel(stage,rows,build(refs)),/依据|引用编号/)
  }
  for(const [bad,why] of [['你提到“旧图”。',/引语/],['你提到 33 张。',/数字/]]){
    const payload=build([1])
    if(stage==='reflections')payload.edge.body=bad
    else payload.skills[0].detail=bad
    await assert.rejects(runModel(stage,rows,payload),why)
  }
  const local=await analyze({angle:'growth',stage,rows},{provider:'ollama',url:'http://localhost',model:'mock'},undefined,async(_url,{body})=>{
    const input=JSON.parse(body).messages.at(-1).content
    assert.ok(rows.every(r=>input.includes(r.text)))
    return Response.json({done:true,message:{content:JSON.stringify(build([1]))}})
  })
  assert.deepEqual(local,await runModel(stage,rows,build([1])))
}
console.log('PASS growth: user-only, branch and year selection, full batch coverage, pause/resume, exact references and invalid ID/quote/number rejection.',completed.length,'completed mock calls')

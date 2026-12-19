// Fictional data only. Exercise the same encoder and result validator as the
// account-backed app, without making a request or touching an account.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {requestFor,decodeReport} from '../ai/plan-model.mjs'

const source=['corpus','pipeline'].map(name=>readFileSync(new URL('../ai/'+name+'.js',import.meta.url),'utf8'))
const {makeCorpus,makeReader}=new Function(source.join('\n')+'\nreturn {makeCorpus,makeReader}')()
const msg=(content,date,role='user')=>({role,content,create_time:date+'T12:00:00'})
const angles=['story','project','choices','next']
const titles={story:'拍一座桥',project:'整理底片',choices:'保留原稿',next:'空白页'}
const signal=()=>new AbortController().signal
const noise='不应进入模型或回信'
function model(stage,rows,angle){
  const spec=requestFor(stage,rows,angle,true)
  assert.ok(Buffer.byteLength(spec.input)<=12500)
  assert.ok(!spec.input.includes(noise))
  assert.ok(rows.every(r=>r.role==='user'&&!('source' in r)))
  assert.deepEqual(spec.material,rows.map((r,i)=>({id:i+1,...r})))
  if(stage!=='merge')assert.ok(!rows.some(r=>'note' in r))
  if(stage!=='write')assert.equal(angle,'growth')
  const refs=[rows.length,1,1]
  let data
  if(stage==='reflections'){
    data=Object.fromEntries(['theme','turn','method','edge','next'].map(k=>
      [k,{title:'桥的另一面',body:'可以看看照片的次序。',refs}]))
  }else if(stage==='skills'){
    data={skills:[{name:'图片排序',detail:'你提到照片。',reuse:'请先试排一组。',refs}]}
  }else if(stage==='write'){
    assert.ok(angles.includes(angle))
    data={title:titles[angle],letter:'你问过桥的照片。',question:'后来选了哪一张？',
      chapters:[rows.length,1].map(at=>({heading:'桥',body:'故意返回的伪造引文',at}))}
  }else{
    assert.ok(stage==='read'||stage==='merge')
    data={facts:[{at:1,point:'桥的照片'}]}
  }
  return decodeReport(JSON.stringify(data),spec)
}

// All messages in a single batch must still be available for the four reports.
const first='这座桥一开始应该怎么拍？',last='我保留了桥上的两张底片。'
const small=makeCorpus(2026,true)
const chat={id:'one',messages:[
  msg(first,'2026-01-04'),msg(noise,'2026-02-01','assistant'),
  msg(noise,'2025-01-04'),msg(last,'2026-12-23')
]}
small.add(chat);small.add(chat)
const once=makeReader(small.finish(),'combined')
assert.equal(once.estimated(),7)
let count=0
const one=await once.run((stage,rows,sig,angle)=>{
  count++
  assert.deepEqual(rows.map(r=>r.text),[first,last])
  return model(stage,rows,angle)
},()=>{},signal())
assert.equal(count,7)
assert.equal(one.counts.user,2)
assert.strictEqual(one.report,one.reports.story)
assert.deepEqual(one.reports.choices.chapters.map(c=>c.body),[first,last])
assert.deepEqual(one.growth.skills[0].refs.map(r=>r.excerpt),[first,last])

// Fail closed if the caller accidentally provides a mixed transcript.
const mixed=makeCorpus(2026)
mixed.add(chat)
const wrong=mixed.finish()
assert.throws(()=>makeReader(wrong,'combined'),/本人发言/)
wrong.counts.assistant=0
await assert.rejects(makeReader(wrong,'combined').run(()=>assert.fail('sent a mixed batch'),()=>{},signal()),/本人发言/)

// Reverse-ordered, heavily escaped records spanning the year, with enough
// sources to require separate cross-sections for different writing angles.
const lines=['我完成了桥的项目草图。','我选择保留桥的原稿。','桥的照片应该怎么排？','桥下有一棵树。']
const all=makeCorpus(2026,true),original=[]
for(let i=71;i>=0;i--){
  const date='2026-'+String(Math.floor(i/6)+1).padStart(2,'0')+'-0'+(i%6+1)
  const text=lines[i%4]+'\u000b'.repeat(1300)
  original.push({date,text})
  all.add({messages:[msg(text,date),msg(noise,date,'assistant')]})
}
const corpus=all.finish()
const reader=makeReader(corpus,'combined')
assert.equal(reader.total,72)
assert.equal(reader.estimated(),72+24+8+3+6)
const successes=[],written={},seen=[]
const failures=['merge','skills','project','choices','next']
let ctrl,progress
function ask(stage,rows,sig,angle){
  const step=stage==='write'?angle:stage
  assert.equal(sig,ctrl.signal)
  assert.equal(progress.stage,stage)
  assert.equal(progress.angle,angle)
  const output=model(stage,rows,angle)
  if(step===failures[0]){
    failures.shift()
    if(step==='project')throw Error('模拟临时中断')
    if(step==='choices'){
      output.chapters[0].at=rows.length+1
      return output
    }
    ctrl.abort()
    return output
  }
  successes.push(step)
  if(stage==='read')seen.push(...rows)
  if(stage==='write')written[angle]=rows
  return output
}
function run(){
  ctrl=new AbortController()
  return reader.run(ask,p=>{
    assert.equal(p.completed,successes.length)
    assert.equal(p.estimate,reader.estimated())
    progress=p
  },ctrl.signal)
}
for(const error of [{name:'AbortError'},{name:'AbortError'},/模拟临时中断/,/引用编号/,{name:'AbortError'}]){
  await assert.rejects(run(),error)
}
const result=await run()
assert.strictEqual(await run(),result)
assert.equal(successes.length,reader.estimated())
assert.deepEqual(successes.slice(-6),['reflections','skills',...angles])
assert.equal(corpus.files.length,0)
assert.equal(result.year,2026)
assert.equal(result.merged,35)
assert.equal(result.journal.length,72)
assert.deepEqual(seen.map(({date,text})=>({date,text})),original)
assert.deepEqual(result.journal.map(r=>r.source.date),original.map(r=>r.date).reverse())
assert.equal(result.growth.notes.length,5)
assert.equal(result.growth.sampled,21)
assert.equal(result.growth.skills.length,1)
assert.deepEqual(Object.keys(result.reports),angles)
assert.strictEqual(result.report,result.reports.story)
for(const [angle,report] of Object.entries(result.reports)){
  assert.equal(report.title,titles[angle])
  const sample=written[angle]
  assert.equal(sample.length,21)
  assert.equal(sample[0].date,'2026-01-01')
  assert.equal(sample.at(-1).date,'2026-12-06')
  assert.deepEqual(report.chapters.map(c=>c.source.date),[sample[0].date,sample.at(-1).date])
  for(const c of report.chapters){
    assert.equal(c.source.role,'user')
    assert.equal(c.source.excerpt,original[c.source.chat-1].text)
    assert.ok(c.body.length&&c.source.excerpt.includes(c.body))
  }
}
for(const [i,key] of ['project','choices','next'].entries()){
  const relevant=rows=>rows.filter(r=>r.text.startsWith(lines[i])).length
  assert.ok(relevant(written[key])>relevant(written.story))
}
console.log('PASS combined: single and multi-batch, user-only, all six outputs, byte budgets, references, retries,',successes.length,'completed synthetic calls.')

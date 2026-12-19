// Offline regression test. Replay the checked fictional GPT response against
// the exact packet prepared by this importer. No account, model or network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const files=['desktop/cinema-samples.js','annual/skills-data.js','annual/metrics.js','src/stats.js',
  'desktop/journey-data.js','desktop/journey-plan.js','desktop/journey-example.js',
  'ai/corpus.js','ai/pipeline.js','desktop/ai-journey.js']
const {makeReport,makeCorpus,journeySample,paperBridgeExample,makeJourneyReader}=new Function(
  files.map(f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8')).join('\n')+
  '\nreturn {makeReport,makeCorpus,journeySample,paperBridgeExample,makeJourneyReader}')()
const signal=()=>new AbortController().signal
const noop=()=>{}
function importSample(year=0){
  const stats=makeReport(),corpus=makeCorpus(year,true)
  for(const c of journeySample()){stats.add(c);corpus.add(c)}
  return makeJourneyReader(corpus.finish(),stats.finish())
}
function rawFor(rows){
  const ai=paperBridgeExample().result.journey
  const map=({refs,name,...rest})=>({...rest,refs:refs.map(r=>{
    const i=rows.findIndex(row=>row.date===r.date&&row.chat===r.chat&&row.text===r.excerpt)
    assert(i>=0,'GPT evidence missing in new packet')
    return i+1
  })})
  const keys=['thinking','learning','creative','decision']
  return {portrait:Object.fromEntries(keys.map((k,i)=>[k,map(ai.portrait[i])])),
    changes:ai.changes.map(map),project:{...ai.project,steps:ai.project.steps.map(map)},
    film:{...ai.film,shots:ai.film.shots.map(map)}}
}
;(async()=>{
  const {requestFor,decodeReport}=await import('../ai/plan-model.mjs')
  const decode=(x,spec)=>decodeReport(JSON.stringify(x),spec)
  const light=importSample()
  light.select('light')
  assert.equal(light.estimated(),1)
  let attempts=0
  const answer=await light.run((stage,rows,sig,angle)=>{
    attempts++
    const spec=requestFor(stage,rows,angle,true)
    assert.equal(stage,'journey')
    assert.equal(rows.length,28)
    assert(rows.every(r=>r.role==='user'&&!r.topic&&!r.note))
    assert.equal(JSON.parse(spec.input).length,28)
    assert.doesNotMatch(spec.input,/assistant|每学期的物理书|虚构示例/)
    const value=rawFor(rows)
    const bad=structuredClone(value)
    bad.film.shots[1].refs=[-1]
    assert.throws(()=>decode(bad,spec),/编号/)
    bad.film.shots=value.film.shots.slice(1)
    assert.throws(()=>decode(bad,spec),/数量/)
    bad.film=value.film
    bad.changes[0].body='2037年已经做完了。'
    assert.throws(()=>decode(bad,spec),/数字/)
    bad.changes[0].body='你看过2024部电影。'
    assert.throws(()=>decode(bad,spec),/数字/)
    bad.changes[0].body='你换了折法。'
    bad.changes[0].refs=[1,2]
    assert.equal(decode(bad,spec).changes.length,2)
    bad.film.shots[2].caption='<script>'
    assert.throws(()=>decode(bad,spec),/不宜展示/)
    assert.throws(()=>requestFor(stage,[{...rows[0],role:'assistant'}],angle,true))
    return decode(rawFor(rows),spec)
  },noop,signal())
  assert.equal(attempts,1)
  assert.deepEqual(answer.journey,paperBridgeExample().result.journey)
  assert.strictEqual(await light.run(assert.fail,noop,signal()),answer)
  const full=importSample()
  assert.equal(full.estimated(),9)
  const stages=[]
  function core(stage,rows){
    stages.push(stage)
    if(stage==='read')return {facts:[{point:'承重的变化',at:1}]}
    if(stage==='reflections')return {notes:[{title:'改进测量',body:'尝试',refs:[2]}]}
    if(stage==='skills')return {skills:[{name:'实验分析',refs:[1]}]}
    if(stage==='write')return {title:'纸桥的一年',letter:'你搭过纸桥。',chapters:[{at:1,body:rows[0].text}]}
    throw Error('临时中断')
  }
  await assert.rejects(full.run(core,noop,signal()),/临时中断/)
  assert.equal(stages.length,9)
  assert(full.checkpoint.reports.project)
  const six=full.checkpoint
  await full.run((stage,rows)=>{
    assert.equal(stage,'journey')
    assert(rows.some(r=>r.note==='纸桥的一年'))
    assert(rows.length<=28)
    const spec=requestFor(stage,rows,'growth',true)
    const item={refs:[1]}
    return decode({
      portrait:Object.fromEntries(['thinking','learning','creative','decision'].map(k=>[k,{...item,label:'实验',detail:'你尝试了纸桥。'}])),
      project:{title:'尝试做桥',steps:[{...item,label:'想法',body:'用纸搭桥。'}]},changes:[],
      film:{title:'纸桥',ending:'下次呢？',shots:Array.from({length:8},()=>({...item,scene:'auto',caption:'桥',voice:'纸桥。'}))}
    },spec)
  },noop,signal())
  assert.strictEqual((await full.run(assert.fail,noop,signal())).reports,six.reports)
  const single=importSample(2025)
  single.select('light')
  await assert.rejects(single.run(async(stage,rows)=>{
    assert(rows.length&&rows.every(r=>r.date.startsWith('2025-')))
    throw Error('范围已核对')
  },noop,signal()),/范围已核对/)
  console.log('PASS one-shot sample replay, bad references and years, retry without rereading, per-year isolation, cached results')
})().catch(e=>{console.error(e);process.exitCode=1})

'use strict'
// Public fixtures are dated in the timezone used to produce their reports.
process.env.TZ='Asia/Shanghai'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const JSZip=require('jszip')
const read=s=>fs.readFileSync(path.resolve(__dirname,'..',s))
const source=['desktop/cinema-archive.js','desktop/cinema-story.js','desktop/cinema-samples.js','annual/skills-data.js','annual/metrics.js','src/stats.js']
const {cinemaArchive,cinemaDraft,makeReport}=new Function(source.map(read).join('\n')+'\nreturn {cinemaArchive,cinemaDraft,makeReport}')()

async function sample(key,theme,focus){
  const zip=await JSZip.loadAsync(read('docs/stories/'+key+'.zip'),{checkCRC32:true})
  const chats=JSON.parse(await zip.file('conversations.json').async('string'))
  const report=makeReport()
  for(const chat of chats)report.add(chat)
  const b=report.finish().reports[2026]
  const html=read('docs/stories/'+key+'.html').toString()
  const result=cinemaArchive(html,b)
  assert.equal(result.demo,true)
  assert.equal(result.unverified,0)
  assert(result.verified>=40)
  assert.equal(result.growth.skills.length,6)
  const draft=cinemaDraft(b,result)
  assert.equal(draft.theme,theme)
  assert.equal(draft.lines.length,4)
  assert.equal(draft.title,result.reports.story.title)
  assert.match(draft.lines[2].text,focus)
  for(const {date,text} of draft.lines)assert(b.cinemaRows.some(r=>r.date===date&&r.text.includes(text)))
  console.log(key,result.verified,'verified',draft.title,draft.lines.map(l=>l.date))
  for(const k of ['year','days','chats','total'])assert.throws(()=>cinemaArchive(html,{...b,[k]:b[k]+1}),/不匹配/)
  assert.throws(()=>cinemaArchive(html.replace('<blockquote>','<blockquote>伪造'),b),/不匹配/)
  assert.throws(()=>cinemaArchive(html.replace(/<small>2026-\d\d-\d\d/,'<small>2026-12-31'),b),/不匹配/)
  for(const extra of ['<script>alert(1)</script>','<img src="/pixel">','<svg onload="alert(1)">']){
    assert.throws(()=>cinemaArchive(html.replace('<main>','<main>'+extra),b),/完整/)
  }
}

// Invoke the desktop save handler with a synthetic read result, no trusted
// scripting context is given to the resulting HTML.
async function roundtrip(){
  const b={year:2026,days:4,chats:450,total:1280,frames:[],topics:[],streak:2,longest:{count:4}}
  const quotes=['我想试试第一版。','这里的 A & B 怎么取舍？','我修改了“需要重试”的提示。','最后把这句话留在首页。']
  const refs=quotes.map((excerpt,i)=>({date:'2026-02-0'+(i+1),chat:i+1,role:'user',excerpt}))
  b.cinemaRows=refs.map(({date,excerpt})=>({date,text:excerpt}))
  const deskNames={story:'整体回顾',tree:'个人技能树',notes:'成长手记',project:'项目推进',choices:'选择标准',next:'待解问题'}
  const report={title:'我修改的几个版本',letter:'这句 AI 总结不可冒充本人原话。',question:'还会再试吗？',chapters:refs.map(source=>({source}))}
  const growth={skills:[{name:'界面设计',detail:'说明',reuse:'练习',refs}],notes:[{title:'第一次',body:'AI 手记',refs}]}
  const result={year:2026,reports:{story:report,project:report,choices:report,next:report},growth,counts:{user:b.total},total:4}
  const els={includeEvidence:{checked:true},returnToBook:{},saveFile:{}}
  let blob
  const scope={reading:{reports:{2026:b}},deskNames,readLenses:['整体'],showNote:()=>{},action:()=>'',el:k=>els[k],save:file=>{blob=file},
    num:n=>n.toLocaleString('en-US'),deskRange:y=>y+' 年',span:()=>'',txt:s=>s.replaceAll('&','&amp;'),para:s=>'<p>'+s+'</p>'}
  const save=new Function(...Object.keys(scope),read('desktop/book.js').toString()+'\nreturn exportCollection')(...Object.values(scope))
  save({result,model:'示例模型'})
  els.saveFile.onclick()
  const html=await blob.text()
  const a=cinemaArchive(html,b)
  assert.equal(a.demo,false)
  assert.equal(a.verified,4)
  assert.equal(a.reports.story.chapters[1].source.excerpt,quotes[1])
  assert(!JSON.stringify(a).includes('AI 总结'))
  const partial=cinemaArchive(html,{...b,cinemaRows:b.cinemaRows.slice(1)})
  assert.equal(partial.verified,3)
  assert.equal(partial.unverified,1)
  assert(!JSON.stringify(partial).includes(quotes[0]))
  assert.throws(()=>cinemaArchive(html,{...b,cinemaRows:b.cinemaRows.slice(2)}),/太少/)
  els.includeEvidence.checked=false
  els.saveFile.onclick()
  const plain=await blob.text()
  assert.throws(()=>cinemaArchive(plain,b),/附上原话/)
  assert.throws(()=>cinemaArchive('甲'.repeat(720000),b),/2 MB/)
}
async function run(){
  await sample('game','game',/金币/)
  await sample('teacher','physics',/那根线/)
  await roundtrip()
  console.log('OK: public examples, desktop roundtrip, missing/partial evidence, wrong scope, active content, size limit')
}
run().catch(e=>{console.error(e);process.exitCode=1})

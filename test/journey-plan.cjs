'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const names=['desktop/cinema-samples.js','annual/skills-data.js','annual/metrics.js','src/stats.js',
  'desktop/cinema-story.js','desktop/journey-data.js','desktop/journey-plan.js']
const source=names.map(name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8')).join('\n')
const {journeyStage,journeyProjects,journeyMilestones,journeyVoice,journeySample,journeyMovie,makeReport,makeCinemaSamples}=
  new Function(source+'\nreturn {journeyStage,journeyProjects,journeyMilestones,journeyVoice,journeySample,journeyMovie,makeReport,makeCinemaSamples}')()
const report=makeReport()
const input=journeySample()
input.forEach(report.add)
const groups=Object.values(report.finish().reports).filter(r=>r.year)
const rows=groups.flatMap(g=>g.cinemaRows)
const projects=journeyProjects(rows)
assert.deepEqual(projects.map(p=>p.rows.length),[46,20,18])
const main=projects[0]
const beats=journeyMilestones(main.rows)
assert.equal(beats[0],main.rows[0])
assert.equal(beats.at(-1),main.rows.at(-1))
assert.deepEqual([...new Set(beats.map(r=>r.date.slice(0,4)))],['2024','2025','2026'])
assert(beats.some(r=>journeyStage(r.text)==='成果'))
for(const text of ['还没完成。','希望明天就能完成了。','你完成了吗？','如果发布了怎么办？','I have not finished this.']){
  assert.notEqual(journeyStage(text),'成果')
}
for(const project of projects){
  const draft=journeyMovie(project,true)
  assert(draft.lines.every(r=>r.text&&project.rows.some(row=>row.date===r.date&&row.text.includes(r.text))))
  assert.deepEqual(draft.lines.map(r=>r.date),draft.lines.map(r=>r.date).sort())
  assert.equal(journeyVoice(draft).length,8)
  assert.equal(draft.frames.reduce((a,b)=>a+b),project.rows.length)
}
const demo=journeyMovie(main,true)
assert.equal(demo.theme,'bridge')
assert.match(journeyVoice(demo)[2],/十五厘米/)
const redacted=journeyVoice({...demo,title:'项目故事',lines:Array.from({length:4},()=>({text:'',date:'',edited:true}))})
assert.doesNotMatch(redacted.join(''),/十五厘米|展柜|物理书|手风琴|失败的原因/)
const partial=journeyMovie({name:main.name,rows:main.rows.filter(r=>!r.text.includes('十五厘米'))},false)
assert.doesNotMatch(journeyVoice(partial).join(''),/十五厘米/)
const unknown=journeyMovie({name:'试做',rows:[{date:'2025-06-07',text:'我想做一盏灯。'}]},false)
assert.equal(unknown.lines.filter(r=>r.text).length,1)
assert.doesNotMatch(journeyVoice(unknown).join(''),/展览|成果|物理书|已经完成/)
const links=journeyProjects([{date:'2024-01-01',topic:'星空电台策划',text:'先给星空电台征集选题。'},
  {date:'2025-01-01',topic:'星空电台上线',text:'我们正式上线了。'}])
assert.equal(links[0].name,'星空电台')
const sample=makeCinemaSamples(),bucket={}
sample.record(bucket,20000,1,'今天终于做完了。','联系方式 123456789')
sample.record(bucket,20000,2,'我的密码不能透露。','演示')
sample.finish(bucket)
assert.equal(bucket.cinemaRows.length,1)
assert(!bucket.cinemaRows[0].topic)
console.log('OK: cluster, incomplete projects, dated evidence, alternate films, hidden quotations and sensitive titles')

'use strict'
// Same statistics and excerpt collection as a desktop import. No network or model.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const files=['desktop/journey-data.js','desktop/cinema-samples.js','annual/skills-data.js','annual/metrics.js','src/stats.js']
const {journeySample,journeyPortrait,journeyChanges,makeReport}=new Function(
  files.map(file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')).join('\n')+
  '\nreturn {journeySample,journeyPortrait,journeyChanges,makeReport}'
)()

const chats=JSON.parse(JSON.stringify(journeySample()))
assert.deepEqual(chats,journeySample())
assert.equal(chats.length,new Set(chats.map(c=>c.id)).size)
const report=makeReport()
const speaker=new Set(),replies=new Set()
let previousTime=0
for(const chat of chats){
  report.add(chat)
  for(const {role,content,create_time} of chat.messages){
    assert.ok(['user','assistant'].includes(role))
    assert.ok(Number.isInteger(create_time)&&create_time>previousTime)
    previousTime=create_time
    assert.ok(content.trim().length>5)
    const target=role==='user'?speaker:replies
    assert.ok(!target.has(content))
    target.add(content)
  }
}
assert.ok(speaker.size>=70&&speaker.size<=100&&replies.size>0)
const {reports}=report.finish()
assert.equal(reports[0].total,speaker.size)
assert.equal(reports[0].replies,replies.size)
const years=[2024,2025,2026].map(year=>{
  const rows=reports[year].cinemaRows
  assert.equal(rows.length,reports[year].total)
  assert.ok(rows.every(row=>row.date.startsWith(year+'-')&&speaker.has(row.text)&&!replies.has(row.text)))
  return {year,rows}
})
const rows=years.flatMap(group=>group.rows)
assert.deepEqual(rows,reports[0].cinemaRows)
const stories=new Set(rows.map(r=>r.topic.split(' · ')[0]))
assert.deepEqual(stories,new Set(['纸桥实验','课堂摄影','物理实验网页']))
const bridge=rows.filter(r=>r.topic.includes('纸桥'))
assert.match(bridge[0].text,/A4/)
assert.match(bridge.at(-1).text,/失败.*展柜/)
assert.ok(bridge.some(row=>row.date.startsWith('2024')&&/第二枚.*塌了/.test(row.text)))
assert.ok(bridge.some(row=>row.date.startsWith('2025')&&/手风琴.*还站着/.test(row.text)))
assert.ok(bridge.some(row=>row.date.startsWith('2026')&&/学生自己设计.*承重测试/.test(row.text)))
assert.ok(bridge.some(row=>/办成了纸桥展览/.test(row.text)))

const before=JSON.stringify(years)
for(const group of [...years,{rows}]){
  const portrait=journeyPortrait(group.rows)
  assert.deepEqual(portrait.map(r=>r.name),['思维方式','学习习惯','创造力','决策偏好'])
  assert.deepEqual(portrait,journeyPortrait(group.rows))
  for(const {count,label,detail,refs} of portrait){
    assert.ok(label&&detail&&count>0&&count<=group.rows.length)
    assert.ok(refs.length>0&&refs.length<=Math.min(3,count))
    assert.ok(refs.every(ref=>group.rows.includes(ref)))
    assert.equal(refs.length,new Set(refs.map(ref=>ref.text)).size)
  }
}
const changes=journeyChanges(years)
assert.deepEqual(changes,journeyChanges(years))
for(const items of [changes.skills,changes.interests]){
  assert.ok(items.length>=3&&items.length<=6)
  assert.equal(new Set(items.map(item=>item.name)).size,items.length)
  for(const {counts,refs} of items){
    assert.equal(counts.length,years.length)
    assert.equal(refs.length,years.length)
    years.forEach(({rows},i)=>{
      assert.ok(counts[i]>=0&&counts[i]<=rows.length)
      if(!counts[i])assert.equal(refs[i],null)
      else assert.ok(rows.includes(refs[i]))
    })
  }
}
const [early,middle,late]=changes.interests.find(item=>item.name==='编程开发').counts
assert.ok(early<middle&&middle<late)
assert.deepEqual(changes.interests.find(item=>item.name==='展览策划').counts.slice(0,2),[0,0])
assert.equal(JSON.stringify(years),before)

// Neither assistant text, copied material, code nor the generated title is a user signal.
const ignored=[
  {topic:'为什么我决定写代码',text:'嗯，好的。'},
  {text:'我想设计一款游戏。为什么要做实验？',role:'assistant'},
  {text:'「我决定把实验做成网页」'},
  {text:'请看这段话。\n> Why did I choose to build a game?'},
  {text:'```js\n// Why did I design a game?\n```'},
  {text:'助手：我选择设计游戏关卡。'}
]
for(const empty of [[],ignored,[{text:'我还没试过。'}]]){
  assert.ok(journeyPortrait(empty).every(r=>r.count===0&&!r.refs.length&&r.label==='线索不足'))
}
assert.deepEqual(journeyChanges([]),{skills:[],interests:[]})
assert.deepEqual(journeyChanges([{year:2026,rows:ignored}]),{skills:[],interests:[]})
const one={text:'为什么这张照片会模糊？为什么会有重影？'}
const idea=journeyPortrait([one])[0]
assert.equal(idea.count,1)
assert.equal(idea.refs[0],one)
assert.match(idea.detail,/仅见一个例子/)
const game={text:'I want to design a game and test a game level.'}
const games=journeyChanges([
  {year:2023,rows:[game]},
  {year:2024,rows:[]},
  {year:2025,rows:[{text:'我喜欢这个游戏。今天设计了一份食谱。'}]}
])
assert.deepEqual(games.skills.find(item=>item.name==='玩法设计').counts,[1,0,0])
assert.deepEqual(games.interests.find(item=>item.name==='游戏设计').counts,[1,0,1])

// More messages with the same topic share should rank below a real change in share.
const counts=(n,text)=>Array.from({length:n},()=>({text}))
const ranked=journeyChanges([
  {year:2024,rows:[...counts(3,'我喜欢摄影。'),...counts(3,'天气真好。')]},
  {year:2025,rows:[...counts(30,'我喜欢摄影。'),...counts(30,'我喜欢跑步。')]}
])
assert.equal(ranked.interests[0].name,'运动健身')
assert.equal(ranked.interests[1].name,'摄影记录')
console.log('OK: three-year sample, speaker isolation, evidence links, missing years, weighted topic trends')

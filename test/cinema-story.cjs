'use strict'
// No browser or account. Exercise real public ZIPs as well as a synthetic
// same-year deep reading with intentionally mismatched AI prose and evidence.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const JSZip=require('jszip')
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name))
const src=['desktop/cinema-story.js','annual/skills-data.js','annual/metrics.js','src/stats.js']
const {cinemaDraft,exampleReport,makeReport}=new Function(src.map(name=>read(name).toString()).join('\n')+'\nreturn {cinemaDraft,exampleReport,makeReport}')()
function validate(draft,theme,rows){
  const {title,skills,lines}=draft
  assert.equal(draft.theme,theme)
  assert.ok(title.length>=5&&title.length<=14)
  assert.ok(skills.length>=3&&skills.length<=6)
  assert.equal(new Set(skills).size,skills.length)
  assert.equal(lines.length,4)
  assert.equal(new Set(lines.map(l=>l.text)).size,4)
  for(const [i,line] of lines.entries()){
    if(i)assert.ok(lines[i-1].date<=line.date)
    assert.ok([...line.text].length<=44)
    assert.ok(rows.some(row=>row.date===line.date&&row.text.includes(line.text)),line.text)
  }
}
async function fromZip(key,theme){
  const zip=await JSZip.loadAsync(read('docs/stories/'+key+'.zip'),{checkCRC32:true})
  const chats=JSON.parse(await zip.file('conversations.json').async('string'))
  const report=makeReport(),rows=[]
  for(const chat of chats){
    report.add(chat)
    for(const {message:m} of Object.values(chat.mapping)){
      if(m?.author.role!=='user')continue
      const d=new Date(m.create_time*1000)
      const date=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
      rows.push({date,text:m.content.parts[0]})
    }
  }
  const b=report.finish().reports[2026]
  const draft=cinemaDraft(b,null,rows)
  validate(draft,theme,rows)
  assert.deepEqual(cinemaDraft(b,null,rows),draft)
  console.log(key,draft.theme,draft.title,draft.lines.map(line=>line.date).join(' '))
}
async function main(){
  await fromZip('game','game')
  await fromZip('teacher','physics')
  assert.equal(cinemaDraft(exampleReport().reports[2026],null).theme,'photo')
  const rows=['我希望把这个网页做成独立的软件。','导入特别大的文件，桌面版总是报错。','我决定把数据分批处理。','今天终于发布了新版。'].map((text,i)=>({date:'2026-0'+(i+1)+'-01',text}))
  const chapters=rows.map(({date,text})=>({body:'这是模型改写的内容。',source:{date,role:'user',excerpt:text}}))
  const reading={year:2026,reports:{story:{title:'我的第一个版本',chapters}},growth:{skills:[{name:'文件解析'}]}}
  const picked=cinemaDraft({year:2026},reading)
  validate(picked,'code',rows)
  assert.equal(picked.skills[0],'文件解析')
  assert.equal(picked.title,'我的第一个版本')
  const other=cinemaDraft({year:2025},reading)
  assert.deepEqual(other.lines,[])
  assert.ok(!other.skills.includes('文件解析'))
  const cases=[
    {date:'2026-01-02',text:'第一个问题很值得记录。'},
    {date:'2026-01-04',text:'第一个问题很值得记录！'},
    {date:'2025-12-12',text:'不在本次年份。'},
    {date:'2026-02-04',text:'含有敏感号码 +86 130-0000-0000。'},
    {date:'2026-03-08',text:'邮件可以发到 test@example.com。'},
    {date:'2026-06-08',text:'API_KEY=example_demo'},
    {date:'2026-08-28',text:'不是本人发言。',role:'assistant'}
  ]
  assert.deepEqual(cinemaDraft({year:2026},null,cases).lines,[cases[0]])
  assert.deepEqual(cinemaDraft({year:2026},null,rows.map(({text})=>({text}))).lines.map(l=>l.date),['','','',''])
  console.log('OK: original words, year isolation, untrusted prose, deduplication, screening, undated excerpts')
}
main().catch(e=>{console.error(e);process.exitCode=1})

const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {resolve}=require('node:path')
const read=name=>readFileSync(resolve(__dirname,'..',name),'utf8')
const code=read('annual/skills-data.js')
const makeSkillSignals=new Function(code+'\nreturn makeSkillSignals')()
function collect(chats){
  const engine=makeSkillSignals(),b={chats:0}
  for(const messages of chats){
    const c={title:'标题不应进入结果'}
    for(const [date,str] of messages){
      const ts=Date.parse(date+'T12:00:00Z')
      engine.message(b,c,Math.floor(ts/86400000),ts,str)
    }
    b.chats++
  }
  engine.finish(b)
  assert.deepEqual(Object.keys(b).sort(),['chats','practice'])
  assert.ok(b.practice.length<=6)
  for(const item of b.practice){
    assert.ok(item.name.length>=2&&item.name.length<=6)
    assert.ok(item.detail&&item.reuse)
    assert.ok(item.days<=item.count&&item.chats<=item.count)
    assert.ok(item.refs.length<=3&&item.refs.length>=1)
    assert.ok(['练习','探索'].includes(item.kind))
    assert.ok(!JSON.stringify(item).includes('标题不应进入结果'))
    assert.deepEqual(item.refs.map(r=>r.date),item.refs.map(r=>r.date).sort())
    for(const r of item.refs){
      assert.equal(r.role,'user')
      assert.ok(chats[r.chat-1].some(([d,s])=>d===r.date&&s.includes(r.excerpt)))
      assert.ok(r.excerpt.length>0&&r.excerpt.length<=150)
      assert.equal(Buffer.from(r.excerpt).toString('utf8'),r.excerpt)
    }
  }
  return b.practice
}
const inputs=(...strings)=>strings.map(s=>['2026-04-30',s])
const weak=['你好','我喜欢蓝色的海报','一篇论文','Python','我拍下了订单','可以再具体一点吗？','你说的这句“我写了文章”是什么意思？','以下是示例，我修改了文章。','我写了文案。联系 me@example.org','翻译这段：我调试了代码。','He said I fixed the code.','> I compared the proposals.']
assert.deepEqual(collect([inputs(...weak)]),[])
for(const s of ['帮我改一下这段文案。','我想重写文案。','如果我写了文案，要怎么测试？','Please edit the draft.','I have not revised my draft.']){
  const result=collect([inputs(s,s,s)])
  assert.equal(result[0]?.kind,'探索',s)
  assert.equal(result[0].count,3)
  assert.equal(result[0].refs.length,1)
}
const performed=[
  ['我又写了一篇文章。','文字编辑'],['我对两份方案比较了优缺点。','方案取舍'],['我把海报的配色改成了蓝色。','版面设计'],
  ['I planned my trip to the lake.','路线规划'],['I verified the original sources.','资料核验'],
  ['I analyzed the experimental data.','实验分析'],['I solved the equation.','原理推演'],
  ['I fixed a Python bug.','代码调试'],['我用 Python 整理了照片。','脚本处理'],['I prepared dinner.','餐食安排']
]
for(const [str,name] of performed){
  assert.equal(collect([inputs(str)]).find(x=>x.name===name)?.kind,'练习',str)
}
const chats=[
  [['2026-05-06','我想重写文章。'],['2024-02-29','怎么修改文章？']],
  [['2024-12-31','请帮我润色文章。'],['2025-01-01','我重写了这篇文章。'],['2026-05-06','帮我精简文章。']]
]
const [tracked]=collect(chats)
assert.deepEqual([tracked.count,tracked.chats,tracked.days],[5,2,4])
assert.deepEqual(tracked.refs.map(x=>[x.date,x.chat]),[['2024-02-29',1],['2025-01-01',2],['2026-05-06',2]])
assert.equal(tracked.kind,'练习')
const long='🌸'.repeat(300)+'我用 Python 整理了照片。'+'🪸'.repeat(4000)
assert.match(collect([inputs(long)])[0].refs[0].excerpt,/我用 Python 整理了照片/)
assert.equal(collect([inputs(...performed.map(p=>p[0]))]).length,6)
const repeated=collect([Array.from({length:10000},()=>['2026-12-31','请帮我检查代码报错。'])])
assert.equal(repeated[0].count,10000)
assert.equal(repeated[0].kind,'探索')
assert.equal(repeated[0].refs.length,1)

// Exercise the real year and branch filtering when built into the annual worker.
const stats=read('src/stats.js')
const hooks=read('annual/metrics.js')
{
  const {exampleReport,makeReport}=new Function([code,hooks,stats,'return {exampleReport,makeReport}'].join('\n'))()
  const r=makeReport()
  const msg=(role,year,content)=>({role,content,create_time:+new Date(year,1,11,1,5)/1000})
  const chat={id:'a',current_node:'b',mapping:{
    a:{message:msg('user',2025,'我推导了公式。')},
    b:{parent:'a',message:msg('user',2026,'请帮我重写文章。')},
    c:{parent:'a',message:msg('user',2026,'I fixed my code.')},
  }}
  r.add(chat);r.add(chat)
  r.add({messages:[msg('assistant',2026,'我写了文章。'),{...msg('user',2026,'我写了文章。'),metadata:{is_visually_hidden_from_conversation:true}}]})
  const all=r.finish().reports
  assert.equal(all[0].practice.length,2)
  assert.deepEqual(all[2025].practice.map(x=>x.name),['原理推演'])
  assert.deepEqual(all[2026].practice.map(x=>x.name),['文字编辑'])
  assert.equal(all[2026].practice[0].count,1)
  assert.equal(all[2026].practice[0].kind,'探索')
  const demo=exampleReport().reports[2026].practice
  assert.ok(demo.length>=5)
  assert.ok(demo.some(x=>x.kind==='练习'))
  console.log('Annual example',demo.map(x=>x.name+' · '+x.kind))
}
console.log('PASS bounded evidence, ordering, dates, coverage, quotes and requests, Chinese and English practice signals.')

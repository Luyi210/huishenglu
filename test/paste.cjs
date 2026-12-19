// Local synthetic inputs only. This also tests both readers with the same day-only records.
const {readFileSync}=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const source=f=>readFileSync(path.join(__dirname,'..',f),'utf8')
const code=['annual/paste.js','src/stats.js','ai/corpus.js'].map(source).join('\n')
const {parsePastedTurns:parse,pastedDay:day,makePastedChats:collect,makeReport,makeCorpus}=new Function(code+'\nreturn {parsePastedTurns,pastedDay,makePastedChats,makeReport,makeCorpus}')()
const user=content=>({role:'user',content})
const answer=content=>({role:'assistant',content})
const cn='你说：给照片起个名字。\r\n这是我拍的。\r\nChatGPT 说：\r\n可以叫渡口。\r\n你说：\r\n我想保留地名。'
assert.deepEqual(parse(cn).messages,[user('给照片起个名字。\n这是我拍的。'),answer('可以叫渡口。'),user('我想保留地名。')])
assert.deepEqual(parse('### You said:\nMy question\n### ChatGPT said:\nReply\n**User:** Next\n**Assistant**: Answer!').messages,[user('My question'),answer('Reply'),user('Next'),answer('Answer!')])
assert.deepEqual(parse('跳至内容\n聊天记录\n\u200b你說：\n我試過了\nChatGPT 說：不錯\n用戶：\n下一步呢？').messages,[user('我試過了'),answer('不錯'),user('下一步呢？')])
assert.deepEqual(parse('You\nA\nChatGPT\nB\nMe: C\nAI: D').messages,[user('A'),answer('B'),user('C'),answer('D')])
assert.equal(parse('BANNER\n你说：原文').skipped,true)
assert.deepEqual(parse('System: EXCLUDED\n你说：原文\n助手：建议\nTool: output\n用户：尝试\n系统：other').messages,[user('原文'),answer('建议'),user('尝试')])
assert.deepEqual(parse('你说：示例\n~~~js\nChatGPT: not a role\n~~~\nChatGPT 说：答复').messages,[user('示例\n~~~js\nChatGPT: not a role\n~~~'),answer('答复')])
assert.match(parse('你说：\n~~~\nChatGPT：答案').error,/代码/)
assert.match(parse('你说：问题 ChatGPT 说：回答').error,/角色标记/)
assert.match(parse('ChatGPT said: Only the assistant',true).error,/没有找到你的发言/)
assert.match(parse('前言\nAssistant: 不属于我的话',true).error,/没有找到你的发言/)
const plain='我正在试着整理照片。\n最后一张是渡口。'
assert.match(parse(plain).error,/发言人/)
assert.equal(parse(plain).unmarked,true)
assert.equal(parse(plain).messages.length,0)
assert.deepEqual(parse(plain,true).messages,[user(plain)])
assert.equal(parse(cn,true).assistant,1)
assert.match(parse('  \n ',true).error,/请粘贴/)
assert.match(parse('x'.repeat(80001),true).error,/8 万/)
assert.match(parse('我：问题\n'.repeat(301)).error,/300/)

const today=new Date(2026,10,5,1)
for(const bad of ['1970-02-29','2024-02-30','2025-00-11','2026-12-01','2026-02-3','1968-12-31','','2026-11-06']){
  assert.equal(day(bad,today),null,bad)
}
for(const date of ['1970-01-01','2024-02-29','2024-03-10','2024-11-03','2026-11-05']){
  const local=new Date(day(date,today)*1000)
  assert.deepEqual([local.getFullYear(),local.getMonth()+1,local.getDate(),local.getHours()],[...date.split('-').map(Number),12])
}
const first={text:cn,date:'2024-02-29',own:false}
const second={text:plain,date:'2025-03-01',own:true}
const blank={text:'',date:'',own:false}
const chats=collect([first,second,blank])
assert.equal(chats.length,2)
assert.equal(chats[0].title,'手动对话 1')
assert.equal(chats[1].title,'手动对话 2')
assert.ok(chats[0].messages.every(x=>x.create_time===day(first.date)))
assert.deepEqual(chats[1].messages,[{...user(plain),create_time:day(second.date)}])
assert.throws(()=>collect([blank]),/请先填写/)
assert.throws(()=>collect([first,{...second,date:''}]),/第 2 段.*有效/)
assert.throws(()=>collect([first,{...second,own:false}]),/发言人/)
assert.throws(()=>collect(Array(41).fill(first)),/40 段/)
assert.throws(()=>collect(Array(6).fill({...second,text:'x'.repeat(80000)})),/40 万/)

const stat=makeReport(),deep=makeCorpus(0,true)
for(const chat of chats){stat.add(chat);deep.add(chat)}
const years=stat.finish().reports
assert.equal(years[0].days,2)
assert.equal(years[0].chats,2)
assert.equal(years[2024].total,2)
assert.equal(years[2024].replies,1)
assert.equal(years[2025].total,1)
assert.equal(years[2025].replies,0)
const corpus=deep.finish()
assert.equal(corpus.counts.user,3)
assert.equal(corpus.counts.assistant,0)
Promise.all(corpus.files.map(async file=>JSON.parse(await file.text()))).then(items=>{
  assert.deepEqual(items.flat().map(r=>r.date),[first.date,first.date,second.date])
  assert.ok(items.flat().every(r=>r.role==='user'&&!r.text.includes('可以叫渡口')))
  console.log('PASS pasted dates, language labels, speaker confirmation, limits, separate chats, report and user-only corpus.')
}).catch(err=>{console.error(err);process.exitCode=1})

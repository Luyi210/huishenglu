const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const JSZip=require('jszip')
const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href
const dir=process.env.OUTPUT||'/private/tmp/wenji-review'
const f=(name,body)=>({name,buffer:Buffer.from(body),mimeType:name.endsWith('zip')?'application/zip':'application/json'})
const stamp=t=>Date.parse(t)/1000
const msg=(id,parent,role,t,text,metadata={})=>({id,parent,message:{id,author:{role},create_time:stamp(t),content:{content_type:'text',parts:[text]},metadata}})
function sample(){
  const a={id:'a',title:'私密代号 <img src=x onerror=alert(1)>',current_node:'z',mapping:{
    root:{id:'root',parent:null,message:null},
    a:msg('a','root','user','2025-12-31T15:58Z','私密代号 写一个故事😀 {} 演讲稿'),
    b:msg('b','a','assistant','2025-12-31T15:59Z','第一段回复'),
    c:msg('c','b','user','2026-01-01T01:01Z','请解释原理。'),
    old:msg('old','b','user','2026-01-01T01:02Z','edited'),
    d:msg('d','c','user','2026-01-01T01:03Z','hidden',{is_visually_hidden_from_conversation:true}),
    z:msg('z','d','assistant','2026-01-01T01:04Z','第二段回复')
  }}
  const b={conversation_id:'b',mapping:{
    k:msg('k',null,'user','2026-01-02T12:00Z','我的研究课题'+' 天文学{🌠} " \\'.repeat(14000)),
    m:msg('m','k','user','2026-01-02T12:01Z','请解释物理原理'),
    n:msg('n','m','user','','没有时间'),
    p:msg('p','n','tool','2026-01-02T12:03Z','tool')
  }}
  return [a,b]
}
async function zip(files,compression='DEFLATE'){
  const archive=new JSZip()
  for(const [name,v] of Object.entries(files)) archive.file(name,typeof v==='string'?v:JSON.stringify(v))
  return f('test.zip',await archive.generateAsync({type:'nodebuffer',compression}))
}
// Exercise both worker entry points directly from source without rebuilding the pages.
async function checkWorkers(){
  const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
  const common=['annual/skills-data.js','annual/metrics.js','src/stats.js','src/import.js'].map(read).join('\n')
  const deep=['ai/corpus.js','ai/worker.js'].map(read).join('\n')
  async function run(inputs,ai){
    const events=[],postMessage=value=>events.push(value),self={postMessage}
    new Function('self','postMessage',common+(ai?'\n'+deep:''))(self,postMessage)
    const files=inputs.map(x=>new File([x.buffer],x.name,{type:x.mimeType}))
    await self.onmessage({data:ai?{files,year:0,userOnly:true}:files})
    return events.at(-1)
  }
  const chat=id=>({conversation_id:id,current_node:'u',mapping:{
    u:msg('u',null,'user','2026-01-17T12:00Z','虚构消息'+id)
  }})
  const a=chat('a'),b=chat('b')
  const paste=new Function(read('annual/paste.js')+'\nreturn makePastedChats')()
  const scenarios=[
    [[await zip({'User Online Activity/Conversations/conversations-000.json':[a],
      'User Online Activity/Conversations/conversations-001.json':[a,b],
      'user.json':'ignore','__MACOSX/conversations.json':'ignore'})],2],
    [[await zip({'conversations_002.json':[a],'CONVERSATIONS.003.JSON':[b]},'STORE')],2],
    [[f('我的导出.JSON',JSON.stringify([a])),f('另一个分卷.json',JSON.stringify({conversations:[a,b]}))],2],
    [[f('conversations.json',JSON.stringify(paste([{date:'2025-01-01',text:'你说：虚构提问\nChatGPT 说：虚构回答'}])))],1]
  ]
  const corrupt=await zip({'conversations.json':[a]},'STORE')
  const index=corrupt.buffer.indexOf('虚构消息a')
  assert.ok(index>=0)
  corrupt.buffer[index+Buffer.byteLength('虚构消息')]='b'.charCodeAt(0)
  const mismatch=await zip({'conversations.json':[a]})
  mismatch.buffer[mismatch.buffer.indexOf('conversations.json')]='x'.charCodeAt(0)
  const invalid=[corrupt,mismatch,await zip({'other.json':[a]}),f('part.json','[{"title":"虚构消息",}]')]
  for(const ai of [false,true]){
    for(const [files,n] of scenarios){
      const response=await run(files,ai)
      assert.deepEqual(Object.keys(response),['result'],response.error)
      const data=ai?response.result.counts:response.result.reports[0]
      assert.equal(data.chats,n)
      assert.equal(ai?data.user:data.total,n)
      if(ai)assert.equal(data.assistant,0)
    }
    for(const file of invalid){
      const response=await run([file],ai)
      assert.deepEqual(Object.keys(response),['error'])
      assert.match(response.error,/ZIP|压缩包|对话 JSON/)
      assert.doesNotMatch(response.error,/虚构消息/)
    }
  }
  console.log('OK source workers, split exports, renamed files, paste, deduplication and invalid data')
}
;(async()=>{
  await checkWorkers()
  if(process.argv.includes('--workers-only'))return
  fs.mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
  try {
    const page=await browser.newPage({timezoneId:'Asia/Shanghai',acceptDownloads:true,reducedMotion:'reduce'})
    const errors=[],external=[]
    page.setDefaultTimeout(7000)
    page.on('pageerror',err=>errors.push(err.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('request',r=>{if(/^https?:/i.test(r.url())) external.push(r.url())})
    await page.goto(url)
    await page.click('#guideBtn')
    await page.click('#dismiss')
    await page.click('#privacyBtn')
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog',{state:'hidden'})
    const [a,b]=sample()
    const bundles=[
      await zip({'root/conversations-000.json':[a],'root/conversations-001.json':[a,b],'user.json':'not-json','images/shot.jpg':'ignore'}),
      await zip({'conversations.json':[a,b]},'STORE'),
      [f('conversations_1.json',JSON.stringify([a])),f('conversations_2.json',JSON.stringify([b]))],
      f('conversations.json',JSON.stringify({conversations:[a,b]}))
    ]
    for(const file of bundles) {
      await page.setInputFiles('#picker',file)
      await page.waitForSelector('#story:not([hidden]), [role=alert]')
      const issue=await page.locator('[role=alert]').allTextContents()
      assert.deepEqual(issue,[])
      const {total,chats,replies,days,streak,longest,first,last}=await page.evaluate(()=>current())
      assert.deepEqual([total,chats,replies,days,streak,longest.count],[4,2,2,3,3,2])
      assert.match(first.text,/私密代号/)
      assert.equal(last.text,'请解释物理原理')
      assert.deepEqual(await page.evaluate(()=>[reading.fallback,reading.noTime]),[1,1])
      await page.click('#privateBtn')
      assert.match(await page.innerText('#dialogBody'),/私密代号/)
      assert.equal(await page.locator('#dialogBody img').count(),0)
      await page.click('#exportStory')
      assert.equal(await page.isChecked('#privateText'),true)
      await page.check('#promptText')
      assert.match(await page.inputValue('#preview'),/请根据下方/)
      await page.click('#dismiss')
      await page.click('#textBtn')
      assert.doesNotMatch(await page.inputValue('#preview'),/私密代号|edited|hidden/)
      await page.check('#privateText')
      assert.match(await page.inputValue('#preview'),/私密代号/)
      await page.uncheck('#privateText')
      const txt=page.waitForEvent('download')
      await page.click('#saveText')
      const dl=await txt
      const fileText=fs.readFileSync(await dl.path(),'utf8')
      assert.match(fileText,/4 条消息/)
      assert.doesNotMatch(fileText,/私密代号/)
      await page.selectOption('#year','2026')
      assert.deepEqual(await page.evaluate(()=>[current().total,current().replies,current().days,current().chats]),[3,1,2,2])
      await page.selectOption('#year','2025')
      assert.deepEqual(await page.evaluate(()=>[current().total,current().replies,current().days,current().chats]),[1,1,1,1])
      await page.click('#steps button:nth-child(5)')
      await page.click('summary')
      assert.equal(await page.locator('#story img').count(),0)
      assert.match(await page.innerText('#story'),/私密代号/)
      await page.click('#steps button:last-child')
      const png=page.waitForEvent('download')
      await page.click('#picBtn')
      const bytes=fs.readFileSync(await (await png).path())
      assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1080,1440])
      await page.click('#exit')
      assert.equal(await page.evaluate(()=>!reading&&!el('spread').textContent&&!el('picker').value),true)
      console.log('OK',Array.isArray(file)?'2 split files':file.name)
    }
    for(const file of [f('bad.zip','oops'),f('data.json','[{"title":'),f('empty.json','[]'),await zip({'only.json':[a]})]){
      await page.setInputFiles('#picker',file)
      await page.waitForSelector('[role=alert]')
      await page.click('#dismiss')
    }
    console.log('OK rejected 4 invalid inputs')
    for(const width of [320,390,768,1024,1366]){
      await page.setViewportSize({width,height:width<400?740:800})
      const check=async label=>{
        const delta=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
        assert.equal(delta,0,label+' overflow at '+width)
      }
      await check('home')
      await page.click('#demo')
      for(let i=0;i<7;i++){
        await check('slide'+i)
        await page.click('#forward')
      }
      await page.click('#exit')
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(external,[])
    console.log('OK five widths, all seven chapters, 0 external requests, 0 console errors')
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

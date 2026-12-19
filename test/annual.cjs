const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const JSZip=require('jszip')
const url=pathToFileURL(path.resolve(__dirname,'../年度故事.html')).href
const dir='/private/tmp/wenji-review'
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
 try{
  fs.mkdirSync(dir,{recursive:true})
  const page=await browser.newPage({timezoneId:'Asia/Shanghai',reducedMotion:'reduce',acceptDownloads:true})
  const issues=[],over=[]
  page.setDefaultTimeout(4000)
  page.on('console',msg=>{if(msg.type()==='error') issues.push(msg.text())})
  page.on('pageerror',e=>{issues.push(e.message);console.error(e.message)})
  page.on('request',r=>{if(/^https?:/i.test(r.url())) issues.push(r.url())})
  await page.goto(url)
  async function shot(name){await page.screenshot({path:dir+'/'+name+'.png',fullPage:true})}
  const click=sel=>page.click(sel)
  for(const width of [1440,390,320,768,1024]){
    await page.setViewportSize({width,height:width===1440?900:width===390?844:width===320?670:768})
    const check=async name=>{
      if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))over.push([width,name])
      if(width===1440||width===390||width===320&&['home',7].includes(name))await shot('a'+width+name)
    }
    await check('home')
    await click('#demo')
    assert.equal(await page.locator("#steps button").count(),22)
    for(let i=0;i<22;i++){
      const key=await page.getAttribute('#spread','data-chapter')
      assert.equal(await page.locator('#spread>.figure').count(),1,key)
      if(width===1440)assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),key)
      await check(i)
      if(key==='quiz'){
        await click('#guess3')
        assert.match(await page.innerText('#spread'),/猜中了/)
        if(width===1440)await shot('reveal')
      }
      if(key==='topics'){await click('#t0');await click('summary');await click('#dismiss')}
      if(key==='letter'){await click('#privateBtn');if(width===1440)await shot('annual-letter');await click('#exportStory');await click('#dismiss')}
      const popup={book:'#longText',phrase:'#say',recurring:'#repeat',shift:'#contrast',return:'#backAgain'}[key]
      if(popup&&width===390){
        await click(popup)
        await shot('extra'+i)
        const details=await page.innerText('#dialogBody')
        if(key==='phrase')assert.match(details,/再具体一点/)
        if(key==='recurring')assert.match(details,/第一卷胶片/)
        if(key==='return')assert.match(details,/老照相馆/)
        await click('#dismiss')
      }
      if(key==='future'&&width===390){
        await click('#write')
        assert.equal(await page.isDisabled('#sealBtn'),true)
        await page.fill('#note','留给明年的小秘密')
        const download=page.waitForEvent('download')
        await click('#sealBtn')
        const file=await download
        assert.match(fs.readFileSync(await file.path(),'utf8'),/留给明年的小秘密/)
        await click('#doneNote')
        assert.equal(await page.locator('#note').count(),0)
      }
      if(key==='share'&&width===390){
        await click('#textBtn')
        assert.doesNotMatch(await page.inputValue('#preview'),/留给明年|再具体一点|老照相馆/)
        await page.check('#privateText')
        assert.match(await page.inputValue('#preview'),/老照相馆/)
        assert.doesNotMatch(await page.inputValue('#preview'),/留给明年的小秘密/)
        await click('#dismiss')
      }
      if(key==='share'&&width===1440){
        const dl=page.waitForEvent('download')
        await click('#picBtn')
        const file=await dl
        await file.saveAs(dir+'/postcard.png')
      }
      await click('#forward')
    }
    await click('#directory')
    if(width===390)await shot('toc')
    await page.locator('[data-go]',{hasText:'久别重逢'}).click()
    assert.match(await page.innerText('#spread'),/久别重逢/)
    await page.selectOption('#year','0')
    assert.equal(await page.evaluate(()=>current().year),0)
    await click('#exit')
  }
  const zipped=new JSZip()
  for(let i=0;i<2;i++){
    const m={author:{role:'user'},content:{parts:['<img src=bad> 私人提问 '+i]},create_time:1790000000-31536000*i}
    const item={id:String(i),current_node:'x',mapping:{x:{message:m,parent:null}}}
    zipped.file('User Online Activity/Conversations/conversations-00'+i+'.json',JSON.stringify([item]))
  }
  const buffer=await zipped.generateAsync({type:'nodebuffer',compression:'DEFLATE'})
  await page.setInputFiles('#picker',{name:'test.zip',mimeType:'application/zip',buffer})
  await page.waitForSelector('#opening')
  assert.equal(await page.locator('#steps button').count(),4)
  assert.doesNotMatch(await page.innerText('body'),/私人提问/)
  assert.equal(await page.evaluate(()=>current().year),2026)
  await click('#opening')
  assert.match(await page.innerText('#modal'),/私人提问/)
  assert.equal(await page.locator('img').count(),0)
  await click('#dismiss')
  await page.selectOption('#year','0')
  assert.equal(await page.evaluate(()=>current().total),2)
  assert.equal(await page.locator('#steps button').count(),6)
  await click('#music')
  assert.equal(await page.getAttribute('#music','aria-pressed'),'true')
  await click('#music')
  await click('#auto')
  assert.equal(await page.getAttribute('#auto','aria-pressed'),'true')
  await click('#rulesBtn')
  assert.equal(await page.getAttribute('#auto','aria-pressed'),'false')
  await click('#dismiss')
  await click('#exit')
  assert.deepEqual(issues,[])
  assert.deepEqual(over,[])
  console.log('OK 22 chapters, short histories, directory, time letter, quiz, citations, download, private letter, ZIP, year switch, music and playback toggles. 5 widths, no external requests, no browser errors.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

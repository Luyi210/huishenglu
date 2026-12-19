// Intercept every network navigation. Opening the settings link cannot submit an export request.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve,join}=require('node:path')
const {mkdtempSync,existsSync}=require('node:fs')
const {tmpdir}=require('node:os')
const JSZip=require('jszip')
const dest='https://chatgpt.com/settings/data-controls'
const images=mkdtempSync(join(tmpdir(),'echo-export-'))
const years=['2025','2026']
;(async()=>{
  const zip=new JSZip()
  years.forEach((year,i)=>zip.file('files/Conversations/conversations-00'+i+'.json',JSON.stringify([{id:'draft'+i,title:'虚构问题',messages:[
    {role:'user',content:'该怎样做物理实验？',create_time:year+'-04-15T12:35:00Z'}]}])))
  const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'})
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
  try{
    const ctx=await browser.newContext({reducedMotion:'reduce'})
    const external=[],errors=[]
    await ctx.route('**/*',route=>{
      const req=route.request(),url=req.url()
      if(url.startsWith('file:')||url.startsWith('blob:'))return route.continue()
      external.push([req.method(),url,req.headers().referer||''])
      if(url===dest)return route.fulfill({status:200,contentType:'text/html',body:'<title>Fictional data controls</title>'})
      return route.abort()
    })
    const page=await ctx.newPage()
    page.setDefaultTimeout(5000)
    ctx.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message))
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&(!modal.open||modal.scrollWidth<=modal.clientWidth+1)))
    const click=selector=>page.click(selector)
    for(const file of ['index.html','年度故事.html'].filter(s=>existsSync(s))){
      external.length=0
      const url=pathToFileURL(resolve(file)).href
      await page.setViewportSize({width:1280,height:800})
      await page.goto(url)
      assert.equal(await page.getAttribute('#officialExport','href'),dest)
      assert.doesNotMatch(await page.content(),/rewind|_manifest\.json|8765\/archive|同步到 SQLite|@@export.css@@/i)
      assert.deepEqual(external,[])
      for(const action of ['#officialExport','#jumpExport']){
        const popup=ctx.waitForEvent('page')
        await click(action)
        const target=await popup
        await target.waitForLoadState('domcontentloaded')
        assert.equal(target.url(),dest)
        assert.equal(await target.evaluate(()=>window.opener===null),true)
        await target.close()
        assert.equal(page.url(),url)
        assert.ok(await page.isVisible('#ready'))
      }
      const guide=await page.innerText('#exportGuide')
      for(const term of ['数据控制','导出数据','确认','7 天','24 小时','无需解压','JSON'])assert.ok(guide.includes(term))
      await fit()
      await page.screenshot({path:join(images,file+'-guide.png')})
      await click('#markRequested')
      assert.ok(await page.isVisible('#requestNote'))
      await page.keyboard.press('Escape')
      await click('#guideBtn')
      assert.equal(await page.getAttribute('#markRequested','aria-pressed'),'true')
      for(const width of [320,390,768,1024,1440]){
        await page.setViewportSize({width,height:760})
        await fit()
        if(width===390)await page.screenshot({path:join(images,file+'-mobile.png')})
      }
      await click('#markRequested')
      assert.equal(await page.isVisible('#requestNote'),false)
      assert.deepEqual(external,[['GET',dest,''],['GET',dest,'']])
      const picker=page.waitForEvent('filechooser')
      await click('#ready')
      await (await picker).setFiles({name:'archive.zip',mimeType:'application/zip',buffer:bytes})
      await page.waitForSelector('#story:not([hidden])')
      assert.deepEqual(await page.evaluate(()=>Object.keys(reading.reports)),['0','2025','2026'])
      await click('#exit')
      await page.goto(url+'#export')
      await page.reload()
      await page.waitForSelector('#exportGuide')
      if(file==='年度故事.html'){
        await click('#guidePaste')
        await page.waitForSelector('#pastePanel')
      }
      assert.equal(external.length,2)
      console.log('PASS',file,'official link only on click, noopener, return guide, manual mark, ZIP, 5 widths')
    }
    assert.deepEqual(errors,[])
    console.log(images)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

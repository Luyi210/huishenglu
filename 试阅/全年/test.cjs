
const {chromium}=require('playwright'),assert=require('assert/strict'),path=require('path')
const url=require('url').pathToFileURL(path.resolve(__dirname,'../../2026年报试阅（虚构）.html')).href
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
 try{
 const page=await browser.newPage({reducedMotion:'reduce',timezoneId:'Asia/Shanghai'})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text())}})
 page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 page.setDefaultTimeout(3000)
 await page.goto(url)
 for(const width of [1360,768,390,320]){
  await page.setViewportSize({width,height:850})
  await page.screenshot({path:path.resolve(__dirname,width+'.png'),fullPage:true})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 console.log(await page.innerText('#home'))
 assert.equal(await page.locator('#choices button').count(),8)
 for(const width of [1360,390]){
  await page.setViewportSize({width,height:850})
  const click=id=>page.locator(id).click()
  await click('#demo')
  assert.equal(await page.locator('#steps button').count(),22)
  await click('#exit')
  const map={days:'#evidence',compare:'#cmpStyle',skills:'#treeNotes',treeNotes:'#bookEntry',long:'#modal[open]',privateBtn:'#exportStory',posterBtn:'#downloadPoster',movieBtn:'#playMovie'}
  for(const key in map){
   await click('[data-sample='+key+']')
   await page.waitForSelector(map[key])
   if(key==='posterBtn'){
    const p=page.waitForEvent('download')
    await click(map[key]);await p
   }
   if(await page.isVisible('#dismiss'))await click('#dismiss')
   await click('#exit')
   assert.ok(await page.isVisible('#demo'))
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})


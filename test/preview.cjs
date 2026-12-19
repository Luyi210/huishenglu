const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const dir=process.env.OUTPUT||'/private/tmp/wenji-review'
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
  try{
    fs.mkdirSync(dir,{recursive:true})
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
    page.on('pageerror',console.error)
    page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
    async function shot(file){await page.screenshot({path:dir+'/'+file+'.png',fullPage:true})}
    await shot('home')
    await page.click('#demo')
    await page.click('#privateBtn')
    await shot('letter')
    await page.click('#exportStory')
    await shot('text')
    await page.click('#dismiss')
    for(let i=0;i<7;i++){
      await shot('slide'+i)
      await page.click('#forward')
    }
    await page.setViewportSize({width:390,height:844})
    await shot('mobile')
    await page.selectOption('#year','2026')
    await shot('year')
    await page.click('#exit')
    await shot('cover')
    await page.setViewportSize({width:320,height:670})
    await shot('tiny')
    await page.click('#demo')
    await shot('tinyReport')
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

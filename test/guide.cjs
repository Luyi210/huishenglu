// CHROME_PATH=/path/to/Edge node test/guide.cjs
// GUIDE_URL can target the deployed Pages site instead of the loopback fixture.
// VERIFY_INSTALLERS=1 also exercises the two public v1.3.0 installers from the project root.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const {once} = require('node:events')
const root = path.resolve(__dirname,'../docs')
const types = {html:'text/html',js:'text/javascript',css:'text/css',vtt:'text/vtt',mp4:'video/mp4',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png',zip:'application/zip'}
const server = http.createServer((req,res)=>{
  const route=new URL(req.url,'http://localhost').pathname
  const file=path.join(root,route==='/'?'index.html':route)
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404).end()
    return
  }
  const size=fs.statSync(file).size
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  const start=range?Number(range[1]):0
  const end=Math.min(size-1,range?.[2]?Number(range[2]):size-1)
  if(end<start){res.writeHead(416).end();return}
  res.setHeader('Content-Type',types[path.extname(file).slice(1)]||'application/octet-stream')
  res.setHeader('Content-Length',end-start+1)
  res.setHeader('Accept-Ranges','bytes')
  if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
  res.writeHead(range?206:200)
  fs.createReadStream(file,{start,end}).pipe(res)
})
async function main(){
  if(!process.env.GUIDE_URL){
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
  }
  const base=process.env.GUIDE_URL||`http://127.0.0.1:${server.address().port}/`
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  try {
    const page=await browser.newPage({reducedMotion:'reduce',acceptDownloads:true})
    page.setDefaultTimeout(process.env.GUIDE_URL?30000:6000)
    const errors=[],media=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    page.on('request',r=>{if(r.url().endsWith('.mp4'))media.push(r.url())})
    // Prevent the share check from overwriting the system clipboard.
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{window.copied=url}}}))
    await page.goto(base)
    const $=s=>page.locator(s)
    const checkFit=async()=>assert(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].every(e=>e.scrollWidth<=e.clientWidth+1)))
    for(const width of [320,360,390,575,720,760,820,1024,1366]){
      await page.setViewportSize({width,height:825})
      await checkFit()
    }
    assert.equal(media.length,0,'Do not preload movies')
    assert.equal(await $('.steps a').count(),6)
    await page.click('.intro-links a[href="#verify"]')
    await page.waitForURL(base+'#verify')
    await page.click('#check-poster')
    await page.waitForFunction(()=>document.querySelector('#viewer img').naturalWidth===1122)
    await page.click('#dismiss')
    await page.click('#checksums summary')
    await page.click('#warnings summary')
    for(const width of [320,390,768,800,1366]){
      await page.setViewportSize({width,height:850})
      await checkFit()
    }
    for(const link of await $('.downloads a').all()){
      assert.match(await link.getAttribute('href'),/^https:\/\/github\.com\/Luyi210\/huishenglu\/releases\/download\/v1\.3\.0\//)
    }
    await page.waitForLoadState('networkidle')
    const reads=[]
    const monitor=r=>reads.push([r.method(),r.url()])
    page.on('request',monitor)
    const verify=async(file,state,expected)=>{
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#choose-package')])
      await chooser.setFiles(file)
      await page.waitForSelector('#package-result[data-state="'+state+'"]')
      assert.match(await $('#package-result').innerText(),expected)
      assert.equal(await $('#package-file').inputValue(),'')
    }
    if(process.env.VERIFY_INSTALLERS==='1'){
      await verify(path.resolve(root,'../Huishenglu-Windows-x64-Setup.exe'),'match',/Windows x64/)
      await verify(path.resolve(root,'../回声录-Mac-Apple芯片.zip'),'match',/Mac Apple/)
    }
    await verify({name:'wrong.zip',mimeType:'application/zip',buffer:Buffer.from('test')},'mismatch',/大小/)
    // Pass a path to Playwright. Large releases exceed the in-memory chooser limit.
    const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'echo-check-'))
    const wrong=path.join(tmp,'same-size.exe')
    try{
      fs.writeFileSync(wrong,'')
      fs.truncateSync(wrong,Number(await $('#checksums code[data-platform="Windows x64"]').getAttribute('data-bytes')))
      await verify(wrong,'mismatch',/SHA-256 不一致/)
    }finally{fs.rmSync(tmp,{recursive:true,force:true})}
    page.off('request',monitor)
    assert.deepEqual(reads,[],'Choosing an installer must not initiate requests')
    console.log('OK: poster, release links, offline checks, incorrect size and checksum')
    for(const part of ['portrait','project','changes','film']){
      await page.click('#journey [data-part='+part+']')
      const panel=$('#journey [data-page='+part+']')
      assert(await panel.isVisible())
      assert.equal(await panel.locator('figcaption a').getAttribute('href'),'stories/bridge-gpt.html#'+part)
      await panel.locator('.shot').click()
      await page.waitForFunction(()=>document.querySelector('#viewer img').naturalWidth===1340)
      await page.click('#dismiss')
    }
    const bridge='.feature[data-story=bridge-gpt]'
    await page.click('.hero [data-story=bridge-gpt]')
    await page.waitForURL(base+'#bridge-gpt')
    const film=$('#watch video')
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.05)
    assert.equal(await film.evaluate(v=>Math.round(v.duration)),60)
    assert.equal(await $('#chapters button').count(),8)
    assert.equal(await $('#screen-read').getAttribute('href'),'stories/bridge-gpt.html')
    assert.equal(await $('#screen-script').getAttribute('href'),'stories/bridge-gpt.md')
    assert(!(await $('#change-mode').isVisible()))
    await film.evaluate(v=>{v.textTracks[0].mode='showing'})
    await page.waitForFunction(()=>document.querySelector('video').textTracks[0].cues?.length===8)
    for(const width of [320,390,768,1366]){
      await page.setViewportSize({width,height:772})
      await checkFit()
    }
    await $('#chapters button').nth(5).click()
    await page.waitForFunction(()=>{const v=document.querySelector('video');return !v.seeking&&v.currentTime>=39&&v.currentTime<45})
    await page.click('#share-story')
    assert.equal(await page.evaluate(()=>window.copied),'https://luyi210.github.io/huishenglu/#bridge-gpt')
    const [script]=await Promise.all([page.waitForEvent('download'),page.click('#screen-script')])
    assert.deepEqual(fs.readFileSync(await script.path()),fs.readFileSync(path.join(root,'stories/bridge-gpt.md')))
    await page.click('#other-story')
    assert.equal(await film.getAttribute('src'),'stories/teacher-auto.mp4')
    assert(!(await $('#screen-script').isVisible()))
    await page.keyboard.press('Escape')
    await page.waitForSelector('#screen',{state:'hidden'})
    await page.click('.watch-nav')
    await page.click(bridge+' .cover')
    await page.waitForURL(base+'#bridge-gpt')
    await page.click('#close-story')
    await page.waitForURL(base+'#stories')
    const [demo]=await Promise.all([page.waitForEvent('download'),page.click(bridge+' a[href$=".zip"]')])
    assert.deepEqual(fs.readFileSync(await demo.path()),fs.readFileSync(path.join(root,'stories/bridge-gpt.zip')))
    const [story]=await Promise.all([page.waitForEvent('popup'),page.click(bridge+' .read-sample')])
    story.on('pageerror',e=>errors.push(e.message))
    for(const width of [1366,360]){
      await story.setViewportSize({width,height:804})
      for(const [part,items,count] of [['portrait','.jDeepTraits article',4],['project','.jThread li',7],['changes','.jChanges article',3],['film','[data-jump-shot]',8]]){
        await story.click('[data-journey='+part+']')
        await story.waitForSelector(items)
        assert.equal(await story.locator(items).count(),count)
        assert(await story.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow on '+part+' '+width)
        assert.equal(new URL(story.url()).hash,'#'+part)
      }
      await story.waitForFunction(()=>document.querySelector('video').readyState>=1)
      await story.click('[data-jump-shot="5"]')
      await story.waitForFunction(()=>{const v=document.querySelector('video');return !v.paused&&!v.seeking&&v.currentTime>=39&&v.currentTime<45})
    }
    await story.close()
    console.log('OK: bridge movie, 8 captions, seek, share, script, sample ZIP, 4 interactive chapters and 8 scenes')
    await page.click('.watch-nav')
    for(const [key,duration,at,width] of [['game-auto',45,16.45,1366],['teacher-auto',45,16.45,320],['game',40,16,1366],['teacher',45,15,320]]){
      await page.setViewportSize({width,height:742})
      const [role,automatic]=key.split('-')
      const item=$('.sample[data-story='+role+']')
      await item.locator(automatic?'.cover':'.promo').press('Enter')
      await page.waitForURL(base+'#'+key)
      await page.waitForFunction(()=>document.querySelector('video').currentTime>.05)
      await checkFit()
      const video=$('#watch video')
      assert.equal(await video.getAttribute('src'),'stories/'+key+'.mp4')
      assert.equal(await video.getAttribute('poster'),'stories/'+key+'.jpg')
      assert.equal(await $('#screen-read').getAttribute('href'),'stories/'+role+'.html')
      assert.equal(await $('#chapters button').count(),automatic?6:5)
      assert.equal(await video.evaluate(v=>Math.round(v.duration)),duration)
      await video.evaluate(v=>{v.textTracks[0].mode='showing'})
      await page.waitForFunction(()=>document.querySelector('video').textTracks[0].cues?.length>0)
      await $('#chapters button').nth(2).click()
      await page.waitForFunction(t=>{const v=document.querySelector('video');return !v.seeking&&v.currentTime>=t&&v.currentTime<t+3},at)
      await page.click('#share-story')
      assert.equal(await page.evaluate(()=>window.copied),'https://luyi210.github.io/huishenglu/#'+key)
      await page.click('#change-mode')
      await page.waitForSelector('#explore .leaf')
      assert.equal(await video.evaluate(v=>v.paused&&!v.hasAttribute('src')),true)
      assert.equal(await $('.leaf').count(),6)
      for(const b of await $('.leaf').all()){
        await b.click()
        assert.equal(await $('#skill-note h3').textContent(),await b.textContent())
        assert.match(await $('#skill-note small').textContent(),/2026-\d\d-\d\d/)
        await checkFit()
      }
      await $('.leaf').first().click()
      const before=await $('#skill-note blockquote').textContent()
      await $('#skill-note button').last().click()
      assert.notEqual(await $('#skill-note blockquote').textContent(),before)
      await page.click('#other-story')
      await page.waitForSelector('.leaf')
      assert.equal(await $('#skill-note h3').textContent(),role==='game'?'实验设计':'跳跃手感')
      await page.click('#change-mode')
      assert.equal(await video.getAttribute('src'),'stories/'+(role==='game'?'teacher':'game')+(automatic?'-auto':'')+'.mp4')
      await page.keyboard.press('Escape')
      await page.waitForURL(base+'#stories')
      if(automatic){
        const [book]=await Promise.all([page.waitForEvent('download'),page.click('.sample-tip a[href="stories/'+role+'.html"]')])
        assert.deepEqual(fs.readFileSync(await book.path()),fs.readFileSync(path.join(root,'stories',role+'.html')))
        console.log(key,'OK: exported movie, captions, chapters, share, report and subject switch')
        continue
      }
      await item.locator('.show-poster').click()
      await page.waitForFunction(()=>document.querySelector('#viewer img').naturalHeight>1000)
      await page.click('#resize')
      assert.equal(await $('#viewer .large').count(),1)
      await page.click('#dismiss')
      const [zip]=await Promise.all([page.waitForEvent('download'),item.locator('a[download]').click()])
      assert.deepEqual(fs.readFileSync(await zip.path()),fs.readFileSync(path.join(root,'stories',key+'.zip')))
      const [report]=await Promise.all([page.waitForEvent('popup'),item.locator('.read-sample').click()])
      await report.waitForSelector('#tree h3')
      assert.equal(await report.locator('#tree h3').count(),6)
      await report.close()
      console.log(key,'OK: playback, captions, seek, share, six skills, evidence, poster, ZIP, full report')
    }
    await page.goto(base+'#teacher-skills-2')
    await page.reload()
    await page.waitForSelector('.leaf')
    assert.equal(await $('#skill-note h3').textContent(),'课堂追问')
    await page.click('#close-story')
    await page.click('.stories-heading a')
    await page.waitForURL(base+'#cinema')
    await page.click('#cinema .shot')
    await page.waitForFunction(()=>document.querySelector('#viewer img').naturalWidth===1366)
    await page.click('#dismiss')
    await page.click('.steps a[href="#install"]')
    await page.click('[data-key=web]')
    assert(await $('#web').isVisible())
    await page.click('#web-faq summary')
    assert(await $('#web-faq p').first().isVisible())
    for(const key of ['game','game-auto','teacher-auto','bridge-gpt']){
      await page.goto(base+'#'+key)
      await page.reload()
      assert(await $('#screen').isVisible())
      assert(await $('video').evaluate(v=>v.paused))
      await page.click('#close-story')
      await page.waitForURL(base+'#stories')
    }
    assert.deepEqual(errors,[])
    console.log('OK: responsive widths, deep links, no autoplay, installation, FAQ')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())

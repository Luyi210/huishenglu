// Build desktop/年度故事.html + desktop/speech first, or use --mac for a packaged test.
// Only the fictional three-year example and a one-second synthetic test tone are read.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const mac=process.argv.includes('--mac')
const root=path.join(__dirname,'..')
const app=path.join(root,'回声录.app/Contents')
const server=spawn(mac?path.join(app,'Helpers/node'):process.execPath,
  [path.join(mac?path.join(app,'Resources'):root,'ai/share-server.mjs')],
  {env:{...process.env,ECHO_NATIVE:'1'},stdio:['pipe','pipe','inherit']})
function wav(){
  const b=Buffer.alloc(44+16000*2)
  b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8)
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22)
  b.writeUInt32LE(16000,24); b.writeUInt32LE(32000,28)
  b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36)
  b.writeUInt32LE(b.length-44,40)
  for(let i=0;i<16000;i++)b.writeInt16LE(Math.round(1000*Math.sin(i*2*Math.PI*300/16000)),44+2*i)
  return b
}
async function test(){
  const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Desktop server exited')})])
  const url=line.toString().trim().split(' ')[1]
  const origin=new URL(url).origin
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  let page
  try{
    page=await browser.newPage({viewport:{width:1366,height:865},reducedMotion:'reduce'})
    const errors=[],voices=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>{
      const req=route.request(),u=new URL(req.url())
      if(['http:','https:'].includes(u.protocol)&&u.origin!==origin){
        errors.push('External network request');return route.abort()
      }
      if(u.pathname==='/plan/voice')voices.push(req.postDataJSON().speaker)
      return route.continue()
    })
    await page.goto(url)
    const $=selector=>page.locator(selector)
    await $('#journeyDemo').click()
    await $('[data-journey=film]').click()
    await $('#jEdit').click()
    assert.equal(await $('#cinSpeaker').inputValue(),'81')
    assert.equal(await $('#cinSpeaker option:not([value=system])').count(),10)
    assert.equal(await $('#cinScore').inputValue(),'auto')
    assert.match(await $('#cinScore option:checked').innerText(),/一步一步/)
    assert(await $('#cinVoice').isChecked())
    await $('#cinSpeaker').selectOption('98')
    await $('#cinTime').selectOption('90')
    await page.evaluate(()=>document.fonts.ready)
    if(process.env.CINEMA_SHOT){
      await $('#cinSeek').evaluate(e=>{e.value='3.6';e.dispatchEvent(new Event('input'))})
      await page.screenshot({path:process.env.CINEMA_SHOT,type:'jpeg',quality:92})
    }
    for(const width of [880,1024,1366]){
      await page.setViewportSize({width,height:865})
      assert(await $('#cinPanel').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    }
    const status=s=>page.waitForFunction(s=>document.getElementById('cinStatus').textContent.includes(s),s,{timeout:60000})
    await $('#cinVoiceTry').click()
    await status('正在试听「')
    assert.deepEqual(voices,[98])
    await $('#cinScoreTry').click()
    await status('正在试听配乐')
    assert.equal(await $('#cinVoiceTry').getAttribute('aria-pressed'),'false')
    assert.equal(await page.evaluate(()=>cinemaKeys?.length),18)
    await $('#cinScoreTry').click()
    await $('#cinScore').selectOption('local')
    assert(await $('#cinMake').isDisabled())
    await $('#cinMusicFile').setInputFiles({name:'测试音.wav',mimeType:'audio/wav',buffer:wav()})
    assert(await $('#cinMake').isEnabled())
    await $('#cinScoreTry').click()
    await status('正在试听配乐')
    await $('#cinScoreTry').click()
    await $('#cinScore').selectOption('auto')
    await $('#cinQuotes').uncheck()
    assert(await $('#cinVoiceTry').isDisabled())
    assert.match(await $('#cinScore option:checked').innerText(),/暖调钢琴/)
    await $('#cinQuotes').check()
    console.log('PASS demo, local voice, samples, custom file, auto score, preview, privacy')
    if(process.env.CINEMA_MOVIE){
      const full=process.argv.includes('--full')
      if(full)await $('#cinTime').selectOption('60')
      else{
        await $('#cinTime').selectOption('30')
        await $('#cinSpeaker').selectOption('89')
        for(const [i,text] of ['那座桥。','第二枚硬币。','','再试一次。','','','','明年见。'].entries()){
          await $('#cinSpeech'+i).fill(text)
        }
      }
      await $('#cinMake').click()
      await page.waitForFunction(()=>!document.getElementById('cinSave').hidden||
        !document.getElementById('cinMake').hidden,null,{timeout:200000})
      assert(await $('#cinSave').isVisible(),await $('#cinStatus').textContent())
      const [download]=await Promise.all([page.waitForEvent('download'),$('#cinSave').click()])
      const out=process.env.CINEMA_MOVIE+path.extname(download.suggestedFilename())
      await download.saveAs(out)
      assert(fs.statSync(out).size>200000)
      if(full)assert(voices.filter(s=>s===98).length>=8)
      else assert(voices.filter(s=>s===89).length===4)
      console.log('PASS complete export',out)
    }
    assert.deepEqual(errors,[])
  }catch(e){
    if(page)console.error(await page.locator('#cinStatus').textContent({timeout:1000}).catch(()=>''),await page.title())
    throw e
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.stdin.end())

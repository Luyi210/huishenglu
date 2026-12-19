// Run against the generated single-file web edition. All conversations are fictional.
const assert=require('node:assert/strict')
const {mkdtempSync,readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {chromium}=require('playwright')
const JSZip=require('jszip')

const opening='纸舟甲七，我想试试给纸船拍一组照片。'
const pasted='星灯乙九，我试着调整了海报字体。'
const reply='助手丙六，先留两厘米空白。'
const note='晨光丁八 <em data-note-probe>对照两张照片</em>'
const detail='剪影戊五 <strong data-skill-probe>裁掉一角</strong>'
const answer={
  notes:Array.from({length:5},(_,i)=>({title:'来信第'+(i+1)+'页',body:i?'换个角度观察纸船。':note})),
  skills:[{name:'画面取舍',detail,reuse:'下次先拍两版，再决定如何裁剪。'}]
}
const markers=['纸舟甲七','星灯乙九','助手丙六','晨光丁八','剪影戊五','附件己四','标题庚三']

async function archive(){
  const zip=new JSZip()
  const message=(role,text,t)=>({author:{role},content:{content_type:'text',parts:[text]},create_time:t})
  const chat={id:'sample-paper',title:'标题庚三',current_node:'b',mapping:{
    a:{parent:null,message:message('user',opening,1770000000)},
    b:{parent:'a',message:message('assistant',reply,1770000050)}
  }}
  zip.file('Conversations/conversations-001.json',JSON.stringify([chat]))
  zip.file('unrelated.json',JSON.stringify([{messages:[message('user','附件己四',1770000001)]}]))
  return {name:'fiction.zip',mimeType:'application/zip',buffer:await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'})}
}

;(async()=>{
  assert.ok(process.env.ECHO_WEB_URL,'Set ECHO_WEB_URL to the static index page')
  const url=new URL(process.env.ECHO_WEB_URL)
  assert.ok(['https:','http:'].includes(url.protocol))
  url.hash=''
  const dir=mkdtempSync(join(tmpdir(),'echo-web-privacy-'))
  console.log('Screenshots:',dir)
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  try{
    const ctx=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce',timezoneId:'Asia/Shanghai'})
    const issues=[]
    // Never forward a request carrying fixture data. Only the initial HTML may load over the network.
    let loaded=false
    await ctx.route('**/*',route=>{
      const r=route.request()
      if(/^(?:blob|data):/.test(r.url()))return route.continue()
      if(!loaded&&r.method()==='GET'&&r.resourceType()==='document'&&r.url()===url.href){
        loaded=true
        return route.continue()
      }
      issues.push([r.method(),r.resourceType(),r.url()])
      return route.abort()
    })
    if(ctx.routeWebSocket)await ctx.routeWebSocket('**/*',ws=>{
      issues.push(['WebSocket',ws.url()])
      return ws.close()
    })
    const page=await ctx.newPage()
    // Keep the real system clipboard untouched, including on failed assertions.
    await page.addInitScript(()=>{
      const writes=[]
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{writes.push(text)}}})
      window.takeTestWrites=()=>writes.splice(0)
    })
    page.setDefaultTimeout(6000)
    page.on('pageerror',e=>issues.push(e.message))
    page.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
    page.on('popup',()=>issues.push('Unexpected popup'))
    page.on('websocket',ws=>issues.push(['WebSocket',ws.url()]))
    const click=selector=>page.locator(selector).click()
    const copied=()=>page.evaluate(()=>window.takeTestWrites())
    const shot=name=>page.screenshot({path:join(dir,name+'.png'),fullPage:true,animations:'disabled'})
    const fit=async label=>{
      const fits=await page.evaluate(()=>{
        const modal=document.querySelector('dialog[open]')
        return document.documentElement.scrollWidth<=innerWidth+1&&(!modal||modal.scrollWidth<=modal.clientWidth+1)
      })
      assert.ok(fits,label+' overflow at '+page.viewportSize().width+'px')
    }
    const noMarkers=(text,tokens=markers)=>{
      for(const token of tokens)assert.ok(!text.includes(token),'Unexpected private marker '+token)
    }
    const checkStorage=async()=>{
      noMarkers(await page.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage),document.cookie])))
    }
    const exit=async()=>{
      await click('#exit')
      await page.waitForSelector('#home')
      assert.equal(await page.locator('#spread > *,#year option,#dialogBody > *,#steps button,dialog[open]').count(),0)
      assert.equal(await page.inputValue('#picker'),'')
      noMarkers(await page.evaluate(()=>[document.body.textContent,...Array.from(document.querySelectorAll('input,textarea'),n=>n.value)].join('\n')))
      await checkStorage()
      assert.equal(page.url(),url.href)
      assert.deepEqual(await copied(),[],'Unexpected clipboard write')
      assert.deepEqual(issues,[])
    }
    const response=await page.goto(url.href)
    assert.ok(response.ok()&&loaded)
    const source=await response.text()
    // Check the exact released bytes. On Sites, Cloudflare can append a per-request
    // challenge. Accept only a confirmed CSP block of that specific added script.
    const built=readFileSync(join(__dirname,'../网页版/dist/index.html'),'utf8')
    if(source!==built){
      assert.equal(url.hostname,'echoes-of-my-chats.balancedtoad32.chatgpt.site')
      const last=source.match(/<script>([^<]*window\.__CF\$cv\$params[^<]+)<\/script>(?=<\/body><\/html>\s*$)/)
      assert.ok(last&&last[1].includes('/cdn-cgi/challenge-platform/scripts/jsd/main.js'))
      assert.equal(source.replace(last[0],''),built)
      const digest='sha256-'+createHash('sha256').update(last[1]).digest('base64')
      assert.equal(issues.length,1)
      assert.ok(issues[0].startsWith('Executing inline script violates')&&issues[0].includes(digest)&&issues[0].includes('blocked'))
      console.log('Verified exact production HTML plus blocked Cloudflare challenge.')
      issues.shift()
    }
    assert.doesNotMatch(source,/\/plan\/|\/auth\/callback|auth\.openai\.com|X-Echo-Token|AI_SETTINGS|DEV_ADAPTER|launch\.mjs|\.command\b|\.cmd\b|启动器|127\.0\.0\.1|localhost|\bfetch\s*\(|XMLHttpRequest|sendBeacon|indexedDB|localStorage|sessionStorage/i)
    const csp=await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
    assert.match(csp,/connect-src\s+'none'\s*(?:;|$)/)
    assert.match(csp,/script-src\s+'sha256-/)
    assert.doesNotMatch(csp,/script-src[^;]*'unsafe-inline'/)
    assert.equal(await page.locator('script[src],#useGPT,#planLink,#accountPicker,#deepWorker').count(),0)
    const official=page.locator('#officialExport')
    assert.equal(new URL(await official.getAttribute('href')).origin,'https://chatgpt.com')
    assert.match(await official.getAttribute('rel'),/\bnoreferrer\b/)
    await click('#copySite')
    assert.deepEqual(await copied(),[url.origin+url.pathname])
    await click('#howAI')
    await click('#webTry')
    assert.match(await page.inputValue('#webPrompt'),/虚构示例/)
    await click('#dismiss')
    await exit()

    for(const [width,height] of [[1440,900],[768,960],[390,844],[320,670]]){
      await page.setViewportSize({width,height})
      for(const id of ['#demo','#choose','#pasteNow','#officialExport'])assert.ok(await page.isVisible(id),id)
      await fit('home')
      await shot(width+'-home')
      await click('#demo')
      assert.equal(await page.locator('#steps button').count(),22)
      const chapters=new Set()
      for(let i=0;i<22;i++){
        const key=await page.getAttribute('#spread','data-chapter')
        chapters.add(key)
        assert.ok(await page.isVisible('#spread > .figure'),key)
        await fit(key)
        if(key==='first'||key==='skills')await shot(width+'-'+key)
        if(i<21)await click('#forward')
      }
      assert.equal(chapters.size,22)
      assert.ok(chapters.has('skills')&&chapters.has('share'))
      await exit()
    }

    const prompt=()=>page.inputValue('#webPrompt')
    const materials=async user=>{
      await click('#deepBtn')
      await page.waitForSelector('#webPrompt')
      assert.equal(await page.isChecked('#webExcerpts'),false)
      const initial=await prompt()
      assert.ok(initial.trim())
      noMarkers(initial)
      const edit=initial.trim()+'\n请使用简洁的中文。'
      await page.fill('#webPrompt',edit)
      await click('#copyBrief')
      assert.deepEqual(await copied(),[edit])
      await page.check('#webExcerpts')
      const extended=await prompt()
      assert.ok(extended.includes(user),'Expected the selected user opening in the materials')
      noMarkers(extended,markers.filter(m=>!user.includes(m)))
      await page.uncheck('#webExcerpts')
      assert.equal(await prompt(),edit)
      noMarkers(await prompt())
      await checkStorage()
      await fit('materials')
    }
    await page.setViewportSize({width:1280,height:860})
    await page.setInputFiles('#picker',await archive())
    await page.waitForSelector('#opening')
    assert.equal(await page.inputValue('#year'),'2026')
    noMarkers(await page.innerText('body'))
    await click('#opening')
    assert.ok((await page.innerText('#dialogBody')).includes(opening))
    await click('#dismiss')
    await materials(opening)
    await shot('web-materials')
    await click('#readBack')
    const badAnswers=['{',JSON.stringify({...answer,notes:answer.notes.slice(1)}),
      JSON.stringify({...answer,skills:[]}),JSON.stringify({...answer,skills:Array(7).fill(answer.skills[0])}),
      JSON.stringify({...answer,skills:[{...answer.skills[0],detail:null}]})]
    for(const invalid of badAnswers){
      await page.fill('#webAnswer',invalid)
      await click('#openAnswer')
      await page.waitForSelector('#answerError')
      assert.ok((await page.innerText('#answerError')).trim())
      assert.equal(await page.locator('#bookEntry').count(),0)
    }
    await page.fill('#webAnswer',JSON.stringify(answer))
    await click('#openAnswer')
    await page.waitForSelector('#bookEntry')
    assert.ok((await page.innerText('#bookEntry')).includes(note))
    assert.equal(await page.locator('[data-note-probe]').count(),0)
    await shot('web-notes')
    await click('#treeTab')
    assert.ok((await page.innerText('#bookEntry')).includes(detail))
    assert.equal(await page.locator('[data-skill-probe]').count(),0)
    await shot('web-skills')
    await click('#editPage')
    await page.fill('#edit-reuse','下次拍照先保留较宽的取景。')
    await click('#applyEdit')
    const download=page.waitForEvent('download')
    await click('#keepDeep')
    const saved=await download
    assert.match(saved.suggestedFilename(),/私人成长手记\.txt$/)
    const journal=readFileSync(await saved.path(),'utf8')
    assert.ok(journal.includes('下次拍照先保留较宽的取景。')&&journal.includes(note))
    noMarkers(journal,markers.slice(0,3).concat(markers.slice(5)))
    await click('#dismiss')
    await click('#deepBtn')
    await click('#treeTab')
    assert.ok((await page.innerText('#bookEntry')).includes('下次拍照先保留较宽的取景。'))
    await click('#anotherBook')
    assert.equal(await page.isChecked('#webExcerpts'),false)
    noMarkers(await prompt())
    assert.equal(await page.inputValue('#webAnswer'),'')
    await checkStorage()
    await click('#dismiss')
    await exit()

    await page.setViewportSize({width:390,height:844})
    await click('#pasteNow')
    await page.fill('#pasteText','你说：'+pasted+'\nChatGPT 说：'+reply)
    assert.ok(await page.isDisabled('#pasteGenerate'))
    await page.fill('#pasteDate','2025-04-15')
    await fit('paste')
    await shot('390-paste')
    await click('#pasteGenerate')
    await page.waitForSelector('#opening')
    assert.equal(await page.inputValue('#year'),'2025')
    assert.ok(await page.isVisible('#demoTag'))
    await materials(pasted)
    await shot('390-web-materials')
    await click('#dismiss')
    await exit()
    console.log('OK 4 widths, 22 scenes, ZIP, paste, opt-in excerpts, JSON validation, escaped notes and skills, editing, download, reset, no secondary requests.')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

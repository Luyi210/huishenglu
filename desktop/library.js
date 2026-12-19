// The app displays one collection per import. Everything below is transient.
const deskNames={story:'整体回顾',tree:'个人技能树',notes:'成长手记',project:'项目推进',choices:'选择标准',next:'待解问题'}
const deskIcons={
 first:'M8 5l11 7-11 7z',days:'M6 3v4m12-4v4M3 9h18M4 5h16v16H4zM8 13h2m4 0h2m-8 4h2',
 compare:'M5 20V9h5v11M14 20V4h5v16M2 20h20',skills:'M12 21v-8M12 18Q2 18 3 8Q12 8 12 18ZM12 13Q11 3 21 3Q21 13 12 13Z',
 notes:'M12 7Q8 4 2 5v14q6-1 10 2q4-3 10-2V5q-6-1-10 2v14',
 long:'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',letter:'M2 5h20v14H2zM2 6l10 8L22 6',
 poster:'M6 2h12v20H6zM9 6h6m-6 4h3m-3 7 2-2 2 2 2-3',movie:'M2 5h14v14H2zM16 11l6-4v10l-6-4zM7 9l4 3-4 3z',
 topics:'M3 4h9l9 9-8 8-10-10zM7 8h.5',share:'M3 4h18v16H3zM3 15l5-5 5 5 3-3 5 5',text:'M4 5h16M4 11h16M4 17h10'
}
const deskLib=document.createElement('main')
deskLib.id='desktopLibrary'
deskLib.hidden=true
el('story').before(deskLib)
let deskTab='story',deskDemo=null
function deskRange(year){return year?year+' 年':allInputLabel()}
function deskHas(key){return scenes.some(s=>s[0]===key)}
function deskSample(){
  return isDemo&&!reading?.journeySample&&!quickDemo&&current().year===2026
}
function resetDeskArt(){
  stopBeat();setAuto(false);endProjection();stopMusic()
}
function clearLibrary(){
  clearCinema()
  deskTab='story';deskDemo=null
  deskLib.replaceChildren()
  deskLib.hidden=true
  document.body.classList.remove('inLibrary')
  el('libraryBtn').hidden=true
}
function openDesktopLibrary(initial=false){
  if(!reading)return
  resetDeskArt()
  document.body.classList.add('inLibrary')
  deskLib.hidden=false
  el('libraryBtn').hidden=true
  refreshDesktop()
  window.scrollTo(0,0)
  if(initial&&!isDemo&&choices.length&&engine?.native)desktopDeep()
}
function launchDeskScene(key,detail){
  const n=scenes.findIndex(s=>s[0]===key)
  if(n<0)return
  document.body.classList.remove('inLibrary')
  deskLib.hidden=true
  el('libraryBtn').hidden=false
  goScene(n)
  if(detail)el(detail)?.click()
}
function desktopDeep(tab='story'){
  modal.classList.remove('private')
  if(!reading)return
  if(typeof tab==='string'&&Object.hasOwn(deskNames,tab))deskTab=tab
  if(reading.journeySample)return showJourney()
  if(deskSample())return showCollection(deskDemo??=deskExample(),deskTab)
  if(isDemo&&!quickDemo){
    dialog('查看示例手记',para('摄影故事的六部分手记对应 2026 年。切回这一年就能试读，无需使用账号额度。')+action('desk2026','读 2026 年手记','primary'))
    el('desk2026').onclick=()=>{el('year').value='2026';selectChapters();openDesktopLibrary();desktopDeep(deskTab)}
    return
  }
  if(deepJob?.result)return deepJob.result.reports?showCollection(deepJob,deskTab):displayResult(deepJob,deskTab==='tree'?'tree':'notes')
  if(!engine?.native)return infoDeep()
  if(!choices.length)return showPlanAccount(()=>desktopDeep(deskTab))
  if(deepJob?.reader)return reviewConsent(deepJob)
  if(!deepWorker)prepare(Number(el('year').value),'combined')
}
function refreshDesktop(){
  if(!reading||deskLib.hidden)return
  const b=current(),sample=deskSample(),done=deepJob?.result
  const heading=reading.journeySample?'从一张纸，<br>到一场展览。':sample?'从第一张照片，<br>到一本摄影集。':b.pasted?'你留下的对话片段':b.year?b.year+' 年，你和<br>ChatGPT 的故事':'你和 ChatGPT<br>聊过的这些年'
  const message=sample?'摄影故事的预写样例，无需登录。':isDemo&&!quickDemo?'切换到 2026 年，试读六部分摄影故事。':done?
    '已完成 '+deskRange(done.year)+' · '+(done.journey?(done.reports?'十项深读':'四项成长档案'):angles[deepJob.angle])+'。仅保留在这次打开的年报里。':
    (deepJob?.reader?'已清点 '+deskRange(deepJob.reader.year)+'。核对用量后继续。':'可选十项完整深读，或一次生成四项成长档案。跨年分析请先选全部记录。发送给 OpenAI 前由你确认。')
  const verb=isDemo&&!quickDemo?'读示例手记':done?'打开深读报告':deepJob?.reader?'继续深读':choices.length?'生成全部深读':'登录并生成深读'
  const links=[]
  const add=(key,title,subtitle,call)=>links.push({key,title,subtitle,call})
  if(deskHas('days'))add('days','对话日历','最长连续 '+num(b.streak)+' 天',()=>launchDeskScene('days'))
  else add('first','第一句话',dayText(b.first.ts),()=>launchDeskScene('first','opening'))
  if(deskHas('compare'))add('compare','跨年对照','回看不同年份的变化',()=>launchDeskScene('compare'))
  else if(deskHas('topics'))add('topics','常聊的话题',b.topics[0].name,()=>launchDeskScene('topics'))
  if(deskHas('skills'))add('skills','技能线索',sample?'摄影故事 · 六项线索':'查看本机匹配的原话',()=>launchDeskScene('skills'))
  if(deskHas('long'))add('long','最长的对话','你发了 '+num(b.longest.count)+' 条',()=>launchDeskScene('long','long'))
  add('letter','给你的回信','按日期与原话整理',()=>launchDeskScene('letter','privateBtn'))
  add('poster','年度长图','预览和保存 PNG',()=>posterDialog(b))
  add('movie','年度短片','18 秒 · 只有统计数字',()=>movieDialog(b))
  add('text','文字总结','保存一份文字记录',()=>textOptions(b))
  if(links.length<8)add('share','分享卡片','不含聊天原文',()=>launchDeskScene('share'))
  deskLib.innerHTML=`<section class="deskHero">
    <div><h2>${heading}</h2>
    <p>${b.partial?'所选片段中':'这段时间里'}，你有 <strong>${num(b.days)}</strong> 天和 ChatGPT 聊天。<br>共 <strong>${num(b.chats)}</strong> 段对话，发出 <strong>${num(b.total)}</strong> 条消息。</p>
    <div class="deskFeature"><button class="primary" id="deskStory">${icon('play')}看 ${scenes.length} 幕故事</button>
    <button id="deskCinema"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 4v16M18 4v16M2 9h4m-4 6h4M18 9h4m-4 6h4M10 9l5 3-5 3z"/></svg>我的年度电影</button></div></div>
    <div class="deskArt">${b.frames.length?filmArt(b,loudestFrame(b)).replaceAll('filmWindow','libraryFilm'):cover(b.year||'回声录')}</div></section>
    <nav class="journeyNav" aria-label="成长档案"><b>成长档案</b>
      <button data-file="portrait">年度人格画像</button><button data-file="project">人生项目时间轴</button>
      <button data-file="changes">跨年度成长对比</button><button data-file="film">项目电影 →</button></nav>
    <section class="deskRead"><div class="deskIntro"><h2>${isDemo?'示例深读':'私人深读'}</h2><p>${txt(message)}</p></div>
      <div class="deskActions"><button id="deskDeep">${txt(verb)}</button>${!isDemo||quickDemo?'<button class="plain" id="deskAccount">账号与用量</button>':''}</div>
      <div class="deskTabs">${Object.entries(deskNames).map(([key,label])=>`<button data-report="${key}" data-lens="${key}">${label}</button>`).join('')}</div>
    </section>
    <section class="deskGrid">${links.map(({key,title,subtitle},i)=>`<button data-report="${key}" data-route="${i}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${deskIcons[key]}"/></svg></i><span>${title}<small>${txt(subtitle)}</small></span></button>`).join('')}</section>
    <p class="deskStatus">${isDemo?'虚构记录 · 统计按示例重新计算。':reading.partial?txt(reading.notice):'年度统计在此设备上完成，章节按记录内容显示。'} 关闭年报前请保存需要的内容。</p>`
  if(reading.journeySample)deskLib.querySelector('.deskRead').remove()
  if(done?.journey){
    deskLib.querySelector('.journeyNav b').textContent='GPT 成长档案'
    if(!reading.journeySample&&!done.reports){
      const nav=deskLib.querySelector('.deskTabs')
      nav.innerHTML='<button id="saveJourney">保存四项报告</button><button id="journeyRange">改选深读范围</button>'
      el('saveJourney').onclick=()=>saveJourneyReport(deepJob)
      el('journeyRange').onclick=changeDeep
    }
  }
  deskLib.querySelectorAll('[data-file]').forEach(btn=>btn.onclick=()=>showJourney(btn.dataset.file))
  el('deskCinema').onclick=()=>done?.journey?showJourney('film'):cinemaEditor(b)
  el('deskStory').onclick=()=>launchDeskScene('first')
  if(el('deskDeep'))el('deskDeep').onclick=()=>desktopDeep(isDemo?'notes':'story')
  attach('deskAccount',()=>showPlanAccount())
  deskLib.querySelectorAll('[data-route]').forEach(btn=>btn.onclick=links[Number(btn.dataset.route)].call)
  deskLib.querySelectorAll('[data-lens]').forEach(btn=>{
    if(done&&!done.reports){
      const k=btn.dataset.lens
      btn.hidden=done.growth?!['notes','tree'].includes(k):k!==deepJob.angle
    }
    btn.onclick=()=>desktopDeep(btn.dataset.lens)
  })
}
function installLibrary(){
  if(!engine?.native)return
  document.body.classList.add('nativeApp')
  el('homeAI').textContent=''
  el('storyNav').insertAdjacentHTML('afterbegin','<button id="libraryBtn" hidden>报告目录</button>')
  el('libraryBtn').onclick=()=>openDesktopLibrary()
  el('year').onchange=()=>{selectChapters();if(!deskLib.hidden)openDesktopLibrary()}
  el('exit').setAttribute('title','清空并返回首页')
  const leave=el('exit').onclick
  el('exit').onclick=()=>{
    if(reading?.journeySample||!deepJob?.result&&!deepJob?.progress)return leave()
    modal.classList.remove('private')
    dialog('清空这份年报？',para('原始导出文件会保留。未保存的深读内容和进度将从应用中清除。')+
      '<div class="actions">'+action('keepOpen','继续阅读','primary')+action('exitNow','清空并返回','plain')+'</div>')
    el('keepOpen').onclick=cancel
    el('exitNow').onclick=leave
  }
  const intro=document.querySelector('#home .intro')
  intro.querySelector('p').innerHTML='一本年报，读懂这一年的提问。<br>先导入对话，再用自己的 ChatGPT 深读。'
  const primary=el('choose')
  primary.className='primary'
  primary.innerHTML=icon('file')+'导入 ZIP / JSON'
  el('officialExport').before(primary)
  el('demo').innerHTML=icon('play')+'试读完整年报'
  el('demo').insertAdjacentHTML('beforebegin','<button id="journeyDemo">试读三年成长档案</button>')
  el('journeyDemo').textContent='试读 GPT 三年成长档案'
  el('journeyDemo').onclick=()=>{
    const report=makeReport()
    journeySample().forEach(chat=>report.add(chat))
    const result=report.finish()
    result.journeySample=true
    openStory(result,true,[])
    deepJob=paperBridgeExample()
    refreshDesktop()
    showJourney()
  }
  el('tryTree').hidden=true
  el('useGPT').textContent='Continue with ChatGPT'
  el('useGPT').classList.add('siwc')
  el('homeNav').prepend(el('useGPT'))
  document.querySelector('#homeFoot>span:last-child').textContent='可直接拖入官方 ZIP 或多份 JSON'
}
installLibrary()

// The downloaded HTML is offline. Only the loopback launcher supplies a model and a nonce.
const engine=/*AI_SETTINGS*/null
const developmentAdapter=/*DEV_ADAPTER*/null
let sources=[],deepJob=null,quickDemo=false,deepWorker=null
function resetReader(){
  deepWorker?.terminate()
  deepWorker=null
  deepJob?.controller?.abort()
  deepJob=null
  quickDemo=false
  sources=[]
}
function allowReading(files){
  resetReader()
  sources=files||[]
}
function infoDeep(){
  dialog('AI 深读如何工作',para('从体验包运行「启动ChatGPT年报.command」或 Windows 的「Start-ChatGPT.cmd」，用自己的 ChatGPT 账号登录并授权。登录不会读取历史对话。')+
    (developmentAdapter?developmentAdapter.intro()+'<button class="primary" id="quickAI">用三段虚构对话试读</button>':
      para('可以导入已有记录，或粘贴部分对话。确认后才会发送所选文字，使用你授权的套餐用量或点数。')+
      small('直接打开 HTML 时，仅提供基础年报、示例、技能线索和分享功能。')))
  attach('quickAI',openMini)
}
function openMini(){
    cancel()
    const chats=JSON.parse(el('mini').textContent)
    const stat=makeReport()
    chats.forEach(stat.add)
    openStory(stat.finish(),true,[new File([JSON.stringify(chats)],'conversations.json',{type:'application/json'})])
    quickDemo=true
    if(engine?.native){
      el('year').value='0'
      selectChapters()
      openDesktopLibrary()
    }
    startDeep()
}
function allInputLabel(){return reading?.pasted?'已粘贴片段':'全部记录'}
function bindDeep(){
  const ids=['first','letter','share']
  if(!ids.includes(scenes[index][0]))return
  const btn=document.createElement('button')
  btn.id='deepBtn'
  btn.className='deepLink'
  btn.textContent=deepJob?.result?'查看 AI 私人总结':engine?'AI 深读 · '+(reading?.partial?'这些片段':'全部对话'):'如何开启 AI 深读'
  btn.onclick=startDeep
  el('spread').querySelector('.copy').append(btn)
  const n=scenes.findIndex(s=>s[0]==='skills')
  if((n>=0||engine)&&scenes[index][0]==='first'&&!reel){
    btn.insertAdjacentHTML('afterend',action('toGrove',n>=0?'我的技能树':'AI 成长手记','deepLink'))
    el('toGrove').onclick=()=>n>=0?goScene(n):startDeep('growth')
  }
}
const angles={story:'整体回顾',growth:'成长手记与技能树',project:'我一步步推进了什么',choices:'我坚持了哪些标准',next:'哪些问题值得再想想'}
if(engine?.native)angles.combined='深读报告与成长档案'
function startDeep(preferred){
  modal.classList.remove('private')
  if(!engine)return infoDeep()
  if(engine.native&&preferred!=='select')return desktopDeep()
  if(deepJob?.result)return displayResult(deepJob)
  if(usePlan&&!choices.length)return showPlanAccount(()=>startDeep(preferred))
  if(deepJob?.reader)return reviewConsent(deepJob)
  if(deepWorker)return
  const years=Object.keys(reading.reports).map(Number).filter(Boolean).sort((a,b)=>b-a)
  dialog('先选深读范围',para(reading.partial?reading.notice:'可以选择一个年份，也可以回顾导出包里的全部年份。')+
    '<label>阅读范围<select id="deepYear"><option value="0">'+allInputLabel()+'</option>'+years.map(y=>'<option value="'+y+'">'+y+' 年</option>').join('')+'</select></label>'+
    '<label class="angle">阅读重点<select id="deepAngle">'+Object.entries(angles).map(([k,name])=>'<option value="'+k+'">'+name+'</option>').join('')+'</select></label>'+
    '<p id="deepAbout" aria-live="polite"></p>'+
    small(isDemo?(quickDemo?'这是三段虚构的家庭录音对话。':'这是完整的虚构示例，处理可能需要较长时间。'):'此步只在浏览器内清点。')+
    '<button class="primary" id="prepare">清点对话</button>')
  if(preferred==='growth'){el('deepAngle').value='growth';el('deepYear').value=el('year').value}
  if(engine.native){el('deepAngle').value='combined';el('deepYear').value=el('year').value}
  el('deepAngle').onchange=()=>el('deepAbout').textContent=(el('deepAngle').value==='growth'?
    '只读你发出的可见文字，逐批提取线索。最后选最多 21 段原话，写五节手记并画出技能树。':el('deepAngle').value==='combined'?'只读你的发言。下一步可选择完整深读、四项成长档案或原六部分。':'包含用户和 GPT 的可见文字。')+
    '包含已保留的其他分支，跳过系统、工具消息与无文字附件。不同分支可能代表不同尝试。'
  el('deepAngle').onchange()
  el('prepare').onclick=()=>prepare(Number(el('deepYear').value),el('deepAngle').value)
}
function prepare(year,angle){
  dialog('正在本机清点',para('整理可读文字和时间，尚未调用模型。')+'<progress max="100" aria-label="清点进度"></progress>')
  const url=URL.createObjectURL(new Blob([el('stats').textContent,'\n',el('worker').textContent,'\n',el('deepWorker').textContent],{type:'text/javascript'}))
  const w=deepWorker=new Worker(url)
  URL.revokeObjectURL(url)
  const fail=message=>{if(w!==deepWorker)return;w.terminate();deepWorker=null;dialog('未能清点对话',para(message))}
  w.onerror=()=>fail('请重新选择导出文件，然后重试。')
  w.onmessage=({data})=>{
    if(w!==deepWorker)return
    if(data.error)return fail(data.error)
    if(data.result){
      w.terminate()
      deepWorker=null
      const reader=angle==='combined'&&typeof makeJourneyReader==='function'?makeJourneyReader(data.result,reading):
        makeReader(data.result,angle==='combined'?'combined':angle==='growth')
      deepJob={angle,reader,demo:isDemo}
      reviewConsent(deepJob)
    }else if(modal.open)modal.querySelector('progress').value=data.progress
  }
  w.postMessage({year,userOnly:angle==='growth'||angle==='combined',files:sources,demo:isDemo&&!quickDemo})
}
function coverage(reader,growth=false){
  const c=reader.counts
  return '<div class="deepStats">'+(reader.year?reader.year+' 年':allInputLabel())+'　'+num(c.chats)+' 段对话<br>你发了 '+num(c.user)+' 条，'+(growth?'不读 GPT 回复':'GPT 回复 '+num(c.assistant)+' 条')+'<br>'+num(c.characters)+' 个字符，分 '+num(reader.total)+' 批</div>'+
    (c.alt||c.unknown||c.empty||c.unrecognized?small('其他分支 '+num(c.alt)+' 条，日期未知 '+num(c.unknown)+' 条，跳过无文字消息 '+num(c.empty)+' 条。'+(c.unrecognized?'另有 '+num(c.unrecognized)+' 个对象无法识别。':'')):'')
}
function reviewConsent(state,error='',code=''){
  const reader=state.reader
  dialog(error?'深读已暂停':'确认深读范围',coverage(reader,state.angle==='growth'||state.angle==='combined')+small('阅读重点　'+angles[state.angle])+
    (reader.mode?journeyConsent(reader):state.angle==='combined'?para('逐批阅读本人的可见文字，包括保留的其他分支。选取代表性原话，生成整体回顾、技能树、成长手记、项目推进、选择标准和待解问题。'):'')+
    (state.angle==='growth'?para('逐批读完你在所选范围内的发言，再选最多 21 段原话写手记、画技能树。'):'')+
    (state.demo?small('当前使用虚构示例。'):reading?.partial?small(reading.notice):'')+
    (error?'<p role="alert">'+txt(error)+'</p>':'')+
    (usePlan?(code==='limit'?'<div class="usageAlert">'+usageLink+'</div>':'')+modelMenu()+para('确认后，所选原文、日期、角色和笔记将发送给 OpenAI，消耗你授权的套餐用量或可用点数。')+
      '<button class="plain" id="managePlan">账号与模型设置</button>':
    developmentAdapter.consent(engine))+
    small(reader.checkpoint?'六部分已保留，只需再请求一次。关闭年报后进度清空。':'预计共 '+num(reader.estimated())+' 次模型调用，刷新后进度清空。')+
    (reader.checkpoint?'<button id="existingBook">先查看已生成的六部分</button>':'')+
    '<div class="actions"><button class="primary" id="runDeep">'+(usePlan?'同意发送并使用套餐':developmentAdapter.action(engine,state))+'</button><button id="resetDeep">重新选择</button></div>')
  if(usePlan){
    bindModel()
    el('managePlan').onclick=()=>showPlanAccount(()=>reviewConsent(state))
    if(code==='limit')el('runDeep').className='secondary'
  }
  if(el('journeyMode'))el('journeyMode').onchange=e=>{
    reader.select(e.target.value)
    reviewConsent(state)
    el('journeyMode').focus()
  }
  if(el('existingBook'))el('existingBook').onclick=()=>{
    state.result=reader.checkpoint
    state.model=state.model||engine.model
    refreshDesktop()
    showCollection(state)
  }
  el('runDeep').onclick=()=>runDeep(state)
  el('resetDeep').onclick=()=>{deepJob=null;startDeep(engine?.native?'select':state.angle);if(el('deepYear'))el('deepYear').value=String(reader.year)}
}
function updateProgress(state,p){
  state.progress=p
  const name=({journey:'编写画像、时间轴、跨年对比和八幕电影',read:'逐批阅读原文',merge:'合并阶段笔记',reflections:'整理五节成长手记',skills:'绘制个人技能树'})[p.stage]||'写私人回信'
  const pct=Math.floor(100*p.completed/p.estimate)
  el('deepProgress').value=pct
  el('deepStatus').textContent=(p.stage==='write'&&p.angle?angles[p.angle]:name)+'　'+pct+'%'
  el('deepCount').textContent=p.stage==='journey'?'四项共用 '+num(p.sampled)+' 条本人节选 · 一次生成':'模型任务 '+num(p.completed+1)+' / '+num(p.estimate)+'　已读原文 '+num(p.next)+' / '+num(p.total)+' 批'
}
async function runDeep(state){
  if(state.controller)return
  const ctrl=state.controller=new AbortController()
  dialog('正在深读','<p id="deepStatus" aria-live="polite">正在准备模型…</p><progress id="deepProgress" max="100" value="0" aria-label="深读进度"></progress><p id="deepCount"></p>'+
    small('可暂停后继续。关闭这个窗口也会暂停。')+'<button class="primary" id="pauseDeep">暂停深读</button>')
  el('pauseDeep').onclick=()=>ctrl.abort()
  let retry=!!state.progress
  async function ask(stage,rows,signal,angle=state.angle){
    if(usePlan){
      if(state.account&&state.account!==planInfo.active)throw Error('账号已经变更，请重新选择深读范围。')
      state.account=planInfo.active
      return planAPI('analyze',{stage,rows,angle,account:state.account,model:engine.model,confirm:true},signal)
    }
    const answer=await developmentAdapter.ask(engine,state,stage,rows,signal,retry)
    retry=false
    return answer
  }
  try{
    const answer=await state.reader.run(ask,p=>updateProgress(state,p),ctrl.signal)
    if(deepJob!==state)return
    state.result=answer
    state.model=engine.model
    if(engine?.native)refreshDesktop()
    if(el('treeNotes')&&!demoGuide(current())){
      el('treeNotes').textContent='查看 AI 深读'
      if(answer.growth)el('allTree').textContent='看 AI 技能树'
    }
    if(el('deepBtn'))el('deepBtn').textContent='查看 AI 私人总结'
    if(modal.open){
      if(answer.journey&&!answer.reports)showJourney('portrait',false,state)
      else if(answer.reports&&engine?.native)showCollection(state,deskTab)
      else displayResult(state)
    }
  }catch(e){
    if(deepJob===state&&modal.open)reviewConsent(state,ctrl.signal.aborted?'本批已暂停。':e instanceof TypeError?(engine?.native?'暂时无法连接。请检查网络与本机服务后重试。':'连接中断。请重新运行体验包里的启动器并打开新页面。'):e.message,e.code)
  }finally{state.controller=null}
}
function sourceDetail(src) {
  return '<details><summary>核对原话　'+txt(src.date)+'</summary>'+small('导入顺序第 '+num(src.chat)+' 段 · 你发出的文字节选')+quote(src.excerpt)+'</details>'
}
function showJournal(state) {
  const {journal}=state.result
  showNote('逐批深读笔记',small('每批提取至多四条线索。以下只列关联到你发言的笔记，可能有误读。可按日期、笔记或原文片段查找。')+
    '<input id="findNote" type="search" placeholder="例如，渡口或 2026-02" aria-label="搜索深读笔记" autocomplete="off">'+
    '<div class="actions"><button id="backToLetter" class="primary">返回私人总结</button></div>'+
    '<p id="hits" aria-live="polite"></p><div id="matchList"></div><button id="moreNotes" class="deepLink">继续展开</button>')
  let matches=journal,shown=0
  const append=()=>{
    const slice=matches.slice(shown,shown+10)
    el('matchList').insertAdjacentHTML('beforeend',slice.map(n=>'<article class="noteRow">'+para(n.point)+sourceDetail(n.source)+'</article>').join(''))
    shown+=slice.length
    el('hits').textContent='找到 '+num(matches.length)+' 条笔记，正在显示 '+num(shown)+' 条'
    el('moreNotes').hidden=shown>=matches.length
  }
  el('findNote').oninput=e=>{
    const q=e.target.value.trim().toLowerCase()
    matches=q?journal.filter(n=>[n.point,n.source.date,n.source.excerpt].some(s=>s.toLowerCase().includes(q))):journal
    el('matchList').replaceChildren()
    shown=0
    append()
  }
  el('moreNotes').onclick=append
  el('backToLetter').onclick=()=>displayResult(state)
  append()
}
function displayResult(state,pane='notes'){
  if(state.result.journey&&!state.result.reports)return showJourney('portrait',false,state)
  if(state.result.reports)return showCollection(state,pane==='tree'?'tree':'story')
  const a=state.result,r=a.report
  const range=a.year?a.year+' 年':allInputLabel()
  const label=(state.demo?'虚构示例 · ':reading?.partial?'部分记录 · ':'')+angles[state.angle]+' · '+range+' · '+num(a.counts.chats)+' 段对话 · '+a.total+' / '+a.total+' 批已处理'
  if(a.growth)return openWorkbook(a.growth,label+' · '+num(a.counts.user)+' 条本人发言 · 选取 '+a.growth.sampled+' 段原话 · '+state.model,state,pane)
  const content=r.chapters.map((ch,i)=>{
    const src=ch.source
    const heading=src.excerpt.includes(ch.heading)?'　'+ch.heading:''
    return '<h3>'+txt(src.date+heading)+'</h3>'+quote(ch.body)+'<details><summary>核对原话与出处</summary>'+
      small('导入顺序第 '+num(src.chat)+' 段 · 你发出的文字节选')+(src.excerpt===ch.body?'':quote(src.excerpt))+'</details>'
  }).join('')
  showNote(r.title,small(label)+'<p class="deepIntro">'+txt(r.letter)+'</p>'+small(reading?.pasted?'以下日期由你填写。':'以下节选自你当时的发言，日期为消息发送时间。')+content+'<h3>留给你的一个问题</h3>'+para(r.question)+
    '<button class="deepLink" id="openJournal">查阅 '+num(a.journal.length)+' 条深读笔记</button>'+
    small(state.model+' 生成，模型可能理解有误。结果不进入分享图。')+
    '<label class="includeQuote"><input type="checkbox" id="withSource"> 在保存的 TXT 中附上上述原话</label>'+
    '<div class="actions"><button id="keepDeep" class="primary">保存私人总结</button><button id="againDeep">改选范围</button></div>')
  el('openJournal').onclick=()=>showJournal(state)
  el('keepDeep').onclick=()=>{
    const lines=[label,r.title,'','写给你的回信',r.letter,'',...r.chapters.flatMap(ch=>[ch.source.date+'　对话 '+ch.source.chat,...(el('withSource').checked?[ch.body,'']:[])]),'','留给你的一个问题',r.question,'',state.model+' 生成，请结合原始对话核对。']
    save(new Blob(['\ufeff',lines.join('\n')],{type:'text/plain;charset=utf-8'}),'回声录-'+range+'-AI私人总结.txt')
  }
  el('againDeep').onclick=changeDeep
}
function changeDeep(){
    dialog('切换深读范围',para('当前总结只保存在这个页面中。继续将清空它，请先保存需要的内容。')+
      '<button class="primary" id="clearDeep">清空并重新选择</button>')
    el('clearDeep').onclick=()=>{
      modal.classList.remove('private')
      deepJob=null
      if(el('treeNotes')&&!demoGuide(current())){
        el('treeNotes').textContent='让 AI 深读'
        el('allTree').textContent='查看整棵树'
      }
      if(el('deepBtn'))el('deepBtn').textContent='AI 深读 · '+(reading?.partial?'这些片段':'全部对话')
      if(engine?.native)refreshDesktop()
      startDeep(engine?.native?'select':undefined)
    }
}
modal.addEventListener('close',()=>{
  if(modal.open)return
  deepJob?.controller?.abort()
  deepWorker?.terminate();deepWorker=null
})
el('howAI').onclick=infoDeep
if(developmentAdapter){
  el('howAI').textContent='先试 AI 深读'
  el('homeAI').textContent=developmentAdapter.name(engine)
}

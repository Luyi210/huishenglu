'use strict'
const find = q => document.querySelector(q)
const all = q => [...document.querySelectorAll(q)]
const links = all('.steps a')
const bar = find('.steps')
const steps = all('main .step')
function highlight(){
  const y = bar.offsetHeight + 65
  const index = steps.filter(el => el.getBoundingClientRect().top <= y).length - 1
  const beforeFAQ = find('#faq').getBoundingClientRect().top > y
  links.forEach((a,i) => {
    if(i === index && beforeFAQ) a.setAttribute('aria-current','step')
    else a.removeAttribute('aria-current')
  })
}
addEventListener('scroll',highlight,{passive:true})
addEventListener('resize',highlight)
addEventListener('load',highlight)
function choose(key){
  all('.platform').forEach(panel => { panel.hidden = panel.id !== key })
  all('.platform h3').forEach(title => { title.hidden = true })
  all('[data-key]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.key === key)))
  highlight()
}
find('#install .options').hidden = false
all('[data-key]').forEach(el => el.addEventListener('click',() => choose(el.dataset.key)))
const platform = navigator.userAgentData?.platform || navigator.platform
choose(/Mac/.test(platform) && navigator.maxTouchPoints < 2 ? 'macos' : 'pc')
// Without JS all four examples remain readable, each linking to its report page.
const samples=all('#journey [data-page]')
const selectors=all('#journey [data-part]')
function previewSample(part){
  samples.forEach(el=>{el.hidden=el.dataset.page!==part})
  selectors.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.part===part)))
}
find('#journey .options').hidden=false
selectors.forEach(button=>button.addEventListener('click',()=>previewSample(button.dataset.part)))
previewSample('portrait')
function reveal(){
  const item = document.getElementById(location.hash.slice(1))
  if(item?.tagName === 'DETAILS') item.open = true
}
addEventListener('hashchange',reveal)
all('a[href^="#"]').forEach(a => a.addEventListener('click',() => {
  const target = document.getElementById(a.hash.slice(1))
  if(target?.tagName === 'DETAILS') target.open = true
}))
reveal()
// Only read files the size of a known release. The EXE and ZIP are never
// opened, unpacked, stored or sent to a server. Use the pinned release above.
const packageButton=find('#choose-package')
const packagePicker=find('#package-file')
const packageResult=find('#package-result')
function checkMessage(state, message) {
  packageResult.dataset.state=state
  packageResult.textContent=message
}
if(window.crypto?.subtle && typeof Blob.prototype.arrayBuffer==='function') {
  packageButton.hidden=false
  packageButton.onclick=()=>{
    checkMessage('','')
    packagePicker.click()
  }
  packagePicker.onchange=async()=>{
    const file=packagePicker.files[0]
    packagePicker.value=''
    if(!file)return
    const candidate=all('#checksums code').find(el=>Number(el.dataset.bytes)===file.size)
    if(!candidate){
      checkMessage('mismatch','文件大小与 v1.2.0 的两个安装包都不符。请停止安装，核对版本和下载来源。')
      return
    }
    packageButton.disabled=true
    checkMessage('busy','正在本机计算 SHA-256…')
    try {
      const bytes=await window.crypto.subtle.digest('SHA-256',await file.arrayBuffer())
      const digest=Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('')
      if(digest===candidate.textContent.trim()){
        checkMessage('match','校验值一致。文件与回声录 v1.2.0 的 '+candidate.dataset.platform+' 安装包相符。')
      }else{
        checkMessage('mismatch','SHA-256 不一致。请停止安装，从上方项目发布页重新下载。')
      }
    }catch{
      checkMessage('error','未能读取文件。请检查下载是否完成，或使用下方校验值手动比对。')
    }finally{
      packageButton.disabled=false
    }
  }
}else{
  checkMessage('error','当前浏览器不支持本机校验。请展开下方校验值手动比对。')
}
const viewer = find('#viewer')
const image = viewer.querySelector('img')
const resize = find('#resize')
const scrollArea = find('.scroll')
function setSize(large){
  scrollArea.classList.toggle('large',large)
  resize.textContent = large ? '适应屏幕' : '查看原图'
  scrollArea.scrollTo(0,0)
}
if(viewer.showModal){
  all('.shot, .show-poster').forEach(a => a.addEventListener('click',event => {
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    image.src = a.href
    const poster = a.classList.contains('show-poster')
    const save = find('#save-poster')
    image.alt = a.querySelector('img')?.alt || a.getAttribute('aria-label')
    viewer.setAttribute('aria-label',poster ? '年度长图' : a.id==='check-poster'?'下载安全海报':'操作截图')
    save.hidden = !poster
    if(poster) save.href = a.href
    viewer.showModal()
    setSize(false)
    resize.hidden = false
    find('#dismiss').focus()
  }))
  resize.onclick = () => setSize(!scrollArea.classList.contains('large'))
  find('#dismiss').onclick = () => viewer.close()
  viewer.addEventListener('click',e => { if(e.target === viewer) viewer.close() })
}
const copy = find('#copyLink')
if(navigator.clipboard?.writeText){
  copy.hidden = false
  copy.addEventListener('click',async () => {
    const label = copy.querySelector('span')
    const url = 'https://luyi210.github.io/huishenglu/'
    try{
      await navigator.clipboard.writeText(url)
      label.textContent = '已复制指南链接'
    }catch{
      window.prompt('复制指南链接',url)
    }
    setTimeout(() => { label.textContent = '复制指南链接' },2600)
  })
}

// The covers remain ordinary MP4 links on clients without native dialogs.
const stories = {
  'bridge-gpt': {
    title:'物理老师《夹在物理书里的桥》',
    chapters:[[0,'物理书'],[6.3,'两本书'],[13.8,'第二枚'],[21.9,'折痕'],[30,'手风琴'],[39,'学生提问'],[48,'展柜'],[55.2,'片尾信']]
  },
  game: {
    title:'游戏开发者《云端邮差》',
    chapters:[[0,'做个游戏'],[8,'导入年报'],[16,'调试跳跃'],[20,'技能树'],[30,'朋友试玩']]
  },
  teacher: {
    title:'物理老师《再试一次》',
    chapters:[[0,'学生提问'],[7.5,'导入年报'],[15,'单摆实验'],[22.5,'技能树'],[32.5,'下课以后']]
  },
  'game-auto': {
    title:'游戏开发者《你们都在山顶停了一会儿》',
    chapters:[[0,'云上送信'],[10.35,'年度足迹'],[16.45,'跳跃手感'],[22.5,'三枚金币'],[29.25,'技能树'],[36,'第二关']]
  },
  'teacher-auto': {
    title:'物理老师《你收起来的那根线》',
    chapters:[[0,'学生提问'],[10.35,'年度足迹'],[16.45,'零点一秒'],[22.5,'藏起短线'],[29.25,'技能树'],[36,'下课铃响']]
  }
}
const subject=key=>key.replace(/-auto$/,'')
const otherFilm=key=>key==='bridge-gpt'?'teacher-auto':(subject(key)==='game'?'teacher':'game')+(key.endsWith('-auto')?'-auto':'')
const studio = find('#screen')
const film = studio.querySelector('video')
const chapterBar = find('#chapters')
const map = find('.skill-map')
const note = find('#skill-note')
const shareLabel = find('#share-story span')
const cache = new Map()
let currentKey, currentMode, shareTimer, activeLeaf, renderId = 0
function element(tag,label){
  const el=document.createElement(tag)
  el.textContent=label
  return el
}
function action(label,run){
  const el=element('button',label)
  el.type='button'
  el.addEventListener('click',run)
  return el
}
function stopFilm(){
  film.pause()
  if(!film.hasAttribute('src'))return
  film.removeAttribute('src')
  film.replaceChildren()
  film.load()
}
function setChapter(){
  if(!currentKey)return
  const times=stories[currentKey].chapters
  const next=times.findIndex(([at])=>at > film.currentTime + .04)
  const active=(next<0?times.length:next)-1
  Array.from(chapterBar.children).forEach((node,i)=>{
    if(i===active)node.setAttribute('aria-current','true')
    else node.removeAttribute('aria-current')
  })
}
function playFilm(){
  // Mobile browsers may require a second gesture. Keep native controls available.
  film.play()?.catch(()=>{})
}
function showFilm(key,play){
  const item=stories[key]
  const path='stories/'+key
  const subtitle=document.createElement('track')
  subtitle.kind='captions'
  subtitle.srclang='zh'
  subtitle.label='中文'
  subtitle.src=path+'.vtt'
  film.setAttribute('aria-label',item.title)
  film.poster=path+'.jpg'
  film.append(subtitle)
  film.src=path+'.mp4'
  find('#raw-video').href=film.src
  find('#media-error').hidden=true
  chapterBar.replaceChildren(...item.chapters.map(([at,name])=>{
    const b=action(name,()=>{
      film.currentTime=at
      playFilm()
    })
    const stamp='0:'+String(Math.round(at)).padStart(2,'0')
    b.prepend(element('time',stamp))
    b.setAttribute('aria-label',stamp+' '+name)
    return b
  }))
  setChapter()
  if(play)playFilm()
}
// Only the approved, same-origin examples are read. Copy text from the report,
// never markup or code, so the tree stays in sync with the six-part reading.
async function readSkills(key){
  if(cache.has(key))return cache.get(key)
  const response=await fetch('stories/'+key+'.html',{credentials:'omit',redirect:'error'})
  if(!response.ok)throw Error('示例年报暂时不可用')
  const doc=new DOMParser().parseFromString(await response.text(),'text/html')
  const entries=Array.from(doc.querySelectorAll('#tree h3'),heading=>{
    const name=heading.textContent
    const info=heading.nextElementSibling.textContent
    const refs=[]
    for(let it=heading.nextElementSibling;it&&it.tagName!=='H3';it=it.nextElementSibling){
      if(it.tagName==='BLOCKQUOTE')refs.push([it.firstChild.textContent,it.querySelector('small').textContent])
    }
    return {name,info,refs}
  })
  if(entries.length!==6||entries.some(skill=>!skill.refs.length))throw Error('缺少原话')
  cache.set(key,entries)
  return entries
}
function storyHash(){
  return '#'+currentKey+(currentMode==='skills'?'-skills-'+(activeLeaf+1):'')
}
function changeAddress(first){
  const hash=storyHash()
  if(location.hash===hash)return
  if(first) history.pushState({fromGuide:true},'',hash)
  else history.replaceState(history.state,'',hash)
}
function selectLeaf(skills,index){
  activeLeaf=index
  all('#explore .leaf').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  const {name,info,refs}=skills[index]
  const quote=element('blockquote','')
  const counter=element('span','')
  let source=0
  function showRef(offset){
    source=(source+offset+refs.length)%refs.length
    const [excerpt,origin]=refs[source]
    quote.replaceChildren(document.createTextNode('“'+excerpt+'”'),element('small',origin))
    counter.textContent='原话 '+(source+1)+' / '+refs.length
  }
  const nav=element('div','')
  nav.className='evidence-nav'
  nav.append(action('上一条',()=>showRef(-1)),counter,action('下一条',()=>showRef(1)))
  nav.hidden=refs.length<2
  showRef(0)
  note.replaceChildren(element('h3',name),element('p',info),quote,nav)
}
async function showSkills(key,id){
  map.querySelectorAll('button').forEach(b=>b.remove())
  note.textContent='正在展开技能树…'
  try{
    const skills=await readSkills(key)
    if(id!==renderId)return
    skills.forEach((skill,i)=>{
      const b=action(skill.name,()=>{
        selectLeaf(skills,i)
        changeAddress(false)
        resetShare()
      })
      b.className='leaf'
      map.append(b)
    })
    selectLeaf(skills,activeLeaf)
  }catch{
    if(id!==renderId)return
    note.textContent='技能树暂时没能加载。点下方「读完整年报」，可以在个人技能树章节查看全部原话。'
  }
}
function resetShare(){
  clearTimeout(shareTimer)
  shareLabel.textContent='复制链接'
}
function openExample(key,mode,options={}){
  const {play=false,leaf=0,fromHash=false}=options
  const opening=!studio.open
  const skills=mode==='skills'
  const next=subject(otherFilm(key))
  const bridge=key==='bridge-gpt'
  const id=++renderId
  stopFilm()
  currentKey=key
  currentMode=mode
  activeLeaf=leaf
  resetShare()
  find('#screen-title').textContent=stories[key].title
  find('#screen-read').href='stories/'+subject(key)+'.html'+(skills?'#tree':'')
  find('#screen-read span').textContent=bridge?'读成长档案':'读完整年报'
  find('#change-mode').hidden=bridge
  find('#screen-script').hidden=!bridge
  find('#change-mode').textContent=skills?(key.endsWith('-auto')?'播放电影':'播放短片'):'体验技能树'
  find('#other-story').textContent=bridge?'看单摆故事':next==='teacher'?'切换到物理老师':'切换到游戏开发者'
  find('#watch').hidden=skills
  find('#explore').hidden=!skills
  if(opening)studio.showModal()
  studio.scrollTop=0
  if(!fromHash)changeAddress(opening)
  if(skills)showSkills(subject(key),id)
  else showFilm(key,play)
}
function closeExample(sync=true){
  ++renderId
  stopFilm()
  if(studio.open)studio.close()
  if(!sync)return
  if(history.state?.fromGuide)history.back()
  else {
    history.replaceState(null,'','#stories')
    find('#stories').scrollIntoView()
    const target=currentKey==='bridge-gpt'||currentKey.endsWith('-auto')?'.cover':'.promo'
    find('#stories [data-story="'+subject(currentKey)+'"] '+target).focus({preventScroll:true})
  }
}
function syncStory(){
  const match=location.hash.match(/^#((?:game|teacher)(?:-auto)?)(?:-skills-([1-6]))?$/)
  if(location.hash==='#bridge-gpt')openExample('bridge-gpt','watch',{fromHash:true})
  else if(match)openExample(match[1],match[2]?'skills':'watch',{fromHash:true,leaf:Number(match[2]||1)-1})
  else if(studio.open)closeExample(false)
}
if(studio.showModal){
  all('.cover,.promo,.show-skills,.letter-film').forEach(link=>link.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    const skills=link.classList.contains('show-skills')
    if(skills&&location.protocol==='file:')return
    event.preventDefault()
    const role=link.closest('[data-story]').dataset.story
    const key=role==='bridge-gpt'||link.classList.contains('promo')?role:role+'-auto'
    openExample(key,skills?'skills':'watch',{play:!skills})
  }))
  find('#change-mode').onclick=()=>openExample(currentKey,currentMode==='skills'?'watch':'skills',{play:true})
  find('#other-story').onclick=()=>openExample(otherFilm(currentKey),currentMode,{play:true})
  find('#close-story').onclick=()=>closeExample()
  studio.addEventListener('cancel',e=>{e.preventDefault();closeExample()})
  studio.addEventListener('click',e=>{
    if(e.target!==studio)return
    const box=studio.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)closeExample()
  })
  find('#share-story').onclick=async ()=>{
    const url='https://luyi210.github.io/huishenglu/'+storyHash()
    try{
      await navigator.clipboard.writeText(url)
      shareLabel.textContent='已复制'
      shareTimer=setTimeout(resetShare,2400)
    }catch{window.prompt('复制这份示例的链接',url)}
  }
  film.addEventListener('timeupdate',setChapter)
  film.addEventListener('error',()=>{if(film.error&&film.hasAttribute('src'))find('#media-error').hidden=false})
  addEventListener('pagehide',()=>film.pause())
  addEventListener('hashchange',syncStory)
  syncStory()
}

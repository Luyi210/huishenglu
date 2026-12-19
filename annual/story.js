let chapters=[], scenes=[]
function selectChapters() {
  endProjection()
  setAuto(false)
  const b=current()
  scenes=contents.filter(([,,,include])=>!include||include(b))
  chapters=scenes.map(s=>s[1])
  guessed=null
  render(0)
}
el('letterbox').innerHTML=cover()
modal.addEventListener('close',()=>modal.classList.remove('private'))
let guessed=null,automatic=false,timer,revealTimer,ctx,soundTimer,measure=0
function startMusic(){
  stopBeat()
  if(!window.AudioContext) return dialog('浏览器暂不支持音乐','<p>可以继续阅读全部内容。</p>')
  ctx=new AudioContext()
  ctx.resume()
  const out=ctx.createGain()
  out.gain.value=.18
  out.connect(ctx.destination)
  const note=(key,t,duration,volume)=>{
    const osc=ctx.createOscillator(), gain=ctx.createGain()
    osc.frequency.value=440*2**((key-69)/12)
    osc.type='sine'
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t+.045)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(gain);gain.connect(out)
    osc.start(t);osc.stop(t+duration+.06)
  }
  const loop=()=>{
    const chord=[[50,57,61,66],[47,54,59,62],[43,50,57,59],[45,52,59,61]][measure%4]
    const tune=[[69,73,74,78],[76,73,71,66],[69,71,74,69],[64,66,69,73],[78,81,78,76],[74,69,71,73],[71,74,78,76],[73,69,64,66]][measure%8]
    const t=ctx.currentTime+.06
    chord.forEach((k,i)=>note(k,t+i*.16,3.8,.22))
    tune.forEach((k,i)=>note(k,t+[0,.82,1.22,2.02][i],1.8,.27))
    measure++
  }
  loop()
  soundTimer=setInterval(loop,3220)
  soundLabel(true)
}
function soundLabel(on) {
  const btn=el('music')
  btn.setAttribute('aria-pressed',String(on))
  btn.title=on?'关闭音乐':'开启音乐'
  btn.setAttribute('aria-label',btn.title)
}
function stopMusic(){
  clearInterval(soundTimer)
  if(ctx) ctx.close()
  ctx=null
  soundLabel(false)
}
el('music').onclick=()=>ctx?stopMusic():startMusic()
let reel=null
function reelStops(){
  return scenes.map(([key],i)=>['days','film','beat','book','topics','dive','long','medals','share'].includes(key)?i:-1).filter(i=>i>=0)
}
function reelButton(id='playReel'){
  return reelStops().length>=4?action(id,'播放年度精华','primary','play'):''
}
function startReel(){
  if(modal.open)cancel()
  reel=reelStops()
  automatic=true
  render(reel[0])
}
function setAuto(on){
  clearTimeout(timer)
  clearTimeout(revealTimer)
  automatic=on && index<chapters.length-1
  const show=reel?.includes(index)
  const duration=show?5600:9500
  if(el('sceneName'))el('sceneName').textContent=show?'精华放映　'+pad(reel.indexOf(index)+1)+' / '+pad(reel.length):pad(index+1)+' / '+pad(chapters.length)+'　'+chapters[index]
  el('steps').style.setProperty('--duration',duration+'ms')
  const btn=el('auto')
  btn.title=automatic?'暂停播放':show?'继续放映':'自动播放'
  btn.setAttribute('aria-label',btn.title)
  btn.innerHTML=icon(automatic?'pause':'play')
  btn.setAttribute('aria-pressed',String(automatic))
  const bar=el('steps').querySelector('[aria-current]')
  if(bar){
    bar.classList.remove('running')
    void bar.offsetWidth
    if(automatic)bar.classList.add('running')
  }
  if(automatic&&scenes[index][0]==='quiz'&&guessed===null)revealTimer=setTimeout(()=>{
    guessed=-1
    render(index)
  },4300)
  document.body.classList.toggle('projecting',!!show)
  document.body.classList.toggle('paused',!!show&&!automatic)
  if(automatic)timer=setTimeout(()=>advance(1),duration)
}
el('auto').onclick=()=>{
  stopBeat()
  if(index===chapters.length-1)render(0)
  setAuto(!automatic)
}
modal.addEventListener('focusin',()=>{if(automatic)setAuto(false)})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(automatic)setAuto(false);if(ctx)stopMusic()}
})
function openStory(result,demo,files) {
  allowReading(files)
  describeInput(result,files)
  reading=result
  isDemo=demo
  el('demoTag').textContent=demo?'示例':'片段'
  el('demoTag').hidden=!demo&&!result.partial
  const years=Object.keys(result.reports).map(Number).filter(Boolean).sort((a,b)=>b-a)
  el('year').replaceChildren(...years.map(y=>new Option(y+' 年',String(y))),new Option(allInputLabel(),'0'))
  el('year').value=String(result.reports[2026]?2026:years[0])
  showStory(true)
  selectChapters()
  if(typeof openDesktopLibrary==='function')return openDesktopLibrary(true)
  if(files?.length&&planInputs.has(files[0])&&usePlan&&choices.length)prepare(0,'growth')
}
el('year').onchange=selectChapters
el('exit').onclick=()=>{
  if(typeof clearLibrary==='function')clearLibrary()
  touch=null
  endProjection()
  stopBeat()
  resetReader()
  cancel()
  setAuto(false)
  stopMusic()
  reading=null
  scenes=[];chapters=[]
  el('steps').replaceChildren()
  isDemo=false
  guessed=null
  el('spread').replaceChildren()
  el('year').replaceChildren()
  document.body.removeAttribute('data-scene')
  showStory(false)
  window.scrollTo(0,0)
  el('demo').focus({preventScroll:true})
}
const action=(id,label,kind='secondary',glyph='')=>'<button class="'+kind+'" id="'+id+'">'+(glyph?icon(glyph):'')+label+'</button>'
const big=(n,unit)=>'<em>'+num(n)+'</em> '+unit
const txt=escapeHTML
const small=(s)=>'<small>'+txt(s)+'</small>'
const recall=(s)=>'<div class="recall">'+txt(s||'这条消息没有文字。')+'</div>'
function quiz(b) {
  const hour=b.hours.indexOf(Math.max(...b.hours)),open=guessed!==null
  const options=['凌晨 0–5 点','上午 6–11 点','下午 12–17 点','晚上 18–23 点']
  const peaks=b.hours.map((v,i)=>v===b.hours[hour]?i:-1).filter(i=>i>=0)
  const ok=peaks.some(i=>guessed===Math.floor(i/6))
  const display=peaks.find(i=>guessed===Math.floor(i/6))??hour
  const title=open?(ok?'猜中了！':'答案揭晓')+'<br>'+pad(display)+':00 – '+pad(display)+':59':'猜猜看，你最常<br>几点发消息？'
  const body=open?para((peaks.length>1?'有 '+peaks.length+' 个时段并列第一。':'')+'这个小时里，你发了 '+num(b.hours[hour])+' 条消息。'+(b.nights?'凌晨 0 点至 5 点前，你共发了 '+num(b.nights)+' 条。':''))+
    action('guessAgain','再猜一次'):small('选出发言最多的单个小时所在的时段。')+
    '<div class="quiz">'+options.map((s,i)=>action('guess'+i,s)).join('')+'</div>'
  return [title,body,clockArt(b,open,display)]
}
function topics(b) {
  const data=b.topics.slice(0,4)
  const text=data.length?'你聊得最多的，<br>是'+data[0].name+'。':'每个问题，<br>都自成一页。'
  const copy=data.length?para('你在 '+num(data[0].chats)+' 段对话里提到了它。')+small('点开邮票，查看匹配条数和对话依据。'):para('这批记录没有匹配到预设主题。你留下了 '+num(b.chars)+' 个非空白字符。')
  return [text,copy,data.length?'<div class="stamps">'+data.map((t,i)=>'<button class="stamp" id="t'+i+'">'+svg([sun(100,90,71),'<circle cx="100" cy="90" r="76" fill="#2754e0"/>'+plane(57,78,.68,-6),stamp(100,93,1.12),seal(130,94,.95,b.year||'回声')][i],'0 0 200 180')+'<b>'+t.name+'</b><span>'+num(t.count)+' 条</span></button>').join('')+'</div>':pagesArt(b)]
}
function storyPages(b,n) {
  const first=b.first, c=b.longest, p=b.periods,top=p[0],end=p.at(-1)
  const d=new Date(b.peak.day*86400000)
  const now=b.year?'这一年':'这些年'
  const key=scenes[n][0]
  switch(key){
    case 'first':return [b.partial?'从这些片段，<br>读一读来时路。':b.year?'这一年的开场，<br>你还记得吗？':'最初的那句话，<br>你还记得吗？',
      para(b.partial?'这份记录里，你在 '+num(b.chats)+' 段对话中发出了 '+num(b.total)+' 条消息。':dateTime(first.ts)+'，你发出了这份记录里的第一条消息。')+(isDemo?recall(first.text):action('opening','拆开第一句话','primary','mail'))+small('记录范围　'+span(b))+(b.partial?small(reading.notice):''),firstArt(b)]
    case 'days':return ['有 '+big(b.days,'天')+'，<br>你来聊了聊。',para('你在 '+num(b.chats)+' 段对话里发出了 '+num(b.total)+' 条消息。'+(b.streak>1?'最长连续聊了 '+num(b.streak)+' 天。':''))+para((b.year?'':d.getUTCFullYear()+' 年 ')+(d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日，你发出了 '+num(b.peak.count)+' 条消息，是发言最多的一天。')+action('evidence','查看记录明细'),plot(b)]
    case 'quiz':return quiz(b)
    case 'film':return filmPage(b)
    case 'beat':return rhythmPage(b)
    case 'compare':return comparePage(b)
    case 'echo':return echoPage(b)
    case 'skills':return grovePage(b)
    case 'dive':return divePage(b)
    case 'capsule':return capsulePage(b)
    case 'medals':return badgesPage(b)
    case 'topics':return topics(b)
    case 'eras':return [(top!==end&&top.topic&&end.topic&&top.topic!==end.topic)?'从'+top.topic+'，<br>到'+end.topic+'。':'再翻一翻，<br>那些想过的事。',para(p.length>1?'每个阶段，你最常聊起这些话题。':'这段时间，你发出了 '+num(b.total)+' 条消息。')+
      '<div class="timeline">'+p.map(s=>'<div><b>'+s.label+'</b><span>'+(s.topic||'暂无主题')+'</span><span>共 '+num(s.count)+' 条</span></div>').join('')+'</div>'+action('eras','打开对话剪影','secondary','mail'),pagesArt(b)]
    case 'long':return [c.count>1?'有一段对话，<br>你聊了 '+big(c.count,'条')+'。':'一条消息，<br>也是一个开始。',para('这段对话从 '+dayText(c.from)+' 开始。'+(c.days>1?'你在 '+num(c.days)+' 个不同的日子里参与了这段对话。':''))+action('long','翻看这段对话','primary','mail')+small('按同一段对话中的用户消息数排序。'),ticket(b)]
    case 'letter':return ['给'+now+'<br>爱提问的你，',para(b.total>1?'把最初的好奇和最近的念头放在一起，看看这一路，你走到了哪里。':'你的第一句话，已经可以写成一封短短的回信。')+'<div class="actions">'+action('privateBtn','拆开私人回信','primary','mail')+action('textBtn','保存文字总结')+'</div>'+small('本机根据'+(isDemo?'虚构示例':'导入记录')+'摘编。打开后会显示对话原话。'),cover(b.year||'历年')]
    case 'share':return ['你的'+(b.year?'年度':'专属')+'称号<br>'+personality(b).title,para(personality(b).line)+action('why','这个称号怎么来的？','plain')+'<div class="actions">'+action('posterBtn','年度长图','primary','save')+action('movieBtn','年度短片','secondary','play')+action('picBtn','保存分享卡')+'</div>'+small('长图、短片与分享卡不含聊天原话或私人手记。')+action('textBtn','保存文字总结','plain'),'<div class="sheet">'+shareSheet(b)+'</div>']
    default:return keepsakePage(b,key)
  }
}
function envelope(b) {
  const word=b.recurring?[b.recurring.word,b.recurring.count,b.recurring.first.ts,b.recurring.last.ts]:b.terms.find(([,count,from,to])=>count>=2&&to-from>2592000000)||b.terms[0]
  const c=b.longest, style=personality(b)
  let body=small((isDemo?'虚构示例　':'')+'按时间、标题和消息节选在本机整理')+'<h3>亲爱的你，</h3>'
  body+=para('把日历翻回 '+dayText(b.first.ts)+'。'+(b.first.text?'你是这样开始的。':'这一天，你发出了这份记录里的第一条消息。'))
  if(b.first.text)body+=quote(b.first.text)
  if(word){
    const [w,n,a,z]=word
    body+=para('后来翻到「'+w+'」，才发现它在 '+num(n)+' 段对话的标题或开场里出现过。'+(z-a>86400000?'最早一次是 '+dayText(a)+'，最近一次是 '+dayText(z)+'。':''))
  }
  if(b.phrases.length){
    const f=b.phrases[0]
    body+=para('有一句熟悉的话，在 '+num(f.chats)+' 段对话里出现过。')+quote(f.phrase)
  }
  if(b.returned&&b.returned.after.text!==b.last.text){
    const g=b.returned
    body+=para('有一段对话停了 '+num(g.gap)+' 天。'+dayText(g.after.ts)+'，你回来写道。')+quote(g.after.text)
  }
  if(c.count>1) {
    body+=para('还记得'+(c.title?'《'+c.title+'》':'那次最长的对话')+'吗？在这里，你一共发了 '+num(c.count)+' 条消息。'+(c.days>1?'又过了些日子，你还回来接着聊。':''))
    if(c.opening&&c.closing&&c.opening!==c.closing){
      if(c.opening!==b.first.text)body+=quote(c.opening)
      if(c.closing!==b.last.text)body+=para('聊到后来，你说过这么一句。')+quote(c.closing)
    }
    if(c.reply)body+=para('GPT 有这样一段回复。')+quote(c.reply)
  }
  if(b.total>1&&b.last.text)body+=para('再翻到 '+dayText(b.last.ts)+'，你最近的一句话是这样的。')+quote(b.last.text)
  if(b.shift)body+=para('从'+b.shift.from.label+'到'+b.shift.to.label+'，你'+(b.shift.delta>0?'更常':'更少')+'用到「'+b.shift.name+'」相关的表达。')
  else if(style.count)body+=para(style.line)
  body+=para('如果明年再打开这封信，你希望自己已经找到了哪个问题的答案？')+
    '<button id="exportStory" class="primary">'+icon('save')+'整理成文字总结</button>'
  dialog('一封只给你的信',body)
  modal.classList.add('private')
  el('exportStory').onclick=()=>{modal.classList.remove('private');textOptions(b,true)}
}
function attach(id,fn) {if(el(id))el(id).onclick=fn}
function render(n){
  if(n<0||n>=chapters.length)return
  if(n===chapters.length-1)endProjection()
  stopBeat()
  index=n
  const b=current(),c=b.longest
  const regular=storyPages(b,n)
  const [title,body,art]=reel?reelPage(b,scenes[n][0],regular):regular
  document.body.dataset.scene=scenes[n][2]
  const target=el('spread')
  target.dataset.chapter=scenes[n][0]
  target.innerHTML='<div class="copy"><button id="directory" class="number" title="打开章节目录" aria-label="打开章节目录，'+chapters[n]+'"><span id="sceneName"></span>'+icon('down')+'</button><h2>'+title+'</h2>'+body+'</div><div class="figure">'+art+'</div>'
  if(!n&&reelButton()){
    target.querySelector('.copy').insertAdjacentHTML('beforeend','<div class="reelEntry">'+reelButton()+action('posterBtn','年度长图','secondary')+'</div>')
    attach('playReel',startReel)
  }
  if(!reel&&scenes[n][0]==='film'&&reelButton()){
    target.querySelector('.copy').insertAdjacentHTML('beforeend',action('playReel','播放年度精华','plain','play'))
    attach('playReel',startReel)
  }
  bindKeepsakes(b)
  bindExhibit(b)
  bindReel()
  bindDeep()
  if(scenes[n][0]==='compare')bindCompare(b)
  if(scenes[n][0]==='skills')bindGrove(b)
  if(scenes[n][0]==='echo')bindEcho(b)
  attach('movieBtn',()=>movieDialog(b))
  attach('opening',()=>dialog('最初的一句话',small(dateTime(b.first.ts))+quote(b.first.text)))
  attach('evidence',()=>dialog('聊天日历明细',para('按本地日期计入你发过消息的天数。共 '+num(b.days)+' 天，收到 '+num(b.replies)+' 条 GPT 回复。')+
    (b.longRun?'<h3>最长连续发言 · '+num(b.streak)+' 天</h3>'+para([b.longRun.from,b.longRun.to].map(n=>new Date(n*86400000).toISOString().slice(0,10)).join(' 至 ')+'，你发了 '+num(b.longRun.count)+' 条消息。')+(b.longRun.ties>1?small('有 '+num(b.longRun.ties)+' 段并列，显示最早的一段。'):''):'')+
    '<h3>你发言最多的十天</h3>'+Object.entries(b.calendar).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([i,count])=>para(new Date(i*86400000).toISOString().slice(0,10)+'　　 '+num(count)+' 条')).join('')))
  for(let i=0;i<4;i++){
    attach('guess'+i,()=>{guessed=i;setAuto(false);render(index)})
    attach('t'+i,()=>{
      const t=b.topics[i],s=t.example
      dialog(t.name+'的线索',para('共 '+num(t.count)+' 条消息匹配到这个主题，涉及 '+num(t.chats)+' 段对话。由中英文关键词归类，同一条消息可属于多个主题。')+
        (s?'<details><summary>查看相关对话的标题与开场</summary><h3>'+txt(s.title||'未命名对话')+'</h3>'+small(dayText(s.from))+quote(s.opening)+small('这是相关对话的开场，关键词可能出现在后面的消息中。')+'</details>':''))
    })
  }
  attach('guessAgain',()=>{guessed=null;render(index)})
  attach('eras',()=>dialog('每个阶段，聊得最久的事',small('按该范围内首次发言的时间归组，选取你发言最多的一段。')+b.periods.map(p=>p.sample?
    '<h3>'+txt(p.label)+'　'+txt(p.sample.title||'未命名对话')+'</h3>'+quote(p.sample.opening):para(p.label+'有延续中的对话。')).join('')))
  attach('long',()=>dialog('一段对话的首尾',small(c.title||'未命名对话')+para(dateTime(c.from))+quote(c.opening)+(c.count>1?para(dateTime(c.to))+quote(c.closing):'')+(c.reply?para('GPT 回复节选')+quote(c.reply):'')))
  attach('privateBtn',()=>envelope(b))
  attach('textBtn',()=>textOptions(b))
  attach('picBtn',()=>saveSheet(b))
  attach('why',()=>dialog('称号从哪里来',para('在五类提问方式中，出现次数最多且至少匹配到三条消息的一类决定称号。样本较少时统一用“好奇的提问者”。')+
    b.styles.map(t=>para(t.name+'　'+num(t.count)+' 条')).join('')+small('只统计用词，不做性格测评。')))
  const stops=reel||chapters.map((_,i)=>i)
  el('prev').disabled=n===stops[0]
  el('forward').querySelector('span').textContent=n===chapters.length-1?'再读一遍':'下一幕'
  el('steps').innerHTML=stops.map(i=>'<button aria-label="'+chapters[i]+'" title="'+chapters[i]+'" '+(n===i?'aria-current="step"':'')+'><i></i></button>').join('')
  Array.from(el('steps').children).forEach((button,i)=>button.onclick=()=>render(stops[i]))
  window.scrollTo(0,0)
  target.focus({preventScroll:true})
  setAuto(automatic)
}
function goScene(i){
  if(reel){endProjection();setAuto(false)}
  render(i)
}
function advance(delta){
  const step=reel?reel[reel.indexOf(index)+delta]:index+delta
  if(step!==undefined) render(step)
}
el('prev').onclick=()=>advance(-1)
el('forward').onclick=()=>index===chapters.length-1?render(0):advance(1)
window.addEventListener('keydown',e=>{
  if(document.body.classList.contains('inLibrary'))return
  if(!reading||modal.open||e.target.closest('select, input, textarea')||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='ArrowLeft') advance(-1)
  if(e.key==='ArrowRight') advance(1)
})
let touch
el('story').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
el('story').addEventListener('touchend',e=>{
  if(!touch||window.getSelection()?.toString()) return
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*2) advance(dx<0?1:-1)
  touch=null
},{passive:true})

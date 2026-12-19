// Each photograph is local vector art. The date, number of days and topic
// come from the selected month (or the selected year in the all-time view).
const disc=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const copies=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function filmArt(b,f) {
  const palettes=[
    ['#84bcfb','#fff8c7','#e5f8ff','#4785be','#1e4887'],
    ['#ffae9e','#ffe79c','#fff5d7','#7ca4e9','#255885'],
    ['#93d8ff','#ffe170','#ffbfce','#71b48b','#116651'],
    ['#8ee0dc','#ffda74','#fff3bb','#89bd4b','#067465'],
    ['#f8ce7e','#fff9d8','#abe470','#1f9573','#005c61'],
    ['#76c5fc','#ffdd50','#cef58d','#25b396','#125595'],
    ['#4e8bfa','#ffce53','#98daff','#336dd6','#143f99'],
    ['#ffaa68','#fff295','#f96e54','#aa5c82','#3e4586'],
    ['#ffad87','#ffea7b','#f16d48','#b73745','#5c3383'],
    ['#fab65c','#fff1ae','#ed6732','#a03438','#57374c'],
    ['#a390db','#ffcf91','#ed7582','#71487e','#3a3265'],
    ['#5251b0','#fff4bc','#d4e3fb','#818bd7','#283473']
  ]
  const i=(f.label-1)%12, [sky,light,far,mid,near]=palettes[i]
  const holes=y=>copies(15,j=>block(40+j*45,y,22,28,4,'var(--film)'))
  const trees=(x,y,h,color)=>`<g transform="translate(${x} ${y}) scale(${h/100})" fill="${color}"><path d="M-9 0V-21H-40L-18 -55H-31L0 -116L31 -55H18L40 -21H9V0Z"/></g>`
  const sx=185+i*22, sy=254+Math.round(61*Math.sin(i*1.2))
  const view=`<g clip-path="url(#filmWindow)">
    ${block(59,105,620,461,4,sky)}${disc(sx,sy,82,light)}
    ${i===11?copies(22,j=>sparks(64+j*30,130+((j*127)%221),4+j%5,paper)):''}
    <path fill="${far}" d="M47 397L187 292 270 339 454 205 599 311 706 276V585H47Z"/>
    <path fill="${paper}" opacity=".8" d="M355 277L454 205 525 257 460 235 478 254 438 240 411 261 414 247Z"/>
    <path fill="${mid}" d="M44 357Q188 303 349 418Q549 293 712 371V620H44Z"/>
    <path fill="${light}" d="M48 405Q283 447 474 404Q599 389 703 392V561H45Z"/>
    <path fill="${mid}" opacity=".8" d="M50 424Q284 472 404 448T727 405V589H57Z"/>
    <path d="M160 438h91m20 0h31m-34 21h102m-95 26h-64m91 10h47" stroke="${paper}" stroke-width="4"/>
    <path fill="${near}" d="M39 403Q221 411 327 584H43ZM194 579Q317 504 513 483Q614 476 678 396V592Z"/>
    ${trees(137,490,124,near)}${trees(88,499,180,near)}${trees(632,488,102,near)}
    <g transform="translate(510 481)">
      <path fill="${paper}" d="M-43 0L-22 -158H22L43 0Z"/>
      <path fill="${red}" d="M-35 -61L30 -101L35 -71L-39 -26ZM-28 -116L21 -148L25 -122L-31 -89Z"/>
      ${block(-30,-197,60,41,3,ink)}${block(-20,-192,40,28,2,gold)}
      <path fill="${red}" d="M-41 -196L0 -231L41 -196Z"/>
      ${block(-38,-161,76,10,3,ink)}${block(-9,-30,18,30,7,ink)}
    </g>
    <path d="M64 205Q155 224 224 176T390 166" fill="none" stroke="white" stroke-width="3" stroke-dasharray="9 11"/>
    <g class="fly">${plane(358,161,.65,4)}</g>
    <path stroke="${ink}" stroke-width="4" d="M535 224l16 6 11-10m6 22 11 4 7-8"/>
  </g>`
  return svg(`<defs><clipPath id="filmWindow">${block(59,105,620,455,4,paper)}</clipPath></defs>
    <g transform="rotate(-6 370 340)">
      ${block(22,49,697,570,12,'#171a481f')}${block(12,38,697,570,12,ink)}${holes(56)}${holes(570)}
      ${view}${artText(166,537,29,fullFrame(b,f),paper)}${artText(465,536,24,'●  '+num(f.days)+' 天',paper)}
    </g>${sparks(90,34,26,gold)}${sparks(132,37,12,paper)}${sun(642,516,83,12)}`)
}
const frameLabel=(b,f)=>f.label+(b.year?' 月':' 年')
const fullFrame=(b,f)=>b.year?b.year+' · '+pad(f.label):frameLabel(b,f)
const loudestFrame=b=>b.frames.reduce((a,x)=>x.total>a.total?x:a)
function frameTitle(b,f) {
  const peak=f.total===loudestFrame(b).total
  const part=b.year?'月':'年'
  const unit=frameLabel(b,f)
  if(!peak)return '这一帧，<br>停在 '+unit+'。'
  const tied=b.frames.filter(x=>x.total===f.total).length>1
  return '<em>'+f.label+'</em> '+part+'，<br>'+(tied?'发言数并列第一。':'你聊得最多。')
}
function frameCopy(b,f){
  const topic=f.hits?'其中 '+num(f.hits)+' 条提到了「'+f.topic+'」相关的话题。':''
  return para('你来聊了 '+num(f.days)+' 天，发了 '+num(f.total)+' 条消息。'+topic)
}
function filmPage(b){
  const f=loudestFrame(b), label=b.year?'月份':'年份'
  const options=b.frames.map((x,i)=>`<option value="${i}"${x===f?' selected':''}>${frameLabel(b,x)}</option>`).join('')
  return [frameTitle(b,f),`<div id="filmStatus" aria-live="polite">${frameCopy(b,f)}</div>
    <div class="filmTools">
      <button id="framePrev" aria-label="上一个有记录的${label}">${icon('back')}</button>
      <label class="year"><select aria-label="切换胶片${label}" id="frameSelect">${options}</select>${icon('down')}</label>
      <button id="frameNext" aria-label="下一个有记录的${label}">${icon('next')}</button>
      ${action('frameRead','翻看原话','primary')}
    </div>${small('把 '+b.frames.length+' 个有记录的'+label+'，装进一卷胶片。')}`,filmArt(b,f)]
}
function bindFilm(b){
  const select=el('frameSelect'), list=b.frames
  if(!select)return
  function change(step){
    setAuto(false)
    select.selectedIndex=(select.selectedIndex+step+list.length)%list.length
    const f=list[select.selectedIndex]
    document.querySelector('#spread h2').innerHTML=frameTitle(b,f)
    el('filmStatus').innerHTML=frameCopy(b,f)
    document.querySelector('#spread .figure').innerHTML=filmArt(b,f)
  }
  select.onchange=()=>change(0)
  el('framePrev').onclick=()=>change(-1)
  el('frameNext').onclick=()=>change(1)
  el('frameRead').onclick=()=>{
    const f=list[select.selectedIndex]
    const fragment=(x,label)=>'<h3>'+label+'</h3>'+small(dateTime(x.ts))+quote(x.text)
    showNote(fullFrame(b,f)+' 的来信',frameCopy(b,f)+(f.first?
      fragment(f.first,'最早写下的')+(f.first.ts===f.last.ts&&f.first.text===f.last.text?'':fragment(f.last,'最后写下的'))+
      small('节选该时段首尾两条有文字的用户消息，各取开头 120 个字符。'):
      para('这段时间只找到了没有可显示文字的消息。')))
  }
}

const weekdays='一二三四五六日'
function vinylArt(b) {
  return svg(`<g transform="rotate(5 370 333)">
    ${block(38,54,657,560,36,'#963344')}${block(38,34,657,555,36,'#ff6548')}
    ${block(58,56,617,515,20,'#ff8466')}
    <g transform="translate(316 313)">
      ${disc(0,10,242,'#442048')}${disc(0,0,243,'#151941')}
      <g id="playingDisc">
        ${copies(14,i=>`<circle r="${121+i*8}" stroke="#434677" stroke-width="2" fill="none"/>`)}
        <path fill="#9d98ff" opacity=".31" d="M-217 -91A235 235 0 0 1 -106 -210L0 0ZM217 91A235 235 0 0 1 106 210L0 0Z"/>
        ${disc(0,0,110,gold)}${sun(0,1,89,6,'#ffb943')}
      </g>
    </g>
    ${disc(597,136,52,ink)}${disc(597,136,34,'#a0adeb')}
    <path stroke="${paper}" stroke-width="16" d="M596 136L620 359Q622 382 600 398L511 460"/>
    ${block(462,424,92,60,10,ink).replace('<rect','<rect transform="rotate(-34 510 458)"')}
    ${disc(603,520,21,gold)}${disc(645,520,10,ink)}
    </g>${sparks(83,41,30,paper)}${sparks(32,82,13,gold)}
    <g transform="translate(482 25) rotate(-15)" fill="${gold}">
      <ellipse cx="-19" cy="72" rx="27" ry="19"/><ellipse cx="51" cy="72" rx="27" ry="19"/>
      <path d="M-4 74V-2L78 -8V71H66V15L8 20V74Z"/>
    </g>`,'0 0 740 655')
}
function rhythmPage(b) {
  const high=Math.max(...b.weekly), d=b.weekly.indexOf(high)
  const buttons=b.weekly.map((v,i)=>`<button data-day="${i}" aria-pressed="${i===d}" aria-label="周${weekdays[i]}，共 ${num(v)} 条消息">
    <i style="height:${4+v/high*42}px"></i>${weekdays[i]}</button>`).join('')
  return ['你的聊天节奏，<br>藏在一张唱片里。',para('周'+weekdays[d]+'的消息最多，累计 '+num(high)+' 条。'+(b.weekly.filter(x=>x===high).length>1?'有几天并列第一。':''))+
    `<div class="beatRow" role="group" aria-label="查看每天的消息数">${buttons}</div><div class="beatActions">
      ${action('listen','听听这一周','primary','sound')}<strong id="beatNow" aria-live="polite">周${weekdays[d]} · ${num(high)} 条</strong></div>`+
    small('从周一到周日，消息越多，音调越高。没有消息的那天，留一拍空白。'),vinylArt(b)]
}
let beatAudio,beatTimer
function stopBeat(){
  clearTimeout(beatTimer)
  if(beatAudio)beatAudio.close().catch(()=>{})
  beatAudio=null
  el('playingDisc')?.classList.remove('turning')
  if(el('listen'))el('listen').innerHTML=icon('sound')+'听听这一周'
}
function bindBeat(b){
  const button=el('listen')
  if(!button)return
  const buttons=[...document.querySelectorAll('[data-day]')]
  function light(i){
    buttons.forEach((item,j)=>item.setAttribute('aria-pressed',String(j===i)))
    el('beatNow').textContent='周'+weekdays[i]+' · '+num(b.weekly[i])+' 条'
  }
  buttons.forEach((item,i)=>item.onclick=()=>{stopBeat();setAuto(false);light(i)})
  button.onclick=async()=>{
    if(beatAudio){stopBeat();return}
    if(!window.AudioContext)return dialog('暂时不能播放',para('这个浏览器不支持合成音符，仍可以点按星期查看每天的消息数。'))
    setAuto(false)
    if(ctx) stopMusic()
    try{
      const ac=beatAudio=new AudioContext()
      button.innerHTML=icon('pause')+'停止播放'
      await ac.resume()
      if(beatAudio!==ac)return
      el('playingDisc').classList.add('turning')
      const low=Math.min(...b.weekly), range=Math.max(...b.weekly)-low||1
      const notes=[0,2,4,7,9,12,14,16,19]
      let j=0
      function beat(){
        if(ac!==beatAudio||j===7){stopBeat();return}
        light(j)
        const value=b.weekly[j++]
        if(value){
          const key=notes[Math.round((value-low)/range*8)]
          const hz=261.63*2**(key/12), t=ac.currentTime
          for(const [pitch,volume] of [[hz,.16],[hz*2,.035],[130.81,.034]]){
            const osc=ac.createOscillator(), envelope=ac.createGain()
            osc.frequency.value=pitch
            envelope.gain.setValueAtTime(.0001,t)
            envelope.gain.exponentialRampToValueAtTime(volume,t+.018)
            envelope.gain.exponentialRampToValueAtTime(.0001,t+.79)
            osc.connect(envelope).connect(ac.destination)
            osc.start(t);osc.stop(t+.8)
          }
        }
        beatTimer=setTimeout(beat,j===7?880:520)
      }
      beat()
    }catch{
      stopBeat()
      dialog('这次没能播放',para('请检查当前标签页是否允许播放声音，再试一次。'))
    }
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopBeat()})
modal.addEventListener('focusin',stopBeat)


const depthLabels=['1 条','2–5 条','6–19 条','20 条以上']
function seaArt(selected){
  const fish=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path fill="${c}" d="M-29 0Q-4 -27 25 -5L41 -17V15L25 5Q-4 29 -29 0Z"/>${disc(-12,-3,3,ink)}</g>`
  const sub=`<g class="floating">
    <path d="M1 -56V-108H40" stroke="${paper}" stroke-width="19"/><path d="M39 -121V-97" stroke="${red}" stroke-width="15"/>
    ${block(-57,-82,112,48,14,'#ffab2b')}
    <path fill="${red}" d="M-105 -5L-190 -59V53Z"/><path fill="${paper}" opacity=".14" d="M133 -18L361 -118V110L133 18Z"/>
    ${block(-154,-61,325,146,72,'#f59621')}${block(-154,-67,325,134,67,gold)}
    ${disc(-69,-1,43,ink)}${disc(-69,-1,33,'#8ee7ef')}${disc(-79,-10,11,paper)}
    ${disc(47,-1,46,ink)}${disc(47,-1,37,paper)}
    <g transform="translate(47 1) rotate(-10)">
      ${disc(0,0,34,'#ffae53')}${disc(-10,-8,5,ink)}${disc(10,-8,5,ink)}
      <path d="M-14 6Q0 25 14 6" stroke="${ink}" stroke-width="5"/>
    </g>
    ${copies(3,i=>disc(-218-29*i,4-24*i,9+i*3,'#fffae891'))}
    </g>`
  return svg(`<defs><clipPath id="water">${block(20,45,700,622,135,ink)}</clipPath></defs>
    <g id="seaBody" clip-path="url(#water)">
      ${['#39bccc','#1688bb','#125bad','#142a71'].map((c,i)=>block(20,45+147*i,700,190,0,c)).join('')}
      <path fill="#91f2ed" opacity=".19" d="M325 45L-105 642H93L408 45ZM478 45L281 659H437L556 45Z"/>
      ${copies(3,i=>`<path d="M40 ${192+i*147}h660" stroke="#fff9" stroke-width="2.5" stroke-dasharray="6 18"/>`)}
      ${fish(310,263,.84,'#74e2ce')}${fish(370,229,.65,paper)}${fish(568,392,1.1,'#ff8667')}${fish(627,356,.65,'#ff8667')}
      <path d="M0 598Q149 627 325 597T729 550V705H0Z" fill="#131849"/>
      <path d="M610 660Q500 507 632 477Q652 544 610 601Q663 501 726 525Q690 616 610 660M89 678Q26 620 29 584Q97 596 90 638Q112 594 141 595Q141 634 89 678" fill="#28c5ab"/>
      ${copies(4,i=>artText(132,131+i*147,27,depthLabels[i],i===selected?gold:paper,700))}
      <g id="dive" style="transform:translate(445px,${127+146*selected}px) scale(.9)">${sub}</g>
    </g>
    ${sparks(656,87,24,gold)}${sparks(695,68,12,paper)}`)
}
function diveStat(b,i){
  const group=b.depths[i]
  return para(group.chats?'这一档有 '+num(group.chats)+' 段对话，你一共发了 '+num(group.messages)+' 条消息。':'这一档没有对话。点选其他深度看看。')
}
function divePage(b){
  const follow=b.chats-b.depths[0].chats
  const selected=b.depths.findIndex(g=>g.chats===Math.max(...b.depths.map(x=>x.chats)))
  return ['有 '+big(follow,'段')+'对话，<br>你说了不止一句。',
    small('按你在同一段对话里发出的消息数分组。')+
    '<div class="depths" role="group" aria-label="选择每段的发言数">'+depthLabels.map((label,i)=>`<button class="secondary" data-depth="${i}" aria-pressed="${i===selected}">${label}</button>`).join('')+
    '</div><div id="diveStat" aria-live="polite">'+diveStat(b,selected)+'</div>',seaArt(selected)]
}
function bindDive(b){
  const levels=[...document.querySelectorAll('[data-depth]')]
  levels.forEach((btn,i)=>btn.onclick=()=>{
    setAuto(false)
    levels.forEach((node,j)=>node.setAttribute('aria-pressed',String(j===i)))
    el('diveStat').innerHTML=diveStat(b,i)
    el('dive').style.transform='translate(445px,'+(127+146*i)+'px) scale(.9)'
    el('spread').querySelectorAll('#seaBody text').forEach((t,j)=>t.setAttribute('fill',i===j?gold:paper))
  })
}
function souvenirMachine(){
  const capsule=(x,y,r,angle,color)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${r})">
    ${disc(0,0,65,color)}<path d="M-65 2A65 65 0 1 0 65 2Z" fill="${ink}" opacity=".12"/>
    ${block(-36,-25,72,49,5,paper)}<path d="M-33 -21L0 2L33 -21" stroke="${red}" stroke-width="5"/>
    <path stroke="white" d="M-41 -29Q-26 -53 -6 -50" stroke-width="9" opacity=".78"/>
    </g>`
  return svg(`<g transform="rotate(5 379 355)">
    ${disc(370,274,233,ink)}${disc(370,264,230,'#b7e6fa')}
    <g class="floating">
    ${capsule(229,222,1.15,-24,red)}${capsule(361,164,1.24,21,gold)}${capsule(490,218,1.29,36,blue)}
    ${capsule(346,294,1.15,-11,'#8346e5')}${capsule(511,339,1.03,-21,'#56c68b')}
    ${capsule(250,363,1.24,18,gold)}${capsule(412,396,1.34,-14,red)}</g>
    <path d="M187 177Q210 121 276 98" stroke="white" stroke-width="23" opacity=".8"/>
    ${disc(371,41,38,red)}${block(251,44,237,43,21,red)}
    <path d="M195 417H542L607 615Q613 645 580 645H162Q124 645 134 610Z" fill="${ink}"/>
    <path d="M193 412H542L602 592Q613 624 578 624H159Q122 624 135 592Z" fill="${red}"/>
    ${block(184,402,373,37,14,'#fc8656')}${block(220,494,151,94,14,ink)}
    ${block(236,515,119,65,8,'#fff6cb')}<path stroke="${red}" d="M239 521L296 559L352 521" stroke-width="6"/>
    ${disc(471,533,72,ink)}${disc(471,530,60,gold)}
    <g transform="rotate(-23 471 532)">${block(399,517,144,37,16,'#ee9320')}${block(399,509,144,33,16,paper)}</g>
    </g>${sun(563,126,88,13)}${sparks(79,245,34,blue)}${sparks(101,182,17,red)}${sparks(661,434,27,blue)}`)
}
function capsulePage(b){
  return ['要不要抽一封<br>过去的来信？',
    para('这台扭蛋机里，装着 '+num(b.cards.length)+' 段对话的开场。'+(b.eligible>b.cards.length?'它们从 '+num(b.eligible)+' 段有文字的对话中随机选出。':''))+
    action('drawCard','抽一封旧信','primary','mail')+small('点开会显示对话标题和你的原话。'),souvenirMachine()]
}
function bindCapsule(b){
  if(!el('drawCard'))return
  const pool=b.cards.slice()
  let left=pool.length, last
  const draw=()=>{
    if(!left)left=pool.length
    let i=Math.floor(Math.random()*left)
    if(pool[i]===last)i=(i+1)%left
    const card=last=pool[i]
    pool[i]=pool[--left]
    pool[left]=card
    showNote(dayText(card.ts)+' 的你',`<div class="drawnLetter">${stampMark()}<h3>${txt(card.title||'未命名对话')}</h3>
      ${quote(card.text)}${small('这段对话里你最早的文字消息，节选前 160 个字符。')}</div>`+
      action('drawNext',left?'再抽一封':'重新洗牌','primary','mail'))
    el('drawNext').onclick=draw
  }
  const stampMark=()=>svg(stamp(75,72,.91,-8)+seal(130,96,.62,'回声'),'0 0 168 150')
  el('drawCard').onclick=draw
}
function posterDialog(b){
  try{
    const canvas=annualPoster(b,isDemo)
    canvas.setAttribute('role','img')
    canvas.setAttribute('aria-label',(isDemo?'虚构示例，':b.partial?'部分记录，':'')+(b.year||'历年')+'，'+personality(b).title+'，活跃 '+num(b.days)+' 天，共 '+num(b.chats)+' 段对话，发送 '+num(b.total)+' 条消息。')
    dialog('年度长图',`<div class="posterTools">${action('downloadPoster','保存长图','primary','save')}${small('1080 × 2440 PNG · 不含原话')}</div><div id="posterFrame"></div>`)
    el('posterFrame').append(canvas)
    const download=el('downloadPoster')
    const name='回声录-'+(b.year||'历年')+'-年度长图'+(isDemo?'-示例':b.partial?'-部分记录':'')+'.png'
    download.disabled=true
    download.textContent='正在生成…'
    canvas.toBlob(blob=>{
      if(!download.isConnected)return
      if(!blob)return dialog('未能保存长图',para('请用新版桌面浏览器重试，或通过截图保存。'))
      download.innerHTML=icon('save')+'保存长图'
      download.disabled=false
      download.onclick=()=>save(blob,name)
    },'image/png')
  }catch{dialog('无法绘制长图',para('请用支持 Canvas 的新版浏览器重新打开。'))}
}
function bindExhibit(b){
  bindFilm(b)
  bindBeat(b)
  bindDive(b)
  bindCapsule(b)
  bindBadges(b)
  attach('posterBtn',()=>posterDialog(b))
}

// Short cut of the report for presenting to others. Use only counters and
// predefined topic labels. Raw memories require a separate, explicit action.
function reelPage(b,key,regular){
  const f=loudestFrame(b), high=Math.max(...b.weekly)
  const pages=Math.ceil(b.chars/400), longest=b.longest
  const lines={
    days:['有 '+big(b.days,'天')+'，<br>你来聊了聊。','从 '+num(b.chats)+' 段对话里，数出了你发来的 '+num(b.total)+' 条消息。'],
    film:[frameTitle(b,f),'在这'+(b.year?'个月':'一年')+'里，你聊了 '+num(f.days)+' 天。'+num(f.total)+' 条消息，留下这一帧。'],
    beat:['一周的重音，<br>落在周'+weekdays[b.weekly.indexOf(high)]+'。','这一天累计有 '+num(high)+' 条消息，'+(b.weekly.filter(x=>x===high).length>1?'与其他日子并列第一。':'比一周里的其他日子都多。')],
    book:['如果装订成册，<br>会有 '+big(pages,'页')+'。',num(b.chars)+' 个非空白字符，一页稿纸装 400 个。'],
    topics:[regular[0],'你在 '+num(b.topics[0]?.chats||0)+' 段对话里，聊起了这个话题。'],
    dive:['一句之后，<br>还有下一句。','在 '+num(b.chats-b.depths[0].chats)+' 段对话里，你发了不止一条消息。'],
    long:['最长的一次，<br>你发了 '+big(longest.count,'条')+'。','这一段长谈，开始于 '+dayText(longest.from)+'。'],
    medals:[regular[0],key==='medals'?earnedBadges(b)[0].line:'']
  }
  const [title,line]=lines[key]
  return [title,para(line)+'<div class="reelControls">'+action('endReel','细看这一幕','secondary','guide')+
    (document.fullscreenEnabled?action('wideReel',document.fullscreenElement?'退出全屏':'全屏放映','plain'):'')+'</div>',regular[2]]
}
function endProjection(){
  reel=null
  if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{})
}
function bindReel(){
  attach('endReel',()=>goScene(index))
  attach('wideReel',async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{dialog('无法进入全屏',para('当前浏览器不支持此操作。可以继续在窗口中播放。'))}
  })
}
document.addEventListener('fullscreenchange',()=>{
  if(el('wideReel'))el('wideReel').textContent=document.fullscreenElement?'退出全屏':'全屏放映'
})


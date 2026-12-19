// Six three-second cards. The renderer accepts only numbers, never raw conversations.
function movieData(b,demo) {
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0
  const partial=Object.hasOwn(b,'partial')&&b.partial===true
  const pasted=Object.hasOwn(b,'pasted')&&b.pasted===true
  const data={demo:!!demo,partial,pasted,year:count(b.year),total:count(b.total),days:count(b.days),
    chats:count(b.chats),streak:count(b.streak),chars:count(b.chars),longest:count(b.longest?.count)}
  if(pasted)return {...data,day:Number.isSafeInteger(b.peak.day)?b.peak.day:NaN,peak:count(b.peak.count)}
  const hours=Array.from({length:24},(_,i)=>count(b.hours[i]))
  const peak=Math.max(...hours)
  return {...data,hours,peak,hour:hours.indexOf(peak),tied:hours.filter(n=>n===peak).length>1}
}
function moviePainter(canvas,d) {
  canvas.width=720
  canvas.height=1280
  const g=canvas.getContext('2d',{alpha:false})
  if(!g)throw Error('canvas')
  const tau=Math.PI*2,cream='#fff8e1',gold='#ffdf45',blue='#1d4ee4',red='#f55034',navy='#11265e'
  const backgrounds=[blue,'#ffbaac','#97e6c2','#151c64','#ffe396',blue]
  const peakTime=d.pasted?peakDayText(d.day):pad(d.hour)+':00 – '+pad(d.hour)+':59'
  const year=d.year?d.year+' 年':'这些年'
  const clamp=n=>Math.max(0,Math.min(1,n))
  const ease=n=>1-(1-clamp(n))**3
  const frame=(x,y,deg,k,draw)=>{
    g.save()
    g.translate(x,y)
    g.rotate(deg*tau/360)
    g.scale(k,k)
    draw()
    g.restore()
  }
  const pen=(color,width=0,p)=>{
    if(width){
      g.strokeStyle=color
      g.lineWidth=width
      p?g.stroke(p):g.stroke()
    }else{
      g.fillStyle=color
      p?g.fill(p):g.fill()
    }
  }
  const path=(points,color,width)=>pen(color,width,new Path2D(points))
  const oval=(x,y,rx,ry,color,w=0)=>{
    g.beginPath()
    g.ellipse(x,y,rx,ry,0,0,tau)
    pen(color,w)
  }
  const circle=(x,y,r,color,w)=>oval(x,y,r,r,color,w)
  const box=(x,y,w,h,color,r=0)=>{
    if(r&&g.roundRect){
      g.beginPath()
      g.roundRect(x,y,w,h,r)
      pen(color)
    }else{g.fillStyle=color;g.fillRect(x,y,w,h)}
  }
  const label=(word,x,y,size,color,max=620,weight=800,align='center')=>{
    g.fillStyle=color
    g.textAlign=align
    g.font=weight+' '+size+'px "Avenir Next","PingFang SC","Microsoft YaHei",system-ui,sans-serif'
    g.fillText(word,x,y,max)
  }
  const stars=(time,color,positions)=>{
    positions.forEach(([x,y,r],i)=>frame(x,y,7*Math.sin(time+i),r*(1+.22*Math.sin(time*5+i))/24,()=>{
      path('M0 -30Q2 -3 24 0Q3 3 0 30Q-3 3 -24 0Q-3 -2 0 -30',color)
    }))
  }
  const envelope=(x,y,deg,s,color=red)=>frame(x,y,deg,s,()=>{
    box(-76,-50,152,100,color,7)
    path('M-71 -45L-8 8Q0 15 8 8L71 -45',cream,6)
  })
  const rays=new Path2D(Array.from({length:32},(_,i)=>{
    const r=i%2?93:119
    return (i?'L':'M')+r*Math.cos(i*tau/32)+' '+r*Math.sin(i*tau/32)
  }).join('')+'Z')
  const sun=(x,y,k,angle,t,hat)=>frame(x,y,angle,k,()=>{
    frame(0,0,t*6,1,()=>{pen(cream,9,rays);pen(gold,0,rays)})
    const blink=1-.93*Math.max(0,1-Math.abs(t-1.73)*10)
    for(const side of [-1,1]){
      oval(35*side,-13,8,17*blink,navy)
      oval(56*side,15,15,9,'#ff9255')
    }
    path('M-28 15Q0 52 28 15',navy,7)
    if(hat)frame(-13,-82,-9,.88,()=>{
      path('M-77 21Q-147 3 -75 -32Q0 -58 83 -13Q109 -1 88 16Z',cream)
      box(-75,3,155,21,red)
      path('M-74 22H115Q152 45 34 44Q-40 44 -74 22',navy)
      envelope(12,-13,0,.2,blue)
    })
  })
  const coast=(time,offset=0)=>frame(0,offset,0,1,()=>{
    for(const [x,y,k] of [[-63,653,1.2],[504,591,1.03],[642,796,.76]]){
      frame(x-28*time,y,0,k,()=>{
        path('M0 0Q14 -27 45 -22C49 -66 130 -90 148 -34Q206 -63 210 -14Q261 -26 274 0Z','#83b8ff')
        path('M37 -3Q113 -41 173 -14L221 -3Z','#cde3ff')
      })
    }
    path('M-20 1020Q100 911 315 1065T769 1030V1400H-20Z','#83deaa')
    path('M-20 1058Q174 955 475 1241L748 1240V1400H-20Z','#16a974')
    frame(589,1088,5,.95,()=>{
      path('M-42 0L-20 -124H20L42 0Z',cream)
      path('M-28 -81H28L23 -104H-23ZM-39 -15H39L34 -42H-34Z',red)
      box(-25,-157,50,37,navy)
      box(-17,-149,34,22,gold)
      box(-32,-124,64,8,navy)
      path('M-34 -157L0 -186L34 -157Z',red)
    })
    path('M14 1310Q445 962 754 1056V1400H14Z','#037866')
    path('M388 1274Q440 1188 563 1142Q631 1110 549 1081Q695 1106 592 1174Q498 1219 516 1305Z',gold)
    path('M-40 1143Q167 1076 368 1295L-40 1350Z','#075554')
  })
  function greeting(t){
    coast(t)
    stars(t,cream,[[98,178,19],[673,337,17],[585,637,14],[94,977,17]])
    label('我和 ChatGPT 的',360,218,48,cream)
    label(d.year||'这些年',360,413,210,gold,572,900)
    label('对话年报',360,499,55,cream)
    g.save()
    g.setLineDash([13,16])
    g.lineDashOffset=-t*69
    path('M-8 832Q62 916 108 859T98 810Q75 873 216 821',cream,4)
    g.restore()
    frame(340+27*t+150*ease((t-2.50)*2),817-42*Math.sin(1.65*t),-9-5*Math.sin(1.84*t),1,()=>{
      path('M0 -138Q-114 -218 -156 -190L-190 -229Q-174 -186 -207 -174Q-133 -120 -49 -115Z',red)
      sun(-35,-105,1,9,t,true)
      path('M-229 -13L261 -37L-178 46Z','#bfdaff')
      path('M-178 46L-130 168L261 -37Z','#749cf5')
      path('M-130 168L-94 78L261 -37Z','#c5dbff')
      path('M-135 64L261 -37L-2 172Z',cream)
      envelope(-8,82,-15,.34,blue)
    })
  }
  function arrivals(t){
    stars(t,blue,[[114,166,21],[605,477,30],[85,900,20],[620,1113,17]])
    label('你发出了',360,222,60,navy)
    label(num(Math.round(ease(t/.82)*d.total)),360,402,168,blue,603,900)
    label('条消息',360,485,48,navy)
    for(const [i,x] of [-193,-82,103,202].entries()){
      const u=clamp((t-.34-.18*i)/2.16)
      if(u>0)envelope(360+x*ease(u*2),871-300*Math.sin(Math.PI*.76*u),x*.19-18*u,.74*u**.32,[blue,'#ac458e','#00735c',blue][i])
    }
    frame(360,835+20*Math.cos(t*2.8),-6+3*Math.sin(t*2),.95,()=>{
      box(-243,-98,492,282,navy,21)
      path('M-252 -110L-17 -262Q0 -274 17 -262L251 -110L0 70Z','#ff8051')
      box(-252,-110,503,282,'#c83728',16)
      frame(0,115-172*ease(t/.75),3,1,()=>{
        box(-209,-124,418,257,cream,12)
        for(let j=-170;j<=168;j+=28)frame(j,-105,21,1,()=>box(-6,-8,13,16,j%56===-2?red:blue))
        label(num(d.chats)+' 段对话',0,-13,49,navy,357)
      })
      path('M-252 -110L0 33L251 -110V155Q251 173 232 173H-232Q-252 173 -252 155Z',red)
      path('M-250 166L-19 8Q0 -5 19 8L248 166', '#ff8051')
      sun(-9,49,.69,-6,t)
    })
    label('每一封，都从一句话开始。',360,1158,39,navy)
  }
  function calendar(t){
    stars(t,blue,[[607,183,32],[120,380,17],[94,996,25],[623,860,18]])
    label('在日历上，',360,226,59,navy)
    label('你点亮了这些日子',360,330,68,navy)
    frame(360,701,4*Math.sin(t*1.9)-7,.85+.15*ease(t/.64),()=>{
      box(-222,-175,482,411,blue,23)
      box(-243,-199,484,411,'#f3bc46',23)
      box(-243,-230,484,420,cream,23)
      box(-243,-230,484,106,red,23)
      box(-243,-183,484,59,red)
      label(year,0,-146,45,cream)
      for(const i of [-1,1]){
        circle(i*158,-192,22,'#b42a1d')
        box(i*158-11,-268,22,87,navy,10)
      }
      label(num(Math.round(d.days*ease(t/.85))),0,78,201,blue,410,900)
      label('个活跃日',0,149,42,navy,390)
    })
    sun(560,867+15*Math.cos(t*3),.8,12,t)
    label('最长连续聊了 '+num(d.streak)+' 天',360,1111,45,navy)
  }
  function clock(t){
    stars(t,gold,[[62,204,20],[631,138,24],[568,915,32],[95,841,23],[59,1039,10],[657,647,14]])
    if(d.pasted){
      label('单日发言最高纪录',360,235,49,cream)
      label(peakTime,360,363,74,gold,617,850)
      frame(360,689,-5+3*Math.sin(2*t),.87+.13*ease(t/.6),()=>{
        box(-236,-137,472,284,blue,15)
        box(-245,-152,472,284,cream,15)
        for(const side of [-1,1])for(let i=0;i<15;i++){
          frame(-218+i*30,side*119-10,24,1,()=>box(-6,-9,14,16,i%2?red:blue))
        }
        label(num(Math.round(d.peak*ease(t/.75))),-9,47,159,blue,389,900)
        sun(198,-129,.7,-4,t,true)
      })
      label('那一天，你发出了',360,1056,41,cream)
      label(num(d.peak)+' 条消息',360,1154,61,gold,626)
      return
    }
    label(d.tied?'发言最多的时段之一':'你最常发消息的时段',360,235,49,cream)
    label(peakTime,360,363,89,gold,617,850)
    frame(360,699,0,1,()=>{
      d.hours.forEach((n,h)=>frame(0,0,h*15,1,()=>{
        const len=9+95*n/(d.peak||1)*ease((t-.025*h)/.58)
        box(-11,-145-len,22,len,n===d.peak?gold:n?'#a897ff':'#656aa8',10)
      }))
      circle(0,0,126,'#2f3993')
      if(d.hour<6||d.hour>=18){
        frame(0,0,14*Math.sin(1.9*t),1,()=>{
          circle(-4,0,89,gold)
          circle(30,-30,74,'#2f3993')
          stars(t,cream,[[35,-36,24],[71,-1,10]])
        })
      }else sun(0,0,.83,10,t)
    })
    label('光是这个小时，',360,1075,40,cream)
    label('你就发了 '+num(d.peak)+' 条消息',360,1157,49,cream,635)
  }
  function pages(t){
    const writing=d.chars>0
    stars(t,red,[[72,254,16],[627,437,21],[96,847,14],[591,1058,33]])
    label(writing?'把你写过的话装订起来':'翻到最长的一段对话',360,221,46,navy)
    label(num(writing?d.chars:d.longest),360,393,136,blue,613,900)
    label(writing?'个非空白字符':'条你发出的消息',360,475,44,navy)
    frame(360,782+9*Math.sin(t*3),-5+5*Math.cos(t*1.97),1,()=>{
      box(-277,-158,555,356,blue,21)
      path('M97 155H147V251L122 233L97 251Z',red)
      for(const side of [-1,1]){
        g.save()
        g.scale(side,1)
        path('M0 -138Q114 -209 258 -174V162Q126 133 0 191Z','#ffc681')
        path('M0 -147Q114 -221 258 -191V139Q126 111 0 171Z',cream)
        for(let j=0;j<7;j++)frame(0,j*38,0,1,()=>path('M30 -113Q116 -155 223 -139','#c7d0f9',7))
        g.restore()
      }
      const u=(1-Math.cos(Math.PI*clamp((t-.54)/1.13)))/2
      const scale=Math.cos(u*Math.PI)
      g.save()
      g.scale(scale,1)
      path('M0 -147Q114 -235 258 -191V139Q126 71 0 171Z',scale>0?'#f2e5ba':cream)
      g.restore()
      sun(128*scale,1,.75*Math.abs(scale),2,t)
    })
    label(writing?'按每页 400 格算，约 '+num(Math.ceil(d.chars/400))+' 页':'一段对话，也有自己的篇幅。',360,1154,42,navy,609)
  }
  function finale(t){
    coast(t,187)
    stars(t,gold,[[87,177,25],[622,222,17],[57,998,21],[669,1018,18]])
    label('写给爱提问的你',360,251,63,cream)
    frame(360,657+8*Math.sin(t*2.65),-4-7*(1-ease(t/.45)),1,()=>{
      box(-271,-275,561,648,navy,14)
      box(-283,-292,566,640,cream,16)
      for(let i=0;i<18;i++){
        frame(-256+i*30,-270,28,1,()=>box(-6,-8,14,18,i%2?red:blue))
        frame(-256+i*30,321,28,1,()=>box(-6,-8,14,18,i%2?red:blue))
      }
      label(d.year||'历年',0,-62,146,blue,454,900)
      g.save()
      g.setLineDash([5,13])
      path('M-235 -28H235',navy,3)
      g.restore()
      ;[[d.days,'天有来信'],[d.chats,'段对话'],[d.total,'条消息']].forEach(([n,word],i)=>{
        const y=63+88*i
        label(num(n),36,y,68,navy,271,900,'right')
        label(word,62,y,36,navy,180,700,'left')
      })
      if(t>.32)frame(227,-248,10,.65+.38*(1-ease((t-.32)/.38)),()=>sun(0,0,1,1,t))
    })
    label('下一页，等你来写。',360,1126,47,gold)
  }
  const cuts=[greeting,arrivals,calendar,clock,pages,finale]
  return function paint(seconds){
    const index=Math.min(5,Math.floor(seconds/3)),t=seconds-index*3
    const c=index===0||index===3||index===5?cream:navy
    g.lineCap='round'
    g.lineJoin='round'
    box(0,0,720,1280,backgrounds[index])
    cuts[index](t)
    frame(44,48,0,1,()=>{
      path('M5 36L7 28C-2 9 21 -2 33 10C45 22 33 43 15 35Z',c,3)
      path('M13 23Q22 3 30 20Q33 26 27 29Q19 33 17 24Q17 20 21 19Q25 18 25 23',c,2.6)
    })
    label('回声录',98,82,32,c,136,800,'left')
    label((d.demo?'虚构示例   ·   ':'')+(d.partial?'部分记录 · ':'')+year,671,80,27,c,406,680,'right')
    if(index<5&&t>2.64){
      const r=((t-2.64)/.36)**1.7*1480
      circle(index%2?640:80,1290,r+31,gold)
      circle(index%2?640:80,1290,r,backgrounds[index+1])
    }
  }
}


// 80 bpm, one bar per scene. Audio goes exclusively to the file, never a microphone.
function movieScore(ac,destination) {
  const notes=[
    [48,55,64,67,72,76,79],[45,52,60,64,69,72,76],[41,48,60,65,69,74,72],
    [43,50,59,62,67,71,74],[41,48,57,60,65,69,76],[48,55,60,64,67,72,79]
  ]
  const origin=ac.currentTime+.05
  function play(key,start,duration,peak){
    const voice=ac.createOscillator(),env=ac.createGain()
    const t=origin+start
    voice.frequency.value=440*2**((key-69)/12)
    env.gain.setValueAtTime(.0001,t)
    env.gain.exponentialRampToValueAtTime(peak*1.6,t+.026)
    env.gain.exponentialRampToValueAtTime(.0001,t+duration)
    voice.connect(env).connect(destination)
    voice.start(t)
    voice.stop(t+duration+.015)
  }
  notes.forEach((chord,i)=>{
    const t=i*3
    play(chord[0],t,2.48,.116)
    play(chord[1],t+.375,1.68,.084)
    play(chord[2],t+.75,1.51,.066)
    play(chord[1],t+1.50,1.29,.061)
    const tune=[[4,5,6,5],[6,5,4,3],[5,6,4,3],[4,3,2,4],[5,6,4,3],[4,5,6,5]][i]
    tune.forEach((k,j)=>play(chord[k],t+[0,.75,1.125,1.875][j],1,.116))
  })
}

function movieTypes(audio){
  const candidates=audio?
    ['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus']:
    ['video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp9','video/webm;codecs=vp8']
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return []
  return candidates.filter(type=>MediaRecorder.isTypeSupported(type))
}

let closeMovie=null
function movieDialog(b){
  closeMovie?.()
  const data=movieData(b,isDemo),seconds=18
  const supported=movieTypes(false).length>0
  const hasScore=!!window.AudioContext&&movieTypes(true).length>0
  const range=(data.demo?'虚构示例 · ':'')+(data.partial?'部分记录 · ':'')+(data.year?data.year+' 年':'历年')
  const peakCaption=data.pasted?peakDayText(data.day)+'，单日最多发出 '+num(data.peak)+' 条消息。':pad(data.hour)+' 点这一小时内共发出 '+num(data.peak)+' 条消息。'
  const caption=`${range}，活跃 ${num(data.days)} 天，有 ${num(data.chats)} 段对话，发出 ${num(data.total)} 条消息。最长连续聊了 ${num(data.streak)} 天。${peakCaption}${data.chars?'输入了 '+num(data.chars)+' 个非空白字符。':'最长一段对话发出 '+num(data.longest)+' 条消息。'}`
  dialog('年度短片',`<div id="movieStudio">
    <div class="movieStage"><canvas id="movieCanvas" role="img" aria-label="${txt(caption)}"></canvas>
      <video id="movieResult" aria-label="${txt(caption)}" controls playsinline hidden></video></div>
    <div class="movieTools">
      <div id="movieInfo">${range} · 18 秒 · 竖屏</div>
      <div id="moviePreview">
        <button id="playMovie" aria-label="播放动画预览">${icon('play')}</button>
        <input id="seekMovie" aria-label="短片预览进度（秒）" type="range" step=".1" value="0" min="0" max="18">
        <output for="seekMovie" id="movieClock">00 / 18</output>
      </div>
      <label id="movieAudio" ${hasScore?'':'hidden'}><input type="checkbox" id="scoreMovie" checked>成片加入配乐</label>
      <p id="movieNote" role="status"></p>
      <div class="movieActions">
        ${action('makeMovie','生成短片','primary','play')}
        <button class="primary" id="saveMovie" hidden>${icon('save')}保存短片</button>
        <button class="secondary" id="cancelMovie" hidden>取消生成</button>
        <button class="secondary" id="remakeMovie" hidden>重新制作</button>
        <button class="secondary" id="movieLong" hidden>改存年度长图</button>
      </div>
    </div></div>`)
  const id=el('movieStudio'),canvas=el('movieCanvas'),video=el('movieResult')
  const play=el('playMovie'),seek=el('seekMovie'),clock=el('movieClock')
  const audio=el('scoreMovie'),note=el('movieNote'),preview=el('moviePreview'),music=el('movieAudio')
  const record=el('makeMovie'),download=el('saveMovie'),again=el('remakeMovie'),stop=el('cancelMovie'),fallback=el('movieLong')
  const duration=seconds*1000
  let paint,frame=0,stream,encoder,ac,url,watchdog,saved,playing=false,active=true
  function endCapture(){
    clearTimeout(watchdog)
    cancelAnimationFrame(frame)
    if(encoder){
      encoder.onerror=encoder.onstop=encoder.ondataavailable=null
      if(encoder.state!=='inactive')try{encoder.stop()}catch{}
      encoder=null
    }
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    if(ac){ac.close().catch(()=>{});ac=null}
  }
  function releaseVideo(){
    video.onerror=null
    if(url){
      video.pause()
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      url=null
    }
    saved=null
    download.onclick=null
    video.hidden=true
    canvas.hidden=false
  }
  function finish(){
    active=false
    endCapture()
    releaseVideo()
    observer.disconnect()
    modal.removeEventListener('close',onClose)
    document.removeEventListener('visibilitychange',onVisibility)
    window.removeEventListener('pagehide',finish)
    closeMovie=null
  }
  function onClose(){if(!modal.open||!id.isConnected)finish()}
  function onVisibility(){
    if(!document.hidden)return
    if(encoder)reset('页面切到后台，已停止生成。请回到此页后重试。')
    else{pause();video.pause()}
  }
  const observer=new MutationObserver(onClose)
  observer.observe(el('dialogBody'),{childList:true})
  closeMovie=finish
  modal.addEventListener('close',onClose)
  document.addEventListener('visibilitychange',onVisibility)
  window.addEventListener('pagehide',finish)
  fallback.onclick=()=>{finish();posterDialog(current())}
  function pause(){
    cancelAnimationFrame(frame)
    playing=false
    play.innerHTML=icon('play')
    play.setAttribute('aria-label','播放动画预览')
  }
  function display(t){
    paint(t)
    seek.value=String(t)
    clock.textContent=pad(Math.floor(t))+' / 18'
  }
  function reset(message='',failed=false){
    pause()
    endCapture()
    releaseVideo()
    seek.disabled=audio.disabled=false
    music.hidden=!hasScore
    play.hidden=preview.hidden=false
    record.hidden=!supported
    download.hidden=again.hidden=stop.hidden=true
    fallback.hidden=supported&&!failed
    note.textContent=message||(supported?'仅展示统计，不含对话原文。生成时请保持此页在前台。':'此浏览器可以预览动画。请用新版 Edge 或 Chrome 生成视频，或改存长图。')
    display(0)
  }
  try{
    paint=moviePainter(canvas,data)
    reset()
  }catch{
    record.hidden=preview.hidden=music.hidden=true
    fallback.hidden=false
    note.textContent='此浏览器暂时无法绘制短片，请尝试保存年度长图。'
    return
  }
  play.onclick=()=>{
    if(playing)return pause()
    playing=true
    play.innerHTML=icon('pause')
    play.setAttribute('aria-label','暂停动画预览')
    const start=performance.now()-(+seek.value===seconds?0:+seek.value*1000)
    function tick(){
      const elapsed=clampTime(performance.now()-start)
      display(elapsed/1000)
      if(elapsed<duration)frame=requestAnimationFrame(tick)
      else pause()
    }
    tick()
  }
  const clampTime=t=>Math.max(0,Math.min(duration,t))
  seek.oninput=()=>{pause();display(+seek.value)}
  again.onclick=()=>reset()
  stop.onclick=()=>reset('已取消。可以调整配乐后重新生成。')
  const fail=()=>{if(active)reset('这次生成失败。可尝试关闭配乐后重试，或改存年度长图。',true)}
  function ready(blob){
    endCapture()
    if(!active||!id.isConnected)return
    if(!blob.size)return fail()
    saved=blob
    const type=blob.type.startsWith('video/mp4')?'MP4':'WebM'
    preview.hidden=stop.hidden=true
    canvas.hidden=true
    video.hidden=download.hidden=again.hidden=false
    note.textContent='已生成 '+type+' 短片，可播放检查后保存。'
    download.innerHTML=icon('save')+'保存 '+type
    download.onclick=()=>save(saved,'回声录-'+(data.year||'历年')+'-年度短片'+(data.demo?'-示例':'')+(data.partial?'-部分记录':'')+'.'+type.toLowerCase())
    url=URL.createObjectURL(saved)
    video.onerror=()=>{
      video.hidden=true
      canvas.hidden=false
      display(0)
      note.textContent='浏览器未能预览成片。可保存后在本机播放器中打开，或关闭配乐重试。'
    }
    video.src=url
    video.load()
  }
  record.onclick=()=>{
    pause()
    display(0)
    const score=hasScore&&audio.checked
    record.hidden=play.hidden=music.hidden=fallback.hidden=true
    seek.disabled=audio.disabled=true
    stop.hidden=false
    note.textContent='正在本机生成，请保持此页在前台。'
    try{
      stream=canvas.captureStream(30)
      if(score){
        const audioContext=ac=new AudioContext()
        audioContext.resume().catch(()=>{if(ac===audioContext&&active)fail()})
        const output=ac.createMediaStreamDestination()
        stream.addTrack(output.stream.getAudioTracks()[0])
        movieScore(ac,output)
      }
      const chunks=[]
      let completed=false
      for(const mimeType of movieTypes(score)){
        try{
          encoder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4600000,audioBitsPerSecond:96000})
          encoder.start()
          break
        }catch{encoder=null}
      }
      if(!encoder)return fail()
      encoder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      encoder.onerror=fail
      encoder.onstop=()=>completed?ready(new Blob(chunks,{type:encoder.mimeType})):fail()
      const start=performance.now()
      watchdog=setTimeout(fail,duration+12000)
      function capture(){
        if(!active||!id.isConnected)return finish()
        try{
          const elapsed=clampTime(performance.now()-start)
          display(elapsed/1000)
          if(elapsed<duration)frame=requestAnimationFrame(capture)
          else{
            completed=true
            encoder.stop()
            note.textContent='正在整理视频文件…'
          }
        }catch{fail()}
      }
      capture()
    }catch{fail()}
  }
}


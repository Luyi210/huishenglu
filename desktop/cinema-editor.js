// Rendering uses an in-memory draft and, if selected, local speech. No model request.
let closeCinema=null
let cinemaBooks=new WeakMap()
function clearCinema(){
  closeCinema?.()
  cinemaBooks=new WeakMap()
}
function cinemaTypes(audio){
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return []
  const mp4='video/mp4;codecs=avc1.42E01F'+(audio?',mp4a.40.2':'')
  return [mp4,'video/mp4',...movieTypes(audio).filter(x=>x.startsWith('video/webm'))].filter(x=>MediaRecorder.isTypeSupported(x))
}
function cinemaPlan(b,result,demo){
  const draft=cinemaDraft(b,result,b.cinemaRows||[])
  const frames=b.year?Array.from({length:12},(_,i)=>b.frames.find(f=>f.label===i+1)||{label:i+1,total:0}):b.frames.slice(-12)
  // Preserve the first and final beats even when fewer than four safe lines exist.
  const lines=Array.from({length:4},()=>({text:'',date:''}))
  draft.lines.forEach((l,i)=>{lines[Math.round(i*3/Math.max(1,draft.lines.length-1))]=l})
  const question=result?.reports?.next?.title?.trim()
  const ending=typeof question==='string'&&/^[\p{L}，。、《》 ]{4,17}[？?]$/u.test(question)?question:({
    game:'下一关，会是什么样？',physics:'下次实验，我们先问什么？',code:'下一个想法，什么时候动手？',
    photo:'下一张照片，会拍到什么？',study:'接下来，想弄懂什么？',daily:'下一次，我还想问……'
  })[draft.theme]
  return {...draft,ending,lines,year:b.year,days:b.days,total:b.total,chats:b.chats,chars:b.chars,
    partial:!!(b.pasted||b.partial),demo:!!demo,deep:!!result,labels:frames.map(f=>f.label+(b.year?'月':'')),
    frames:frames.map(f=>f.total),duration:45,tall:false,score:draft.theme==='game'?'pixel':'piano'}
}
function cinemaEditor(b,state=null,project=null){
  closeCinema?.()
  resetDeskArt()
  const cached=cinemaBooks.get(b)
  const live=state||((b.year===2026&&deskSample())?(deskDemo??=deskExample()):deepJob)
  const matching=live?.result?.year===b.year?live.result:null
  const result=matching||cached
  const ai=!!project?.aiShots
  const source=ai?'已复用 GPT 八幕剧本 · '+project.total+' 条原话可核对':project?'项目节选 · '+project.total+' 条本人发言':live?.archive?'已复用年报，核对了 '+result.verified+' 条原话':matching?(live.sample?'已复用摄影手记':live.demo?'已复用示例深读':'已复用本次深读'):cached?'已复用已保存年报':'从本人发言中选材'
  const draft=project||cinemaPlan(b,result,isDemo||matching&&live.demo||cached?.demo)
  const localSpeech=!!(window.AudioContext&&window.OfflineAudioContext&&echoCanNarrate())
  const option=(value,label,selected)=>'<option value="'+value+'"'+(value===selected?' selected':'')+'>'+txt(label)+'</option>'
  const controls=[
    ['Style','画面',ai?[['auto','逐幕分镜'],...Object.entries(cinemaThemes)]:Object.entries(cinemaThemes),draft.theme],
    ['Time','片长',[[30,'30 秒'],[45,'45 秒'],[60,'60 秒']],draft.duration],
    ['Ratio','比例',[['wide','横屏 16∶9'],['tall','竖屏 9∶16']],'wide'],
    ['Score','配乐',[['piano','暖调钢琴'],['pixel','像素电子'],['mute','无配乐']],draft.score]
  ]
  const stages=ai?['片头','开篇','第三幕','第四幕','第五幕','第六幕','第七幕','片尾']:['片名','开篇','足迹','转折','探索','技能','回望','片尾']
  const positions=ai?stages.map((_,i)=>i):[1,3,4,6]
  showNote('我的年度电影',`<section id="cinema">
    <div class="cinSource"><span>${txt(draft.period||(draft.partial?'所选片段':deskRange(b.year)))}　·　${txt(source)}　·　本机生成，不调用模型</span>
    <button id="cinLoad" type="button" title="选择这份记录原先保存的 HTML 年报，需包含本人原话">复用已保存年报</button>
    <input id="cinBook" type="file" accept=".html,text/html" hidden></div>
    <div class="cinBody">
     <section class="cinMonitor" aria-label="电影预览">
      <div class="cinScreen">
       <canvas id="cinFrame" role="img" aria-label="年度电影预览"></canvas>
       <video id="cinVideo" aria-label="导出的年度电影" controls playsinline hidden></video>
      </div>
      <div class="cinTransport">
       <button id="cinPlay">播放</button>
       <input type="range" id="cinSeek" min="0" max="45" value="0" step="0.05" aria-label="视频时间">
       <time id="cinClock"></time>
      </div>
      <div class="cinCuts" role="group" aria-label="选择镜头">${stages.map((s,i)=>'<button data-cut="'+i+'" aria-label="'+s+'">'+(ai&&i>0&&i<7?'0'+(i+1):s)+'</button>').join('')}</div>
      <output id="cinStatus" role="status"></output>
     </section>
     <fieldset id="cinPanel">
      <legend>编辑剧本</legend>
      <div class="cinSettings">${controls.map(([id,label,opts,value])=>'<label>'+label+'<select id="cin'+id+'">'+opts.map(([v,l])=>option(v,l,value)).join('')+'</select></label>').join('')}</div>
      ${ai?cinemaStoryForm(draft,stages,localSpeech):`
      <label class="cinText">片名<input id="cinTitle" maxlength="18" autocomplete="off" spellcheck="false"></label>
      <label class="cinSwitch"><input type="checkbox" id="cinQuotes" checked>使用发言节选</label>
      <div id="cinScript">${draft.lines.map((line,i)=>`<div class="cinRow"><button type="button" data-jump="${positions[i]}" aria-label="预览${stages[positions[i]]}">${stages[positions[i]]}<small></small></button>
        <textarea rows="2" maxlength="46" id="cinText${i}" aria-label="${stages[positions[i]]}字幕" autocomplete="off" spellcheck="false" placeholder="留空使用统计或过场文字"></textarea></div>`).join('')}</div>
      <label class="cinText">技能与话题<input type="text" id="cinSkills" maxlength="60" autocomplete="off" spellcheck="false" aria-describedby="cinHelp"></label>
      <label class="cinText">片尾<input id="cinEnd" maxlength="18" autocomplete="off" spellcheck="false"></label>
      <small id="cinHelp">用顿号隔开，最多六项。每项最多六个字。</small>
      `}
     </fieldset>
    </div>
    <div class="cinFoot">
      <p>导出会包含所选文字和数据。请核对字幕和旁白中的个人信息。</p>
      <button id="cinBack" hidden>返回修改</button>
      <button id="cinCancel" hidden>取消生成</button>
      <button id="cinSave" class="primary" hidden>保存影片</button>
      <button id="cinMake" class="primary">确认内容并生成</button>
    </div>
  </section>`)
  const root=el('cinema'),panel=el('cinPanel'),frame=el('cinFrame'),video=el('cinVideo'),seek=el('cinSeek')
  const play=el('cinPlay'),make=el('cinMake'),store=el('cinSave'),back=el('cinBack'),stop=el('cinCancel'),note=el('cinStatus')
  const quoteBox=el('cinQuotes'),title=el('cinTitle'),tags=el('cinSkills'),load=el('cinLoad')
  const inputs=draft.lines.map((l,i)=>el('cinText'+i))
  const cuts=[...root.querySelectorAll('[data-cut]')]
  const timeline=root.querySelector('.cinTransport'),nav=root.querySelector('.cinCuts')
  const presets=controls.map(([id])=>el('cin'+id))
  const ending=el('cinEnd')
  if(project)load.hidden=true
  if(!ai)el('cinTitle').parentNode.insertAdjacentHTML('afterend',
    '<div class="cinSpoken"><label class="cinSwitch"><input type="checkbox" id="cinVoice">中文旁白</label>'+
    '<details><summary>查看与编辑旁白稿</summary><small>'+
    (localSpeech?'语音在本机合成。':'当前环境未找到可用的中文语音，可查看剧本。')+
    '旁白也会选用字幕以外的发言。修改字幕会重编旁白，清空某句可让该镜头留白。</small>'+
    stages.map((stage,i)=>'<label class="cinText">'+stage+'<textarea rows="2" id="cinSpeech'+i+'" maxlength="64" autocomplete="off"></textarea></label>').join('')+
    '<button id="cinResetVoice" type="button">重编全部旁白</button></details></div>')
  const voice=el('cinVoice')
  voice.disabled=!localSpeech
  voice.checked=localSpeech&&(ai||!!(project&&draft.demo))
  const speech=stages.map((_,i)=>el('cinSpeech'+i))
  const art=ai?stages.map((_,i)=>el('cinScene'+i)):[]
  const cards=[...panel.querySelectorAll('.cinStoryRow')]
  if(ai)speech.forEach((field,i)=>field.value=draft.aiShots[i].voice)
  ending.value=draft.ending
  title.value=draft.title
  if(tags)tags.value=draft.skills.join('、')
  inputs.forEach((input,i)=>input.value=draft.lines[i].text)
  if(!window.AudioContext||!window.OfflineAudioContext)el('cinScore').value='mute'
  let edited,pos=0,phase='edit',asset=null,objectURL='',playing=null,audio=null,disposed=false
  const visible=()=>!disposed&&root.isConnected&&modal.open
  const say=s=>{note.textContent=s}
  function readFields(){
    const [style,seconds,ratio,score]=presets.map(p=>p.value)
    const skills=ai?[]:tags.value.split(/[、，,/\s]+/).filter(Boolean)
    const lines=inputs.map((input,i)=>{
      const text=quoteBox.checked?input.value.trim().replace(/[\r\n]+/g,' '):''
      const old=draft.lines[i]
      const changed=old.text!==text
      if(!ai)input.parentElement.querySelector('small').textContent=!text?'过场':changed?'旁白':draft.partial?'节选':old.date.slice(5).replace('-','/')
      return {text,edited:changed,date:changed?'':old.date}
    })
    edited={...draft,ending:ending.value.trim(),lines,theme:style,duration:Number(seconds),tall:ratio==='tall',score,
      title:title.value.trim()||(ai?'':'我的年度电影'),skills:skills.slice(0,6).map(s=>Array.from(s).slice(0,6).join(''))}
    const invalid=skills.length>6||skills.some(s=>Array.from(s).length>6)
    tags?.setCustomValidity(invalid?'请使用最多六项，每项不超过六个字。':'')
    if(ai){
      // The opt-out exports a generic silent scene (with optional music).
      // Do not send a hidden line to speech or leave it in the render state.
      const useScript=quoteBox.checked
      voice.disabled=!localSpeech||!useScript
      art.forEach(field=>field.disabled=style!=='auto')
      if(!useScript){
        Object.assign(edited,{title:'',ending:'',year:0,theme:'daily',seed:0,scenes:[]})
        audio=null
      }
      edited.aiShots=lines.map((line,i)=>({
        caption:line.text,voice:useScript?speech[i].value.trim():'',
        scene:useScript?art[i].value:'auto'
      }))
    }else{
      const script=journeyVoice(edited)
      script.forEach((text,i)=>{if(!speech[i].dataset.manual)speech[i].value=text})
    }
    edited.voice=voice.checked&&!voice.disabled?speech.map(field=>field.value.trim()):[]
    const hasAudio=score!=='mute'||edited.voice.some(Boolean)
    const ok=cinemaTypes(hasAudio).length>0
    make.disabled=!ok||invalid
    if(!ok)say(hasAudio&&cinemaTypes(false).length?'请关闭旁白并选择无配乐后再生成。':'当前系统缺少录制能力，可预览或使用年度长图。')
    else if(invalid)say(tags.validationMessage)
    else if(ai&&!quoteBox.checked)say('剧本已关闭，将导出通用画面，不含片名、字幕或语音。')
    else say('点镜头查看画面，拖动进度条可定位。生成时请保持窗口在前台。')
    seek.max=seconds
    el('cinScript').hidden=!quoteBox.checked
    root.classList.toggle('cinTall',edited.tall)
    const w=edited.tall?720:1280,h=edited.tall?1280:720
    if(frame.width!==w||frame.height!==h){frame.width=w;frame.height=h}
  }
  const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
  let active=-1
  function display(seconds){
    pos=Math.max(0,Math.min(edited.duration,seconds))
    cinemaPaint(frame,edited,pos)
    seek.value=String(pos)
    const stamp=clock(pos)+' / '+clock(edited.duration)
    if(el('cinClock').textContent!==stamp)el('cinClock').textContent=stamp
    const next=cinemaCuts.slice(1,-1).filter(p=>pos>=edited.duration*p).length
    if(active!==next){
      active=next
      cuts.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===active)))
      cards.forEach((card,i)=>card.classList.toggle('cinHere',i===active))
    }
  }
  function mode(value){
    phase=value
    const edit=value==='edit',ready=value==='ready',busy=value==='export'
    panel.disabled=load.disabled=!edit
    back.hidden=store.hidden=video.hidden=!ready
    make.hidden=!edit;stop.hidden=!busy
    frame.hidden=timeline.hidden=nav.hidden=ready
    play.disabled=seek.disabled=busy
    cuts.forEach(b=>b.disabled=busy)
  }
  function halt(){
    const r=playing
    if(!r)return
    playing=null
    r.abort.abort()
    cancelAnimationFrame(r.raf);clearTimeout(r.timeout)
    if(r.recorder&&r.recorder.state!=='inactive')r.recorder.stop()
    r.stream?.getTracks().forEach(track=>track.stop())
    r.ac?.close().catch(()=>{})
    play.textContent='播放'
    mode('edit')
  }
  function forgetVideo(){
    video.pause();video.removeAttribute('src');video.load()
    if(objectURL)URL.revokeObjectURL(objectURL)
    objectURL='';asset=null
  }
  function ready(blob){
    halt()
    if(!blob.size)return say('没有录到视频，请尝试无配乐模式。')
    asset=blob
    objectURL=URL.createObjectURL(blob)
    video.src=objectURL
    mode('ready')
    const ext=blob.type.includes('mp4')?'MP4':'WebM'
    store.textContent='保存 '+ext
    say('已在本机生成 '+ext+'，保存前可再次播放检查。')
  }
  async function music(ac,r){
    const {score,duration,voice}=edited
    const key=JSON.stringify([score,duration,voice])
    if(audio?.key!==key){
      const off=new OfflineAudioContext(2,48000*duration,48000)
      const bed=off.createGain()
      bed.gain.value=voice.some(Boolean)?.35:1
      bed.connect(off.destination)
      cinemaScore(off,bed,score,duration,0)
      for(let i=0;i<voice.length;i++){
        if(!voice[i])continue
        if(playing!==r)return null
        say('正在本机合成旁白 '+(i+1)+' / '+voice.length+'…')
        const wav=await echoNarrate(voice[i],r.abort.signal)
        if(playing!==r)return null
        const buffer=await ac.decodeAudioData(wav)
        if(playing!==r)return null
        const source=off.createBufferSource(),amp=off.createGain()
        const available=(cinemaCuts[i+1]-cinemaCuts[i])*duration-.52
        source.buffer=buffer
        const rate=Math.max(1,buffer.duration/available)
        if(rate>1.35)throw Error('「'+stages[i]+'」旁白过长，请在旁白稿中删短这句或增加片长。')
        source.playbackRate.value=rate
        let peak=.1
        for(const x of buffer.getChannelData(0))peak=Math.max(peak,Math.abs(x))
        amp.gain.value=Math.min(3,.73/peak)
        source.connect(amp).connect(off.destination)
        source.start(cinemaCuts[i]*duration+.29)
      }
      if(playing!==r)return null
      audio={key,buffer:off.startRendering()}
    }
    const buffer=await audio.buffer
    if(ac.state==='closed')return null
    const player=ac.createBufferSource()
    player.buffer=buffer
    return player
  }
  async function run(record){
    if(!visible()||playing||phase!=='edit')return
    if(record&&tags&&!tags.reportValidity())return
    const r=playing={abort:new AbortController()}
    if(record){mode('export');display(0)}
    else if(pos>=edited.duration-.03)display(0)
    const start=pos,withScore=edited.score!=='mute'||edited.voice.some(Boolean)
    play.textContent='暂停'
    const fail=(reason)=>{
      if(playing!==r)return
      halt();audio=null
      say(typeof reason==='string'?reason:'生成已停止。请保持窗口可见，或切换到无配乐后再试。')
    }
    try{
      let sound=null
      if(withScore){
        say('正在本机编排配乐…')
        const ac=r.ac=new AudioContext()
        await ac.resume()
        if(playing!==r)return
        try{sound=await music(ac,r)}
        catch(err){return fail(edited.voice.length?err.message+' 也可关闭旁白后重试。':null)}
        if(playing!==r)return
      }
      if(record){
        const stream=r.stream=frame.captureStream(30)
        if(sound){
          const output=r.ac.createMediaStreamDestination()
          sound.connect(output)
          stream.addTrack(output.stream.getAudioTracks()[0])
        }
        const parts=[]
        for(const mimeType of cinemaTypes(!!sound)){
          try{
            const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:6000000,audioBitsPerSecond:160000})
            rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
            rec.onstop=()=>{if(playing===r&&visible())r.final?ready(new Blob(parts,{type:rec.mimeType})):fail()}
            rec.onerror=fail
            rec.start();r.recorder=rec
            break
          }catch{}
        }
        if(!r.recorder)throw Error('Recorder unavailable')
        r.timeout=setTimeout(fail,edited.duration*1000+16000)
        say('正在生成 '+edited.duration+' 秒影片，请保持窗口在前台。')
      }else{
        if(sound)sound.connect(r.ac.destination)
        say('预览中。暂停后可修改字幕和画面。')
      }
      const epoch=performance.now()
      if(sound)sound.start(0,start)
      function tick(){
        if(playing!==r||!visible())return
        try{
          const elapsed=start+(performance.now()-epoch)/1000
          display(elapsed)
          if(elapsed<edited.duration)r.raf=requestAnimationFrame(tick)
          else if(record){
            r.final=true
            r.recorder.stop()
            say('正在整理视频文件…')
          }else{halt();say('预览完毕。可以重新播放或生成影片。')}
        }catch{fail()}
      }
      tick()
    }catch{fail()}
  }
  function jump(i){
    halt()
    display((cinemaCuts[i]+cinemaCuts[i+1])*.5*edited.duration)
    if(cards[i]&&panel.scrollHeight>panel.clientHeight){
      const dy=cards[i].getBoundingClientRect().top-panel.getBoundingClientRect().top
      panel.scrollTop+=dy-10
    }
    say('正在查看「'+stages[i]+'」。')
  }
  root.querySelectorAll('[data-jump],[data-cut]').forEach(button=>{
    button.onclick=()=>jump(Number(button.dataset.jump||button.dataset.cut))
  })
  function edit(e){
    halt()
    if(!ai&&e.target===quoteBox&&draft.project){
      if(!quoteBox.checked&&title.value===draft.title)title.value='我的项目故事'
      else if(quoteBox.checked&&title.value==='我的项目故事')title.value=draft.title
    }
    if(!ai&&(e.target===quoteBox||inputs.includes(e.target)))speech.forEach(field=>field.dataset.manual='')
    const old=pos/edited.duration
    const i=inputs.indexOf(e.target)
    const scene=ai?Math.max(art.indexOf(e.target),speech.indexOf(e.target)):-1
    const focus=i>=0?positions[i]:e.target===title?0:e.target===tags?5:e.target===ending?7:scene
    readFields()
    display(edited.duration*(focus<0?old:(cinemaCuts[focus]+cinemaCuts[focus+1])*.5))
  }
  for(const field of [title,tags,ending,...inputs].filter(Boolean))field.oninput=edit
  for(const field of [...presets,...art,quoteBox,voice])field.onchange=edit
  for(const field of speech)field.oninput=e=>{field.dataset.manual='1';edit(e)}
  el('cinResetVoice').onclick=e=>{
    speech.forEach((field,i)=>{
      if(ai)field.value=draft.aiShots[i].voice
      field.dataset.manual=''
    })
    edit(e)
  }
  seek.oninput=()=>{halt();display(Number(seek.value));say('已定位到 '+clock(pos)+'。')}
  play.onclick=()=>{if(playing){halt();say('预览已暂停。')}else run(false)}
  make.onclick=()=>{if(phase==='edit'){halt();run(true)}}
  stop.onclick=()=>{halt();say('已取消生成。剧本仍在，可继续修改。')}
  store.onclick=()=>{
    if(!asset)return
    const ext=asset.type.includes('mp4')?'mp4':'webm'
    save(asset,'回声录-'+(draft.partial?'对话片段':draft.year||'历年')+'-我的年度电影'+(draft.demo?'-示例':'')+'.'+ext)
  }
  back.onclick=()=>{forgetVideo();mode('edit');readFields();display(0)}
  load.onclick=()=>{halt();say('选择同一份记录保存的 HTML 年报，须含原话。核对成功后将重新选材。');el('cinBook').click()}
  el('cinBook').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    try{
      if(file.size>2*1024*1024)throw Error('请使用 2 MB 内的回声录年报。')
      const html=await file.text()
      if(!visible()||phase!=='edit')return
      const previous=cinemaArchive(html,b)
      cinemaBooks.set(b,previous)
      cinemaEditor(b,{result:previous,archive:true,demo:previous.demo})
    }catch(err){if(visible())say(err.message)}
  }
  const suspend=()=>{
    if(document.hidden&&playing){halt();say('窗口已隐藏，暂停预览或取消生成。请在前台重试。')}
  }
  const close=()=>{
    if(disposed)return
    disposed=true
    halt();forgetVideo();audio=null
    document.removeEventListener('visibilitychange',suspend)
    modal.removeEventListener('close',close)
    window.removeEventListener('pagehide',close)
    if(closeCinema===close)closeCinema=null
  }
  closeCinema=close
  modal.addEventListener('close',close)
  document.addEventListener('visibilitychange',suspend)
  window.addEventListener('pagehide',close)
  readFields()
  display(.055*edited.duration)
  pos=0;seek.value='0';el('cinClock').textContent='0:00 / '+clock(edited.duration)
}

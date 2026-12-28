// Recorded individual keys are embedded by the desktop builder. Share decoded
// PCM, never a live Web Audio node or a user's audio, between movie exports.
let cinemaKeys
async function cinemaPrepareScore(context,style){
  if(style==='mute'||style==='pixel'||typeof cinemaPianoSamples==='undefined')return []
  if(cinemaKeys)return cinemaKeys
  // Keep the synthesized piano available on systems without an MP3 decoder.
  try{
    const keys=[]
    for(const [pitch,encoded] of Object.entries(cinemaPianoSamples)){
      const bytes=Uint8Array.from(atob(encoded),x=>x.charCodeAt(0))
      const pcm=await context.decodeAudioData(bytes.buffer)
      const data=pcm.getChannelData(0)
      let energy=0
      const n=Math.min(data.length,Math.floor(pcm.sampleRate*.50))
      for(let i=0;i<n;i++)energy+=data[i]**2
      keys.push({pitch:Number(pitch),pcm,trim:Math.min(2,.22/Math.sqrt(energy/n))})
    }
    if(keys.length)cinemaKeys=keys
    return keys
  }catch{return []}
}

// Original scores for the offline film editor. The player owns the context.
function cinemaScore(context, destination, style, duration, startAt) {
  const ac = context, pixel = style === 'pixel'
  const tempos={piano:96,pixel:128,youth:106,healing:72,drive:128,growth:94,memory:84}
  if (!Object.hasOwn(tempos,style)) return () => {}
  const sr = ac.sampleRate, start = startAt ?? ac.currentTime
  const beats = style==='memory'?3:4
  const barCount = Math.max(2, 2*Math.round(duration*tempos[style]/(120*beats)))
  const bar = duration / barCount, beat = bar / beats
  let seed = 2037
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const hz = n => 440 * 2 ** ((n - 69) / 12)
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
  function gain(v, target) {
    const g = ac.createGain()
    g.gain.value = v
    if (target) g.connect(target)
    return g
  }
  const master = gain(0, destination)
  const volume = pixel ? .76 : 1.04
  master.gain.setValueAtTime(0, start)
  master.gain.linearRampToValueAtTime(volume, start + .036)
  master.gain.setValueAtTime(volume, start + duration - 1.08)
  master.gain.linearRampToValueAtTime(0, start + duration - .035)
  const mix = gain(1)
  const bus = ac.createDynamicsCompressor()
  bus.threshold.value = -12
  bus.knee.value = 6
  bus.ratio.value = 5
  bus.attack.value = .006
  bus.release.value = .13
  mix.connect(bus).connect(master)
  const room = gain(1, mix)
  const fil = ac.createBiquadFilter()
  fil.type = 'lowpass'
  fil.frequency.value = pixel ? 2900 : 4600
  fil.Q.value = .3
  room.connect(fil)
  // A few discrete reflections plus a rapidly decaying diffuse tail. One
  // convolution per mix. No delay feedback loops survive closing the editor.
  const verb = ac.createConvolver()
  verb.normalize = false
  const tail = ac.createBuffer(2, Math.floor(sr * (pixel ? .8 : 1.55)), sr)
  for (let side=0; side<2; side++) {
    const pcm = tail.getChannelData(side)
    for(let i=Math.round(sr*.019); i<pcm.length; i++) {
      pcm[i] = (2*rand()-1) * .0059 * Math.exp(-6.2*i/pcm.length)
    }
    const taps = pixel ? [beat*.75, beat*1.5] : [.032, .057, .081, .145]
    taps.forEach((at,i) => {
      pcm[Math.floor((at + (side===i%2 ? .013 : 0))*sr)] = (pixel ? .19 : .11) * .68**i
    })
  }
  verb.buffer = tail
  fil.connect(verb).connect(mix)
  const stereo = new Map()
  function lane(pan) {
    if (!pan || !ac.createStereoPanner) return room
    if (!stereo.has(pan)) {
      const node = ac.createStereoPanner()
      node.pan.value = pan
      node.connect(room)
      stereo.set(pan,node)
    }
    return stereo.get(pan)
  }
  const sounds = new Set()
  function run(node, t, length) {
    sounds.add(node)
    node.onended = () => sounds.delete(node)
    node.start(t)
    node.stop(t+length+.008)
  }
  function timbre(partials) {
    return ac.createPeriodicWave(new Float32Array(partials.length+1), Float32Array.from([0,...partials]))
  }
  const wave = {
    felt:timbre([1,.44,.14,.073,.036,.021,.014]),
    hammer:timbre([.2,.55,.86,.33,.28,.17,.13,.08,.05,.038,.026]),
    reed:timbre([1,.46,.25,.148,.1,.064,.045,.023,.012]),
    flute:timbre([1,.16,.045]),
    mallet:timbre([1,.18,.06,.23,.018,.014]),
    lead:timbre([1,.19,.27,-.032,.11,.027,.052,.018,.034,-.01,.024]),
    pulse:timbre([1,.6,.11,-.14,-.1,.022,.052,.043,.01,-.015]),
    bass:timbre([1,.43,.188,.07,.044])
  }
  function note(voice,midi,at,length,amplitude,pan=0,attack=.008,sustain=.5,release=.10,slide=0) {
    if (at >= duration-.055 || !midi) return
    const t = start+at
    const env = gain(0,lane(pan))
    const osc = ac.createOscillator()
    osc.setPeriodicWave(wave[voice])
    const f=hz(midi)
    if (slide) {
      osc.frequency.setValueAtTime(hz(midi+slide),t)
      osc.frequency.exponentialRampToValueAtTime(f,t+.040)
    } else osc.frequency.value=f
    const hold=Math.max(attack+.004,length)
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(amplitude,t+attack)
    env.gain.exponentialRampToValueAtTime(amplitude*sustain,t+hold)
    env.gain.exponentialRampToValueAtTime(.00005,t+hold+release)
    osc.connect(env)
    run(osc,t,hold+release)
  }

  // Short, locally synthesized percussion. Reuse the buffers across hits.
  function drum(seconds,fn) {
    const buffer=ac.createBuffer(1,Math.floor(sr*seconds),sr), pcm=buffer.getChannelData(0)
    for (let i=0; i<pcm.length; i++) pcm[i]=fn(i/sr)*Math.min(1,i/(.002*sr),(pcm.length-1-i)/(.013*sr))
    return buffer
  }
  const kick = drum(.39,t=>Math.sin(2*Math.PI*(54*t+1.85*(1-Math.exp(-66*t))))*Math.exp(-12*t))
  let prev=0
  const hat = drum(.14,t=>{
    const n=rand()-.5
    const v=n-prev
    prev=n
    return v*Math.exp(-48*t)
  })
  let n1=0,n2=0
  const tap = drum(.24,t=>{
    n1 += .52*(rand()-.5-n1)
    n2 += .21*(n1-n2)
    return (n1-n2)*2*Math.exp(-22*t)+.4*Math.sin(2*Math.PI*(192*t+.64*(1-Math.exp(-54*t))))*Math.exp(-42*t)
  })
  function hit(buffer,at,amp,rate=1,target=mix){
    const node=ac.createBufferSource()
    node.buffer=buffer
    node.playbackRate.value=rate
    node.connect(gain(amp,target))
    run(node,start+at,buffer.duration/rate)
  }
  function piano(midi,t,d,v,pan) {
    if(cinemaKeys){
      const {pitch,pcm,trim}=cinemaKeys.reduce((a,b)=>Math.abs(midi-b.pitch)<Math.abs(midi-a.pitch)?b:a)
      const node=ac.createBufferSource(),env=gain(0,lane(pan))
      node.buffer=pcm
      node.playbackRate.value=2**((midi-pitch)/12)
      const at=start+t,peak=v*trim
      const end=at+Math.min(pcm.duration/node.playbackRate.value-.003,d+.58)
      env.gain.setValueAtTime(0,at)
      env.gain.linearRampToValueAtTime(peak,at+.003)
      env.gain.setValueAtTime(peak,Math.min(at+d,end-.22))
      env.gain.exponentialRampToValueAtTime(.0001,end)
      node.connect(env)
      run(node,at,end-at)
      return
    }
    // Felt hammer, resonant body and the soft beating of a second string.
    const span = d * (midi >= 67 ? .77 : 1)
    note('felt',midi,t,span,v,pan,.005,.093,.68)
    note('hammer',midi+.059,t,.194,v*.39,pan,.002,.055,.18)
    if (midi>=60)note('mallet',midi+12.13,t+.001,.14,v*.165,pan,.003,.066,.16)
    if (midi>=60)note('flute',midi-.035,t+.006,d*.79,v*.34,-pan,.016,.14,.65)
  }
  function strings(tones,t,d,v) {
    tones.forEach((m,i)=>{
      const pos=i%2 ? .61 : -.61
      note('reed',m-.055,t,d,v,pos,d*.42,.83,.69)
      note('flute',m+.044,t+.027,d,v*.7,-pos,d*.46,.89,.74)
    })
  }

  // D major. Each phrase occupies one bar, positions are measured in eighths.
  const warmChords={
    D:[38,45,54,57,64], C:[37,45,52,57,61], B:[35,42,54,57,62],
    G:[31,43,50,59,62], E:[40,47,55,59,62], A:[33,45,52,57,61],
    F:[30,42,50,57,62], S:[33,45,52,59,62]
  }
  const warmPhrases=[
    ['D',0,66,2,69,4,76,7,74],['C',0,73,3,69,5,64],
    ['B',0,62,2,66,3,69,5,73,7,71],['G',0,69,4,67,6,66],
    ['E',0,64,2,67,4,71,6,74],['F',0,73,2,74,4,69,7,66],
    ['G',0,67,4,71,6,69],['A',0,64,3,66,5,69,7,73],
    ['B',0,74,2,78,4,81,6,78],['F',0,76,4,74,6,69],
    ['G',0,71,2,74,4,79,7,78],['D',0,76,3,74,5,69],
    ['E',0,67,2,71,5,74,7,76],['B',0,78,4,73,6,71],
    ['G',0,69,3,71,5,74],['S',0,76,4,73,7,69],
    ['G',0,67,2,71,4,74,6,78],['D',0,76,2,74,4,69,7,66],
    ['E',0,64,2,67,4,71,6,74],['A',0,73,3,69,5,76,7,73],
    ['G',0,71,3,74,4,78,6,76],['F',0,74,2,69,4,66],
    ['A',0,64,2,69,4,73,6,76],['D',0,74]
  ]
  const warmOrder=barCount===12?[0,1,2,3,4,7,8,9,10,11,22,23]:
    barCount===18?[0,1,2,3,4,7,8,9,10,11,12,13,14,15,20,21,22,23]:barCount===36?[0,1,2,3,4,5,6,7,16,17,18,19,8,9,10,11,12,13,14,15,0,1,2,3,8,9,10,11,16,17,18,19,20,21,22,23]:warmPhrases.map((p,i)=>i)
  function playPiano(i,t,last){
    const [key,...melody]=warmPhrases[warmOrder[i%warmOrder.length]]
    const c=warmChords[key]
    const center=i>=barCount*.32 && i<barCount*.81
    const relief=i===Math.floor(.65*barCount)
    const accent=center?1.06:.95
    const stretch=(q)=>t+q*beat/2+(q%2 ? .017 : 0)+.002+rand()*.009
    piano(c[0],t,bar*.88,.205,-.13)
    if (last) {
      ;[45,54,57,64,69].forEach((n,j)=>piano(n,t+.044*j,1.40,.098,-.35+.17*j))
      strings([50,57,66],t,1.48,.052)
      note('mallet',86,t+.18,.79,.068,.33,.01,.10,.72)
    }else if(!relief){
      const shape=i%2===0?[1,2,3,4,3,2,3]:[1,3,2,4,3,1,2]
      shape.forEach((k,j)=>{
        if((!center && (j===6||j===2))|| (i<2&&j%2))return
        piano(c[k],stretch(j+1),.73,.102*accent*(.81+rand()*.32),j%2 ? .37 : -.34)
      })
      if (i>=2)strings([c[2]-12,c[3],c[4]],t,bar*.96,center ? .050 : .037)
      if(center && i!==barCount-2){
        hit(kick,t,.14,1.23)
        hit(tap,t+beat*2,.112,.88,room)
        hit(hat,t+beat*3.5,.045,.64)
        if (i%2)hit(kick,t+beat*2.78,.086,1.16)
      }
    }
    for(let j=0;j<melody.length;j+=2) {
      const q=melody[j],m=melody[j+1], next=melody[j+2]??8
      const d=Math.min(1.65,(next-q)*beat/2+.41)
      const at=stretch(q)
      piano(m,at,d,(q===0 ? .245 : .205)*(.92+rand()*.14),.09)
      if(center&&q%4===0) note('mallet',m+12,at+.019,.34,.040,-.36,.008,.11,.32)
      if(i===0||relief)note('mallet',m,at+.014,.46,.070,.33,.012,.12,.57)
    }
  }

  // C-major platformer. The middle eight are quieter before the final climb.
  const bitChords={
    C:[36,48,55,64,67], F:[29,48,57,60,65], G:[31,50,55,59,67],
    A:[33,48,52,57,64], D:[38,50,53,57,65], E:[40,47,55,60,64]
  }
  const bitPhrases=[
    ['C',0,72,1.5,76,3,79,5,76,6,74],['G',0,71,2,74,3,79,6,74],
    ['A',0,72,1.5,76,3,81,5,79,6,76],['F',0,77,3,76,5,72],
    ['C',0,67,1,72,2,76,3,79,5,84,7,83],['E',0,79,2,76,5,74,6,72],
    ['F',0,69,1,72,2,77,3.5,79,5,81,7,77],['G',0,74,3,71,5,74,6,79],
    ['A',0,81,3,79,5,76,6,72],['E',0,71,2,72,4,76,7,79],
    ['F',0,77,2,76,3,72,5,69,7,72],['C',0,76,2,79,5,76,6,74],
    ['D',0,69,2,74,3,77,6,81],['A',0,79,3,76,5,72],
    ['F',0,72,2,77,4,81,6,84],['G',0,83,2,79,5,74,6,71],
    ['F',0,69,3,72,6,77],['E',0,76,3,72,6,67],
    ['D',0,65,2,69,3,72,6,74],['G',0,71,3,74,5,79],
    ['A',0,81,2,76,4,72,6,76],['C',0,79,1.5,76,3,72,6,67],
    ['D',0,69,2,72,4,77,6,81],['G',0,79,2,74,4,71,6,67],
    ['C',0,72,1.5,76,3,79,5,84,6,83],['G',0,79,3,74,5,71,6,74],
    ['A',0,76,1,79,2,81,4,84,6,81],['E',0,79,3,76,5,74,6,72],
    ['F',0,69,1,72,2,77,4,81,6,79],['D',0,77,2,74,4,69,6,65],
    ['G',0,67,1,71,2,74,3,79,5,83,6,86],['C',0,84]
  ]
  const bitOrder=barCount===16?[0,1,2,3,4,5,6,7,16,17,18,19,24,25,30,31]:
    barCount===24?[0,1,2,3,4,5,6,7,8,9,14,15,16,17,18,19,24,25,26,27,28,29,30,31]:barCount===48?[0,1,2,3,4,5,6,7,16,17,18,19,8,9,10,11,12,13,14,15,20,21,22,23,4,5,6,7,8,9,10,11,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31]:bitPhrases.map((p,i)=>i)
  function playPixel(i,t,last){
    const ix=bitOrder[i%bitOrder.length], [key,...melody]=bitPhrases[ix], c=bitChords[key]
    const rest=ix>=16&&ix<20
    const hop=beat*.5, on=q=>t+q*hop
    if(last){
      hit(kick,t,.47)
      note('bass',36,t,.89,.28,0,.009,.60,.44)
      ;[48,55,64,67,72,76,79].forEach((n,j)=>note('pulse',n,t+.051*j,.65,.10,(j%3-1)*.4,.005,.39,.35))
    }else{
      for (const q of (rest?[0,4]:[0,1.5,3,4,5.5,7])){
        const n=c[0]+(q===3?12:q===7?7:0)
        note('bass',n,on(q),hop*(rest?2:.84),q%4 ? .184 : .25,0,.01,.75,.12)
      }
      const arpeggio=i%2?[1,3,2,4,3,2,3,4]:[1,2,3,4,2,3,4,3]
      arpeggio.forEach((idx,j)=>{
        note('pulse',c[idx]+(rest?12:0),on(j),hop*.61,rest ? .059 : .071,j%2 ? .49 : -.49,.006,.54,.10)
      })
      if(!rest&&i>=2){
        for(const q of [0,3.5,4,6.5])hit(kick,on(q),q%4 ? .21 : .42)
        for(const q of [2,6])hit(tap,on(q),.325,.94,room)
        if(i%4===3 && ix!==15)for(const q of [7,7.5])hit(tap,on(q),.225,1.09)
        for(let j=0;j<8;j++)hit(hat,on(j),j%2 ? .106 : .071,j%2 ? .90 : 1.33,lane(j%2 ? .28 : -.30))
        for(const q of [1,5]){
          for(let j=2;j<=4;j++)note('reed',c[j],on(q),.118,.062,-.21,.004,.53,.15)
        }
      }else if(rest)hit(hat,on(4),.088,.66)
    }
    for(let j=0;j<melody.length;j+=2){
      const q=melody[j],m=melody[j+1],next=melody[j+2]??8
      const d=last ? .78 : Math.min(rest ? .63 : .44,(next-q)*hop*.78)
      note(rest?'mallet':'lead',m,on(q),d,rest ? .172 : .148,.04,.006,.66,.132,q===0?-1.5:0)
      if(!rest)note('flute',m-12+.038,on(q)+.006,d,.073,-.23,.008,.84,.16)
      if(ix>=24 && q===0)note('pulse',m-12,on(q),d,.052,.36,.01,.5,.13)
    }
  }
  // In each chart the first four measures ask a question and the next four
  // answer it. The remaining measures develop the theme before the cadence.
  // Each row is [chord, eighth-note offset, MIDI note, ...].
  const chords={
    C:[36,48,55,64,67], E:[40,48,55,60,64], A:[33,45,52,60,64],
    F:[29,48,53,57,64], G:[31,43,50,59,62], D:[38,45,53,60,65],
    H:[40,47,55,59,62], S:[31,43,50,60,62], B:[35,47,55,59,62]
  }
  const charts={
    youth:[
      ['C',0,76,1.5,74,3,67,5,72,7,74],['B',0,71,3,67,4,69,6,71],
      ['A',0,72,1.5,76,3,79,5,76,6,72],['F',0,69,4,67,7,64],
      ['D',0,65,2,69,3,72,6,74],['E',0,76,2,72,3,67,6,64],
      ['F',0,65,3,69,4,72,6,76],['G',0,74,5,71,6,72,7,74],
      ['A',0,76,1.5,79,3,81,6,79],['H',0,76,3,74,5,71],
      ['F',0,72,3,76,4,79,6,76],['G',0,74,2,71,4,67]
    ],
    healing:[
      ['F',1,69,3,72,4,76],['E',0,74,2,72,5,67],
      ['D',0,65,4,69,6,72],['C',0,67],
      ['A',0,64,1,67,3,69,6,72],['H',0,71,4,67],
      ['F',0,69,2,72,5,76,7,77],['S',0,74,5,67],
      ['D',0,69,4,74,5,76,6,77],['E',0,76,3,72],
      ['F',0,69,1,72,4,67],['G',0,62,3,67,6,71]
    ],
    drive:[
      ['A',0,69,1,72,2,76,3.5,76,6,72],['F',0,69,3,72,4,77,7,76],
      ['C',0,72,1,67,3,72,4,76,6,79],['G',0,74,4,71,6,67],
      ['A',0,69,1,72,2,76,3.5,81,6,79],['F',0,77,3,72,5,69],
      ['D',0,74,2,72,3.5,69,5,65,7,67],['G',0,71,3,74,5,76,7,79],
      ['F',0,77,3,76,4,72,6,69],['G',0,74,3,72,4,71],
      ['A',0,69,2,64,4,69,5,72,7,76],['H',0,71,3,67,4,64,6,67]
    ],
    growth:[
      ['A',0,64,3,67,4,72,7,71],['E',0,67,5,64],
      ['F',0,65,2,69,5,72,6,76],['G',0,74,4,71,6,67],
      ['C',0,76,3,74,4,72,7,67],['E',0,64,3,67,5,72],
      ['D',0,74,2,72,4,69,7,65],['S',0,67,4,74],
      ['F',0,69,3,72,4,76,6,79],['G',0,74,3,79,5,83],
      ['A',0,81,4,76,6,72],['E',0,67,2,72,6,76]
    ],
    memory:[
      ['C',0,72,3,67,4,64],['A',0,69,2,67,5,64],
      ['F',0,65,2,69,3,72,4,76],['S',0,74],
      ['H',0,71,3,67,4,64],['A',0,72,2,71,4,69],
      ['D',0,65,1,67,3,69,4,74],['G',0,71,4,67],
      ['A',0,76,2,72,5,71],['E',0,67,3,64],
      ['F',0,65,2,69,4,72],['G',0,74,2,67,4,71]
    ]
  }
  function playTheme(i,t,last){
    const fast=style==='drive', still=style==='healing', waltz=style==='memory'
    const rising=style==='growth', shift={youth:2,healing:0,drive:-2,growth:1,memory:-3}[style]
    const phase=i/barCount
    const opening=phase<.18, lift=phase>=.53&&phase<.83, quiet=i>=barCount-2
    const leave=i===Math.floor(barCount*.53)-1
    // Whole musical phrases even in the shortest film. Move the reprise
    // to beat one and always reserve two final measures for the resolution.
    const plan=barCount<=12?[0,1,2,3,8,9,0,1,2,3]:
      [0,1,2,3,4,5,6,7,8,9,10,11,4,5,6,7,0,1,2,3]
    const row=last?['C',0,72]:quiet?['G',0,74,2,71,4,67]:
      charts[style][lift?(i-Math.ceil(barCount*.53))%8:plan[i%plan.length]]
    const [key,...line]=row, c=chords[key].map(m=>m+shift)
    const on=q=>t+q*beat/2+(q%2?.011:0)+rand()*.008
    const power=lift?1.09:opening?.9:1
    const root=c[0]
    piano(root,t,bar*.84,.235*power,-.14)
    if(last){
      ;[48,55,64,67,72].forEach((m,j)=>piano(m+shift,t+j*.05,bar*.77,.19-.012*j,-.28+.13*j))
      strings([48+shift,55+shift,64+shift],t,bar*.75,.042)
      return
    }
    if(waltz){
      for(const offset of [2,4]){
        if(leave||quiet&&offset===4)continue
        piano(c[2],on(offset),.58,.13,-.23)
        piano(c[3],on(offset)+.021,.63,.122,.32)
      }
    }else if(still||leave||quiet){
      piano(c[2],on(1),1.25,.17,-.32)
      piano(c[3],on(2),1.25,.15,.24)
      if(still&&!quiet&&!leave)piano(c[4],on(5),.77,.112,.39)
    }else{
      const arp=fast?[1,2,3,2,1,2,4,3]:rising?[1,2,3,4,2,3,4,3]:[1,3,2,4,3,2,4,3]
      arp.forEach((k,q)=>{
        if(opening&&q%2===0||(!lift&&!fast&&q===7))return
        piano(c[k],on(q),beat*(fast?.85:1.35),(.111+rand()*.026)*power,q%2?-.35:.28)
      })
    }
    if(!opening&&!leave&&!quiet){
      strings([c[2],c[3],c[4]+(lift?12:0)],t,bar*.98,lift?.045:still?.022:.029)
      if(!waltz&&!still){
        const rhythm=fast?[0,2,4,6]:(rising&&!lift?[0]:[0,3,5])
        for(const q of rhythm){
          hit(kick,on(q),fast?.29:.205)
          note('bass',root,on(q),beat*(fast?.81:1.32),fast?.139:.108,0,.019,.46,.21)
        }
        for(const q of (rising&&!lift?[4]:[2,6]))hit(tap,on(q),fast?.20:.145,.9,room)
        for(const q of (lift||fast?[0,1,2,3,4,5,6,7]:[1,3,5,7])){
          hit(hat,on(q),q%2?.068:.043,.77+rand()*.23,lane(-.38))
        }
      }
    }
    for(let j=0;j<line.length;j+=2){
      const q=line[j],m=line[j+1]+shift,next=line[j+2]??beats*2
      if(leave&&q>=4)continue
      const at=on(q),d=Math.min(1.97,(next-q)*beat/2+.20)
      piano(m,at,d,(j===0?.314:.284)*power*(.92+rand()*.10),.08)
      if(lift&&q%2===0)note('flute',m-.04,at+.023,d*.87,.035,-.34,.13,.64,.36)
      if(q===0&&lift&&(rising||fast))piano(m-12,at+.01,.75,.11,.32)
      if(waltz&&j===0&&i%2===0)note('mallet',m+12,at+.022,.56,.038,.23,.01,.11,.42)
    }
  }
  for(let i=0;i<barCount;i++) {
    const play=pixel?playPixel:style==='piano'?playPiano:playTheme
    play(i,i*bar,i===barCount-1)
  }
  return function cleanup(){
    master.disconnect()
    for(const node of sounds)node.stop()
    sounds.clear()
  }
}

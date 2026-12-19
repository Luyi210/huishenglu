// Two original arrangements for the offline film editor. The score never owns
// the context: the player and the exporter choose distinct output devices.
function cinemaScore(context, destination, style, duration, startAt) {
  const ac = context, pixel = style === 'pixel'
  if (!pixel && style !== 'piano') return () => {}
  const sr = ac.sampleRate, start = startAt ?? ac.currentTime
  const barCount = Math.max(1, Math.round(duration * (pixel ? 32 : 24) / 60))
  const bar = duration / barCount, beat = bar / 4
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
  const volume = pixel ? .84 : 1.08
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
    barCount===18?[0,1,2,3,4,7,8,9,10,11,12,13,14,15,20,21,22,23]:warmPhrases.map((p,i)=>i)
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
    barCount===24?[0,1,2,3,4,5,6,7,8,9,14,15,16,17,18,19,24,25,26,27,28,29,30,31]:bitPhrases.map((p,i)=>i)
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
  for(let i=0;i<barCount;i++) {
    if(pixel)playPixel(i,i*bar,i===barCount-1)
    else playPiano(i,i*bar,i===barCount-1)
  }
  // Cue the page changes with a soft, in-key double chime.
  ;[.105,.23,.365,.50,.65,.8,.92].forEach((point,i)=>{
    const t=duration*point
    const idx=Math.min(barCount-1,Math.floor(t/bar))
    const chord=pixel?bitChords[bitPhrases[bitOrder[idx]][0]]:warmChords[warmPhrases[warmOrder[idx]][0]]
    const top=chord[4]+12
    note('mallet',chord[3]+12,t-.04,.13,.065,-.32,.006,.22,.23)
    note('mallet',top,t+.043,.31,.072,.32,.006,.14,.5,pixel?-2:0)
    if(pixel&&i===5)note('mallet',top+12,t+.15,.3,.055,.25,.006,.11,.45)
  })
  return function cleanup(){
    master.disconnect()
    for(const node of sounds)node.stop()
    sounds.clear()
  }
}

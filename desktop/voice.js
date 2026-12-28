// Static previews must not look for a running desktop service.
function echoCanNarrate(){
  return typeof engine!=='undefined'&&!!(engine?.native&&engine.voice&&engine.token)&&
    location.protocol==='http:'&&location.hostname==='127.0.0.1'
}
async function echoNarrate(text,signal,speaker){
  if(!echoCanNarrate())throw Error('需要桌面版和本机离线中文语音。')
  if(typeof text!=='string'||!text.trim()||[...text].length>90)throw Error('请提供 1 至 90 字的旁白。')
  const response=await fetch('/plan/voice',{method:'POST',redirect:'error',cache:'no-store',signal,
    headers:{'Content-Type':'application/json','X-Echo-Token':engine.token},body:JSON.stringify({text,speaker})})
  if(!response.ok||response.headers.get('Content-Type')!=='audio/wav'){
    const detail=await response.json().catch(()=>({}))
    throw Error(detail?.error||'本机旁白生成失败，请重新打开桌面版。')
  }
  return response.arrayBuffer()
}

// Keep the native voice intact when it fits. Trim padding first, then use
// waveform-similarity overlap-add for small overruns without raising pitch.
// Reject larger edits so the author can shorten the sentence or extend the cut.
function cinemaFitVoice(ac,raw,seconds){
  if(raw.duration<=seconds)return raw
  const sr=raw.sampleRate,data=raw.getChannelData(0),limit=Math.floor(sr*seconds)
  let a=0,b=data.length
  while(a<b&&Math.abs(data[a])<.002)a++
  while(b>a&&Math.abs(data[b-1])<.002)b--
  if(a===b)return null
  const pad=Math.round(.04*sr)
  const input=data.subarray(Math.max(0,a-pad),Math.min(data.length,b+pad))
  const speed=input.length/limit
  if(speed>1.3)return null
  const out=ac.createBuffer(1,Math.min(limit,input.length),sr)
  const y=out.getChannelData(0)
  if(speed<=1){y.set(input);return out}
  const hop=Math.round(sr*.016),search=Math.round(sr*.008)
  y.set(input.subarray(0,2*hop))
  for(let pos=hop;pos<limit-hop;pos+=hop){
    const size=Math.min(2*hop,limit-pos)
    const last=input.length-size
    const target=Math.min(last,Math.round(pos*speed))
    let best=target,quality=-Infinity
    for(let k=Math.max(0,target-search);k<=Math.min(target+search,last);k+=3){
      let match=0,power=1e-8
      for(let j=0;j<hop;j+=5){
        const sample=input[k+j]
        match+=sample*y[pos+j]
        power+=sample*sample
      }
      const value=match/Math.sqrt(power)
      if(value>quality){best=k;quality=value}
    }
    for(let j=0;j<hop;j++)y[pos+j]+=(input[best+j]-y[pos+j])*(j/hop)
    y.set(input.subarray(best+hop,best+size),pos+hop)
  }
  return out
}

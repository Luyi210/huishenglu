// Static previews must not look for a running desktop service.
function echoCanNarrate(){
  return typeof engine!=='undefined'&&!!(engine?.native&&engine.voice&&engine.token)&&
    location.protocol==='http:'&&location.hostname==='127.0.0.1'
}
async function echoNarrate(text,signal){
  if(!echoCanNarrate())throw Error('需要桌面版和本机离线中文语音。')
  if(typeof text!=='string'||!text.trim()||[...text].length>90)throw Error('请提供 1 至 90 字的旁白。')
  const response=await fetch('/plan/voice',{method:'POST',redirect:'error',cache:'no-store',signal,
    headers:{'Content-Type':'application/json','X-Echo-Token':engine.token},body:JSON.stringify({text})})
  if(!response.ok||response.headers.get('Content-Type')!=='audio/wav'){
    const detail=await response.json().catch(()=>({}))
    throw Error(detail?.error||'本机旁白生成失败，请重新打开桌面版。')
  }
  return response.arrayBuffer()
}

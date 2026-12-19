// Run inside the statistics worker only in the desktop build. Sample short,
// visible user turns in the existing pass; never store a second full transcript.
function makeCinemaSamples(){
  const buckets=new WeakMap()
  return {
    record(scope,day,ts,str,title){
      if(!str||str.length<3||str.length>1200)return
      const text=str.trim().slice(0,180)
      const blocked=s=>/[@＠<>]|https?:|www\.|(?:[0-9][ \d().+-]*){7}|[\da-z_-]{24}|(?:sk|ghp|ghs|gho|xoxb)[_-][a-z0-9_-]+|password|secret|bearer|api[ _-]?key|token|pwd|密码|口令|密钥|私钥|验证码|身份证|银行卡|家庭住址|地址[：:]|电话[：:]|手机号|联系方式|微信号|学号|病历|诊断书|住在|我叫|姓名[：:]|[路街巷]\d+号|\/(?:Users|home)\/|[a-z]:\\/i.test(s.normalize('NFKC'))
      if(blocked(str))return
      const topic=title&&!blocked(title)?title.trim().slice(0,44):''
      if(!text||/@|https?:|\d[\d -]{8}\d|口令|密钥|密码|验证码|\b(?:bearer|password|token=|sk-)/i.test(text))return
      let state=buckets.get(scope)
      if(!state){state={count:0,seed:73,entries:[]};buckets.set(scope,state)}
      // Deterministic reservoir with bounded memory, even for very active years.
      state.seed=(Math.imul(1664525,state.seed)+1013904223)>>>0
      const n=++state.count,slot=n<=600?n-1:Math.floor(state.seed/4294967296*n)
      if(slot<600)state.entries[slot]={ts,date:new Date(day*86400000).toISOString().slice(0,10),text,topic}
    },
    finish(scope){
      const entries=buckets.get(scope)?.entries||[]
      scope.cinemaRows=entries.sort((a,b)=>a.ts-b.ts).map(({date,text,topic})=>({date,text,topic}))
      buckets.delete(scope)
    }
  }
}

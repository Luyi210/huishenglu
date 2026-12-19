// Extra observations use the same filtered message stream as the main report.
// Retain short excerpts and aggregates only. All maps are discarded at finish.
function makeKeepsakes(clean) {
  const cinema=typeof makeCinemaSamples==='function'?makeCinemaSamples():null
  const phrases = new WeakMap()
  const signals=typeof makeSkillSignals==='function'?makeSkillSignals():null
  const fmt = n=>n.toLocaleString('en-US')
  function message(b,c,p,day,ts,str,len,styles,hits) {
    signals?.message(b,c,day,ts,str)
    cinema?.record(b,day,ts,str,c.title)
    if(str&&str.length<=200){
      const words=str.replace(/“[^”]*”|「[^」]*」|"[^"]*"/g,' ').trim()
      const matches=[/(?:谢谢|多谢|感谢|辛苦了|\bthanks?\b|thank you)/i,/(?:修改|调整|再具体|再改|重写|换一个|\brevise\b|more detail)/i,/(?:核实|核对|依据|出处|证据|为什么|原理|\b(?:why|verify|source)\b)/i]
      const candidates=b.echoes||=matches.map(()=>({count:0}))
      matches.forEach((pattern,i)=>{
        if(!pattern.test(words))return
        const v=candidates[i]
        v.count++
        if(!v.ts||ts<v.ts){v.ts=ts;v.text=str}
      })
    }
    const stamp=new Date(day*86400000)
    const label=b.year?stamp.getUTCMonth()+1:stamp.getUTCFullYear()
    const frames=b.frames||={}
    const frame=frames[label]||={label,total:0,days:0,tags:b.topics.map(()=>0)}
    frame.total++
    if(b.calendar[day]===1)frame.days++
    for(const i of hits)frame.tags[i]++
    if(str && (!frame.first || ts<frame.first.ts))frame.first={ts,text:clean(str,120)}
    if(str && (!frame.last || ts>=frame.last.ts))frame.last={ts,text:clean(str,120)}
    if(str && (!c.memory || ts<c.memory.ts))c.memory={ts,text:clean(str,160),title:c.title}
    if (!b.longText || b.longText.len<len) b.longText={len,ts,text:clean(str,168)}
    if (!c.dates) c.dates=new Map()
    const record=c.dates.get(day)
    if(!record) {
      const part={ts,text:clean(str,100)}
      c.dates.set(day,{first:part,last:part})
    } else {
      if(ts<record.first.ts)record.first={ts,text:clean(str,100)}
      if(ts>=record.last.ts)record.last={ts,text:clean(str,100)}
    }
    if(!p.habits) p.habits=b.styles.map(()=>({n:0}))
    for(const i of styles){
      const h=p.habits[i]
      h.n++
      if(!h.text||ts<h.ts){h.ts=ts;h.text=clean(str,110)}
    }
    if(len<2||len>28||str.length>120||/[\n\r]|https?:|@/i.test(str))return
    const key=clean(str,120).normalize('NFKC').toLowerCase().replace(/\s+/g,' ').replace(/[.。,，!！?？…~～]+$/u,'').trim()
    if(!/\p{L}/u.test(key)||[...key].length<2)return
    if(!phrases.has(b))phrases.set(b,new Map())
    const store=phrases.get(b)
    const x=store.get(key)||{count:0,chats:0,phrase:clean(str,80),from:ts,to:ts}
    x.count++
    if(x.lastChat!==b.chats) {x.chats++;x.lastChat=b.chats}
    x.from=Math.min(x.from,ts)
    x.to=Math.max(x.to,ts)
    store.set(key,x)
  }
  function thread(b,c){
    const groups=b.depths||=Array.from({length:4},()=>({chats:0,messages:0}))
    const group=groups[c.count===1?0:c.count<6?1:c.count<20?2:3]
    group.chats++
    group.messages+=c.count
    // Keep one opening per sampled conversation, with equal inclusion probability.
    if(c.memory){
      const cards=b.cards||=[]
      b.eligible=(b.eligible||0)+1
      const slot=cards.length<36?cards.length:Math.floor(Math.random()*b.eligible)
      if(slot<36)cards[slot]=c.memory
    }
    if(c.dates.size<2)return
    const ordered=[...c.dates.keys()].sort((a,b)=>a-b)
    for(let i=1;i<ordered.length;i++){
      const gap=ordered[i]-ordered[i-1]
      if(gap>=7&&(!b.returned||gap>b.returned.gap)){
        b.returned={gap,title:c.title,before:c.dates.get(ordered[i-1]).last,after:c.dates.get(ordered[i]).first}
      }
    }
  }
  function term(entry,c){
    const d=new Date(c.from), month=d.getFullYear()*12+d.getMonth()
    if(!entry.months) entry.months=new Set()
    entry.months.add(month)
    const ref={ts:c.from,title:c.title,text:c.opening}
    if(!entry.first||c.from<entry.first.ts)entry.first=ref
    if(!entry.last||c.from>entry.last.ts)entry.last=ref
  }
  function finish(b){
    signals?.finish(b)
    cinema?.finish(b)
    b.practice||=[]
    b.echoes||=[]
    b.cards||=[]
    b.cards=Array.from(new Map(b.cards.map(card=>[card.text,card])).values())
    b.weekly=Array(7).fill(0)
    let run=0,runTotal=0
    for(const [day,count] of Object.entries(b.calendar)){
      const n=Number(day)
      b.weekly[(n+3)%7]+=count
      if(!b.calendar[n-1]){run=0;runTotal=0}
      run++
      runTotal+=count
      if(run===b.streak&&run>1){
        const interval=b.longRun||={from:n-run+1,to:n,count:runTotal,ties:0}
        interval.ties++
      }
    }
    b.frames=Object.values(b.frames).map(({tags,...frame})=>{
      const hits=Math.max(...tags)
      return {...frame,topic:hits?b.topics[tags.indexOf(hits)].name:'',hits}
    })
    b.phrases=[...(phrases.get(b)?.values()||[])].filter(x=>x.count>=3&&x.chats>=2)
      .sort((a,b)=>b.count-a.count||b.chats-a.chats||a.from-b.from).slice(0,3)
    for(const [word,e] of b.terms){
      const k=e.months.size, best=b.recurring
      if(k<2||e.n<3)continue
      if(!best || k>best.months || (k===best.months && e.n>best.count))
        b.recurring={word,months:k,count:e.n,first:e.first,last:e.last}
    }
    const periods=Object.values(b.periods), a=periods[0], z=periods.at(-1)
    if(a!==z && a.count>=5 && z.count>=5){
      const describe=(p,i)=>({
        label:b.year?'第'+p.label+'季度':p.label+' 年',
        total:p.count, ...p.habits[i], rate:Math.round(1000*p.habits[i].n/p.count)/10
      })
      const diffs=b.styles.map(({name},i)=>{
        const from=describe(a,i),to=describe(z,i)
        const delta=Math.round((to.rate-from.rate)*10)/10
        return {name,from,to,delta}
      }).filter(d=>d.from.n+d.to.n>=3 && Math.abs(d.delta)>=1)
      b.shift=diffs.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))[0]
    }
    const lines=[],privateLines=[]
    const high=b.frames.reduce((a,x)=>x.total>a.total?x:a)
    if(b.frames.length>1)lines.push(high.label+(b.year?' 月':' 年')+'发言最多'+(b.frames.filter(f=>f.total===high.total).length>1?'（并列）':'')+'，共 '+fmt(high.total)+' 条，活跃 '+fmt(high.days)+' 天。')
    if(b.depths[0].chats<b.chats)lines.push('在 '+fmt(b.chats-b.depths[0].chats)+' 段对话里，你说了不止一句。')
    if(b.chars)lines.push('共输入 '+fmt(b.chars)+' 个非空白字符，最长一条有 '+fmt(b.longText.len)+' 个字符。')
    const f=b.phrases[0],r=b.recurring,s=b.shift
    if(f){
      lines.push('最常重复的短句出现在 '+fmt(f.chats)+' 段对话中，共发送 '+fmt(f.count)+' 次。')
      privateLines.push('我的常用短句　'+b.phrases.map(x=>'「'+x.phrase+'」'+fmt(x.count)+' 次').join('、'))
    }
    if(r){
      lines.push('有一个词在 '+r.months+' 个月的对话标题或开场中出现，共涉及 '+fmt(r.count)+' 段对话。')
      privateLines.push('反复出现的词　「'+r.word+'」　从「'+r.first.title+'」到「'+r.last.title+'」')
    }
    if(s)lines.push('含「'+s.name+'」相关表达的消息占比从'+s.from.label+'的 '+s.from.rate+'% 变为'+s.to.label+'的 '+s.to.rate+'%。按关键词匹配，仅反映用词变化。')
    if(b.returned) {
      lines.push('在同一段对话中，两次相邻发言日期相隔最久达 '+fmt(b.returned.gap)+' 天。')
      privateLines.push('再次打开的对话　'+b.returned.title+'\n'+b.returned.before.text+'\n'+b.returned.after.text)
    }
    b.notes={lines,privateLines}
  }
  return {message,thread,term,finish}
}

// Synthetic follow-ups gradually change from asking how things work to revising drafts.
function sampleFollowup(day,i,n){
  const starters=['为什么会这样？','能解释一下原理吗？','讲解一下这个例子。','从哪一步开始？']
  const later=['帮我调整一下顺序。','再具体一点。','把这个版本精简一下。','再具体一点。']
  const mixed=['再具体一点。','可以换一个例子吗？','我想再试一遍。','有什么其他选择？','列出下一步的计划。']
  const pool=(day+i+n)%5<2?mixed:day<=90?starters:day>273?later:mixed
  return pool[(day+3*i+n)%pool.length]
}
function addExtraExamples(report,message){
  const input=(month,day,text)=>message(new Date(2026,month-1,day,18,42),text)
  report.add({title:'巷口的老照相馆',messages:[
    input(2,9,'老照相馆快关门了。我拍下了蓝色的招牌，能帮我想个照片标题吗？'),
    input(10,18,'我又走到那条巷子，照相馆变成了花店。我想把这两张照片并排放在书里。你说，同一扇窗的两张照片，中间要不要加一页空白？'),
    input(10,18,'再具体一点。')
  ]})
  report.add({title:'十二月的照片展',messages:[
    input(12,17,'今年我拍了许多照片，最喜欢的却是那些没有人的画面。雨天没收的白衬衫，校门口并排放着的两把伞，放学之后空荡荡的篮球场，还有奶奶每天坐的那张椅子。我想给这次展览写一段开场白，让来看照片的人也能想起自己生活里的某个角落。你能帮我找一个合适的开头吗？')
  ]})
}

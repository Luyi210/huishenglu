// Resume on this page only. All state is scoped to this selection of files and dates.
function makeReader(corpus,growth=false,onRead=null) {
  const {files,counts}=corpus
  const total=files.length
  const combined=growth==='combined'
  const angles=combined?['story','project','choices','next']:[]
  const reports={}
  if(combined&&counts.assistant)throw Error('整套深读只接收本人发言，请重新整理材料。')
  let next=0,groups=[],merged=0,answer=null,notes=null,skills=null
  let selection=null
  function estimated(){
    let size=total, rounds=0
    while(size>3){rounds+=Math.floor(size/3)+(size%3===2?1:0);size=Math.ceil(size/3)}
    return total+rounds+(growth?2:1)+angles.length
  }
  const journal=[]
  function pack(rows){
    return rows.map(({date,chat,role,text,note})=>({date,chat,role,text,...(note?{note}:{})}))
  }
  function trace(row) {
    return row.source||{date:row.date,chat:row.chat,role:row.role,excerpt:row.text}
  }
  // Find a verbatim window near the most matching word pairs in a long fragment.
  function windowOf(text,point) {
    const chars=Array.from(text),width=120
    if(chars.length<=width)return text
    const keys=new Set()
    for(let i=1;i<point.length;i++)keys.add(point.slice(i-1,i+1))
    const hits=chars.map((c,i)=>i>0&&keys.has(chars[i-1]+c)?1:0)
    let best=0,from=0,score=0
    for(let i=0;i<hits.length;i++){
      score+=hits[i]-(hits[i-width]||0)
      if(score>best){best=score;from=Math.max(0,i-width+1)}
    }
    return chars.slice(from,from+width).join('')
  }
  function links(notes,rows,record=false) {
    return notes.facts.map(f=>{
      const src=trace(rows[f.at-1])
      if(record&&src.role==='user')journal.push({point:f.point,source:src})
      const clean=s=>s.replace(/[\u0000-\u001f]/g,' ')
      return {source:src,date:src.date,role:src.role,chat:src.chat,
        text:clean(windowOf(src.excerpt,f.point)),note:clean(Array.from(f.point).slice(0,96).join(''))}
    })
  }
  const byDate=(a,b)=>a.date.localeCompare(b.date)
  // Preserve the writer's main threads, but also sample dated user evidence from
  // across all batches. Clip exact spans, never interpolate or ask a model to quote.
  function evidenceSelector(primary){
    const seen=new Set(), candidates=[]
    function add(row,point){
      const src=trace(row)
      if(src.role!=='user')return
      const text=windowOf(src.excerpt,point||row.text||'')
      const key=JSON.stringify([src.chat,src.date,text])
      if(seen.has(key))return
      seen.add(key)
      candidates.push({date:src.date,chat:src.chat,role:'user',text,source:src})
    }
    if(total>1){
      for(const row of primary)add(row,row.note)
    }
    const main=candidates.splice(0)
    const secondary=total>1?journal:primary
    for(const row of secondary)add(row,row.point)
    const pool=candidates.sort(byDate)
    // Keep the main threads and a dated cross-section in every report. When the
    // pool is large, reserve part of it for clues relevant to the chosen angle.
    // These are retrieval hints only; the writer receives the user's words.
    const focus={
      project:/试过|尝试|做了|完成|改了|进展|版本|调整|运行|实现|项目|计划|进度|finished|tried|built|project/i,
      choices:/不要|不想|不需要|保留|改成|选择|决定|希望|倾向|更好|我想|还是|prefer|instead|keep|choose/i,
      next:/[?？]|待定|以后|下一步|还没|如何|怎么|能否|要不要|下次|打算|next|later|undecided/i
    }
    function sample(rows,n){
      const size=Math.min(n,rows.length),picked=[]
      for(let i=0;i<size;i++){
        const idx=size===1?0:Math.round(i*(rows.length-1)/(size-1))
        picked.push(rows[idx])
      }
      return picked
    }
    return angle=>{
      const left=21-main.length
      const preferred=focus[angle]&&pool.length>left
        ?new Set(sample(pool.filter(r=>focus[angle].test(r.text)),Math.floor(left/2))):new Set()
      const rest=preferred.size?pool.filter(r=>!preferred.has(r)):pool
      const picked=[...main,...preferred,...sample(rest,left-preferred.size)].sort(byDate)
        .map(({source,...row})=>angle?{...row,source}:row)
      // Bound encoded bytes for plan-model plus its row IDs and instructions.
      // Local source pointers never leave the reader, even when a quote is long.
      const encoder=new TextEncoder()
      while(encoder.encode(JSON.stringify(pack(picked))).byteLength>11400){
        let shorter=false
        for(const row of picked){
          const text=Array.from(row.text).slice(0,-6).join('')
          if(text){row.text=text;shorter=true}
        }
        if(!shorter)throw Error('原话日期或编号超出范围，请检查导入记录。')
      }
      return picked
    }
  }
  // Merge groups of up to three, never skipping a completed input batch.
  let level=[],cursor=0
  async function run(ask,progress,signal){
    if(answer)return answer
    const check=()=>signal.throwIfAborted()
    async function call(stage,rows,angle=combined?'growth':undefined){
      check()
      if(combined&&rows.some(r=>r.role!=='user'))throw Error('整套深读只接收本人发言。')
      const completed=next+merged+(notes?1:0)+(skills?1:0)+Object.keys(reports).length
      progress({total,next,stage,completed,estimate:estimated(),...(combined?{angle}:{})})
      const result=combined?await ask(stage,pack(rows),signal,angle):await ask(stage,pack(rows),signal)
      check()
      return result
    }
    async function write(evidence,angle){
      const report=await call('write',evidence,angle)
      if(!Array.isArray(report?.chapters)||!report.chapters.length)throw Error('没有可复核的发现。')
      const chapters=report.chapters.map(c=>{
        const row=evidence[c.at-1]
        if(!Number.isInteger(c.at)||row?.role!=='user')throw Error('引用编号无法核对。')
        const source=trace(row)
        // A writer's paraphrase must never become a displayed quotation.
        const body=source.excerpt.includes(c.body)&&c.body.length>=5?c.body:windowOf(source.excerpt,c.body)
        return {...c,body,source}
      }).sort((a,b)=>byDate(a.source,b.source))
      return {...report,chapters}
    }
    while(next<total) {
      const rows=JSON.parse(await files[next].text())
      const notes=await call('read',rows)
      onRead?.(rows)
      groups.push(links(notes,rows,true))
      if(total>1)files[next]=null
      next++
    }
    while(groups.length>3){
      while(cursor<groups.length) {
        const chunk=groups.slice(cursor,cursor+3)
        if(chunk.length===1)level.push(chunk[0])
        else {
          const rows=chunk.flat().sort(byDate)
          const brief=await call('merge',rows)
          level.push(links(brief,rows))
          merged++
        }
        cursor+=chunk.length
      }
      groups=level
      level=[];cursor=0
    }
    const rows=total===1?JSON.parse(await files[0].text()):groups.flat().sort(byDate)
    journal.sort((a,b)=>byDate(a.source,b.source))
    const metadata={counts,total,merged,journal,year:corpus.year}
    if(growth){
      selection??=evidenceSelector(rows)
      const evidence=selection()
      if(!evidence.length)throw Error('这批记录没有可复核的本人发言。')
      const resolve=row=>{
        if(!Array.isArray(row.refs)||!row.refs.length)throw Error('缺少原文依据。')
        const refs=[...new Set(row.refs)].map(id=>{
          if(!Number.isInteger(id)||evidence[id-1]?.role!=='user')throw Error('引用编号无法核对。')
          return trace(evidence[id-1])
        }).sort(byDate)
        return {...row,refs}
      }
      if(!notes)notes=(await call('reflections',evidence)).notes.map(resolve)
      if(!skills)skills=(await call('skills',evidence)).skills.map(resolve)
      // Completed views are checkpoints, so a failed final call never forces a
      // second pass over all transcripts or previously generated reports.
      for(const angle of angles){
        if(!reports[angle])reports[angle]=await write(total===1?rows:selection(angle),angle)
      }
      answer={growth:{notes,skills,sampled:evidence.length},...metadata,
        ...(combined?{reports,report:reports.story}:{})}
    }else{
      // The writer sees user evidence only, so suggestions cannot be mistaken for a decision.
      const evidence=rows.filter(r=>r.role==='user').map(({note,...r})=>r)
      answer={report:await write(evidence),...metadata}
    }
    selection=null
    groups=[]
    files.length=0
    return answer
  }
  return {run,estimated,total,counts,year:corpus.year}
}

// A bounded supplement to the existing reader. Pick from authorized dates only.
// Never send a generated conversation title, an assistant turn or a previous letter.
function journeyPacket(existing,extra){
  const all=new Map()
  const key=r=>r.date+'\n'+r.excerpt.trim().slice(0,180)
  const order=new Map(extra.map((r,i)=>[key(r),i]))
  const byDate=(a,b)=>a.source.date.localeCompare(b.source.date)||
    (order.get(key(a.source))??1e8)-(order.get(key(b.source))??1e8)
  const year=existing.year||0
  function insert(r,rank,hint=''){
    if(!r||r.role!=='user'||typeof r.excerpt!=='string'||!Number.isSafeInteger(r.chat)||r.chat<1||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.date)||year&&Number(r.date.slice(0,4))!==year)return
    const text=r.excerpt.trim().slice(0,180)
    if(text.length<3||!journeyEvidence([{text}]).length||
       /[@＠<>]|https?:|www\.|(?:\d[\s().+-]*){7}|密码|口令|密钥|私钥|验证码|身份证|银行卡|家庭住址|电话[：:]|手机号|联系方式|微信号|学号|病历|诊断书|住在|我叫|姓名[：:]|[路街巷]\d+号|\/(?:Users|home)\/|[\da-z_-]{24}|(?:sk|ghp|ghs|gho|xoxb)[_-][a-z0-9_-]+|\b(?:password|secret|bearer|api[ _-]?key|token)\b/i.test(text.normalize('NFKC')))return
    const id=key(r),saved=all.get(id)
    if(saved&&rank<=saved.rank)return
    const note=String(hint).replace(/[\r\n\t]/g,' ').trim().slice(0,26)
    const source={date:r.date,role:'user',chat:r.chat,excerpt:text}
    all.set(id,{rank,source,...(note?{note}:{})})
  }
  for(const row of extra)insert(row,1)
  const rows=[...all.values()].sort(byDate).map(({source})=>({date:source.date,text:source.excerpt,
    topic:source.topic,source}))
  const titles=new Map(extra.map(r=>[key(r),r.topic]))
  for(const r of rows)r.topic=titles.get(key(r.source))
  const main=journeyProjects(rows)[0]?.rows||rows,primary=new Set(main)
  const points=journeyMilestones(main)
  const sample=(list,n)=>list.length<=n?list:Array.from({length:n},(_,i)=>list[Math.round(i*(list.length-1)/(n-1))])
  for(const r of sample(points,10))insert(r.source,6)
  if(main.length>3){
    insert(main[1].source,3)
    const pick=main.findLast(r=>/决定|取舍|撤掉|不再|保留|放弃|改用|选择|instead|decided/i.test(r.text))
    insert(pick?.source,6)
  }
  for(const r of sample(rows.filter(r=>/为什么|对照|变量|试过|失败|改进|第一次|发现|反馈|下次|学生问|愿意|复盘|难忘|before|after|because|tried/i.test(r.text)),8))insert(r.source,3)
  const years=[...new Set(rows.map(r=>r.date.slice(0,4)))]
  for(const y of sample(years,6)){
    const subset=rows.filter(r=>r.date.startsWith(y))
    for(const r of sample(subset,4))insert(r.source,4)
    for(const r of sample(subset.filter(r=>!primary.has(r)),2))insert(r.source,4)
  }
  for(const e of sample(existing.journal||[],14))insert(e.source,3,e.point)
  for(const r of existing.growth?.skills||[])for(const src of r.refs.slice(0,1))insert(src,5,r.name)
  for(const r of existing.growth?.notes||[])for(const src of r.refs.slice(0,2))insert(src,5,r.title)
  for(const k of ['next','choices','story','project']){
    const report=existing.reports?.[k]
    for(const c of report?.chapters||[])insert(c.source,k==='project'?8:6,report.title)
  }
  const candidates=[...all.values()].sort((a,b)=>b.rank-a.rank||byDate(a,b))
  const picked=[],encoder=new TextEncoder()
  let bytes=2
  // Distribute same-rank ties across time, so early years cannot use every slot.
  for(const rank of new Set(candidates.map(c=>c.rank))){
    const pool=candidates.filter(c=>c.rank===rank)
    const left=28-picked.length
    if(left===0)break
    for(const c of left===1?pool.slice(-1):sample(pool,left)){
      const {date,chat,excerpt:text}=c.source
      const row={date,chat,role:'user',text,...(c.note?{note:c.note}:{})}
      const n=encoder.encode(JSON.stringify(row)).length+16
      if(bytes+n>10500)continue
      picked.push({source:c.source,row});bytes+=n
    }
  }
  return picked.sort(byDate)
}
function journeyLink(raw,packet){
  const resolve=item=>{
    if(!Array.isArray(item?.refs)||!item.refs.length||item.refs.length>3)throw Error('缺少成长档案依据。')
    const refs=[...new Set(item.refs)].map(i=>{
      const src=packet[i-1]?.source
      if(!Number.isSafeInteger(i)||src?.role!=='user')throw Error('成长档案引用未通过核对。')
      return src
    }).sort((a,b)=>a.date.localeCompare(b.date))
    return {...item,refs}
  }
  if(raw?.film?.shots?.length!==8||raw?.portrait?.length!==4||!raw?.project?.steps?.length)throw Error('缺少必要的成长档案内容。')
  const steps=raw.project.steps.map(resolve).sort((a,b)=>a.refs[0].date.localeCompare(b.refs[0].date))
  return {sampled:packet.length,portrait:raw.portrait.map(resolve),project:{...raw.project,steps},
    changes:raw.changes.map(resolve).filter(s=>new Set(s.refs.map(r=>r.date.slice(0,4))).size>=2),
    film:{...raw.film,shots:raw.film.shots.map(resolve)}}
}
function makeJourneyReader(corpus,report){
  const extra=[],seen=new Set()
  // Join to the corpus by date and literal text. A title helps local clustering
  // but is never sent to OpenAI. Limit the retained set to this import only.
  const keys=new Map()
  for(const b of Object.values(report.reports)){
    if(!b.year||corpus.year&&corpus.year!==b.year)continue
    for(const row of b.cinemaRows||[])keys.set(row.date+'\n'+row.text,row.topic||'')
  }
  function capture(rows){
    for(const r of rows){
      if(r.role!=='user')continue
      const excerpt=r.text.trim().slice(0,180)
      const key=r.date+'\n'+excerpt
      if(!keys.has(key)||seen.has(key))continue
      seen.add(key)
      extra.push({role:r.role,date:r.date,chat:r.chat,excerpt,topic:keys.get(key)})
    }
  }
  const classic=makeReader(corpus,'combined',capture)
  let checkpoint=null,packet=null,answer=null,mode='all',started=false
  const expected=()=>mode==='light'?1:classic.estimated()+(mode==='all'?1:0)
  const api={...classic,estimated:expected,get mode(){return mode},get started(){return started},
    get checkpoint(){return checkpoint},get packetSize(){return packet?.length||0},
    extend(){if(checkpoint&&!answer)mode='all'},
    select(m){
      if(!started&&['all','classic','light'].includes(m))mode=m
    },
    async run(ask,progress,signal){
      if(answer)return answer
      started=true
      if(mode!=='light'&&!checkpoint){
        checkpoint=await classic.run(ask,p=>progress({...p,estimate:expected()}),signal)
      }
      if(mode==='classic')return checkpoint
      const base=checkpoint||{year:corpus.year,counts:corpus.counts,total:classic.total,merged:0,journal:[]}
      if(!packet){
        if(mode==='light'){
          for(const file of corpus.files){
            signal.throwIfAborted()
            capture(JSON.parse(await file.text()))
          }
        }
        packet=journeyPacket(base,extra)
        keys.clear();extra.length=0;seen.clear()
      }
      if(!packet.length)throw Error('没有可用的带日期个人发言，无法编写成长档案。')
      signal.throwIfAborted()
      progress({stage:'journey',total:classic.total,next:classic.total,completed:expected()-1,estimate:expected(),sampled:packet.length})
      const result=await ask('journey',packet.map(p=>p.row),signal,'growth')
      signal.throwIfAborted()
      const journey=journeyLink(result,packet)
      answer={...base,journey}
      packet=null;corpus.files.length=0
      return answer
    }
  }
  return api
}

function journeyConsent(reader){
  const menu=[['all','十项完整深读'],['light','只写四项成长档案'],['classic','只写原六部分']]
  const form=reader.checkpoint?'':'<label>生成内容<select id="journeyMode" '+(reader.started?'disabled':'')+'>'+
    menu.map(([id,text])=>'<option value="'+id+'" '+(id===reader.mode?'selected':'')+'>'+text+'</option>').join('')+'</select></label>'
  const detail=reader.mode==='light'?'本机从所选范围筛选最多 28 条有日期的发言。仅发送节选和日期。没有逐批深读，可能遗漏重要经历。':
    reader.mode==='classic'?'逐批阅读本人文字，生成整体回顾、技能树、成长手记、项目推进、选择标准和待解问题。':
    (reader.checkpoint?'复用已经完成的六部分。':'逐批阅读本人发言，先完成原六部分深读。')+
    '四项新增内容共用一次请求，最多复用 28 条原话、日期和相关的深读提示。'
  return form+para(detail)+(reader.mode==='classic'?'':small('新增内容包括人格画像、项目时间轴、跨年对比和八幕电影剧本。'+
    (reader.year?'当前仅选了一年。需要对比时，请重新选择全部记录。':'有两年及以上证据时才写跨年对比。')+'配音、预览和导出在本机完成。'))
}
function saveJourneyReport(state){
  const j=state.result.journey
  const chapter=(key,title,body)=>'<section><h2>'+txt(growthChapters[key])+'</h2>'+(title?'<h3>'+txt(title)+'</h3>':'')+body+'</section>'
  const doc='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
    '<title>回声录 · 成长档案</title><style>body{max-width:780px;margin:auto;padding:4%;font:17px/1.75 system-ui;color:#162750;background:#fffaeb}h1,h2{color:#2146bc}p{white-space:pre-line}section{margin:2em 0;border-top:1px solid #19273455}small{color:#495975}</style>'+
    '<h1>回声录 · 成长档案</h1><small>'+txt(deskRange(state.result.year))+'　·　'+txt(state.model)+'　·　'+j.sampled+' 条节选'+
    '。正文由 AI 根据本人发言归纳，可能存在误读或个人信息。未单独附上原话。</small>'+
    growthPages(j,chapter,()=>'' )+'</html>'
  save(new Blob([doc],{type:'text/html;charset=utf-8'}),'回声录-成长档案-'+(state.result.year||'历年')+'.html')
}

// This view only sees short user excerpts collected by the existing import pass.
function journeyStage(text){
  const affirmative=text.split(/[。！？!?\n]/).some(s=>
    !/未|没|无法|尚|还差|想|希望|准备|预计|计划|要是|打算|争取|假如|如果|能否|怎么|如何|请|之前|以后|之后|明天|下周|将|待|可能|应该|还要|只要|能不能|not |never |will |hope |plan /i.test(s)&&
    /(?:已|终于|成功).{0,8}(?:完工|完成|交付|发布|上线|开幕|结项|验收|办成|出版)|(?:完工|交付|发布|上线|开幕|完成|结项|通过验收|办成|出版)了|(?:已|终于)?通过了验收|\b(?:published|shipped|launched|finished|released)\b/i.test(s))
  if(affirmative&&!/[?？]/.test(text))return '成果'
  if(/最难忘|回头看|回望|回想|复盘|感触|学到了|最值得|印象最深|记得当时|总结下来|looking back/i.test(text))return '回望'
  if(/改成|这次换|我们决定|我决定|重新设计|修复了|调整了|换成|我改|不再|换了|我把.{0,8}(?:折成|换|改)|改进|我先固定|改用|修好了|优化了|fixed|changed|instead/i.test(text))return '改进'
  if(/塌了|卡住|卡在|失败|出错|报错|没法|争议|没撑|没成功|有问题|不对|根本|难点|看不清|丢数据|全没了|做不到|困难|failed|stuck|bug\b|error\b/i.test(text))return '受阻'
  if(/我想|想做|想把|打算|准备|希望|能不能|计划|设想|想让|what if|want to|plan to/i.test(text))return '构想'
  if(/做了|拍了|测了|复测|试了|我试|对照实验|试用|反馈|画了|原型|试验|测试|验证|发现|测试|trial|tested|prototype/i.test(text))return '试验'
  return '记录'
}
function journeyProjects(rows){
  const grouped=new Map()
  for(const r of rows){
    const title=(r.topic||'').trim()
    const name=(title.match(/[《「【]([^》」】]{2,20})[》」】]/)?.[1]||
      title.split(/\s+[|｜—–·-]\s+|[｜|：:·【（(]/)[0]).trim()
    if(name.length<2||/^(new chat|新对话|未命名|新建对话|chatgpt)$/i.test(name))continue
    if(!grouped.has(name))grouped.set(name,[])
    grouped.get(name).push(r)
  }
  // Link differently titled threads when a distinctive project name repeats.
  // Retain the original groups so the reader can always narrow the selection.
  const names=[...grouped.keys()]
  const prefixes=new Map()
  for(const name of names){
    const candidates=name.match(/[\u3400-\u9fff]{3,}|[a-z][\w-]{3,}/gi)||[]
    for(const word of candidates){
      const parts=/^[a-z]/i.test(word)?[word]:Array.from({length:Math.min(word.length,12)-2},(_,i)=>word.slice(0,i+3))
      for(const part of parts){
        if(/^(?:怎么|请帮|帮我|能否|一个|如何|关于|制作|设计|修改|总结|分析|chatgpt|this|with|help|using)/i.test(part))continue
        if(!prefixes.has(part))prefixes.set(part,new Set())
        prefixes.get(part).add(name)
      }
    }
  }
  const covered=new Set()
  let auto=0
  for(const [part,set] of [...prefixes].filter(([,set])=>set.size>1).sort((a,b)=>b[1].size-a[1].size||b[0].length-a[0].length)){
    if(grouped.has(part)||[...set].every(name=>covered.has(name)))continue
    const list=[...set].flatMap(name=>grouped.get(name)).sort((a,b)=>a.date.localeCompare(b.date))
    if(!list.some(r=>r.text.includes(part)))continue
    grouped.set(part,list)
    set.forEach(name=>covered.add(name))
    if(++auto>=20)break
  }
  const projects=[...grouped].map(([name,list])=>({name,rows:list,dates:new Set(list.map(r=>r.date)).size}))
  return projects.sort((a,b)=>b.dates-a.dates||b.rows.length-a.rows.length).slice(0,40)
}
function journeyMilestones(rows){
  if(rows.length<=2)return rows
  const selected=new Set([rows[0],rows.at(-1)])
  const take=fn=>{const found=rows.find(fn);if(found)selected.add(found)}
  const stages=rows.map(r=>journeyStage(r.text))
  const at=stages.indexOf('受阻')
  if(at>=0)selected.add(rows[at])
  const pivot=rows.find((r,i)=>i>at&&stages[i]==='改进'&&/成功|终于|还站着|托住了|修复了|解决了|可以了|通过了|跑通了|实现了/.test(r.text))||
    rows.find((r,i)=>i>at&&stages[i]==='改进')
  if(pivot)selected.add(pivot)
  take((r,i)=>r.date>(pivot||rows[0]).date&&stages[i]==='试验')
  take((r,i)=>i>0&&/反馈|复盘|我决定/.test(r.text)&&r.date>(pivot||rows[0]).date)
  take((r,i)=>i>0&&r.date.slice(0,4)===rows.at(-1).date.slice(0,4)&&stages[i]==='构想')
  take((r,i)=>i>0&&/我们决定|我决定/.test(r.text)&&r.date>(pivot||rows[0]).date)
  // Preserve a first delivery and a later one, even if they share a project title.
  const delivered=rows.filter((r,i)=>stages[i]==='成果')
  if(delivered.length){selected.add(delivered[0]);selected.add(delivered.at(-1))}
  for(const year of new Set(rows.map(r=>r.date.slice(0,4)))){
    if(![...selected].some(r=>r.date.startsWith(year)))take(r=>r.date.startsWith(year))
  }
  if(selected.size===2&&rows.length>2)selected.add(rows[Math.floor(rows.length/2)])
  return rows.filter(r=>selected.has(r))
}
function journeyMovie(project,demo,partial=false){
  const rows=project.rows, first=rows[0],last=rows.at(-1)
  const draft=cinemaDraft({year:0},null,rows)
  const bridge=rows.filter(r=>/纸桥/.test(r.text)).length>=2
  const points=journeyMilestones(rows)
  const middle=points.slice(1,-1)
  const obstacle=middle.slice(0,Math.max(1,middle.length-1)).find(r=>journeyStage(r.text)==='受阻')||middle[0]
  const after=middle.slice(middle.indexOf(obstacle)+1)
  const turn=after.find(r=>journeyStage(r.text)==='改进')||after[Math.floor(after.length/2)]
  // On sparse timelines prefer the original four-beat extractor to blank cuts.
  const beats=rows.length>=4&&(!turn||!obstacle)&&draft.lines.length===4?draft.lines:
    [first,obstacle,turn,rows.length>1?last:null]
  const lines=beats.map(r=>{
    if(!r)return {text:'',date:''}
    const short=cinemaDraft({year:0},null,[r]).lines[0]
    return short||{text:'',date:''}
  })
  const labels=[...new Set(rows.map(r=>r.date.slice(0,4)))]
  const dates=new Set(rows.map(r=>r.date))
  const span=labels.length===1?labels[0]+' 年':labels[0]+' — '+labels.at(-1)
  const completed=points.some(r=>journeyStage(r.text)==='成果')
  const motifs=rows.map(r=>r.text).join(' ')
  const special=bridge&&/第二枚/.test(motifs)&&/手风琴/.test(motifs)&&/展[览柜]/.test(motifs)&&/塌了/.test(motifs)
  const fragments=bridge?[
    ['结构设计',/折痕|跨度|结构/],['承重测试',/承重|硬币/],['控制变量',/控制|变量|对照/],
    ['数据分析',/数据|散点图/],['课堂设计',/备课|课堂|教案/],['策展',/展览|展品/]
  ].filter(([,re])=>re.test(motifs)).map(([name])=>name):draft.skills
  // Use additional excerpts to connect scenes. All three positions are optional.
  const supporting=rows.filter(r=>r.text.length<=30&&!lines.some(l=>l.text===r.text)&&
    !/^(?:#|~~~|```|>|(?:system|user|assistant|助手|系统|用户)\s*[:：])/i.test(r.text))
  const safe=r=>r&&cinemaDraft({year:0},null,[r]).lines[0]?.text===r.text?r:null
  const closing=safe(supporting.findLast(r=>journeyStage(r.text)==='成果'&&r.date>first.date))
  const setup=supporting.find(r=>r!==closing&&r.date===first.date)
  const later=supporting.filter(r=>r!==closing&&r!==setup&&r.date>(turn||obstacle||first).date)
  const choice=later.find(r=>/我们决定|我决定|我选择|最终选择|我选了/.test(r.text))||
    later.find(r=>/反馈|复盘|这次|发现|改进|调整|修复|改成/.test(r.text))
  const context=[closing,safe(setup),safe(choice)].map(r=>r?.text||'')
  const scenes=lines.map(line=>cinemaDraft({year:0},null,[line]).theme)
  const seed=rows.reduce((n,r)=>(Math.imul(31,n)+r.text.length)>>>0,11)
  return {...draft,context,theme:bridge?'bridge':draft.theme,lines,year:0,period:span,seed,project:true,
    title:special?'那座没撑住的桥':Array.from(project.name).slice(0,17).join(''),
    scenes,originalTheme:bridge?'bridge':draft.theme,
    ending:special?'你会留下哪一座桥？':completed?'下一次，想试点什么？':'故事还在往前走。',
    skills:fragments.slice(0,6),days:dates.size,chars:rows.reduce((n,r)=>n+r.text.length,0),
    years:labels.length,total:rows.length,partial,demo:!!demo,deep:false,
    labels,frames:labels.map(y=>rows.filter(r=>r.date.startsWith(y)).length),duration:60,tall:false,
    score:draft.theme==='game'?'pixel':'piano'}
}
// Spoken text is always derived from the current editable cut. Turning off
// quoted text cannot bring back an earlier excerpt in the audio.
function journeyVoice(d){
  if(d.aiShots)return d.aiShots.map(s=>s.voice)
  const lines=d.lines.map(r=>r.text)
  const trim=(text,n)=>{
    if(Array.from(text).length<=n)return text
    const first=text.match(/^[^。？！!?]+[。？！!?]/)?.[0]||''
    return Array.from(first).length<=n?first:''
  }
  const [closing,setup,choice]=d.duration===60&&lines.some(Boolean)&&!d.lines.some(r=>r.edited)?(d.context||[]):[]
  const hook=closing?.split('。').filter(Boolean).at(-1)
  const when=d.lines[0].date?.slice(5,7)
  const pivot=journeyStage(lines[1])
  const turn=journeyStage(lines[2])
  const topic=d.skills.slice(0,2).join('和')
  const n=d.duration===60?27:d.duration===45?20:14
  return [hook&&hook.length<=18?'后来，'+hook+'。':d.title+'。',trim(lines[0],n).replace('A4','A 四')||(when?'那是'+Number(when)+'月，我写下了这句话。':'这是故事的开始。'),
    setup&&setup.length<=25?'最早，我这样写。'+setup:d.project?'在这件事上，留下了'+d.total+'条发言，分布在'+d.days+'天里。':'这一段时光，我留下了'+d.total+'条发言。',
    trim(lines[1],n)||(pivot==='受阻'?'可事情没那么顺利。':'后来，又多了一个问题。'),
    trim(lines[2],n)||(turn==='改进'?'于是，我换了一种做法。':'我又往前走了一小步。'),
    choice&&choice.length<=27?'再后来，'+choice:topic?'这一路，我聊起过'+topic+'。':'再回头看，每一步都有迹可循。',
    trim(lines[3],n)||(lines[3]?'这是我最近写下的一句话。':'还有一页，留给以后的自己。'),d.ending]
}

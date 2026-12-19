// The demo's reports cite the same synthetic photography records as its story.
function deskExample(){
  const growth=photographySample(),[theme,turn,method,edge,exercise]=growth.notes
  const one=(title,letter,question,rows)=>({title,letter,question,chapters:rows.map(source=>({body:source.excerpt,source}))})
  const reports={
    story:one(theme.title,theme.body,'你最想让翻书的人在哪一页停一停？',theme.refs),
    project:one('从每周一张到最后一页','你起初想把一年的照片集成一本书。后来开始为书里的顺序拿主意，从整本怎么排，问到最后一页该给谁。你提到空椅子，也开始为扉页找一句话。','把空椅子放在最后，翻完书的人会想到哪里？',[theme.refs[0],...turn.refs.slice(0,2)]),
    choices:one('把看得见的东西留下',method.body,'你想让人先留意那块蓝招牌，还是后来出现的花店？',method.refs),
    next:one(edge.title,edge.body+' '+exercise.body,'如果有人翻得太快，你会想在哪一页多留一点空白？',edge.refs)
  }
  return {sample:true,result:{year:2026,reports,growth,counts:{user:current().total,chats:current().chats}}}
}
function collectionLabel(state){
  const a=state.result
  if(state.sample)return '2026 年 · 虚构摄影故事 · 预写样例'
  return (state.demo?'虚构记录 · ':reading?.partial?'部分记录 · ':'')+deskRange(a.year)+' · '+num(a.counts.user)+' 条本人发言 · '+num(a.total)+' 批已读 · '+state.model
}
const growthChapters={portrait:'年度人格画像',timeline:'人生项目时间轴',changes:'跨年度成长对比',film:'年度电影剧本'}
function showCollection(state,tab='story'){
  const a=state.result,book=a.growth,sample=state.sample
  const label=collectionLabel(state)
  const body=`<div id="collection">
    <small>${txt(label)}</small>
    ${a.journey?`<nav class="journeyNav" aria-label="成长档案"><b>AI 成长档案</b>${Object.entries(growthChapters).map(([key,name])=>`<button data-ai-part="${key==='timeline'?'project':key}">${name}</button>`).join('')}</nav>`:''}
    <div class="collectionTabs" role="group" aria-label="六部分深读">${Object.entries(deskNames).map(([key,name])=>`<button data-part="${key}" aria-pressed="${tab===key}">${name}</button>`).join('')}</div>
    <div id="partBody"></div>
    <div class="collectionFoot">
      <p>${sample?'阅读演示不消耗账号额度。':'AI 可能误读原意。手记与技能树选取了 '+num(book.sampled)+' 段本人发言，请点开原话核对。'} 分享图和 18 秒短片不含深读。年度电影可使用发言节选，请在导出前核对。</p>
      <div class="actions"><button id="saveCollection" class="primary">保存整本报告</button><button id="bookCinema">${a.journey?'用 AI 剧本剪辑电影':'我的年度电影'}</button>
      ${sample?'':'<button id="deskJournal">逐批笔记</button><button id="deskRestart">改选范围</button>'}</div>
    </div>
  </div>`
  showNote(sample?'六部分深读示例':'我的私人报告',body)
  if(!a.journey&&state.reader?.checkpoint){
    el('bookCinema').insertAdjacentHTML('afterend','<button id="extendJourney">复用深读，补齐四项</button>')
    el('extendJourney').onclick=()=>{
      state.reader.extend()
      modal.classList.remove('private')
      reviewConsent(state)
    }
  }
  const area=el('partBody')
  const sourcesFor=r=>r.refs.map(src=>sourceDetail(src)).join('')
  if(tab==='tree'){
    area.innerHTML=`<div class="deskTree"><div id="deskBranch" aria-live="polite"></div>${treePicture(book.skills)}</div>`
    function chooseBranch(i){
      const s=book.skills[i]
      el('deskBranch').innerHTML=`<small>技能线索　${i+1} / ${book.skills.length}</small><h3>${txt(s.name)}</h3>
        ${para(s.detail)}<h4>下次试试</h4>${para(s.reuse)}${sourcesFor(s)}`
    }
    chooseBranch(0)
    bindTree(area,chooseBranch)
  }else if(tab==='notes'){
    area.innerHTML=book.notes.map((r,i)=>`<article class="deskNote"><small>${txt(readLenses[i])}</small><div><h3>${txt(r.title)}</h3>${para(r.body)}${sourcesFor(r)}</div></article>`).join('')
  }else{
    const r=a.reports[tab]
    area.innerHTML=`<div class="deskLetter"><h3>${txt(r.title)}</h3><p class="prose">${txt(r.letter)}</p>
      <h4>当时你说</h4>${r.chapters.map(ch=>`<div class="deskSource"><time>${txt(ch.source.date)}</time>${quote(ch.body)}${sourceDetail(ch.source)}</div>`).join('')}
      <h4>留给你的问题</h4>${para(r.question)}</div>`
  }
  el('collection').querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>showCollection(state,b.dataset.part))
  el('collection').querySelectorAll('[data-ai-part]').forEach(b=>b.onclick=()=>showJourney(b.dataset.aiPart,false,state))
  el('bookCinema').onclick=()=>cinemaEditor(reading.reports[a.year],state,
    a.journey?journeyAIFilm(a.journey,!!state.demo,!!reading.partial):null)
  el('saveCollection').onclick=()=>exportCollection(state,tab)
  attach('deskJournal',()=>showJournal(state))
  attach('deskRestart',changeDeep)
}
function growthPages(journey,chapter,sources){
  const {portrait,project,changes,film}=journey
  // Time ranges refer to the messages, not necessarily to the actual events.
  const years=refs=>[...new Set(refs.map(r=>r.date.match(/^\d{4}/)?.[0]).filter(Boolean))].sort()
  const item=(heading,body,refs)=>'<h3>'+txt(heading)+'</h3>'+para(body)+sources(refs)
  const period=refs=>years(refs).map(y=>y+' 年').join('、')
  const traits=portrait.map(r=>item(r.name+' · '+r.label,r.detail,r.refs)).join('')
  const steps=project.steps.map(r=>item([period(r.refs),r.label].filter(Boolean).join(' · '),r.body,r.refs)).join('')
  const trends=changes.map(r=>item([period(r.refs),r.title].filter(Boolean).join(' · '),r.body,r.refs)).join('')
  const script=film.shots.map((shot,i)=>{
    const scene=typeof cinemaStoryScenes!=='undefined'&&cinemaStoryScenes[shot.scene]
    const label='第 '+(i+1)+' 幕'+(scene?'　·　'+scene:'')
    return item(label,'字幕　'+shot.caption+'\n旁白　'+shot.voice,shot.refs)
  }).join('')
  const ending=film.ending===film.shots.at(-1).caption?'':'<h4>片尾</h4>'+para(film.ending)
  return chapter('portrait','','<small>根据本次发言归纳交流习惯，仅供回顾。</small>'+traits)+
    chapter('timeline',project.title,'<small>按相关发言的年份整理，节点以记录为准。</small>'+steps)+
    chapter('changes','',trends||para('本次深读缺少可跨年比较的发言。'))+
    chapter('film',film.title,'<small>AI 根据发言改写的剧本初稿，包含字幕和旁白。影片请在剪辑室单独导出。</small>'+script+ending)
}
function exportCollection(state,tab){
  const a=state.result,b=reading.reports[a.year],book=a.growth
  const names=a.journey?{...deskNames,...growthChapters}:deskNames
  const content=a.journey?'年度统计、六部分深读、人格画像、项目时间轴、跨年对比和年度电影剧本。影片请另行导出。':'年度统计和六部分深读。'
  showNote('保存整本私人报告',para('一份可离线打开、打印的 HTML 文件，包含同一范围的'+content+'文件可能包含敏感内容，请自己保管。')+
    '<label class="includeQuote"><input type="checkbox" id="includeEvidence">附上引用的本人发言节选与日期</label>'+
    '<div class="actions">'+action('saveFile','选择保存位置','primary','save')+action('returnToBook','回到报告','plain')+'</div>')
  el('returnToBook').onclick=()=>showCollection(state,tab)
  el('saveFile').onclick=()=>{
    const raw=el('includeEvidence').checked
    const sources=rows=>raw?rows.map(s=>`<blockquote>${txt(s.excerpt)}<small>${txt(s.date)}　·　对话 ${num(s.chat)}</small></blockquote>`).join(''):''
    const chapter=(key,title,body)=>`<section id="${key}"><h2>${names[key]}</h2>${title?'<h3>'+txt(title)+'</h3>':''}${body}</section>`
    const growth=a.journey?growthPages(a.journey,chapter,sources):''
    const letter=key=>{
      const r=a.reports[key]
      return chapter(key,r.title,para(r.letter)+sources(r.chapters.map(c=>c.source))+'<h4>留给你的问题</h4>'+para(r.question))
    }
    const tree=chapter('tree','',book.skills.map(s=>'<h3>'+txt(s.name)+'</h3>'+para(s.detail)+para('下次试试　'+s.reuse)+sources(s.refs)).join(''))
    const notes=chapter('notes','',book.notes.map((s,i)=>'<h3>'+readLenses[i]+' · '+txt(s.title)+'</h3>'+para(s.body)+sources(s.refs)).join(''))
    const high=Math.max(1,...b.frames.map(f=>f.total))
    const months=b.frames.map(f=>`<li><span>${txt(frameLabel(b,f))}</span><i><b style="width:${(100*f.total/high).toFixed(2)}%"></b></i><span>${num(f.total)} 条</span></li>`).join('')
    const featured=b.topics.slice(0,4).map(t=>txt(t.name)+'（'+num(t.chats)+' 段）').join('、')
    const figure=`<figure><h2>对话足迹</h2><p>${txt(span(b))}</p>
       <ul>${months}</ul>
       ${para('最长连续活跃 '+num(b.streak)+' 天。单段对话中，你最多发了 '+num(b.longest.count)+' 条消息。')}
       ${featured?'<h3>常聊的话题</h3><p>'+featured+'</p><small>按关键词匹配，同一段对话可涉及多个话题。</small>':''}
       </figure>`
    const doc=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>回声录 · 私人报告</title>
    <style>body{font:17px/1.75 system-ui,sans-serif;color:#142050;background:#fff9ec;margin:0}main{max-width:760px;padding:5%;margin:auto}header{background:#204dd8;color:white;border-radius:20px;padding:5%}header p{color:#ffea8c;font-weight:bold}small{display:block;font-size:14px}h1,h2,h3,h4{line-height:1.45}h2{color:#1741c1;font-size:30px}h3{margin:22px 0 0}p,blockquote{white-space:pre-line;overflow-wrap:anywhere}nav{display:flex;flex-wrap:wrap;gap:20px;margin:26px 0}a{color:#123599}section{border-top:1px solid #11225530;padding:10px 0 24px}blockquote{margin:12px 0;border-left:4px solid #ef7145;padding:12px 18px;background:white}blockquote small{margin-top:7px}h2,h3,h4{break-after:avoid}@media print{nav{display:none}body,header{color:black;background:white}header p{color:#142050}main{padding:0}section+section{break-before:page}}</style>
    <style>figure{margin:24px 0 36px}ul{padding:0;list-style:none}li{display:grid;grid-template-columns:90px 1fr 100px;gap:10px;align-items:center;font-variant-numeric:tabular-nums;font-size:15px}li i,li b{display:block;height:12px;background:#e2e8f8;border-radius:8px;print-color-adjust:exact;-webkit-print-color-adjust:exact}li b{background:#224ddd;min-width:3px}li span:last-child{text-align:right}
    main{overflow-wrap:anywhere}#film h3~h3,#timeline h3~h3{font-size:16px;color:#16524d;margin-top:22px}#film p{border-left:3px solid #2850cd;padding-left:18px;margin:8px 0;break-inside:avoid}
    @media print{section{break-before:page}}</style>
    <main><header><small>回声录　·　私人报告</small><h1>${txt(deskRange(a.year))}的对话</h1>
    ${para('活跃 '+num(b.days)+' 天　·　'+num(b.chats)+' 段对话　·　发出 '+num(b.total)+' 条消息')}
    <small>${txt(collectionLabel(state))}</small></header>
    <nav>${Object.entries(names).map(([k,n])=>'<a href="#'+k+'">'+n+'</a>').join('')}</nav>
    <small>年度统计按可见主线计算。${state.sample?'深读为预写的摄影故事示例。':'深读包括所选范围内保留的分支，仅依据本人文字生成，可能存在误读。'}${raw?'附有原话，请勿公开。':'未单独附上原话，正文仍可能涉及隐私。'}</small>
    ${figure}${letter('story')}${tree}${notes}${letter('project')}${letter('choices')}${letter('next')}${growth}</main></html>`
    save(new Blob([doc],{type:'text/html;charset=utf-8'}),'回声录-'+(a.year||'全部年份')+(state.sample||state.demo?'示例':'私人')+'报告.html')
  }
}

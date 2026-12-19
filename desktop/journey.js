
function showJourney(start='portrait',standalone=false,state=typeof deepJob!=='undefined'?deepJob:null){
  // Reads only the finished report for this import. No page switch, evidence
  // toggle or movie preview is allowed to start a new model request.
  const ai=state?.result?.journey
  const demo=!!(isDemo||state?.demo||state?.sample)
  const aiYear=state?.result?.year||0
  const aiScope=aiYear?aiYear+' 年':reading.partial?'全部所选片段':'全部年份'
  const groups=Object.values(reading.reports).filter(b=>b.year&&b.total)
    .sort((a,b)=>a.year-b.year).map(b=>({year:b.year,rows:b.cinemaRows||[],total:b.total}))
  const rows=groups.flatMap(g=>g.rows)
  const projects=journeyProjects(rows)
  const changes=journeyChanges(groups)
  let tab=start,year=ai?'ai':current().year||groups.at(-1)?.year
  // A deep reading can cover a different period than the local year picker.
  // Keep its result intact rather than relabeling it whenever a year changes.
  const main=ai?{name:ai.project.title}:null
  let project=main||projects[0]||{name:'全部发言',rows}
  let draft=null
  let expanded=false
  const names={portrait:'年度人格画像',project:'人生项目时间轴',changes:'跨年度成长对比',film:'我的年度电影'}
  const x=escapeHTML
  const count=n=>n.toLocaleString('zh-CN')
  const status=demo?'虚构示例':reading.partial?'所选片段':ai?'私人报告':'本机分析'
  const span=groups.length>1?groups[0].year+' — '+groups.at(-1).year:groups.length?groups[0].year+' 年':'无日期'
  const ref=r=>`<div class="jQuote"><time>${x(r.date)}　${x(r.topic||'本人发言')}</time>${x(r.text)}</div>`
  const sources=item=>(item.refs||[]).filter(r=>r.role==='user'&&r.excerpt)
  function evidence(item,open=false){
    const refs=sources(item)
    if(!refs.length)return '<small>暂无可核对的原话</small>'
    return `<details class="jProof" ${open?'open':''}><summary>核对原话 · ${refs.length}</summary>${refs.map(r=>ref({
      date:r.date||'日期未知',topic:r.chat?'第 '+r.chat+' 段对话':'本人发言',text:r.excerpt
    })).join('')}</details>`
  }
  const heading=(small,title,intro)=>`<div class="jIntro"><small>${x(small)}</small><h3>${x(title)}</h3><p>${x(intro)}</p></div>`
  const shared=`<div class="jIdentity"><span>${status}　/　${ai?
    '<strong>GPT 深读</strong> · '+x(aiScope)+(ai.sampled?' · '+count(ai.sampled)+' 条节选':'')+(state.model?' · '+x(state.model):''):span+'　/　'+count(rows.length)+' 条发言节选'}</span>
    ${ai&&!standalone&&state.result.reports?'<button id="jBook">回到深读报告</button>':''}
    <details><summary>${ai?'来源与隐私':'怎么算的？'}</summary>
    <div>${ai?'GPT 根据这次深读选取的本人发言归纳并编写剧本，可能误读原意。切换页面、查看原话和预览影片都复用已有结果。':''}
    本机分析每年从筛选后的短消息中最多抽取 600 条本人发言，每条保留前 180 个字符。按文字线索归纳，可能漏掉记录或误判语境。跨年对比只列出有记录的年份。这里的画像不用于心理测评。原话、总结和影片可能含个人信息，请先核对再分享。</div></details></div>
    <nav class="jTabs" aria-label="切换成长档案">${Object.entries(names).map(([key,label],i)=>`<button data-journey="${key}"><small>0${i+1}</small>${label}</button>`).join('')}</nav>
    <section id="jSheet"></section>`
  if(standalone)el('journey').innerHTML=shared
  else showNote('成长档案',`<div id="journey">${shared}</div>`)
  const root=el('journey'),sheet=el('jSheet')
  if(el('jBook'))el('jBook').onclick=()=>showCollection(state)
  function portrait(){
    const picker=`<label>${ai?'查看范围':'查看年份'} <select id="jYear">${ai?`<option value="ai" ${year==='ai'?'selected':''}>GPT 深读 · ${x(aiScope)}</option>`:''}
      ${groups.map(g=>`<option ${g.year===year?'selected':''} value="${g.year}">${ai?'本机 · ':''}${g.year} 年</option>`).join('')}</select></label>`
    if(ai&&year==='ai'){
      // Leave raw excerpts folded until the reader explicitly asks for them.
      const anchor=demo&&ai.portrait.flatMap(sources).reverse().find(r=>r.excerpt.length<=45&&!/[<>]/.test(r.excerpt))
      const line=anchor?'“'+anchor.excerpt+'”':'你是怎样一步步作出选择的？'
      return `<div class="jByYear">
        ${heading(anchor?'本人发言  /  '+anchor.date:'GPT 深读  /  '+aiScope,line,'GPT 从你的提问和行动中归纳了四个侧面。每一条都可以回到对话中核对。')}
        ${picker}
      </div><div class="jTraits jDeepTraits">${ai.portrait.map(item=>`<article>
        <div class="jMeta"><b>${x(item.name)}</b></div>
        <h4>${x(item.label)}</h4><p>${x(item.detail)}</p>${evidence(item)}
      </article>`).join('')}</div>`
    }
    const scope=groups.find(g=>g.year===year)||groups.at(-1)
    const traits=journeyPortrait(scope.rows)
    const focus=traits.filter(t=>t.refs.length>1).sort((a,b)=>b.count-a.count).slice(0,2)
    const headline=focus.length===2?'你常'+focus.map(t=>t.label).join('，也会')+'。':'这一年，你怎样寻找答案？'
    const highlight=traits[3].refs.at(-1)||focus[0]?.refs.at(-1)
    const summary=highlight&&highlight.text.length<53?Number(highlight.date.slice(5,7))+' 月，你写道“'+highlight.text+'”':'每个维度选出最常出现的一种表达。展开原话，看看你当时在做什么。'
    return `<div class="jByYear">
       ${heading((ai?'本机分析  /  ':'')+year+' 年  /  '+scope.rows.length+' 条节选，共 '+scope.total+' 条发言',headline,summary)}
       ${picker}
      </div><div class="jTraits">${traits.map((item,i)=>`<article>
        <div class="jMeta"><b>${x(item.name)}</b><span>${item.count} 条线索</span></div>
        <h4>${x(item.label)}</h4><p>${x(item.detail)}</p>
        ${item.refs.length?`<details ${i===0?'open':''}><summary>核对原话 · ${item.refs.length}</summary>${item.refs.map(ref).join('')}</details>`:''}
      </article>`).join('')}</div>`
  }
  function chart(kind,label){
    const records=changes[kind]
    if(!records.length)return `<p>暂未找到足够的${label}线索。</p>`
    const cols=groups.map(g=>`<span>${g.year} 年 <small>${g.rows.length} 条</small></span>`).join('')
    return `<h4>${label}</h4><div class="jScroll"><div class="jMatrix" style="--cols:${groups.length};min-width:${120+groups.length*127}px">
      <div class="jBars"><b>提及占比</b>${cols}</div>
      ${records.map(item=>`<details><summary class="jBars"><b>${x(item.name)}</b>${item.counts.map((n,i)=>{
        const total=groups[i].rows.length,pct=total?100*n/total:0
        return `<span title="${total?n+' / '+total:'无可用节选'}"><i style="width:${pct}%"></i><em>${total?n+' 条 · '+Number(pct.toFixed(1))+'%':'无样本'}</em></span>`
      }).join('')}</summary><div class="jSources">${item.refs.filter(Boolean).map(ref).join('')}</div></details>`).join('')}
      </div></div>`
  }
  function trends(){
    const dated=item=>[...new Set(sources(item).map(r=>r.date?.match(/^\d{4}(?=-)/)?.[0]).filter(Boolean))].sort()
    const comparisons=ai&&!aiYear?ai.changes.filter(item=>dated(item).length>1):[]
    const insights=comparisons.length?`<section class="jChanges">
      ${comparisons.map(item=>`<article>
        <small>GPT 深读　/　${dated(item).join(' → ')}</small>
        <h4>${x(item.title)}</h4><p>${x(item.body)}</p>${evidence(item)}
      </article>`).join('')}</section>`:ai?
      `<p class="jNotice">${aiYear?'GPT 只读了 '+aiYear+' 年的发言。':'深读选取的证据不足以比较不同年份。'}跨年分析需要至少两个年份的原话。</p>`:''
    if(groups.filter(g=>g.rows.length).length<2)return insights+heading('本机统计','还需要另一年的记录','至少两个年份有可用的发言节选时，这里会显示各年的提及占比。')
    const top=changes.interests[0]||changes.skills[0]
    const known=groups.map((g,i)=>g.rows.length?i:null).filter(i=>i!==null)
    const first=known[0],last=known.at(-1)
    const pct=i=>Number((top.counts[i]*100/groups[i].rows.length).toFixed(1))+'%'
    const title=top?'“'+top.name+'”的提及占比，从 '+pct(first)+' 到 '+pct(last):'你关注的事，发生了哪些变化？'
    return insights+heading((ai?'本机统计  /  ':'')+span+'  /  '+groups.length+' 个有记录的年份',title,
      '每条发言在同一项里只计一次。占比按该年节选总数计算，反映讨论重心，不代表熟练程度。点选任一行查看当年的原话。')+
      chart('interests','兴趣与话题')+chart('skills','技能实践')
  }
  function projectTools(){
    return `<div class="jFilter"><label>选择项目<select id="jPick">
      ${main?`<option value="ai" ${project===main?'selected':''}>GPT 主线 · ${x(main.name)}</option>`:''}
      ${project===main||projects.includes(project)?'':'<option value="-1" selected>本机 · '+x(project.name)+'</option>'}
      ${projects.map((p,i)=>`<option value="${i}" ${p===project?'selected':''}>${ai?'本机 · ':''}${x(p.name)}（${p.rows.length}）</option>`).join('')}</select></label>
      ${rows.length?'<form id="jSearch"><input id="jKey" aria-label="搜索本机项目" maxlength="36" placeholder="在本机按标题或原话搜索" required autocomplete="off"><button>查找</button></form>':''}
      <span id="jMsg" role="status"></span></div>`
  }
  function story(){
    if(project===main){
      const steps=ai.project.steps
      return heading('GPT 深读  /  '+aiScope+'  /  '+steps.length+' 个节点',main.name,
        '时间取自引用的发言，实际经历可能发生在更早的时候。')+projectTools()+
        `<div class="jActions"><button id="jAll" aria-expanded="false">展开全部依据</button>
        <button class="jBlue" id="jToFilm">看 GPT 编写的电影 →</button></div>
        <ol class="jThread">${steps.map(step=>{
          const dates=[...new Set(sources(step).map(r=>r.date).filter(Boolean))].sort()
          const range=dates.length>1?`<span>至 ${x(dates.at(-1))}</span>`:''
          return `<li><time>${x(dates[0]||'日期未知')}${range}</time><div><h4>${x(step.label)}</h4><p>${x(step.body)}</p>${evidence(step)}</div></li>`
        }).join('')}</ol>`
    }
    const subset=project.rows
    const points=journeyMilestones(subset)
    const done=points.some(r=>journeyStage(r.text)==='成果')
    return heading((ai?'本机分析  /  ':'')+subset[0].date+'   /   '+subset.at(-1).date,project.name,
      '按相近的对话标题归组，也能跨对话搜索。仅还原节选中有记录的节点。'+(done?'找到了提及成果的原话。':'尚未识别到明确的成果记录。'))+projectTools()+
      `<div class="jActions"><button id="jAll">${expanded?'收起至 '+points.length+' 个节点':'展开全部 '+subset.length+' 条发言'}</button>
       <button class="jBlue" id="jToFilm">把这段经历拍成电影 →</button></div>
       <ol class="jTimeline">${(expanded?subset:points).map((r,i)=>{
         const stage=journeyStage(r.text)
         return `<li><time>${r.date}</time><b data-stage="${stage}">${stage}</b><div>${x(r.text)}<small>${x(r.topic||'本人发言')}</small></div></li>`
       }).join('')}</ol>`
  }
  function film(){
    const written=project===main
    draft=written?journeyAIFilm(ai,demo,!!reading.partial):journeyMovie(project,demo,!!reading.partial)
    const prerecorded=standalone&&project===(main||projects[0])&&el('jClip')?.textContent.trim()
    const stamp=i=>'0:'+String(Math.floor(cinemaCuts[i]*draft.duration)).padStart(2,'0')
    const script=written?`<div class="jShots">
      <h4>八幕剧本</h4>
      ${ai.film.shots.map((shot,i)=>`<article><button data-jump-shot="${i}" aria-pressed="${i===0}"
        title="${prerecorded?'播放':'预览'}第 ${i+1} 幕">
        <time>${stamp(i)}</time><span>${x(shot.caption)}</span></button>
        <p>${x(shot.voice)}</p>${evidence(shot)}</article>`).join('')}
    </div>`:`<div class="jScript"><h4>八幕旁白</h4>${journeyVoice(draft).map((text,i)=>`<p><b>0${i+1}</b>${x(text)}</p>`).join('')}</div>`
    const info=written?'GPT 剧本  /  '+aiScope:(ai?'本机编排  /  ':'')+draft.period+'  /  '+draft.total+' 条素材'
    return heading(info+'  /  '+draft.duration+' 秒',draft.title,written?
      '点选幕名可跳到对应画面。字幕和旁白由 GPT 根据原话改写，画面与中文语音在本机制作。':
      prerecorded?'这部示例电影从纸桥实验的发言中选材，配有本机合成的中文旁白。':'从当前项目选取有日期的原话，按时间编排镜头。旁白由本机规则起草，导出前可逐句修改。')+
      projectTools()+`<div class="jMovie"><div class="jScreen">${prerecorded?
        '<video controls playsinline preload="metadata" aria-label="示例年度电影"></video>':
        '<canvas width="1280" height="720" id="jCover" aria-label="电影封面"></canvas>'}
      ${standalone?(prerecorded?'':'<p>这条故事线可在桌面试用版中生成影片。</p>'):
        '<button class="jBlue" id="jEdit">进入剪辑室 · 预览和导出</button>'}
      ${written?'<small>旁白可能含个人信息，请在分享前逐句核对。</small>':''}
      </div>${script}</div>`
  }
  function bindFilm(){
    const video=sheet.querySelector('video')
    const buttons=[...sheet.querySelectorAll('[data-jump-shot]')]
    const mark=i=>buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
    if(el('jEdit'))el('jEdit').onclick=()=>project===main?
      cinemaEditor(reading.reports[state.result.year]||current(),state,draft):cinemaEditor(current(),null,draft)
    if(video){
      video.src=el('jClip').textContent.trim()
      if(el('jPoster')?.textContent.trim())video.poster=el('jPoster').textContent.trim()
      video.ontimeupdate=()=>mark(cinemaCuts.slice(1,-1).filter(f=>video.currentTime>=draft.duration*f).length)
    }else cinemaPaint(el('jCover'),draft,3.4)
    buttons.forEach((btn,i)=>btn.onclick=()=>{
      mark(i)
      const start=cinemaCuts[i]*draft.duration
      if(video){
        video.currentTime=start
        video.play().catch(()=>{})
      }else cinemaPaint(el('jCover'),draft,(start+cinemaCuts[i+1]*draft.duration)/2)
      const screen=sheet.querySelector('.jScreen')
      if(screen.getBoundingClientRect().top<0)screen.scrollIntoView({block:'center'})
    })
  }
  function render(){
    sheet.querySelector('video')?.pause()
    root.querySelectorAll('[data-journey]').forEach(btn=>{
      btn.setAttribute('aria-pressed',String(btn.dataset.journey===tab))
      btn.onclick=()=>{tab=btn.dataset.journey;render()}
    })
    sheet.innerHTML=!rows.length&&!ai?heading('暂无可用节选','这份记录里没有合适的素材','可尝试导入带日期的个人对话，或返回首页试读三年示例。'):
      ({portrait,project:story,changes:trends,film})[tab]()
    if(el('jYear'))el('jYear').onchange=e=>{year=e.target.value==='ai'?'ai':Number(e.target.value);render()}
    if(el('jPick'))el('jPick').onchange=e=>{
      project=e.target.value==='ai'?main:projects[Number(e.target.value)]||project
      expanded=false;render()
    }
    if(el('jSearch'))el('jSearch').onsubmit=e=>{
      e.preventDefault()
      const key=el('jKey').value.trim().toLowerCase()
      const matches=key?rows.filter(r=>((r.topic||'')+'\n'+r.text).toLowerCase().includes(key)):[]
      if(!matches.length){el('jMsg').textContent='没有匹配的发言，请换一个关键词。';return}
      project={name:key,rows:matches};expanded=false;render()
    }
    if(el('jAll')&&project===main){
      const proofs=[...sheet.querySelectorAll('.jProof')]
      const toggle=el('jAll')
      const update=()=>{
        const all=proofs.every(p=>p.open)
        toggle.textContent=all?'收起全部依据':'展开全部依据'
        toggle.setAttribute('aria-expanded',String(all))
      }
      toggle.onclick=()=>{
        const open=proofs.some(p=>!p.open)
        proofs.forEach(p=>p.open=open)
        update()
      }
      proofs.forEach(p=>p.ontoggle=update)
    }else if(el('jAll'))el('jAll').onclick=()=>{expanded=!expanded;render()}
    if(el('jToFilm'))el('jToFilm').onclick=()=>{tab='film';render()}
    if(tab==='film'&&draft)bindFilm()
    if(!standalone)modal.scrollTop=0
  }
  render()
}

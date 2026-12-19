// A small, hand-edited reading guide to the built-in photography story.
// Resolve quotes against the same synthetic messages used by the importer.
let photographGuide
function photographySample(){
  if(photographGuide)return photographGuide
  const clues=['我想每周拍一张','老照相馆快关门','我又走到那条巷子','最喜欢的却是','用什么顺序好','空椅子的照片','扉页寄语','海报的字体再','海报','例子','用 Python 整理照片']
  let chat=0
  const evidence=[]
  exampleReport({add(conversation){
    const rows=conversation.messages.filter(r=>r.role==='user'&&new Date(r.create_time*1000).getFullYear()===2026)
    if(!rows.length)return
    chat++
    for(const row of rows){
      const d=new Date(row.create_time*1000)
      clues.forEach((phrase,i)=>{
        if(!evidence[i]&&row.content.includes(phrase))evidence[i]={date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),chat,role:'user',excerpt:row.content}
      })
    }
  }})
  const refs=(...ids)=>ids.map(i=>evidence[i]).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date))
  photographGuide={
    guide:true,
    notes:[
      {title:'一扇窗，拍了两次',body:'年初，你问第一张照片该拍什么。后来，同一扇窗从照相馆变成了花店。到了秋天，你的问题变成了两张照片之间要不要留白。时间已经被你拍下来了，剩下的事是让翻书的人也感觉到。',refs:refs(0,1,2)},
      {title:'把最后一页留给一把椅子',body:'排摄影集时，你先问整本书的顺序，后来单独挑出一张空椅子，想放在最后。再看你为展览选的那些画面，最喜欢的竟然都是人离开之后，东西还留在原地的瞬间。',refs:refs(4,5,3)},
      {title:'从一个细节开始讲',body:'蓝招牌、白衬衫、并排的两把伞。你给照片起标题、为展览写开场时，都会先把一个看得见的物件放进问题里。这种具体的开头，也可以带到下一篇文章里。',refs:refs(1,3)},
      {title:'空白该有多长',body:'两张照片之间隔一页，读者就要多翻一次。你提过这个选择，但从这里的记录还看不出最后怎样排版。那一页空白，后来留下了吗？',refs:refs(2,6)},
      {title:'请一个人替你翻一次书',body:'下次排照片，先给同一个场景做两版。一版让照片相邻，一版隔一页。请一位没看过的人分别翻一遍，听听他在哪里停下来，又从哪里发现了时间的变化。',refs:refs(2)}
    ],
    skills:[
      {name:'影像叙事',detail:'你想把旧照相馆和新花店放进同一本书，试着用两张照片之间的距离讲时间。',reuse:'选一组前后有变化的照片，试试把它们放在同一跨页，再隔一页排一次。',refs:refs(1,2)},
      {name:'现场观察',detail:'从照相馆的蓝色招牌，到雨里没收的衬衫，你注意到的细节让人能想象画面以外的故事。',reuse:'下次走过熟悉的地方，记下上次没留意的三个小变化，再选一个拍下来。',refs:refs(1,3)},
      {name:'文字编辑',detail:'你为一张照片找过标题，也为一整场展览找过开头。每次动笔，读者看到的画面都不一样。',reuse:'先试写一句只描述画面的话，再写一句邀请读者回忆的话，比较哪句更合适。',refs:refs(1,3,6)},
      {name:'版面取舍',detail:'从海报字号到两张照片的留白，你问过怎样让读者在合适的地方停下来。',reuse:'把两版各缩到手机大小，看第一眼注意到的内容是否符合预期。',refs:refs(7,2)},
      {name:'项目拆分',detail:'年初想每周拍一张，秋天讨论怎么排成一本，到年末开始琢磨扉页的寄语。',reuse:'给下一件长线作品定一个很小的重复动作，再提前留出整理和收尾的时间。',refs:refs(0,4,6)},
      {name:'照片整理',detail:'你问过怎样用 Python 整理照片。对话留下了想法，暂时看不到脚本实际运行的结果。',reuse:'先在一小份副本里试着按日期分类，核对文件数量和命名后再决定是否扩大范围。',refs:refs(10)}
    ]
  }
  return photographGuide
}
function demoGuide(b){
  return isDemo&&!quickDemo&&b.year===2026?photographySample():null
}
const readLenses=['年度主线','重要转折','做事方法','待解问题','下次练习']
function treePicture(skills,selected=0){
  const leaves=[
    [254,150,-26,1],[323,136,24,1.08],[414,166,-15,.8],[480,140,23,.91],
    [113,239,-39,.95],[174,212,9,1.03],[525,222,-10,1.12],[598,224,38,1],
    [91,370,-64,1],[160,366,-26,.82],[250,371,22,1.18],[445,318,-23,.82],
    [552,348,26,.91],[645,365,52,1.05],[217,478,-40,.97],[516,479,28,.9],
    [352,283,-25,.75],[377,397,32,.75],[311,507,-46,.7],[414,521,40,.85]
  ]
  const positions=[
    [],[[370,230]],[[190,275],[544,252]],[[290,142],[168,359],[548,311]],
    [[286,137],[556,254],[163,346],[517,446]],
    [[308,113],[157,253],[558,245],[198,424],[512,438]],
    [[281,116],[538,167],[136,272],[588,317],[209,432],[488,469]]
  ][skills.length]
  const blade=(x,y,rotation,size,i)=>`<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${size})"><path d="M0 5C-54 -14 -40 -78 3 -98C37 -72 52 -17 0 5" fill="${['#28A968','#B7DD3A','#16885B','#81C92F'][i%4]}"/><path d="M-1 1Q-3 -34 4 -66" stroke="#0d6350" opacity=".48" stroke-width="3"/></g>`
  const flowers=copies(8,j=>`<g transform="rotate(${45*j})"><ellipse rx="9" ry="15" cy="-16" fill="${paper}"/></g>`)+disc(0,0,12,gold)
  const art=svg(`<g>
    <path d="M45 575Q120 505 214 562Q284 507 399 548Q592 482 696 575Z" fill="#72c784"/>
    <ellipse cx="365" cy="583" rx="292" ry="30" fill="#0b694e"/>
    <path d="M300 583Q373 455 346 192Q417 311 396 535L435 583Z" fill="#123f43"/>
    <path d="M367 412Q260 348 142 245M383 327Q463 244 556 192M375 483Q458 398 575 360M362 287Q305 171 265 148" fill="none" stroke="#123f43" stroke-width="21"/>
    ${leaves.map((a,i)=>blade(...a,i)).join('')}
    ${positions.map(([x,y],i)=>`<path class="twig" pathLength="1" d="M369 ${Math.min(555,y+214)}Q${x} ${y+147} ${x} ${y}" fill="none" stroke="${i===selected?'#ea512b':'#123f43'}" stroke-width="${i===selected?15:11}"/>`).join('')}
    ${[[184,174],[435,227],[297,358],[603,408],[95,510],[446,566]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${i%2?.62:.48})">${flowers}</g>`).join('')}
    ${sparks(71,140,26,red)}${sparks(111,113,12,blue)}${sparks(669,227,28,blue)}
    ${sun(440,73,54,15)}${plane(599,74,.65,-6)}
    <g transform="translate(367 545) rotate(-6)">
      ${block(-68,-36,136,86,9,red)}
      <path d="M-67 -31L0 13L67 -31V-36H-68Z" fill="#ff9560"/><path d="M-67 48L-9 4Q0 -2 10 4L66 48Z" fill="#d64931"/>
      ${disc(0,10,17,gold)}<path d="M-8 10L-2 16L9 4" stroke="${ink}" stroke-width="4"/>
    </g>
    <path d="M253 627Q369 608 491 627" stroke="#61b372" fill="none" stroke-width="5"/></g>`,'0 0 740 652')
  return `<div class="skillTree" role="group" aria-label="选择一项技能线索">${art}${positions.map(([x,y],i)=>
    `<button data-skill="${i}" class="${Array.from(skills[i].name).length>4?'longLeaf':''}" aria-pressed="${i===selected}" style="left:${x/7.4}%;top:${y/6.52}%;--tilt:${[-5,5,-5,3,6,-5][i]}deg"><span>${txt(skills[i].name)}</span></button>`).join('')}</div>`
}
function grovePage(b){
  const guide=demoGuide(b)
  const skills=guide?.skills||b.practice
  return ['从一封封来信里，<br>长出一棵技能树。',`<div id="pickedSkill" aria-live="polite">${branchText(skills[0],0,skills.length)}</div>
    <div class="groveActions">${action('branchRead','看依据与用法','primary','mail')}${action('treeNotes',guide?'读成长手记':deepJob?.result?'查看 AI 深读':'让 AI 深读','secondary')}</div>
    <div class="groveLinks">${action('aiExample','查看访谈示例','plain')}${action('allTree',guide?'导入我的记录':'查看整棵树','plain')}</div>
    ${small(guide?'虚构示例 · 点选树上的词，看看每项能力从哪里来。':'本机按用词识别，点选分枝查看依据。提问次数不代表熟练程度。')}`,treePicture(skills)]
}
function branchText(skill,i,n){
  return `<div class="branchName"><strong>${txt(skill.name)}</strong><span>${skill.kind?txt(skill.kind)+' · ':''}${pad(i+1)} / ${pad(n)}</span></div>${para(skill.detail)}`
}
function bindTree(root,select){
  const buttons=[...root.querySelectorAll('[data-skill]')]
  buttons.forEach((btn,i)=>btn.onclick=()=>{
    const paths=root.querySelectorAll('.twig')
    buttons.forEach((button,j)=>{
      button.setAttribute('aria-pressed',String(i===j))
      paths[j].setAttribute('stroke',j===i?'#ea512b':'#123f43')
      paths[j].setAttribute('stroke-width',j===i?'15':'11')
    })
    select(i)
  })
}
function bindGrove(b){
  const guide=demoGuide(b)
  const book=guide||{skills:b.practice,notes:[],local:true}
  const label=guide?'2026 · 虚构摄影故事 · 预制导读':(b.year||'历年')+(b.partial?' · 部分记录':'')+' · 用词匹配'
  let selected=0
  bindTree(el('spread'),i=>{
    setAuto(false)
    selected=i
    el('pickedSkill').innerHTML=branchText(book.skills[i],i,book.skills.length)
  })
  el('branchRead').onclick=()=>openWorkbook(book,label,null,'tree',selected,true)
  el('allTree').onclick=()=>{
    if(guide){el('exit').click();choose()}
    else if(deepJob?.result?.growth)displayResult(deepJob,'tree')
    else openWorkbook(book,label,null,'tree',selected)
  }
  if(!guide&&deepJob?.result?.growth)el('allTree').textContent='看 AI 技能树'
  el('treeNotes').onclick=()=>guide?openWorkbook(book,label):startDeep('growth')
  el('aiExample').onclick=openLocalExample
}
function openLocalExample(raw=false,pane='notes',selected=0){
  // The edited draft is clearly labelled and kept separate from the real model response.
  raw=raw===true
  const data=JSON.parse(el('growthExample').textContent)
  const book=data.growth
  if(!raw){
    const edits=[
      ['想留下的，还有那几秒沉默','起初，你想录下外婆说家乡话的声音。后来，你特地问起该怎么标注她讲到渡口时的停顿。给家里人听的这份录音，连一句话在哪里停下来，都是你想留住的细节。'],
      ['一张旧船票打开了话匣子','刚开录音时，外婆说没什么好讲的。后来她翻出一张旧船票，顺着渡口的名字讲了四十分钟。下次找话题时，也许可以从她自己选的一件旧物开始。'],
      ['让讲故事的人再听一遍','你按渡口、街市和老屋给录音分了段，配上照片。外婆听完，纠正了两处地名。让讲述者重听，给了你一次核对文字和记忆的机会。'],
      ['被纠正的那一段，放在哪里','你曾为地名该写成哪个字犯难。后来，外婆纠正地名的过程本身也成了你想留下的内容。家人先听到原来的说法，还是先听到她的更正？'],
      ['试剪两个版本','挑一个地名，把外婆的更正接在原句后，再做一版，把它放到片尾。请家人分别听一遍，看哪一版更容易听懂地名，又没打断外婆讲故事的节奏。']
    ]
    book.notes.forEach((r,i)=>{[r.title,r.body]=edits[i]})
    const [place,recording]=book.skills
    place.name='地名核对'
    place.detail='你问过方言地名该用哪个字。外婆重听后纠正了两处地名，记录里没说你最终怎样标注。'
    place.reuse='下次先保存发音，再把暂定写法读给讲述者听，把还不能确认的字留空。'
    recording.name='录音分段'
    recording.detail='你把外婆的录音按渡口、街市和老屋分段，给每一段配了照片。'
    recording.reuse='整理下一段访谈时，先找出地点的变化，再为每个地点配一张照片。'
  }
  book.example=raw?'raw':'checked'
  openWorkbook(book,'虚构访谈 · 预制样例 · '+data.counts.user+' 条本人发言 · '+(raw?'模型原稿，保留误读和错字':'演示校订版，文字已按原话改写'),null,pane,selected)
}
function previewGrove(){
  if(!reading)el('demo').click()
  const n=scenes.findIndex(s=>s[0]==='skills')
  if(n>=0)goScene(n)
}
el('tryTree').onclick=previewGrove

function openWorkbook(book,label,state=null,pane='notes',selected=0,reveal=false){
  setAuto(false)
  const notes=book.notes||[],skills=book.skills
  let activeNote=pane==='notes'?selected:0,activeBranch=pane==='tree'?selected:0
  const hint=book.local?'按你每条发言开头约 1,500 个字符中的动作和对象匹配。探索表示提到过，练习表示有第一人称尝试的线索。可能误判。'
    :book.guide?'虚构示例，按摄影故事预先撰写。可在技能树页面另看一份家庭访谈示例。'
    :'AI 可能误读提问、计划和他人的行为。请对照原话核实，尤其是对行动和能力的判断。'
  showNote('我的成长手记',`<div class="workbook">
    ${small(label)}
    ${book.example?action('switchDraft',book.example==='raw'?'回到校订版':'对照模型原稿','plain'):''}
    <div class="bookTabs" role="group" aria-label="阅读内容">
      ${notes.length?action('notesTab','成长手记'):''}${action('treeTab','个人技能树')}
    </div>
    <div id="bookPages"></div>
    <div class="bookTail">
      ${small(hint+' 手记和原文不会出现在分享图或短片里。')}
      ${state?action('openJournal','查阅 '+num(state.result.journal.length)+' 条逐批笔记','deepLink'):''}
      <label class="includeQuote" ${book.manual?'hidden':''}><input type="checkbox" id="withSource"> 保存时附上有日期的原话</label>
      <div class="actions">${action('keepDeep','保存私人手记','primary','save')}${state?action('againDeep','改选范围','plain'):book.local?action('startGrowth','让 AI 深读','plain'):''}</div>
    </div>
  </div>`)
  attach('switchDraft',()=>{
    const tree=el('treeTab').getAttribute('aria-pressed')==='true'
    openLocalExample(book.example!=='raw',tree?'tree':'notes',tree?activeBranch:activeNote)
  })
  const evidence=(r,opening=false)=>!r.refs?.length?'':`<details class="citations"${opening?' open':''}>
    <summary>核对 ${r.refs.length} 条原话</summary>${r.refs.map(src=>small(src.date+'　·　对话 '+src.chat+'　本人发言节选')+quote(src.excerpt)).join('')}</details>`
  const editText=(r,branch)=>{
    if(!state&&!book.example&&!book.manual)return
    const target=el('bookEntry')
    target.insertAdjacentHTML('beforeend','<div class="editTools">'+action('editPage','校订这一页','plain')+(r.original?small('本页已校订')+action('restorePage','还原原稿','plain'):'')+'</div>')
    const refresh=()=>drawBook(branch?'tree':'notes')
    attach('restorePage',()=>{Object.assign(r,r.original);delete r.original;refresh()})
    el('editPage').onclick=()=>{
      const fields=branch?[['name','技能名',9],['detail','线索',320],['reuse','下次用法',320]]:[['title','标题',36],['body','手记',600]]
      target.innerHTML='<div class="editFields">'+fields.map(([k,label,max])=>'<label>'+label+'<textarea autocomplete="off" spellcheck="false" id="edit-'+k+'" maxlength="'+max+'" rows="'+(max<40?1:4)+'">'+txt(r[k])+'</textarea></label>').join('')+
        small('只在本页保留，关闭年报或重新载入示例会清空。可保存手记下载修改后的内容。')+
        '<div class="actions">'+action('applyEdit','确认修改','primary')+action('discardEdit','取消','plain')+'</div></div>'+evidence(r,true)
      el('discardEdit').onclick=refresh
      el('applyEdit').onclick=()=>{
        const changes={}
        for(const [k] of fields){
          const input=el('edit-'+k)
          if(!input.value.trim()){input.focus();return}
          changes[k]=input.value.trim()
        }
        r.original||=Object.fromEntries(fields.map(([k])=>[k,r[k]]))
        Object.assign(r,changes)
        refresh()
        el('editPage').focus({preventScroll:true})
      }
      el('edit-'+fields[0][0]).focus()
    }
  }
  const chooseBranch=(i,open=false)=>{
    activeBranch=i
    const r=skills[i]
    el('bookEntry').innerHTML=`<span>${r.kind?txt(r.kind):'技能线索'}　${pad(i+1)} / ${pad(skills.length)}</span>
      <h3>${txt(r.name)}</h3>${para(r.detail)}
      ${book.local?small('匹配到 '+num(r.count)+' 条发言 · '+num(r.chats)+' 段对话 · '+num(r.days)+' 天'):''}
      <div class="tryNext"><b>下次可以这样用</b>${para(r.reuse)}</div>${evidence(r,open)}`
    editText(r,true)
  }
  const chooseNote=i=>{
    activeNote=i
    const r=notes[i]
    el('bookEntry').innerHTML=`<span>${readLenses[i]}　${pad(i+1)} / ${pad(notes.length)}</span>
      <h3>${txt(r.title)}</h3>${para(r.body)}${evidence(r)}
      <button id="nextReading" class="plain">${i===notes.length-1?'去看技能树':'下一页 · '+readLenses[i+1]} →</button>`
    el('nextReading').onclick=()=>{
      if(i+1<notes.length){chooseNote(i+1);el('nextReading').focus({preventScroll:true})}
      else{drawBook('tree');el('treeTab').focus()}
    }
    el('bookPages').querySelectorAll('[data-note]').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
    editText(r,false)
  }
  const drawBook=(mode,open=false)=>{
    const tree=mode==='tree'||!notes.length
    if(notes.length)el('notesTab').setAttribute('aria-pressed',String(!tree))
    el('treeTab').setAttribute('aria-pressed',String(tree))
    const pages=el('bookPages')
    pages.className=tree?'treeSpread':'noteSpread'
    pages.innerHTML=(tree?treePicture(skills,activeBranch):`<nav aria-label="手记章节">${notes.map((n,i)=>`<button data-note="${i}"><span>${pad(i+1)}</span>${readLenses[i]}</button>`).join('')}</nav>`)+
      '<article aria-live="polite" id="bookEntry"></article>'
    if(tree){
      bindTree(pages,i=>chooseBranch(i))
      chooseBranch(activeBranch,open)
    }else{
      pages.querySelectorAll('[data-note]').forEach((btn,i)=>btn.onclick=()=>chooseNote(i))
      chooseNote(activeNote)
    }
  }
  drawBook(pane,reveal)
  attach('notesTab',()=>drawBook('notes'))
  el('treeTab').onclick=()=>drawBook('tree')
  attach('openJournal',()=>showJournal(state))
  attach('againDeep',changeDeep)
  attach('startGrowth',()=>startDeep('growth'))
  el('keepDeep').onclick=()=>{
    const lines=['回声录 · 私人成长手记',label,hint,...([...notes,...skills].some(r=>r.original)?['包含你在页面内校订的文字。']:[]),'']
    function appendRefs(r){
      if(el('withSource').checked)for(const s of r.refs)lines.push(s.date+'　对话 '+s.chat+'　'+s.excerpt)
      lines.push('')
    }
    notes.forEach((r,i)=>{lines.push(readLenses[i]+' · '+r.title,r.body);appendRefs(r)})
    lines.push('个人技能树','')
    skills.forEach(r=>{lines.push(r.name+(r.kind?' · '+r.kind:''),r.detail,'下次可以这样用',r.reuse);appendRefs(r)})
    save(new Blob(['\ufeff',lines.join('\n')],{type:'text/plain;charset=utf-8'}),'回声录-私人成长手记.txt')
  }
}
const echoTerms=['说声谢谢','再改一版','追问依据']
const echoCues=['谢谢、多谢、感谢、辛苦了或 thanks 等','修改、调整、再具体、重写或 revise 等','核对、依据、为什么、原理或 why 等']
function echoPage(b){
  const color=['#ff96c0','#ffdf4a','#84f4d2']
  const sky=copies(90,i=>disc(40+(i*292.3)%662,45+(i*191.1)%503,1+i%3,i%3?'#fffcec80':'#fffbd5'))
  const lines=[[[125,256],[168,122],[259,162],[316,102],[374,192],[291,285],[125,256]],[[353,361],[483,268],[535,342],[645,278],[615,413],[507,435]],[[83,397],[160,484],[264,431],[322,515],[415,474]]]
  const constellations=lines.map((pts,i)=>`<polyline points="${pts.join(' ')}" stroke="${color[i]}" stroke-width="3" opacity=".75"/>${pts.map(([x,y],j)=>disc(x,y,j%2?17:28,color[i]+'23')+sparks(x,y,j%2?11:24,color[i])).join('')}`).join('')
  const drawing=svg(`${sky}${constellations}
    <g transform="translate(530 130) rotate(16)"><path d="M0 -89A91 91 0 1 0 85 26Q-15 47 0 -89" fill="${paper}"/>
      <path d="M-49 4Q-40 17 -30 4M-29 32Q-19 43 -3 32" stroke="${ink}" stroke-width="6" stroke-linecap="round"/></g>
    ${sparks(572,91,25)}${sparks(643,120,11,paper)}${plane(241,313,.59,22)}
    <path d="M20 599Q268 481 419 592Q588 470 724 551Q552 719 20 599Z" fill="#4850b4"/>
    <path d="M38 605Q252 558 436 589Q538 605 700 568Q512 747 38 605Z" fill="#0f1959"/>
    <g transform="translate(514 538)"><path d="M-61 76L0 0L59 76M0 0V90" stroke="${paper}" stroke-width="9"/>
    <g transform="rotate(29)">${block(-83,-30,149,50,8,red)}${block(-98,-38,28,65,6,gold)}${block(64,-20,39,28,5,paper)}${disc(0,1,15,gold)}</g></g>`)
  const list=b.echoes.map((item,i)=>item.count?`<button data-echo="${i}"><svg aria-hidden="true" viewBox="0 0 80 80">${sparks(40,40,27,color[i])}</svg>${echoTerms[i]}<b>${num(item.count)} 条</b> <span>↗</span></button>`:'').join('')
  return ['你的几句口头语，<br>连成了星座。',para('有人习惯道谢，有人总想再改一版。点开一颗星，看看你当时怎么说。')+'<div class="echoStars">'+list+'</div>'+small('按短消息中的关键词计数，一条可命中多类。'),drawing]
}
function bindEcho(b){
  el('spread').querySelectorAll('[data-echo]').forEach(btn=>btn.onclick=()=>{
    const i=+btn.dataset.echo,v=b.echoes[i]
    showNote(echoTerms[i],small('最早匹配的一条 · '+dateTime(v.ts))+quote(v.text)+para('共 '+num(v.count)+' 条发言出现了'+echoCues[i]+'。')+small('统计不超过 200 个字符的本人发言，略过部分成对引号内的内容。词语可能出现在别的语境里。'))
  })
}


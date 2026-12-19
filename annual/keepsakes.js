// Each extra chapter is enabled only when the current selection has enough evidence.
const contents=[
  ['first','第一句话','cobalt'],
  ['days','对话日历','mint',b=>b.days>=2],
  ['quiz','猜猜时间','night',b=>!b.pasted&&b.total>=5&&b.hours.filter(Boolean).length>1],
  ['film','时光胶片','film',b=>b.frames.length>1&&b.total>=5],
  ['beat','一周唱片','beat',b=>b.total>=7&&b.weekly.filter(Boolean).length>=3],
  ['book','写成一本书','apricot',b=>b.chars>=400],
  ['phrase','你的口头禅','violet',b=>b.phrases.length>0],
  ['topics','常聊的话题','butter',b=>b.topics.length>0],
  ['recurring','反复出现的词','leaf',b=>!!b.recurring],
  ['eras','时间剪影','pine',b=>b.periods.length>1],
  ['shift','提问的变化','lilac',b=>!!b.shift],
  ['echo','说话的温度','nocturne',b=>b.echoes.filter(x=>x.count>=2).length>=2],
  ['compare','跨年对照','compare',()=>Object.keys(reading.reports).length>=3&&reading.reports[0].total>=10],
  ['dive','对话潜水艇','ocean',b=>b.chats>=3&&b.depths.filter(g=>g.chats).length>=2],
  ['long','最长的对话','rose',b=>b.longest.count>1],
  ['return','久别重逢','dusk',b=>!!b.returned],
  ['capsule','时光扭蛋机','capsule',b=>b.cards.length>=3],
  ['medals','年度徽章','medals',b=>earnedBadges(b).length>=2],
  ['skills','个人技能树','grove',b=>b.practice.length>0],
  ['letter','给你的回信','cobalt'],
  ['future','写给未来','sky'],
  ['share','年度邮票','cream']
]
const artText=(x,y,size,str,color=ink,weight=800)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="'+color+'" font-weight="'+weight+'">'+txt(str)+'</text>'
const block=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
function bookArt(pages){
  const count=num(pages)
  return svg('<g transform="rotate(9 370 340)">'+block(174,89,413,537,24,ink)+block(160,65,413,545,21,paper)+
    [579,587,595].map(y=>'<path d="M203 '+y+'h353" stroke="#dab897" stroke-width="3"/>').join('')+
    '<path d="M371 541h55v118l-27-24-28 24Z" fill="'+red+'"/>'+block(146,48,433,524,21,blue)+
    '<path d="M201 48v524" stroke="#072990" stroke-width="12"/><path d="M223 48v524" stroke="#6484ff" stroke-width="3"/>'+
    block(261,125,275,293,6,paper)+artText(399,194,30,'我的提问集')+
    artText(399,322,Math.min(129,376/count.length),count,red,900)+artText(399,377,28,'页稿纸')+
    artText(398,513,24,'回 声 录',paper,600)+'</g>'+sun(551,475,86,12)+sparks(114,149,27,red)+sparks(90,198,10,blue)+sparks(652,332,32,blue))
}
function tapeArt(n){
  const reel=x=>'<g transform="translate('+x+' 334)"><g class="spin"><circle r="51" fill="'+paper+'"/><circle r="29" fill="'+ink+'"/>'+
    Array.from({length:6},(_,i)=>'<rect x="-5" y="-34" width="10" height="14" fill="'+paper+'" transform="rotate('+i*60+')"/>').join('')+'</g></g>'
  return svg('<g transform="rotate(-9 370 340)">'+block(56,152,644,408,34,'#241153')+block(43,135,644,402,34,gold)+
    block(83,170,564,268,17,paper)+block(83,254,564,152,0,'#ff7753')+
    artText(137,226,40,'A')+artText(368,225,31,'把这句话再放一遍',ink,650)+
    block(148,271,442,126,63,ink)+block(281,309,171,50,9,'#8f73cd')+
    reel(218)+reel(516)+'<path d="M161 536L195 458H532L572 536Z" fill="#ffad40"/>'+
    artText(365,516,36,'× '+num(n))+
    [[67,161],[660,161],[67,506],[660,506]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="8" fill="'+ink+'"/>').join('')+
    '</g>'+sparks(119,90,32)+sparks(637,595,25,paper)+sparks(601,622,10,gold))
}
function flowerArt(months){
  const n=Math.min(12,months), count=num(months)
  return svg('<path d="M357 360Q425 493 334 642" fill="none" stroke="#236e42" stroke-width="26"/>'+
    '<path d="M373 594Q210 638 150 512Q297 476 373 594M381 544Q484 377 645 440Q563 594 381 544" fill="#237549"/>'+
    '<g transform="translate(362 269)">'+Array.from({length:12},(_,i)=>'<g transform="rotate('+i*30+')"><ellipse class="petal" style="--i:'+i+'" cy="-151" rx="50" ry="85" fill="'+(i<n?paper:'#a9cf80')+'"/></g>').join('')+
    '<circle r="119" fill="'+gold+'"/>'+artText(0,19,Math.min(109,280/count.length),count)+artText(0,71,27,'个月')+'</g>'+
    sparks(84,354,21,blue)+sparks(635,140,30,red)+sparks(661,91,13,blue))
}
function compareArt(s){
  const bars=[s.from,s.to].map((x,i)=>{
    const height=x.rate*3.3
    const start=528-height,left=142+254*i
    return '<g>'+block(left,198,193,330,8,'#ede7dc')+
      '<g class="rise">'+block(left,start,193,height,Math.min(8,height/2),i?red:blue)+'</g>'+
      artText(left+96,171,44,x.rate+'%',i?red:blue)+artText(left+96,582,31,x.label)+'</g>'
  }).join('')
  return svg('<g transform="rotate(-3 370 340)">'+block(77,58,605,589,15,'#9681e2')+block(61,41,605,589,15,paper)+
    '<path d="M111 526H621" stroke="#d9cfc2" stroke-width="4"/>'+bars+
    artText(364,100,28,'含相关表达的消息占比',ink,600)+'</g>'+sparks(31,282,21,red)+sun(642,102,76,12))
}
function returnArt(c){
  const d=t=>{const x=new Date(t);return x.getFullYear()+'.'+pad(x.getMonth()+1)+'.'+pad(x.getDate())}
  return svg('<circle cx="378" cy="336" r="298" fill="#ee876a"/><circle cx="378" cy="336" r="242" fill="#ffb463"/><circle cx="378" cy="336" r="188" fill="'+gold+'"/>'+
    '<path d="M54 488Q210 252 464 452Q610 575 708 426V555H54" fill="#0a786a"/><path d="M75 502Q240 534 401 457Q586 341 675 492V569H75Z" fill="#12235b"/>'+
    '<path class="trail" d="M115 480C152 245 536 553 555 247" stroke="'+paper+'" stroke-dasharray="9 12" stroke-width="5"/>'+
    '<g class="fly">'+plane(503,237,.8,-21)+'</g>'+
    '<g transform="rotate(-8 210 520)">'+block(47,468,316,98,8,paper)+artText(207,534,42,d(c.before.ts))+'</g>'+
    '<g transform="rotate(7 540 524)">'+block(391,485,308,98,8,gold)+artText(545,548,42,d(c.after.ts))+'</g>'+
    sparks(102,135,25)+sparks(665,327,16,paper)+sparks(111,208,9,paper))
}
function mailboxArt(){
  return svg(block(337,420,71,237,9,ink)+block(344,432,14,224,5,'#6679ce')+
    '<path d="M142 455V271A130 130 0 0 1 272 141H479A130 130 0 0 1 609 271V455Q609 480 584 480H167Q142 480 142 455" fill="#cc392b"/>'+
    '<path d="M331 480V276A139 139 0 0 1 609 276V451Q609 480 584 480Z" fill="'+red+'"/>'+
    block(378,251,184,35,16,ink)+block(201,91,19,222,7,ink)+block(207,78,108,65,7,gold)+
    '<circle cx="210" cy="307" r="27" fill="'+paper+'"/><circle cx="210" cy="307" r="14" fill="'+ink+'"/>'+
    '<g class="floating">'+block(368,261,205,123,6,paper)+'<path d="M370 263L470 339L570 263M370 382L446 323M570 382L494 323" stroke="#c6c3cd" stroke-width="4"/>'+sun(470,330,29)+'</g>'+
    artText(470,444,31,'给 未 来 的 我',paper)+
    '<path d="M165 665Q343 555 563 665" fill="#268865"/>'+sparks(89,298,23,blue)+sparks(607,138,31,red)+sparks(645,179,14,blue))
}
function keepsakePage(b,key){
  const r=b.recurring,f=b.phrases[0],s=b.shift,g=b.returned
  switch(key){
    case 'book':{
      const pages=Math.ceil(b.chars/400)
      return ['把你的话写下来，<br>要用 '+big(pages,'页')+'。',para('你一共输入了 '+num(b.chars)+' 个字符。最长的一条，写了 '+num(b.longText.len)+' 个字符。')+
        action('longText','翻到最长的那一页','secondary','guide')+small('按每页 400 格估算，不计空白和附件。'),bookArt(pages)]
    }
    case 'phrase':return ['有句话，你说了<br>'+big(f.count,'次')+'。',para('在 '+num(f.chats)+' 段不同的对话里，你都用过这句短话。还记得是哪一句吗？')+
      action('say','揭晓我的口头禅','primary','play')+small('只比较短消息全文，忽略大小写和常见句末标点。'),tapeArt(f.count)]
    case 'recurring':return ['有个词，陪了你<br>'+big(r.months,'个月')+'。',para('翻过 '+num(r.count)+' 段对话，都能在标题或开场里找到它。')+
      action('repeat','揭开这个词','primary','mail')+small('按出现过的自然月累计，月份可以不连续。'),flowerArt(r.months)]
    case 'shift':return ['后来，你'+(s.delta>0?'更常':'更少')+'<br>'+s.name+'了。',para('从'+s.from.label+'到'+s.to.label+'，含这类表达的消息占比'+(s.delta>0?'上升':'下降')+'了 '+Math.abs(s.delta)+' 个百分点。')+
      action('contrast','对照两段记录')+small('取首尾两个活跃阶段。用词变化按关键词估算。'),compareArt(s)]
    case 'return':return ['隔了 '+big(g.gap,'天')+'，<br>你又接着聊了。',para('同一段对话，上一次停在 '+dayText(g.before.ts)+'。你在 '+dayText(g.after.ts)+' 又发来一条消息。')+
      action('backAgain','把两句话放在一起','primary','mail')+small('按同一对话中相邻两次发言的日期差计算。'),returnArt(g)]
    case 'future':return ['下一封信，<br>留给未来的你。',para('有哪个问题，你想给自己一年的时间去回答？')+
      action('write','写给明年的我','primary','mail')+small('只保存到你的设备，不会定时发送或出现在分享图里。'),mailboxArt()]
  }
}
function showNote(title,html){
  dialog(title,html)
  modal.classList.add('private')
}
function compose(){
  const now=new Date(),next=now.getFullYear()+1
  showNote('写给 '+next+' 年的我',para('亲爱的我，')+
    '<textarea id="note" maxlength="600" rows="7" spellcheck="false" autocomplete="off" aria-label="给未来自己的信" placeholder="今天还有一件事，我很想知道一年后的答案……"></textarea>'+
    '<small>关闭后不留草稿。请先下载，自己保管这封信。</small>'+
    '<button class="primary" id="sealBtn" disabled>'+icon('save')+'保存这封信</button>')
  const note=el('note'), submit=el('sealBtn')
  note.focus()
  note.oninput=()=>{submit.disabled=!note.value.trim()}
  submit.onclick=()=>{
    if(!note.value.trim())return
    const content='给 '+next+' 年的我\n\n亲爱的我，\n\n'+note.value.trim()+'\n\n写于 '+dayText(+now)+'\n'
    save(new Blob(['\ufeff',content],{type:'text/plain;charset=utf-8'}),'给'+next+'年的我.txt')
    note.value=''
    showNote('信已封好',para('已请求浏览器下载「给'+next+'年的我.txt」。你可以把它放在明年会翻开的文件夹里。')+action('doneNote','继续阅读','primary','next'))
    el('doneNote').onclick=cancel
  }
}
function bindKeepsakes(b){
  attach('longText',()=>showNote('写得最长的一次',small(dateTime(b.longText.ts)+'　'+num(b.longText.len)+' 个字符')+quote(b.longText.text)+small('最多展示开头 168 个字符。')))
  attach('say',()=>showNote('你常说的短句',b.phrases.map(f=>'<h3>'+txt(f.phrase)+'</h3>'+para(num(f.count)+' 次，出现在 '+num(f.chats)+' 段对话中。')+small(dayText(f.from)+' 至 '+dayText(f.to))).join('')+
    small('仅比较含文字的 2 至 28 字符单行消息。至少出现三次，且来自两段不同对话。最多列出前三句。')))
  attach('repeat',()=>{
    const r=b.recurring
    showNote('原来是「'+r.word+'」',para('这个词在 '+r.months+' 个自然月的 '+num(r.count)+' 段对话里出现过。')+
      [r.first,r.last].map((x,i)=>'<h3>'+(i?'最近一次':'最早一次')+'</h3>'+small(dateTime(x.ts))+(x.title!==x.text?para(x.title||'未命名对话'):'')+quote(x.text)).join('')+
      small('统计标题和本时间范围内开场消息的前 70 个字符，按对话首次发言月份归组。每段对话只计一次，按覆盖月份数、对话数排序。'))
  })
  attach('contrast',()=>{
    const s=b.shift
    showNote('「'+s.name+'」的变化',[s.from,s.to].map(x=>'<h3>'+x.label+'　'+x.rate+'%</h3>'+para(num(x.total)+' 条消息里有 '+num(x.n)+' 条出现了相关表达。')+(x.n?small(dateTime(x.ts))+quote(x.text):'')).join('')+
      small('选取首尾两个活跃季度或年份，各至少有 5 条用户消息。五类问法中，两期合计至少匹配 3 条且占比差距最大的类别会出现。'))
  })
  attach('backAgain',()=>{
    const g=b.returned
    showNote('相隔 '+num(g.gap)+' 天的两句话',para(g.title||'未命名对话')+small(dateTime(g.before.ts))+quote(g.before.text)+small(dateTime(g.after.ts))+quote(g.after.text)+small('比较的是这段对话里的两次相邻发言。中间的日子里，你可能在其他对话里继续聊天。'))
  })
  attach('write',compose)
  attach('directory',()=>{
    dialog('翻到哪一幕？','<div class="showTools">'+reelButton('tocReel')+action('tocPoster','年度长图','secondary','save')+action('tocMovie','年度短片','secondary')+'</div><div class="toc">'+chapters.map((ch,i)=>'<button data-go="'+i+'" '+(i===index?'aria-current="step"':'')+'><span>'+pad(i+1)+'</span>'+ch+'</button>').join('')+'</div>'+
      small('根据当前时间范围的记录自动选择章节。样本不足的章节会跳过。'))
    attach('tocReel',startReel)
    attach('tocPoster',()=>posterDialog(b))
    attach('tocMovie',()=>movieDialog(b))
    el('dialogBody').querySelectorAll('[data-go]').forEach(btn=>btn.onclick=()=>{cancel();goScene(Number(btn.dataset.go))})
  })
}

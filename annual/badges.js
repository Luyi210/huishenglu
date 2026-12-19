// Calendar keys are local calendar dates encoded as UTC day numbers.
function earnedBadges(b) {
  const badges=[]
  const date=day=>{
    const d=new Date(day*86400000)
    return (b.year?'':d.getUTCFullYear()+' 年 ')+(d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日'
  }
  let running=0,previous=-2,firstWeek,hundredth,amount=0,quarters=0,year
  const seasons=[]
  for(const [key,count] of Object.entries(b.calendar)){
    const day=Number(key),d=new Date(day*86400000)
    amount+=count
    if(amount>=100&&hundredth===undefined)hundredth=day
    running=day===previous+1?running+1:1
    if(running===7&&firstWeek===undefined)firstWeek=day
    previous=day
    if(year!==d.getUTCFullYear()){year=d.getUTCFullYear();quarters=0}
    if(quarters!==15){
      quarters|=1<<Math.floor(d.getUTCMonth()/3)
      if(quarters===15)seasons.push(year)
    }
  }
  if(hundredth!==undefined)badges.push({
    key:'air',name:'百封来信',rule:'累计发出 100 条消息',
    line:date(hundredth)+'，你寄出了第 100 条消息。',
    detail:(b.year?'这一年':'这些年')+'，你一共发出了 '+num(b.total)+' 条消息。'
  })
  if(firstWeek!==undefined)badges.push({
    key:'week',name:'七日相约',rule:'连续 7 天都有发言',
    line:'从 '+date(firstWeek-6)+'到 '+date(firstWeek)+'，你每天都来了。',
    detail:'最长的一次，你连续聊了 '+num(b.streak)+' 天。'
  })
  if(b.nights>=5)badges.push({
    key:'moon',name:'月下写信',rule:'在 00:00–04:59 累计发出至少 5 条消息',
    line:'有 '+num(b.nights)+' 条消息，是你在凌晨写下的。',
    detail:'时钟走过午夜，你还有话想说。'
  })
  if(b.longest.count>=10)badges.push({
    key:'dive',name:'深潜长谈',rule:'在同一段对话里发出至少 10 条消息',
    line:'有一段对话，你写了 '+num(b.longest.count)+' 条消息。',
    detail:'这段长谈从 '+dayText(b.longest.from)+'开始。'+(b.longest.days>1?'你在 '+num(b.longest.days)+' 个日子里聊起过它。':'')
  })
  if(b.chars>=10000)badges.push({
    key:'book',name:'落笔万字',rule:'累计输入至少 10,000 个非空白字符',
    line:'把这些对话装订起来，你写下的部分有 '+num(b.chars)+' 个字符。',
    detail:'按每页 400 格稿纸估算，需要 '+num(Math.ceil(b.chars/400))+' 页。'
  })
  if(seasons.length)badges.push({
    key:'bloom',name:'四季有信',rule:'同一个自然年里，四个季度都有发言',
    line:seasons[0]+' 年，从第一季度到第四季度，每一季都有你的来信。',
    detail:seasons.length>1?'这样的年份一共有 '+num(seasons.length)+' 个。':'一整年的想法，就这样攒在一起。'
  })
  return badges
}

// Each sticker has its own die-cut silhouette. The white rim is part of the SVG.
function badgeArt(key) {
  const coral='#ff7056',grass='#51dbac',purple='#a89bfc'
  const path=(d,fill,color='none',w=0)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+w+'"/>'
  const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
  const rim=d=>path(d,paper,paper,12)
  let art
  switch(key){
    case 'air':{
      const wing='M62 78Q34 78 13 54Q5 75 30 88L17 86Q20 108 40 111L29 111Q36 134 62 130Z'
      const feathers=path(wing,paper,paper,10)+path('M16 61Q34 84 67 83M25 93Q41 107 63 101M41 117Q48 122 64 117','none','#79affc',5)
      art=feathers+'<g transform="translate(200 0) scale(-1 1)">'+feathers+'</g>'+
        rim('M39 83L100 39L161 83V160H39Z')+
        path('M39 83L100 39L161 83V160H39Z','#be353d')+
        block(51,50,98,85,4,paper)+artText(100,95,42,'100',blue,900)+
        path('M39 83L100 121L161 83V160H39Z',red)+
        path('M39 155L100 112L161 155V160H39Z',coral)+
        path('M39 155L100 112L161 155','none','#ffb192',3)+
        sparks(100,130,12,gold)+sparks(43,39,9)+sparks(155,31,6,paper)
      break
    }
    case 'week':
      art=block(24,32,152,144,18,paper)+block(30,39,140,131,12,ink)+block(30,45,140,118,12,grass)+
        path('M30 83V50Q30 39 42 39H158Q170 39 170 50V83Z',blue)+
        [59,100,141].map(x=>circle(x,60,10,ink)+block(x-11,18,22,50,11,paper)+block(x-6,24,12,39,6,gold)).join('')+
        path('M77 98H122Q94 129 94 151','none',ink,14)+
        sparks(149,140,26,paper)+sparks(149,140,18,red)+sparks(57,115,9,paper)
      break
    case 'moon':{
      const disk='M100 14A86 86 0 1 1 99.99 14Z'
      art=rim(disk)+path(disk,'#6442c6')+
        path('M91 36A65 65 0 1 0 164 110A51 51 0 0 1 91 36Z',gold)+
        path('M48 76A58 58 0 0 1 70 52','none',paper,5)+
        path('M64 101Q72 113 80 101M99 113Q105 127 115 117M74 125Q79 135 89 131','none',ink,5)+
        sparks(132,66,25,paper)+sparks(163,88,8,grass)+sparks(108,34,7,grass)+
        circle(63,117,6,coral)+circle(114,134,6,coral)
      break
    }
    case 'dive':{
      const hull='M43 99L17 81V148L43 133A48 48 0 0 0 88 164H133A49 49 0 0 0 133 66H121V46H138V29H103V66H88Q55 66 43 99Z'
      art=rim(hull)+path(hull,gold)+path('M17 81V148L43 133L42 99Z',coral)+
        path('M49 134Q55 164 88 164H133Q168 164 178 134Z','#ff9539')+
        path('M103 62V29H138V46H121V62Z',coral)+
        [88,138].map(x=>circle(x,109,20,ink)+circle(x,109,14,'#6ccaff')+
          path('M'+(x-7)+' 109l7 -7','none',paper,5)).join('')+
        path('M75 80Q85 75 101 76','none',paper,5)+
        circle(56,47,12,paper)+circle(56,47,7,'#73deff')+circle(75,23,6,paper)+sparks(165,58,8,paper)
      break
    }
    case 'book':{
      const cover='M15 43Q59 32 100 56Q141 32 185 43V157Q141 145 100 170Q59 145 15 157Z'
      art=rim(cover)+path(cover,blue)+
        path('M24 30Q72 18 100 46V155Q72 129 24 138Z',paper,paper,5)+
        path('M176 30Q128 18 100 46V155Q128 129 176 138Z','#ffe2a4',paper,5)+
        path('M100 46V155','none','#dcb488',3)+
        [66,85,104].map(y=>path('M38 '+y+'q26 -3 46 8','none','#81a9fa',5)).join('')+
        path('M125 32Q137 27 152 27V97L138 84L125 97Z',red)+
        sparks(150,125,18,blue)+sparks(122,112,7,red)
      break
    }
    case 'bloom':{
      const petals=[grass,gold,coral,purple]
      art=petals.map((_,i)=>'<g transform="rotate('+i*90+' 100 100)">'+circle(100,55,45,paper)+'</g>').join('')+
        petals.map((c,i)=>'<g transform="rotate('+i*90+' 100 100)">'+circle(100,55,39,c)+sparks(100,41,9,paper)+'</g>').join('')+
        circle(100,100,40,paper)+circle(100,100,35,gold)+circle(88,95,4,ink)+circle(112,95,4,ink)+
        path('M86 108Q100 126 114 108','none',ink,5)
      break
    }
  }
  return svg(art,'0 0 200 200')
}

function badgesPage(b) {
  const list=earnedBadges(b)
  const badges=list.map(({key,name},i)=>
    '<button type="button" data-badge="'+i+'" aria-haspopup="dialog" style="--badge-index:'+i+'">'+
    badgeArt(key)+'<span>'+name+'</span></button>').join('')
  return [(b.year?'这一年':'这些年')+'，你攒下了<br>'+big(list.length,'枚徽章。'),
    para(list[0].line)+small('点开一枚徽章，看看它是怎么得来的。'),
    '<div class="badgeSet" data-count="'+list.length+'">'+badges+'</div>']
}

function bindBadges(b) {
  const set=el('spread').querySelector('.badgeSet')
  if(!set)return
  const list=earnedBadges(b)
  function openBadge(i,turnPage=false){
    const {name,key,line,detail,rule}=list[i]
    dialog(name,'<div class="badgeDetail">'+badgeArt(key)+para(line+detail)+
      small('获得条件　'+rule+'。')+action('nextBadge','下一枚　'+(i+1)+' / '+list.length,'secondary','next')+'</div>')
    el('nextBadge').setAttribute('aria-label',name+'，第 '+(i+1)+' 枚，共 '+list.length+' 枚。查看下一枚')
    attach('nextBadge',()=>openBadge((i+1)%list.length,true))
    if(turnPage)el('nextBadge').focus()
  }
  set.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>openBadge(i))
}

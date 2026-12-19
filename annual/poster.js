// Offline souvenir. Draw only counters, a year and the app's fixed style labels.
// No message samples, titles or extracted terms enter the exported bitmap.
function annualPoster(b,demo){
  const page=document.createElement('canvas')
  const W=page.width=1080,H=page.height=2440
  const g=page.getContext('2d',{alpha:false})
  const cream='#fff9e4',navy='#10235c',azure='#194ad8',scarlet='#ed4727',lemon='#ffdf42'
  const tau=2*Math.PI
  const place=(x,y,degrees,scale,draw)=>{
    g.save()
    g.translate(x,y)
    g.rotate(degrees*tau/360)
    g.scale(scale,scale)
    draw()
    g.restore()
  }
  const path=(d,color,width=0)=>{
    const p=new Path2D(d)
    if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke(p)}
    else {g.fillStyle=color;g.fill(p)}
  }
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const oval=(x,y,rx,ry,c)=>{
    g.fillStyle=c
    g.beginPath()
    g.ellipse(x,y,rx,ry,0,0,tau)
    g.fill()
  }
  const text=(s,x,y,size,c,max=930,weight=750,align='center')=>{
    g.textAlign=align
    g.font=weight+' '+size+'px "Avenir Next","PingFang SC","Microsoft YaHei",system-ui,sans-serif'
    g.fillStyle=c
    g.fillText(s,x,y,max)
  }
  const star=(x,y,r,c=lemon)=>place(x,y,0,r/30,()=>{
    path('M0 -38Q3 -4 30 0Q3 4 0 38Q-3 4 -30 0Q-3 -4 0 -38',c)
  })
  const cloud=(x,y,s)=>place(x,y,0,s,()=>{
    path('M0 0Q5 -25 38 -27C50 -71 116 -95 146 -44C173 -66 217 -51 217 -18Q260 -17 283 0Z','#86b9ff')
    path('M19 -5C36 -31 64 -20 71 -33Q103 -91 148 -31Q176 -57 199 -30Q165 -34 155 -6Z','#cce5ff')
  })
  const stampLines=()=>{
    for(let i=0;i<3;i++)place(0,i*16-16,0,1,()=>path('M-200 0Q-167 -18 -130 0T-64 0',navy,4))
    for(const r of [56,66]){
      g.beginPath()
      g.arc(0,0,r,0,tau)
      g.strokeStyle=navy
      g.lineWidth=4
      g.stroke()
    }
    path('M-50 -21H50M-50 21H50',navy,3)
    text(b.year||'历年',0,12,32,navy,86)
    star(0,-38,8,navy)
    star(0,38,8,navy)
  }
  g.lineCap='round'
  g.lineJoin='round'
  box(0,0,W,H,cream)

  // A postage-stamp sky and a little sun delivering the year's letters.
  box(0,0,W,1000,azure)
  place(71,55,0,1.65,()=>{
    path('M5 36L7 28C-2 9 21 -2 33 10C45 22 33 43 15 35Z',cream,3.1)
    path('M13 23Q22 3 30 20Q33 26 27 29Q19 33 17 24Q17 20 21 19Q25 18 25 23',cream,2.7)
  })
  text('回声录',160,105,42,cream,150,800,'left')
  text(b.year?'我和 ChatGPT 的 '+b.year:'我和 ChatGPT 的这些年',1003,104,41,cream,550,650,'right')
  if(demo||b.partial===true)text([demo?'虚构示例':'',b.partial===true?'部分记录':''].filter(Boolean).join(' · '),310,102,30,lemon,145,650,'left')
  const persona=personality(b)
  text(persona.title,543,294,141,'#102c9c',890,900)
  text(persona.title,540,284,141,lemon,890,900)
  text(persona.line,540,365,37,cream,935,600)
  cloud(-54,553,1.08)
  cloud(821,505,.77)
  cloud(838,708,1.24)
  g.setLineDash([14,16])
  path('M-20 608C5 726 297 771 256 630C231 545 89 679 219 744Q310 787 483 698',cream,5)
  g.setLineDash([])
  star(258,473,22)
  star(292,441,9,cream)
  star(768,521,27)
  star(905,600,12,cream)
  // The scarf, smile and peaked postal cap.
  place(501,565,-10,.96,()=>{
    path('M3 94C-125 -4 -111 90 -248 -43L-236 16L-281 31C-133 115 -107 50 -59 114Z',scarlet)
    path('M-205 -2L-187 65L-168 70L-183 12ZM-169 19L-154 73L-142 74L-156 26Z',lemon)
    const rays=Array.from({length:32},(_,i)=>{
      const r=i%2?105:136
      return (i?'L':'M')+r*Math.cos(i*tau/32)+' '+r*Math.sin(i*tau/32)
    }).join('')+'Z'
    path(rays,cream,14)
    path(rays,lemon)
    oval(-16,-11,9,19,navy)
    oval(40,-11,9,19,navy)
    oval(-54,18,18,11,'#ff874e')
    oval(76,18,18,11,'#ff874e')
    path('M-22 19Q9 70 47 17',navy,9)
    place(-20,-86,-5,.9,()=>{
      path('M-85 16C-174 -66 -57 -92 45 -66Q158 -42 97 18Z',cream)
      path('M-88 -4H97V19H-88Z',scarlet)
      path('M-56 19H114Q153 24 109 40Q19 58 -56 19Z',navy)
      oval(28,-13,24,24,lemon)
      path('M11 -23H45V-3H11Z',navy)
      path('M12 -22L28 -10L44 -22',lemon,3)
    })
  })
  // Distinct folded faces keep the silhouette readable on a small phone.
  path('M247 666L892 556L360 745Z','#d0e4ff')
  path('M360 745L892 556L423 897Z','#789cf2')
  path('M423 897L463 755L892 556Z','#acccff')
  path('M404 777L892 556L570 872Z','#fffef5')
  path('M405 778L892 556L442 799Z','#e7edfa')
  place(574,760,-18,.51,stampLines)
  star(733,821,21,cream)
  star(768,784,9)
  // Coastal hills and the striped light at the end of the flight.
  path('M0 829Q172 747 388 904Q672 1051 1080 783V1001H0Z','#80ccb3')
  path('M0 789Q225 830 545 993H0Z','#2fa37a')
  place(866,845,6,1,()=>{
    path('M-50 19L-28 -127H28L51 19Z',cream)
    path('M-35 -86H35L40 -52H-40ZM-45 -14H46L51 19H-50Z',scarlet)
    box(-26,-157,52,35,navy)
    box(-16,-151,32,25,lemon)
    box(-43,-128,86,9,navy)
    path('M-42 -156L0 -188L42 -156Z',scarlet)
  })
  path('M1080 853Q866 758 551 987H1080Z','#096758')
  path('M720 928Q903 925 869 833Q968 883 837 960Z','#ffd474')
  path('M0 860Q179 890 360 983H0Z','#095554')
  path('M0 978Q259 876 553 944Q777 996 1080 898V1010H0Z',cream)
  // The letter itself. Format the units separately from the counters.
  const dates=num(b.days)
  g.font='900 170px "Avenir Next",system-ui,sans-serif'
  const dw=Math.min(364,g.measureText(dates).width),center=359
  text('有',center-dw/2-58,1141,60,navy,69)
  text(dates,center,1143,170,azure,dw,900)
  text('天，你来聊了聊。',center+dw/2+20,1141,54,navy,453,750,'left')
  const concise=n=>n<1000000?num(n):n<1e8?(n/1e4).toFixed(1)+'万':(n/1e8).toFixed(1)+'亿'
  const stats=[[b.chats,'对话数'],[b.total,'你发出的消息'],[b.chars,'输入字符数']]
  stats.forEach(([n,label],i)=>{
    const x=223+i*317
    text(concise(n),x,1293,81,navy,281,850)
    text(label+(n>=1000000?'（约）':''),x,1357,36,navy,270,550)
  })
  for(const x of [381,699])box(x,1227,3,127,'#d9d4c0')
  g.setLineDash([8,16])
  path('M92 1425H988','#8c98b5',4)
  g.setLineDash([])

  // Calendar keys represent local dates encoded as UTC day numbers.
  const months=Array(12).fill(0)
  for(const [day,n] of Object.entries(b.calendar)){
    months[new Date(day*86400000).getUTCMonth()]+=n
  }
  const high=Math.max(...months)
  text(b.year?'每个月的来信':'历年同月的来信',85,1533,55,navy,443,850,'left')
  const busiest=months.filter(n=>n===high).length===1?(months.indexOf(high)+1)+' 月':'单月最高'
  text(busiest+(b.year?'发出':'共')+' '+num(high)+' 条',990,1531,39,scarlet,445,700,'right')
  months.forEach((n,i)=>{
    const x=122+76*i,h=221*n/high,c=n===high?scarlet:azure
    box(x-26,1818-h,52,h,c)
    if(h>=23)path('M'+(x-26)+' '+(1818-h)+'l26 17 26 -17',cream,4)
    else if(!n)box(x-21,1814,42,4,'#c8c3b3')
    text(i+1,x,1870,33,n===high?scarlet:navy,70,750)
  })
  text('月',999,1868,27,navy,40,550)

  box(0,1945,W,H-1945,navy)
  for(let x=0;x<W;x+=40)oval(x+20,1945,20,17,navy)
  star(947,2034,22)
  star(985,2004,9,cream)
  if(b.pasted===true){
    const date=new Date(b.peak.day*86400000),event=peakDayText(b.peak.day)
    place(278,2185,-6,1,()=>{
      box(-160,-161,320,310,cream)
      box(-160,-161,320,92,scarlet)
      for(const x of [-101,101])box(x-8,-190,16,57,lemon)
      text((date.getUTCMonth()+1)+' 月',0,-96,53,cream)
      text(date.getUTCDate(),0,102,168,azure,284,900)
    })
    text('单日发言最高纪录',551,2070,40,cream,362,700,'left')
    text(num(b.peak.count)+' 条消息',547,2186,75,lemon,470,850,'left')
    text(event,551,2266,39,cream,457,550,'left')
    page.setAttribute('aria-description',event+'，单日最多发出 '+num(b.peak.count)+' 条消息。')
  }else{
    // Twenty-four ticks starting at midnight. Highlight all tied peaks.
    const peak=Math.max(...b.hours),hour=b.hours.indexOf(peak)
    const tied=b.hours.filter(n=>n===peak).length>1
    place(278,2185,0,1,()=>{
      b.hours.forEach((n,i)=>place(0,0,15*i,1,()=>{
        path('M0 -92V-'+(97+62*n/peak),n===peak?lemon:n?'#9bbdff':'#536798',17)
      }))
      text(pad(hour),0,27,83,lemon,160,850)
      for(let i=0;i<4;i++)text(pad(i*6),203*Math.sin(i*tau/4),10-203*Math.cos(i*tau/4),29,cream,65,650)
    })
    text('发言最多的时段'+(tied?'之一':''),551,2070,40,cream,362,700,'left')
    text(pad(hour)+':00 – '+pad(hour)+':59',547,2186,75,lemon,470,850,'left')
    text('这个小时，共 '+num(peak)+' 条消息',551,2266,36,cream,457,550,'left')
  }
  text('写给爱提问的你',551,2371,37,'#aac9ff',421,650,'left')
  for(let x=0;x<W;x+=40)oval(x+20,0,11,11,cream)
  return page
}

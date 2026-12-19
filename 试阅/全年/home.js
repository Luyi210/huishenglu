
let bookmark=null,lastTop=0
function resumeMenu(){
  window.scrollTo(0,lastTop)
  ;(bookmark||el('demo')).focus({preventScroll:true})
}
function launchMenu(){
  const b=exampleReport().reports[2026]
  el('frameArt').innerHTML=filmArt(b,loudestFrame(b)).replaceAll('filmWindow','menuPhoto')
  el('introSummary').innerHTML=`这一年，你有 <b>${num(b.days)}</b> 天和 ChatGPT 聊天。<br>共 <b>${num(b.chats)}</b> 段对话，发出 <b>${num(b.total)}</b> 条消息。`
  const catalogue=[
    ['days','对话日历',`最长连续聊了 ${b.streak} 天`,null,'#ffe582','M6 3v4m12-4v4M3 9h18M4 5h16v16H4zM8 13h2m4 0h2m-8 4h2'],
    ['compare','跨年对照','从 2023 年翻到 2026 年',null,'#c9deff','M5 20V9h5v11M14 20V4h5v16M2 20h20'],
    ['skills','个人技能树','6 项线索，核对原话',null,'#abe7b9','M12 21v-8M12 18Q2 18 3 8Q12 8 12 18ZM12 13Q11 3 21 3Q21 13 12 13Z'],
    ['skills','五节成长手记','《一扇窗，拍了两次》','treeNotes','#fed0bc','M12 7Q8 4 2 5v14q6-1 10 2q4-3 10-2V5q-6-1-10 2v14'],
    ['long','最长的对话',`为摄影集发了 ${b.longest.count} 条`,'long','#ffdd62','M4 4h16v13H9l-5 4zM8 9h8M8 13h5'],
    ['letter','年度回信','从提问到扉页寄语','privateBtn','#ffb3b0','M2 5h20v14H2zM2 6l10 8L22 6'],
    ['share','年度长图','预览并保存高清 PNG','posterBtn','#c7c5ff','M6 2h12v20H6zM9 6h6m-6 4h3m-3 7 2-2 2 2 2-3'],
    ['share','年度短片','播放 18 秒动画，选配音乐','movieBtn','#a3e3ee','M2 5h14v14H2zM16 11l6-4v10l-6-4zM7 9l4 3-4 3z']
  ]
  const begin=(btn,key,detail)=>{
    bookmark=btn;lastTop=window.scrollY
    openStory(exampleReport(),true)
    if(key)goScene(scenes.findIndex(s=>s[0]===key))
    if(detail)el(detail).click()
  }
  el('demo').onclick=()=>begin(el('demo'))
  for(const [key,title,detail,button,fill,shape] of catalogue){
    const btn=document.createElement('button')
    btn.innerHTML=`<i style="background:${fill}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shape}"/></svg></i><span><strong>${title}</strong><small>${detail}</small></span>`
    btn.dataset.sample=button||key
    btn.onclick=()=>begin(btn,key,button)
    el('choices').append(btn)
  }
}
launchMenu()


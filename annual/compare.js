// The annual calendar already stores local dates encoded as UTC day numbers.
// Trim both series to the intersection of the observed month/day ranges.
// Keep missing portions of the timeline blank, including a lone leap day.
function compareDateRanges(a,b) {
  const dates=r=>Object.entries(r.calendar).map(([idx,count])=>{
    const d=new Date(Number(idx)*86400000)
    return {md:100*(d.getUTCMonth()+1)+d.getUTCDate(),count}
  }).sort((x,y)=>x.md-y.md)
  const left=dates(a),right=dates(b)
  const bounds=rows=>[rows[0].md,rows.at(-1).md]
  const common=[Math.max(left[0].md,right[0].md),Math.min(left.at(-1).md,right.at(-1).md)]
  const skipLeap=[a,b].some(r=>new Date(Date.UTC(r.year,1,29)).getUTCMonth()!==1)
  if(skipLeap&&common[0]===229)common[0]=301
  if(skipLeap&&common[1]===229)common[1]=228
  const included=x=>x.md>=common[0]&&x.md<=common[1]&&(!skipLeap||x.md!==229)
  // No evidence on one side? Show two separate timelines, never a growth rate.
  const overlap=left.some(included)&&right.some(included)
  function tally(rows,year){
    const [start,end]=overlap?common:bounds(rows)
    const months=Array.from({length:12},(_,i)=>start>100*(i+1)+31||end<100*(i+1)+1?null:{days:0,total:0})
    const result={year,days:0,total:0,months,start,end}
    for(const x of rows) {
      if(overlap&&!included(x))continue
      const m=months[Math.floor(x.md/100)-1]
      result.days++;m.days++
      result.total+=x.count;m.total+=x.count
    }
    return result
  }
  return {overlap,skipLeap:overlap&&skipLeap&&common[0]<229&&common[1]>229&&[left,right].some(series=>series.some(x=>x.md===229)),before:tally(left,a.year),after:tally(right,b.year)}
}
const comparison=(()=>{
  const monthDay=md=>Math.floor(md/100)+' 月 '+md%100+' 日'
  const range=x=>monthDay(x.start)+(x.start===x.end?'':' 至 '+monthDay(x.end))
  const unit=key=>key==='days'?'天':'条'
  function subject(pair,key){
    const {before:a,after:b}=pair
    if(!pair.overlap)return '两年的来信，<br>日期恰好错开。'
    const diff=b[key]-a[key]
    if(!diff)return '隔了 '+(b.year-a.year)+' 年，<br>'+(key==='days'?'天数':'消息数')+'刚好一样。'
    const verb=key==='days'?'聊':'发'
    return '把两年叠起来，<br>'+(diff>0?'多':'少')+verb+'了 '+big(Math.abs(diff),unit(key))+'。'
  }
  function summary(pair,key){
    const {before:a,after:b}=pair
    const amount=x=>num(x[key])+' '+unit(key)
    if(!pair.overlap)return a.year+' 年记录了 '+amount(a)+'，'+b.year+' 年记录了 '+amount(b)+'。两边缺少同期记录，分开看看各自的轨迹。'
    const message=a[key]===b[key]?
      (key==='days'?'两年你都来了 ':'两年你都发了 ')+amount(a):
      (key==='days'?'你来聊天的天数':'你发出的消息数')+'从 '+amount(a)+' 变成了 '+amount(b)
    return '同看 '+range(a)+'，'+message+'。'+(pair.skipLeap?'对照时跳过了闰日。':'')
  }
  function setup(b){
    const reports=reading.reports
    const years=Object.keys(reports).map(Number).filter(y=>y>0).sort((a,b)=>a-b)
    const i=b.year?Math.max(1,years.indexOf(b.year)):years.length-1
    return {years,pair:compareDateRanges(reports[years[i-1]],reports[years[i]])}
  }
  function monthValue(series,m,key) {
    const entry=series.months[m-1]
    return !entry?'—':entry.days?num(entry[key])+' '+unit(key):'无记录'
  }
  const routeX=m=>64+54*(m-1)
  function postcard(pair,key) {
    const groups=[pair.before,pair.after]
    const peak=Math.max(1,...groups.flatMap(group=>group.months.map(m=>m?.[key]||0)))
    const roof=key==='days'?31:Math.ceil(peak/10)*10
    const x=i=>routeX(i+1)
    const y=n=>396-n*210/roof
    const color=[blue,'#d94b28']
    const rangeText=artText(24,y(0),22,'0','#335777',700)+artText(Math.max(52,10+num(roof).length*8),y(roof)-17,22,num(roof),'#335777',700)
    const lines=groups.map((series,j)=>{
      const shade=color[j]
      let pen=false,commands='',dots=''
      series.months.forEach((month,i)=>{
        if(!month){pen=false;return}
        const height=y(month[key])
        commands+=(pen?'L':'M')+x(i)+' '+height
        pen=true
        dots+=j?`<path d="M${x(i)} ${height-10}l10 10-10 10-10-10Z" fill="${shade}" stroke="${paper}" stroke-width="2"/>`:
          `<circle cx="${x(i)}" cy="${height}" r="10" fill="${paper}" stroke="${shade}" stroke-width="5"/>`
      })
      return `<path class="cmpRoute" pathLength="1" d="${commands}" fill="none" stroke="${shade}" stroke-width="${j?6:8}"/>${dots}`
    }).join('')
    const cloud=(x,y,s)=>`<path fill="white" opacity=".85" transform="translate(${x} ${y}) scale(${s})" d="M0 36Q6 16 33 23C40 -16 104 -17 110 24Q135 15 148 36Z"/>`
    return svg(`<defs><clipPath id="cmpCut">${block(0,0,722,474,12,paper)}</clipPath></defs>
      <g clip-path="url(#cmpCut)">
       ${block(0,0,722,474,0,'#cceaff')}${cloud(133,105,.9)}${cloud(482,32,1.35)}
       <path d="M0 72H722V474H0Z" fill="#e2f6ff" opacity=".3"/>
       <path d="M0 345Q100 298 200 345T459 344T722 285V476H0Z" fill="#b5e1c9"/>
       <path d="M0 350Q206 396 320 365T722 362V474H0Z" fill="#8acfb5"/>
       <path fill="${paper}" d="M0 398H722V474H0Z"/>
       <path stroke="#396882" opacity=".42" stroke-width="2" stroke-dasharray="6 10" d="M40 290H686M40 186H686"/>
       ${rangeText}
       <path d="M-14 113C51 117 119 35 190 51C295 76 221 157 187 110C136 32 309 128 413 72" stroke="${blue}" stroke-dasharray="9 12" stroke-width="3.5"/>
       <g class="cmpFlight">${plane(390,74,1.01,-3)}</g>
       ${sun(631,100,69,8)}${sparks(545,107,15,paper)}${sparks(83,48,17,paper)}
       <g id="cmpPointer">${block(-22,171,44,239,19,'#ffe37b')}${block(-25,409,50,51,13,ink)}</g>
       ${lines}
       <g data-months>${copies(12,i=>`<text x="${x(i)}" y="445" font-size="29" text-anchor="middle" font-weight="800" fill="${ink}">${i+1}</text>`)}</g>
      </g>`,'0 0 722 474')
  }
  function defaultMonth(pair,key){
    const score=(_,i)=>{
      const n=pair.after.months[i]?.[key]||0, p=pair.before.months[i]?.[key]||0
      if(!n&&!p)return -1
      return pair.overlap?Math.abs(n-p):Math.max(n,p)
    }
    const scores=pair.after.months.map(score)
    return scores.indexOf(Math.max(...scores))+1
  }
  function detail(pair){
    const {before:a,after:b}=pair
    const reports=[reading.reports[a.year],reading.reports[b.year]]
    const names=Array.from(new Set(reports.flatMap(r=>r.styles.map(s=>s.name))))
    const table=names.map(name=>{
      const rates=reports.map(r=>{
        const count=r.styles.find(s=>s.name===name)?.count||0
        const pct=count/r.total*100
        return {count,pct,label:count>0&&pct<.1?'不足 0.1%':num(Math.round(pct*10)/10)+'%'}
      })
      return {diff:Math.abs(rates[1].pct-rates[0].pct),
        row:'<tr><th scope="row">'+txt(name)+'</th>'+rates.map(x=>'<td>'+x.label+'<br><span>'+num(x.count)+' 条</span></td>').join('')+'</tr>'}
    }).sort((l,r)=>r.diff-l.diff)
    const body=table.length?
      '<table class="cmpCounts"><thead><tr><th scope="col">提问方式</th>'+reports.map(r=>'<th scope="col">'+r.year+' 年</th>').join('')+'</tr></thead><tbody>'+table.map(x=>x.row).join('')+'</tbody></table>'+
      small('按关键词匹配，每条消息可计入多种问法。按占比变化从大到小排列。'):
      para('这些消息没有匹配到预设的五类问法。')
    const dates=reports.map(r=>para(span(r)+'，共发出 '+num(r.total)+' 条消息。')).join('')
    const note=pair.overlap?
      '航线只画两年首尾发言之间重叠的月日范围，'+range(a)+'。'+(pair.skipLeap?'为对齐日期，已略过单独出现的闰日。':''):
      '两边缺少同期消息，航线只展示各自记录。'
    dialog('两年里，你怎么问？',para('这里按各年所有用户消息计算问法占比。'+a.year+' 年有 '+num(reports[0].total)+' 条，'+b.year+' 年有 '+num(reports[1].total)+' 条。')+body+
      '<h3>记录覆盖范围</h3>'+dates+small(note+'横轴为月份，短横线表示该月超出统计范围。发言为空只说明导入文件中没有记录。'))
  }
  function page(b){
    const {years,pair}=setup(b)
    const yearField=(id,label,v)=>years.length===2?'<strong>'+v+' 年</strong>':`<label class="year"><select id="${id}" aria-label="${label}">${years.map(y=>`<option value="${y}"${v===y?' selected':''}>${y} 年</option>`).join('')}</select>${icon('down')}</label>`
    const body=`<div class="cmpYears">${yearField('cmpA','较早的年份',pair.before.year)}${icon('next')}${yearField('cmpB','较晚的年份',pair.after.year)}</div>
      <p id="cmpSummary" aria-live="polite">${txt(summary(pair,'days'))}</p>
      <div class="cmpSwitch" role="group" aria-label="选择对比指标">
        <button data-cmp="days" aria-pressed="true">活跃天数</button><button data-cmp="total" aria-pressed="false">消息数</button>
      </div>
      <button id="cmpStyle" class="plain" aria-haspopup="dialog">${icon('guide')}对照两年的提问方式</button>`
    const figure=`<div class="cmpCard">
      <div class="cmpGraph">
        <div id="cmpPost">${postcard(pair,'days')}</div>
        <input type="range" aria-label="选中月份" min="1" max="12" step="1" id="cmpMonth">
      </div>
      <div class="cmpCaption">
        <button id="cmpPrev" aria-label="上一个月">${icon('back')}</button>
        <div id="cmpTip" aria-live="polite"></div>
        <button id="cmpNext" aria-label="下一个月">${icon('next')}</button>
      </div>
    </div>`
    return [subject(pair,'days'),body,figure]
  }
  function bind(b){
    const slider=el('cmpMonth')
    if(!slider)return
    let {pair}=setup(b),key='days'
    const buttons=el('spread').querySelectorAll('[data-cmp]')
    function move(m){
      slider.value=m
      el('cmpPointer').setAttribute('transform','translate('+routeX(m)+' 0)')
      el('cmpPost').querySelectorAll('[data-months] text').forEach((t,i)=>t.setAttribute('fill',i===m-1?paper:ink))
      const groups=[pair.before,pair.after]
      const values=groups.map(group=>group.year+' 年 '+monthValue(group,m,key))
      slider.setAttribute('aria-valuetext',m+' 月，'+values.join('，'))
      el('cmpTip').innerHTML=`<strong>${m} 月</strong>${groups.map(group=>`<span>${group.year}<b>${monthValue(group,m,key)}</b></span>`).join('')}`
    }
    function refresh(){
      setAuto(false)
      el('spread').querySelector('h2').innerHTML=subject(pair,key)
      el('cmpSummary').textContent=summary(pair,key)
      el('cmpPost').innerHTML=postcard(pair,key)
      buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(key===btn.dataset.cmp)))
      move(defaultMonth(pair,key))
    }
    function changeYear(){
      const [a,b]=[Number(el('cmpA').value),Number(el('cmpB').value)].sort((x,y)=>x-y)
      if(a!==b)pair=compareDateRanges(reading.reports[a],reading.reports[b])
      el('cmpA').value=pair.before.year
      el('cmpB').value=pair.after.year
      refresh()
    }
    function syncYears(){
      if(!el('cmpA'))return
      for(const [id,other] of [['cmpA','cmpB'],['cmpB','cmpA']]){
        const node=el(id)
        for(const o of node.options)o.disabled=o.value===el(other).value
        node.onchange=()=>{changeYear();syncYears()}
        node.onpointerdown=()=>setAuto(false)
        node.onkeydown=()=>setAuto(false)
      }
    }
    syncYears()
    buttons.forEach(btn=>btn.onclick=()=>{key=btn.dataset.cmp;refresh()})
    slider.oninput=()=>{setAuto(false);move(Number(slider.value))}
    slider.onpointerdown=()=>setAuto(false)
    slider.ontouchstart=slider.ontouchend=e=>e.stopPropagation()
    el('cmpPrev').onclick=()=>{setAuto(false);move((Number(slider.value)+10)%12+1)}
    el('cmpNext').onclick=()=>{setAuto(false);move(Number(slider.value)%12+1)}
    el('cmpStyle').onclick=()=>detail(pair)
    move(defaultMonth(pair,key))
  }
  return {page,bind}
})()
function comparePage(b){return comparison.page(b)}
function bindCompare(b){comparison.bind(b)}

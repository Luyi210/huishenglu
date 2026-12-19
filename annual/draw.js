const blue='#1743ce',red='#f95536',ink='#111f57',paper='#fffae8',gold='#ffdf4a'
const svg=(s,box='0 0 740 680')=>'<svg class="artwork" viewBox="'+box+'" fill="none" stroke="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+s+'</svg>'
function sparks(x,y,r,color=gold){
  return '<path transform="translate('+x+' '+y+') scale('+r/30+')" fill="'+color+'" d="M0 -37Q3 -3 30 0Q4 4 0 37Q-4 4 -30 0Q-4 -5 0 -37"/>'
}
function sun(x,y,r,tilt=-10,c=gold){
  const pts=Array.from({length:32},(_,i)=>{
    const radius=i%2?82:102
    return radius*Math.cos(i*Math.PI/16)+','+radius*Math.sin(i*Math.PI/16)
  }).join(' ')
  return '<g transform="translate('+x+' '+y+') scale('+r/100+') rotate('+tilt+')"><polygon points="'+pts+'" fill="'+c+'" stroke="'+paper+'" stroke-width="7"/><g fill="'+ink+'"><ellipse cx="-20" cy="-14" rx="6.8" ry="15"/><ellipse cx="19" cy="-14" rx="6.8" ry="15"/></g><path d="M-33 13Q-9 60 32 12" fill="none" stroke="'+ink+'" stroke-width="7" stroke-linecap="round"/></g>'
}
function plane(x,y,r,deg) {
  return '<g transform="translate('+x+' '+y+') rotate('+deg+') scale('+r+')"><path fill="#95bafb" d="M0 0L145 -44L-9 18Z"/><path fill="#dce6ff" d="M-9 18L145 -44L24 40Z"/><path fill="#fffdf4" d="M-39 -30L145 -44L-3 -1Z"/><path fill="#fff" d="M10 12L145 -44L51 70Z"/><path fill="#92a3e2" d="M-9 18L10 12L25 33Z"/></g>'
}
function stamp(x,y,r,deg=9){
  return '<g transform="translate('+x+' '+y+') rotate('+deg+') scale('+r+')"><rect x="-51" y="-60" width="102" height="120" fill="#fffbee" stroke="#fffbee" stroke-width="12" stroke-dasharray="6 6" stroke-linecap="butt"/><rect x="-45" y="-54" width="90" height="108" fill="#2b69db"/><circle r="24" cy="-15" fill="#ffda58"/><path d="M-45 4Q-5 -19 45 11V54H-45Z" fill="#57c28d"/><path d="M-45 30Q3 2 45 12V54H-45Z" fill="#0e7164"/><path d="M-25 54Q45 14 -8 10Q36 9 -5 54" fill="#f9e6b2"/><path d="M-34 -31l7 3 6-5M5 -38l9 4 7-5" stroke="white" stroke-width="3"/></g>'
}
function seal(x,y,s,label='2026'){
  return '<g transform="translate('+x+' '+y+') scale('+s+') rotate(-14)" fill="none" stroke="'+ink+'" stroke-width="2.7" opacity=".8"><circle r="50"/><circle r="42" stroke-dasharray="3 6"/><path d="M-38 -14h76M-38 14h76"/><text y="8" stroke="none" text-anchor="middle" font-size="23" font-weight="800" fill="'+ink+'">'+label+'</text><path d="M-51 -12c-32 20 -51 -14 -91 0M-50 0c-32 20 -51 -14 -91 0M-51 12c-32 20 -51 -14 -91 0"/></g>'
}
function cover(year=2026){
  return svg('<defs><pattern id="airstripe'+(reading?1:0)+'" width="54" height="53" patternUnits="userSpaceOnUse" patternTransform="rotate(36)"><rect width="15" height="60" fill="#1743ce"/><rect x="27" width="15" height="60" fill="#fa5c42"/></pattern></defs>'+
    '<path class="trail" d="M16 566C-110 317 241 350 115 206C43 123 6 297 90 316C240 349 346 19 536 82" stroke="#fffbe5" opacity=".7" stroke-width="3.5" stroke-dasharray="10 13"/>'+
    '<g class="fly">'+plane(565,71,.86,7)+'</g>'+
    '<g transform="rotate(-9 390 355)"><g class="floating">'+
    '<path d="M105 279L356 113Q392 88 422 112L672 279V598H105Z" fill="#092986" opacity=".4" transform="translate(5 16)"/>'+
    '<path d="M105 279L356 103Q392 78 422 102L672 279V589H105Z" fill="#ff9572"/><path d="M105 279H672L404 493Z" fill="#b83428"/>'+
    '<g class="paperlift"><rect x="159" y="144" width="474" height="390" rx="11" fill="#ffcbd6" transform="rotate(7 396 292)"/>'+
    '<g transform="rotate(3 390 330)"><rect x="146" y="130" width="479" height="403" rx="8" fill="#fff9e7"/>'+
    '<rect x="158" y="143" width="455" height="378" rx="3" stroke="url(#airstripe'+(reading?1:0)+')" stroke-width="11"/>'+
    '<g fill="'+blue+'" font-weight="850" text-anchor="middle"><text x="383" y="212" font-size="28" letter-spacing="6">年度来信</text><text x="377" y="332" font-size="145" letter-spacing="-9" font-family="Avenir Next,Arial,sans-serif">'+year+'</text></g>'+
    '<g stroke="#a6bdeb" stroke-width="3"><path d="M213 359h372M218 386H555M221 413H511"/></g></g></g>'+
    '<path fill="#ff7751" d="M105 279L396 443 672 279V578Q672 591 659 591H118Q105 591 105 578Z"/>'+
    '<path fill="#fc6344" d="M105 280L392 443 108 586Z"/>'+
    '<path fill="#e9492d" d="M106 584L368 412Q393 397 416 414L670 582V579Z"/>'+
    '<path fill="#ff5739" d="M105 579L367 423Q389 408 417 424L672 577Q672 592 659 592H118Q105 592 105 579Z"/>'+
    '<path stroke="#ffa382" d="M108 577L367 423Q389 408 417 424L670 577"/>'+
    sun(393,434,84,16)+stamp(580,496,.79,10)+seal(518,518,.65,year)+
    '</g></g>'+sparks(102,96,21)+sparks(69,119,9,paper)+sparks(669,212,26)+sparks(691,173,10,paper)+sparks(617,601,16,paper)+sparks(130,582,27)+
    '<path stroke="#fff9e7" stroke-width="7" d="M575 632l30-20m-32 2-7 27M66 387l-29-8m40-14-15-24"/>')
}
function peakDayText(day){
  const d=new Date(day*86400000)
  return d.getUTCFullYear()+' 年 '+(d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日'
}
function firstArt(b,day) {
  const dateOnly=day!==undefined||b.pasted===true
  const d=new Date(day!==undefined?day*86400000:b.first.ts)
  const datePart=part=>d[(day!==undefined?'getUTC':'get')+part]()
  return svg('<g transform="rotate(6 370 340)"><rect x="127" y="90" width="490" height="506" rx="25" fill="#ed614b" transform="rotate(-14 370 340)"/><rect x="115" y="86" width="510" height="510" rx="20" fill="#112777"/><rect x="111" y="75" width="510" height="502" rx="20" fill="'+paper+'"/><path d="M111 201V95Q111 75 134 75H601Q621 75 621 100V201Z" fill="'+red+'"/>'+
    [189,548].map(x=>'<circle cx="'+x+'" cy="117" r="24" fill="#9a3026"/><rect x="'+(x-10)+'" y="40" width="20" height="90" rx="10" fill="'+ink+'"/>').join('')+
    '<text x="365" y="161" fill="'+paper+'" font-weight="700" text-anchor="middle" font-size="48">'+datePart('FullYear')+' 年 '+(datePart('Month')+1)+' 月</text><text text-anchor="middle" x="357" y="476" font-size="313" fill="'+blue+'" font-weight="850" letter-spacing="-20">'+pad(datePart('Date'))+'</text><text x="364" y="537" font-size="36" fill="'+ink+'" text-anchor="middle" font-weight="600">星期'+'日一二三四五六'[datePart('Day')]+(dateOnly?'':'　'+pad(d.getHours())+':'+pad(d.getMinutes()))+'</text></g>'+sun(592,503,104,13)+sparks(57,180,33)+sparks(685,106,20,paper))
}
function clockArt(b,open,hour) {
  if(b.pasted===true)return open?firstArt(b,b.peak.day):svg(sun(365,339,194)+sparks(120,168,48)+sparks(579,480,43))
  const max=Math.max(...b.hours)
  let s=''
  for(let i=0;i<24;i++){
    const a=i*15
    const len=open?17+120*b.hours[i]/max:16
    s+='<g transform="rotate('+a+')"><rect x="-13" y="'+(-155-len)+'" width="26" height="'+len+'" rx="12" fill="'+(open&&max===b.hours[i]?gold:'#a6adee')+'"/>'
    if(i%3===0) s+='<text transform="translate(0 -310) rotate('+(-a)+')" font-size="27" font-weight="700" text-anchor="middle" y="9" fill="'+paper+'">'+pad(i)+'</text>'
    s+='</g>'
  }
  return svg('<g transform="translate(370 343)">'+s+'<circle r="138" fill="#24258f"/><text x="0" y="32" text-anchor="middle" font-weight="800" font-size="'+(open?83:116)+'" fill="'+gold+'">'+(open?pad(hour)+':00':'?')+'</text></g>'+sparks(93,93,26)+sparks(656,555,15)+sparks(676,530,10,paper))
}
function ticket(b) {
  const c=b.longest
  return svg('<g transform="rotate(7 370 340)"><rect x="89" y="106" width="556" height="465" rx="17" fill="#172364"/><rect x="77" y="95" width="556" height="465" rx="17" fill="'+paper+'"/><path stroke="'+ink+'" stroke-dasharray="8 13" stroke-width="4" d="M81 211H631M81 453H631"/><text x="122" y="168" fill="'+ink+'" font-size="34" font-weight="700">对话存根</text>'+
    '<text x="360" y="398" fill="'+red+'" font-weight="900" font-size="'+Math.min(220,675/num(c.count).length)+'" text-anchor="middle">'+num(c.count)+'</text><text x="349" y="433" text-anchor="middle" font-size="24" fill="'+ink+'">你在同一段对话里的发言数</text>'+
    Array.from({length:88},(_,i)=>'<rect x="'+(127+i*5.1)+'" y="484" height="49" width="'+(1+i*i%5)+'" fill="'+ink+'"/>').join('')+
    '</g>'+sun(578,167,88,18)+sparks(75,540,28,red)+sparks(667,332,21,ink))
}
function plot(b) {
  const points=Object.entries(b.calendar)
  const labels=b.year?Array.from({length:12},(_,i)=>i+1):b.periods.map(p=>Number.parseInt(p.label))
  const monthTable=labels.map(()=>Array(b.year?31:12).fill(0))
  for(const [day,n] of points){
    const d=new Date(day*86400000)
    monthTable[labels.indexOf(b.year?d.getUTCMonth()+1:d.getUTCFullYear())][b.year?d.getUTCDate()-1:d.getUTCMonth()]+=n
  }
  const max=Math.max(...monthTable.flat())
  return '<div class="map">'+labels.map((l,i)=>'<div><b>'+l+(b.year?' 月':'')+'</b>'+monthTable[i].map((n,j)=>{
    const skip=b.year&&new Date(Date.UTC(b.year,l,0)).getUTCDate()<j+1
    return '<i title="'+(skip?'':l+(b.year?' 月 '+(j+1)+' 日':' 年 '+(j+1)+' 月')+'　'+n+' 条')+'" style="--power:'+(skip?0:n ? .4+.6*Math.sqrt(n/max) : .11)+';--i:'+i+'"></i>'
  }).join('')+'</div>').join('')+'<small>每格为一'+(b.year?'天':'个月')+'，颜色越深，发言越多</small></div>'
}
function pagesArt(b) {
  return svg('<g transform="rotate(-9 370 340)"><rect x="120" y="110" width="492" height="462" rx="18" fill="#f7a29a" transform="rotate(18 350 300)"/><rect x="110" y="86" width="490" height="475" rx="14" fill="'+paper+'"/><rect x="135" y="115" width="440" height="330" fill="#78befc"/><circle cx="255" cy="248" r="77" fill="'+gold+'"/><path fill="#2268be" d="M135 285Q262 193 407 332L575 255V445H135Z"/><path fill="#03444a" d="M135 392Q251 405 387 319Q494 252 575 282V445H135Z"/><path fill="#85c65c" d="M135 400Q299 322 575 429V445H135Z"/><path d="M298 445Q603 372 395 338Q545 348 375 445" fill="#ffeac2"/>'+
    '<text x="354" y="519" text-anchor="middle" font-size="35" font-weight="700" fill="'+ink+'">'+(b.year?b.year+' 年':new Date(b.first.ts).getFullYear()+' — '+new Date(b.last.ts).getFullYear())+'　对话剪影</text>'+sun(524,158,78,10)+'</g>'+
    '<path stroke="'+paper+'" stroke-width="4" stroke-dasharray="11 17" d="M25 485Q58 215 378 152"/>'+plane(310,148,.85,-5)+sparks(82,164,32)+sparks(652,503,29,paper))
}
function shareSheet(b){
  const style=personality(b)
  const range=b.year?String(b.year):'历年'
  const mark=(isDemo?'　示例':'')+(b.partial===true?'　部分记录':'')
  const caption=range+' 对话回顾'+mark+'，'+style.title+'，活跃 '+num(b.days)+' 天，共 '+num(b.chats)+' 段对话，发送 '+num(b.total)+' 条消息。'
  const bg=[blue,'#005645','#933654','#372797'][b.days%4]
  const text=(x,y,n,s,c=paper,w=700)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="'+c+'" font-weight="'+w+'" font-size="'+n+'">'+s+'</text>'
  const stats=[[b.days,'活跃天数'],[b.chats,'对话数'],[b.total,'我的消息']].map(([n,label],i)=>
    text(174+i*188,610,Math.min(53,270/num(n).length),num(n),ink,800)+text(174+i*188,652,21,label,ink,500)).join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" class="artwork" role="img" aria-label="'+caption+'" viewBox="0 0 720 960" width="1080" height="1440" font-family="Avenir Next, PingFang SC, Microsoft YaHei, sans-serif" stroke="none">'+
    '<rect width="720" height="960" fill="'+bg+'"/>'+text(360,75,25,'回声录　·　ChatGPT '+range+' 对话回顾'+mark)+
    '<g transform="rotate(-4 360 460)"><rect x="46" y="181" width="628" height="554" rx="15" fill="'+paper+'"/>'+
    '<path d="M92 508H628" stroke="'+ink+'" stroke-width="2" stroke-dasharray="8 8"/>'+
    text(360,351,29,'我是',ink)+text(360,452,75,style.title,red,850)+stats+sun(363,195,91,7)+stamp(589,260,.83,12)+seal(532,259,.65,b.year||'回声')+'</g>'+
    '<path d="M0 613L360 797L720 613V960H0Z" fill="#ff8050"/><path d="M0 960L0 949L336 757Q360 743 383 757L720 949V960Z" fill="'+red+'"/>'+
    sparks(126,154,24)+sparks(90,120,10,paper)+sparks(621,746,23)+plane(351,830,.65,-5)+
    text(360,920,23,'写给爱提问的你',paper,600)+'</svg>'
}
async function saveSheet(b){
  const img=new Image(),url=URL.createObjectURL(new Blob([shareSheet(b)],{type:'image/svg+xml;charset=utf-8'}))
  try{
    img.src=url
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=1080;canvas.height=1440
    canvas.getContext('2d').drawImage(img,0,0,1080,1440)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!blob) throw Error()
    save(blob,'回声录-'+(b.year||'历年')+(isDemo?'-示例':'')+(b.partial===true?'-部分记录':'')+'.png')
  } catch {dialog('未能保存图片','<p>请尝试用新版桌面浏览器保存，或直接截取分享卡。</p>')}
  finally{URL.revokeObjectURL(url)}
}

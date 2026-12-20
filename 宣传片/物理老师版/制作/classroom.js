// Classroom artwork. Drawing coordinates are in 1920×1080 output pixels.
const chalkFont='"Hannotate SC","HanziPen SC","Kaiti SC","PingFang SC",sans-serif'
const school='#103F39',warm='#FFF7DD',butter='#FFDE65',ocean='#1366A0',verm='#D94E25'
let stock={}, pi=Math.PI
function noise(k){const n=Math.sin(k*127.1+21.951)*43758.5453;return n-Math.floor(n)}
function grad(x,y,X,Y,...colors){const grd=g.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>grd.addColorStop(i/(colors.length-1),c));return grd}
function radial(x,y,r,...colors){const q=g.createRadialGradient(x,y,0,x,y,r);colors.forEach((c,i)=>q.addColorStop(i/(colors.length-1),c));return q}
function cached(name,draw,w=W,h=H){
 if(!stock[name]){
  const c=document.createElement('canvas');c.width=w;c.height=h;const prev=g
  g=c.getContext('2d');g.lineCap=g.lineJoin='round';draw();g=prev;stock[name]=c
 }
 return stock[name]
}
function grain(a){
 const pixels=g.getImageData(0,0,g.canvas.width,g.canvas.height),p=pixels.data
 let u=513
 for(let j=0;j<p.length;j+=4){
    u=Math.imul(1664525,u)+1013904223|0
    const v=(u/2147483648)*a
    p[j]+=v;p[j+1]+=v;p[j+2]+=v
 }
 g.putImageData(pixels,0,0)
}
function chalkMark(x,y,w,t,c=butter){
 const v=out(t,.57);if(v<=0)return
 layer(x,y,0,1,()=>{g.beginPath();g.rect(-12,-44,12+v*(w+15),91);g.clip()
  for(let i=0;i<9;i++)line('M'+noise(i)*9+' '+(noise(i+7)*9)+'Q'+w*.42+' '+(-25-i*.92)+' '+(w-20*noise(i+2))+' '+(-9+noise(i+1)*10),c,1.5)
 })
}
function reveal(str,x,y,px,c,t,w=0,d=.46){
 const n=str.length
 if(t<=0)return
 g.font='700 '+px+'px '+chalkFont
 const widths=Array.from(str).map(ch=>g.measureText(ch).width)
 const zoom=w?Math.min(w/widths.reduce((a,b)=>a+b,0),1):1
 layer(x,y,0,1,()=>{
   g.scale(zoom,1)
   let offset=0
   Array.from(str).forEach((ch,i)=>{
    const k=out(t-i*d/n,.18)
    layer(offset,5*(1-k)+(noise(i+19)-.5)*4,(noise(i)-.5)*2,1,()=>{
     g.font='700 '+px+'px '+chalkFont;g.fillStyle=c;g.textAlign='left';g.textBaseline='alphabetic'
     g.lineWidth=px*.017;g.strokeStyle=c;g.strokeText(ch,0,0);g.fillText(ch,0,0)
    },k)
    offset+=widths[i]
   })
 })
}
function clouds(x,y,k){
 layer(x,y,0,k,()=>{
  fill('M-320 19Q-276 1-200 2Q-167 -64-114 -42C-74 -139 -14 -128 28 -98Q66 -145 120 -65Q194 -88 202 -19Q271 -23 306 23Z','#fffbdf')
  fill('M-267 28Q-207 -4-174 -5Q-141 -28-114 1Q-75 -44-48 -25 Q7 -112 83 -59Q125 -66 164 2Q193 -21 254 26Z','#ffffff97')
 })
}
function plant(x,y,k){
 layer(x,y,0,k,()=>{
  for(let j=0;j<10;j++){
   const px=-48+(j*83)%100,end=-62-82*noise(j+100),dx=180*(noise(j+32)-.54)
   line('M0 0 Q'+px+' -62 '+dx+' '+end,'#295335',4)
   layer(dx,end,53*(noise(j+99)-.5)+(dx<0?-49:49),.72+noise(j+50)*.68,()=>{
    fill('M0 11 Q-43 -40 0 -92Q40 -31 0 11',grad(0,0,20,-85,'#194830','#509442','#A4BE52'))
    line('M0 0Q1 -33 -1 -77','#BDD477AA',1.9)
   })
  }
  fill('M-78 -4H78L61 99H-60Z',grad(-78,0,78,0,'#7D3426','#C5603A','#E27F43','#FFC171'))
  rect(-86,-25,172,31,5,grad(-86,0,86,0,'#904127','#EE9352','#FFDE8D'))
  line('M-76 7H74','#6A201B75',6)
 })
}
function sky(e){
 bg(grad(0,0,0,875,...(e?['#5F6297','#F99668','#FFE792','#FFCC83']:['#4C9CD9','#ACE4FA','#D7F2F7','#FFF7BF'])))
 clouds(1643,e?353:207,.96);clouds(1967,e?217:371,.8)
 if(e)dot(1814,422,107,'#FFF8B2')
 for(let j=0;j<15;j++){
   let x=1410+noise(j+71)*560,y=550+60*noise(j),w=30+noise(j+16)*60
   rect(x,y-110,w,260,0,e?'#B76E62':'#99C4CF')
   for(let k=0;k<5;k++)rect(x+7,y-103+24*k,w-16,11,1,e?'#FFDA8C':'#F5F4D4')
 }
 for(let j=0;j<3;j++)for(let i=0;i<53;i++){
   const X=1365+noise(i+94*j)*629,Y=574+j*93+68*noise(i+133)+49*Math.sin(X*.02)
   const cs=e?[['#EFAC61','#EC8552'],['#A25034','#CD7045'],['#743C36','#A0533A']]:[['#CCE777','#87AD51'],['#99C04B','#58A263'],['#549055','#347151']]
   dot(X,Y,22+55*noise(i*5+j),cs[j][i%2])
 }
 for(let i=0;i<146;i++)ellipse(1435+noise(i+8)*520,531+noise(i+38)*281,9,5,e?'#FFD36965':'#DAF48870')
 for(const x of [1488,1753]){rect(x,-20,32,861,0,'#956137');rect(x+8,-20,28,857,0,'#FFF6D0');rect(x+36,-20,7,870,0,'#D9B381')}
 for(const y of [73,493,792]){rect(1457,y,490,26,0,'#A56D3D');rect(1457,y+5,490,24,0,'#FFF8D7');rect(1457,y+29,490,5,0,'#DBAD70')}
 rect(1450,823,500,93,0,grad(0,818,0,903,'#FCDF99','#B37135','#E2A359'))
 plant(1880,733,1.14)
}
function board(e){
 sky(e)
 rect(-12,-12,1516,915,12,grad(1484,0,1504,0,'#663A29','#D88C47','#FFDA7A'))
 rect(-12,-12,1492,898,0,grad(15,748,1427,49,...(e?['#0D3032','#154441','#315746','#728557']:['#0C3739','#0E4A43','#17584F','#367863'])))
 for(let i=0;i<480;i++){
   let x=-90+noise(i+68)*1330,y=20+815*noise(i+562)
   line('M'+x+' '+y+'q79 '+(noise(i+2)*55-19)+' 211 '+(noise(i+11)*91-46),i%3?'#E5F7D904':'#05202509',1+noise(i+6)*41)
 }
 for(let i=0;i<2488;i++)dot(noise(i+70)*1460,noise(i+2811)*879,.55+1.12*noise(i+1210),'#CCFDE136')
 fill('M817 891L1429 0H1519L1028 891Z','#ffecaa0A')
 fill('M1221 889L1482 331V891Z','#ffdd7413')
 rect(-20,861,1520,36,3,grad(0,860,0,897,'#FCDA83','#B86D33','#75391E'))
 rect(0,856,1494,7,1,'#835027')
 for(let i=0;i<4;i++)layer(560+i*84,849,noise(i)*5-1,1,()=>{
  rect(-33,-11,66,19,4,['#F6EEDA','#FFDE76','#F9A693','#FEFDF6'][i]);rect(-32,1,63,6,3,'#6C4E3F3D')
 })
 layer(973,311,-22,1,()=>{
   for(let j=0;j<3;j++)layer(0,0,60*j,1,()=>{
     g.beginPath();g.ellipse(0,0,83,28,0,0,2*pi);g.strokeStyle='#DBF2D78A';g.lineWidth=3;g.stroke()
   })
   dot(0,0,10,'#fcdd789d');dot(80,6,6,'#f9f0d599')
 },.72)
 layer(604,237,-5,.485,()=>{
   line('M0 50H540M0 -43V119M520 40l20 10-20 10M-11 -21L0 -43 12 -21','#fffabe88',3)
   line('M0 50C58 -36 77 -36 130 50S206 136 260 50S338 -36 390 50S467 136 520 50','#ffd9809a',5)
   for(let j=0;j<4;j++)line('M'+(65+j*130)+' 52v'+(j%2?1:-1)*61,'#F7EFBB70',3,[5,7])
   text('t',546,75,42,'#F7EFBBAD',500,'left',0,chalkFont)
 })
 desk(e)
 grain(6)
}
function bookCover(x,y,w,h,c,t){
 layer(x,y,0,1,()=>{
  const r=12
  rect(-w/2,0,w,h,r,'#4F2C21');rect(-w/2,0,w-2,h-4,r,c)
  rect(17-w/2,9,w-19,h-21,7,grad(0,9,0,h-8,'#BA8E59','#FFEFBB','#E4BB80'))
  for(let i=0;i<7;i++)rect(27-w/2,11+(h-26)*noise(i+34),w-38,1,1,'#AD773350')
  rect(-w/2,4,77,h-11,8,c)
  rect(-w/2+41,4,6,h-10,2,'#FFEB94');rect(-w/2+55,4,3,h-10,1,'#FFF5A5')
  rect(w/2-165,3,114,h-6,3,c);text(t,w/2-109,h*.69,h*.49,'#ffefbf',650,'center',100,chalkFont)
  fill('M-5 '+(h-14)+'l-3 69 27 -14 14 16 4 -71','#B83C29')
 })
}
function desk(e){
 rect(0,891,1920,202,0,grad(0,886,0,1100,'#D09250','#F8C07B','#E5A457','#C8823D'))
 for(let j=0;j<128;j++){
  let x=1930*noise(j+21),y=892+188*noise(j+105)
  line('M'+x+' '+y+'q122 -4 395 0',j%4?'#FBDE9B36':'#84502229',noise(j+57)*4)
 }
 fill('M1427 891H1764L1533 1080H1049Z','#FFFCBA60')
 fill('M1803 891H1920V954L1735 1080H1547Z','#FFDEA24D')
 ellipse(215,1042,406,38,'#753A2459')
 bookCover(180,953,588,86,'#173F65','物理')
 bookCover(204,880,522,76,'#AC4725','实验')
 bookCover(224,826,439,57,'#126454','备课本')
 // A tipped pencil and paper notes on the teacher's desk.
 layer(685,1020,-6,1,()=>{
   fill('M-252 -28L143 -43 310 27 -151 53Z','#BB7D47')
   fill('M-250 -33L145 -49 310 21 -151 47Z','#FFF4D1')
   for(let j=0;j<5;j++)line('M'+(-181+13*j)+' '+(-16+11*j)+'l308 -12','#7BA0AB70',1.6)
   layer(-44,2,-9,1,()=>{
     line('M-115 14H188','#99572F55',23)
     rect(-111,-10,254,22,1,'#D88112');rect(-111,-10,254,8,2,'#FFE178')
     fill('M143 -10L186 1 143 12Z','#ECB871');fill('M168 -4L186 1 168 6Z','#271E16')
     rect(-139,-10,29,22,3,'#E47A65');rect(-119,-11,27,24,2,'#9BA8AA')
   })
 })
}
function rail(){
 ellipse(1327,966,545,48,'#42261B70')
 fill('M940 899H1796L1841 954H901Z',grad(940,899,1788,964,'#142337','#395762','#547C85','#374952'))
 rect(899,951,945,35,10,grad(0,948,0,990,'#426179','#20344A','#122637'))
 rect(910,954,923,6,2,'#8BA7A2')
 for(const x of [976,1766]){
  rect(x-35,984,71,13,4,'#2E1C18')
  rect(x-16,154,32,765,7,grad(x-16,0,x+16,0,'#182A3C','#657C82','#BFDEDB','#F7FFF7','#A0B7AE','#314952'))
  rect(x-7,178,6,695,3,'#EDFFFB7D')
  rect(x-35,876,70,58,9,grad(x-35,0,x+35,0,'#142832','#314960','#537181','#192734'))
  rect(x-36,878,72,8,5,'#85A8AA')
  for(let j=0;j<7;j++)rect(x-32+10*j,895,4,30,2,'#00000043')
  rect(x-30,137,60,87,9,grad(x-30,0,x+30,0,'#081926','#2A4761','#344F5F','#102941'))
  rect(x-28,138,56,7,3,'#81ABB1')
 }
 rect(906,162,928,37,16,grad(0,162,0,201,'#43596D','#ECFFF8','#A5C5C1','#455B60','#203B4A'))
 for(const x of [976,1766,1177,1565]){
   rect(x-34,150,68,62,8,grad(x-30,0,x+28,0,'#5B351D','#D68831','#FFE28A','#D98A2B','#6E3112'))
   rect(x-31,157,62,5,1,'#FFE69B')
   dot(x,181,17,'#89502F');dot(x+1,180,14,'#EEBE76')
   line('M'+(x-8)+' 185l16 -10','#6F4028',4.6)
 }
 for(let j=0;j<73;j++)rect(1021+j*9.74,170,1.4,j%5?8:14,0,'#05142D70')
}
function bob(x,y,r,gold,angle){
 const a=gold?['#FFFCE5','#FFDF7B','#F5A32E','#D76922','#8C361B','#FF9D38']:['#FFFFFA','#DCF8FF','#88CCED','#4996BD','#224675','#5B9CBC']
 layer(x,y,angle*180/pi,r/54,()=>{
  rect(-7,-63,14,16,3,'#242F39')
  rect(-11,-57,22,9,2,gold?'#F9C67A':'#CADCE6')
  dot(0,0,54,radial(18,-20,82,...a))
  dot(19,-21,15,gold?'#fffcbe90':'#eeffff9a')
  ellipse(19,-26,10,6,'#FFFFFFC4')
  layer(35,-17,8,1,()=>rect(-2,-5,5,11,1,'#FFFFFF98'))
  line('M-44 -10Q-40 -31 -20 -41',gold?'#FFF6BF9E':'#F1FFFFBB',3)
  line('M-30 34Q-9 51 19 43',gold?'#FFAA4B99':'#A5EFFF90',2)
 })
}
const toRad=5*pi/180
function swing(t,L=1){
 // Small-angle solution including period and first anharmonic correction at a 5° release.
 const w=Math.sqrt(9.81/L)*(1-toRad*toRad/16+toRad**4/3072),p=w*Math.max(t,0)
 return toRad*(Math.cos(p)+(toRad**2/192)*(Math.cos(p)-Math.cos(3*p)))
}
function stand(t,which='question',change=0,labT=0){
 const second=which==='short',trial=which==='test'
 g.drawImage(cached('frame',rail),0,0)
 for(const [i,x] of [1177,1565].entries()){
  const L=second&&i?1-.36*change:1
  const y=226,l=502*L,a=swing(t,L),dx=l*Math.sin(a),dy=l*Math.cos(a)
  const gold=!!i&&!second
  const col=gold?'#FFCF54':'#AAF1FF'
  rect(x-14,207,28,24,5,'#142538')
  // A plumb line and a chalk arc give a fixed reference for the 5° swing.
  line('M'+x+' 235V'+(y+502+92),'#ffffff97',2.5,[8,12])
  const rr=100
  line('M'+(x-rr)+' '+(y+l-9)+'Q'+x+' '+(y+l+10)+' '+(x+rr)+' '+(y+l-9),col,2.5,[8,11])
  if(trial||second){
    const z=second?ramp(labT,1.96,2.65):out(labT-.48,.38)
    layer(x-107,y,0,1,()=>{
      line('M-11 0H10 M0 0V'+l+'m-11 0h22',warm,2.8)
      line('M11 0H78 M11 '+l+'H78','#FCF8D883',2,[5,10])
      rect(-64,l*.46-30,126,56,12,'#0D3838EE')
      text(Math.round(L*100)+' cm',0,l*.46+10,30,cream,690,'center',112)
    },z)
  }
  const bx=x+dx,by=y+dy
  line('M'+x+' '+y+'L'+bx+' '+by,'#0C27369A',6)
  line('M'+x+' '+y+'L'+bx+' '+by,'#F9E9BD',3.1)
  dot(x,y,12,'#153843');dot(x,y,7,'#F7C872')
  ellipse(x+dx*.91-13,921,second&&i?91:69,10,'#070C1E57')
  bob(bx,by,48,gold,-a)
  let tag=second?'铝球':i?'钢球 · 重':'铝球 · 轻'
  layer(x,849,-1,1,()=>{
   rect(-119,-38,240,81,13,'#10232F')
   rect(-120,-42,239,80,13,col)
   text(tag,0,13,41,'#0E3335',760,'center',209)
  })
 }
}
function motes(t,evening=false){
 g.save()
 if(evening){
   fill('M775 1060L1777 228L1920 227V390L1071 1057Z','#FFCC6312')
   rect(0,0,W,H,0,radial(1818,407,619,'#FFE58C8E','#FFAD450D','#FFF1A500'))
   rect(0,0,W,H,0,grad(0,700,1560,100,'#8E1B1A13','#CB4F160C','#FFC9480E'))
 }else{
   fill('M698 1080L1833 0H1920V37L852 1080Z','#FFFFDD0B')
   rect(0,0,W,H,0,radial(1900,66,724,'#FFFDCD7E','#FFFDC710','#FFFFDC00'))
 }
 for(let j=0;j<55;j++){
    const a=noise(j+101)
    let x=566+a*1405-13*t+14*Math.sin(j*.51+t*.8),y=985*noise(j+214)+t*(5+4*a)+12*Math.sin(j*.15+t*.93)
    g.globalAlpha=(.18+.36*a)*(.5+.5*Math.cos(j+t*.9));dot(x,y,1.7+a*2.6,'#FFF9BD')
 }
 g.restore()
}
function dateChalk(d,topic,x=109,y=264){
 const [year,m,day]=d.split('-')
 layer(x,y,-2,1,()=>{
    fill('M0 -49 L410 -48 398 -37 411 -30 402 -20 413 -9 401 -2 412 14 2 15 10 6 -3 -1 9 -12 -1 -25 6 -35Z',butter)
    text(+m+' 月 '+ +day+' 日   /   '+topic,202,-3,36,'#143A37',720,'center',370)
 })
}
function room(t,e=0,cover=false){
 const v=1+(cover?0:e?.019*(1-ramp(t,0,7.3)):.025*ramp(t,0,5))
 layer(960,540,0,v,()=>{
   g.translate(-960,-540)
   g.drawImage(cached('room'+e,()=>board(e)),0,0)
   stand(e?Math.max(0,t-2.50):t+.28,e?'short':'question',ramp(t,1.92,2.42),t)
   motes(t,e)
 })
 if(!cover){
  header('light','虚构教学对话')
  if(!e){
    dateChalk(DATA.story[0].d,'课堂提问')
    reveal('老师，',102,446,130,warm,t+.18,740,.38)
    reveal('重的摆球',102,589,142,warm,t-.18,827,.44)
    reveal('摆得更快吗？',99,744,146,butter,t-.66,801,.52)
    chalkMark(107,794,695,t-1.21)
  }else{
    dateChalk(DATA.story[4].d,'下课铃响了')
    const q=DATA.story[4].text.split('，')
    reveal(q[2]+'，',107,436,114,warm,t+.08,730,.32)
    reveal('能换根短一点的线',100,572,99,warm,t-.22,809,.68)
    reveal('再试吗？',97,743,152,butter,t-.88,675,.44)
    chalkMark(104,780,559,t-1.44)
    if(t>3.7)layer(687,714,-7,pop(t-3.7,.68),()=>{
      fill('M0 -62Q106 -70 198 -60L193 70 24 74Z','#122B2599')
      fill('M-4 -71L193 -64 189 59 16 67Z','#FFE497')
      rect(54,-85,86,29,1,'#D3DDB5D1')
      text('好啊！',104,26,63,'#123A39',730,'center',166,chalkFont)
    })
  }
 }
}
function titleCard(){
 time=1.67;g.lineJoin=g.lineCap='round'
 room(2.44,0,true)
 header('light','虚构教学对话')
 layer(113,251,-2,1,()=>{rect(0,-57,389,82,6,butter);text('2026  /  单摆实验',193,0,42,school,730,'center',355)})
 reveal('物理老师的',96,491,154,warm,2,817)
 reveal('这一年',88,730,204,butter,2,690)

 chalkMark(104,778,731,2)
}

// The demonstration is animated at real time. Ten-period stopwatch readings
// below are those recorded in the fictional April 16 lesson, not the animation.
function labBook(){
 rect(23,145,873,883,26,'#0D241FED')
 rect(12,132,873,878,24,'#AC4728')
 rect(30,126,850,866,19,'#F7D291')
 rect(29,124,850,854,17,'#FFEDC3')
 rect(28,115,850,850,17,'#FFF8E7')
 g.save();g.beginPath();g.roundRect(28,115,850,850,17);g.clip()
 for(let i=0;i<31;i++){
   rect(33+i*30,119,1.3,866,0,'#106C8021')
   rect(28,111+i*30,854,1.3,0,'#106C8021')
 }
 rect(98,110,2.6,889,1,'#C159373B')
 for(let j=0;j<13;j++){
   dot(62,179+61*j,11,'#70422A')
   rect(8,169+61*j,58,17,7,grad(0,169+61*j,0,187+61*j,'#384753','#BABCB5','#FFEDC5','#342D2A'))
 }
 fill('M766 968L880 870V968Z','#D6AA65');fill('M769 966L880 869L770 855Z','#F7E3AC')
 g.restore()
}
function tableOfTimes(t){
 // Fixed reports from this archive, validated against the original turns at capture.
 const x=[251,499,710],ys=[596,688,780]
 const rows=[['10 次往返','铝球','钢球'],['第一轮','20.1 s','20.0 s'],['换人计时','20.0 s','20.2 s']]
 layer(0,0,0,1,()=>{
    rect(140,540,680,274,13,'#FFFDF7')
    rect(140,540,680,84,12,'#153E40')
    line('M140 624H820M140 718H820M141 813H820 M383 626V814 M609 626V814','#7C9898',2.8)
    for(let r=0;r<3;r++)for(let c=0;c<3;c++){
     const v=out(t-r*.53-c*.06,.36)
     const color=r===0?[warm,'#A4EDFF',butter][c]:[school,ocean,'#A94910'][c]
     layer(x[c],ys[r]+(1-v)*13,0,1,()=>text(rows[r][c],0,0,r===0||!c?41:53,color,710,'center',211),v)
    }
    if(t>.86)layer(704,670,-6,1,()=>{g.beginPath();g.ellipse(0,0,95,43,0,0,pi*2*out(t-.86,.44));g.strokeStyle='#BB4D1F';g.lineWidth=4.3;g.stroke()})
    if(t>1.55)layer(497,761,4,1,()=>{g.beginPath();g.ellipse(0,0,95,45,0,0,pi*2*out(t-1.55,.44));g.strokeStyle='#BB4D1F';g.lineWidth=4.3;g.stroke()})
    reveal('没看出谁总是更快。',145,906,57,'#A43B1E',t-1.91,646,.4)
 },out(t,.41))
}
function lab(t){
 g.drawImage(cached('room0',()=>board(0)),0,0)
 stand(t-2,'test',0,t)
 motes(t)
 const v=out(t+.09,.53)
 layer(-290*(1-v)+3,65+(1-v)*89,-1.1-5*(1-v),.992,()=>{
   g.drawImage(cached('paperBook',labBook),0,0)
   const sw=ramp(t,1.685,2.137)
   const edge=879-786*sw
   const mask=()=>{g.beginPath();g.roundRect(29,116,849,850,16);g.clip()}
   if(sw<1)layer(0,0,0,1,()=>{
    mask()
    g.beginPath();g.rect(0,0,edge,976);g.clip()
    date(DATA.story[1].d,144,254,school)
    reveal('我差点就把',131,440,106,school,t+.10,677)
    reveal('答案告诉他们了。',128,577,88,school,t-.17,718)
    chalkMark(137,634,390,t-.66,verm)
    layer(350,790,-7,pop(t-.7,.48),()=>{
       fill('M-134 -65L366 -68 369 71 -139 61Z','#744E3D36')
       fill('M-143 -78L360 -85 362 54 -151 53Z','#FFDD64')
       rect(23,-97,141,39,1,'#E0CEAFA3')
       text('怎样才算赢？',108,9,71,school,750,'center',472,chalkFont)
    })
   })
   if(sw>0)layer(0,0,0,1,()=>{
      mask()
      g.beginPath();g.rect(edge,115,890-edge,860);g.clip()
      date(DATA.story[2].d,140,228,school)
      reveal('同样的摆长，',131,356,91,school,t-1.82,708)
      reveal('两个球几乎同步。',130,477,90,school,t-2.10,701)
      tableOfTimes(t-2.53)
   })
   if(sw>0&&sw<1){
     g.save();mask()
     const w=97*Math.sin(sw*pi),top=116,bottom=966
     rect(edge,top,w*1.38,855,0,grad(edge,0,edge+1.38*w,0,'#60482565','#AD8D5139','#FFF6D500'))
     const x=edge-w
     fill('M'+edge+' 116 Q'+(edge+22*Math.sin(sw*pi))+' 542 '+edge+' 966 L'+x+' '+(966-w*.44)+'Q'+(x-13)+' 627 '+x+' '+(116+w*.5)+'Z',grad(x,0,edge+8,0,'#BCA77B','#FDEFC7','#FFFDF1','#EBDCB0'))
     g.restore()
   }
 },v)
 header('light','虚构实验记录')
 layer(1370,1031,0,1,()=>{
   rect(-302,-42,604,67,13,'#112D34F4')
   text('初始摆角均为 5°，同时静止释放',0,2,34,'#FFF8E7',680,'center',563)
 },out(t,.57))
}

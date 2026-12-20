// 回声录 • 物理老师 — 1920 × 1080, 96 BPM
let g=document.querySelector('canvas').getContext('2d',{alpha:false,willReadFrequently:true}), I={}
let DATA,TREE,QR,ART,leaves=[],stalks=[],buds=[],time
const W=1920,H=1080,blue='#214CDC',indigo='#1741C6',ink='#102458',cream='#FFF9E8',yellow='#FFDF50',red='#FA5636',mint='#DFF6BA',pine='#0D493E'
const rootFont='"Avenir Next","PingFang SC","Microsoft YaHei",Arial,sans-serif'
const clamp=n=>Math.max(0,Math.min(1,n)), lerp=(x,y,v)=>x+(y-x)*v, s=n=>n*n*(3-2*n)
function ramp(t,a,b){return s(clamp((t-a)/(b-a)))}
function out(t,d=.6){return 1-(1-clamp(t/d))**3}
function pop(t,d=.65){if(t<=0)return 0;if(t>=d)return 1;const k=t/d-1;return 1+2.6*k*k*k+1.6*k*k}
function bg(c){g.fillStyle=c;g.fillRect(0,0,W,H)}
function layer(x,y,angle,scale,fn,opacity=1){
 if(opacity<=0||scale<=0)return
 g.save();g.globalAlpha*=Math.min(1,opacity);g.translate(x,y);g.rotate(angle*Math.PI/180);g.scale(scale,scale);fn();g.restore()
}
function line(d,c,w=3,dash=[]){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.stroke(new Path2D(d));g.setLineDash([])}
function fill(d,c){g.fillStyle=c;g.fill(new Path2D(d))}
function rect(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function ellipse(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()}
function dot(x,y,r,c){ellipse(x,y,r,r,c)}
function text(str,x,y,size,color=ink,weight=700,align='left',max=0,font=rootFont){
 g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='alphabetic';g.fillStyle=color
 if(max)g.fillText(str,x,y,max);else g.fillText(str,x,y)
}
function type(str,x,y,size,color,t,max=0){
 const v=out(t,.48)
 layer(x,y+(1-v)*46,0,1,()=>text(str,0,0,size,color,800,'left',max),v)
}
function art(key,x,y,w,angle=0){
 const img=I[key];if(!img||w<=0)return
 const h=w*img.naturalHeight/img.naturalWidth
 layer(x,y,angle,1,()=>g.drawImage(img,-w/2,-h/2,w,h))
}
function shadow(alpha=.18,d=20,b=28){g.shadowColor='rgba(15,34,80,'+alpha+')';g.shadowBlur=b;g.shadowOffsetY=d}
function clearShadow(){g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetY=0}
function glint(x,y,r,color=yellow,f=0){
 layer(x,y,9*Math.sin(time*2+f),r*(.93+.10*Math.cos(4.8*time+f))/30,()=>fill('M0 -37 Q3 -3 30 0 Q4 4 0 37 Q-4 4 -30 0 Q-4 -5 0 -37',color))
}
async function loadImg(key,src){let img=new Image();img.src=src;await img.decode();I[key]=img}
async function initFilm(d){
 ART=d.art; DATA=d.data; TREE=d.tree; QR=d.art.qr
 const jobs=[]
 function svg(key,markup,box,ratio=2){
   const [x,y,w,h]=box
   const obj='<svg xmlns="http://www.w3.org/2000/svg" font-family="Avenir Next, PingFang SC, sans-serif" width="'+Math.round(w*ratio)+'" height="'+Math.round(h*ratio)+'" viewBox="'+box.join(' ')+'" fill="none">'+markup+'</svg>'
   jobs.push(loadImg(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(obj)))
 }
 svg('sun',ART.sun,[-112,-112,224,224],3)
 svg('plane',ART.plane,[-44,-56,194,135],4)
 svg('stamp',ART.stamp,[-65,-70,130,140],3)
 svg('seal',ART.seal,[-154,-88,240,176],3)
 for(const [k,c] of [['light',cream],['dark',blue],['teal',pine]])svg(k,'<g stroke="'+c+'" stroke-linecap="round" stroke-linejoin="round">'+ART.mark+'</g>',[0,0,44,44],5)
 const parse=x=>new DOMParser().parseFromString(x,'image/svg+xml').documentElement
 const letter=parse(ART.cover), defs=letter.querySelector('defs').outerHTML
 const fld=letter.querySelector('.floating'),back=[],front=[]
 let open=false
 for(const el of fld.children){
   if(el.classList.contains('paperlift')){open=true;svg('paper',defs+el.outerHTML,[0,0,740,680],2.1)}
   else (open?front:back).push(el.outerHTML)
 }
 svg('back',back.join(''),[0,0,740,680],2.1)
 svg('front',front.join(''),[0,0,740,680],2.1)
 if(TREE){
    const tree=parse(TREE.svg), trunk=[], flowers=[], stems=[]
    const group=tree.firstElementChild
    for(const [i,el] of Array.from(group.children).entries()){
      const tr=el.getAttribute('transform')||''
      let m=tr.match(/translate\(([-.\d]+) ([-.\d]+)\)/)
      if(i<4){trunk.push(el.outerHTML);continue}
      if(i<24 && m){
        const x=+m[1],y=+m[2];svg('leaf'+i,el.outerHTML,[x-115,y-115,230,230],2);leaves.push([x,y,'leaf'+i]);continue
      }
      if(el.classList.contains('twig')){stems.push(el.outerHTML);continue}
      if(m && i<36){
        const x=+m[1],y=+m[2];svg('flower'+i,el.outerHTML,[x-90,y-90,180,180],2);buds.push([x,y,'flower'+i]);continue
      }
      flowers.push(el.outerHTML)
    }
    svg('trunk',trunk.join(''),[0,0,740,652],2.2)
    svg('stems',stems.join(''),[0,0,740,652],2.2)
    svg('flowers',flowers.join(''),[0,0,740,652],2.2)
 }
 await Promise.all(jobs)
}
function header(mode,tag='虚构对话示例'){
 const light=mode==='light',fg=light?cream:mode==='dark'?indigo:pine
 art(mode,127,93,68);text('回声录',177,108,46,fg,800)
 g.save();g.globalAlpha=.42;rect(354,71,2,40,1,fg);g.restore()
 text('ChatGPT 年度回顾',387,104,32,fg,570)
 if(tag.includes('教学')||tag.includes('实验')||tag.includes('物理')){
    rect(1574,48,268,75,12,'#153D3CE6')
 }
 text(tag,1812,104,30,fg,550,'right')
}
function underline(x,y,w,c,t){const r=out(t,.56);if(!r)return;layer(x,y,-1,r,()=>fill('M0 0Q'+(w*.52)+' -32 '+w+' -10Q'+(w*.78)+' 3 0 8Z',c))}
function letter(x,y,w,t,angle=-9){
 if(t<0)return
 const v=pop(t,.65),p=out(t-.25,.8)
 layer(x,y+10*Math.sin(2.1*t)+130*(1-v),angle+4*(1-v)+1.8*Math.sin(1.4*t),w/740*v,()=>{
   art('back',0,0,740)
   g.save();g.beginPath();g.rect(-251,-340,551,550);g.clip()
   art('paper',0,132*(1-p)-6*Math.sin(1.6*t),740)
   g.restore()
   art('front',0,0,740)
 })
}
function flight(t,x,y){
 const v=out(t,1.6)
 layer(x,y,0,1,()=>{
 g.save();g.lineDashOffset=-time*46;g.beginPath();g.rect(-10,-200,1000*v,990);g.clip()
 line('M46 633 C-121 310 382 295 185 187 C19 103 53 416 314 236 S592 -19 788 24','#bfd3ff',5,[14,18]);g.restore()
 art('plane',-100+880*v,425*(1-v)**1.3+21+13*Math.sin(time*2.4),238*pop(t,.45),-20+20*v)
 })
}
function cursor(x,y,size=1){
 layer(x,y,-10,size,()=>{
 const d='M0 0L12 72 29 54 48 83 61 74 41 46 65 42Z'
 line(d,cream,9);fill(d,ink)
 })
}
function ring(x,y,t,c){
 if(t<0||t>.6)return
 layer(x,y,0,1,()=>{g.beginPath();g.arc(0,0,12+95*out(t,.6),0,Math.PI*2);g.strokeStyle=c;g.lineWidth=6;g.stroke()},1-t/.6)
}
function slide(t,color,right=false){
 const v=ramp(t,-.33,.33)
 if(v<=0||v>=1)return
 layer(960+(right?1:-1)*((v-.5)*4800),540,-9,1,()=>rect(-1180,-960,2360,1920,44,color))
}
function iris(t,color,x=960,y=540,d=.33){
 if(Math.abs(t)>=d)return
 dot(x,y,(1-Math.abs(t)/d)**1.45*1640,color)
}
function glass(img,x,y,w,angle=0){
 const h=w*I[img].naturalHeight/I[img].naturalWidth
 layer(x,y,angle,1,()=>{
 shadow(.23,28,45);rect(-w/2-8,-h/2-8,w+16,h+16,32,cream);clearShadow()
 g.beginPath();g.roundRect(-w/2,-h/2,w,h,26);g.clip();g.drawImage(I[img],-w/2,-h/2,w,h)
 })
}

function date(d,x,y,c){
 const [yr,mm,dd]=d.split('-')
 dot(x+11,y-13,11,red)
 text(yr+' 年 '+Number(mm)+' 月 '+Number(dd)+' 日',x+38,y,38,c,650)
}
function hello(t){
 bg(blue);header('light')
 const b=t-.07
 type('物理老师的',120,417,107,cream,b,854)
 type('ChatGPT 年报',120,552,116,cream,b-.17,855)
 underline(126,608,723,yellow,b-.48)
 layer(122,740,0,1,()=>{
   text('回声录',0,0,58,yellow,800)
   text('把课堂里的提问，收进年报',222,0,44,cream,630)
 },out(t-.54,.43))
 flight(t+.15,988,202)
 letter(1385,535,895,t+.08)
 glint(1110,263,42);glint(1052,305,17,cream,1);glint(1770,378,48,yellow,3);glint(1727,903,21,cream,4)
}
function fileCard(x,y,z,t){
 layer(x,y,-7+5*ramp(t,1.1,1.6),z,()=>{
   shadow(.25,16,28)
   rect(-209,-79,418,157,28,cream);clearShadow()
   rect(-181,-50,84,98,9,blue);rect(-181,-6,84,54,8,indigo)
   text('ZIP',-139,35,32,cream,800,'center')
   for(let j=0;j<5;j++)rect(-144+(j%2)*7,-48+9*j,8,9,1,yellow)
   text('物理老师',-65,-5,43,ink,740);text('虚构记录.zip',-64,43,32,indigo,600)
   cursor(111,34,1)
 })
}
function upload(t){
 bg('#FFDF57');header('dark')
 const k=pop(t+.14,.8)
 type('拖入',125,393,112,ink,t-.03,580)
 type('聊天记录',125,534,111,ink,t-.18,562)
 type('ChatGPT 官方导出包',128,673,43,indigo,t-.4)
 layer(132,723,0,1,()=>{
    rect(0,0,243,77,41,ink)
    text('ZIP / JSON',122,53,38,cream,730,'center')
    text('本机统计',268,54,39,ink,700)
 },out(t-.52))
 const z=ramp(t,1.76,2.4)
 const x=1270+235*(1-k),y=563
 glass('home',x,y,1110+25*out(t,1.9),0)
 if(t>1.10)layer(x,y,0,1,()=>glass('drop',0,0,1110+25*out(t,1.9)),ramp(t,1.1,1.27)*(1-z))
 const e=ramp(t,.15,1.48)
 fileCard(386+882*e,951-246*ramp(e,.45,1),pop(t+.14,.48)*(1-ramp(t,1.41,1.66)),t)
 ring(1270,712,t-1.49,yellow)
 if(z>0){
   const a=1.2*(1-z)
   layer(0,0,0,1,()=>{
     bg(cream)
     header('dark')
     type('打开我的',113,388,110,ink,t-1.9)
     type('专属年报。',113,526,110,indigo,t-2.08,571)
     type(DATA.sections.length+' 幕年度故事',122,667,51,ink,t-2.32)
     type('还能导出一张年度长图。',122,744,39,ink,t-2.45,530)
     glass('library',1266+208*a,563,1108+47*ramp(t,2,4),0)
     const at=ramp(t,2.5,3.45)
     cursor(1626-766*at,814-350*at,.83)
     ring(860,464,t-3.46,red)
     if(t>3.39){const j=pop(t-3.39,.5);layer(1512,600,-6,j,()=>{shadow(.3,18,30);rect(-191,-414,382,828,9,cream);clearShadow();art('poster',0,0,368)})}
   },z)
 }
}
function growth(t){
 bg('#ECF5D6');header('teal','虚构记录 · AI 解读示例')
 type('物理老师的',108,347,100,pine,t,780)
 type('年度技能树',108,473,102,pine,t-.17,785)
 underline(106,517,506,'#FFCC38',t-.48)
 layer(119,641,-2,pop(t-.53,.55),()=>{
    rect(0,-65,272,97,17,'#093e35')
    rect(-4,-73,272,97,17,yellow)
    text(TREE.tags[0][0],132,-6,54,pine,800,'center')
 })
 layer(116,790+26*(1-out(t,1)),0,1,()=>{
   text('8 月 10 日',310,-155,40,pine,630,'left',750)
   const [p1,p2]=DATA.aug.text.replace('64',' 64 ').split('，')
   text(p1+'，',0,0,54,pine,650,'left',770)
   text(p2,0,82,55,pine,650,'left',770)
   chalkMark(49,917-790,411,t-1.42,'#EAB332')
 },out(t-.75))
 layer(777,379,-10,.88*pop(t-.21,.7),()=>{
    line('M-92 -113H92',pine,6)
    line('M-55 -109V100 M55 -109V100',pine,3,[9,12])
    for(const x of [-54,54]){
       const angle=.22*Math.cos(3.13*t)
       const a=x+199*Math.sin(angle),b=-112+199*Math.cos(angle)
       line('M'+x+' -112 L'+a+' '+b,pine,6)
       dot(a,b,26,pine);dot(a,b,20,x<0?'#58B2E6':yellow)
    }
 },.85)
 layer(922,156,0,1.26,()=>{
   g.save()
   const r=out(t+.13,.79)
   g.beginPath();g.rect(0,666*(1-r),760,670);g.clip()
   art('trunk',370,326,740);art('stems',370,326,740)
   g.restore()
   leaves.slice().reverse().forEach(([x,y,img],i)=>{
      const w=pop(t-.12-(540-y)*.0018-i*.006,.52)
      art(img,x,y,230*w,4*Math.sin(2.26*t+i))
   })
   layer(0,0,0,1,()=>art('flowers',370,326,740),out(t-.55,.46))
   buds.forEach(([x,y,k],i)=>art(k,x,y,180*pop(t-.63-.075*i,.43),6*Math.cos(time*3+i)))
   TREE.tags.forEach(([name,x,y,tilt],i)=>{
     const k=pop(t-.48-(5-i)*.146,.55)
     layer(x,y+3*Math.sin(t*3+i),tilt,k,()=>{
       const hot=i===0
       rect(-93,-37,189,80,15,hot?'#A43817':pine)
       rect(-95,-40,189,79,15,hot?'#A43817':pine)
       rect(-91,-36,181,71,12,hot?yellow:cream)
       dot(-69,0,6,hot?red:'#14704D')
       text(name,10,12,32,ink,760,'center',140)
     })
   })
 })
}
function deep(t){
 bg('#153F41');header('light','虚构记录 · AI 解读示例')
 const d=DATA.story[3],z=out(t,.57)
 date(d.d,109,265,yellow)
 type('我擦掉了教案里的结论。',108,381,54,cream,t+.01,683)
 const q=d.text.split('：')[1]
 reveal(q.slice(0,3),100,536,111,cream,t-.28,661)
 reveal(q.slice(3),100,688,125,yellow,t-.57,670)
 chalkMark(100,731,572,t-1.07,yellow)
 layer(113,841,0,1,()=>{
   text('用自己的 ChatGPT 账号登录，',0,0,41,cream,610)
   text('生成六部分深读报告。',0,60,41,cream,610)
   text('确认后发送所选文字，使用账号额度。',0,138,30,'#C8E9DA',500)
 },out(t-.65,.65))
 glass('book',1341+235*(1-z),605,856+24*ramp(t,.3,4),0)
 glint(806,203,24,yellow)
}
function qrcode(x,y,pitch){
 const n=QR.length,side=(n+8)*pitch
 rect(x,y,side,side,23,'#fff')
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(QR[j][i]){
    g.fillStyle='#071737';g.fillRect(x+(i+4)*pitch,y+(j+4)*pitch,pitch,pitch)
 }
}
function endcard(t){
 bg(blue)
 flight(t+.4,912,172)
 letter(1377,520,881,t+.31)
 layer(1548,721,-6,pop(t-.54,.6),()=>art('seal',0,0,313))
 glint(1070,249,37,yellow,2);glint(1020,298,17,cream,1);glint(1766,376,41,yellow)
 layer(138,232,0,1,()=>{
   art('light',66,-4,151)
   text('回声录',176,42,119,cream,800)
 },out(t+.15,.52))
 type('翻开你的 ChatGPT 年报',142,430,70,cream,t+.04,859)
 underline(146,476,807,yellow,t-.25)
 const v=out(t-.1,.49)
 layer(0,0,0,1,()=>{
   qrcode(146,595,9)
   text('扫码下载，查看指南',525,681,49,cream,750)
   text('Windows   /   Mac   /   网页版',525,765,36,'#DCE9FF',620)
   text('luyi210.github.io/huishenglu/',525,867,34,yellow,660)
 },v)
}
function drawFilm(t){
 time=t;g.imageSmoothingQuality='high';g.lineCap='round';g.lineJoin='round'
 if(t<5)room(t,0)
 else if(t<7.5)hello(t-5)
 else if(t<12.5)upload(t-7.5)
 else if(t<15)newCount(t-12.5)
 else if(t<22.5)lab(t-15)
 else if(t<27.5)growth(t-22.5)
 else if(t<32.5)deep(t-27.5)
 else if(t<40)room(t-32.5,1)
 else endcard(t-40)
 slide(t-5,blue);slide(t-7.5,cream,true)
 iris(t-12.5,blue,908,505,.33)
 slide(t-15,'#F8EAC7',true)
 slide(t-22.5,'#FFC951')
 slide(t-27.5,'#ffffff',true)
 slide(t-32.5,'#F8EAC7')
 iris(t-40,blue,1422,571,.38)
}
function newCount(t){
 bg(blue);header('light')
 type('这一年，我和 ChatGPT',121,300,78,cream,t+.06,1103)
 const ns=[DATA.days,DATA.chats,DATA.total]
 for(const [i,name] of ['个活跃日','段对话','条本人发言'].entries()){
  const n=Math.round(ns[i]*out(t-.03-i*.095,.86+.04*i))
  const v=out(t-i*.095,.37)
  layer([350,898,1506][i],610+(1-v)*60,0,1,()=>{
     text(String(n),0,0,234,i===2?yellow:cream,850,'center',525)
     text(name,0,99,56,cream,680,'center')
  },v)
 }
 const f=DATA.frames.map(v=>v.total),peak=Math.max(...f)
 let base=981
 for(let i=0;i<12;i++){
   const h=132*f[i]/peak*out(t-.07-i*.056,.55)
   const x=121+142*i
   rect(x,base-h,109,h,2,f[i]===peak?yellow:'#78acff')
   if(h>36)line('M'+(x+2)+' '+(base-h+5)+'l52 33 54 -33',blue,6)
 }
 glint(1592,258,39,yellow);glint(1650,211,20,cream,1);glint(1516,194,15,cream)
}

// Procedural backgrounds for the desktop annual movie.
// The renderer has no access to account state or conversation content.
// Its only inputs are the context, scene, time and normalized film position.
function cinemaWorld(ctx,theme,seconds,progress){
  // Allocate scene resources lazily, so importing a chat never starts a renderer.
  if (!cinemaWorld.paint) cinemaWorld.paint = createCinemaWorldPainter()
  cinemaWorld.paint(ctx,theme,seconds,progress)
}

function createCinemaWorldPainter(){
let g
const W=1920,H=1080,pi=Math.PI
const red='#FA5636',cream='#FFF9E8',ink='#102458'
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
// 云端邮差 • Original 480 × 270 game art drawn on a 4 px grid, with continuous camera movement.
const gameCanvas=document.createElement('canvas')
gameCanvas.width=480;gameCanvas.height=270
let pg=gameCanvas.getContext('2d',{alpha:false})
const TT='#15214e',milk='#fffce0',tang='#ff873b',amber='#ffda42'
function pix(x,y,w,h,c){pg.fillStyle=c;pg.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function pd(x,y,r,c){
  for(let i=-Math.floor(r);i<=Math.floor(r);i++){
    const dx=Math.round(Math.sqrt(Math.max(0,r*r-i*i)))
    pix(x-dx,y+i,2*dx+1,1,c)
  }
}
function rnd(x){let n=Math.sin(x*421+162.513)*2584.97;return n-Math.floor(n)}
function obj(x,y,z,draw){pg.save();pg.translate(Math.round(x),Math.round(y));pg.scale(z,z);draw();pg.restore()}
function glitter(x,y,n,col=milk){
 n=Math.max(1,Math.round(n));pix(x-n,y,2*n+1,1,col);pix(x,y-n,1,2*n+1,col)
 if(n>2)pix(x-1,y-1,3,3,col)
}
// Rasterize the repeating shapes only once at native pixel resolution.
const tiles=new Map()
function tile(key,x,y,w,h,draw) {
  let img=tiles.get(key)
  if(!img){
    img=document.createElement('canvas');img.width=w;img.height=h
    const dest=pg
    try{pg=img.getContext('2d');draw()}finally{pg=dest}
    tiles.set(key,img)
  }
  pg.drawImage(img,Math.round(x),Math.round(y))
}
function cloud(x,y,sz,c,c2,flip){
 tile(c+c2+sz+flip,x-140,y-95,280,123,()=>cloudShape(140,95,sz,c,c2,flip))
}
function cloudShape(x,y,sz,c,c2,flip){
 obj(x,y,sz,()=>{
   if(flip)pg.scale(-1,1)
   const puffs=[[-36,-5,7],[-26,-8,10],[-12,-15,15],[3,-23,20],[20,-15,12],[31,-8,10],[41,-4,6]]
   for(let i=0;i<2;i++){
     const col=i?c:c2
     for(const [a,b,r] of puffs)pd(a-(i?4:0),b-(i?4:0),r,col)
     pix(-53,i?-7:-2,108,4,col)
   }
   pix(-64,3,42,2,c);pix(25,7,22,1,c);pix(-15,3,75,2,c2);pix(69,0,7,2,c2)
 })
}
const themes=[
 ['#123fc1','#479cf9','#95effb','#fff6cb','#d0f6ff','#95cff8','#7baeea','#4b7fc1','#468cc1'],
 ['#412289','#9c51ca','#ff957d','#ffe192','#ffe0a5','#f39698','#bb78ae','#8258a4','#674390'],
 ['#101854','#263eac','#7579e0','#ebb4f8','#979cfc','#787bdb','#5a57b3','#464696','#303675']
]
function windmill(x,y,s,t,theme){
 obj(x,y,s,()=>{
  pix(-6,-23,13,23,'#f0b285');pix(-4,-24,8,24,'#fff1cf')
  for(let k=0;k<8;k++)pix(-k-1,-31+k,2*k+3,2,k<5?'#d7385c':'#a63256')
  pix(-1,-6,4,6,'#583c63');pix(-2,-16,3,4,'#b36b6d')
  for(let i=0;i<4;i++){
    let a=i*pi/2+t*.69
    for(let j=0;j<18;j++){
     const x=Math.cos(a)*j,y=-23+Math.sin(a)*j
     pix(x,y,2,2,'#834b63')
     if(j>5)for(let k=1;k<5;k++)pix(x-k*Math.sin(a),y+k*Math.cos(a),2,2,j===15?'#ff924f':milk)
    }
  }
  pd(0,-23,3,'#a83d4b');pd(0,-23,1,amber)
 })
}
function sky(t,camera,theme=0){
 const p=themes[theme]
 const grad=pg.createLinearGradient(0,0,0,236)
 ;[0,.45,.77,1].forEach((u,i)=>grad.addColorStop(u,p[i]))
 pg.fillStyle=grad;pg.fillRect(0,0,480,270)
 const mx=theme===2?383:391, my=theme===1?88:66
 for(let i=4;i>=1;i--){
   pg.globalAlpha=.075;pd(mx,my,28+i*12,milk)
 }
 pg.globalAlpha=1;pd(mx,my,30,theme===2?'#FFF8BD':'#FFF596')
 if(theme===2){
  for(const [x,y,r] of [[-15,-10,4],[-11,7,7],[-21,-3,2],[7,17,4],[17,7,3]])pd(mx+x,my+y,r,'#f8e9ae')
 }else{
  for(let i=0;i<3;i++)pix(mx-36,my+9+6*i,82,1+i,theme?'#ffbf81':'#fff0ba')
 }
 for(let i=0;i<(theme===2?150:42);i++){
    let x=(rnd(i+3)*496-camera*.04+496*5)%496-8,y=8+rnd(i+393)*143
    const w=Math.sin(i*1.34+t*3)
    pg.globalAlpha=theme===2?.55+w*.44:.38+.21*w
    if(i%10===0)glitter(x,y,2+w);else pix(x,y,1+i%2,1+i%2,milk)
 }
 pg.globalAlpha=1
 for(let i=0;i<9;i++){
   const x=((i*121-camera*.08-t*3.6+710+726*8)%726)-95
   const y=114+Math.round(15*Math.sin(i*5))+i%3*28
   cloud(x,y,i%2?1:.64,p[4],p[5],i%2)
 }
 // Three ridges of drifting mountains, high light on the left-hand slopes.
 for(let j=0;j<3;j++){
   for(let x=0;x<480;x+=2){
     const a=x+camera*(.16+.08*j)+j*92
     const height=154+j*34+21*Math.sin(.02*a)+13*Math.sin(a*.042)+5*Math.sin(a*.091)+rnd(a>>2)*2
     pix(x,height,2,295,p[6+j])
     if((Math.floor(a/6)+j)%8===0)pix(x,height+8,2,19,p[7+j%2])
   }
   if(j===0){
     for(let i=0;i<15;i++){
      const x=i*49-camera*.23%49-66,y=182+18*Math.sin(i*3.3)
      if(x< -30||x>510)continue
      for(let k=0;k<6;k++){
        let u=x+k*6,v=y-rnd(i*10+k)*24,h=17+rnd(i*4+k)*18
        pix(u,v,6,h,p[7]);pix(u+1,v-2,4,2,p[7]);pix(u+2,v-5,2,3,p[7])
        if(theme)for(let q=0;q<4;q++)if(rnd(k+i*q)>.57)pix(u+2,v+2+q*4,1,2,'#ffc372')
      }
     }
   }
 }
 const x=((166-camera*.35+630*9)%630)-40, y=209+Math.round(2*Math.sin(t))
 pd(x,y,18,p[8]);pix(x-28,y-4,57,7,p[7]);pix(x-22,y-7,46,4,p[8])
 windmill(x,y-6,1,t,theme)
 for(let i=0;i<7;i++){
   const u=(i*135-t*8-camera*.38+760+738*9)%738-127
   cloud(u,253+Math.sin(i*14)*14,1.3,p[4],p[5],i%2)
 }
 // Distant moving flocks.
 for(let i=0;i<5;i++){
  const x=(305+i*14+15*t-.17*camera+520*5)%520-29,y=77+i%3*5-4*Math.sin(t*1.9+i)
  const d=Math.sin(t*6+i)>.2?-1:1
  pix(x,y,2,1,p[7]);pix(x-2,y+d,2,1,p[7]);pix(x+2,y+d,2,1,p[7])
 }
}
function spruce(x,y,s,c,c2){
 obj(x,y,s,()=>{pix(-2,-24,4,25,'#563b57')
 for(let i=0;i<3;i++)for(let j=0;j<7;j++){
    let w=1+Math.round(j*.9+i*1.5)
    pix(-w,-39+i*9+j*2,2*w+1,3,c);pix(-w,-39+i*9+j*2,w-(j%3)+1,2,c2)
 }})
}
function platform(x,y,width,k,theme){
  tile('p'+k+':'+theme, x-12,y-16,width+24,105,()=>island(12,16,width,k,theme))
}
function island(x,y,width,k,theme){
 const z=theme===2
 const leaf=z?'#086776':'#228157',lime=z?'#38c394':'#8bd334',
 grass=z?'#a4f462':'#d1f052',shade=z?'#322763':'#48366a',brown=z?'#533379':'#994e50'
 obj(x,y,1,()=>{
  for(let i=0;i<width;i+=4){
    const h=Math.round(8+Math.sin(pi*i/width)*39+11*rnd(k+i)+6*Math.sin(i*.35))
    pix(i,2,4,h,shade);pix(i,4,4,h*.69,brown)
    if(rnd(i*6+k)>.5)pix(i,6,4,h*.25,z?'#86569c':'#d57850')
    if(rnd(k+i+72)>.86)pix(i+1,h+12,3,3,shade)
  }
  for(let i=0;i<width-6;i+=6){
    let dy=13+11*rnd(k*12+i)
    pix(i+2,dy,4,2,shade)
    if(i%2===0)pix(i+4,dy+2,3,2,shade)
    if(rnd(k*23+i)>.6){
      const h=16+Math.round(rnd(i+32)*34)
      pix(i,3,2,h,'#163e4e')
      for(let j=10;j<h;j+=6)pix(i+(j%4?-3:1),j,4,4,leaf)
    }
  }
  for(let i=0;i<width;i+=4){
    const h=4+6*rnd(k*7+i)
    pix(i,0,4,h+4,'#13515b');pix(i,0,4,h+2,leaf);pix(i,-1,4,Math.round(h*.7),lime)
    pix(i,-2,4,3,grass)
    if(rnd(i+k)>.36){pix(i,-4,2,3,lime);pix(i+1,-5,1,2,grass)}
    if(i>7&&i<width-6&&rnd(i+k+1)>.83){
      let t=6+4*rnd(k+i)
      pix(i,-t,1,t-1,leaf);pd(i,-t,2,i%3?'#fd7564':milk);pix(i,-t,1,1,amber)
    }
  }
  for(let i=6;i<width-5;i+=10)if(rnd(i+k+371)>.67)pix(i,9,5,3,leaf)
 })
}
function postbox(x,y,t,success){
 obj(x,y,1,()=>{
  pix(-9,-4,19,4,TT);pix(-5,-24,11,21,TT);pix(-3,-18,7,13,'#c72a47')
  pix(-2,-18,2,13,'#ff6851');pix(2,-44,3,18,TT)

  pix(-15,-36,31,25,TT);pix(-12,-40,25,7,TT);pix(-9,-42,19,5,TT)
  pix(-13,-34,27,21,'#bb2646');pix(-10,-38,21,8,red)
  pix(-6,-40,13,4,red);pix(-13,-34,24,18,red);pix(-11,-34,2,17,'#ff9660')
  pix(-8,-30,18,4,TT);pix(-7,-30,16,1,'#642740')
  parcel(1,-20,1)
  if(success<=0){
    const yy=-52+2*Math.sin(t*5)
    for(let i=0;i<5;i++)pix(-6+i,yy+i,13-2*i,2,TT)
    for(let i=0;i<4;i++)pix(-4+i,yy+i,9-2*i,1,amber)
  }
 })
}
function parcel(x,y,s){
 obj(x,y,s,()=>{pix(-6,-4,13,8,milk)
  for(let j=0;j<4;j++){pix(-6+2*j,-4+j,2,1,'#db8555');pix(5-2*j,-4+j,2,1,'#db8555')}
  pix(-1,-1,3,2,'#ec4250')})
}
function coin(x,y,u,sz=1){
 obj(x,y,sz,()=>{
  const w=2+Math.round(4*Math.abs(Math.cos(4.8*u)))
  pix(-w,-5,w*2+1,11,'#933e2a');pix(-w+2,-7,2*w-3,15,'#933e2a')
  pix(-w+1,-4,2*w-1,9,'#ff981d');pix(-w+2,-6,2*w-3,12,'#ffc837')
  if(w>=3){pix(-w+2,-4,2,7,milk);pix(-w+3,-5,w,2,'#fffa91');pix(0,-3,2,7,'#d3691c')}
  pix(1,4,1,1,'#fffaaa')
 })
}

// A bespoke sprite built from articulated pixel runs. Pivot is at the shoe soles.
function courier(x,y,z,t,mode='idle',mail=true){
 const move=mode==='run', flying=mode==='leap'||mode==='drop', stride=Math.sin(t*19)
 const bounce=flying?0:move?-Math.round(Math.abs(stride)*2):Math.round(.56*Math.cos(t*4))
 const lift=mode==='leap'?-1:mode==='drop'?2:0
 obj(x,y,z,()=>{
    for(const side of [-1,1]){
      const off=move?Math.round(side*stride*5):flying?side*5:3*side
      const h=(move&&stride*side>0||flying&&side<0)?-2:flying?-1:0
      pix(off-2,-6+bounce,5,5-bounce+h,TT);pix(off-2,-3+h,7,3,TT)
      pix(off-1,-3+h,4,1,side<0?'#7d3855':'#B85037');pix(off-1,-5+h,3,1,'#4175D4')
    }
    obj(0,-6+bounce,1,()=>{
      for(let i=0;i<12;i++){
        let u= -10-(flying?3:0)+Math.round(Math.sin(t*10.6-i*.6)*1.4)+(move||flying?0:Math.floor(i*.4))
        pix(-7-i,u,1,4,'#b32f5e');pix(-7-i,u,1,2,'#ff5840')
      }
      pix(-6,-11,12,13,TT);pix(-5,-9,10,9,'#3164c2');pix(-5,-4,10,4,'#264299')
      pix(-4,-7,9,3,'#749DF5');pix(-5,-2,10,1,tang);pix(2,-5,2,2,amber)
      pix(-4,-11,10,4,TT);pix(-5,-10,11,3,red);pix(-5,-10,10,1,'#ffac44')
      // Outer hand, extending into the jump
      const right=flying?-6:-2+Math.round(stride*1.7)*(move?1:0)
      pix(4,right-4,5,5,TT);pix(5,right-3,3,3,'#376ddb')
      pix(7,right-4,4,5,TT);pix(8,right-3,2,3,milk)
      // Scarlet mail bag with clasp, a cream letter and a dark leather base.
      pix(-11,-9,10,11,TT);pix(-10,-8,8,9,'#b42638')
      pix(-11,-7,10,5,TT);pix(-10,-7,8,4,'#F13D36')
      if(mail){pix(-9,-9,6,3,cream);pix(-9,-8,6,1,'#efba86')}
      pix(-7,-4,2,2,amber);pix(-10,-1,6,1,'#fc5749')
      pix(-3,-7,5,5,TT);pix(-2,-6,3,3,'#659FF4');pix(-1,-4,3,4,TT);pix(0,-3,2,2,milk)
      // Hat, wisps of hair, cheek highlights and blinking eyes.
      obj(move||flying?1:0,lift,1,()=>{
       pix(-8,-21,17,10,TT);pix(-6,-17,15,8,TT)
       pix(-7,-18,14,7,'#753143');pix(-8,-16,4,6,'#753143')
       pix(-3,-18,11,7,'#ffb477');pix(-1,-17,9,6,'#ffdf98')
       pix(7,-14,3,3,TT);pix(8,-14,1,2,'#ffd58e')
       pix(-5,-15,3,3,'#ffb276')
       pix(1,-16,2,(t%2.6>2.47)?1:3,TT);pix(6,-16,1,(t%2.6>2.47)?1:3,TT)
       pix(-1,-13,2,1,'#ff7c62');pix(4,-12,2,1,'#9f4354')
       pix(-10,-23,18,5,TT);pix(-8,-26,16,6,TT);pix(-5,-27,11,5,TT)
       pix(-9,-22,17,3,'#253784');pix(-7,-25,14,5,'#204bc1');pix(-4,-26,9,3,'#3478EA')
       pix(-6,-24,8,1,'#6bbafa');pix(-9,-21,17,2,'#f79b2d')
       pix(-6,-21,14,1,amber);pix(0,-20,13,3,TT);pix(1,-20,10,1,'#5997ee')
       pix(1,-25,5,5,TT);pix(2,-24,3,3,amber);pix(3,-23,1,1,milk)
      })
    })
 })
}
function starburst(x,y,u,colors,n=24){
 if(u<0||u>1.2)return
 for(let i=0;i<n;i++){
  const a=2*pi*i/n,dist=(13+42*rnd(i+3))*(1-(1-u)**3)
  const dx=Math.cos(a)*dist, dy=Math.sin(a)*dist+20*u*u
  pg.globalAlpha=clamp((1.2-u)*1.7)
  if(i%5===0)glitter(x+dx,y+dy,2,colors[i%colors.length])
  else pix(x+dx,y+dy,2+Math.round(rnd(i+5)),2,colors[i%colors.length])
 }
 pg.globalAlpha=1
}
function dust(x,y,u){
 if(u<0||u>.5)return
 for(let i=0;i<10;i++){
   const h=1+rnd(i)*3
   pg.globalAlpha=1-u*2
   pd(x-3+(i-5)*u*11,y-22*u*(1.35-u)*h*.47,h*(1-u),milk)
 }
 pg.globalAlpha=1
}
function footerSky(t,camera,theme){
 for(let k=0;k<6;k++){
   const x=k*155-174-((camera*.56+t*6)%155)
   cloud(x,304+12*Math.sin(k*61+t*.29),1.65,theme===0?'#efffff':theme===1?'#efb0c6':'#5f78d2',theme===0?'#bbdff7':theme===1?'#d391bc':'#293d98',false)
 }
}
// Classroom artwork. Drawing coordinates are in 1920×1080 output pixels.
const chalkFont='"Hannotate SC","HanziPen SC","Kaiti SC","PingFang SC",sans-serif'
const warm='#FFF7DD'
const stock={}
function noise(k){const n=Math.sin(k*127.1+21.951)*43758.5453;return n-Math.floor(n)}
function grad(x,y,X,Y,...colors){const grd=g.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>grd.addColorStop(i/(colors.length-1),c));return grd}
function radial(x,y,r,...colors){const q=g.createRadialGradient(x,y,0,x,y,r);colors.forEach((c,i)=>q.addColorStop(i/(colors.length-1),c));return q}
function cached(name,draw,w=W,h=H){
 if(!stock[name]){
  const c=document.createElement('canvas');c.width=w;c.height=h;const prev=g
  try{g=c.getContext('2d');g.lineCap=g.lineJoin='round';draw();stock[name]=c}finally{g=prev}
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
function classroomSky(e){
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
 classroomSky(e)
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
 layer(889,311,-22,.76,()=>{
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
    const z=out(labT,.56)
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
function daylight(evening){
 if(evening){
   fill('M775 1060L1777 228L1920 227V390L1071 1057Z','#FFCC6312')
   rect(0,0,W,H,0,radial(1818,407,619,'#FFE58C8E','#FFAD450D','#FFF1A500'))
   rect(0,0,W,H,0,grad(0,700,1560,100,'#8E1B1A13','#CB4F160C','#FFC9480E'))
 }else{
   fill('M698 1080L1833 0H1920V37L852 1080Z','#FFFFDD0B')
   rect(0,0,W,H,0,radial(1900,66,724,'#FFFDCD7E','#FFFDC710','#FFFFDC00'))
 }
}
function motes(t){
 g.save()
 for(let j=0;j<55;j++){
    const a=noise(j+101)
    let x=566+a*1405-13*t+14*Math.sin(j*.51+t*.8),y=985*noise(j+214)+t*(5+4*a)+12*Math.sin(j*.15+t*.93)
    g.globalAlpha=(.18+.36*a)*(.5+.5*Math.cos(j+t*.9));dot(x,y,1.7+a*2.6,'#FFF9BD')
 }
 g.restore()
}
// Continuous passage over the islands. Progress determines the light and
// the last delivery, while time controls running, flight and particle speeds.
// Camera look-ahead leaves room for the chapter text on the left.
function track(t,p,duration){
 const scene=p<.30?0:p<.74?1:2
 const last=scene===2
 const step=232, width=136, take=56/step, land=1-take
 const period=last?Math.min(2.8,duration*.096):2.83
 const finalApex=duration*.836
 const phase=last?Math.min(1,.5+(t-finalApex)/period):t/period+.04
 const i=Math.floor(phase), frac=phase-i
 const flight=clamp((frac-take)/(land-take))
 const jumpAge=(frac-take)*period,landingAge=(frac-land)*period
 const pattern=[215,194,208,188,211,196,219,198]
 const floor=j=>pattern[(j%8+8)%8]
 const x0=j=>Math.round(303+step*j)
 const ground=floor(i),rise=floor(i+1)-ground
 const trajectory=(j,q)=>lerp(floor(j),floor(j+1),q)-4*(56-8*Math.sin(j*2))*q*(1-q)
 const X=x0(i)+frac*step,Y=trajectory(i,flight)
 const target=x0(1)+49,done=t-finalApex-.5*period
 const focus=last?307+72*ramp(phase,.08,1):312+19*Math.sin(phase*2.42)-9*Math.cos(frac*2*pi)
 const camera=Math.round(X-focus)
 sky(t,camera+(last?820:0),scene)
 pg.save()
 pg.translate(-camera,0)
 for(let j=i-2;j<=i+1;j++){
    if(last&&j>1)break
    const x=x0(j),y=floor(j)
    if(x+80<camera||x-80>camera+480)continue
    const id=((j%7+7)%7)*9+17
    platform(x-68,y,width,id,scene)
    // Only the final postbox occupies the foreground path.
    if(last&&j===1)postbox(target,y,t,done-.35)
    else{
      spruce(x-51,y,.89,scene===1?'#593673':'#11526c',scene===1?'#c85e7e':'#16b58d')
      spruce(x-36,y,.6,scene===1?'#643778':'#13465c',scene===1?'#ff9670':'#279a79')
      if(j%2===0){
       pix(x+33,y-23,3,23,'#834950');pix(x+21,y-27,26,13,'#492958')
       pix(x+22,y-26,24,11,'#c67948');pix(x+26,y-21,15,2,milk)
       for(let k=0;k<4;k++)for(const d of [-1,1])pix(x+40-k,y-21+d*k,2,2,milk)
      }
    }
 }
 for(let j=i;j<=i+1;j++){
   if(last&&j>=1)break
   for(let n=0;n<3;n++){
     const v=.23+.27*n,at=take+v*(land-take)
     const xx=x0(j)+at*step
     if(xx>camera+492)continue
     const yy=trajectory(j,v)-31
     const age=(phase-j-at)*period
     if(age<0)coin(xx,yy+Math.sin(t*5+n)*1.7,t+n*.66,1.35)
     else if(age<.54)starburst(xx,yy,age*2.1,[amber,milk,'#ffa629'],12)
   }
 }
 const onLand=frac<=take||frac>=land
 if(onLand){
  pg.globalAlpha=.35
  pix(X-17,Y-2,35,4,TT)
  pg.globalAlpha=1
 }
 const standing=last&&done>=0
 if(!standing&&onLand){
   for(let k=0;k<5;k++){
     const a=(k*.2+(t*2.9)%1)%1
     pg.globalAlpha=1-a
     pd(X-14-19*a,Y-3-4*a,2.8-2.3*a,milk)
   }
   pg.globalAlpha=1
 }
 dust(x0(i)+step*take,ground,jumpAge)
 dust(x0(i)+step*land,ground+rise,landingAge)
 const bounce=standing?ramp(done,.38,.66)-ramp(done,.66,.94):0
 courier(X,Y-13*bounce,2,t,bounce>0||!onLand?'leap':standing?'idle':'run',!standing||done<.03)
 if(standing){
   const m=clamp(done/.35)
   if(m<1)parcel(lerp(X+9,target,m),Y-32-22*Math.sin(pi*m),1.12)
   const q=done-.35
   if(q>0){
     const flag=pop(q,.32)
     pix(target+5,Y-(50+22*flag),2,28,milk)
     pix(target+7,Y-50-22*flag,18,12,red)
     pix(target+7,Y-50-22*flag,16,3,'#ffab65')
     starburst(target,Y-32,q*1.9,[milk,amber,'#9bf3f6'],22)
     for(let j=0;j<5;j++){
       starburst(camera+[320,421,375,273,448][j],[74,55,101,122,93][j],(q-j*.42)%2.8,[milk,amber,'#67fee4','#fe98e8'],32)
     }
     for(let k=0;k<66;k++){
       const dt=q-.9*rnd(11+k)
       if(dt<=0)continue
       const xx=target-13+Math.sin(k)*(dt*47+rnd(k+32)*60)
       const yy=Y-52-(130+45*rnd(k+43))*dt+82*dt*dt
       if(yy<Y)pix(xx,yy,2,3,[milk,'#47efef',amber,'#ff8886'][k%4])
     }
   }
 }
 pg.restore()
 footerSky(t,camera,scene)
 g.imageSmoothingEnabled=false
 g.drawImage(gameCanvas,0,0,W,H)
}
function classroom(t,p,duration){
 // At an outer turning point both bobs are stationary. We hold them,
 // use identical light bobs and shorten one string before releasing again.
 const T=2*pi/(Math.sqrt(9.81)*(1-toRad*toRad/16+toRad**4/3072))
 const switchAt=Math.max(1,Math.round(.71*duration/T))*T
 const dt=t-switchAt,change=clamp(duration*.072)*1.4
 const evening=dt>=0,trial=p>=.29
 const zoom=1+.017*Math.sin(p*pi*1.5)**2
 layer(960,540,0,zoom,()=>{
   g.translate(-960,-540)
   g.drawImage(cached('room'+Number(evening),()=>{
      board(evening)
      rail()
      daylight(evening)
   }),0,0)
   stand(evening?Math.max(0,dt-change):t,evening?'short':trial?'test':'question',ramp(dt,0,change),trial?t-.29*duration:0)
   motes(t)
 })
}
return function paint(ctx,theme,seconds,progress){
  if(theme!=='game'&&theme!=='physics')return
  const t=Math.max(0,seconds),p=clamp(progress)
  const duration=p>0&&t>0?t/p:45
  g=ctx
  g.save()
  try{
    g.lineCap=g.lineJoin='round'
    if(theme==='game')track(t,p,duration)
    else classroom(t,p,duration)
  }finally{ctx.restore();g=null}
}
}

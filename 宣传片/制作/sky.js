// 云端邮差 • Original 480 × 270 game art drawn on a 4 px grid, with continuous camera movement.
const gameCanvas=document.createElement('canvas')
gameCanvas.width=480;gameCanvas.height=270
let pg=gameCanvas.getContext('2d',{alpha:false}),pi=Math.PI
const TT='#15214e',milk='#fffce0',carmine='#e93848',tang='#ff873b',amber='#ffda42'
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
function cloud(x,y,sz,c,c2,flip){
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
 const mx=theme===2?376:386, my=theme===1?110:89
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
    let x=(rnd(i+3)*496-camera*.04+496)%496-8,y=8+rnd(i+393)*143
    const w=Math.sin(i*1.34+t*3)
    pg.globalAlpha=theme===2?.55+w*.44:.38+.21*w
    if(i%10===0)glitter(x,y,2+w);else pix(x,y,1+i%2,1+i%2,milk)
 }
 pg.globalAlpha=1
 for(let i=0;i<9;i++){
   const x=((i*121-camera*.08-t*3.6+710)%726)-95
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
      const x=i*49-camera*.23-66,y=182+18*Math.sin(i*3.3)
      if(x< -30||x>510)continue
      for(let k=0;k<6;k++){
        let u=x+k*6,v=y-rnd(i*10+k)*24,h=17+rnd(i*4+k)*18
        pix(u,v,6,h,p[7]);pix(u+1,v-2,4,2,p[7]);pix(u+2,v-5,2,3,p[7])
        if(theme)for(let q=0;q<4;q++)if(rnd(k+i*q)>.57)pix(u+2,v+2+q*4,1,2,'#ffc372')
      }
     }
   }
 }
 const x=128-camera*.35, y=209+Math.round(2*Math.sin(t))
 pd(x,y,18,p[8]);pix(x-28,y-4,57,7,p[7]);pix(x-22,y-7,46,4,p[8])
 windmill(x,y-6,1,t,theme)
 for(let i=0;i<7;i++){
   const u=(i*135-t*8-camera*.38+760)%738-127
   cloud(u,253+Math.sin(i*14)*14,1.3,p[4],p[5],i%2)
 }
 // Distant moving flocks.
 for(let i=0;i<5;i++){
  const x=(305+i*14+15*t-.17*camera)%520-29,y=77+i%3*5-4*Math.sin(t*1.9+i)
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
function platform(x,y,width,k,theme=0){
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
function spriteOnCanvas(x,y,scale,t,mode){
 const sprite=document.createElement('canvas');sprite.width=80;sprite.height=84
 const previous=pg
 pg=sprite.getContext('2d')
 courier(41,80,2,t,mode)
 pg=previous
 g.save();g.imageSmoothingEnabled=false
 g.drawImage(sprite,Math.round(x-41*scale),Math.round(y-80*scale),Math.round(80*scale),Math.round(84*scale))
 g.restore()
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
   const x=k*155-74-camera*.56-t*6
   cloud(x,304+12*Math.sin(k*61+t*.29),1.65,theme===0?'#efffff':theme===1?'#efb0c6':'#5f78d2',theme===0?'#bbdff7':theme===1?'#d391bc':'#293d98',false)
 }
}
function drawWorld(t,scene){
 const warmup=scene===0,fall=scene===1
 const start=warmup?1.65:fall?1.68:.95,duration=warmup?1.18:1.26
 const rise=warmup?24:17
 const x0=warmup?282:236,dx=warmup?112:139,ground=warmup?213:212
 const camera=warmup?39*ramp(t,0,3.8):fall?27*ramp(t,0,2.3):42*ramp(t,0,2.6)
 const u=clamp((t-start)/duration),hit=t-start-duration
 const a=warmup?289:232,b=warmup?361:342,target=warmup?465:451
 const height=warmup?67:66
 const arc=q=>ground-rise*q-4*height*q*(1-q)
 const xBefore=warmup?243+39*ramp(t,.43,1.72):x0-(start-t)*(fall?84:109)
 let x=t<start?xBefore:x0+u*dx+Math.min(warmup?30:36,Math.max(0,hit)*70),y=arc(u)
 let pose=t<start?(warmup&&t<.52?'idle':'run'):hit<0?'leap':hit<(warmup?.43:.515)?'run':'idle'
 const faildt=t-start
 if(fall&&t>=start){
   x=x0+48*faildt;y=ground+3+149*faildt*faildt;pose='drop'
 }else if(!fall&&!warmup&&t>3.04&&t<3.52){
    const v=(t-3.04)/.48;y-=4*15*v*(1-v);pose='leap'
 }
 sky(t,camera,scene)
 pg.save();pg.translate(-Math.round(camera),0)
 if(warmup){
    platform(-10,241,112,52,scene)
    spruce(77,238,1,'#146573','#51ba72')
    spruce(55,242,.76,'#046575','#6ec77a')
    platform(162,ground,128,37,scene)
    spruce(176,ground,.93,'#156777','#49c98d')
    spruce(196,ground,.66,'#07556a','#21ad78')
 }else{
    for(let xx of [35,59,86])spruce(xx,ground,(xx===59?1.45:.94),fall?'#453471':'#082853',fall?'#d0667c':'#236488')
    platform(-4,ground,236,16,scene)
    // A little wooden arrow sign between the checkpoint and the chasm.
    pix(124,ground-19,4,18,'#3c2548');pix(125,ground-19,2,18,'#ff9e50')
    pix(112,ground-25,25,13,'#4e3156');pix(113,ground-24,23,11,'#be6946')
    pix(117,ground-19,13,2,milk);pix(125,ground-22,3,2,milk);pix(127,ground-21,3,2,milk)
    pix(125,ground-16,3,2,milk);pix(127,ground-17,3,2,milk)
 }
 platform(b,ground-rise,212,24,scene)
 spruce(b+143,ground-rise,1.43,'#11526c','#18a18c')
 spruce(b+121,ground-rise,.84,'#13465c','#279a79')
 postbox(target,ground-rise,t,scene===2?t-2.90:-1)
 if(scene===2){
   for(let i=0;i<3;i++){
     const a=.33+i*.3, v=a/duration
     const xx=x0+dx*v, yy=arc(v)-29
     const z=t-start-a
     if(z<0)coin(xx,yy+Math.sin(5*t+i)*1.3,t+i*.6,1.36)
     else if(z<.55)starburst(xx,yy,z*2.1,[amber,milk,'#FFA629'],13)
   }
 }else if(warmup){
    for(let i=0;i<3;i++){
      const v=.28+.23*i,dt=t-start-v*duration
      if(dt<0)glitter(x0+dx*v,arc(v)-22,4+Math.sin(t*5+i),milk)
      else starburst(x0+dx*v,arc(v)-22,dt*2.6,[amber,milk],9)
    }
 }
 if(x<=a || x>=b){
   const floor=x<=a?ground:ground-rise
   const w=Math.round(Math.max(4,17-.16*(floor-y)))
   pg.globalAlpha=.38;pix(x-w,floor-2,2*w,3,TT);pix(x-w+2,floor-3,2*w-4,5,TT);pg.globalAlpha=1
 }
 if(pose==='run') for(let i=0;i<5;i++){
    const k=(i*.21+(t*2.9)%1)%1
    pg.globalAlpha=1-k
    pd(x-13-22*k,y-3-k*6,2.45*(1-k)+.5,milk)
    pg.globalAlpha=1
 }
 if(!fall){dust(x0,ground,t-start);dust(x0+dx,ground-rise,hit)}
 if(y<346)courier(x,y,2,t,pose,scene!==2||t<2.63)
 if(scene===2){
    const m=clamp((t-2.60)/.30)
    if(m>0 && m<1)parcel(lerp(x+9,target,m),y-32-27*Math.sin(pi*m),1.12)
    const q=t-2.90
    if(q>0){
      // The delivery flag springs up when the letter goes in.
      const flag=pop(q,.32)
      pix(target+5,ground-rise-(50+22*flag),2,28,milk)
      pix(target+7,ground-rise-50-22*flag,18,12,red)
      pix(target+7,ground-rise-50-22*flag,16,3,'#ffab65')
      starburst(target,ground-rise-32,q*1.9,[milk,amber,'#9bf3f6'],22)
      starburst(337,86,q-.13,[milk,'#fe98e8','#ffe080'],32)
      starburst(476,79,q-.60,[amber,milk,'#67fee4'],32)
      starburst(401,49,q-1.37,[milk,'#50faff',amber],36)
      starburst(298,165,q-1.98,[amber,'#FE92F4',milk],24)
      for(let i=0;i<82;i++){
         let dt=q-.9*rnd(11+i)
         if(dt>0){
            const a=dt*47+rnd(i+32)*60
            const xx=target-13+Math.sin(i)*a
            const yy=ground-rise-52-(130+45*rnd(i+43))*dt+82*dt*dt
            if(yy<ground-rise)pix(xx,yy,2,3,[milk,'#47efef',amber,'#ff8886'][i%4])
         }
      }
    }
 }
 pg.restore()
 footerSky(t,camera,scene)
 g.save();g.imageSmoothingEnabled=false;g.drawImage(gameCanvas,0,0,1920,1080);g.restore()
}

function gameText(str,x,y,size,c=milk,w=815,align='left'){
 g.save()
 g.font='850 '+size+'px '+rootFont;g.textBaseline='alphabetic';g.textAlign=align
 g.lineJoin='round';g.strokeStyle='#132351';g.lineWidth=size*.116
 g.strokeText(str,x,y+8,w);g.fillStyle='#112454';g.fillText(str,x,y+8,w)
 g.strokeText(str,x,y,w);g.fillStyle=c;g.fillText(str,x,y,w)
 g.restore()
}
function pixelLabel(str,x,y,w,light=false,sz=34){
 layer(x,y,0,1,()=>{
   const c=light?yellow:'#112457',a=light?'#172963':milk
   rect(0,8,w,62,0,'#0b2146');rect(8,0,w-16,78,0,'#0b2146')
   rect(4,8,w-8,55,0,c);rect(10,3,w-20,65,0,c)
   text(str,w*.5,48,sz,a,760,'center',w-30)
 })
}
function sceneDay(t){
 drawWorld(t,0); header('light','虚构游戏开发记录')
 pixelLabel('1 月 3 日　我问 ChatGPT',114,201,501,false,34)
 const words=DATA.story[0].text.split('，')
 const first=words[0]+'，',second=words[1]
 gameText(first,107,442,110,milk,812)
 const n=Math.min(second.length,Math.floor((t+.04)*6.6))
 const fragment=second.slice(0,n)
 gameText(fragment,107,601,116,yellow,834)
 if(n<second.length){
    rect(117+n*116,496,12,118,0,'#152553');rect(117+n*116,492,10,118,0,yellow)
 }
}
function sceneBug(t){
 drawWorld(t,1);header('light','虚构游戏开发记录')
 const [a,b]=DATA.story[1].text.split('，')
 pixelLabel('4 月 13 日　调试跳跃',110,205,434)
 gameText(a+'，',100,431,103,milk,735)
 gameText(b,100,570,104,yellow,804)
 const bomb=t-1.66
 if(bomb>=0){
   const v=out(bomb,.25)
   layer(111,645+30*(1-v),0,1,()=>{
      pixelLabel('184 帧　离地',0,0,267,false,32)
      if(bomb>.16)pixelLabel('186 帧　按下跳跃',288,0,324,true,32)
   },v)
   if(bomb<.66){
     layer(913,593-62*bomb,0,pop(bomb+.1,.26),()=>gameText('!',0,0,91,'#FF5041',72,'center'),1-ramp(bomb,.44,.65))
   }else{
     layer(1018,580-10*Math.sin(bomb*3),0,pop(bomb-.65,.38),()=>pixelLabel(bomb>1.98?'再试一次':'晚了 2 帧',-134,0,265,true,39))
   }
 }
}
function sceneDelivered(t){
 drawWorld(t,2);header('light','虚构游戏开发记录')
 pixelLabel('12 月 15 日　朋友试玩',108,197,465,false)
 const k=ramp(t,2.75,2.92)
 layer(113,410-55*k,0,1,()=>{
   gameText('《云端邮差》',-42,0,91,milk,692)
   gameText('第一关',0,132,114,yellow,586)
 },1-k)
 layer(113,430+48*(1-k),0,1,()=>{
   const [a,b]=DATA.story[3].text.split('，')
   gameText(a+'，问我',0,0,87,milk,786)
   layer(0,189,0,pop(t-2.99,.48),()=>gameText(b.slice(2),0,0,150,yellow,810))
 },ramp(t,2.92,3.15))
}
function titleCard(){
 time=2;drawWorld(1.92,0);header('light','虚构游戏开发记录')
 pixelLabel('云端邮差　2026',110,194,361,true)
 gameText('我的游戏',103,449,143,milk,772)
 gameText('开发年报',103,624,150,yellow,788)
}
function coinOnCanvas(x,y,t,size){
 const c=document.createElement('canvas');c.width=20;c.height=20
 const old=pg;pg=c.getContext('2d');coin(10,10,t);pg=old
 g.save();g.imageSmoothingEnabled=false;g.drawImage(c,Math.round(x-size*.5),Math.round(y-size*.5),size,size);g.restore()
}
function newCount(t){
 bg(blue);header('light')
 type('这一年，我和 ChatGPT',121,300,78,cream,t+.06,1103)
 const ns=[DATA.days,DATA.chats,DATA.total]
 for(const [i,name] of ['个活跃日','段对话','条本人发言'].entries()){
  const n=Math.round(ns[i]*out(t-.15-i*.21,1.03+.18*i))
  const v=out(t-.04-i*.18,.47)
  layer([350,898,1506][i],610+(1-v)*60,0,1,()=>{
     text(String(n),0,0,234,i===2?yellow:cream,850,'center',525)
     text(name,0,99,56,cream,680,'center')
  },v)
 }
 const f=DATA.frames.map(v=>v.total),peak=Math.max(...f)
 let base=981
 for(let i=0;i<12;i++){
   const h=132*f[i]/peak*out(t-.20-i*.063,.55)
   const x=121+142*i
   rect(x,base-h,109,h,2,f[i]===peak?yellow:'#78acff')
   if(h>36)line('M'+(x+2)+' '+(base-h+5)+'l52 33 54 -33',blue,6)
 }
 const p=clamp((t-.72)/3.15)*11, j=Math.floor(p),q=p-j
 const y=base-132*lerp(f[j],f[Math.min(j+1,11)],q)/peak
 spriteOnCanvas(174+p*142,y-8-100*q*(1-q),1.35,t,q<.2?'run':'leap')
 glint(1592,258,39,yellow);glint(1650,211,20,cream);glint(1516,194,15,cream)
}
function pixelTransition(t,c){
 if(Math.abs(t)>.31)return
 for(let i=0;i<15;i++){
   const n=1-ramp(Math.abs(t)+rnd(i+146)*.092,.10,.31)
   rect(128*i,t<=0?1080*(1-n):0,129,Math.ceil(n*1080),0,c)
 }
}

// A fold running along the span increases the section depth. All distances here
// are illustrative. Playback is a function of shot time, including the replay
// in the three photographs. No clock, downloads or captured user images.
function drawPaperBridge(g, scene, seconds, seed=0) {
  const pi=Math.PI, sin=Math.sin, cos=Math.cos
  const time=Math.max(0,seconds), phase=(seed>>>0)%323/37
  const accent=['#2259cb','#205ca0','#314bc4','#285fcf'][(seed>>>0)%4]
  const cream='#fff8d9',sun='#ffe264',red='#fb6447',navy='#152958'
  const noisy=i=>{const a=sin(i*32.875+3487.459)*98324.12;return a-Math.floor(a)}
  const sat=u=>Math.max(0,Math.min(1,u))
  function ease(t,a,b){const k=sat((t-a)/(b-a));return k*k*(3-2*k)}
  function draw(x,y,r,z,fn,alpha=1){
    if(alpha<=0)return
    g.save()
    g.translate(x,y);g.rotate(r);g.scale(z,z);g.globalAlpha*=sat(alpha)
    fn()
    g.restore()
  }
  function grad(x,y,X,Y,...palette){
    const a=g.createLinearGradient(x,y,X,Y)
    palette.forEach((c,i)=>a.addColorStop(i/(palette.length-1),c))
    return a
  }
  function glow(x,y,r,...palette){
    const a=g.createRadialGradient(x,y,0,x,y,r)
    palette.forEach((c,i)=>a.addColorStop(i/(palette.length-1),c))
    return a
  }
  function rect(x,y,w,h,c,r=0){
    g.fillStyle=c
    if(!r){g.fillRect(x,y,w,h);return}
    g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
  }
  function oval(x,y,a,b,c,angle=0){
    g.beginPath();g.ellipse(x,y,a,b,angle,0,pi*2);g.fillStyle=c;g.fill()
  }
  function paint(path,color,width=0,dash){
    const p=typeof path==='string'?new Path2D(path):path
    if(width){
      g.lineWidth=width;g.strokeStyle=color
      if(dash)g.setLineDash(dash)
      g.stroke(p)
      if(dash)g.setLineDash([])
    }else{g.fillStyle=color;g.fill(p)}
  }
  function poly(v,c,w,d){
    const p=new Path2D()
    v.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y))
    if(!w)p.closePath()
    paint(p,c,w,d)
  }
  function flash(x,y,r,c){
    draw(x,y,.15,r,()=>paint('M0 -1Q.09 -.08 .76 0Q.08 .09 0 1Q-.06 .08 -.76 0Q-.09 -.08 0 -1',c))
  }
  function surface(w,h,fn){
    const original=g, layer=document.createElement('canvas')
    layer.width=w;layer.height=h
    try{
      g=layer.getContext('2d');g.lineJoin='round';g.lineCap='round'
      fn()
    }finally{g=original}
    return layer
  }
  const stock=drawPaperBridge.stock??={}
  function grain(power){
    const pix=g.getImageData(0,0,g.canvas.width,g.canvas.height)
    let v=17
    for(let i=0;i<pix.data.length;i+=4){
      v=(Math.imul(v,1664525)+1013904223)|0
      const d=v/2147483648*power
      pix.data[i]+=d;pix.data[i+1]+=d;pix.data[i+2]+=d
    }
    g.putImageData(pix,0,0)
  }

  // Windows open onto the school courtyard. Light moves from morning to sunset.
  function patio(dusk){
    rect(0,0,1920,1080,dusk?
      grad(0,0,0,1050,'#37437c','#aa699a','#f89468','#ffd673','#c17850'):
      grad(0,0,0,810,'#318dd8','#8dd4fc','#daf1fc','#fff9bd'))
    const sx=dusk?1630:1800,sy=dusk?375:121
    rect(0,0,1920,935,glow(sx,sy,620,'#fff2aba1','#ffe78950','#ffac5e00'))
    oval(sx,sy,dusk?112:77,dusk?112:77,dusk?'#fff4ab':'#ffffde')
    for(let i=0;i<8;i++){
      const x=800+noisy(90+i)*1250,y=110+noisy(i*17)*235+(dusk?100:0)
      draw(x,y,-.04,.23+.4*noisy(i),()=>{
        paint('M-450 15Q-374 -4 -225 -9Q-184 -92 -104 -60C-8 -192 151 -138 197 -36Q263 -54 301 -10L408 -7L422 1Z',dusk?'#ffe7bcb1':'#fff9dce6')
        paint('M-247 34l360 -5 75 5z',cream)
      })
    }
    for(let k=0;k<2;k++){
      const p=[[0,890]]
      for(let i=0;i<34;i++)p.push([66*i,418+k*62-noisy(i+k)*68+38*sin(i*.7+k)])
      p.push([1970,890]);poly(p,dusk?['#b86e6b','#9d5b65'][k]:['#94c3d6','#81b0c6'][k])
    }
    for(let k=0;k<7;k++){
      const x=200+k*316, y=(dusk?608:490)+44*noisy(12+k)
      rect(x-3,y,317,330,dusk?'#754857':'#f7ce90')
      rect(x-19,y-9,343,16,dusk?'#663857':'#b4734e')
      rect(x-21,y-13,344,5,dusk?'#ffa161':'#fff0ac')
      for(let i=0;i<4;i++)for(let j=0;j<6;j++){
        const a=x+15+49*j,b=y+25+71*i
        rect(a-3,b-3,39,45,dusk?'#673948':'#fff3bd')
        rect(a,b,33,40,dusk?(noisy(j+i*7)>.54?'#ffb257':'#5d3554'):'#76a5b6')
        rect(a+15,b,3,41,dusk?'#704751':'#e7d4a8')
        rect(a,b+10,33,3,dusk?'#704751':'#e7d4a8')
      }
    }
    const towerX=dusk?1810:1660
    draw(towerX,dusk?462:327,0,.83,()=>{
      const wall=dusk?'#8c4d4e':'#f6c588',shade=dusk?'#693653':'#cc854c'
      rect(-78,2,156,355,wall);rect(-78,2,32,355,shade)
      paint('M-107 24L0 -91L108 24Z',shade)
      paint('M0 -91L109 24L36 24Z',dusk?'#c36740':'#ed7943')
      rect(-99,24,199,12,dusk?'#593456':'#f7ecd0')
      rect(-3,-135,6,47,shade);oval(0,-133,9,9,sun)
      oval(5,116,62,62,shade);oval(5,116,53,53,dusk?'#ffce79':'#ffefc9')
      for(let i=0;i<12;i++)oval(5+44*cos(i*pi/6),116+44*sin(i*pi/6),3,3,'#79573d')
      paint(dusk?'M5 81V116L21 139':'M-24 99L5 116L26 88','#78513e',6)
      for(let j=0;j<3;j++)rect(-47+j*40,197,26,135,shade,11)
    })
    // Tree canopy, light catching the uppermost leaves.
    for(let j=0;j<3;j++){
      const cols=dusk?[['#d66f40','#fdab54'],['#963c40','#c55538'],['#4d3450','#81364a']]:
        [['#76ae62','#c9db67'],['#398e6f','#89b854'],['#336873','#489679']]
      for(let i=0;i<68;i++){
        const x=i*31,y=(dusk?686:551)+j*100+69*sin(i*.23+j)+75*noisy(j*345+i)
        const r=38+55*noisy(i+j*7)
        oval(x,y,r,r,cols[j][1])
        oval(x-10,y+24,r,r,cols[j][0])
        for(let h=0;h<7;h++)oval(x+r*.85*(noisy(i*11+h)-.5),y-r+21*noisy(i*21+h),12,6,cols[j][h%2],h)
      }
    }
    if(dusk){
      const ink='#392743'
      // Distant schoolyard silhouettes and the railing.
      for(let i=0;i<3;i++)rect(0,809+94*i,1920,10,ink)
      for(let j=0;j<15;j++)rect(j*151,800,11,230,ink)
      for(let j=0;j<27;j++){
        const x=50+j*72+noisy(j)*42
        draw(x,952+noisy(j)*65,(noisy(j+31)-.5)*.12,.56+.28*noisy(j+72),()=>{
          oval(0,-152,27,32,ink)
          if(j%3===2)oval(-23,-167,15,19,ink)
          paint('M-35 -2L-29 -110Q-12 -143 18 -119Q32 -110 35 -4Z',ink)
          paint(j%4?'M-19 -99L-53 -34M16 -99L44 -31':'M-15 -97L-65 -152L-70 -209M17 -102L61 -170L77 -209',ink,16)
          paint('M-19 0L-23 130M16 0L25 130',ink,22)
        })
      }
      rect(0,1006,1920,74,ink)
      rect(0,0,1920,1080,glow(1636,397,660,'#ffdf8144','#fc7d3019','#ff982000'))
      return
    }
    // Framing and reflected sun.
    for(const x of [1030,1458,1886]){
      rect(x-11,-20,48,850,grad(x-11,0,x+37,0,'#6f727d','#f3d9a9','#fffae6','#d19450'))
      rect(x-14,0,6,860,'#667788')
    }
    for(const y of [131,661]){
      rect(1030,y,900,28,grad(0,y,0,y+28,'#9195a2','#fff3bf','#f7c886'))
      rect(1030,y,900,4,'#ffffdd')
    }
    rect(990,664,930,90,grad(0,670,0,760,'#f4bc75','#9f6a49','#516072'))
    poly([[1248,0],[1387,0],[1086,655],[1039,655],[1039,426]],'#fffef11c')
    poly([[1835,0],[1881,0],[1497,655],[1489,548]],'#fffef129')
    rect(900,0,1020,712,glow(1834,63,603,'#fffac38a','#ffe39916','#ffefcd00'))
  }

  function laboratory(){
    patio(false)
    // Dark blue classroom board and graphite sketches, no lettering.
    rect(0,0,1050,778,grad(1020,0,1050,0,'#6f3b29','#d88a45','#ffe89a','#80452a'))
    rect(0,0,1019,720,grad(0,727,1042,0,'#132b50','#164469','#156480','#4c9492'))
    for(let j=0;j<164;j++){
      const x=noisy(489+j)*987,y=noisy(j*91)*699
      paint('M'+x+' '+y+'q-29 18 -161 21','#ddfff009',3+noisy(j*23)*17)
    }
    draw(695,248,-.065,1,()=>{
      const chalk='#fff7ca73'
      paint('M-281 60L-139 -21L-37 57L71 -26L183 53L285 -30M-281 60L183 53M-209 -35L-139 -21L285 -30',chalk,4)
      paint('M-282 92H188M-265 81L-280 92L-265 104M170 82L186 91L171 101','#e8ffc64c',3)
      for(let j=0;j<4;j++)paint('M'+(-135+123*j)+' -90v45m-7 -9l7 10 7 -10',chalk,3)
    },.62)
    rect(0,678,1049,36,grad(0,678,0,714,'#f8c37d','#b05c2e','#613531'))
    for(let i=0;i<5;i++)draw(621+i*75,670,(noisy(i)-.5)*.13,1,()=>rect(-30,-8,60,16,[cream,sun,'#ffc490','#d1f1ff',cream][i],5))
    // A drafting triangle and chalk circular arc.
    draw(893,527,-.26,1,()=>{
      paint('M-114 -134L32 37H-128Z','#ffde7e88',5)
      paint('M-96 -70L-19 14H-104Z','#ffde7e55',3)
      for(let i=1;i<14;i++)paint('M'+(-129+i*11)+' 36v-9','#ffdd8d86',2)
    })
    // Sunlit maple tabletop and long window shadows.
    rect(0,715,1920,365,grad(950,724,966,1080,'#af764c','#df9e58','#f1bb73','#d58744'))
    for(let j=0;j<322;j++){
      const x=noisy(j*147)*1920,y=714+noisy(j*37)*367
      paint('M'+x+' '+y+'q78 -3 250 '+(noisy(j+8)*14-7),j%3?'#ffefb339':'#82402521',1+noisy(j)*3)
    }
    for(const y of [747,835,972]){
      rect(0,y,1920,3,'#9c553d88');rect(0,y+4,1920,2,'#ffd99977')
    }
    poly([[1182,715],[1477,715],[949,1080],[467,1080]],'#fff69657')
    poly([[1513,715],[1842,715],[1449,1080],[1026,1080]],'#fffabb75')
    poly([[1900,715],[1920,715],[1920,1080],[1530,1080]],'#ffec935c')
    for(let j=0;j<21;j++)oval(403+noisy(52+j)*582,792+noisy(j+66)*238,31+noisy(j)*24,8,'#39405013',-.3)
    // A bottle with stems, a curling notebook and a sharpened yellow pencil.
    draw(727,752,0,1,()=>{
      oval(-98,0,146,23,'#6536455c')
      paint('M-31 -226V-160Q-38 -142 -71 -123L-69 -9Q1 15 68 -8L71 -117Q42 -141 30 -160L31 -226Z','#a8e1e368')
      paint('M-68 -83L70 -82L67 -12Q4 14 -68 -10Z','#69a8cb96')
      paint('M55 -19L57 -103M-47 -124L-26 -153M-32 -211H28','#fff5ca8b',7)
      for(let j=0;j<6;j++){
        const x=252*noisy(17+j)-120,y=-295-107*noisy(j+88)
        paint('M-7 -27 Q'+(-x*.55)+' -231 '+x+' '+y,'#4a7942',3)
        draw(x,y,(x<0?-1:1)*1.2*noisy(18+j),1,()=>{
          paint('M0 0 Q-48 -46 1 -113 Q58 -38 0 0',grad(0,0,38,-90,'#36664a','#8aab42','#dbe052'))
          paint('M0 -7Q2 -68 2 -88','#fffbb47d',2)
        })
      }
      rect(-38,-226,76,19,'#bbe5dd8b',4)
    })
    draw(775,959,-.11,.88,()=>{
      paint('M-243 -69L132 -85L341 34L-77 72Z','#9b612f')
      paint('M-237 -85L149 -101L334 15L-69 63Z','#fff6d9')
      for(let i=0;i<9;i++)paint('M'+(-176+i*18)+' '+(-65+12*i)+'l310 -28','#5086b765',1.4)
      draw(-15,-7,-.14,1,()=>{
        rect(-138,0,275,21,'#63381e50',7);rect(-152,-11,295,22,'#ce681b')
        rect(-152,-10,295,10,'#ffda41');rect(-150,-1,291,5,'#f99426')
        rect(-162,-11,27,22,'#f07b59',3);rect(-139,-12,24,24,'#b1bdc4',2)
        paint('M142 -11L182 0L142 11Z','#f8c990');paint('M168 -4L182 0L168 4Z','#273048')
      })
    })
    grain(7)
  }
  // Oblique projection of the two supports, folded sheet and test loads.
  const P=(x,z,h=0)=>[1387+.86*x+.49*z,539+.18*x-.48*z-h]
  function books(){
    for(const side of [-1,1]){
      const cx=350*side
      const [X,Y]=P(cx,0,-269)
      oval(X-77,Y+18,270,98,'#713f3257',.07)
      oval(X-4,Y+9,196,74,'#562f355a',.06)
      for(let i=4;i>=0;i--){
        const n=(i*3+(side+1))%5
        const [color,shade,trim]=[
          ['#2161d0','#153074','#7eceff'],['#ffb41e','#a44d1d','#ffe66f'],
          ['#126391','#193767','#8bd5d1'],['#d34a32','#772137','#ffa64b'],
          ['#265b8e','#18224c','#64b3dd']
        ][n]
        const x=cx+(i?(noisy(i+side*4)-.5)*38:0),w=115+i*2
        const z=-188-(i?noisy(44+i*side)*32:0),a=x-w,b=x+w,f=z+385
        const h=-54*i,d=h-53
        const quad=(A,B,C,D,col)=>poly([P(...A),P(...B),P(...C),P(...D)],col)
        quad([a,z,h],[b,z,h],[b,f,h],[a,f,h],grad(X-139,Y-294,X+117,Y-242,color,trim))
        quad([a,z,h],[b,z,h],[b,z,d],[a,z,d],shade)
        quad([b,z,h],[b,f,h],[b,f,d],[b,z,d],color)
        quad([b,z+9,h-5],[b,f-7,h-5],[b,f-7,d+5],[b,z+9,d+5],grad(X+7,Y,X+220,Y,'#d99e55','#fff3cb','#f9da8d'))
        for(let j=0;j<7;j++)poly([P(b,z+10,h-6-j*6),P(b,f-9,h-6-j*6)],'#ab602c60',1)
        quad([a,z,h-3],[b,z,h-3],[b,z,d+8],[a,z,d+8],color)
        for(const l of [a+20,a+29,b-16])poly([P(l,z,h-6),P(l,z,d+10)],sun,3)
        poly([P(a,z,h-2),P(b,z,h-2),P(b,f,h-2)],trim,3)
        poly([P(a+48,z,h-15),P(a+100,z,h-15)],cream,5)
        poly([P(a+48,z,h-24),P(a+150,z,h-24)],trim,3)
        if(i===0){
          const [u,v]=P(b,z+100,h-28)
          draw(u,v,.12,1,()=>paint('M0 0L26 -13Q35 1 34 16V87L17 72L1 90V27Q3 4 0 0',side>0?red:sun))
        }
      }
    }
  }
  function coin(x,y,r=36){
    draw(x,y,0,r/36,()=>{
      const brass=grad(-36,0,36,0,'#974008','#f79e10','#ffed67','#e87908','#91450d')
      oval(0,-1,36,12,'#98531d')
      rect(-36,-12,72,11,brass)
      oval(0,-1,36,11,brass)
      for(let j=1;j<20;j++){
        const a=cos(j*pi/20)*36,b=sin(j*pi/20)*11
        poly([[a,b-10],[a,b-3]],'#aa501185',1.25)
      }
      oval(0,-12,36,12,'#fff9a1')
      oval(0,-13,34,10,grad(-34,-12,35,-12,'#ffc039','#ffec77','#ffad00'))
      oval(0,-13,26,8,'#e4981e')
      oval(0,-12,24,7,'#ffdb4f')
      paint('M-15 -13H-5L0 -17L5 -13H15L7 -11L9 -8L0 -10L-9 -8L-7 -11Z','#d67e16')
    })
  }
  function cup(x,y,t){
    draw(x,y,0,1,()=>{
      oval(0,-1,77,19,'#26446c77')
      oval(0,-182,92,28,cream)
      oval(0,-181,86,21,grad(-87,0,86,0,'#7e4e2c','#bf9054','#ffdc8a'))
      for(let i=0;i<3;i++){
        const f=sat((t-.15-i*.79)/.66)
        draw(0,0,0,1,()=>coin((i-1)*33,-438+290*f*f,28),ease(f,0,.23))
      }
      const body='M-92 -182C-78 -149 78 -149 92 -182L67 -7C60 18 -60 18 -67 -7Z'
      paint(body,grad(-89,0,89,0,navy,accent,'#267de9','#6dcaff'))
      paint('M-89 -163C-58 -132 58 -132 89 -163L86 -145C51 -119 -51 -119 -86 -145Z',sun)
      paint('M-69 -24Q-4 3 69 -24L67 -7C60 18 -60 18 -67 -7Z',cream)
      paint('M-92 -182C-78 -149 78 -149 92 -182','#fff6cc',9)
      oval(0,-79,37,39,cream)
      paint('M0 -109L8 -88L30 -87L13 -71L18 -51L0 -63L-18 -51L-13 -71L-30 -87L-8 -88Z','#ffb81f')
      paint('M-56 -116L-50 -56','#6ebbfd83',4)
      paint('M66 -112L59 -54','#fffed66b',7)
    })
  }

  function experiment(s,t){
    books()
    // Two short bends along the long edges keep the middle sheet flat.
    // The subsequent accordion is a separate experiment.
    if(s===6){
      const theta=1.49*ease(t,.2,2.12)
      const face=(z,h)=>[P(-324,z,h),P(324,z,h)]
      function sheet(a,b,fill){
        poly([...a,...b.slice().reverse()],fill)
        poly(b,'#2c5fa6',2)
      }
      const dz=57*cos(theta),dh=57*sin(theta)
      sheet(face(171+dz,dh),face(171,0),grad(1113,0,1665,0,'#76b9ef','#d8eeff'))
      sheet(face(171,0),face(-171,0),grad(1095,0,1689,0,'#b6deff','#f8fffc','#fffde8','#fffaca'))
      for(const z of [-171,171])draw(0,0,0,1,()=>poly(face(z,0),red,4,[11,9]),1-ease(t,1.3,2.5))
      for(let j=0;j<5;j++){
        const [x,y]=P((j-2)*91,0)
        const f=sat((t-2.22-j*.54)/.5)
        draw(0,0,0,1,()=>{
          oval(x-7,y+3,47,14,'#203e6755')
          coin(x,y-294*(1-f*f),36)
        },ease(f,0,.2))
      }
      sheet(face(-171,0),face(-171-dz,dh),grad(1095,0,1689,0,'#2355af','#81b6f3','#c4ebfc'))
      return
    }
    const folded=s===1||s===5?0:s===2?ease(t,.25,2.91):1
    const angle=folded*.81
    const dz=57*cos(angle),rise=57*sin(angle)
    const sag=s===1?48*ease(t,.87,1.42)+103*ease(t,2.09,2.76):0
    const bend=x=>-sag*Math.pow(sat(1-(x/235)**2),2)
    // Allow both ends of the sheet to slip inwards as the span sags.
    let halfSpan=324
    if(sag>0)for(let i=0;i<235;i+=5)halfSpan+=5-Math.hypot(5,bend(i+5)-bend(i))
    const face=(index,x,dh=0)=>P(x,(index-4)*dz,bend(x)+(index%2)*rise+dh)
    for(const side of [-1,1]){
      const a=side*235,b=side*halfSpan
      poly([face(0,a),face(8,a),face(8,b-25,-5),face(0,b-25,-5)],'#1024598c')
    }
    const trace=j=>{
      const p=[face(j,-halfSpan)]
      if(sag>0)for(let x=-235;x<=235;x+=10)p.push(face(j,x))
      p.push(face(j,halfSpan));return p
    }
    for(let j=7;j>=0;j--){
      const a=trace(j),b=trace(j+1)
      const shape=[...a,...b.slice().reverse()]
      poly(shape,grad(1095,0,1689,0,'#b6deff','#f8fffc','#fffde8','#fffaca'))
      if(j%2===0)draw(0,0,0,1,()=>{
        poly(shape,grad(1150,0,1658,0,'#71a8df','#96c9ef','#c2e5ff','#e2f1ff'))
        const [x,y]=a[0]
        poly(shape,grad(x,y,x+15,y-63,'#1c4b90cc','#2258a644','#b7e5fc00','#fffbd13b'))
      },folded)
      if(sag>0)poly(shape,grad(1270,0,1480,0,'#2863ac00','#3560a445','#2863ac00'))
      if(j===0||folded>0){
        poly(a,j%2?'#ffffeb':'#4468a2',j%2?3:1.6)
        poly([a[a.length-1],b[b.length-1]],'#fffdda',3)
      }
      if(s===2&&j>0)draw(0,0,0,1,()=>poly(a,j%2?accent:'#e57420',2.5,[12,10]),1-ease(t,1.3,2.6))
    }
    poly(trace(0),'#fffbd7',4)
    if(s===1){
      const [x,y]=P(0,0,-sag)
      draw(0,0,0,1,()=>poly([P(-235,-228),P(235,-228)],'#ffd86c',3,[10,10]),ease(t,1.05,1.56))
      draw(0,0,0,1,()=>oval(x-8,y+2,54,16,'#34397062'),ease(t,.23,.87))
      for(let j=0;j<2;j++){
        const start=.17+j*1.22,f=sat((t-start)/.7)
        const drop=j?347:314
        draw(0,0,0,1,()=>coin(x+7*j,y-13*j-drop*(1-f*f),43),ease(t,start,start+.21))
      }
    }
    if(s===3){
      for(const side of [-1,1]){
        const [x,y]=P(166*side,side*20,rise)
        oval(x-10,y+7,55,18,'#25458c66')
        for(let j=0;j<(side>0?4:3);j++)coin(x+5*cos(j*4),y-12*j,42)
      }
      cup(...P(0,0,rise+3),t)
    }
  }
  function plane(x,y,r,z){
    draw(x,y,r,z,()=>{
      paint('M-115 -72L146 -11L-59 -7Z',cream)
      paint('M-59 -7L146 -11L-45 47Z','#2156ac')
      paint('M-59 -7L146 -11L-80 24Z','#6aa8ef')
      paint('M-45 47L-20 4L146 -11Z','#143d94')
      paint('M-107 16L146 -11L-33 1Z','#fff')
      paint('M-118 5L146 -11L-46 31Z',grad(-90,0,80,0,'#fef9ec','#ffdf6a','#ffb526'))
      paint('M-115 -72L146 -11L-118 5','#fffef4',2)
    })
  }
  function exhibition(){
    stock.dusk??=surface(1920,1080,()=>{patio(true);grain(7)})
    g.drawImage(stock.dusk,0,0)
    const line=x=>289-((x-1350)/114)**2
    const string=[]
    for(let x=-70;x<2010;x+=20)string.push([x,line(x)])
    poly(string,'#442338',5)
    const banner=[]
    for(let i=0;i<23;i++){
      const x=i*96+14,y=179-.00021*(x-1230)**2
      banner.push([x,y])
      const flag=43+15*sin(time*3+i+phase)
      draw(x,y,-.00042*(x-1230),1,()=>{
        const ink=[red,sun,accent,cream,'#49bbb4'][i%5]
        poly([[-40,0],[40,0],[flag-46,89+11*sin(i+time*2.9)]],ink)
        poly([[-40,0],[flag-46,89+11*sin(i+time*2.9)],[-19,0]],'#49233730')
      })
    }
    poly(banner,'#482943',4)
    const key=accent+scene
    if(stock.photoColor!==key){
      stock.photos=(scene===8?[3,0,1]:[1,0,3]).map(s=>surface(560,406,()=>{
        g.scale(.52,.52);g.translate(-850,-215)
        g.drawImage(stock.room,0,0)
        experiment(s,4)
      }))
      stock.photoColor=key
    }
    for(let i=0;i<3;i++){
      const x=[993,1796,1390][i],y=line(x)
      const scale=i===2?1:.71
      draw(x,y,[.151,-.168,-.071][i]+.025*sin(time*1.9+i+phase),scale,()=>{
        rect(-298,27,611,517,'#46233e50',4)
        rect(-304,5,608,512,'#fff5d6',4)
        rect(-281,29,562,408,'#cba071')
        g.drawImage(stock.photos[i],-280,30)
        rect(-280,30,560,406,grad(-305,10,107,450,'#fff6ca4a','#ffba2e03','#9a311326'))
        draw(0,478,0,.62,()=>{
          for(let j=-2;j<=2;j++)flash(j*68,0,25-6*Math.abs(j),i===2?'#db8418':accent)
        })
        draw(0,-4,.02,1,()=>{
          rect(-14,-34,32,88,'#88412c',5)
          rect(-17,-34,27,85,'#ffbc61',3)
          rect(-11,-34,4,80,'#ffe29f')
          oval(-4,0,7,7,'#744237')
        })
      })
    }
    const t=Math.min(1.21,time/6)
    plane(1086+789*t,800-548*t*t-30*sin(t*4.6),-.19-.64*t,.83-.30*t)
  }
  g.save()
  try{
    g.lineJoin='round';g.lineCap='round'
    stock.room??=surface(1920,1080,laboratory)
    const zoom=1+.045*ease(time,0,8)
    draw(1390*(1-zoom),547*(1-zoom),0,zoom,()=>{
      if(scene===4||scene===8)exhibition()
      else{
        g.drawImage(stock.room,0,0)
        if(scene===7){
          experiment(1,4)
          draw(1412,260+9*sin(time*1.6),-.052,1,easingBubble,ease(time,.6,1.05))
          function easingBubble(){
            paint('M-60 -92H70Q129 -92 129 -35V20Q129 76 70 76H21L-8 114L-12 76H-60Q-120 76 -120 15V-34Q-120 -92 -60 -92',cream)
            paint('M-23 -33C-26 -75 62 -73 32 -28Q0 -8 0 6',navy,15)
            oval(0,33,9,9,accent)
          }
        }else experiment(scene,time)
        if(scene===0){
          const t=sat(time/7)
          draw(0,0,0,1,()=>{
            paint('M716 454C1031 280 1175 393 1108 301C1054 231 1024 414 '+(1276+317*t)+' '+(303-91*t+28*sin(t*6)),cream,3,[9,15])
          },.8)
          plane(1367+315*t,284-91*t+28*sin(t*6),-.29+cos(t*7)*.13,1.07-.22*t)
        }
        if(scene===2){
          draw(0,0,0,1,()=>{
            for(const a of [-1,1]){
              const [x,y]=P(0,a*(325-50*ease(time,.12,2.68)),95)
              draw(x,y,-.5+(a>0?pi:0),1,()=>{
                paint('M-71 0L-11 0L-25 -15M-11 0L-25 15',navy,12)
                paint('M-71 0L-11 0L-25 -15M-11 0L-25 15',sun,7)
              })
            }
          },1-ease(time,2,2.87))
        }
        if(scene!==1&&scene!==7){
          for(let j=0;j<4;j++){
            const r=18*Math.pow(.5+.5*cos(time*3+j+phase),4)
            flash([1212,1565,1587,1140][j],[425,500,510,391][j]-(scene===3?84:0),r+1,cream)
          }
        }
      }
      for(let j=0;j<61;j++){
        const x=780+1152*noisy(j*12)+18*sin(j+time*.7)
        const y=998*noisy(j*14)+25*cos(j+time*.61+phase)
        oval(x,y,1+2*noisy(j*44),1+3*noisy(j*44),'#fff1bf96',.35)
      }
    })
  }finally{g.restore()}
}

// Layered contours of a torus, with the three typing dots at its centre.
// With a report, the radii carry the distribution of the 24 hours.
const PI=Math.PI, TAU=2*PI
function art(ctx,x,y,radius,b=null) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(radius/420,radius/420)
  let seed = 337
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const color = (x,y,z,w,stops) => {
    const g=ctx.createLinearGradient(x,y,z,w)
    for (const [t,c] of stops) g.addColorStop(t,c)
    return g
  }
  const colors = [[0,'#4c75ff'],[.15,'#6cefff'],[.33,'#7285ff'],[.51,'#b997ff'],[.7,'#ff8ecd'],[.87,'#ffb079'],[1,'#fff5b8']]
  const ink=color(-310,230,290,-240,colors)
  const glow = ctx.createRadialGradient(0,0,15,0,0,401)
  glow.addColorStop(0,'#5741fc22')
  glow.addColorStop(.5,'#7658ff38')
  glow.addColorStop(1,'#6946ff00')
  ctx.fillStyle=glow
  ctx.fillRect(-410,-410,820,820)
  ctx.fillStyle=ink
  for(let i=0;i<3800;i++) {
    const a=random()*TAU, r=130+random()*288
    ctx.globalAlpha=random()**2 * .8
    ctx.beginPath()
    ctx.arc(Math.cos(a)*r,Math.sin(a)*r,.24+random()**4*1.38,0,TAU)
    ctx.fill()
  }
  const peak=b?Math.max(...b.hours):1
  function sample(a,t) {
    const h=(a/TAU*24+30)%24, k=Math.floor(h), m=h-k
    const hour=b?((1-m)*b.hours[k]+m*b.hours[(k+1)%24])/peak:0
    const w= a*3+1.12+.35*Math.sin(2*a)
    const fold=t+1.1*Math.sin(w)+.55*Math.cos(2*a-.8)
    const rad=230+18*Math.sin(4*a-.1)+16*Math.sin(3*a+.9)+
      (91+19*Math.sin(3*a-.55))*Math.cos(fold)+29*Math.cos(w+t*2)+hour*43
    const bend=55*Math.sin(fold)+32*Math.sin(a*2+t)
    return [rad*Math.cos(a)+.43*bend,rad*Math.sin(a)*.96+.67*bend]
  }
  ctx.strokeStyle=ink
  ctx.globalCompositeOperation='screen'
  for (let j=0;j<236;j++) {
    const t=j/236*TAU
    ctx.globalAlpha=(.26+.13*Math.sin(t+.3))*(j%5===0?1.2:.8)
    ctx.lineWidth=j%5===0?1.22:.78
    ctx.beginPath()
    for(let i=0;i<550;i++) {
      const [px,py]=sample(i/550*TAU,t)
      if(i) ctx.lineTo(px,py)
      else ctx.moveTo(px,py)
    }
    ctx.closePath()
    ctx.stroke()
  }
  for(let i=0;i<36500;i++) {
    const a=random()*TAU
    const [px,py]=sample(a,TAU*random())
    const drift=random()**4*38+1.4
    const s=random()**2*1.6+.44
    ctx.globalAlpha=random()**2*.9
    ctx.fillRect(px+drift*(random()-.5),py+drift*(random()-.5),s,s)
  }
  ctx.globalAlpha=1
  ctx.fillStyle='#fffbf6'
  function star(x,y,r) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(r,r)
    ctx.beginPath()
    ctx.moveTo(0,-1.25)
    ctx.bezierCurveTo(.1,-.2,.2,-.12,1,0)
    ctx.bezierCurveTo(.2,.12,.1,.2,0,1.25)
    ctx.bezierCurveTo(-.1,.2,-.2,.12,-1,0)
    ctx.bezierCurveTo(-.2,-.12,-.1,-.2,0,-1.25)
    ctx.fill()
    ctx.restore()
  }
  for(const [x,y,r] of [[235,-265,15],[260,-240,5],[-306,-156,9],[276,207,10],[-192,292,13],[96,-365,6],[-326,60,5],[363,-5,5],[-111,-88,5]]) star(x,y,r)
  ctx.shadowBlur=18
  ctx.shadowColor='#bca2ff'
  for(const i of [-1,0,1]) {
    ctx.beginPath()
    ctx.arc(i*37,0,11,0,TAU)
    ctx.fill()
  }
  ctx.restore()
}
function drawArt(canvas,b) {
  canvas.width=canvas.height=1420
  art(canvas.getContext('2d'),710,710,710,b)
}
function poster(b,style,demo) {
  const c=document.createElement('canvas')
  c.width=1080
  c.height=1440
  const ctx=c.getContext('2d')
  const bg=ctx.createLinearGradient(0,0,1080,1440)
  bg.addColorStop(0,'#080929')
  bg.addColorStop(.5,'#24205d')
  bg.addColorStop(1,'#0b0c35')
  ctx.fillStyle=bg
  ctx.fillRect(0,0,1080,1440)
  function print(s,x,y,size,color='#fff',weight=600,align='center') {
    ctx.fillStyle=color
    ctx.font=weight+' '+size+'px "Avenir Next","PingFang SC","Microsoft YaHei",sans-serif'
    ctx.textAlign=align
    ctx.fillText(s,x,y)
  }
  print('回声录',70,94,40,'#fff',700,'left')
  print((demo?'示例数据  /  ':'')+(b.year?b.year+' 年':'历年')+'对话回顾',1010,94,32,'#cdcced',500,'right')
  art(ctx,540,527,424,b)
  print(style.title,540,1035,95)
  print('我和 ChatGPT 聊过的日子',540,1106,36,'#d1ccff',500)
  ;[[b.days,'活跃天数'],[b.chats,'对话数'],[b.total,'我发的消息']].forEach(([n,label],i)=>{
    const txt=n.toLocaleString('en')
    print(txt,215+i*325,1262,Math.min(72,455/txt.length),'#fff',700)
    print(label,215+i*325,1330,32,'#cdc5f2',400)
  })
  return c
}

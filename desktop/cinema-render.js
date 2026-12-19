// A deterministic timeline for the editor, live recording and still previews.
// Only the edited draft is passed here; there is no reader or history access.
const cinemaCuts=[0,.105,.23,.365,.50,.65,.80,.92,1]
const cinemaThemes={bridge:'纸桥工坊',game:'像素冒险',physics:'物理教室',code:'创作桌面',photo:'胶片相册',study:'书桌灯火',daily:'山海来信'}
function cinemaPaint(canvas,d,seconds){
  const g=canvas.getContext('2d',{alpha:false})
  const tall=d.tall, W=tall?1080:1920,H=tall?1920:1080
  const pi=Math.PI, cream='#fff9e6',saffron='#ffdc4d',navy='#132757',green='#0f453b'
  const t=Math.max(0,Math.min(seconds,d.duration)),p=t/d.duration
  const k=cinemaCuts.slice(1,-1).filter(v=>p>=v).length
  const u=t-cinemaCuts[k]*d.duration, left=cinemaCuts[k+1]*d.duration-t
  const sceneIndex=[1,3,4,6].indexOf(k)
  const alt=d.scenes?.[sceneIndex]
  const shot=d.aiShots?.[k],scene=shot&&d.theme==='auto'?shot.scene:null
  const words=shot?shot.caption+' '+shot.voice:''
  const bridgeIndex=scene==='fold'&&/两边|两侧|折边/.test(words)?6:
    scene==='auto'&&d.scenes?.[k]==='fallen'?7:
    scene==='exhibit'&&/塌|没撑|失败/.test(words)?8:
    ({cover:0,plain:5,fall:1,fold:2,load:3,exhibit:4})[scene]
  const topic=scene?(Number.isInteger(bridgeIndex)?'bridge':scene==='letter'?'letter':d.scenes?.[k]||'daily'):
    d.theme===d.originalTheme&&d.theme!=='bridge'&&alt&&alt!=='daily'&&d.lines[sceneIndex]?.text?alt:d.theme
  const chalk=topic==='physics',game=topic==='game'
  const phase=u/(u+left)
  const font='"Avenir Next","PingFang SC","Microsoft YaHei",system-ui,sans-serif'
  const pen='"Hannotate SC","Kaiti SC","KaiTi","PingFang SC","Microsoft YaHei",sans-serif'
  const clip=x=>Math.max(0,Math.min(1,x))
  const ease=x=>1-(1-clip(x))**3
  const pop=x=>{const a=clip(x)-1;return 1+2.4*a**3+1.4*a*a}
  const paint=(x,y,r,z,fn,a=1)=>{
    if(a<=0||z<=0)return
    g.save();g.globalAlpha*=clip(a);g.translate(x,y);g.rotate(r);g.scale(z,z);fn();g.restore()
  }
  const rect=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,Math.max(0,r),0,pi*2);g.fill()}
  const line=(path,c,width=4,fill=false)=>{
    if(fill){g.fillStyle=c;g.fill(new Path2D(path))}
    else {g.strokeStyle=c;g.lineWidth=width;g.stroke(new Path2D(path))}
  }
  const gradient=(x,y,x2,y2,...colors)=>{
    const gr=g.createLinearGradient(x,y,x2,y2)
    colors.forEach((col,i)=>gr.addColorStop(i/(colors.length-1),col));return gr
  }
  const setFont=(px,weight=730,f=font)=>{g.font=weight+' '+px+'px '+f}
  const type=(str,x,y,px,c=cream,align='left',max=W,weight=730,f=font)=>{
    setFont(px,weight,f);g.textAlign=align;g.textBaseline='alphabetic'
    g.fillStyle=c;g.fillText(String(str),x,y,max)
  }
  const star=(x,y,r,c)=>paint(x,y,.13*Math.sin(t*2+x),r*(1+.13*Math.sin(x+t*3)),()=>line('M0 -1Q.08 -.08 1 0Q.08 .08 0 1Q-.08 .08 -1 0Q-.08 -.08 0 -1',c,1,true))
  function plane(x,y,z,a){
    paint(x,y,a,z,()=>{
      line('M-121 -35L133 -61L-18 66L-32 13Z',cream,0,true)
      line('M-32 13L133 -61L4 21L-18 66Z','#aac9ff',0,true)
      line('M-10 30L-18 66L19 37Z','#3459ac',0,true)
      line('M-5 24L133 -61L65 62Z','#fffcf0',0,true)
    })
  }
  function letter(x,y,z,rot){
    paint(x,y,rot,z,()=>{
      line('M-185 0V-64L0 -181L185 -64V0Z','#eb5b2a',0,true)
      rect(-165,-150,330,227,'#fff9df',14)
      type(d.year||'回声录',0,-59,78,'#2349b4','center',288,810)
      rect(-185,-42,370,161,'#f86838',13)
      line('M-185 -54L0 33L185 -54V32H-185Z','#bc3522',0,true)
      line('M-185 -54L0 42L185 -54V116H-185Z','#fa5833',0,true)
      dot(0,32,42,saffron)
      line('M-13 30L-4 40 14 22',navy,7)
    })
  }
  function brand(color){
    const x=tall?64:94,y=tall?97:92
    paint(x,y-13,0,1,()=>{
      line('M0 24L4 10C-10 -26 40 -41 49 -6C56 17 28 31 14 21Z M13 7Q20 -19 35 -4Q43 6 31 12Q22 16 20 7Q19 1 26 1Q30 1 29 5',color,4.3)
      type('回声录',70,16,40,color)
      rect(217,-19,2,34,color);type(d.partial?'我的对话片段':'我的年度电影',247,13,31,color,'left',320,550)
    })
  }
  function ribbon(x,y,ww,cc){
    const z=ease((u-.47)/.55)
    paint(x,y,0,z,()=>line('M0 3Q'+ww*.43+' -22 '+ww+' -7Q'+ww*.56+' -2 0 11Z',cc,1,true))
  }
  // Studio, film camera and reading desk in layered vector shapes.
  function studio(){
    const a=topic==='code',book=topic==='study',photo=topic==='photo'
    const late=p>.74
    const deep=late?'#151648':a?'#132a6a':book?'#442044':'#123761'
    const base=late?'#784785':a?'#3b58bf':book?'#ba5554':'#27768f'
    rect(0,0,1920,1080,gradient(0,120,1910,750,deep,deep,base))
    const panel=gradient(0,90,0,875,...(late?['#382c85','#a464a9','#ffb462']:['#558cef','#8dd6ec','#fff0af']))
    g.save()
    g.beginPath();g.roundRect(1020,82,804,810,[356,356,25,25]);g.clip()
    rect(1000,0,880,990,panel)
    dot(1550+40*Math.cos(p*3),250+210*p,99,cream)
    for(let j=0;j<36;j++){
      const x=1050+j*23,y=154+(j*167)%561
      if(j%5===0)star(x,y,7,cream)
      else dot(x,y,1.4+(j%3),cream+'a4')
    }
    for(let j=0;j<3;j++){
      const path=['M920 692']
      for(let x=900;x<1900;x+=8)path.push('L'+x+' '+(581+j*97+79*Math.sin(x*.009+4*j+t*.064)+28*Math.cos(x*.023+j)))
      line(path.join(' ')+'L1910 960H920Z',['#7065bb','#364b94','#20315f'][j],0,true)
    }
    g.restore()
    if(topic==='daily'){
      for(let j=0;j<4;j++)line('M980 '+(830+56*j)+'q130 -66 260 0t260 0t260 0t260 0','#77ccdb8a',6)
      letter(1380,646+26*Math.sin(t*1.9),1.63,-.16)
      plane(1180+500*(.5+.5*Math.sin(t*.47)),235+53*Math.cos(t*.97),.72,-.24)
      return
    }
    rect(900,852,1120,270,gradient(0,852,0,1120,'#eead69','#c86b45'))
    line('M900 943H1920 M900 1037H1920','#51214355',3)
    g.beginPath();g.ellipse(1424,913,441,57,0,0,2*pi);g.fillStyle='#401d615b';g.fill()
    if(a){
      paint(1398,610,-.032,1,()=>{
        rect(-408,-298,816,551,'#09183d',36)
        rect(-392,-281,784,516,'#c4d7fd',24)
        rect(-385,-275,770,506,'#0f2353',21)
        rect(-380,-265,760,54,'#1d3970',16)
        for(let i=0;i<3;i++)dot(-341+i*28,-237,8,['#ff734e',saffron,'#4ed3ad'][i])
        type('⌘',-342,-138,48,'#94b6fc')
        const cols=['#79cbc8','#f6b77c','#a597fd','#f9e8cd','#84aef9']
        for(let i=0;i<8;i++){
          const n=Math.floor((t*2)%8),y=-77+i*37,x=-340+(i%3)*15
          const span=104+i*53%123
          rect(x,y,span*(n===i?.31+.69*((t*2)%1):1),13,cols[i%5],5)
          if(n!==i)rect(x+span+10,y,41,13,'#d5e5ff72',5)
          else rect(x+span*(.31+.69*((t*2)%1))+8,y-4,6,21,cream)
        }
        paint(159,0,.04*Math.sin(t),.9+.055*Math.sin(t*1.8),()=>{
          rect(-186,-185,372,372,'#2451e5',29)
          for(let i=0;i<4;i++)star(i%2?139:-148,i%3?106:-112,15,saffron)
          letter(0,20+10*Math.sin(t),.77,-.1)
        })
        line('M-405 241H405L468 283H-468Z','#e3edff',0,true)
        rect(-469,281,938,23,'#8da6de',11)
        rect(-76,251,152,17,'#96aadb',8)
      })
      plane(1618+111*Math.sin(t*.66),211+42*Math.sin(t*1.1),.78,-.15)
      if(k===3||k===4||k===6){
        const n=ease((u+.06)/.7)
        paint(1460+446*(1-n),493+24*Math.cos(t*1.6),-.07+.02*Math.sin(t),.95,()=>{
          rect(-310,-253,647,474,'#0d24533a',28)
          rect(-327,-278,647,474,cream,28)
          rect(-327,-278,647,91,'#cfe3ff',28)
          rect(-327,-231,647,44,'#cfe3ff')
          for(let i=0;i<3;i++)dot(-277+i*36,-230,10,['#fb6c44','#ffbe3d','#19ae87'][i])
          if(k===6){
            letter(-4,-3+8*Math.sin(t*2),.91,-.09)
            star(-219,-78,35,'#eda62c');star(197,52,32,'#2867cf')
          }else{
            for(let j=0;j<3;j++){
              const pos=-98+j*99,v=ease((u-.15*j)/.89)
              rect(-269,pos-38,525,73,'#dee6ff',21)
              rect(-246,pos-11,(213+j*82)*v,21,['#2150cc','#078661','#fc704a'][j],10)
              if(v>.85){
                dot(211,pos-1,23,'#1b805b')
                line('M200 '+(pos-1)+'l8 9 14 -17',cream,5)
              }
            }
          }
        },n)
        if(k===6)plane(1495+198*Math.sin(t*2),291+79*Math.cos(t*2.4),1.13,-.2)
      }
    }else if(photo){
      paint(1398,634,.04*Math.cos(t),1.2,()=>{
        rect(-282,-166,564,358,'#15254a',44)
        rect(-171,-230,227,92,'#162950',35)
        rect(-279,-146,558,86,cream,21)
        rect(134,-194,99,32,navy,8)
        dot(-212,-8,16,'#fc613e')
        for(const [r,c]of [[187,'#0c1a36'],[176,cream],[162,'#092047'],[135,'#305991'],[122,'#13204b'],[88,'#274e87'],[65,'#0d1640']])dot(20,19,r,c)
        dot(57+22*Math.sin(t),-24,39,'#9af4e59c')
        dot(3,58,19,'#ffc2e08c')
        rect(-117,-221,122,63,'#5876b0',15)
        rect(-100,-212,88,44,'#121543',8)
      })
      star(1724,437,24+45*Math.max(0,Math.cos(t*3))**11,cream)
      for(let i=0;i<3;i++)paint(1126+i*240,263+26*Math.sin(i+t),.23*(i-1),1,()=>{
        rect(-96,-106,192,220,cream,6);rect(-82,-93,164,161,[navy,'#498add','#f88162'][i],4)
        dot(27,-48,24,saffron)
        line('M-82 48L-26 -31L30 34L60 -9L82 29V68H-82Z','#254074',1,true)
      })
    }else{
      for(let i=0;i<3;i++)paint(1370+15*Math.cos(i*3),871-i*77,0,1,()=>{
        rect(-360,-51,720,77,[navy,'#1c775e','#ca4642'][i],14)
        rect(-310,-41,660,55,cream,8)
      })
      paint(1376,552,-.12+.04*Math.sin(t),1,()=>{
        for(const s of [-1,1]){
          g.save();g.scale(s,1)
          line('M0 -141 Q132 -245 335 -170L367 148Q161 69 0 164Z',cream,1,true)
          for(let i=0;i<6;i++)line('M44 '+(-126+41*i)+'q115 -49 244 -10',i===4?saffron:'#6491bf',i===4?14:6)
          g.restore()
        }
        rect(-6,-146,12,308,'#cba979')
        line('M35 113l1 137 27 -24 27 24V96Z','#f24f30',1,true)
      })
      plane(1610+100*Math.sin(t),268+50*Math.sin(t*1.5),.86,-.41)
    }
  }
  function storyLetter(){
    rect(0,0,1920,1080,gradient(420,0,1600,1080,'#091f48','#253f84','#856195','#ea996d'))
    for(let j=0;j<45;j++){
      const x=886+1045*(.5+.5*Math.sin(j*6.67))
      const y=(j*321+t*9)%1090
      if(j%8===0)star(x,y,14,cream)
      else dot(x,y,1+j%4,'#ffefb780')
    }
    for(let j=0;j<4;j++){
      const start=925+j*43
      line('M0 '+start+' Q1130 '+(start-308)+' 1920 '+(start-113)+'V1080H0Z',['#98668c','#63508b','#403b71','#162952'][j],0,true)
    }
    paint(1390,575+10*Math.cos(t),-.11+.03*Math.sin(t*2),pop((u+.2)/.9),()=>letter(0,0,2.02,0))
    plane(1190+420*phase,235-67*Math.sin(pi*phase),1.05,-.45+.5*phase)
    star(1725,316,41,saffron);star(1031,752,37,cream)
  }
  function world(){
    const zoom=tall?1.078:1
    paint(tall?-924:0,tall?756:0,0,zoom,()=>{
      if(topic==='bridge'){
        const id=bridgeIndex??({0:0,1:5,3:1,4:2,6:4})[k]??3
        // Hold the coin near the optical centre during its fall. Each return
        // to the desk uses a new focal length, with a slower move on the fold.
        const near=[.05,.31,.015,.22,.11,.02,.06,.11,.015],far=[0,.55,.24,0,0,.12,.18,0,.185]
        const travel=phase*phase*(3-2*phase)
        const dz=shot?near[id]+(far[id]-near[id])*travel:0
        const y=id===1?555+94*travel:id===3?458:547
        const speed=shot?([1,.66,.63,.69,1,1,.85,1,1][id]):1
        paint(-1390*dz,-y*dz,0,1+dz,()=>drawPaperBridge(g,id,u*speed,d.seed))
      }else if(topic==='letter')storyLetter()
      else if(game||chalk)cinemaWorld(g,topic,t,p)
      else studio()
    })
    const base=chalk?'#0b3734':game?'#101d4d':'#101848'
    if(shot){
      const deep=scene==='exhibit'?'#301e43':chalk?'#082f32':'#0a2048'
      if(tall){
        rect(0,0,W,757,gradient(0,0,W,720,deep,'#142949'))
        rect(0,755,W,340,gradient(0,755,0,1095,'#142949','#14294900'))
      }else{
        rect(0,0,1260,H,gradient(0,0,1260,0,deep+'ff',deep+'f6',deep+'e6',deep+'a4',deep+'00'))
      }
      return
    }
    if(tall){
      rect(0,0,W,757,base)
      rect(0,755,W,290,gradient(0,755,0,1045,base,base+'00'))
    }else{
      const c=topic==='bridge'?['#0e2149ff','#112953ef','#10274edb','#14214a00']:game?['#121f54ef','#131e51db','#12235bac','#11225000']:[base+'58',base+'44',base+'33',base+'00']
      rect(0,0,1140,H,gradient(0,0,1140,0,...c))
    }
  }
  // The same caption may appear in hundreds of frames. Balance lines once,
  // rewarding punctuation and word boundaries while avoiding orphan marks.
  function linesFor(str,w,base,maxLines,f){
    const cache=cinemaPaint.wrap??=new WeakMap()
    if(!cache.has(d))cache.set(d,new Map())
    const layouts=cache.get(d)
    const key=[str,w,base,maxLines,f].join('|')
    if(layouts.has(key))return layouts.get(key)
    const chars=Array.from(str),n=chars.length
    const words=new Set()
    let mark=0
    if(typeof Intl.Segmenter==='function'){
      for(const item of new Intl.Segmenter('zh',{granularity:'word'}).segment(str)){
        mark+=Array.from(item.segment).length
        words.add(mark)
      }
    }
    setFont(100,780,f)
    const cum=[0]
    for(const ch of chars)cum.push(cum[cum.length-1]+g.measureText(ch).width/100)
    let layout=null,score=Infinity
    for(let count=1;count<=Math.min(n,maxLines);count++){
      const ideal=cum[n]/count
      const size=Math.min(base,Math.floor(w/ideal),Math.floor((tall?415:478)/count/1.24))
      if(size<39)continue
      const dp=Array.from({length:count+1},()=>[])
      dp[0][0]={cost:0,lines:[]}
      for(let row=1;row<=count;row++){
        for(let end=row;end<=n;end++){
          if(row===count&&end!==n)continue
          for(let start=end-1;start>=row-1;start--){
            const width=cum[end]-cum[start]
            if(width*size>w*1.12)break
            const prev=dp[row-1][start]
            if(!prev)continue
            if(/[？！。，、；…：！,.?!》”」）]/.test(chars[start])||/[“「（《]/.test(chars[end-1]))continue
            const text=chars.slice(start,end).join('').trim()
            if(!text)continue
            let cost=prev.cost+(width-ideal)**2
            if(end<n){
              if(/[，,。！？；、：]/.test(chars[end-1]))cost-=8
              else if(words.size&&!words.has(end))cost+=4
              if(/[a-zA-Z0-9]/.test(chars[end-1])&&/[a-zA-Z0-9]/.test(chars[end]))cost+=12
            }
            if(!dp[row][end]||dp[row][end].cost>cost)dp[row][end]={cost,lines:prev.lines.concat(text)}
          }
        }
      }
      const choice=dp[count][n]
      if(choice&&choice.cost+(base-size)*.66+count*4<score){
        score=choice.cost+(base-size)*.66+count*4
        layout={lines:choice.lines,size}
      }
    }
    if(!layout){
      const span=Math.ceil(n/maxLines)||1,lines=[]
      for(let i=0;i<n;i+=span)lines.push(chars.slice(i,i+span).join(''))
      layout={lines,size:Math.min(base,Math.floor(w/span),84)}
    }
    layouts.set(key,layout)
    return layout
  }
  function caption(){
    const i=[1,3,4,6].indexOf(k), row=d.lines[i]
    const y=d.period||(d.year?d.year+' 年':'这些年')
    const info=d.partial?'所选对话':y
    const fallback=[
      [info,'我和 ChatGPT 的对话'],
      ['对话足迹',d.days+' 个活跃日'],
      ['写下的文字',d.chars.toLocaleString('zh-CN')+' 个字符'],
      ['留给自己','下一次，我想问什么？']
    ][i]
    const title=k===0
    const words=title?d.title:row?.text||fallback[1]
    const tag=title?(d.partial?'对话片段':y+'的回顾'):row?.text?
      (row.date&&!row.edited&&!d.partial?row.date.replace(/^(\d+)-(\d+)-(\d+)$/,(_,a,b,c)=>a+' 年 '+Number(b)+' 月 '+Number(c)+' 日'):row.edited?'我的旁白':'当时我说'):fallback[0]
    const x=tall?70:104,w=tall?936:785
    const f=chalk?pen:font
    const base=title?(chalk?142:123):(chalk?106:94)
    const {lines,size}=linesFor(words,w,base,4,f)
    const lead=size*1.26
    const start=(tall?522:550)-(lines.length-1)*lead/2+size*.34
    const tagY=tall?221:Math.max(209,Math.min(303,start-size-69))
    const color=topic==='code'?'#86f4cf':saffron
    paint(x,tagY,-.018,1,()=>{
      setFont(34)
      const bw=g.measureText(tag).width+49
      rect(0,-45,bw,67,color,10)
      type(tag,22,2,34,navy)
    },ease((u+.15)/.45))
    lines.forEach((str,j)=>{
      const v=ease((u-j*.115+(title?.22:.035))/.46)
      paint(x,start+j*lead+40*(1-v),0,1,()=>{
        if(game){g.shadowColor='#061538b8';g.shadowBlur=13;g.shadowOffsetY=6}
        type(str,0,0,size,j===lines.length-1?color:cream,'left',w,780,f)
      },v)
    })
    if(title)ribbon(x,start+(lines.length-1)*lead+56,w*.56,color)
  }
  function screenplay(){
    world()
    const first=k===0,last=k===7
    const title=first?d.title:last?d.ending:''
    const words=title||shot.caption||''
    const subtitle=title&&shot.caption!==title?shot.caption:''
    const x=tall?72:100,w=tall?936:808
    const accent=topic==='code'?'#93ffdd':saffron
    const headline=title&&Array.from(words).length<=8
    const head=linesFor(words,w,title?125:97,headline?1:title?3:4,font)
    const sub=linesFor(subtitle,w,tall?48:44,3,font)
    const step=head.size*1.22,secondary=sub.size*1.3
    const spread=head.lines.length*step+(subtitle?sub.lines.length*secondary+43:0)
    const top=(tall?487:531)-spread*.5
    // The folio number labels a shot, never a date or a claimed event.
    if(words){
      paint(x,top-45,0,1,()=>{
        type('0'+(k+1),0,0,34,accent)
        rect(62,-16,145,2,'#fffcde63')
        rect(62,-17,145*phase,4,accent)
        type('08',225,0,31,'#ece8d7')
      },ease((u+.08)/.35))
      head.lines.forEach((text,i)=>{
        const v=ease((u-i*.1+.04)/.54)
        paint(x,top+i*step+head.size+37*(1-v),0,1,()=>{
          g.shadowColor='#06153888';g.shadowBlur=13;g.shadowOffsetY=5
          type(text,0,0,head.size,i===head.lines.length-1?accent:cream,'left',w,780,font)
        },v)
      })
      const bottom=top+head.lines.length*step
      if(title)ribbon(x,bottom+13,Math.min(466,w*.53),accent)
      sub.lines.forEach((text,i)=>{
        const v=ease((u-.44-i*.08)/.55)
        paint(x,bottom+43+sub.size+i*secondary+18*(1-v),0,1,()=>{
          type(text,0,0,sub.size,cream,'left',w,620)
        },v)
      })
    }
    // A local transcription keeps the narration accessible on muted playback.
    // Never consult a raw source, and omit any line disabled in the editor.
    const narration=d.voice?d.voice[k]:shot.voice
    const comparable=str=>str.replace(/[\s\p{P}]/gu,'')
    if(narration&&comparable(narration)!==comparable(shot.caption)&&comparable(narration)!==comparable(words)){
      const span=tall?945:1650
      const px=tall?52:46
      setFont(px,620)
      const count=Math.min(tall?4:3,Math.max(1,Math.ceil(g.measureText(narration).width/span)))
      const foot=linesFor(narration,span,px,count,font)
      const height=foot.size*1.35
      const y=H-(tall?110:71)-(foot.lines.length-1)*height
      paint(0,0,0,1,()=>{
        rect(0,y-180,W,H-y+180,gradient(0,y-180,0,H,'#04132600','#04132694','#041326e8'))
        g.shadowColor='#06152b';g.shadowBlur=8;g.shadowOffsetY=2
        foot.lines.forEach((text,i)=>type(text,W/2,y+height*i,foot.size,cream,'center',span,620))
      },ease((u-.12)/.26)*ease((left-.06)/.26))
    }
  }
  function countScene(){
    rect(0,0,W,H,topic==='physics'?green:'#204bd7')
    const color=topic==='code'?'#86f4cf':saffron
    const sum=d.project?'这个项目，留在对话里的足迹':d.partial?'这些话，是我写的。':d.year?'这一年，我和 ChatGPT':'这些年，我和 ChatGPT'
    type(sum,tall?65:104,tall?317:297,tall?73:88,cream,'left',W-150)
    const sets=d.project?[[d.years,'个有记录的年份'],[d.days,'个提及日'],[d.total,'条发言节选']]:d.partial?[[d.chats,'段对话'],[d.total,'条本人发言'],[d.chars,'个输入字符']]:[[d.days,'个活跃日'],[d.chats,'段对话'],[d.total,'条本人发言']]
    sets.forEach(([n,label],j)=>{
      const v=ease((u-.105*j)/.97)
      const x=tall?104:352+600*j
      paint(x,(tall?608+j*352:601)+48*(1-v),0,1,()=>{
        type(Math.round(n*v).toLocaleString('zh-CN'),0,0,tall?214:215,j===2?color:cream,tall?'left':'center',tall?869:510,830)
        type(label,0,tall?84:102,53,cream,tall?'left':'center',605,600)
      },v)
    })
    const data=d.frames,high=Math.max(1,...data)
    if(!d.partial&&data.length>1){
      const cell=(W-(tall?114:184))/data.length,base=tall?1720:929
      data.forEach((n,i)=>{
        const v=ease((u-.47-.052*i)/.58),x=(tall?57:92)+cell*i
        const h=n?(tall?181:137)*n/high*v:0
        rect(x+5,base-5,cell-12,5,'#ffffff47',2)
        if(h>0)rect(x+5,base-h,cell-12,h,n===high?color:'#ffffffab',5)
        type(d.labels[i],x+cell/2,base+51,tall?26:31,cream,'center',cell-8,600)
      })
    }else{plane(W*.76,H*.84+13*Math.sin(t),1.47,-.16);star(W*.58,H*.82,22,color)}
    star(W-185,tall?466:246,42,color);star(W-118,tall?538:301,21,cream)
  }
  function skills(){
    rect(0,0,W,H,'#e2f7be')
    const center=tall?540:1391,origin=tall?1612:864,z=tall?1:1.02
    const items=d.skills.slice(0,6)
    const title=d.deep?'我的技能树':'话题与技能'
    const textX=tall?75:105
    type(title,textX,tall?339:409,tall?112:109,green,'left',818)
    ribbon(textX,tall?397:458,545,'#f5b918')
    const featured=items[0]||'提问足迹'
    paint(textX,tall?589:646,-.035,pop((u-.36)/.74),()=>{
      rect(1,-111,466,145,green,20);rect(-6,-121,466,145,saffron,20)
      type(featured,226,-15,79,green,'center',420)
    })
    if(items.length>1)type(items.slice(1,3).join('   /   '),textX,tall?736:791,46,green,'left',800)
    paint(center,origin,0,z,()=>{
      const growth=ease(u/.9)
      paint(0,0,0,growth,()=>{
        g.beginPath();g.ellipse(0,0,404,55,0,0,pi*2);g.fillStyle='#67c87e';g.fill()
        g.beginPath();g.ellipse(0,9,326,36,0,0,pi*2);g.fillStyle='#1c6044';g.fill()
        line('M-48 -2Q-1 -228 -47 -473Q47 -369 34 -14L101 7H-105Z','#143f38',0,true)
      })
      const points=[[-92,-560],[230,-453],[-277,-372],[301,-253],[-213,-152],[155,-133]]
      points.forEach(([x,y],j)=>{
        const h=pop((u-.22-.063*(5-j))/.58)
        paint(0,Math.min(y+161,-30),0,h,()=>{
          const end=y-Math.min(y+161,-30)
          line('M0 0Q'+x*.54+' -16 '+x+' '+end,'#114739',16)
          for(let l=0;l<4;l++){
            paint(x*(.24+l*.21),end*(.17+l*.22),(x>0?1:-1)*(.22+l*.4)+.09*Math.sin(t*2+j),.92+.075*Math.cos(t*2+j+l),()=>{
              line('M0 0Q-90 -103 0 -140Q79 -71 0 0Z',['#64c446','#25a465','#b4d22d','#188050'][(l+j)%4],0,true)
              line('M0 -5V-90','#176c4266',3)
            })
          }
        })
        if(items[j])paint(x,y+4*Math.sin(t*2+j),j%2?.064:-.069,pop((u-.62-.138*j)/.53),()=>{
          rect(-135,-48,270,106,green,17);rect(-131,-50,262,98,j===0?saffron:cream,15)
          dot(-104,0,7,j===0?'#ff592b':'#088b5d')
          type(items[j],11,15,41,green,'center',201)
        })
      })
      star(328,-595,45,'#f9931b');star(-380,-555,31,'#f95533')
      letter(0,0,.48,-.07)
    })
  }
  g.save();g.scale(canvas.width/W,canvas.height/H)
  g.lineJoin='round';g.lineCap='round';g.imageSmoothingQuality='high'
  if(shot)screenplay()
  else if(k===5&&topic==='bridge'&&d.project){
    world()
    const x=tall?70:104,y=tall?320:367
    type('沿着折痕，继续追问',x,y,tall?78:70,cream)
    ribbon(x,y+40,500,saffron)
    d.skills.slice(0,6).forEach((str,i)=>{
      const v=ease((u-.22-i*.25)/.58)
      paint(x+((tall?450:385)*(i%2)),y+157+Math.floor(i/2)*109+28*(1-v),0,1,()=>{
        type('0'+(i+1),0,0,34,saffron)
        type(str,72,0,tall?56:49,cream,'left',tall?350:293)
      },v)
    })
  }
  else if(k===2)countScene()
  else if(k===5)skills()
  else if(k===7){
    rect(0,0,W,H,topic==='physics'?green:'#183faf')
    const cx=tall?540:1395,cy=tall?1192:581
    paint(cx,cy,-.085+.025*Math.sin(t*2),pop((u+.16)/.66),()=>letter(0,0,2.05,0))
    plane(cx+135*Math.sin(1+u*.96),cy-402+27*Math.cos(t*1.7),1.05,-.14)
    star(cx-313,cy-357,44,saffron);star(cx+352,cy-220,29,cream)
    const x=tall?72:104,y=tall?427:537
    const {lines,size}=linesFor(d.ending||'下一次，我还想问……',tall?915:848,119,3,font)
    const lead=size*1.28,top=y-(lines.length-1)*lead/2
    type('留给下一个故事',x,top-size-70,44,cream)
    lines.forEach((row,i)=>type(row,x,top+i*lead,size,i===lines.length-1?saffron:cream,'left',tall?915:848))
    ribbon(x,top+(lines.length-1)*lead+62,578,cream)
  }else{
    world()
    paint(0,0,0,1,caption,k===4?ease(u/.27):k===3?ease(left/.23):1)
  }
  brand(!shot&&k===5&&!(topic==='bridge'&&d.project)?green:cream)
  const chip=d.demo?'虚构示例':d.partial?'对话片段':d.year?d.year+' 年':'历年回顾'
  const chipColor=!shot&&k===5?green:'#0a1d43ca'
  const endX=W-(tall?70:98)
  rect(endX-210,51,210,67,chipColor,34);type(chip,endX-105,97,32,cream,'center',180,650)
  const boundary=Math.min(u,left)
  if(shot){
    const dt=k===0?left:k===7?u:boundary
    if(dt<.23)paint(0,0,0,1,()=>rect(0,0,W,H,'#0a1835'),1-dt/.23)
  }else if(boundary<.22&&!(k===0&&u<.22)&&!(k===7&&left<.22)&&!(k===3&&left<.22)&&!(k===4&&u<.22)){
    const f=clip(boundary/.22)
    const x=(left<u?1:-1)*f*W*1.4
    paint(W/2+x,H/2,-.09,1,()=>rect(-W*.61,-H*.68,W*1.22,H*1.36,k%2?(left<u?saffron:cream):(left<u?cream:saffron)))
  }
  g.restore()
}

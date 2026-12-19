// Offline editor. Only the original message (never an AI-written summary) can
// supply a line of dialogue. The whole draft is scoped to the open report.
function cinemaDraft(b, result, rows=b.cinemaRows||[]) {
  const year=Number(b.year)||0
  if(result && Number(result.year)!==year)result=null
  const story=result?.reports?.story||result?.report
  const growth=result?.growth
  // Conservative screening before excerpting. This cannot replace the owner's review.
  const sensitive=/[@＠<>\u0000\u202a-\u202e\u2066-\u2069]|https?:|www\.|(?:[\d][\s().+-]*){7}|[\da-z_-]{24}|(?:sk|ghp|ghs|gho|xoxb)[_-][a-z0-9_-]+|\b(?:password|secret|bearer|api[ _-]?key|access[ _-]?token)\b|(?:token|key|pwd)\s*[:=：]|密码|口令|密钥|私钥|验证码|身份证|银行卡|家庭住址|地址[：:]|电话[：:]|手机号|联系方式|微信号|学号|病历|诊断书|住在|我叫|姓名[：:]|[路街巷]\d+号|\/(?:Users|home)\/|[a-z]:\\/i
  const unsafe=text=>sensitive.test(text.normalize('NFKC'))
  const dateOf=ts=>{
    if(!Number.isFinite(ts))return ''
    const d=new Date(ts)
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  }
  const entries=new Map()
  function add(row,weight){
    if(!row||row.role&&row.role!=='user')return
    const raw=row.excerpt??row.text
    if(typeof raw!=='string'||raw.length>12000||unsafe(raw))return
    const text=raw.trim().slice(0,1200)
    const date=row.date||dateOf(row.ts)
    if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||year&&Number(date.slice(0,4))!==year))return
    if(!text||/^```|^\s*[\[{]["']|^#{1,6} |^(?:system|assistant|user|系统|用户|助手)\s*[:：]/i.test(text))return
    const key=date+'\n'+text
    const saved=entries.get(key)
    if(saved)saved.weight=Math.max(weight,saved.weight)
    else entries.set(key,{date,text,weight})
  }
  for(const row of rows)add(row,0)
  // Opened demos or older reports may only retain the local statistics samples.
  if(!rows.length){
    add(b.first,0)
    for(const f of b.frames||[]){add(f.first,0);add(f.last,0)}
    add(b.last,0)
  }
  function evidence(source,weight){
    if(source?.role==='user')add(source,weight)
  }
  for(const skill of b.practice||[])for(const ref of skill.refs||[])evidence(ref,1)
  for(const entry of [...(growth?.skills||[]),...(growth?.notes||[])]){
    for(const ref of entry.refs||[])evidence(ref,2)
  }
  for(const report of Object.values(result?.reports||{})){
    for(const c of report.chapters||[])evidence(c.source,3)
  }
  for(const c of story?.chapters||[])evidence(c.source,4)
  const journal=result?.journal||[]
  const size=Math.min(journal.length,200)
  for(let i=0;i<size;i++){
    const index=Math.round(i*(journal.length-1)/Math.max(1,size-1))
    evidence(journal[index].source,4)
  }
  const records=[...entries.values()].sort((x,y)=>x.date.localeCompare(y.date))
  // Vote by distinct utterances, not by raw occurrences inside a large paste.
  // Keep the scene category separate from topic labels shown to the viewer.
  const themes={
    game:['游戏里的那些尝试',/游戏|关卡|玩家|试玩|通关|复活点|过关|像素小人|手柄|摇杆|跳跃|起跳|金币|存档|\b(gaming|games?|gameplay|godot|unity|playtest)\b/i,[
      ['玩法设计',/玩法|游戏|玩家/],['动作手感',/手感|起跳|跳跃|碰撞/],['关卡引导',/关卡|金币|教程|新手引导/],['试玩反馈',/试玩|通关|过关/],['像素美术',/像素/],['声音设计',/音效|声音|配乐/],['代码调试',/调试|脚本|代码/]]],
    physics:['物理课上的问号',/物理课|力学|物理实验|物理老师|摆球|单摆|摆长|钢球|浮力|压强|电路|电流|电阻|加速度|折射|光学|磁场|重力|动能|势能|牛顿|\b(physics|pendulum|gravity|optics)\b/i,[
      ['实验设计',/实验|测量|器材|装置/],['课堂追问',/学生问|追问|我问他|提问|课堂/],['变量控制',/变量|相同|不变|一样长/],['计时测量',/计时|秒表/],['图表分析',/图表|数据|柱状图/],['备课设计',/备课|教案|学案/],['物理探究',/物理|力学|摆球|浮力|电路/]]],
    code:['把想法写进程序',/软件|应用程序|网页|程序员|程序开发|编程|代码|接口|调试|报错|数据库|小程序|桌面版|网页版|部署|前端|后端|打包|开源|\b(app|api|git|github|python|rust|javascript|typescript|react|css|html|sql|debug|coding|code|software)\b/i,[
      ['功能设计',/功能|需求|实现/],['界面设计',/页面|界面|网页|布局/],['开发调试',/调试|报错|代码|运行/],['应用发布',/发布|部署|打包|下载|安装/],['数据处理',/导入|导出|数据|分析/],['接口接入',/接入|接口|\bapi\b/i],['开源协作',/开源|github|仓库/i]]],
    photo:['镜头里的时光',/照片|拍照|摄影|照相|拍摄|光圈|曝光|取景|相机|影展|底片|相册|胶片|\b(camera|photos?|photography|aperture)\b/i,[
      ['取景构图',/构图|取景|怎么拍/],['光影记录',/光影|光圈|光线|曝光/],['图像编辑',/调色|修图|照片处理/],['影像叙事',/相册|摄影集|影展|顺序/],['照片整理',/照片|胶片|整理/]]],
    study:['我的求知手记',/学习|课程|论文|文献|复习|期末|考试|作业|上课|研究|学术|笔记|答案|讲解|课堂|推导|数学|物理|实验|学生|教案|\b(exam|study|class|research|lesson|lecture)\b/i,[
      ['课程学习',/学习|课程|作业/],['复习备考',/复习|考试|备考/],['资料整理',/资料|文献|笔记/],['研究方法',/研究|实验|方法/],['论文写作',/论文|撰写/],['原理推演',/公式|推导|原理/],['课堂交流',/课堂|学生|上课/]]],
    daily:['那些留在对话里的事',/日常|旅行|每天|生活|朋友|日记|工作|家人|家常|美食|跑步|锻炼|\b(life|family|travel|recipe|daily)\b/i,[
      ['旅行探索',/旅行|景点|行程/],['饮食日常',/晚饭|做饭|菜谱|早餐/],['运动记录',/跑步|运动|锻炼/],['生活随记',/每天|生活|记录|日记/],['工作计划',/工作|计划|安排/]]]
  }
  const distinct=[...new Map(records.map(r=>[r.text,r])).values()]
  let theme='daily',high=0
  for(const [key,[,pattern]] of Object.entries(themes)){
    const hits=distinct.reduce((n,r)=>n+(pattern.test(r.text)?1+r.weight/5:0),0)
    // A narrow subject carries more meaning than a broad context like school.
    const score=hits*({game:1.6,physics:2.6,photo:1.5,study:.75,daily:.65}[key]||1)
    if(score>high){theme=key;high=score}
  }
  const [defaultTitle,relevant,labels]=themes[theme]
  const seen=re=>distinct.some(r=>re.test(r.text))
  const skills=new Set()
  function label(name){
    if(typeof name==='string'&&/^[\u3400-\u9fff]{2,6}$/.test(name)&&!unsafe(name))skills.add(name)
  }
  for(const s of growth?.skills||[])label(s.name)
  for(const [name,re] of labels)if(seen(re))label(name)
  for(const group of [b.practice,b.topics,b.styles])for(const s of group||[])label(s.name)
  const topics=[...skills].slice(0,6)
  for(const name of ['提问足迹','对话片段','时间记录'])if(topics.length<3&&!topics.includes(name))topics.push(name)
  const heading=[story?.title,result?.reports?.project?.title,growth?.notes?.[0]?.title]
    .find(t=>typeof t==='string'&&/^[\p{L}\d，。？！、·《》 ]{5,14}$/u.test(t)&&!unsafe(t))
  let title=heading||defaultTitle
  if(!heading&&theme==='physics'&&!seen(/课|学生|老师|教学/))title='我问过的物理问题'
  if(!heading&&theme==='code'&&seen(/软件|应用程序|桌面版|网页版/))title='把想法做成软件'

  // Recurring two-character phrases in the existing story title act as
  // anchors for the middle scenes. Never infer new words for a quotation.
  const anchors=new Set()
  if(heading)for(let i=1;i<heading.length;i++){
    const pair=heading.slice(i-1,i+1)
    if(/^[\u3400-\u9fff]{2}$/.test(pair))anchors.add(pair)
  }

  // Select contiguous excerpts only. Never splice clauses or turn a plan into
  // an outcome. Keep at most one line per original message.
  function excerpt(raw){
    if([...raw].length<=44&&!/[\n\r\t]/.test(raw))return raw
    const sentences=raw.match(/[^\n\r。！？!?；;]+[。！？!?；;]?/gu)||[]
    const usable=[]
    for(const sentence of sentences){
      const spans=sentence.match(/[^，,]+[，,]?/gu)||[]
      for(let i=0;i<spans.length;i++){
        let part=''
        for(let j=i;j<spans.length;j++){
          part+=spans[j]
          if([...part].length>44)break
          const phrase=part.trim().replace(/[，,]$/,'')
          if(phrase.length>=6&&!phrase.includes('\t')&&raw.includes(phrase))usable.push(phrase)
        }
      }
    }
    // Favor an intact question over a dangling introductory clause.
    const fit=s=>(s.length>=12&&s.length<=35?3:0)+(relevant.test(s)?3:0)+(/[。！？?!]$/.test(s)?3:0)+
      (/我想|希望|能不能|想要|做成|做一|做个|实现|设计|生成/.test(s)?2:0)-
      (/之后$|的话$|如果|^然后|^就是|^不过/.test(s)?3:0)
    return usable.sort((a,b)=>fit(b)-fit(a))[0]
  }
  const selected=new Map()
  for(const r of records){
    const text=excerpt(r.text)
    if(!text||!/[\p{L}]/u.test(text)||[...text].length<4)continue
    const key=text.toLowerCase().replace(/[\p{P}\s]/gu,'')
    if(!key||/^(?:好的|可以|继续|谢谢|辛苦了|ok|thanks|没问题|收到)+$/i.test(key))continue
    if(!selected.has(key))selected.set(key,{...r,text})
  }
  const candidates=[...selected.values()]
  const n=candidates.length, count=Math.min(4,n)
  const beats=[
    /我想|打算|计划|先做|最初|第一|问我|想要|准备|希望|\b(start|plan|want)\b/i,
    /明明|怎么又|差点|居然|可是|反而|不愿|失败|困惑|卡住|报错|没想到|不明白|为什么|做不到|出错|\b(failed|stuck|problem|wrong)\b/i,
    /换成|换了|改成|改了|想先把|试着把|我试|试过|这次|原来|我决定|终于|发现|删了|我把|\b(changed|realized|tried|instead)\b/i,
    /后来|终于|第一次|最后|完成|以前|现在|以后|明年|下次|下一|再试|朋友|留下|\b(next|finally|finished|later)\b/i
  ]
  // A chronological subsequence with one slot per beat. Dynamic programming
  // avoids greedy choices that would leave no room for the ending.
  const best=[{score:0,lines:[]}]
  candidates.forEach(({text,date,weight},i)=>{
    const position=i/Math.max(n-1,1)
    const len=[...text].length
    const echo=Math.min(4,[...anchors].filter(pair=>text.includes(pair)).length)
    for(let j=Math.min(count-1,i);j>=0;j--){
      const beat=count<2?0:Math.round(j*3/(count-1))
      const prev=best[j]
      let score=prev.score+weight+echo+(relevant.test(text)?2:0)+(beats[beat].test(text)?5:0)
      score-=Math.abs(position-beat/3)*15
      if((i===0&&j===0)||(i===n-1&&j===count-1))score+=8
      if(len<9||len>34)score-=3
      if(/[?？]/.test(text)&&beat!==2)score+=1
      if(beat===1&&/明明|差点|本来|没想到|反而|居然|竟然/.test(text))score+=3
      if(beat===2&&/换成|改成|试着把|等.{1,6}自己|终于/.test(text))score+=2
      if(date&&prev.lines.some(l=>l.date===date))score-=3
      if(!best[j+1]||score>best[j+1].score)best[j+1]={score,lines:[...prev.lines,{date,text}]}
    }
  })
  return {theme,title,skills:topics,lines:best[count].lines}
}

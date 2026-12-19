// Shared by the web worker, the example generator and the tests.
function makeReport() {
  const rules = [
    ['编程开发', /编程|代码|脚本|调试|报错|网页|小程序|前端|后端|数据库|服务器|部署|算法|软件开发|\b(python|javascript|html|css|react|vue|typescript|sql|debug|code|api|github|rust|java)\b/i],
    ['写作表达', /写作|文章|写一|写个|文案|故事|小说|润色|措辞|改写|缩写|标题|剧本|作文|演讲稿|读后感|邮件|散文|撰写|\b(write|writing|rewrite|essay|poem|email|copywriting)\b/i],
    ['学术研究', /研究|科研|论文|实验|文献|引用|期刊|综述|开题|数据分析|统计学|假设检验|学术|答辩|\b(research|thesis|experiment|citation|paper|literature)\b/i],
    ['生活日常', /晚饭|早餐|午饭|晚餐|做饭|食谱|菜谱|烤箱|烘焙|做菜|健身|跑步|穿搭|宠物|养猫|日常|咖啡|买菜|家常|收纳|运动计划|\b(dinner|recipe|cooking|running|workout|breakfast)\b/i],
    ['学习解惑', /考试|复习|备考|解题|学习|讲解|教我|课程|教学|推导|公式|原理|知识点|数学|物理|化学|生物学|定理|作业|教材|\b(exam|study|physics|math|homework|lesson|learn)\b/i],
    ['语言翻译', /翻译|英语|英文|日语|法语|西班牙语|单词|口语|语法|雅思|托福|德语|双语|\b(translate|translation|english|ielts|toefl|grammar)\b/i],
    ['设计创作', /设计|颜色|配色|画风|配图|海报|插画|绘画|构图|图片|生成图|画一|摄影|排版|字体|镜头|剪辑|视频|动画|分镜|音乐|曲谱|\b(logo|illustration|design|poster|image|video|photo|animation)\b/i],
    ['工作规划', /工作|项目|会议|周报|简历|招聘|面试|实习|求职|产品经理|汇报|商业|运营|创业|职场|客户|策划|绩效|企划|\b(ppt|meeting|interview|career|resume|business|project)\b/i],
    ['旅行探索', /旅行|旅游|攻略|徒步|爬山|景点|机票|行程|景区|自驾|酒店|民宿|出游|露营|高铁|签证|\b(travel|trip|itinerary|hotel|flight|hike)\b/i]
  ]
  const intents = [
    ['追问原理', /为什么|为何|原理|原因|解释|怎么理解|怎么回事|推导|讲解|如何理解|\b(why|explain)\b/i, '追根究底的人', '你常常想弄清一个答案是怎么来的。'],
    ['打磨细节', /再改|改一|调整|大一点|再给|再来|继续|重写|完善|优化|更好|修改|润色|换一个|详细一点|具体一点|精简|重新|\b(revise|improve|again|rewrite)\b/i, '细节打磨师', '拿到第一版后，你还会继续推敲细节。'],
    ['动手创作', /做一|生成|写一|帮我写|设计|创作|制作|实现|画一|搭建|开发|\b(create|build|make|write|design)\b/i, '创意实践家', '你喜欢把一个想法变成能拿在手里的作品。'],
    ['比较选择', /区别|比较|对比|选择|哪个好|哪一个|推荐|怎么样|合适|优缺点|\b(compare|recommend|choose|better)\b/i, '选择研究员', '你喜欢把几种可能摆在一起，慢慢找到适合自己的那一个。'],
    ['梳理计划', /梳理|归纳|计划|列出|整理|分析|总结|规划|安排|步骤|清单|方案|\b(plan|summarize|organize|outline)\b/i, '计划整理师', '你常把复杂的事情拆成一件件可以动手的小事。']
  ]
  const buckets = new Map(), seen = new Set()
  let observed = 0, noTime = 0, fallback = 0
  function scope(key) {
    if (!buckets.has(key)) buckets.set(key, {
      year:key, total:0, chats:0, chars:0, replies:0, nights:0, days:0, streak:0,
      first:null, last:null, longest:null, peak:null, matched:0, calendar:{}, periods:{},
      hours:Array(24).fill(0), topics:rules.map(([name]) => ({name,count:0,chats:0})),
      styles:intents.map(([name,,title,line]) => ({name,title,line,count:0})), terms:new Map()
    })
    return buckets.get(key)
  }
  const clean = (s, n) => String(s || '').replace(/[\s\u0000-\u001f\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim().slice(0,n)
  const extra = typeof makeKeepsakes==='function' ? makeKeepsakes(clean) : null
  function stamp(value) {
    if (value == null || value === '') return NaN
    const num = Number(value)
    return isFinite(num) ? num * (num < 1e11 ? 1000 : 1) : Date.parse(value)
  }
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh',{granularity:'word'}) : null
  const stop = new Set('帮我 可以 一个 一条 安排 两个 一张 这篇 这句 一次 一下 什么 怎么 如何 哪些 为什么 我们 需要 关于 自己 这个 一些 再给 那个 自己 帮助 聊天 新建 对话 直接 分别 问题 以及 还是 给我 这样 这段 能不能 然后 是否 现在 继续 还有 这些 进行 没有 更好 详细 根据 整理 方法 方案 建议 分析 生成 你好 具体 下面 基于 想要 比较 设计 思路 优化 写作 总结 介绍 解释 注意 修改 推荐 使用 制作 要求 真的 一份 知道 内容 图片 指南 选择 了解 最好 通过 示例 写一 这里 作为 如果 应该 回答 可能 时候 相关 比如 其中 提供 这张 帮忙 为什么 不要 让我 看看 你的 我的 请问 请你 怎样 想问 这是 这么 之后 帮你 出来 完成 解决 这种 因为 但是 方向 包括 方式 不是 文件 说明 简单 可以吗 进一步 解析 今天 例子 chat new gpt chatgpt the what how and that for please could would this can you help make with your about write give why from into'.split(' '))
  function terms(text) {
    const s = text.toLowerCase().replace(/https?:\/\/\S+|\S+@\S+/g, ' ')
    const words = segmenter ? Array.from(segmenter.segment(s), x => x.segment) : s.match(/[\p{L}]{2,14}/gu) || []
    return new Set(words.filter(w => /^(?:[\p{L}]{2,14})$/u.test(w) && !stop.has(w) && !/^(?:一下|帮我|一个|能否|可以)/.test(w)))
  }
  function add(chat) {
    if (!chat || typeof chat !== 'object') return
    const tree = chat.mapping
    if ((!tree || typeof tree !== 'object') && !Array.isArray(chat.messages)) return
    observed++
    const id = chat.conversation_id || chat.id
    if (id && seen.has(id)) return
    if (id) seen.add(id)
    let msgs
    // A tree contains abandoned edits. Count the selected branch when available.
    if (tree && chat.current_node && Object.hasOwn(tree, chat.current_node)) {
      let key = chat.current_node
      const visited = new Set()
      msgs = []
      while (key && Object.hasOwn(tree,key) && !visited.has(key)) {
        visited.add(key)
        const node = tree[key]
        if (node?.message) msgs.push(node.message)
        key = node?.parent
      }
      msgs.reverse()
    } else {
      if (tree) fallback++
      msgs = tree ? Object.values(tree).map(node => node?.message) : chat.messages
    }
    const local = new Map(), title = clean(chat.title, 80)
    for (const msg of msgs) {
      const role = msg?.author?.role ?? msg?.role
      if (!['user','assistant'].includes(role) || msg.metadata?.is_visually_hidden_from_conversation ||
          ['user_editable_context','model_editable_context','thoughts','reasoning_recap'].includes(msg.content?.content_type) ||
          (role === 'assistant' && msg.content?.content_type === 'code') || (role === 'assistant' && msg.recipient && msg.recipient !== 'all')) continue
      const ts = stamp(msg.create_time ?? msg.timestamp ?? msg.created_at)
      const d = new Date(ts), year = d.getFullYear()
      if (!Number.isFinite(ts) || !(year >= 1970 && year <= 2100)) { noTime++; continue }
      const raw = msg.content
      const parts = Array.isArray(raw?.parts) ? raw.parts : Array.isArray(raw) ? raw : [raw]
      const str = parts.map(p => typeof p === 'string' ? p : typeof p?.text === 'string' ? p.text : '').join(' ').trim()
      const month = d.getMonth(), hour = d.getHours(), day = Date.UTC(year,month,d.getDate())/86400000
      const hits = [], styles = []
      let len=0
      if (role === 'user') {
        rules.forEach(([,pattern],i) => { if (pattern.test(str)) hits.push(i) })
        intents.forEach(([,pattern],i) => { if (pattern.test(str)) styles.push(i) })
        for (const ch of str) if (!/\s/u.test(ch)) len++
      }
      for (const key of [0,year]) {
        const b = scope(key)
        if (!local.has(key)) local.set(key,{count:0,from:Infinity,to:-Infinity,active:new Set(),tags:new Set(),opening:'',closing:'',reply:'',title})
        const c = local.get(key)
        if (role === 'assistant') {
          b.replies++
          if (str && c.count) c.reply = clean(str,160)
          continue
        }
        if (ts < c.from || !c.opening) c.opening = clean(str,140)
        if (ts >= c.to) c.closing = clean(str,140)
        c.count++
        c.active.add(day)
        c.from = Math.min(c.from,ts)
        c.to = Math.max(c.to,ts)
        b.total++
        b.chars+=len
        b.calendar[day]=(b.calendar[day] || 0)+1
        b.hours[hour]++
        if (hour < 5) b.nights++
        const label = key ? Math.floor(month/3)+1 : year
        const p = b.periods[label] ||= {label, count:0, tags:rules.map(()=>0), sample:null}
        p.count++
        extra?.message(b,c,p,day,ts,str,len,styles,hits)
        if (hits.length) b.matched++
        for (const i of hits) { b.topics[i].count++; c.tags.add(i); p.tags[i]++ }
        for (const i of styles) b.styles[i].count++
        if (!b.first || ts < b.first.ts) b.first = {ts,text:clean(str,140)}
        if (!b.last || ts >= b.last.ts) b.last = {ts,text:clean(str,140)}
      }
    }
    for (const [key,c] of local) {
      if (!c.count) continue
      const b=scope(key)
      b.chats++
      extra?.thread(b,c)
      for (const i of c.tags) {
        const topic=b.topics[i]
        topic.chats++
        if (!topic.example || topic.example.count<c.count) topic.example={count:c.count,title:c.title,opening:c.opening,from:c.from}
      }
      for (const w of terms(c.title+' '+c.opening.slice(0,70))) {
        if (!b.terms.has(w) && b.terms.size>=80000) continue
        const prev=b.terms.get(w)||{n:0,from:c.from,to:c.from}
        prev.n++
        extra?.term(prev,c)
        prev.from=Math.min(c.from,prev.from)
        prev.to=Math.max(c.from,prev.to)
        b.terms.set(w,prev)
      }
      const summary = {title:c.title,opening:c.opening,closing:c.closing,reply:c.reply,
        count:c.count,from:c.from,to:c.to,days:c.active.size}
      if (!b.longest || c.count > b.longest.count) b.longest = summary
      const d = new Date(c.from)
      const p = b.periods[key ? Math.floor(d.getMonth()/3)+1 : d.getFullYear()]
      if (!p.sample || c.count > p.sample.count) p.sample = summary
    }
  }
  function finish() {
    if (!observed) throw Error('没有识别出对话。请选择 ChatGPT 的原始导出包或 conversations 开头的 JSON 文件。')
    if (!buckets.get(0)?.total) throw Error('没有找到带日期的用户消息，请检查导出内容。')
    const reports = {}
    for (const [key,b] of buckets) {
      if (!b.total) continue
      let streak = 0, lastDay = null
      for (const [index,count] of Object.entries(b.calendar)) {
        const day=Number(index)
        streak = day === lastDay+1 ? streak+1 : 1
        b.streak=Math.max(b.streak,streak)
        lastDay=day
        b.days++
        if (!b.peak || count > b.peak.count) b.peak={day,count}
      }
      extra?.finish(b)
      b.periods = Object.values(b.periods).map(p => {
        const top = Math.max(...p.tags), i = p.tags.indexOf(top)
        return {label:key ? '第'+p.label+'季度' : p.label+' 年',count:p.count,topic:top ? rules[i][0] : '',hits:top,sample:p.sample}
      })
      b.topics=b.topics.filter(t=>t.count).sort((a,b)=>b.count-a.count)
      b.styles=b.styles.filter(t=>t.count).sort((a,b)=>b.count-a.count)
      b.terms=Array.from(b.terms).filter(([,v])=>v.n>=2).sort((a,b)=>b[1].n-a[1].n).slice(0,8).map(([w,v])=>[w,v.n,v.from,v.to])
      reports[key]=b
    }
    return {reports, noTime, fallback}
  }
  return {add,finish}
}
function exampleReport(collector=null) {
  // All messages and dates are synthetic. Count them using the normal importer.
  const report = collector||makeReport()
  const prompts = [
    '怎么用手机拍出有电影感的旅行照片？', '帮我改一下这段展览文案。', '这张海报的字体再大一点。',
    '想学习天文学，有哪些课程推荐？', '推荐两人份的周日晚餐食谱。', '把这句话翻译成英文。', '规划一条城市徒步路线。',
    '帮我看看项目汇报的逻辑。', '帮我用 Python 整理照片。', '照片展的配色用什么好？'
  ]
  let seed = 7834
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  const message = (date, content) => ({role:'user', content, create_time:+date / 1000})
  const past=[
    ['我的第一堂摄影课','我想学习摄影，能从最简单的光圈原理讲起吗？','可以先把相机想象成一间有窗子的房间。'],
    ['带上相机去旅行','帮我安排一条沿海旅行的徒步路线。','从第一座灯塔出发，沿海岸线一路向东。'],
    ['写给远方的故事','帮我润色这篇关于渔村的文章。','试着从那艘清晨回港的渔船写起。']
  ]
  for (let y=0;y<3;y++) {
    const [title,content,reply]=past[y]
    for (let j=0;j<60+y*45;j++) {
      const date=new Date(2023+y,0,8+Math.floor(j*350/(60+y*45)),9+(j%13),16)
      report.add({title:j%5 ? content : title,messages:Array.from({length:2+j%6},(_,i)=>message(+date+180000*i,i%2?'再给我一个例子。':content)).concat({role:'assistant',create_time:(+date+1800000)/1000,content:reply})})
    }
  }
  report.add({title:'第一卷胶片', messages:[message(new Date(2026,0,1,9,12), '我想每周拍一张照片，一年之后把它们做成一本书。第一张拍什么好？')]})
  for (let day=2;day<=351;day++) {
    if (rnd() < .29 && (day < 230 || day > 246)) continue
    const chats = 1 + Math.floor(rnd() * (day > 243 && day < 274 ? 6 : 3))
    for (let i=0;i<chats;i++) {
      const hour = [0,8,10,11,14,16,18,20,21,22,22,22,23][Math.floor(rnd()*13)]
      const p = prompts[Math.floor(rnd()*prompts.length)]
      const messages = []
      for (let n=0, len=1+Math.floor(rnd()*9);n<len;n++)
        messages.push(message(new Date(2026,0,day,hour,Math.floor(rnd()*60)), n%3 ? (typeof sampleFollowup==='function'?sampleFollowup(day,i,n):'可以再给一个例子吗？') : p))
      report.add({title:p,messages:messages.flatMap(m=>[m,{role:'assistant',content:'我们可以从一个小例子开始。',create_time:m.create_time+10}])})
    }
  }
  const book=[]
  for (let i=0;i<68;i++) {
    const time = +new Date(2026,8,3+Math.floor(i/6),20,i%60)
    book.push(message(time,i===0?'52 个星期，52 张照片。这本摄影集用什么顺序好？':i===67?'把那张空椅子的照片放在最后，你觉得呢？':'帮我调整摄影集的故事顺序。'))
    book.push({role:'assistant',create_time:(time+20000)/1000,content:i===67?'那张椅子像是留给翻完这本书的人。最后一页可以不放文字。':'不妨试着按照片里的光线来排序。'})
  }
  report.add({title:'把 52 个星期装进一本摄影集',messages:book})
  report.add({title:'最后一页',messages:[message(new Date(2026,11,18,19,38), '摄影集快印好了，帮我给明年的自己写一句扉页寄语吧。')]})
  if(typeof addExtraExamples==='function')addExtraExamples(report,message)
  if(!collector)return report.finish()
}

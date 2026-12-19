// Local hints only. The caller has already filtered role, date, branch and duplicate chats.
// Each rule requires an object AND a nearby action, not merely a subject-area keyword.
function makeSkillSignals(){
  const states=new WeakMap()
  const rules=[
    ['画面构思',2,/照片|摄影|镜头|光圈|画面|取景|构图|拍摄|\b(?:photos?|portraits?|shots?|lens|composition|aperture)\b/i,
      /怎么拍|拍出|拍下|拍了|拍一|拍什么|对焦|曝光|布光|怎么构图|拍摄角度|取景|光影|调色|光圈原理|\b(?:shoot|shot|took|frame|compose|capture|focus|photographed|lighting)\b/i,
      '从拍什么到怎样取景，记录里出现了对画面的具体设想。','拍同一个场景时，分别留一张全景和一个局部，再选更能讲出故事的那张。'],
    ['版面设计',2,/排版|版面|配色|布局|海报|图标|封面|字[体号]|界面|幻灯片|\b(?:poster|typeface|font|layout|typography|slides?|palette)\b/i,
      /调整|放大|缩小|[大小]一点|改[成了过]|留白|对齐|层次|对比度|什么好|换成|设计|重新排|怎么[排配选]|\b(?:design|designed|choose|adjust|adjusted|resize|contrast|align|rearrange|increase|larger)\b/i,
      '这些对话讨论了怎样借字号、颜色或位置安排阅读顺序。','把版面缩到手机屏幕大小，记录最先看到的三处，再核对它们是不是重点。'],
    ['叙事编排',3,/故事|摄影集|照片|相册|章节|作品集|分镜|镜头|段落|\b(?:story|chapters?|scenes?|album|paragraphs?|portfolio)\b/i,
      /顺序|并排|先后|放在最后|衔接|转场|串起来|倒叙|重排|收尾|作结|\b(?:sequence|reorder|reordered|pacing|flow|transition|interleave|arrange|arranged)\b/i,
      '几段材料如何衔接、先讲什么、最后留下什么，是这里的线索。','把三段材料各写成一句话，交换开头和结尾，再读一遍看意思变了多少。'],
    ['文字编辑',2,/文章|稿子|文案|措辞|原文|邮件|开场白|标题|句子|段落|摘要|论文|寄语|\b(?:email|draft|paragraph|copy|essay|abstract|title|headline|sentence|article)\b/i,
      /修订|修改|校对|润色|改[了写一成过]|调整|精简|删[去掉减]|写[一了篇封]|重写|起草|想个|压缩|改错|\b(?:drafted|write|wrote|edit|edited|rewrite|rewrote|revise|revised|condense|proofread|refine|polish|shorten)\b/i,
      '在原有意思和新的表达之间取舍，是文字编辑的一部分。','改稿前写下读者最需要记住的一句话，再检查每个段落是否帮助读者理解它。'],
    ['汇报组织',2,/汇报|述职|提案|演讲|答辩|报告|周报|幻灯片|\b(?:presentation|pitch|report|slides?|talk|ppt)\b/i,
      /逻辑|提纲|结构|开头|复盘|梳理|提炼|大纲|重点|顺序|精简|组织|\b(?:outline|structure|organize|organised|organized|summarize|prioritize|rehearse|rehearsed)\b/i,
      '汇报里怎样组织论点和证据，是这组对话关心的事。','先写听众需要做的决定，再用一条结论、一个依据和一个限制说明理由。'],
    ['资料核验',3,/文献|出处|引用|论文|数据来源|参考资料|原始资料|原文|期刊|资料来源|\b(?:sources?|references?|citation[s]?|paper[s]?|doi|bibliography)\b/i,
      /检索|查[找证到过了]|核[对实查验]|验证|考证|真伪|追溯|比对|是否真实|\b(?:verify|verified|validate|validated|fact-check|check|checked|cross-check|trace|search|searched|look up)\b/i,
      '这里问到一段说法能否在资料里找到直接依据。','引用之前，把论点、原文位置、适用条件并排记下，确认来源支持这句话。'],
    ['原理推演',2,/公式|物理|定理|函数|方程|数学|电路|力学|几何|结论|\b(?:theorem|mechanism|formula|equation|physics|calculus|circuit)\b/i,
      /推导|求证|证明|解释|为什么|怎么理解|原理|验算|如何算|求解|\b(?:derive|derived|prove|proved|explain|why|solve|solved|reasoning)\b/i,
      '公式或结论背后的推导步骤，是这组记录的共同线索。','从已知条件写起，每次只推进一步，最后代入一个简单例子验算。'],
    ['实验分析',3,/实验|变量|样本|观测|测量|误差|\b(?:data|experiment[s]?|measurement[s]?|samples?|variables?)\b/i,
      /控制|对照|假设|拟合|回归|检验|归因|复测|分析|统计|设计|测了|\b(?:measured|analyze|analysed|analyzed|hypothesis|control|regression|fit|test|tested|design)\b/i,
      '这些提问涉及怎样设计对照或用数据检验一个判断。','下一次先记录预期结果和可能的干扰因素，再把测量结果与预期并排比较。'],
    ['学习规划',1,/学习|自学|复习|备考|课程|\b(?:learn|learning|study|exam|courses?)\b/i,
      /计划|推荐|路线|安排|时间表|分阶段|从哪.{0,4}开始|入门|\b(?:plan|schedule|roadmap|path|recommend|organize|designed|planned)\b/i,
      '这组发言把学习目标和起点、顺序或时间安排联系在了一起。','下次挑一件学完后能独立完成的小事，用它反推第一周的学习任务。'],
    ['脚本处理',2,/脚本|自动化|程序|\b(?:python|javascript|typescript|sql|bash|scripts?)\b/i,
      /整理|批量|自动[处生化]|解析|清洗|爬取|重命名|筛选|合并|提取|转换|导出|统计|排序|\b(?:automate|automated|convert|converted|parse|parsed|sort|sorted|organize|organized|extract|rename|renamed|merge|batch|filter|export)\b/i,
      '这些对话考虑用一段程序完成重复的数据处理。','先用三个样本写清输入和预期输出，试跑通过后再处理整批文件。'],
    ['代码调试',3,/代码|脚本|程序|运行|函数|接口|网页|前端|后端|数据库|\b(?:python|javascript|typescript|java|api|server|app|scripts?|function|code|sql|tests?)\b/i,
      /调试|修复|定位|排查|崩溃|异常|报错|错误|复现|测试失败|跑不通|\b(?:fix|fixed|debug|debugged|error|traceback|exception|failing|fails?|failed|crash|crashed|bug|reproduce)\b/i,
      '问题出现在哪里、如何定位原因，是这组调试线索的重点。','遇到报错时，先保留能复现的最小输入，再一次只改一个地方验证。'],
    ['方案取舍',2,/方案|版本|选项|路线|做法|机会|产品|\b(?:options?|approaches|plans?|proposals?|versions?|alternatives?)\b/i,
      /优缺点|利弊|差别|比较|权衡|取舍|对比|更适合|怎么选|选[了哪]|决定用|\b(?:choose|chose|weigh|compare|compared|preferred|trade-offs?|pros and cons|decide|decided)\b/i,
      '多种做法放在一起时，你谈到了差异或选择依据。','先定下一条不可妥协的条件，再用同一组标准逐项比较候选方案。'],
    ['拆解计划',2,/项目|任务|进度|需求|目标|活动|工作|\b(?:project|tasks?|goals?|workshop|event|requirements?)\b/i,
      /拆[分解]|排期|优先级|分工|阶段|里程碑|推进|行动清单|排进度|\b(?:break down|broke down|milestones?|prioritize|prioritized|split|schedule|scheduled|phases?|delegate|delegated)\b/i,
      '这些对话把一个目标拆成了顺序、分工或进度方面的问题。','列出最小交付物，再给它标出负责人、截止日和验收条件。'],
    ['跨语表达',1,/英文|英语|法语|日语|西班牙语|中文|译文|双语|德语|韩语|这句话|\b(?:english|chinese|french|japanese|spanish|korean|german|paragraph|sentence)\b/i,
      /翻译|译成|译为|怎么说|怎么表达|改成|转成|校译|\b(?:translate|translated|translation|say in|render into)\b/i,
      '这组记录涉及同一层意思在不同语言中的表达。','翻译前写下给谁看、用在什么场景，再用自己的话把译文复述回来。'],
    ['路线规划',1,/徒步|自驾|旅行|行程|旅游|游玩|出行|\b(?:travel|trip|hike|hiking|itinerary|tour)\b/i,
      /路线|攻略|规划|设计|安排|换乘|怎么走|\b(?:route|plan|planned|design|organize|organized|schedule)\b/i,
      '这组对话在讨论怎样把目的地串成一条能走的路线。','先标出必须按时抵达的地点，给路程预留缓冲，再安排沿途的停留。'],
    ['餐食安排',1,/晚餐|午饭|早餐|晚饭|食谱|菜单|食材|备餐|\b(?:dinner|meal[s]?|breakfast|lunch|recipes?|menu)\b/i,
      /搭配|安排|推荐|怎么做|做了|计划|几人份|[一二两三四五六]人份|\b(?:plan|planned|recommend|prep|prepared|cook|cooked|make|made)\b/i,
      '记录中有关于选菜、准备食材或搭配餐食的提问。','先列出手边的食材和可用时间，再选一道能和下一餐共用材料的菜。']
  ]

  // Remove attributed and copied phrases from matching, preserving the original offsets.
  const quoted=/“[^”\n]*”|「[^」\n]*」|‘[^’\n]*’|"[^"\n]*"|`[^`\n]*`/g
  const copied=/扮演|以下是.{0,8}(?:材料|文本|原文|示例)|[他她][说写]|举例来说|比如说|假设[我你他她]|假如|翻译.{0,8}[:：]|\b(?:roleplay|pretend|he said|she said|for example|imagine|translate.{0,10}:)/i
  const secret=/(?:密码|口令|密钥|api[_ -]?key|password|access[_ -]?token)\s*[:：=]|sk-[a-z0-9_-]{12}|[\w.+-]@[\w.-]|\d{11}|[\u202a-\u202e\u2066-\u2069]/i
  // "Practice" needs a first-person account of a concrete attempt. Asking repeatedly
  // is still exploration. Neither tag claims proficiency or verifies a result.
  const tried=/(?:^|[，,。！!?？\s])(?:今年|去年|之前|上周|上个月|刚才|当时|后来|这次|今天|昨天)?我(?:自己|又|已经|曾经|刚刚?|后来|还|也|先|重新|今天|昨天){0,3}(?:(?:用|把|将|对|按|在)[^，。！？,!?]{0,22})?(?:[改写做选拍画编译读调试查测跑练排删比算]|修改|整理|设计|录制|调整|计划|验证|比较|修复|推导|分析|核对|规划|尝试|翻译|重写|拆分|完成|检查|测试|测试过|推演|拍摄|运行|拍下)(?:完|好|过|下|成|出|通)?(?:了|过)|\bI(?:['’]ve| have)?(?: already| just| recently)? (?:tried|made|used|edited|rewrote|wrote|tested|verified|compiled|debugged|fixed|designed|planned|prepared|cooked|translated|measured|took|chose|analyzed|organised|organized|revised|built|ran|checked|compared|solved|derived|proved|reordered|changed|split|broke down)\b/i
  const tentative=/如果|假如|要是|还没|并未|没有|打算|我想|计划要|将要|请你|帮我|我让|我请|我没|我不|\b(?:if|suppose|assuming|haven't|have not|didn't|did not|would|might)\b/i
  const chronological=(a,b)=>a.ts-b.ts||a.chat-b.chat
  function excerpt(original,at,end){
    // Work in UTF-16 offsets to keep the exact contiguous input, including newlines.
    let start=Math.max(0,Math.min(original.length-150,Math.floor((at+end-150)/2)))
    if(/[\uDC00-\uDFFF]/.test(original[start]))start++
    let stop=Math.min(original.length,start+150)
    if(/[\uD800-\uDBFF]/.test(original[stop-1]))stop--
    return original.slice(start,stop)
  }
  function message(b,c,day,ts,str){
    if(!str||str.length<4||!Number.isFinite(ts)||!Number.isInteger(day))return
    // A bounded opening keeps pasted source files and prompt transcripts out of the tree.
    const text=str.slice(0,1500).split(/```|(?:^|\n)\s*(?:>|system:|assistant:|user:)/i,1)[0]
    if(!text||secret.test(text))return
    const plain=text.replace(quoted,m=>' '.repeat(m.length))
    const chat=b.chats+1
    let state=states.get(b)
    if(!state){state=new Map();states.set(b,state)}
    for(const rule of rules){
      const [name,,object,action]=rule
      const subject=object.exec(plain)
      if(!subject)continue
      const begin=Math.max(0,subject.index-65)
      const near=plain.slice(begin,subject.index+subject[0].length+65)
      const cue=action.exec(near)
      if(!cue)continue
      if(begin+cue.index===subject.index&&cue[0]===subject[0])continue
      const at=Math.min(subject.index,begin+cue.index)
      const end=Math.max(subject.index+subject[0].length,begin+cue.index+cue[0].length)
      if(/[。！？!?\n]|\.\s/.test(plain.slice(at,end)))continue
      const lead=plain.slice(Math.max(0,at-48),end)
      if(copied.test(lead))continue
      const pos=begin+cue.index
      const clause=plain.slice(Math.max(0,pos-44),pos).split(/[。！？!?\n，,]|\.\s/).at(-1)+
        plain.slice(pos,pos+32).split(/[。！？!?\n，,]|\.\s/,1)[0]
      const did=tried.test(clause)&&!tentative.test(clause)
      const ref={day,chat,ts,did,excerpt:excerpt(text,at,end)}
      const item=state.get(name)||{rule,days:new Set(),count:0,chats:0}
      item.days.add(day)
      item.count++
      if(item.lastChat!==chat){item.chats++;item.lastChat=chat}
      if(!item.first||chronological(ref,item.first)<0)item.first=ref
      if(!item.last||chronological(ref,item.last)>=0)item.last=ref
      const quality=(did?200:0)+Math.min(ref.excerpt.length,85)
      if(!item.best||quality>item.quality){item.best=ref;item.quality=quality}
      state.set(name,item)
    }
  }
  function finish(b){
    const state=states.get(b)||new Map()
    states.delete(b)
    // Dates and thread coverage outweigh rapid repeats within a single thread.
    const score=s=>2*Math.log2(s.days.size+1)+Math.log2(s.chats+1)+
      .2*Math.log2(s.count+1)+s.rule[1]+(s.best.did?4:0)
    b.practice=[...state.values()].sort((a,b)=>score(b)-score(a)).slice(0,6).map(s=>{
      const [name,,,,detail,reuse]=s.rule
      const refs=[s.first,s.best,s.last].sort(chronological)
        .filter((r,i,a)=>a.findIndex(v=>r.chat===v.chat&&r.day===v.day&&r.excerpt===v.excerpt)===i)
        .map(({day,chat,excerpt})=>({date:new Date(day*86400000).toISOString().slice(0,10),chat,role:'user',excerpt}))
      return {name,kind:s.best.did?'练习':'探索',detail,reuse,refs,count:s.count,days:s.days.size,chats:s.chats}
    })
  }
  return {message,finish}
}

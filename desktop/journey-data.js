// Fictional conversations. Keep the same export -> importer -> report path as a real archive.
function journeySample(){
  const topics=['纸桥实验','课堂摄影','物理实验网页']
  const chats=[
    ['2024-01-12',0,'一张纸的跨度',
      '我想让学生用一张 A4 纸搭一座桥。',
      '桥墩可以用两本一样厚的书。你想先试多大的跨度？',
      '讲台上刚好有两本物理书，我先把它们分开十五厘米。'],
    ['2024-02-28',1,'手和影子',
      '想给新学期拍一组照片，只拍做实验的手。',
      '可以先在窗边取景，留一点桌面放工具的影子。',
      '我试了侧光，照片里能看清手指压出的折痕。'],
    ['2024-03-07',0,'第二枚硬币',
      '第一枚硬币还在桥上。放到第二枚，纸桥就塌了。',
      '是纸从书上滑下来，还是中间先凹下去？',
      '中间先弯的。为什么同一张纸，卷起来就能托住一盒粉笔？'],
    ['2024-03-21',1,'拍清下落的一瞬',
      '硬币掉得太快，照片里看不清它的边。怎么拍？',
      '先固定手机，试试窗边的连拍，再挑硬币刚离开纸面的那一帧。',
      '我改用连拍又试了一次。照片里的硬币停在半空，手还没收回来。'],
    ['2024-04-11',0,'换一个问法',
      '备课卡住了。直接告诉学生怎么折，这节实验课还有什么意思？',
      '可以只演示平铺的纸桥，把下一步留给他们。',
      '我把教案改成一个问题。谁能让这张纸再多托住一枚硬币？'],
    ['2024-05-14',1,'桌面的刻度',
      '俯拍的照片里尺子有点歪，能解释一下透视是怎么回事吗？',
      '镜头朝一侧倾斜时，尺子两端离镜头的距离会不同。',
      '我用桌角对齐取景框，又拍了一张照片。两端的刻度终于一样宽了。'],
    ['2024-06-20',0,'桥面能不能卷',
      '学生把纸卷成了筒，硬币一直往下滚，该怎么算成绩？',
      '先和学生商量桥面要满足什么条件，再确定计分方式。',
      '听了学生的意见，我决定加一条规则。硬币要能自己停在桥上。'],
    ['2024-07-18',1,'像一部默片',
      '能不能把三张照片串成一个小故事？',
      '可以试试先给结果，再让大家猜前一秒发生了什么。',
      '我把照片倒过来排，先看空桌子，再看半空的硬币，最后是手。'],
    ['2024-08-22',2,'会摆动的圆点',
      '我想做一个物理实验网页，点一下就有一只小摆来回晃。',
      '可以先画悬点和摆球，用一根线连起来。',
      '我刚学 JavaScript，能用一个最简单的例子讲讲怎么画圆吗？'],
    ['2024-09-10',0,'两道折痕',
      '我把桥面两边各折起一厘米，这次纸桥托住了五枚硬币。',
      '可以在折前折后各画一张截面图。',
      '为什么只折了两道边，承重就差这么多？想从截面形状讲起。'],
    ['2024-10-16',1,'挑哪一张',
      '两张照片怎么选？一张能看出手势，另一张能看清刻度。',
      '你希望学生看完能回答哪个问题？',
      '这次要讲读数，我选能看清刻度的那张照片。'],
    ['2024-11-08',0,'重来一次',
      '今天又测了一次纸桥，同样的折法只撑住三枚。差别出在哪？',
      '检查一下桥墩间距和纸有没有用过。',
      '我翻了上次的照片，两本书离得更近。下次先量跨度再放硬币。'],
    ['2024-11-27',1,'一年里的手',
      '想把一学期的课堂照片做成一本小相册，封面用哪张好？',
      '可以选动作还没结束的一张，让人想往下翻。',
      '我用捏着硬币的手做封面，最后一页只放那张空桌子的照片。'],
    ['2024-12-19',0,'留下第一座桥',
      '今天完成了这学期的纸桥实验。最初塌掉的那座还夹在物理书里。',
      '要给它留一张标签吗？',
      '我在纸桥背面写了日期和那句老问题。一张纸能托住几枚硬币？'],

    ['2025-01-09',0,'手风琴的启发',
      '音乐教室里有架手风琴。我想把纸桥也折成那个样子。',
      '可以顺着跨度的方向折，让每一道折痕都架在两本书上。',
      '我把纸折成了手风琴。放到第十枚硬币，桥还站着。'],
    ['2025-02-17',0,'一次只改一件事',
      '这次想做对照实验，折痕数量和跨度都变了，根本比不出来。',
      '这堂课更想研究哪个变量？',
      '我先固定跨度，只改折痕数量。帮我检查还有哪些变量要控制。'],
    ['2025-03-06',1,'折痕的阴影',
      '我从正上方拍了照片，可是看不出折痕有多深。',
      '让光线从侧边擦过，再从桥头拍一张。',
      '我试着把两张照片并排放，俯视图数折痕，侧面图看高度。'],
    ['2025-03-28',0,'别把硬币摞歪',
      '实验出了个新问题，硬币还没压塌桥，自己先倒了。',
      '试试用一个很轻的小纸托，把接触的位置固定下来。',
      '我剪了个小纸托，复测时每次都对准桥的正中间。'],
    ['2025-04-18',2,'让摆钟慢下来',
      '物理实验网页上的摆球跑得太快，我想加一个慢放按钮。',
      '可以把显示速度和模拟时间分开。',
      '能举个例子吗？我想弄懂网页每次刷新是怎么计算时间的。'],
    ['2025-05-09',0,'三次测量',
      '我们重新做了三次实验，纸桥分别托住十一、十六、十二枚硬币。',
      '这三座桥都用新纸折的吗？',
      '都是新纸。先别删掉十六，帮我分析这次测量的误差可能来自哪里。'],
    ['2025-05-23',0,'折纸也有误差',
      '我把三座桥并排比较，发现承重最多的那座折得最整齐。',
      '你打算怎样让折痕的间隔更接近？',
      '我在纸边画了等距刻度，再测一次，看数据还会不会差那么远。'],
    ['2025-06-13',1,'照片上的箭头',
      '怎么在实验照片上标出纸托的位置，又不挡住折痕？',
      '可以把注释放在画面外侧，只留一根细线指向纸托。',
      '我给照片留了白边，学生可以直接在上面画受力图。'],
    ['2025-07-25',2,'暂停之后',
      '调试网页时卡住了。暂停再继续，摆球就跳了一大截。',
      '看看重新开始时有没有把暂停的时间也算进去。',
      '我修复了计时函数，关掉网页标签再回来也不会跳了。'],
    ['2025-09-04',0,'谁来定规则',
      '我想把实验课变成一场听证会，让每组替自己的测试方法辩护。',
      '可以先给出两份条件不同的记录，让大家判断能不能比较。',
      '我设计了两组对照实验，一组换了纸，一组只改折痕。'],
    ['2025-09-29',1,'看一遍慢动作',
      '我把纸桥弯下去的连拍照片做成了六秒的小动画。',
      '可以在哪一帧停下来让学生猜下一步？',
      '先停在桥面刚弯的那一帧，等大家画完预测图再继续播放。'],
    ['2025-10-15',0,'同一把尺子',
      '学生复测后说，硬币放得太快也会影响实验结果。',
      '考虑把放硬币的间隔写进测试表。',
      '根据他们的反馈，我把测试规则改成每隔三秒放一枚。'],
    ['2025-11-13',2,'把纸桥搬上屏幕',
      '我想把实验记录表做成一个网页，让每组自己填数据。',
      '可以从组号、折痕数、承重和备注这四栏开始。',
      '先做离线网页，教室里断网也能记。能帮我写个表格原型吗？'],
    ['2025-12-18',0,'折痕地图',
      '今天完成了全班的纸桥实验报告。我把数据画成散点图，同一种折法也有好几个点。',
      '把差得最远的两个点圈出来，邀请两组分享操作过程。',
      '复盘这节课，最有意思的是学生开始追问那两个点为什么离得这么远。'],

    ['2026-01-08',0,'把尺子交给学生',
      '今年我想让学生自己设计纸桥的承重测试。',
      '试着只发材料，让每组写下他们认为公平的规则。',
      '我收起了去年的实验单，给每组发了一张白纸。'],
    ['2026-02-27',2,'一组一行',
      '我写了一个实验记录网页，想让学生输完数据就看到散点图。',
      '可以先用三组数据试画，检查横纵轴的单位。',
      '我试了三组数据，网页把空白也画成零了，怎么修复？'],
    ['2026-03-12',0,'桥塌了算哪一次',
      '第一轮测试就有争议。压塌纸桥的那枚硬币，到底算不算？',
      '能不能把两种计数法放在同一段录像上试一试？',
      '我和学生对比了两种方案，决定只数桥塌之前稳定停留三秒的硬币。'],
    ['2026-03-26',0,'换组复测',
      '二组按一组的说明复测，纸桥少托住了四枚硬币。为什么？',
      '把两组操作按顺序排开，看第一处不同在哪里。',
      '我和学生一起回看录像，发现两组量跨度的起点不一样。'],
    ['2026-04-09',2,'刷新以后',
      '实验网页一刷新就丢数据，我能把记录存在这台电脑里吗？',
      '可以试着按组号保存，再给老师一个手动导出的入口。',
      '我给网页加了导出按钮，先用空表和满表各测试一次。'],
    ['2026-04-23',0,'第二版说明书',
      '学生把跨度的起点画在图上，我跟他们又做了一轮对照实验。',
      '换一个没看过图的组试试，看看他们怎么量。',
      '这次换组复测，两个组都从书的内沿开始量了。'],
    ['2026-05-15',1,'照片里的盲点',
      '想拍一张能看清整套测试装置的照片，怎么安排构图？',
      '镜头可以稍微高过桌面，同时收进书的内沿和尺子。',
      '我把照片打印出来请学生找问题。他们一眼就看出纸托偏了。'],
    ['2026-06-11',0,'第三次改进',
      '学生给纸托画了定位线，还设计了一个检查桥面的方法。',
      '第三次试验里，他们会记录哪些信息？',
      '我们决定保留最大承重，再加一栏，记录每次失败的原因。'],
    ['2026-07-16',2,'让每个点都有故事',
      '能不能把散点图变成展览地图？点一下，就看见那座桥。',
      '给每个数据点配一个编号，按编号关联作品和记录。',
      '我做了个网页原型，点击圆点会翻出学生手写的实验笔记。'],
    ['2026-09-10',0,'一座桥的一生',
      '我想把纸桥实验办成一场展览。第一件展品该放什么？',
      '有没有一件东西，能让观众一眼看懂你们最初的问题？',
      '我从物理书里取出第一座桥，背面还写着两年前的日期。'],
    ['2026-10-09',2,'投影幕前的最后一排',
      '展览网页投到教室幕布上，最后一排的学生看不清图例。',
      '试着把图例移到图旁，直接标出每个符号的含义。',
      '听了学生的反馈，我把网页上的小图例换成了大号文字。'],
    ['2026-10-29',0,'给失败留个位置',
      '有个学生问，没撑过第二枚硬币的纸桥，也可以参展吗？',
      '如果展出它，你希望参观者知道什么？',
      '我决定撤掉入口的承重排行榜，把那座失败的纸桥摆进展柜。'],
    ['2026-11-19',2,'断网彩排',
      '彩排时网页图片全没了。我想排查一下网页里哪些文件还在联网加载。',
      '可以关掉网络，逐项检查图像和脚本的加载结果。',
      '我修复了图片路径，又断网测试了一遍。展览网页可以离线打开了。'],
    ['2026-12-11',0,'开幕那天',
      '今天我们终于办成了纸桥展览。孩子们进门先看见那座塌掉的桥。',
      '散场以后，你最想记住哪个画面？',
      '我最难忘的，是那座失败的纸桥也被摆进了展柜。']
  ]
  return chats.map(([day,topic,subtitle,first,reply,last],i)=>{
    const hour=[9,14,18,20,11,16,21][i%7]
    const start=Date.parse(day+'T'+String(hour).padStart(2,'0')+':'+String((i*19+8)%60).padStart(2,'0')+':00+08:00')/1000
    return {
      id:'fiction-bridge-'+day,title:topics[topic]+' · '+subtitle,
      messages:[
        {role:'user',create_time:start,content:first},
        {role:'assistant',create_time:start+12,content:reply},
        {role:'user',create_time:start+96,content:last}
      ]
    }
  })
}

// The desktop sampler has already screened these rows. Only match the speaker's
// words, never a generated conversation title, quoted reply or pasted code.
function journeyEvidence(rows){
  const result=[]
  for(const row of rows){
    if(!row||typeof row.text!=='string'||(row.role&&row.role!=='user'))continue
    const text=row.text.split(/~~~|```|(?:^|\n)\s*(?:>|system:|assistant:|user:)/i,1)[0]
      .replace(/“[^”\n]*”|「[^」\n]*」|‘[^’\n]*’|"[^"\n]*"/g,' ').trim()
    if(!text||/^(?:角色扮演|你现在是|请扮演|以下是.{0,8}(?:材料|文本|原文)|(?:学生|同事|朋友|老师|他|她)(?:说|问)[，,：:]|(?:助手|系统|用户)\s*[:：]|pretend\b|roleplay\b)/i.test(text))continue
    result.push({row,text})
  }
  return result
}

function journeyPortrait(rows){
  // Each label describes one observable conversational move. Counts, examples
  // and copy must all describe the same move, even when several apply.
  const dimensions=[
    ['思维方式',[
      ['追问原因','你问到了现象背后的原因，或一个结论是怎么推出来的。',/为什么|为何|怎么回事|原理|怎么理解|原因在哪|问题出在|差别出在|怎么推导|推导一下|如何解释|解释一下|\b(?:why|how does|what causes|derive|explain)\b/i],
      ['做对照','你把不同条件放在一起比较，想看清差别。',/对照实验|控制变量|变量.{0,6}控制|只改.{1,12}(?:看|数量|大小|间距)|对比|差异|并排比较|区别在哪|有何区别|\b(?:controlled experiment|compare|difference between|side by side)\b/i],
      ['拆开问题','提问里出现了分步骤、列提纲或把任务拆小的要求。',/拆解|拆分|分步|一步一步|列(?:出|个|一下).{0,6}(?:清单|提纲|步骤)|先.{1,12}再.{1,12}最后|\b(?:step by step|break (?:it|this) down|outline)\b/i]
    ]],
    ['学习习惯',[
      ['动手再试','你提到了亲手试过的过程，或重新做了一遍的细节。',/我(?:们)?[^。！？\n]{0,14}(?:试了|试过|试着|又拍了|又测了|重新做了|重新跑了|再测了|重做了|第二次尝试)|(?:又|重新|换组)(?:做了.{0,5}实验|试了|复测|跑了|测了)|\b(?:i|we) (?:just |already |have )?(?:tried|tested|retested|reran|repeated)\b/i],
      ['回看过程','你回看了先前的步骤，或提出了复盘的请求。',/复盘|回看|回顾|错题|我(?:翻|看)了上次|总结.{0,6}(?:教训|经验|错误)|\b(?:retrospective|look(?:ed)? back|review my|learn from my mistakes)\b/i],
      ['从例子入手','你提出用例子、练习或演示来理解问题。',/举.{0,5}例|用.{0,7}例子|举个反例|示范|演示一下|出.{0,5}(?:练习|道题)|考考我|具体案例|\b(?:worked example|give me an example|show me how|quiz me|practice problems?)\b/i]
    ]],
    ['创造力',[
      ['换一种表达','你尝试把手头的内容换成另一种形式来呈现。',/(?:把|将).{1,22}(?:变成|改成|改编|办成|折成|串成|画成|做成|写成|拍成|剪成|转成|设计成|转换成)|(?:用|拿).{1,9}(?:搭一|做封面|当作|比喻)|\b(?:turn|transform|adapt)\b.{1,48}\binto\b/i],
      ['尝试不同版本','你提出了不同的版本、角度或风格。',/换(?:一种|个|一个)(?:风格|角度|写法|思路|形式|说法)|换个问法|(?:两|三|多|几|\d+)种(?:风格|方案|写法|构思|思路)|再.{0,4}(?:做|写|试|画)一版|脑暴|头脑风暴|\b(?:brainstorm|variations|different style|another version)\b/i],
      ['构思作品','你说到了想做的作品，或准备怎样设计它。',/(?:我想|我打算|帮我|我要|我设计了|我准备|我做了|能不能|想拍).{0,20}(?:一张|一组|一个|一场|一座|一款|一部|一本|一幅|一段)?(?:展览|游戏|网页|视频|海报|照片|动画|故事|剧本|图标|角色|课程|小说|实验|应用|软件)|\b(?:create|design|make|build|develop)\b.{0,28}\b(?:game|app|poster|story|site|website|film|video)\b/i]
    ]],
    ['决策偏好',[
      ['听取反馈','你在做选择或调整时，提到了其他人的意见。',/(?:听了|根据|参考|采纳).{0,10}(?:建议|反馈|意见|评价)|(?:问问|听听|征求).{0,10}(?:建议|意见|看法)|\b(?:based on|after|listen to|ask for)\b.{0,32}\b(?:feedback|suggestions?|advice)\b/i],
      ['比较选项','你询问了方案的优缺点，或明确比较过几个选项。',/优缺点|利弊|权衡|怎么选|如何选|哪个更|哪[个张种]好|选哪|值不值得|更适合|(?:比较|对比).{0,10}(?:方案|版本|价格)|\b(?:pros and cons|trade[ -]?offs?|which (?:one|is better)|worth it|weigh the options)\b/i],
      ['明确取舍','你在对话里写下了自己的选择，或明确了要优先保留什么。',/我(?:们)?(?:最后|还是|已经|更|最终)?(?:决定|选了|选用|选择|选能|选那|选这|倾向|优先|宁可|宁愿)|先别.{0,8}(?:删|改|动)|(?:必须|优先|决定)(?:保留|考虑|保证|满足)|\b(?:i|we) (?:decided|chose|prefer|prioriti[sz]e|would rather)\b/i]
    ]]
  ]
  const evidence=journeyEvidence(rows).map(({row,text})=>({
    row,text:text.split(/[。！？!?\n]|\.\s/)
      .filter(part=>!/(?:没(?:有)?|不曾|未曾|从未)(?:尝试|试过|试着|做过|决定|选过)|^(?:学生|他们|她们|同事|朋友|老师|他|她)(?:们|说|想|要|问|试|把|决定|选择|设计)|\b(?:he|she|they) (?:tried|chose|asked|decided)\b/i.test(part))
      .join('。')
  }))
  return dimensions.map(([name,rules])=>{
    let best=[]
    let winner
    for(const rule of rules){
      const hits=evidence.filter(item=>rule[2].test(item.text))
      if(hits.length>best.length){
        best=hits
        winner=rule
      }
    }
    if(!winner)return {name,label:'线索不足',detail:'这段记录里还没有找到足够明确的表达。',count:0,refs:[]}
    const [label,description]=winner
    const seen=new Set()
    const unique=[]
    for(const {text,row} of best){
      if(seen.has(text))continue
      seen.add(text)
      unique.push(row)
    }
    const refs=unique.length<=3?unique:[unique[0],unique[Math.floor(unique.length/2)],unique.at(-1)]
    const detail=unique.length===1?description+'仅见一个例子，暂不推断习惯。':description
    return {name,label,detail,count:best.length,refs}
  })
}

function journeyChanges(yearGroups){
  // Skills require an action and an object in the same sentence. An interest
  // only indicates a topic of conversation. Neither count measures proficiency.
  const skills=[
    ['实验分析',/实验|复测|测量|误差|变量|承重|假设|测试方法|\b(?:experiments?|hypothesis|measurements?|variables?)\b/i,
      /测了|复测|对照|分析|检验|控制|比较|测一次|设计|固定|只改|验证|排除|\b(?:design|control|compare|measure|test|analy[sz]e|repeat|verify)(?:d|s)?\b/i],
    ['画面构思',/摄影|照片|镜头|拍摄|相机|构图|取景|连拍|光圈|\b(?:lens|camera|composition|photos?|lighting)\b/i,
      /怎么拍|对齐|侧光|曝光|对焦|怎么安排|角度|拍了|拍一|选|并排|俯拍|拍出|调色|试了|\b(?:shoot|compose|frame|capture|focus|adjust|take|took)\b/i],
    ['数据分析',/数据|统计表|图表|散点图|柱状图|折线图|表格|\b(?:data|statistics|charts?|graphs?|spreadsheet)\b/i,
      /画(?:成|出|图|了|散点图)|分析|拟合|统计|整理|生成|清洗|导出|排序|计算|汇总|可视化|比较|筛选|\b(?:plot|analy[sz]e|clean|aggregate|visuali[sz]e|sort|filter|export|calculate)\b/i],
    ['编程实现',/网页|程序|脚本|前端|后端|函数|插件|接口|小程序|代码|数据库|\b(?:html|css|javascript|python|react|typescript|rust|code|sql|api|app|script|website)\b/i,
      /做|制作|写|搭建|开发|实现|打包|部署|上线|添加|加了|加一个|接入|跑通|生成|原型|测试|修复|排查|调试|\b(?:build|built|create|develop|implement|write|wrote|test|debug|deploy|fix)(?:d|ed|ing)?\b/i],
    ['教学设计',/教学|教案|学生|课堂|备课|实验课|课时|课程|讲义|练习题|\b(?:lesson|students?|curriculum|classroom)\b/i,
      /设计|改成|改为|讲解(?!员)|安排|演示|布置|编写|准备|讲起|计划|提问|让.{0,5}(?:学生|每组|大家)|怎么教|\b(?:plan|teach|design|explain|prepare|structure|engage)\b/i],
    ['玩法设计',/游戏|关卡|玩家|通关|跳跃手感|复活点|新手引导|玩法|\b(?:game|levels?|gameplay|players?|playtest)\b/i,
      /设计|制作|调整|试玩|改成|改了|体验|实现|平衡|迭代|引导|反馈|优化|\b(?:design|create|balance|adjust|test|tweak|prototype|build|implement|feedback)\b/i],
    ['原理推演',/原理|公式|方程|定理|物理|数学|几何|电路|结论|\b(?:formula|theorem|equation|geometry|physics|calculus)\b/i,
      /推导|求证|证明|解释|为什么|怎么理解|验算|如何算|求解|\b(?:derive|prove|explain|why|solve)\b/i],
    ['叙事编排',/相册|故事|视频|剧本|镜头|照片|情节|分镜|展品|展览|章节|展柜|\b(?:story|album|scene|script|plot|exhibit)\b/i,
      /开头|结尾|串成|倒过来|第一件|顺序|第一张|最后一页|翻出|摆进|收尾|主线|转场|编排|铺垫|剪辑|改编|\b(?:order|sequence|arrange|structure|ending|edit)\b/i],
    ['文字编辑',/论文|标题|文章|邮件|简历|摘要|稿子|文案|句子|小说|剧本|报告|措辞|段落|\b(?:article|essay|email|text|draft|paper|report|novel)\b/i,
      /校对|润色|改写|写一|修改|改成|扩写|精简|起草|续写|写了|重写|压缩|\b(?:write|revise|proofread|rewrite|edit|shorten|polish)\b/i],
    ['视觉设计',/界面|配色|网页|展板|版面|排版|字号|海报|封面|字体|图例|图标|幻灯片|\b(?:layout|poster|font|ui|graphics|colors?)\b/i,
      /换成|设计|调整|留白|放大|缩小|对齐|大一点|加粗|布局|改成|制作|做一|\b(?:design|change|align|resize|adjust|create)\b/i],
    ['资料核验',/出处|文献|论文|数据来源|引用|史料|原文|资料|\b(?:sources?|references?|papers?|citation)\b/i,
      /查找|查证|核实|核对|验证|检索|查一下|查阅|搜索|考证|真伪|\b(?:check|search|verify|validate|confirm)\b/i],
    ['跨语表达',/中文|英文|英语|法语|日语|西班牙语|汉语|德语|双语|译文|口语|\b(?:english|chinese|french|japanese|spanish|german)\b/i,
      /翻译|怎么说|怎么写|译成|改成|译为|翻成|练习|对照|润色|校对|\b(?:translate|practice|polish|proofread|say)\b/i],
    ['计划安排',/项目|工作|学习|出行|旅行|行程|活动|比赛|任务|复习|健身|训练|考试|\b(?:project|travel|trip|exam|study|training|workout)\b/i,
      /计划|安排|日程|制定|规划|拆分|排期|时间表|优先级|路线|分工|分阶段|\b(?:schedule|plan|roadmap|itinerary|timeline|milestones?)\b/i],
    ['餐食搭配',/晚餐|午餐|晚饭|早餐|食谱|菜谱|便当|食材|\b(?:dinner|breakfast|lunch|meals?|recipe)\b/i,
      /安排|做一|搭配|替代|准备|怎么做|做了|计划|设计|\b(?:prepare|plan|cook|substitute|make)\b/i]
  ]
  const interests=[
    ['物理实验',/纸桥|物理|承重|硬币|折痕|桥面|纸托|摆球|电路|力学|实验课|受力图|单摆|\b(?:physics|pendulum|mechanics|circuits?)\b/i],
    ['摄影记录',/照片|摄影|镜头|相册|连拍|慢动作|相机|快门|俯拍|对焦|取景|拍照|构图|\b(?:photos?|photography|camera|lens|shutter)\b/i],
    ['编程开发',/网页|网站|软件|小程序|代码|脚本|编程|调试|前端|后端|接口|报错|部署|数据库|程序员|\b(?:programming|website|python|javascript|typescript|react|html|sql|github|code|api|rust|coding|debug)\b/i],
    ['课堂教学',/教学|教案|教师|学生|教室|实验课|老师|课堂|备课|讲台|课程|讲义|讲课|\b(?:teacher|teaching|students?|classroom|lesson)\b/i],
    ['展览策划',/展览|展柜|参展|展品|策展|布展|博物馆|美术馆|展厅|展区|\b(?:exhibit|exhibition|museum|gallery)\b/i],
    ['学术研究',/研究|论文|文献|期刊|科研|学术|综述|开题|答辩|对照实验|控制变量|统计学|假设检验|\b(?:research|thesis|dissertation|academic|literature)\b/i],
    ['游戏设计',/游戏|关卡|通关|玩法|玩家|手柄|新手教程|像素风|战斗系统|\b(?:games?|gameplay|unity|godot|unreal|rpg|npc|gaming)\b/i],
    ['写作阅读',/写作|小说|文学|作者|读书|读后感|诗歌|散文|书评|文案|剧本|文章|阅读|人物设定|\b(?:novel|literature|poetry|writing|book|reading|storytelling)\b/i],
    ['视听创作',/电影|配乐|视频|剪辑|分镜|音乐|乐器|吉他|钢琴|作曲|短片|动画|绘画|插画|海报|设计图|\b(?:music|films?|movie|video|animation|piano|guitar|illustration|painting)\b/i],
    ['语言学习',/翻译|英文|英语|日语|德语|法语|西班牙语|词汇|口语|单词|雅思|托福|\b(?:translate|english|french|japanese|spanish|grammar|vocabulary|ielts)\b/i],
    ['求职职场',/工作规划|求职|简历|面试|实习|转岗|岗位|职场|招聘|创业|职业|薪资|团队管理|汇报|运营|\b(?:career|interview|jobs?|internship|resume|hiring|startup)\b/i],
    ['旅行户外',/旅行|旅游|行程|景点|徒步|露营|自驾|机票|登山|酒店|民宿|签证|爬山|\b(?:travel|trip|itinerary|hiking|hotel|camping|flight)\b/i],
    ['运动健身',/运动计划|健身|跑步|游泳|锻炼|力量训练|瑜伽|马拉松|篮球|足球|羽毛球|骑行|\b(?:workout|exercise|fitness|basketball|marathon|running|swimming|cycling)\b/i],
    ['饮食烹饪',/做饭|做菜|菜谱|食谱|烹饪|早餐|午饭|晚餐|晚饭|烘焙|食材|烤箱|咖啡|美食|\b(?:food|dinner|recipes?|cooking|baking|coffee|breakfast)\b/i],
    ['日常生活',/宠物|养猫|养狗|小猫|小狗|装修|家具|家居|收纳|种花|园艺|穿搭|育儿|亲子|\b(?:pets?|cats?|dogs?|parenting|gardening|furniture|outfit)\b/i]
  ]
  const years=yearGroups.map(({rows})=>({
    size:rows.length,
    items:journeyEvidence(rows).map(({row,text})=>({row,text,parts:text.split(/[。！？!?\n]|\.\s/)}))
  }))
  function compare(rules){
    const results=[]
    for(const [name,object,action] of rules){
      const counts=[],refs=[],rates=[]
      let total=0
      for(const {size,items} of years){
        let count=0,ref=null
        for(const {row,text,parts} of items){
          if(!object.test(text)||action&&!parts.some(part=>object.test(part)&&action.test(part)))continue
          count++
          // Prefer a compact, self-contained line over a long or fragmentary prompt.
          if(!ref||Math.abs(32-text.length)<Math.abs(32-ref.text.length))ref=row
        }
        counts.push(count)
        refs.push(ref)
        total+=count
        if(size)rates.push(count/size)
      }
      if(!total)continue
      // Compare shares across observed years so a busier year alone does not
      // imply growth. Preserve empty slots and discount one-off mentions.
      const spread=Math.max(...rates)-Math.min(...rates)
      results.push({name,counts,refs,score:spread*total/(total+3),total})
    }
    return results.sort((a,b)=>b.score-a.score||b.total-a.total)
      .slice(0,6).map(({name,counts,refs})=>({name,counts,refs}))
  }
  return {skills:compare(skills),interests:compare(interests)}
}

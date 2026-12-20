'use strict'

// A single, authored reading of the fictional 2026 physics teacher export.
// Every reference must match one full user message in the supplied archive.
// This module is for the preview production only. It needs no client or token.
module.exports = function book(chats) {
  const byText = new Map()
  const counts = {chats:0, user:0, assistant:0, unknown:0, alt:0, empty:0, unrecognized:0, characters:0}
  const seen = new Set()
  for (const chat of chats) {
    const id = chat.conversation_id || chat.id
    if (id && seen.has(id)) throw Error('示例中有重复对话')
    if (id) seen.add(id)
    const conversation = []
    for (const node of Object.values(chat.mapping)) {
      const m = node.message
      if (m?.author?.role !== 'user' || m.metadata?.is_visually_hidden_from_conversation) continue
      const date = new Date(m.create_time * 1000 + 8 * 3600000).toISOString().slice(0, 10)
      const excerpt = m.content.parts.filter(p => typeof p === 'string').join('\n')
      if (!date.startsWith('2026-') || !excerpt.trim()) continue
      conversation.push({ date, excerpt })
    }
    if (!conversation.length) continue
    const number = ++counts.chats
    for (const {date, excerpt} of conversation) {
      counts.user++
      counts.characters += Array.from(excerpt).length
      const src = {date, chat:number, role:'user', excerpt}
      const list = byText.get(excerpt) || []
      list.push(src)
      byText.set(excerpt,list)
    }
  }
  const lookup = (text,day) => {
    const list = byText.get(text)
    if (list?.length !== 1) throw Error('需要一条完全匹配的虚构用户原话，未找到“' + text + '”')
    if (day && list[0].date !== '2026-' + day) throw Error('示例日期不符，需复核“' + text + '”')
    return list[0]
  }
  const chronological = (a,b) => a.date.localeCompare(b.date)
  const refs = (...sources) => [...new Set(sources)].sort(chronological)
  const skill = (name,detail,reuse,...sources) => ({name,detail,reuse,refs:refs(...sources)})
  const note = (title,body,...sources) => ({title,body,refs:refs(...sources)})
  const letter = (title,body,question,...sources) => ({
    title, letter:body, question,
    chapters:refs(...sources).map(source => ({source,body:source.excerpt}))
  })
  const first = lookup('今天有个学生问我，重的摆球摆得更快吗？','01-08')
  const almost = lookup('我差点就把答案告诉他们了。','03-12')
  const twin = lookup('两根线一样长，同时放手，两个球几乎同步。','04-16')
  const verify = lookup('我把教案里的结论擦掉了，换成一句：你打算怎么验证？','09-10')
  const last = lookup('下课铃响了，还有学生问我，老师，能换根短一点的线再试吗？','12-17')
  const journal = [
    {point:'一月，学生问起摆球的轻重。',source:first},
    {point:'三月，答案已经到了嘴边。',source:almost},
    {point:'四月，两个球几乎同步。',source:twin},
    {point:'九月，教案里多了一个问号。',source:verify},
    {point:'十二月，下课铃响，有人还想再试一次。',source:last}
  ]

  const race = lookup('他说的是谁先完成十个来回，操场上看别人荡秋千想到的。')
  const predict = lookup('那我先收一轮猜想，实验做完再把原来的纸条还给他们。')
  const sizes = lookup('翻到一对外径一样的实心球，一颗铝的，一颗钢的。')
  const metre = lookup('刚才两组都说自己量的是一米，拿过来一对，球心差了快两厘米。')
  const edges = lookup('一组量到球顶，另一组量到球底。我想把这两张图留到复习课。')
  const colleague = lookup('同事听完课只写了一句，你提完问题有没有等他们想？')
  const reply = lookup('我看了自己一段录课，居然是我先接的话。')
  const revise = lookup('我想让写预测的人亲手改最后那一句。')
  const turn = lookup('想让最后负责记数的孩子也有机会亲自放一次摆。')
  const pause = lookup('今天刻意停了五秒，有人终于把手举起来了。')
  const argument = lookup('他说，重的往下掉得更有劲，可让它往上回也更费劲。')
  const half = lookup('我把步骤里的器材顺序删了，空出半页让他们画装置。')
  const steel = lookup('今天备课组来听课，有人坚持钢球肯定先回来。')
  const rule = lookup('我问他，怎样才算赢？他在黑板上画了两条起跑线。')
  const count = lookup('我让全班跟着视频数，向左过线时都不出声。')
  const release = lookup('我们约好都从五度静止释放，不能用手推。')
  const a = lookup('铝球和钢球外径相同，都是悬点到球心一米，初始摆角五度。十个来回，一个20.1秒，一个20.0秒。')
  const b = lookup('交换计时员再来，铝球20.0秒，钢球20.2秒。这回顺序反了。')
  const insist = lookup('有个组不愿意写“相同”，说他们明明差了零点一秒。')
  const finding = lookup('最后写成了，在我们的计时精度下，没看出谁总是更快。')
  const graph = lookup('今天复盘的时候，两张柱状图看起来差别特别大，数据倒是一模一样。')
  const scale = lookup('一张从零开始，另一张从十九点九秒开始。')

  const chalk = lookup('她记了三次我走回讲台拿粉笔，又把粉笔放下了。')
  const debate = lookup('我去问了听课的同事。她说第二次我没接话，后排两个人开始争论到底该量到球的哪里。')
  const drawings = lookup('他们拿了尺子和球，画了三张图，自己排除了两张。')
  const drawer = lookup('备用线我放在讲台最下面的抽屉里了。')
  const hands = lookup('今天他们自己核对了摆长，自己数了十个来回，还交换了计时员。')
  const paper = lookup('我给每个人发了半张纸，可以只画图，可以不写名字。')
  const three = lookup('收到一张画了三个摆的纸，三根线画得一样长，球却一个比一个大。')
  const size = lookup('有人问他到底要比大小还是比轻重，这可比我说“控制变量”有用。')
  const volunteers = lookup('小组汇报永远是那一个人说，怎么让别人也有机会？')
  const timer = lookup('这回让计时员第一个开口，他说自己第一轮按早了。')
  const parent = lookup('开放日，一位家长问能不能再试一次，这次他想自己按表。')
  const zero = lookup('孩子说那得先说清楚从哪儿开始数，第一次过线算零。')

  const project = letter('谁先走完十个来回？',
    '学生在操场上看人荡秋千，想知道重的摆球会不会先走完十个来回。你们先得说清楚，怎么才算一个来回。三月，全班跟着视频一起数。球向左过线，大家不报数。等它向右再过线，才把数字加一。\n\n四月，铝球和钢球都从五度静止释放。第一轮，十个来回分别用了 20.1 秒和 20.0 秒。交换计时员再测，铝球 20.0 秒，钢球 20.2 秒。这次，先回来的换成了铝球。\n\n有个组不肯写“相同”。他们记得第一轮那 0.1 秒。你把他们斟酌过的那句话留在了聊天里，“在我们的计时精度下，没看出谁总是更快。”两次计时都派上了用场，连先后顺序颠倒这件事也有了用处。\n\n十月开放日，一位家长也想自己按表。这一次，孩子先开口提醒他，“第一次过线算零。”',
    '如果只能把实验中的一张表留给下一届，你会把两轮计时都写上，还是先遮住第二轮，等他们自己提出再测一次？',race,count,release,a,b,insist,finding,parent,zero)
  const coreSkills = [
    skill('实验设计',
      '两组都量到了一米，球心却差了快两厘米。有人量到球顶，有人量到球底。四月再做实验，你用外径相同的铝球和钢球，把摆长统一量到球心，约好都从五度静止释放。',
      '把两组的旧图并排投出来。请学生上台画出尺子的两个端点，再去挂球。',metre,edges,sizes,release,a),
    skill('课堂追问',
      '学生认定钢球先回来，你问他，“怎样才算赢？”他在黑板上画了两条起跑线。到了九月，你索性把结论擦掉，在教案上留了一句“你打算怎么验证？”',
      '下一次，等画完起跑线再问一句，“从哪一刻开始按秒表？”',steel,almost,rule,verify),
    skill('图表解读',
      '同一组数据，换了纵轴的起点，柱子的高低看起来就差了许多。你找到了那条藏在图底下的刻度线，一张从 0 秒画起，另一张从 19.9 秒画起。',
      '请学生给两幅图各配一句图注，分别说清总用时和相差的秒数。要放大细节，可以另画一张标清刻度的点图。',graph,scale)
  ]
  const depth = lookup('实验题给了两个位置，物体都浸没，还是有人写越深浮力越大。')
  const upper = lookup('他说下面压强变大了。追着问才发现，他忘了上表面的压强也变了。')
  const score = lookup('那道浮力题，写对结论但理由是“两个位置重量一样”，三分怎么给才说得过去？')
  const sketch = lookup('我把结论和依据分开给分，理由错了的可以补画一张图再来讲。')
  const sub = lookup('我把上个月那道浮力题换成了潜水器，有人问潜水器能不能调水舱。')
  const flood = lookup('他说浮力可以一样，但如果进了水，重力就变了。')
  const two = lookup('我试着只留两行，原来怎么想，现在凭什么改。')
  const returnSlip = lookup('我把开学时的猜想纸条发还给他们了。')
  const circle = lookup('有个孩子把“钢球一定先回来”的“一定”圈了起来。')
  const rethink = lookup('就讲那张不肯把零点一秒抹掉的记录表吧。')
  const redo = lookup('好，我直接重拍桌面，自己念问题。')
  const clock = lookup('路过旧货店看到一只老摆钟，想拿它做下学期开场。')
  const sound = lookup('我想把怎么调钟留到最后，开头只给他们听声音。')
  const columns = lookup('我先试着记三列，谁问的、谁说的、谁动手的。')
  const old = lookup('翻到以前的教案，连学生预计会说什么我都写满了。')
  const chorus = lookup('我把“学生齐答”那一行删了。')
  const length = lookup('要是把摆长从100厘米换到64厘米，学生肉眼能看出差别吗？')
  const spare = lookup('我想先把64厘米那根线收起来，等他们自己提要换。')
  const alternate = lookup('组里老师问，按你这样上课，万一学生一直不选你准备好的变量呢？')
  const todo = lookup('我决定留一张还没来得及做的实验清单。')

  const story = letter('你收起来的那根线',
    '一月，有个学生在操场上看人荡秋千，想知道重的摆球会不会摆得更快。四月，两个球几乎同时回来。六月，你把开学时写的猜想发回去，有个孩子只在“钢球一定先回来”这句话里圈出了两个字，“一定”。\n\n暑假，你在聊天框里问，摆长从 100 厘米改成 64 厘米，肉眼能看出差别吗？紧接着，你又说，想先把短线收起来，等学生自己提。备课组的老师问，万一他们一直不提呢？你决定留一张还没来得及做的实验清单。\n\n十二月十六日，你把备用线放进讲台最下面的抽屉。第二天，学生自己核对摆长，数了十个来回，还交换了计时员。下课铃响了，有人问你，“老师，能换根短一点的线再试吗？”\n\n八月想先收起来的那根线，十二月有人来要了。',
    '如果把这件事写进今年的教研笔记，你想用哪句话开头？',first,race,twin,returnSlip,circle,length,spare,alternate,todo,drawer,hands,last)
  const choices = letter('一句话值几分？',
    '五月，你拿来一道三分的浮力题。同一个体积不变的物体完全浸没在密度均匀的水里，换了深度，学生说浮力相同，理由是“两个位置重量一样”。结论碰巧答对了，你还想知道他是怎么想的。你把结论和依据分开给分，让他有机会补画一张图再来讲。\n\n还有学生只看到了下表面的压强变大，漏掉了上表面。到六月，你把题目改成潜水器，立刻有人问能不能调水舱。他想到了重力可以改变，浮力却可能保持不变。这个追问比答对一个选项透露得更多。\n\n后来，订正本上只剩下你想看的两行，“原来怎么想，现在凭什么改”。这两行，也够写下一个孩子为什么把“一定”圈起来。',
    '如果由学生给这道三分题定评分标准，你想请他们先讨论哪一分？',depth,upper,score,sketch,sub,flood,two,circle)
  const diagnosis = skill('错因诊断',
    '听到“越深浮力越大”，你追问了一句。原来学生只盯着物体的下表面。再碰到结论写对、理由讲不通的答案，你给学生留了补画一张图的机会。',
    '画一个竖直放置、完全浸没在密度均匀的水中的长方体。让学生用箭头标出上下两面受到的压力，再把它移深一点，比较这两个力的差。',depth,upper,sketch)
  const planning = skill('学案改写',
    '三月，你删掉器材顺序，腾出半页给学生画装置。八月，翻出一份早已替学生写好了回答的教案，你删掉了“学生齐答”那一行。',
    '下节课留出一行，课后原样补写学生的一句话。下一次备课，就从那句话开始。',half,old,chorus)
  const note1 = note('谁来写最后那句话',
    '一月，你打算把猜想纸条收上来，等实验做完再发回去。二月，你想让写预测的人亲手改最后一句。六月，那个圈出“一定”的孩子找到了他最想商量的两个字。',predict,revise,circle)
  const note2 = note('你也做过一次关于自己的实验',
    '同事问，你提完问题，等他们想了吗？你去看录课，发现先接话的竟是自己。三月，你试着停了五秒。等来的那只手，带来一句课本上找不到的话，“重的往下掉得更有劲，可让它往上回也更费劲。”',colleague,reply,pause,argument)
  const note3 = note('给那 0.1 秒留个位置',
    '暑假要做十分钟教学分享，你选中了那张有学生不肯把差值抹掉的记录表。你还打算自己重拍桌面、自己念问题。听课的老师可以亲自试试，面对这两轮数据，自己愿意在结论里写到哪一步。',insist,rethink,redo)
  const skills = [...coreSkills,diagnosis,planning,
    skill('同伴观课',
      '七月，你想在听课本上记三列，谁问、谁说、谁动手。十一月，同事记下了你三次拿起粉笔又放下。你特意追问第二次之后发生了什么。后排两人画了三张图，自己排除了两张。',
      '下次请同事随手记下一句学生的话，再记下他紧接着做的动作。把这两条记录带到评课时讨论。',columns,chalk,debate,drawings)
  ]
  const notes = [note1,note2,note3,
    note('轮到谁先说',
      '二月，你惦记着负责记数的孩子有没有机会放一次摆。九月，你让计时员先汇报，才听见他说自己第一次按早了。下一轮，小组里的每个人都能讲出一个自己做过的决定吗？',turn,volunteers,timer),
    note('只给半张纸',
      '九月，有人画了三个大小不一的球，另外的人立刻问，到底要比大小还是比轻重？下次把这幅画放在一张纸的左边。右边留白，想比大小和想比轻重的同学各改一版，再交换着读图。',paper,three,size)
  ]
  const next = letter('让老摆钟走准，还差哪一步？',
    '七月，你在旧货店见到一只老摆钟，想让学生先听声音，把怎么调钟留到最后。十二月，有人主动想换一根短线。把这两条记录放在一起，下一节课就有了开头。\n\n让提议换线的人先说说，换完以后，什么得保持原样？可以用同一颗球，仍从五度静止释放。分别把悬点到球心的距离调到 100 厘米和 64 厘米，按同一套规则测十个来回。\n\n给你留一条备课提示。按小角度下的单摆模型，短摆的周期约是原来的五分之四。原来要花约 20 秒的十个来回，换短后约需 16 秒。这是课前的估计，记录表上的空格可以留给学生实测。',
    '假如那只老摆钟每天都走慢一点，学生会建议把摆锤往上调，还是往下调？他们准备拿哪一组计时来说服你？',release,clock,sound,length,last)
  const reports = {story,project,choices,next}
  const sampled = new Set([...notes,...skills].flatMap(item => item.refs)).size
  return {
    angle:'combined', demo:true, model:'AI 示例解读 · 未调用账号',
    result:{
      year:2026, total:1, merged:0, counts, reports, report:reports.story, journal,
      growth:{skills,notes,sampled}
    }
  }
}

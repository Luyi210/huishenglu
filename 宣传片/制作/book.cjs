'use strict'

// A single, authored reading of the fictional 2026 game development export.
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
  const first = lookup('我想做个游戏，踩着云去送信。','01-03')
  const miss = lookup('明明按了跳，怎么又掉下去了？','04-13')
  const grace = lookup('我试了下，走出平台后留六帧，手感好多了。')
  const coins = lookup('我把教程删了，换成三枚金币。','08-13')
  const last = lookup('朋友刚玩完，问我第二关呢？','12-15')
  const parcel = lookup('小邮差背个红邮包，从云上跳到山顶，把信塞进邮筒。')
  const course = lookup('我一个人做，还要上课。这个项目怎么拆解？')
  const weekend = lookup('我把任务拆成了移动、跳跃、投信。周日先玩通一次。')
  const block = lookup('OK，方块已经能跑了，可是碰到邮筒啥感觉都没有。')
  const flag = lookup('小旗竖起来那一下，我自己跑回去看了好几次。')
  const brick = lookup('16×16 的像素小人怎么画，放大挺可爱的，一缩小就像块砖。')
  const hat = lookup('我画了四版，最后留下了大帽檐和红邮包。')
  const recipient = lookup('第一封信的收件人我想先保密。')
  const retry = lookup('我删了淡出动画，摔下去半秒就能再来。')
  const log = lookup('我写了个调试脚本，每次落水就打印最近十二帧。')
  const late = lookup('我复现了代码里的问题，第 184 帧离地，第 186 帧才收到空格。')
  const rate = lookup('我的物理更新是每秒 60 帧，给多少合适？')
  const boundary = lookup('第七帧确实跳不起来，快速按两下也只跳一次。')
  const shortcut = lookup('得贴着边起跳才够得到。我决定把它留给喜欢抄近路的人。')
  const exams = lookup('我把期末前的工作拆成了修复活点和备份两个任务。')
  const address = lookup('那就写给第一次起跳的自己。')
  const wait = lookup('室友第一次玩，站在悬崖边看了半分钟。')
  const cloud = lookup('他说以为那朵云只是背景。')
  const pages = lookup('我写了一大段教程，第一屏要按三次下一步。')
  const enter = lookup('他一直按回车，教程关掉了，还是没敢往前走。')
  const arc = lookup('我画了条抛物线，准备拿金币标出来。')
  const fall = lookup('一枚金币贴着平台边缘，大家都走过去捡，直接掉下去了。')
  const eight = lookup('我把第一枚金币抬高了八个像素。')
  const free = lookup('同学顺着金币跳过去了，全程没问我按哪个键。')
  const keys = lookup('第二个同学知道要跳，但试了好几个键。')
  const metal = lookup('落地音效听着像砸在铁板上，云应该是什么声音？')
  const pillow = lookup('我拿围巾拍了一下枕头，意外地像。')
  const pause = lookup('我给投信动画加了两帧停顿，小旗弹了一下。')
  const silent = lookup('我想做个实验，完全不说话，看同学能不能自己过关。')
  const four = lookup('我记录了四个人的第一次跳跃，有三个人先去追金币。')
  const seconds = lookup('我比较了两个版本，重走八秒，真正起跳只用一秒。')
  const show = lookup('我把汇报提纲改成了三个问题，怎么跳、往哪跳、为什么还想跳。')
  const firstOnly = lookup('我决定先把第一关做完，把试玩包发出去。')
  const release = lookup('我把它叫作云端邮差 0.1，准备发给朋友了。')
  const back = lookup('我坐旁边没说话，他跳过去以后还回头捡了漏掉的金币。')
  const linger = lookup('他就站在山顶，看着那面小旗，一直没退出。')
  const invite = lookup('我改成“有空帮我送封信吗？大概两分钟”。')
  const quiet = lookup('我以前总想站旁边告诉别人怎么跳，现在能忍住了。')
  const logTitle = lookup('我改写了标题，叫《我跟空格键差了两帧》。')
  const message = lookup('我放大了字体，最后只留“你看，我们到了。”')
  const summit = lookup('我调了镜头，站在山顶能看见出发的那朵云。')

  const skills = [
    skill('跳跃手感',
      '你给离开平台的小邮差多留了六帧。每秒 60 帧，正好是 0.1 秒。那次按下去却没跳起来的委屈，你替玩家记住了。',
      '同一处断崖，分别试试留三帧和六帧。哪一次更像你心里想跳的时机？',miss,rate,grace),
    skill('关卡引导',
      '你先画了一条抛物线，想让金币带路。第一枚贴着边，大家走过去捡，结果掉了下去。你把它抬高八个像素。后来，同学顺着三枚金币跳了过去。',
      '试一版只改第一枚金币高度的关卡，记下每位玩家开始起跳的位置。',arc,fall,eight,coins,free),
    skill('代码调试',
      '你让脚本在落水时打印最近十二帧。第 184 帧离地，第 186 帧才收到空格。两个数字把一次说不清的失误变成了可以重演的动作。',
      '把离地后第六帧、第七帧起跳和快速连按存成三段测试输入，改完移动代码就重放一次。',log,late,boundary),
    skill('像素造型',
      '你把小邮差缩回 16×16 看，发现他像块砖。四版之后，大帽檐让人看清轮廓，红邮包让人猜到他要做什么。',
      '让邮差站到一片明亮的云前，再换到山顶的暗处。按实际游玩尺寸看，邮包在两处都找得到吗？',parcel,brick,hat),
    skill('声音设计',
      '你觉得落在云上的声音太像铁板，拿围巾拍了一下枕头。那一声很轻，倒像是真的踩到了云。',
      '用同一条围巾分别轻扫、轻拍和重拍枕头，配给擦过云边、小跳和高处落地。',metal,pillow),
    skill('试玩观察',
      '你试过全程不说话，记下四个人的第一次跳跃。三个人先追金币。写学期总结时，你把自己的进步说得很实在，“我以前总想站旁边告诉别人怎么跳，现在能忍住了。”',
      '下次记下玩家第一次停住的位置，等他玩完再问，当时在看什么？',silent,four,quiet)
  ]
  const notes = [
    note('一封信，三个动作',
      '你想在上课之余独自做完一款游戏。年初，你给自己留了一个周日，把事情缩到移动、跳跃、投信。到了期末，只安排了两件事，修好复活点，做好备份。十二月，你把第二关往后挪，先让朋友玩到第一关。',course,weekend,exams,firstOnly),
    note('站在悬崖边的半分钟',
      '四月，你在排查玩家按了键为什么没跳。七月，室友站在悬崖边看了半分钟。原来在他眼里，那朵能落脚的云只是背景。这回你要弄清的，是他为什么连键都没按。',miss,wait,cloud),
    note('给自己留三段录像',
      '你在作品展的汇报提纲里写了三个问题。要给它们配画面，我会选小邮差在边缘起跳、追着金币越过缺口、落地后又折回来捡漏掉的那枚。最后一段最难得，往回走是朋友自己选的。',grace,coins,show,back),
    note('看懂了路，还在找键',
      '三枚金币让一个同学顺利过了缺口，另一个也知道要跳，却试了好几个键。你已经把“往哪去”画出来了。“怎么让角色跳起来”，还有人需要一点帮助。',free,keys),
    note('下一次，试着晚一点提示',
      '以前的第一屏，要按三次“下一步”。这次留下三枚金币，先让玩家自己走。如果他在边上停了一会儿，再亮起一次空格键图标。记录有几个人用得上它，也看看那些已经会跳的人，会不会被打断。',pages,enter,keys,four)
  ]

  const reports = {
    story:letter('你们都在山顶停了一会儿',
      '一月，你想做个游戏，踩着云去送信。那时小邮差还是个方块，跑到邮筒边，你说“啥感觉都没有”。等小旗第一次竖起来，你自己跑回去看了好几次。\n\n九月，你在投信动画里加了两帧停顿，小旗弹了一下。后来你给试玩邀请改了措辞，“有空帮我送封信吗？大概两分钟”。十二月，朋友把《云端邮差》玩到了山顶。他站在那里，看着那面小旗，一直没退出。\n\n一月写进聊天框里的那句话，十二月有人亲手玩了一遍。然后，他问你，第二关呢？',
      '如果给一月的自己寄一段十秒钟的录像，你会选朋友跳过缺口的那一刻，还是他站在邮筒前的那一会儿？',first,block,flag,pause,invite,linger,last),
    project:letter('我跟空格键差了两帧',
      '四月那次落水，你很确定自己按过跳。你写了个脚本，把落水前的十二帧留下来。回看时才发现，小邮差第 184 帧就离开了平台，空格信号到第 186 帧才来。只差两帧。\n\n你把起跳的时限往后放宽了六个物理帧，按每秒 60 帧算，恰好是十分之一秒。你还试了第七帧，试了快速连按两次。现在你能说清楚，哪一次应该跳起来，哪一次应该落下去。',
      '如果下一关的平台会移动，你最想先重放哪一次起跳？',miss,log,late,rate,grace,boundary,logTitle),
    choices:letter('哪几秒值得玩家多花？',
      '你嫌摔下去等得太久，删掉淡出动画，半秒就能再来。后来比较两个重试版本，你又算了一遍，光是走回去就要八秒，真正起跳只用一秒。\n\n可你给投信特意加了两帧停顿。你还保留了一条贴着边起跳才够得着的近路。等待复活的时间，你想替玩家省下来。发现一条近路、看一眼小旗的时间，你愿意让他自己决定花多久。',
      '重做第一关时，你最想缩短哪一次等待，又想给哪个小动作多留一点时间？',retry,shortcut,pause,seconds),
    next:letter('第二封信，寄给谁？',
      '二月，你想把第一封信的收件人保密。六月，你决定写给第一次起跳的自己。到了十二月，信上只留了一句“你看，我们到了。”你还调过镜头，让站在山顶的人能看见出发的那朵云。\n\n朋友玩完《云端邮差》0.1，问起了第二关。在铺新平台前，或许可以先问问他，过了缺口怎么还要回头？是想把金币捡齐，还是喜欢刚才那一跳？答案或许会帮你决定，下一段路该藏一封支线信，还是留一朵能来回跳的云。',
      '如果第二封信写给那位回头捡金币的朋友，你会把它藏在哪儿？',recipient,address,release,message,summit,back,last)
  }
  const sampled = new Set([...notes,...skills].flatMap(item => item.refs)).size
  const journal = [
    {point:'一月，想让玩家踩着云去送信。',source:first},
    {point:'四月，明明按了跳，邮差还是掉了下去。',source:miss},
    {point:'试过离开平台后留六帧，感觉顺手了。',source:grace},
    {point:'八月，用三枚金币替换了教程。',source:coins},
    {point:'十二月，朋友试玩后问起了第二关。',source:last}
  ].sort((a,b) => chronological(a.source,b.source))
  return {
    angle:'combined', demo:true, model:'AI 示例解读 · 未调用账号',
    result:{
      year:2026, total:1, merged:0, counts, reports, report:reports.story, journal,
      growth:{skills,notes,sampled}
    }
  }
}

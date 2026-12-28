# 回声录

**Windows 与 Mac 桌面版 v1.3.0** · 用自己的 ChatGPT 导出记录回看这一年。从技能树、年度画像和项目时间轴读到跨年成长，再用 10 种离线中文音色和 7 种配乐，把 GPT 编写的剧本剪成电影。没有导出文件也可以先试读。

**[下载 Windows 版（x64）](https://github.com/Luyi210/huishenglu/releases/latest/download/Huishenglu-Windows-x64-Setup.exe)** · **[下载 Mac 版（Apple 芯片）](https://github.com/Luyi210/huishenglu/releases/latest/download/Huishenglu-Mac-arm64.zip)** · **[图文使用指南](https://luyi210.github.io/huishenglu/)** · [独立网页版](https://echoes-of-my-chats.balancedtoad32.chatgpt.site/) · [深读说明](AI深读说明.md)

### 先看一位物理老师的三年

这部 60 秒样片由 v1.3.0 桌面版重新导出，保留原剧本，选用「清亮少年」和自动推荐的「一步一步」。

[![播放《夹在物理书里的桥》 · GPT 编剧的年度电影](docs/stories/bridge-gpt.jpg)](https://luyi210.github.io/huishenglu/#bridge-gpt)

**[播放《夹在物理书里的桥》 · 60 秒](https://luyi210.github.io/huishenglu/#bridge-gpt)** · [打开互动年报](https://luyi210.github.io/huishenglu/stories/bridge-gpt.html) · [读八幕剧本](https://luyi210.github.io/huishenglu/stories/bridge-gpt.md) · [下载虚构记录 ZIP](https://luyi210.github.io/huishenglu/stories/bridge-gpt.zip)

一座塌掉的纸桥，后来怎么进了展柜？2024 至 2026 年的 42 段虚构对话里有 84 条老师的发言。GPT 根据其中 28 条节选写成剧本。点开[项目时间轴](https://luyi210.github.io/huishenglu/stories/bridge-gpt.html#project)，可以对照日期和原话。桌面版首页点「试读 GPT 三年成长档案」即可打开这份预先生成的示例，无需账号或模型用量。

**更多桌面版自动生成的年度电影**　[游戏开发者《你们都在山顶停了一会儿》](https://luyi210.github.io/huishenglu/#game-auto)　/　[物理老师《你收起来的那根线》](https://luyi210.github.io/huishenglu/#teacher-auto)　/　[制作步骤](https://luyi210.github.io/huishenglu/#cinema)

**原版宣传片**　[游戏开发者《云端邮差》 · 40 秒](https://luyi210.github.io/huishenglu/#game)　/　[物理老师《再试一次》 · 45 秒](https://luyi210.github.io/huishenglu/#teacher)

[进入短片和示例区](https://luyi210.github.io/huishenglu/#stories)，可以点开技能树核对原话、读六部分年报、保存长图或下载示例 ZIP 试导入。这些示例都使用虚构记录。两部 45 秒年度电影复用了相应的示例深读，原版宣传片另行制作。观看和试读无需账号。

**v1.2.0 离线素材（保留原版配音）**　[纸桥三年互动年报 · 18.3 MB](https://github.com/Luyi210/huishenglu/releases/download/v1.2.0/Huishenglu-Bridge-Offline.zip) · [六部影片原片 · 171.9 MB](https://github.com/Luyi210/huishenglu/releases/download/v1.2.0/Huishenglu-Film-Masters.zip) · [宣传片制作源码、复现方法和文件校验值](宣传片/README.md)

解压纸桥年报，双击「打开这份年报.html」即可离线试读、逐幕查看剧本和播放电影。影片合集同时收录本机选材版《那座没撑住的桥》和 GPT 编剧版《夹在物理书里的桥》，可以对照同一份记录的两种剪法。安装和使用软件无需下载这两个素材包。

![用虚构摄影记录生成的年报目录](docs/images/library.png)

## 安装桌面版

安装前可以在[下载页核对安装包](https://luyi210.github.io/huishenglu/#verify)。选择 Windows 的 EXE 或 Mac 未解压的 ZIP，浏览器会在本机比对 SHA-256，不上传文件。请确认页面版本与你下载的版本一致。校验值相符只能说明文件与发布版一致，无法排除恶意软件。如果校验不符或系统报告恶意软件，请停止安装。[查看下载安全海报](docs/images/check-download.png)

### Windows

适用于 Windows 10 / 11 x64 的 Intel 或 AMD 电脑。双击 `Huishenglu-Windows-x64-Setup.exe`，按中文向导为当前用户安装。可从桌面或开始菜单打开「回声录」，在系统应用列表中卸载。安装包自带 Node.js，需要 .NET Framework 4.8。缺少 Microsoft Edge WebView2 时，安装程序会联网获取运行库。

当前安装包未签名，Windows 可能提示无法验证发布者。请核对发布页和校验值。如果系统策略不允许安装，可以先用网页版。

### Mac

适用于搭载 Apple 芯片、运行 macOS 14 或更高版本的 Mac。点击上方下载链接，解压 `Huishenglu-Mac-arm64.zip`，双击 `回声录.app` 即可启动。应用自带运行环境，无需下载源码或登录 GitHub。

当前试用版仅做了本机签名，尚未完成 Apple Developer ID 签名和公证，macOS 可能会阻止打开。[查看版本说明](https://github.com/Luyi210/huishenglu/releases/latest) · [下载 SHA-256 校验文件](https://github.com/Luyi210/huishenglu/releases/latest/download/SHA256SUMS.txt)

### 第一次做自己的年报

1. 首页点「去官网申请导出」，在 [ChatGPT 数据控制](https://chatgpt.com/settings/data-controls) 中确认「导出数据」。登录授权无法取得历史对话。等待期间可点「试读完整年报」看虚构摄影故事，或试读物理老师的三年档案。
2. 收到通知后，点「导入 ZIP / JSON」或按 Ctrl+O（Mac 用 ⌘O）。可以直接拖入 ZIP，也可以一次选中解压后所有 conversations 开头的 JSON 分卷。只想看几段时用「粘贴对话」，结果会标明范围。
3. 在目录右上角选年份。想比较几年，请选「全部记录」，并在深读确认页核对范围。年度统计、技能线索和本机电影都能离线生成，无需登录。
4. 点「登录并生成深读」，在系统浏览器完成 ChatGPT 授权后返回应用。已连接时点「生成全部深读」。需要改范围时点「重新选择」，在「阅读重点」里选「深读报告与成长档案」，清点对话。
5. 核对账号、模型、范围、发言数和预计调用次数，选好生成内容，再点「同意发送并使用套餐」。分析会使用自己的 ChatGPT 套餐用量或获准使用的点数。账号权限和额度可能限制使用。预计次数无法换算成固定的 token 数或费用。

| 生成内容 | 怎么阅读 | 适合什么时候用 |
| --- | --- | --- |
| 十项完整深读 | 分批读所选范围的本人文字，生成六部分，再复用笔记、引用和线索，追加一次请求写四项 | 想看完整年报并查阅依据 |
| 只写四项成长档案 | 在本机挑选最多 28 条带日期的本人发言节选，一次请求生成四项 | 想先看重点，接受抽样可能遗漏细节 |
| 只写原六部分 | 分批阅读并生成原六部分 | 已写完时可在同一次打开的报告里点「复用深读，补齐四项」，确认后追加一次请求 |

原六部分包括**整体回顾、个人技能树、成长手记、项目推进、选择标准、待解问题**。若补写时中断，先查看已生成的六部分。重新尝试可能增加用量。三种模式均不发送 GPT 回复、原始 ZIP、图片或附件。单独选择私人回信时可能包括 GPT 回复。文字不会全面自动脱敏，请在发送前检查。[详细了解材料、用量和退出方式](AI深读说明.md)

### 收到几个 GB 的导出包怎么办？

1. **先等下载完成。** 浏览器显示已暂停、网络中断，或者文件名以 `.crdownload`、`.part`、`.download` 结尾时，请保留文件并在原下载任务里继续。改后缀无法补全 ZIP 末尾的目录。
2. **直接选原 ZIP。** 无需先解压、分割或发给别人。回声录在本机读取 ZIP 目录，只解压对话 JSON，跳过图片、录音和其他附件。常见的顶层对话数组会逐条处理。导入耗时和内存还取决于文字量与最长的单段对话。
3. **如果完整 ZIP 仍无法识别，** 可以用本机解压工具只取出所有 `conversations*.json`，一次选中全部分卷。请保留原包，避免把不同次导出的快照混在一起。
4. **先核对范围再深读。** 选「全部记录」检查年份与对话数。仅在本机统计不需要模型。想先看重点，可选「只写四项成长档案」，确认后只发送最多 28 条本人发言节选及相关日期等信息。ZIP 的大小不能用来估算 token 用量。

开发者可运行 `node test/large-zip.cjs` 验证 ZIP64 偏移和下载中断。该测试用虚构的 9 GiB 以上偏移和一段很短的对话，验证两个入口都会跳过前面的附件并拒绝截断包。它没有测试 9 GiB 纯文字的内存占用。


### 新增的四项如何看

- **年度人格画像**从思维方式、学习习惯、创造力和决策偏好四个角度回看提问。可查看引用，避免把一次提问当成长期特征。
- **人生项目时间轴**沿一个主要项目整理最多七个节点。日期对应发言，计划是否落地还需核对原文。
- **跨年度成长对比**结合不同年份的发言看兴趣和方法的变化。需要至少两年有可用证据。记录不足时先查看已有年份，避免把消息数量当成能力。
- **我的年度电影**把项目线索写成八幕剧本，在本机用场景、字幕、配乐和可选中文旁白合成影片。

完整报告点「保存整本报告」，仅生成四项时回目录点「保存四项报告」。HTML 可离线阅读或打印，视频需另外导出。整本报告可选附上引用的本人发言节选与日期。正文和剧本也可能涉及隐私。改范围、关闭报告或退出前请先保存。

### 制作和保存年度电影

1. 完整报告点「用 AI 剧本剪辑电影」，也可在「我的年度电影」选「GPT 主线」，点「进入剪辑室 · 预览和导出」。逐幕核对字幕、场景和旁白。预览、编辑和再次导出都在本机完成，无需再次请求模型。剪辑修改不会回写原报告。
2. 可选横屏或竖屏，30 / 45 / 60 / 90 秒。点一个镜头，试听「清亮少年」「温暖青年」等 10 种中文音色，勾选「中文旁白」。默认「温暖青年」。语音包已随安装包提供，首次合成需稍候。旁白过长时请缩短句子或增加片长。
   - 「智能推荐」按当前画面与文案从 7 种配乐中选一首。可试听、调节音量，旁白响起时配乐会自动降低。内置配乐由本机按片长编排，无需联网或音乐 API。
   - 也可选「本地音乐」→「选择音频」，使用有权使用的 MP3、WAV 等音频，最长 10 分钟、最短 0.5 秒、最多 24 MB。短曲自动循环。设备解码能力可能不同。音频只在剪辑时读取，关闭后需重新选择。
3. 取消「使用 GPT 剧本」会隐藏个性化文字和旁白。点「确认内容并生成」，保持窗口在前台。播放核对后保存。横屏为 1280 × 720，竖屏为 720 × 1280。优先 MP4，部分系统提供 WebM。不支持录制时仍可预览分镜。
4. 没有 AI 剧本时，可用本机电影从发言样本中选取最多四段原话，安排八个镜头。可改片名、字幕、技能和片尾，改写的字幕标为旁白。取消「使用发言节选」仍会保留片名、统计、技能和片尾。分享前请逐项检查。

**复用旧 HTML 年报**　先导入原记录并选相同范围，在本机电影编辑器点「复用已保存年报」。需选择附有本人原话节选、大小不超过 2 MB 的六部分或十项整本 HTML。仅复用能与本机样本核对的材料，无法恢复之前的 GPT 剧本或继续补写。四项报告、公开互动示例和未附原话的报告不适用。匹配不足时可以继续用本机电影。

![物理老师的虚构记录生成的电影编辑界面](docs/images/cinema.jpg)

### 构建和验证

**Windows**　在装有 Visual Studio C# 桌面生成工具的 x64 电脑上，用 PowerShell 7 运行 `./windows/build.ps1`。脚本校验 Node、WebView2 SDK、NSIS 及微软运行库引导程序，再输出 `windows/out/Huishenglu-Windows-x64-Setup.exe`。仓库的 [Windows desktop 工作流](https://github.com/Luyi210/huishenglu/actions/workflows/windows.yml) 在临时 Windows 环境安装程序，启动真实窗口，检查示例、技能树、授权地址、保存入口、电影预览、横竖屏切换、无声录制启动与取消、合成数据导入和卸载。同时验证安装后 10 种音色均能生成不同的有效 WAV。测试使用内置虚构记录，不连接真实账号。

**Mac**　在项目根目录运行 `node annual/build.mjs --desktop` 和 `python3 desktop/package.py`。打包脚本使用本机匹配的 Node 24 发行文件和许可，只复制应用所需的页面、图标和七个服务文件以及离线语音包。原生自检运行 `ECHO_SMOKE=1 ./回声录.app/Contents/MacOS/Echo`，用于验证内置虚构数据、模拟授权跳转、读取合成 ZIP 和保存面板。

**离线声音**　两端构建均需 Python 3 和 curl。打包脚本从固定来源下载、校验 [Kokoro 多语种 INT8 v1.1](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) 与 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 的平台运行库。设置环境变量 ECHO_SPEECH_CACHE 可复用下载。只保留 10 个有效音色，原始编号不变。软件内 ai/speech 目录附 Apache 2.0 协议与 ONNX Runtime 声明。配乐使用 [FreePats Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#UprightKW) 的 18 个 CC0 钢琴单音，来源及处理方式记录在 desktop/piano-bank.js。

用 `node test/score-audio.cjs` 覆盖四档片长与全部配乐。打包 Mac 后运行 `node test/movie-sound.cjs --mac` 检查语音、试听、本地音乐和隐私。设置 CINEMA_MOVIE 为输出文件路径（不含扩展名）可测试 30 秒完整录制，另加 --full 可导出虚构纸桥故事的 60 秒原剧本。

**共用界面**　用 `node test/plan-page.cjs --desktop` 测试内置页面及服务的模拟登录与模型流程，依赖 Playwright、Chromium 和 JSZip。使用指南的静态网页位于 `docs/`。用 `node test/cinema-story.cjs` 和 `node test/cinema-archive.cjs` 检查电影选材与旧年报复用。用 `node test/guide.cjs` 检查示例影片、章节、字幕、技能树和示例下载，需要 Playwright 和支持 H.264 / AAC 的浏览器。可通过 `CHROME_PATH` 指定 Chrome 或 Edge 可执行文件。

**成长档案测试**　在项目根目录分别运行以下脚本。模拟测试用于检查选材、请求次数、报告保存与降级逻辑，实际账号能否使用仍取决于授权与额度。

```sh
node test/ai-journey.cjs
node test/journey-data.cjs
node test/journey-plan.cjs
node test/journey-book.cjs
node test/combined-reader.mjs
```

## 免安装网页

这是独立的网页版。上文的自动深读、四项成长档案和电影剪辑室均为桌面版功能。

**分享公开网页版**　直接发送 [回声录网址](https://echoes-of-my-chats.balancedtoad32.chatgpt.site/)。任何拿到网址的人都能试用，不需要安装。首页的「复制网站链接」只复制网址。每位访客在自己的浏览器导入文件，或直接用虚构示例体验。

**网页版深读**　打开报告后点「用 ChatGPT 深读」，检查并复制材料。默认只整理所选范围的汇总数据，可以选加最多 40 条自己的发言节选。打开 ChatGPT 后自行粘贴、确认发送。回到原网页点「粘贴回复」，用完整的 JSON 回复生成五页手记和技能树。记得在刷新或退出前保存手记。在公用设备上还应清空剪贴板并妥善保管下载文件。

网页没有接入账号授权或 API，不会自动发送聊天材料。网页授权申请方式见 [OpenAI 开发者说明](https://developers.openai.com/siwc/request-client-id)。在项目根目录运行 `node annual/build.mjs --web` 可重新生成 `网页版/dist/index.html`。只有独立的 `网页版` 目录供 Sites 发布。可设置 `ECHO_WEB_URL` 运行 `node test/web-privacy.cjs`，用虚构记录核对页面、材料和网络请求。测试环境需提供 Playwright、Chromium 与 JSZip。

## 早期浏览器启动器

使用旧版浏览器启动器时，运行 `python3 annual/package.py` 生成 `回声录-个人账号版.zip`，解压后看 [先看这里.txt](先看这里.txt)。本机地址仅在各自的电脑上有效。

**自己的 ChatGPT 套餐**　电脑需要 Node.js 22 或更新版本。双击 [启动ChatGPT年报.command](启动ChatGPT年报.command) 或 Windows 的 [Start-ChatGPT.cmd](Start-ChatGPT.cmd)。点“连接我的 ChatGPT”，登录、授权后选择“导入我的记录”或“粘贴对话”。自动清点发言，再由本人确认是否使用自己的套餐额度或点数。详情见 [接入和用量说明](AI深读说明.md)。

**导出和导入**　在首页点“去官网申请导出”，到 [ChatGPT 数据控制](https://chatgpt.com/settings/data-controls) 确认导出。若未直达，点头像 → 设置 → 数据控制 → 导出数据。回声录不代为提交，也不读取官网进度。已申请时请等邮件或短信，准备数据最长可能需要 7 天。收到通知后请用同一账号在 24 小时内下载 ZIP，然后在回声录点“导入 ZIP / JSON”。也支持选择解压后的全部 JSON 分卷，或粘贴片段生成部分报告。登录授权本身不提供历史记录。详见 [官方导出说明](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data)。

## 离线年报

推荐打开 [年度故事.html](年度故事.html)，选择“试看 22 幕”查看虚构示例。原版 [index.html](index.html) 保留。新版支持点击章节名打开目录，切换年份后会根据证据自动选择章节。点击“写给明年的我”可以在本地保存一封私信，不会定时发送。重新构建新版可执行 `node annual/build.mjs`。

### 个人技能树和成长手记

先在首页点“体验技能树”。摄影故事由虚构记录和预先撰写的导读组成。点“查看访谈示例”查看另一组家庭访谈的校订版，点“对照模型原稿”检查历史测试样本的原稿。两组示例都不需要登录。

导入自己的数据后，第一幕有“我的技能树”入口时即可离线查看。点树上的标签，再看“依据与用法”。规则提取不到线索时会略过这一幕。AI 功能独立可用，在本机启动器打开的页面里选择“成长手记与技能树”，核对范围和调用次数，再决定是否开始。具体区别见 [AI 深读说明](AI深读说明.md)。

- 可以逐条核对日期和原文，校订手记正文、技能名和练习建议。请在退出或重新选择范围前保存私人手记，下载默认不附上原话。
- 参考项目与功能的对应关系见 [开源参考与设计取舍](开源参考与设计取舍.md)。仓库和应用包中均不包含参考项目的源代码。

### 年度展映

第一幕或章节目录里的“播放年度精华”会选出符合条件的片段。示例有 9 个片段，约 45 秒抵达结尾。播放中可暂停、开关音乐或进入全屏，点“细看这一幕”回到互动故事。精华片段不足 4 个时隐藏这个入口。完整自动翻页仍由右上角播放键控制。

- 时光胶片按有记录的月份切换，选择全部记录时按年切换。主动点“翻看原话”才会显示当期最早、最晚的有文字消息。
- “说话的温度”会列出短句中道谢、要求修改、核实依据等用语的出现次数，点开后可读最早命中的发言。“对话日历”可查最长连续发言的日期和条数。
- 记录覆盖至少两年且本人发言总数达到十条时，可在“跨年对照”里任选两年、活跃天数或消息数。比较相同月日区间，避免只覆盖几个月的年份与整年直接比较。
- 目录和最后一幕可以生成 [18 秒竖屏年度短片](年度短片示例（虚构）.mp4)。可选浏览器合成的配乐，具体输出格式取决于浏览器，支持 MP4 或 WebM。无法录制时可以导出长图。
- 一周唱片把周一到周日累计的发言数映射为七拍音符。没有发言的那天留一拍空白。声音由浏览器合成。
- 对话潜水艇按每段对话中的用户消息数分成 1 条、2–5 条、6–19 条及 20 条以上。切换深度可看对话数、消息数。
- 时光扭蛋机在所选时间内，从有文字的对话中随机抽样至多 36 段，取各自第一条文字消息的开头，去除重复片段。原话要主动点开才显示。
- 年度徽章以本人的消息量、连续天数、凌晨发言、长对话、字数、季度分布为依据。点开徽章可看获得条件和统计。
- 第一幕、目录、最后一幕均可预览 1080 × 2440 PNG 长图，图中只有汇总统计、预设称号和插画。另有 1080 × 1440 分享卡。海报示例见 [虚构年度长图](年度长图示例（虚构）.png)。

### 经典年报

用电脑浏览器打开同目录的 [index.html](./index.html)，点“先看示例”体验虚构的 2023 至 2026 年记录。可以把这个 HTML 单文件发给朋友。它包含全部程序，可离线运行，无需安装或登录。导出指南中的官网链接需要联网。

## 生成自己的回顾（离线 HTML）

1. 在 ChatGPT 的设置中进入“数据控制”，申请“导出数据”。收到通知后用申请时的账号下载 ZIP，具体步骤见 [OpenAI 导出指南](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data)。部分受管理的工作区不支持自助导出。[ChatGPT 登录权限](https://developers.openai.com/siwc/token-sharing-open-source)不包含历史聊天。
2. 在首页选择或拖入 ZIP，也可以解压后一次选中全部 conversations 开头的 JSON 分卷。一次只导入一个账号的一份快照。请不要把自己的 ZIP 放到网站目录或发给他人。
3. 经典版默认使用全部记录。年度故事版优先展示 2026 年，没有该年记录时展示最近一年。右上角可以切换年份。AI 深读的范围单独选择。第一幕的深读默认为全部年份，从技能树直接进入时默认沿用当前选择。用上一页、下一页、左右方向键或触屏左右滑动切换章节。
4. “读私人回顾”会显示标题和原话。“保存文字总结”可在下载前编辑，默认不附原话。从私人回顾内选“预览并保存回顾”会勾选私人摘录。切换勾选项将重置预览，请先勾选再编辑。
5. 如需让 GPT 深入归纳，勾选“附上给 GPT 的深度总结提示词”，检查材料、删掉隐私内容后下载 TXT，再自行选择是否交给 GPT。此功能不会自动上传或调用模型。
6. 最后一页可保存 1080 × 1440 PNG，包含趣味称号、活跃天数、对话数、发言数和按时段生成的图案。右上角关闭报告会移除当前页面中的数据，已下载的文件仍在本机。

## 统计范围

- 导入时在浏览器后台线程逐段解析对话数组。ZIP 仅提取对话 JSON，忽略附件。支持普通存储和 Deflate，遇到不支持的压缩方式请自行解压。建议使用桌面版新浏览器处理大文件。
- 统计所选快照里带有效时间的用户消息和 GPT 可见回复，按浏览器所在时区分组。同一对话 ID 只保留首次读到的版本。树形记录优先统计当前分支，缺少当前节点时遍历全部节点。缺少时间和分支的情况见“统计说明”。
- 主题和问法基于中英文关键词，允许交叉计数。高频词来自对话标题与开场，不是对所有发言的完整语义分析。代表性片段和称号仅供回顾。不会分析附件，无法恢复删除的对话。
- 直接打开离线 HTML 时，文件只在当前浏览器内处理，无第三方脚本、远程字体、服务器、跟踪或本地数据库。若用户另行将 TXT 发给其他服务，该操作受相应服务的数据处理规则约束。

## 维护早期启动器与离线年报

运行 `python3 annual/package.py` 生成分享包。按白名单打包，只有套餐调用通道。原先仅供开发测试的 ai/server.mjs、ai/private-ui.js 和 ai/model.mjs 不随包发布，两个 Mac 启动器都打开个人账号版。运行 `node test/plan-page.cjs` 测试模拟登录、授权、清点、片段和 ZIP 导入及深读。运行 `node test/desktop.mjs` 检查本机服务生命周期和路由。

编辑 src 后执行 `node build.mjs` 生成 index.html。离线年报无需 Node.js。修改 annual 或共享统计后执行 node annual/build.mjs。用 node test/metrics.cjs 校验统计，用 node test/annual.cjs、node test/showcase.cjs 和 node test/playback.cjs 校验新年报。开发验证脚本 test/import.cjs 需要 Playwright 和 JSZip，test/preview.cjs 需要 Playwright。可用 CHROME_PATH 指定 Chromium 可执行文件，用 OUTPUT 指定预览输出目录。

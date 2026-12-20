# 回声录 · 两部原版宣传片的制作脚本

| 影片 | 脚本目录 | 虚构对话 | 本人发言 |
| --- | --- | ---: | ---: |
| [《云端邮差》· 40 秒](https://luyi210.github.io/huishenglu/#game) | [制作](制作/) | 90 | 185 |
| [《再试一次》· 45 秒](https://luyi210.github.io/huishenglu/#teacher) | [物理老师版/制作](物理老师版/制作/) | 72 | 147 |

游戏开发者和物理老师的台词都来自虚构示例。`book.cjs` 保存预写解读，`capture.cjs` 导入[已发布的虚构记录](../docs/stories/)，从桌面版截取界面、技能树和统计。脚本不需要个人导出、账号登录或模型调用。请保留两个目录的相对位置，物理老师版会复用第一套的读取和渲染工具。

要给自己制作年度电影，请打开桌面版的「我的年度电影」。[《夹在物理书里的桥》](https://luyi210.github.io/huishenglu/#bridge-gpt)是另一份 GPT 编剧的三年示例，提供[八幕剧本](../docs/stories/bridge-gpt.md)和[互动年报](https://luyi210.github.io/huishenglu/stories/bridge-gpt.html)。

## 离线素材包

两份可选附件均为虚构示例。完整性可用 SHA-256 核对，桌面安装包仍按下载页上的校验值核对。

| 下载 | 内容 | SHA-256 |
| --- | --- | --- |
| [纸桥离线年报](https://github.com/Luyi210/huishenglu/releases/download/v1.2.0/Huishenglu-Bridge-Offline.zip) | 内含影片的互动 HTML、八幕剧本、字幕与三年虚构对话 ZIP | `071b10511e27e754e625605ac298029b760e8551baa8804f9dfa212641812868` |
| [影片合集](https://github.com/Luyi210/huishenglu/releases/download/v1.2.0/Huishenglu-Film-Masters.zip) | 两部 1080p 宣传片、四部 720p 年度电影、原版封面与纸桥字幕 | `e00bdb75071f7e96a751f24f321d0adfce99c0031cb81f13e64d92ec45e7c860` |

如需自己生成纸桥离线年报，从仓库根目录执行 `node test/journey-preview.cjs --gpt docs/stories/bridge-gpt.mp4 docs/stories/bridge-gpt.jpg`。输出位于 `GPT深读试用` 目录。下载安全海报的[生成说明](下载安全海报-生成说明.txt)和[最终成图](../docs/images/check-download.png)也已归档。

## 最小验证

以下命令从仓库根目录执行，适用于 macOS 的 zsh 或 bash。建议使用 Node.js 22 及以上、Python 3.10 及以上。先安装 JSZip，即可核对两份 ZIP 的 CRC、发言数量和技能证据。加入 `--generated` 还会逐字节比较生成的 `conversations.json` 与发布样本，避开不同系统 ZIP 元数据的差异。

```sh
npm install --no-save --package-lock=false jszip@3.10.1
for d in 宣传片/制作 宣传片/物理老师版/制作; do
  python3 "$d/generate.py"
  node "$d/check.cjs" --data-only --generated
done
```

脚本默认分开写入 `宣传片/输出/game` 与 `宣传片/输出/teacher`，重复运行会替换生成结果。需要保留上一次结果时，在运行前设置新的输出根目录，例如 `export ECHO_PROMO_OUT="$(mktemp -d)"`。所有步骤应使用同一根目录。

## 从示例重制宣传片

摄制需要 Playwright、Chromium 和二维码工具，配乐需要 NumPy 与 SciPy，合成需要 PATH 中支持 libx264 和 AAC 的 FFmpeg。建议在 Python 虚拟环境中安装依赖。请使用带中文字形的系统字体，原片在 Mac 上使用苹方。

```sh
npm install --no-save --package-lock=false jszip@3.10.1 playwright@1.62.1 qrcode-terminal@0.12.0
npx playwright install chromium
python3 -m pip install numpy scipy
node annual/build.mjs --desktop
```

如果已有可用的 Chromium 或 Edge，可将 `CHROME_PATH` 设为浏览器可执行文件的绝对路径，省去浏览器下载。默认通过源码的本机服务读取桌面构建，使用临时用户目录，浏览器仅放行该服务的地址。在 Mac 上，设置 `ECHO_MAC_APP` 指向本项目已打包的 `回声录.app`，可改用包内的服务和页面。

```sh
set -e
for d in 宣传片/制作 宣传片/物理老师版/制作; do
  node "$d/check.cjs"
  node "$d/capture.cjs"
  node "$d/check.cjs" --captured
  node "$d/render.cjs" preview
  python3 "$d/score.py"
  node "$d/render.cjs" film
done
```

- `check.cjs` 检查发布的 HTML 在 320、390、1024 像素宽度下的布局，并核对六个章节和每条引语的内容、日期与对话编号。`--captured` 改为检查刚生成的年报及统计合计。
- `render.cjs preview` 将抽帧图片写入各自的 `检查` 目录。也可追加秒数，例如 `node 宣传片/制作/render.cjs preview 8.6 38.6`。Mac 上可用 `swift 宣传片/制作/qrcheck.swift "$ECHO_PROMO_OUT/game/检查/3860.png"` 检查片尾二维码，使用默认输出位置时请将 `$ECHO_PROMO_OUT` 换成 `宣传片/输出`。
- `score.py` 合成原创立体声 WAV。`render.cjs film` 将 Canvas 动画和配乐编码为 1920 × 1080、每秒 30 帧的 `game.mp4` 或 `teacher.mp4`。网页播放器使用[游戏字幕](../docs/stories/game.vtt)和[物理老师字幕](../docs/stories/teacher.vtt)作为独立字幕轨。
- 重制时使用当前桌面界面，字体、浏览器绘制和编码器也会影响成片。官网保留原版影片，以上步骤不会改动 `docs/stories`、发布网站或上传本地结果。

// Only the generated public HTML and the hosting manifest belong to the Site.
import {writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
export function buildWeb(html){
  const dist=new URL('../网页版/dist/',import.meta.url)
  mkdirSync(dist,{recursive:true})
  const edit=(match,value)=>{
    const next=html.replace(match,()=>value)
    if(next===html)throw Error('Web shell has changed: '+match)
    html=next
  }
  edit('  allowReading(files)\n','')
  edit(/  if\(files\?\.length&&planInputs[^\n]*\n/,'')
  edit('  resetReader()\n','')
  edit('  attach(\'againDeep\',changeDeep)','  // The web edition has no live account session.')
  edit('isDemo&&!quickDemo&&','isDemo&&')
  edit("deepJob?.result?'查看 AI 深读':'让 AI 深读'","'用 ChatGPT 深读'")
  edit(/    else if\(deepJob.*\n/,'')
  edit(/  if\(!guide&&deepJob.*\n/,'')
  edit('让 AI 深读','用 ChatGPT 深读')
  edit('<title>回声录 · 给爱提问的你 · 2026 ChatGPT 年度报告</title>',`<title>回声录 · 你的 2026 ChatGPT 年度回顾</title>
<meta name="theme-color" content="#204bdc">
<meta name="description" content="从自己的 ChatGPT 导出文件，读一封年度来信。回看提问习惯、个人技能树，保存长图和短片。文件在浏览器中处理。">
<meta property="og:title" content="回声录 · 你的 ChatGPT 年度回顾">
<meta property="og:description" content="你的提问，藏着一年的成长。打开网页，试读 22 幕年度故事。">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' fill='%23204bdc' rx='12'/%3E%3Cpath fill='%23ffe05b' d='M6 13h36v24H6z'/%3E%3Cpath fill='none' stroke='%23204bdc' stroke-width='3' d='m5 13 19 14 19-14'/%3E%3C/svg%3E">`)
  edit('在 ChatGPT 的「数据控制」里确认导出。<br>收到邮件后，回到这里导入 ZIP。','2026 年，你和 ChatGPT 聊了些什么？<br>导入对话，拆开你的年度来信。')
  edit(/去官网申请导出<svg[^>]*>.*?<\/svg>/,'去官网申请导出')
  edit('了解 AI 深读','用 ChatGPT 深读')
  edit('仅在本机分析，记录不上传','聊天文件只在浏览器内处理')
  edit('<span>可拖入 ChatGPT 导出的 ZIP 或多份 JSON</span>','<div class="siteFoot"><span>独立制作 · 非 OpenAI 官方产品</span><button id="copySite">复制网站链接</button></div>')
  edit('这是独立制作的回顾工具，无需登录、密码或 API 密钥。程序仅在当前浏览器中分析所选对话，不上传文件，不连接模型，也不把报告写入浏览器存储。','回声录是独立制作的工具。年报在当前浏览器生成，本站不接收聊天文件，不保存你的报告，也不连接你的 ChatGPT 账号。</p><p>手动深读只生成可编辑的材料。只有你自己在 ChatGPT 中粘贴并发送的内容才会交给它处理。复制网站链接不包含报告。')
  edit('导出指南中的外部链接由你主动打开，文件不会随链接传出。请妥善保管原始 ZIP。','请妥善保管 ZIP 和下载的手记。在共用设备上，请在使用后清空报告和剪贴板。')
  html=html.replaceAll(' ↗','').replaceAll(' →</button>','</button>').replaceAll(' →</a>','</a>')
  // Only execute the two scripts produced by this build. Everything else,
  // including text contained in uploaded files, is data.
  const scripts=[...html.matchAll(/<script(?: id="stats")?>([\s\S]*?)<\/script>/g)]
  if(scripts.length!==2)throw Error('Unexpected scripts')
  const hashes=scripts.map(m=>"'sha256-"+createHash('sha256').update(m[1].replace(/\r\n?/g,'\n')).digest('base64')+"'")
  edit("script-src 'unsafe-inline'",'script-src '+hashes.join(' '))
  if(!html.includes("connect-src 'none'")||/\/plan\/|\/auth\/callback|launch\.mjs|\.command|\.cmd\b|AI_SETTINGS|fetch\s*\(|localStorage|sessionStorage|indexedDB|127\.0\.0\.1|\/Users\/|new WebSocket|TEST-ACCESS|\.innerHTML\s*=\s*[^;\n]*\.value\b/.test(html))throw Error('Unexpected desktop, network or storage code')
  writeFileSync(new URL('index.html',dist),html)
  console.log('Public build complete:',Buffer.byteLength(html),'bytes')
}

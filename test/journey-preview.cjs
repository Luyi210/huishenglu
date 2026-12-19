// Make a portable, read-only walkthrough from the built-in fiction only.
// Pass an MP4 and JPEG exported from this demo to embed a finished screening.
const fs=require('node:fs')
const path=require('node:path')
const read=file=>fs.readFileSync(file,'utf8')
// --site serves the reviewed video on demand instead of bundling a second copy.
const site=process.argv.includes('--site')
const gpt=site||process.argv.includes('--gpt')
const dir=path.resolve(site?'docs/stories':gpt?'GPT深读试用':'成长试用')
fs.mkdirSync(dir,{recursive:true})
const source=['desktop/cinema-samples.js','annual/skills-data.js','annual/metrics.js','src/stats.js',
  'desktop/journey-data.js','desktop/journey-plan.js','desktop/journey.js','desktop/bridge-art.js',
  ...(gpt?['desktop/ai-cinema.js','desktop/journey-example.js']:[]),
  ...['story','worlds','render'].map(name=>'desktop/cinema-'+name+'.js')].map(read).join('\n')
const [movie,poster]=process.argv.slice(2).filter(v=>v!=='--gpt')
const media=(file,type)=>site?(type==='video/mp4'?'bridge-gpt.mp4':'bridge-gpt.jpg'):file?'data:'+type+';base64,'+fs.readFileSync(file).toString('base64'):''
const html=`<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src 'self' data:; img-src 'self' data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>回声录 · 纸桥的三年（虚构示例）</title>
<style>
body{margin:0;background:#fff8e5;color:#102750;font-family:system-ui,"PingFang SC",sans-serif}
main{max-width:1080px;margin:0 auto;padding:28px clamp(14px,4vw,52px) 48px}
header{background:#153583;position:relative;overflow:hidden;border-radius:22px;isolation:isolate;padding:34px clamp(20px,4vw,46px);color:#fff9e0;display:flex;align-items:center;min-height:155px}
header h1{font-size:clamp(29px,4.4vw,55px);letter-spacing:.01em;margin:10px 0 8px;line-height:1.2}
header b{color:#ffe26c;letter-spacing:.13em;font-size:15px}
header p{margin:0;max-width:60%;line-height:1.6;font-size:15px}
header canvas{position:absolute;z-index:-2;width:100%;height:100%;inset:0;object-fit:cover;object-position:50% 55%}
header:before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,#11275efa,#162e64e6 34%,#13275500 71%)}
main .jIdentity{margin-top:16px}
footer{margin-top:26px;color:#495879;font-size:13px}
@media(max-width:640px){
main{padding-top:14px}
header{min-height:204px;align-items:start;padding-bottom:12px}
header canvas{object-position:right bottom;height:89%;top:auto}
header:before{background:linear-gradient(#153583 12%,#153583bf 36%,#15358300 61%)}
header p{display:none}
}
${read('desktop/journey.css')}
</style></head>
<body><main><header><canvas aria-hidden="true" id="hero" width="1920" height="1080"></canvas>
<div><b>回声录　/　成长档案</b><h1>一张纸，三年的桥</h1>
<p>一位物理老师的 42 段虚构对话，从第一枚硬币到最后一件展品。</p></div></header>
<div id="journey"></div><footer>回声录　·　离线试读　/　这份演示使用虚构对话，不读取账号或设备上的聊天记录。</footer></main>
<script id="jClip" type="text/plain">${media(movie,'video/mp4')}</script>
<script id="jPoster" type="text/plain">${media(poster,'image/jpeg')}</script>
<script>
const el=id=>document.getElementById(id)
const escapeHTML=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
${source.replace(/<\/script/gi,'<\\/script')}
const stat=makeReport()
journeySample().forEach(stat.add)
const reading=stat.finish(),isDemo=true,current=()=>reading.reports[2026]
drawPaperBridge(el('hero').getContext('2d'),0,3.1,42)
const chapter=()=>['portrait','project','changes','film'].includes(location.hash.slice(1))?location.hash.slice(1):'portrait'
showJourney(chapter(),true,${gpt?'paperBridgeExample()':'null'})
if(location.protocol.startsWith('http')){
  const jump=()=>document.querySelector('[data-journey="'+chapter()+'"]')?.click()
  addEventListener('hashchange',jump)
  el('journey').addEventListener('click',e=>{
    const btn=e.target.closest('[data-journey],#jToFilm')
    if(btn)history.replaceState(null,'','#'+(btn.dataset.journey||'film'))
  })
}
</script></body></html>`
fs.writeFileSync(path.join(dir,site?'bridge-gpt.html':gpt?'纸桥的三年-GPT互动年报（虚构）.html':'纸桥的三年-互动年报（虚构）.html'),
  gpt?html.replace('离线试读',site?'公开试读':'离线试读').replace('一张纸，三年的桥','夹在物理书里的桥').replace('回声录　/　成长档案','回声录　/　GPT 深读').replace('一位物理老师的 42 段虚构对话，从第一枚硬币到最后一件展品。','从一位物理老师的 42 段虚构对话里，读到一座没撑过第二枚硬币的桥。'):html)

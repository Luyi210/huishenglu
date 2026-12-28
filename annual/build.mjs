// Compile one offline file. Reuse the verified classic import, privacy and download flow.
import {readFileSync,writeFileSync} from 'node:fs'
const read = s=>readFileSync(new URL(s,import.meta.url),'utf8')
const classic=read('../src/ui.js')
const piece=(start,end)=>{
  const from=classic.indexOf(start),to=end?classic.indexOf(end,from+1):classic.length
  if(from<0||to<=from) throw Error('Missing shared component: '+start)
  return classic.slice(from,to)
}
const shared=piece("'use strict'","const chapters=")+piece('function dialog(','function openStory(')+piece('function current()', "el('year').onchange")+piece('function personality(', 'const metric=')+piece('const quote=', 'const fold=')+piece('function save(', "drawArt(el('cover'))")+piece('function privateStory(')
const shell=read('../src/page.html')
const base=shell.slice(0,shell.indexOf('<div class="shell">')).replace('我和 ChatGPT 聊过的这些年','给爱提问的你 · 2026 ChatGPT 年度报告')
const web=process.argv.includes('--web')
const native=!web&&process.argv.includes('--desktop')
const sharedScripts=['draw.js','keepsakes.js','badges.js','poster.js','exhibit.js','grove.js','compare.js','movie.js','paste.js']
const ui=web?['web-reading.js','story.js']:['sources.js','story.js','../ai/pipeline.js','../ai/browser.js','../ai/plan-ui.js']
if(native)ui.push(...['journey-data','journey-plan','journey-example','ai-journey','voice','bridge-art','ai-cinema','journey'].map(name=>'../desktop/'+name+'.js'),'../desktop/library.js','../desktop/book.js','../desktop/piano-bank.js',...['story','archive','worlds','audio','render','editor'].map(part=>'../desktop/cinema-'+part+'.js'))
const html=base.replace('worker-src blob:', 'media-src blob:; worker-src blob:').replace('@@page.css@@',()=>['style.css','../ai/style.css','badges.css','exhibit.css','grove.css','compare.css','movie.css'].map(read).join('\n')).replace('@@export.css@@',()=>read('../src/export.css')+(web?read('web.css'):''))+read('page.html')+
  '\n<script id="stats">'+(native?read('../desktop/cinema-samples.js')+'\n':'')+read('skills-data.js')+'\n'+read('metrics.js')+'\n'+read('../src/stats.js')+'</script>'+
  '\n<script type="text/plain" id="worker">'+read('../src/import.js')+'</script>'+
  (web?'':'\n<script type="text/plain" id="deepWorker">'+read('../ai/corpus.js')+'\n'+read('../ai/worker.js')+'</script>'+
  '\n<script type="application/json" id="mini">'+read('../ai/sample.json')+'</script>')+
  '\n<script type="application/json" id="growthExample">'+read('../ai/growth-demo.json').replaceAll('<','\\u003c')+'</script>'+
  '\n<script>'+[shared,...sharedScripts.map(read),...ui.map(read)].join('\n')+
  "\nif(location.hash==='#growth'||location.hash==='#growth-ai'){previewGrove();if(location.hash==='#growth-ai')openLocalExample()}"+
  "\nif(location.hash==='#showcase'){el('demo').click();render(scenes.findIndex(s=>s[0]==='film'))}\n</script></body></html>"
if(web){
  const {buildWeb}=await import('./web-build.mjs')
  buildWeb(html)
}else if(native){
  const product=html.replace('</head>',()=>'<style>'+read('../desktop/desktop.css')+read('../desktop/cinema.css')+read('../desktop/journey.css')+'</style></head>')
  writeFileSync(new URL('../desktop/年度故事.html',import.meta.url),product)
}else writeFileSync(new URL('../年度故事.html',import.meta.url),html)

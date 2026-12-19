'use strict'
// Run the actual report saver and text-only reader against synthetic evidence.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const script=name=>fs.readFileSync(path.join(__dirname,'..','desktop',name+'.js'),'utf8')
const refs=[2024,2025,2026].map((year,i)=>({
  date:year+'-01-09',role:'user',chat:i+1,excerpt:'本人原文 '+i+'，纸桥 & 硬币。'
}))
const b={year:0,days:3,chats:3,total:3,frames:[],topics:[],streak:1,longest:{count:1},
  cinemaRows:refs.map(r=>({date:r.date,text:r.excerpt}))}
const report={title:'从一次实验到一场展览',letter:'这段手记请保留。',question:'接下来呢？',
  chapters:refs.map(source=>({source,body:source.excerpt}))}
const journey={
  portrait:['思维方式','学习习惯','创造力','决策偏好'].map((name,i)=>({name,label:'重做实验',detail:'AI 画像 '+i,refs:[refs[i%3]]})),
  project:{title:'纸桥',steps:refs.map((r,i)=>({label:'阶段'+i,body:'校对实验方法。',refs:[r]}))},
  changes:[{title:'记录方法',body:'课堂记录从照片扩展到实验网页。',refs:[refs[0],refs[2]]}],
  film:{title:'<script>坏片名</script>',ending:'最后一幕，展柜。',shots:Array.from({length:8},(_,i)=>({
    scene:'auto',voice:'AI 旁白 '+i,caption:'电影字幕 '+i,refs:[refs[i%3]]
  }))}
}
const state={demo:true,model:'示例模型',result:{year:0,total:1,counts:{user:3},journey,
  reports:{story:report,project:report,choices:report,next:report},growth:{
    sampled:3,skills:[{name:'实验设计',detail:'步骤',reuse:'再试一次',refs}],
    notes:[{title:'实验',body:'成长手记',refs}]
  }}}
const deskNames={story:'整体回顾',tree:'个人技能树',notes:'成长手记',project:'项目推进',choices:'选择标准',next:'待解问题'}
const tabs=['portrait','project','changes','film'].map(aiPart=>({dataset:{aiPart}}))
const els={includeEvidence:{checked:false},returnToBook:{},saveFile:{},saveCollection:{},bookCinema:{},partBody:{},
  collection:{querySelectorAll:q=>q==='[data-ai-part]'?tabs:[]}}
const txt=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let blob,dialog,panel,cinema
const scope={reading:{reports:{0:b}},deskNames,readLenses:['整体'],cinemaStoryScenes:{auto:'按内容配景'},el:k=>els[k],save:f=>{blob=f},
  num:n=>n.toLocaleString('en-US'),deskRange:()=>'全部记录',span:()=>'',txt,
  action:()=>'',attach:()=>{},changeDeep:()=>{},sourceDetail:()=>'',quote:txt,para:s=>'<p>'+txt(s)+'</p>',
  showNote:(_title,html)=>{dialog=html},showJourney:(...args)=>{panel=args},
  journeyAIFilm:(...args)=>args,cinemaEditor:(...args)=>{cinema=args}}
const {showCollection,cinemaArchive}=new Function(...Object.keys(scope),
  script('book')+'\n'+script('cinema-archive')+'\nreturn {showCollection,cinemaArchive}')(...Object.values(scope))

async function run(){
  showCollection(state)
  assert.equal((dialog.match(/data-ai-part=/g)||[]).length,4)
  assert.equal((dialog.match(/data-part=/g)||[]).length,6)
  for(const tab of tabs){
    tab.onclick()
    assert.deepEqual(panel,[tab.dataset.aiPart,false,state])
  }
  els.bookCinema.onclick()
  assert.deepEqual(cinema,[b,state,[journey,true,false]])
  els.saveCollection.onclick()
  assert.match(dialog,/id="includeEvidence">/)
  els.saveFile.onclick()
  const html=await blob.text()
  assert.equal((html.match(/<section id=/g)||[]).length,10)
  assert.doesNotMatch(html,/本人原文|<blockquote>|\d{4}-01-09|<script>/)
  assert.match(html,/&lt;script&gt;坏片名&lt;\/script&gt;/)
  assert.match(html,/课堂记录从照片扩展到实验网页/)
  assert.match(html,/2024 年 · 阶段0/)
  assert.match(html,/第 3 幕　·　按内容配景/)
  assert.equal((html.match(/电影字幕/g)||[]).length,8)
  assert.equal((html.match(/AI 旁白/g)||[]).length,8)
  assert.throws(()=>cinemaArchive(html,b),/附上原话/)
  els.includeEvidence.checked=true
  els.saveFile.onclick()
  const withRefs=await blob.text()
  const old=cinemaArchive(withRefs,b)
  assert.equal(old.demo,true)
  assert.equal(old.verified,3)
  assert.equal(old.reports.story.chapters[0].source.excerpt,refs[0].excerpt)
  assert.doesNotMatch(JSON.stringify(old),/AI 画像|AI 旁白|坏片名|展柜|电影字幕/)
  assert.throws(()=>cinemaArchive(withRefs.replace('AI 旁白 0','<img src="x">'),b),/完整/)
  assert.throws(()=>cinemaArchive(withRefs.replace('AI 旁白 0</p><blockquote>','AI 旁白 0</p><blockquote>伪造'),b),/不匹配/)
  assert.throws(()=>cinemaArchive(withRefs.replace('section id="timeline"','section id="film"'),b),/完整/)
  journey.changes=[]
  els.saveFile.onclick()
  const sparse=await blob.text()
  assert.match(sparse,/缺少可跨年比较的发言/)
  assert.equal(cinemaArchive(sparse,b).verified,3)
  console.log('OK: journey navigation, eight-shot script, opt-in evidence, safe HTML roundtrip and sparse years')
}
run().catch(e=>{console.error(e);process.exitCode=1})

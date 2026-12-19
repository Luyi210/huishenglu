// Turn one verified deep-read screenplay into an editable offline film. Evidence
// determines the artwork but is never copied verbatim into subtitles or speech.
const cinemaStoryScenes={
  auto:'按内容配景',cover:'纸桥与飞机',plain:'架起平纸',fall:'硬币落下',
  fold:'手风琴折痕',load:'承重测试',exhibit:'黄昏展览',letter:'片尾来信'
}
function journeyAIFilm(ai,demo=false,partial=false){
  const {film}=ai
  if(!Array.isArray(film?.shots)||film.shots.length!==8)throw Error('这份剧本缺少完整的八幕分镜。')
  const aiShots=film.shots
  const refs=new Map()
  const lines=[],scenes=[]
  for(const shot of aiShots){
    const sources=shot.refs.filter(src=>src.role==='user'&&typeof src.excerpt==='string')
    for(const r of sources)refs.set(JSON.stringify([r.date,r.chat,r.excerpt]),r)
    lines.push({text:shot.caption,date:''})
    const text=sources.map(r=>r.excerpt).join(' ')
    scenes.push(/纸桥/.test(text)&&/塌|没撑|失败/.test(text)?'fallen':cinemaDraft({year:0},null,sources).theme)
  }
  const all=[...refs.values()]
  const labels=[...new Set(all.map(r=>r.date?.match(/^\d{4}/)?.[0]).filter(Boolean))].sort()
  const period=labels.length>1?labels[0]+' — '+labels.at(-1):labels.length?labels[0]+' 年':'所选片段'
  const seed=Array.from(film.title).reduce((n,c)=>(Math.imul(31,n)+c.codePointAt(0))>>>0,17)
  const dominant=cinemaDraft({year:0},null,all).theme
  return {
    aiShots,title:film.title,ending:film.ending,project:true,deep:true,period,
    demo:!!demo,partial:!!partial,year:labels.length===1?Number(labels[0]):0,
    total:all.length,seed,lines,scenes,skills:[],theme:'auto',duration:60,tall:false,
    score:dominant==='game'?'pixel':'piano'
  }
}

// A shot's caption and spoken line have separate authorship from its source.
// There is deliberately no fallback that can substitute a person's own words.
function cinemaStoryForm(draft,stages,localSpeech){
  const fields=draft.aiShots.map((shot,i)=>{
    const tag=stages[i]
    const opts=Object.entries(cinemaStoryScenes).map(([scene,label])=>
      '<option value="'+scene+'"'+(scene===shot.scene?' selected':'')+'>'+label+'</option>').join('')
    const refs=shot.refs.filter(r=>r.role==='user')
    const evidence=refs.length?'<details><summary>核对 '+refs.length+' 条发言</summary>'+refs.map(ref=>
      '<p><time>'+txt(ref.date)+'</time>'+txt(ref.excerpt)+'</p>').join('')+'</details>':''
    const title=i===0?'<label class="cinText">片名<input id="cinTitle" maxlength="24" autocomplete="off"></label>':
      i===7?'<label class="cinText">片尾<input id="cinEnd" maxlength="24" autocomplete="off"></label>':''
    return '<section class="cinStoryRow">'+
      '<div><button type="button" data-jump="'+i+'" aria-label="预览'+tag+'">▶　0'+(i+1)+'　'+tag+'</button>'+
      '<select id="cinScene'+i+'" aria-label="'+tag+'画面">'+opts+'</select></div>'+
      title+'<label class="cinText">字幕<textarea id="cinText'+i+'" rows="2" maxlength="46" aria-label="'+tag+'字幕" spellcheck="false" autocomplete="off"></textarea></label>'+
      '<label class="cinText">旁白<textarea id="cinSpeech'+i+'" rows="2" maxlength="64" aria-label="'+tag+'旁白" spellcheck="false" autocomplete="off"></textarea></label>'+
      evidence+'</section>'
  }).join('')
  return '<div class="cinStoryChecks">'+
    '<label class="cinSwitch"><input type="checkbox" id="cinQuotes" checked>使用 GPT 剧本</label>'+
    '<label class="cinSwitch"><input type="checkbox" id="cinVoice">中文旁白</label></div>'+
    '<small id="cinHelp">'+(localSpeech?'旁白用本机语音朗读。':'本机未启用离线中文语音，可阅读和编辑旁白。')+
    '关掉剧本后仅保留通用画面和所选配乐。</small>'+
    '<div id="cinScript">'+fields+'<button type="button" id="cinResetVoice">还原八幕原始旁白</button></div>'
}

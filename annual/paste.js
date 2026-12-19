// A draft lives only in the open dialog. There is no clipboard, storage or network API here.
const pasteLimits={segments:40,characters:80000,total:400000,turns:300}
function parsePastedTurns(raw,own=false){
  const messages=[]
  const result={messages,user:0,assistant:0,unmarked:false,skipped:false,error:''}
  function fail(error){
    result.error=error
    return result
  }
  if(raw.length>pasteLimits.characters)return fail('这一段超过 8 万个字符，请拆成几段或使用导出文件。')
  if(!raw.trim())return fail('请粘贴一段对话。')
  // Recognize labels only at the beginning of a line. Preserve code, quotes and line breaks.
  const label=/^\s{0,3}(?:#{1,6}\s+)?(?:\*\*|__)?(你说|您说|你說|您說|用户|用戶|我说|我說|我|你|you(?:\s+said)?|me|user|chatgpt(?:\s*(?:说|說|回答|回复|回覆)|\s+said)?|gpt|assistant|助手|助理|ai|系统|系統|开发者|工具|system|developer|tool)(?:\*\*|__)?\s*([：:]|$)(?:\*\*|__)?\s*/i
  const user=/^(?:你说|您说|你說|您說|用户|用戶|我说|我說|我|你|you(?:\s+said)?|me|user)$/i
  const ignored=/^(?:系统|系統|开发者|工具|system|developer|tool)$/i
  let active='',lines=[],fence='',marked=false,ambiguous=false
  function finish(){
    const content=lines.join('\n').trim()
    lines=[]
    if(!content)return
    if(!active){result.skipped=true;return}
    messages.push({role:active,content})
    result[active]++
  }
  for(const line of raw.replace(/\r\n?/g,'\n').split('\n')){
    const code=line.match(/^\s*(`{3,}|~{3,})/)
    if(code){
      if(!fence)fence=code[1]
      else if(code[1].startsWith(fence)&&line.slice(code[0].length).trim()==='')fence=''
      lines.push(line)
      continue
    }
    if(fence){lines.push(line);continue}
    const clean=line.replace(/^[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/,'')
    const m=clean.match(label)
    // Isolated pronouns are common in prose and not speaker labels.
    if(m&&(m[2]||!/^(?:我|你|me)$/i.test(m[1]))){
      finish()
      marked=true
      active=ignored.test(m[1])?'':user.test(m[1])?'user':'assistant'
      lines.push(clean.slice(m[0].length))
    }else lines.push(line)
    // Avoid silently assigning a same-line answer to the questioner.
    if(active!=='assistant'&&/(?:ChatGPT(?:\s+said|\s*[说說])?|assistant|助手|助理|GPT)\s*[:：]/i.test(m?clean.slice(m[0].length):clean))ambiguous=true
  }
  if(fence)return fail('有一段代码缺少结束标记，请补齐后再核对发言人。')
  if(ambiguous)return fail('请把每个 ChatGPT 回复的角色标记放在单独一行的开头。')
  if(!marked){
    result.unmarked=true
    if(!own)return fail('没有识别出发言人。请补上每轮的角色，或确认这段只包含你的发言。')
    active='user'
  }
  finish()
  if(!result.user)return fail('没有找到你的发言。请在自己的消息前另起一行写上「你说：」。')
  if(messages.length>pasteLimits.turns)return fail('这一段超过 300 条消息，请分段添加。')
  return result
}

// The existing importer expects seconds. Noon encodes a local calendar date only.
function pastedDay(value,today=new Date()){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null
  const [y,m,d]=value.split('-').map(Number)
  const stamp=new Date(y,m-1,d,12)
  if(y<1970||y>2100||stamp.getFullYear()!==y||stamp.getMonth()!==m-1||stamp.getDate()!==d)return null
  if(stamp>new Date(today.getFullYear(),today.getMonth(),today.getDate(),12))return null
  return stamp.getTime()/1000
}
function makePastedChats(drafts){
  if(drafts.length>pasteLimits.segments)throw Error('一次最多添加 40 段对话。')
  if(drafts.reduce((n,d)=>n+d.text.length,0)>pasteLimits.total)throw Error('合计超过 40 万个字符，请减少内容或改用导出文件。')
  const chats=[]
  drafts.forEach(({date,text,own},i)=>{
    if(!text.trim()&&!date)return
    const ts=pastedDay(date)
    const parsed=parsePastedTurns(text,own)
    if(ts===null||parsed.error)throw Error('第 '+(i+1)+' 段 · '+(ts===null?'请填写有效的对话日期。':parsed.error))
    chats.push({title:'手动对话 '+(chats.length+1),messages:parsed.messages.map(r=>({...r,create_time:ts}))})
  })
  if(!chats.length)throw Error('请先填写日期并粘贴一段对话。')
  return chats
}

function showPaste(){
  const blank=()=>({date:'',text:'',own:false})
  const drafts=[blank()]
  let current=0
  const now=new Date()
  const today=[now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-')
  modal.classList.remove('private')
  dialog('粘贴聊天片段',`<div id="pastePanel">
    <p>从 ChatGPT 复制一段对话，每位发言人另起一行。跨天的内容请分段添加，报告只覆盖粘贴的部分。</p>
    <div id="pasteList"></div>
    <label class="pasteDate">对话日期 <input id="pasteDate" name="pasteDate" type="date" min="1970-01-01" max="${today}" required autocomplete="off"></label>
    <label for="pasteText">对话内容</label>
    <textarea id="pasteText" name="pasteText" rows="5" aria-describedby="pasteStatus" autocomplete="off" spellcheck="false" placeholder="你说：我想学摄影，从哪里开始？&#10;ChatGPT 说：可以先试试构图……"></textarea>
    <label class="pasteOwn" hidden><input id="pasteOwn" type="checkbox" autocomplete="off">这些全是我的发言，按一条消息计入</label>
    <p id="pasteStatus" class="hint" aria-live="polite"></p>
    <details id="pastePreview" hidden><summary>核对发言人和原文</summary><div class="pasteMessages"></div></details>
    <div class="actions"><button class="primary" id="pasteGenerate">生成部分年报</button><button id="pasteAdd" class="secondary">再加一段</button></div>
    <p class="hint">仅按填写的日期统计。关闭窗口会清空草稿。生成前请删去无关文字和敏感信息。</p>
  </div>`)
  const date=el('pasteDate'),text=el('pasteText'),own=el('pasteOwn')
  const status=el('pasteStatus'),preview=el('pastePreview'),list=el('pasteList')
  const generate=el('pasteGenerate'),add=el('pasteAdd')
  function rows(){
    list.hidden=drafts.length===1
    list.innerHTML=drafts.map((d,i)=>`<div class="pasteRow"><b>${i+1} · ${txt(d.date||'待填写')}</b>
      <button data-edit="${i}" aria-label="编辑第 ${i+1} 段" aria-pressed="${i===current}">${i===current?'编辑中':'编辑'}</button>
      <button data-remove="${i}" aria-label="移除第 ${i+1} 段">移除</button></div>`).join('')
  }
  function refresh(){
    const d=drafts[current]
    Object.assign(d,{text:text.value,date:date.value,own:own.checked})
    const parsed=parsePastedTurns(d.text,d.own)
    own.parentElement.hidden=!parsed.unmarked
    const empty=!d.text.trim()&&!d.date
    const total=drafts.reduce((n,r)=>n+r.text.length,0)
    const count=drafts.filter(r=>r.text.trim()).length
    const summary='你 '+parsed.user+' 条，ChatGPT '+parsed.assistant+' 条。'
    const warning=parsed.skipped?'已略过首个标记前的内容或系统、工具消息。':''
    const badDate=pastedDay(d.date)===null
    const problem=total>pasteLimits.total?'合计超过 40 万个字符，请减少内容或改用导出文件。':
      !d.text.trim()&&empty?(count?'已添加 '+count+' 段。可直接生成，或继续粘贴。':'支持中文和英文角色标记，如「你说」「You said」。'):
      parsed.error||summary+(badDate?'请填写有效的对话日期。':warning+'请核对发言人。')
    status.textContent=problem
    preview.hidden=!!parsed.error
    preview.querySelector('.pasteMessages').innerHTML=parsed.error?'':parsed.messages.map(m=>'<b>'+(m.role==='user'?'你':'ChatGPT')+'</b>'+quote(m.content)).join('')
    const ready=!parsed.error&&!badDate&&total<=pasteLimits.total
    generate.disabled=!(ready||(empty&&count>0&&total<=pasteLimits.total))
    add.disabled=!ready||drafts.length>=pasteLimits.segments
    if(drafts.length>=pasteLimits.segments)status.textContent+=' 已达到 40 段上限。'
  }
  function select(i){
    current=i
    const d=drafts[i]
    date.value=d.date
    text.value=d.text
    own.checked=d.own
    preview.open=false
    rows()
    refresh()
    date.focus()
  }
  date.oninput=()=>{refresh();rows()}
  text.oninput=()=>{own.checked=false;refresh()}
  own.onchange=refresh
  list.onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    if(btn.hasAttribute('data-edit'))return select(Number(btn.dataset.edit))
    const i=Number(btn.dataset.remove)
    drafts.splice(i,1)
    if(!drafts.length)drafts.push(blank())
    select(Math.min(current-(i<current?1:0),drafts.length-1))
  }
  add.onclick=()=>{
    const empty=drafts.findIndex(d=>!d.text.trim()&&!d.date)
    if(empty>=0)return select(empty)
    drafts.push(blank())
    select(drafts.length-1)
  }
  generate.onclick=()=>{
    let chats
    try{chats=makePastedChats(drafts)}
    catch(e){status.textContent=e.message;return}
    importPasted(chats)
  }
  select(0)
}

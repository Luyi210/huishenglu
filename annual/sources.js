// Remember the provenance of a File object, never infer the data source from its name.
const planInputs=new WeakSet(),pastedInputs=new WeakSet()
const accountPicker=el('picker').cloneNode(false)
accountPicker.id='accountPicker'
el('picker').after(accountPicker)
accountPicker.onchange=()=>{
  const files=Array.from(accountPicker.files)
  accountPicker.value=''
  if(!files.length)return
  planInputs.add(files[0])
  importFiles(files)
}
function pasteRecords(preparePlan=false){
  showPaste()
  if(preparePlan){
    el('pastePanel').dataset.prepare='true'
    el('pasteGenerate').textContent='清点并预览'
    el('pastePanel').querySelector('p').textContent='每段请填写日期。只分析你粘贴的内容，先核对范围，确认后才会发送。'
  }
}
function importPasted(chats){
  const file=new File([JSON.stringify(chats)],'conversations.json',{type:'application/json'})
  pastedInputs.add(file)
  if(el('pastePanel')?.dataset.prepare==='true')planInputs.add(file)
  importFiles([file])
}
function describeInput(result,files){
  if(!pastedInputs.has(files?.[0]))return
  result.partial=result.pasted=true
  result.notice='部分记录 · 仅统计粘贴的片段，按填写日期汇总，不推算发言时刻。'
  for(const b of Object.values(result.reports)){
    b.partial=b.pasted=true
    b.hours.fill(0)
  }
}
el('pasteNow').onclick=()=>pasteRecords()

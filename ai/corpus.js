// Used inside the import worker. Never retain a second parsed copy of the full export.
function makeCorpus(year=0,userOnly=false){
  const seen=new Set(),encoder=new TextEncoder()
  const files=[], counts={chats:0,user:0,assistant:0,unknown:0,alt:0,empty:0,unrecognized:0,characters:0}
  let rows=[],bytes=2
  function flush(){
    if(userOnly)rows.sort((a,b)=>a.date.localeCompare(b.date))
    if(rows.length)files.push(new Blob([JSON.stringify(rows)],{type:'application/json'}))
    bytes=2;rows=[]
  }
  function splitText(text,add) {
    let size=0,start=0
    for(let i=0;i<text.length;){
      const cp=text.codePointAt(i)
      const width=cp<32?6:cp===34||cp===92?2:cp<128?1:cp<2048?2:cp<65536?3:4
      if(size+width>9400){add(text.slice(start,i));start=i;size=0}
      size+=width
      i+=cp>65535?2:1
      counts.characters++
    }
    if(start<text.length)add(text.slice(start))
  }
  function add(chat){
    const tree=chat?.mapping
    if(!tree&&!Array.isArray(chat?.messages)){counts.unrecognized++;return}
    const id=chat.conversation_id||chat.id
    if(id&&seen.has(id))return
    if(id)seen.add(id)
    const selected=new Set()
    let k=chat.current_node
    while(tree&&k&&Object.hasOwn(tree,k)&&!selected.has(k)){
      selected.add(k);k=tree[k]?.parent
    }
    const entries=tree?Object.entries(tree).map(([key,x])=>({m:x?.message,other:selected.size>0&&!selected.has(key)})):
      chat.messages.map(m=>({m,other:false}))
    const visible=[]
    for(const {m,other} of entries){
      const role=m?.author?.role??m?.role
      if(userOnly&&role!=='user')continue
      if(!['user','assistant'].includes(role)||m.metadata?.is_visually_hidden_from_conversation||
          ['user_editable_context','model_editable_context','thoughts','reasoning_recap'].includes(m.content?.content_type)||
          (role==='assistant'&&m.recipient&&m.recipient!=='all')||
          (role==='assistant'&&m.content?.content_type==='code'&&m.recipient!=='all'))continue
      const stamp=m.create_time??m.timestamp??m.created_at
      const n=stamp==null||stamp===''?NaN:Number(stamp)
      const ts=Number.isFinite(n)?(n<1e11?n*1000:n):Date.parse(stamp)
      const d=new Date(ts)
      const known=d.getFullYear()>=1970&&d.getFullYear()<=2100
      if(year&&(!known||d.getFullYear()!==year))continue
      const content=m.content
      const parts=Array.isArray(content?.parts)?content.parts:Array.isArray(content)?content:[content]
      const str=parts.map(x=>typeof x==='string'?x:typeof x?.text==='string'?x.text:typeof x?.transcript==='string'?x.transcript:'').filter(Boolean).join('\n')
      if(!str.trim()){counts.empty++;continue}
      if(!known)counts.unknown++
      if(other)counts.alt++
      const date=known?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):'日期未知'
      visible.push({role,date:date+(other?'（其他分支）':''),str,ts:known?ts:Infinity})
    }
    if(!visible.length)return
    counts.chats++
    // Prefer whole conversations. Large threads and even single messages can span batches.
    if(bytes>7500)flush()
    const chatNo=counts.chats
    for(const {role,date,str} of visible.sort((a,b)=>a.ts-b.ts)){
      counts[role]++
      splitText(str,text=>{
        const row={date,chat:chatNo,role,text}
        const extra=encoder.encode(JSON.stringify({id:9999,...row})).length+1
        if(bytes+extra>11200)flush()
        rows.push(row);bytes+=extra
      })
    }
  }
  function finish(){
    flush()
    if(!counts.user)throw Error('所选范围内没有可供分析的用户文字。请换一个范围。')
    return {files,counts,year}
  }
  return {add,finish}
}

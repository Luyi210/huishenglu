// Read just the central directory and the conversation entries. Attachments stay on disk.
const filesPattern = /(?:^|[\\/])conversations?(?:[._ \\/-]?\d+)?\.json$/i
const unsupportedZip = '无法读取这个 ZIP。请先解压，再一起选择 conversations 开头的 JSON 文件。'
async function bytes(file,start,len) {
  if (start < 0 || start+len > file.size || len<0) throw Error(unsupportedZip)
  return new DataView(await file.slice(start,start+len).arrayBuffer())
}
const u16 = (v,i) => v.getUint16(i,true)
const u32 = (v,i) => v.getUint32(i,true)
const u64 = (v,i) => Number(v.getBigUint64(i,true))
async function archives(file) {
  const size = Math.min(file.size,65557)
  const end = await bytes(file,file.size-size,size)
  let p = size-22
  while (p>=0 && (u32(end,p)!==0x06054b50 || p+22+u16(end,p+20)!==size)) p--
  if (p<0) throw Error(unsupportedZip)
  let span=u32(end,p+12), offset=u32(end,p+16)
  if (offset===0xffffffff || span===0xffffffff || u16(end,p+10)===65535) {
    const loc=await bytes(file,file.size-size+p-20,20)
    if (u32(loc,0)===0x07064b50) {
      const zip64=await bytes(file,u64(loc,8),56)
      if (u32(zip64,0)!==0x06064b50) throw Error(unsupportedZip)
      span=u64(zip64,40)
      offset=u64(zip64,48)
    }
  }
  if (span>96*1024*1024) throw Error(unsupportedZip)
  const cd=await bytes(file,offset,span), decoder=new TextDecoder()
  const entries=[]
  for (let i=0; i<span;) {
    if (u32(cd,i)!==0x02014b50) throw Error(unsupportedZip)
    const n=u16(cd,i+28), ext=u16(cd,i+30), comment=u16(cd,i+32)
    const name=decoder.decode(new Uint8Array(cd.buffer,i+46,n))
    if(filesPattern.test(name)&&!/(?:^|[\\/])__MACOSX[\\/]/i.test(name)){
      const method=u16(cd,i+10), crc=u32(cd,i+16)
      let plain=u32(cd,i+24), packed=u32(cd,i+20), start=u32(cd,i+42)
      if (u16(cd,i+8)&1 || ![0,8].includes(method)) throw Error(unsupportedZip)
      for (let x=i+46+n;x<i+46+n+ext;x+=4+u16(cd,x+2)) {
        if(u16(cd,x)!==1) continue
        let k=x+4
        if(plain===0xffffffff) {plain=u64(cd,k); k+=8}
        if(packed===0xffffffff) {packed=u64(cd,k); k+=8}
        if(start===0xffffffff) start=u64(cd,k)
      }
      const hdr=await bytes(file,start,30)
      if (u32(hdr,0)!==0x04034b50) throw Error(unsupportedZip)
      const pos=start+30+u16(hdr,26)+u16(hdr,28)
      if (pos+packed>file.size) throw Error(unsupportedZip)
      if(n!==u16(hdr,26)||method!==u16(hdr,8)||(u16(hdr,6)&1))throw Error(unsupportedZip)
      if(decoder.decode(await bytes(file,start+30,n))!==name)throw Error(unsupportedZip)
      entries.push({file:file.slice(pos,pos+packed),method,plain,crc})
    }
    i+=46+n+ext+comment
  }
  if(!entries.length)throw Error('压缩包里没有找到 conversations 开头的 JSON 文件。请检查是否选中了 ChatGPT 官方导出包。')
  return entries
}
const table = Uint32Array.from({length:256},(_,n)=>{
  for(let j=0;j<8;j++) n=n&1 ? 0xedb88320^(n>>>1) : n>>>1
  return n
})
async function readEntry(entry,report,progress) {
  let stream=entry.file.stream()
  if (entry.method===8) {
    try {stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))}
    catch {throw Error(unsupportedZip)}
  }
  const reader=stream.getReader(), decode=new TextDecoder('utf-8',{fatal:true})
  // Parse each top-level conversation as soon as it closes, even across UTF-8 chunks.
  let state='start', depth=0, quote=false, escape=false, buffer='', total=0, crc=-1
  const syntax='对话 JSON 格式不完整或无法识别，请重新选择原始导出文件。'
  function parse(text) {
    let begin=0
    for (let i=0; i<text.length; i++) {
      const ch=text[i]
      if(state==='object' || state==='wrapped') {
        if(escape) escape=false
        else if(quote && ch==='\\') escape=true
        else if(ch==='"') quote=!quote
        else if(!quote) {
          if(ch==='{') depth++
          if(ch==='}' && --depth===0) {
            const item=JSON.parse(buffer+text.slice(begin,i+1))
            if(state==='wrapped' && Array.isArray(item.conversations)) item.conversations.forEach(report.add)
            else report.add(item)
            buffer=''
            state=state==='wrapped'?'done':'separator'
          }
        }
      } else if (!/\s/.test(ch)) {
        if(state==='start' && ch==='[') state='first'
        else if(['first','next','start'].includes(state) && ch==='{') {
          begin=i
          state=state==='start'?'wrapped':'object'
          depth=1
        } else if (state==='separator' && ch===',') state='next'
        else if (['first','separator'].includes(state) && ch===']') state='done'
        else throw Error(syntax)
      }
    }
    if(state==='object'||state==='wrapped') buffer+=text.slice(begin)
    if(buffer.length>128*1024*1024) throw Error('单段对话过大，请尝试使用分卷对话文件。')
  }
  for (;;) {
    const {value,done}=await reader.read()
    if (done) break
    total+=value.byteLength
    if (total>entry.plain) throw Error(unsupportedZip)
    if(entry.crc!==undefined) for(let i=0;i<value.length;i++) crc=table[(crc^value[i])&255]^(crc>>>8)
    parse(decode.decode(value,{stream:true}))
    progress(total)
  }
  parse(decode.decode())
  if(state!=='done') throw Error(syntax)
  if(total!==entry.plain || (entry.crc!==undefined && ((~crc)>>>0)!==entry.crc)) throw Error(unsupportedZip)
}

async function walkFiles(files,report,notify){
  const entries=[]
  for(const file of files){
    if(/\.zip$/i.test(file.name)){
      for(const entry of await archives(file))entries.push(entry)
    }else if(/\.json$/i.test(file.name)){
      entries.push({file,plain:file.size})
    }else throw Error('请选择 ChatGPT 官方导出的 ZIP 或 JSON 文件。')
  }
  const size=entries.reduce((sum,e)=>sum+e.plain,0)
  let offset=0,last=-1
  for(const entry of entries){
    await readEntry(entry,report,value=>{
      const progress=Math.floor((offset+value)*100/size)
      if(last!==progress)notify(progress)
      last=progress
    })
    offset+=entry.plain
  }
}
function importError(err){
  if(err instanceof SyntaxError)return '对话 JSON 无法解析，请使用原始导出文件。'
  if(err instanceof RangeError||err instanceof TypeError)return unsupportedZip
  return err.message
}
self.onmessage=async ({data:files})=>{
  try {
    const report=makeReport()
    await walkFiles(files,report,progress=>self.postMessage({progress}))
    self.postMessage({result:report.finish()})
  } catch(err) {
    self.postMessage({error:importError(err)})
  }
}

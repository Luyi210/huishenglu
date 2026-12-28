// Desktop-only. Speech is synthesized offline by the bundled Kokoro worker or a system voice.
// Text travels over IPC or stdin, never as a command, filename or script.
import {execFile,fork} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'

const mac=process.platform==='darwin'
const env={}
for(const name of ['HOME','TMPDIR','LANG','LC_ALL','SYSTEMROOT','WINDIR','TEMP','TMP','LOCALAPPDATA','APPDATA','USERPROFILE']){
  if(process.env[name])env[name]=process.env[name]
}
const exe=mac?'/usr/bin/say':join(env.SYSTEMROOT||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
const maxAudio=4*1024*1024
const windowsVoice=`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = [System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
  $voice = $synth.GetInstalledVoices() | Where-Object {
    $_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'zh-CN' -and $_.VoiceInfo.Name -like 'Microsoft *'
  } | Select-Object -First 1
  if (!$voice) { exit 2 }
  $synth.SelectVoice($voice.VoiceInfo.Name)
  if ($synth.Voice.Name -ne $voice.VoiceInfo.Name) { exit 2 }
  $line = [IO.StreamReader]::new([Console]::OpenStandardInput(),[Text.Encoding]::UTF8).ReadToEnd()
  if (!$line) { exit 0 }
  $stream = [IO.MemoryStream]::new()
  $synth.SetOutputToWaveStream($stream)
  $synth.Speak($line)
  $synth.SetOutputToNull()
  $bytes = $stream.ToArray()
  [Console]::OpenStandardOutput().Write($bytes,0,$bytes.Length)
} finally { $synth.Dispose() }
`

function runSpeech(args,line,signal){
  return new Promise((resolve,reject)=>{
    const options={env,signal,encoding:'buffer',windowsHide:true,killSignal:'SIGKILL',
      timeout:line?16000:4500,maxBuffer:maxAudio}
    const command=mac?args:['-NoLogo','-NoProfile','-NonInteractive','-Command',windowsVoice]
    const child=execFile(exe,command,options,(error,out)=>{
      process.off('exit',terminate)
      error?reject(new Error('No local voice')):resolve(out)
    })
    function terminate(){child.kill('SIGKILL')}
    process.once('exit',terminate)
    child.stdin?.on('error',terminate)
    child.stdin?.end(line,'utf8')
  })
}

async function synthesize(line,signal){
  if(!mac)return runSpeech([],line,signal)
  // say needs a seekable WAV. Keep only this one utterance in a private directory.
  const dir=mkdtempSync(join(tmpdir(),'echo-say-')),path=join(dir,'voice.wav')
  const cleanup=()=>rmSync(dir,{recursive:true,force:true})
  process.once('exit',cleanup)
  try{
    await runSpeech(['-v','Tingting','--file-format=WAVE','--data-format=LEI16@22050','-o',path],line+'\n',signal)
    if(statSync(path).size>maxAudio)throw new Error('Too long')
    return readFileSync(path)
  }finally{
    process.off('exit',cleanup)
    cleanup()
  }
}

// Some system voices exit successfully with only a WAV header. Verify PCM and signal.
function audible(wav){
  if(wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')return false
  let pcm=false
  for(let offset=12;offset+8<=wav.length;){
    const kind=wav.toString('ascii',offset,offset+4),size=wav.readUInt32LE(offset+4)
    const start=offset+8,end=start+size
    if(end>wav.length)return false
    if(kind==='fmt '&&size>=16)pcm=wav.readUInt16LE(start)===1&&wav.readUInt16LE(start+14)===16
    if(kind==='data'&&pcm&&size>=2048){
      for(let i=start;i+1<end;i+=2)if(Math.abs(wav.readInt16LE(i))>128)return true
    }
    offset=end+(size%2)
  }
  return false
}

const speakers=[98,81,89,77,63,86,3,12,32,48]
const workerFile=fileURLToPath(new URL('./voice-worker.mjs',import.meta.url))
const speechRoot=fileURLToPath(new URL('./speech/',import.meta.url))
const nativeRoot=join(speechRoot,'node_modules','sherpa-onnx-'+(mac?'darwin':'win')+'-'+process.arch)

function bundledSpeech(){
  const files=['model.int8.onnx','tokens.txt','voices.bin','lexicon-zh.txt','lexicon-us-en.txt','number-zh.fst']
  return existsSync(workerFile)&&files.every(name=>existsSync(join(speechRoot,'model',name)))&&
    existsSync(join(speechRoot,'node_modules','sherpa-onnx-node','package.json'))&&
    existsSync(join(nativeRoot,'sherpa-onnx.node'))
}

// Keep a single model warm while exporting a film. Killing the child also interrupts
// synchronous native inference; a canceled preview never queues ahead of the next one.
function neuralSpeech(){
  let child=null,idle
  function dispose(){
    clearTimeout(idle)
    process.off('exit',dispose)
    if(child)child.kill('SIGKILL')
    child=null
  }
  function start(){
    const current=fork(workerFile,[],{
      cwd:speechRoot,execPath:process.execPath,execArgv:[],windowsHide:true,
      // Resolve ONNX Runtime's companion DLLs without inheriting a user PATH.
      env:mac?env:{...env,PATH:nativeRoot},
      stdio:['ignore','ignore','ignore','ipc'],serialization:'advanced'
    })
    process.once('exit',dispose)
    current.on('error',()=>{if(child===current)dispose()})
    current.once('exit',()=>{if(child===current)dispose()})
    return current
  }
  function render(line,speaker,signal){
    signal.throwIfAborted()
    clearTimeout(idle)
    const current=child??=start()
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(failed,90000)
      function release(){
        clearTimeout(timer)
        signal.removeEventListener('abort',failed)
        current.off('exit',failed)
        current.off('error',failed)
        current.off('message',receive)
      }
      function failed(){
        release()
        if(child===current)dispose()
        reject(new Error('Offline synthesis unavailable'))
      }
      function receive(wav){
        if(!Buffer.isBuffer(wav)||wav.length>maxAudio||!audible(wav))return failed()
        release()
        idle=setTimeout(dispose,45000).unref()
        resolve(wav)
      }
      signal.addEventListener('abort',failed,{once:true})
      current.once('message',receive)
      current.once('exit',failed)
      current.once('error',failed)
      try{current.send({line,speaker})}catch{failed()}
    })
  }
  return {render,dispose}
}

export async function localVoice(){
  if(!mac&&process.platform!=='win32')return null
  const neural=bundledSpeech()
  let system=false
  try{
    const voices=await runSpeech(['-v','?'],'')
    system=!mac||/^Tingting\s+zh[_-]CN\b/m.test(voices.toString())
  }catch{}
  if(!system&&!neural)return null
  const worker=neural&&neuralSpeech()
  let busy=false
  async function voiceRequest(req,res,end){
    let bytes=0
    const chunks=[]
    for await(const chunk of req){
      bytes+=chunk.length
      if(bytes>1024)return end(413,{error:'一句旁白请控制在 90 字以内。'})
      chunks.push(chunk)
    }
    let body
    try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{}
    const {text,speaker=neural?81:'system'}=body||{}
    if(typeof text!=='string'||!text.trim()||[...text].length>90)return end(400,{error:'请提供 1 至 90 字的旁白。'})
    if(speaker!=='system'&&!speakers.includes(speaker))return end(400,{error:'请从列表中选择音色。'})
    if(speaker==='system'?!system:!neural)return end(503,{error:'所选音色不可用，请换一个音色。'})
    // Disable macOS embedded speech commands such as [[rate …]].
    const line=text.replace(/[\x00-\x1f\x7f\[\]]/g,' ').trim()
    if(!/[\p{L}\p{N}]/u.test(line))return end(400,{error:'请提供可朗读的文字。'})
    if(res.destroyed)return
    if(busy)return end(429,{error:'请等待上一句旁白完成。'})
    busy=true
    const stop=new AbortController()
    const cancel=()=>stop.abort()
    res.once('close',cancel)
    try{
      const wav=speaker==='system'?await synthesize(line,stop.signal):await worker.render(line,speaker,stop.signal)
      if(!audible(wav))throw new Error('Silent WAV')
      if(res.destroyed)return
      res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length})
      res.end(wav)
    }catch{
      if(!res.destroyed){
        const error=speaker==='system'?'本机中文朗读不可用，请检查系统离线中文语音包。':
          '离线配音未完成，请缩短旁白'+(system?'或改用系统朗读。':'或关闭中文旁白。')
        end(503,{error})
      }
    }finally{
      res.off('close',cancel)
      busy=false
    }
  }
  return Object.assign(voiceRequest,{neural,system,dispose:()=>worker&&worker.dispose()})
}

// Native-only. No model, browser SpeechSynthesis or downloaded voice fallback.
// User text is plain UTF-8 on stdin. It never becomes a command or a script.
import {execFile} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {join} from 'node:path'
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

export async function localVoice(){
  if(!mac&&process.platform!=='win32')return null
  try{
    const voices=await runSpeech(['-v','?'],'')
    if(mac&&!/^Tingting\s+zh[_-]CN\b/m.test(voices.toString()))return null
  }catch{return null}

  let busy=false
  return async function voiceRequest(req,res,end){
    let bytes=0
    const chunks=[]
    for await(const chunk of req){
      bytes+=chunk.length
      if(bytes>1024)return end(413,{error:'一句旁白请控制在 90 字以内。'})
      chunks.push(chunk)
    }
    let text
    try{text=JSON.parse(Buffer.concat(chunks).toString('utf8'))?.text}catch{}
    if(typeof text!=='string'||!text.trim()||[...text].length>90)return end(400,{error:'请提供 1 至 90 字的旁白。'})
    // Disable macOS embedded speech commands such as [[rate …]].
    const line=text.replace(/[\x00-\x1f\x7f\[\]]/g,' ').trim()
    if(!line)return end(400,{error:'请提供可朗读的文字。'})
    if(res.destroyed)return
    if(busy)return end(429,{error:'请等待上一句旁白完成。'})
    busy=true
    const stop=new AbortController()
    res.once('close',()=>stop.abort())
    try{
      const wav=await synthesize(line,stop.signal)
      if(!audible(wav))throw new Error('Silent WAV')
      if(res.destroyed)return
      res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length})
      res.end(wav)
    }catch{
      if(!res.destroyed)end(503,{error:'本机中文朗读不可用，请检查系统离线中文语音包。'})
    }finally{busy=false}
  }
}

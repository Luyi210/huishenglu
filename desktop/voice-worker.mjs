// Launched with the speech directory as cwd. Relative model paths also work
// on versions of the native Windows library that expect narrow file names.
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {OfflineTts}=require('./speech/node_modules/sherpa-onnx-node')
const engine=new OfflineTts({
  model:{
    kokoro:{
      model:'model/model.int8.onnx',voices:'model/voices.bin',tokens:'model/tokens.txt',
      lexicon:'model/lexicon-zh.txt,model/lexicon-us-en.txt'
    },
    provider:'cpu',numThreads:3
  },
  maxNumSentences:1,silenceScale:.32,ruleFsts:'model/number-zh.fst'
})
if(engine.numSpeakers!==103||engine.sampleRate!==24000)throw new Error('Unexpected voice pack')

function wave(samples){
  if(!samples.length||samples.length>24000*85)throw new Error('Unexpected audio duration')
  const bytes=samples.length*2
  const wav=Buffer.alloc(44+bytes)
  wav.write('RIFF',0)
  wav.writeUInt32LE(bytes+36,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(24000,24)
  wav.writeUInt32LE(48000,28)
  wav.writeUInt16LE(2,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(bytes,40)
  for(let i=0;i<samples.length;i++){
    const sample=Math.max(-1,Math.min(1,samples[i]))
    wav.writeInt16LE(Math.round(sample*32767),44+i*2)
  }
  return wav
}

// Keep only the most recent scenes in this short-lived process. No audio files,
// filenames containing dialogue, or transcripts are written to the file system.
const cache=new Map()
process.on('disconnect',()=>process.exit(0))
process.on('message',({line,speaker})=>{
  const text=line.normalize('NFKC')
    .replace(/\b(?:19|20)\d{2}(?=\s*年)/g,year=>year.replace(/\d/g,d=>'零一二三四五六七八九'[d]))
    .replace(/codex/gi,' codex ')
    .replace(/chatgpt/gi,' chat G P T ')
    .replace(/\b(gpt|ai)\b/gi,word=>' '+word.toUpperCase().split('').join(' ')+' ')
    .replace(/\s+/g,' ').trim()
  const key=speaker+' '+text
  if(!cache.has(key)){
    const result=engine.generate({text,sid:speaker,speed:1.08})
    if(result.sampleRate!==24000)throw new Error('Unexpected sample rate')
    if(cache.size>=10)cache.delete(cache.keys().next().value)
    cache.set(key,wave(result.samples))
  }
  process.send(cache.get(key))
})

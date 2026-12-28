// Optional installed module path tests the real app after packaging, including
// extraction paths with spaces and CJK characters. No chat files or network.
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {pathToFileURL} from 'node:url'
import {setImmediate as next} from 'node:timers/promises'

const modulePath=process.argv.slice(2).find(s=>!s.startsWith('--'))
const {localVoice}=await import(modulePath?pathToFileURL(modulePath):'../desktop/voice.mjs')
const handler=await localVoice()
if(process.argv.includes('--required'))assert.equal(handler?.neural,true,'Bundled voice pack missing')

async function request(payload,response=new EventEmitter()){
  const req=[Buffer.from(JSON.stringify(payload))]
  const result={}
  response.writeHead=(status,headers)=>Object.assign(result,{status,headers})
  response.end=wav=>{result.wav=wav}
  await handler(req,response,(status,body)=>Object.assign(result,{status,body}))
  return result
}

function sound({status,headers,wav}){
  assert.equal(status,200)
  assert.equal(headers['Content-Length'],wav.length)
  assert.equal(headers['Content-Type'],'audio/wav')
  assert.equal(wav.toString('ascii',0,4),'RIFF')
  assert.equal(wav.toString('ascii',8,12),'WAVE')
  assert.equal(wav.readUInt32LE(24),24000)
  assert.equal(wav.readUInt32LE(40),wav.length-44)
  assert.ok(wav.length>5000)
  const pcm=new Int16Array(wav.buffer,wav.byteOffset+44,(wav.length-44)/2)
  assert.ok(pcm.some(n=>Math.abs(n)>200))
  return wav
}

try{
  if(handler){
    assert.equal(typeof handler.system,'boolean')
    assert.equal(typeof handler.neural,'boolean')
    for(const speaker of [null,'81',109,0,1.5,{},'../worker.mjs']){
      assert.equal((await request({speaker,text:'测试'})).status,400)
    }
    for(const text of [null,[],{},'', '\u0000[]', '🎵…','春'.repeat(91)]){
      assert.equal((await request({text})).status,400)
    }
    assert.equal((await request({text:'水'.repeat(360)})).status,413)
  }
  if(handler?.neural){
    const response=new EventEmitter()
    const pending=request({text:'这次试听会中止。'},response)
    await next()
    assert.equal((await request({text:'正在忙。'})).status,429)
    response.destroyed=true
    response.emit('close')
    assert.deepEqual(await pending,{})
    const text='图二，留一个空位。'
    const defaultWave=sound(await request({text}))
    assert.ok(defaultWave.equals(sound(await request({text,speaker:81}))))
    const alternate=sound(await request({text,speaker:98}))
    assert.ok(!defaultWave.equals(alternate))
    if(process.argv.includes('--all')){
      const samples=[defaultWave,alternate]
      for(const speaker of [89,77,63,86,3,12,32,48]){
        const wav=sound(await request({text,speaker}))
        assert.ok(samples.every(prev=>!prev.equals(wav)))
        samples.push(wav)
      }
      const words=sound(await request({text:'2026年，简谐运动，Codex，39次，147段。'}))
      assert.ok(words.length>48000*4)
    }
    console.log('PASS offline Kokoro: WAV, different voices, default, reuse, abort, busy, restart and validation')
  }else console.log('SKIP neural audio, use --required to enforce a packaged model')
}finally{
  handler?.dispose()
}

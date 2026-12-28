// Real offline rendering, including the packaged piano bank. No web server.
'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined})
  try{
    const page=await browser.newPage({offline:true})
    for(const filename of ['piano-bank.js','cinema-audio.js']){
      await page.addScriptTag({path:path.resolve(__dirname,'..','desktop',filename)})
    }
    const themes=['youth','healing','drive','growth','memory','piano','pixel','mute']
    const fingerprints=new Set()
    for(const seconds of [30,45,60,90]){
      for(const style of themes){
        const stats=await page.evaluate(async({seconds,style,sample})=>{
          const sr=48000,length=seconds*sr
          const ctx=new OfflineAudioContext(2,length,sr)
          const samples=await cinemaPrepareScore(ctx,style)
          const dispose=cinemaScore(ctx,ctx.destination,style,seconds,0)
          const track=await ctx.startRendering()
          dispose()
          let peak=0,energy=0,tail=0,sig=0
          const pcm=sample?new Int16Array(length):null
          for(const ch of [0,1]){
            const a=track.getChannelData(ch)
            for(let i=0;i<length;i++){
              const v=a[i]
              peak=Math.max(peak,Math.abs(v))
              energy+=v*v
              if(i>length-.02*sr)tail=Math.max(tail,Math.abs(v))
              if(i%271===0)sig+=v
              if(pcm)pcm[i]+=Math.round(v*16383)
            }
          }
          let excerpt=''
          if(pcm){
            const bytes=new Uint8Array(pcm.buffer)
            for(let i=0;i<bytes.length;i+=8192)excerpt+=String.fromCharCode(...bytes.subarray(i,i+8192))
          }
          return {peak,rms:Math.sqrt(energy/(2*length)),tail,sig,count:samples.length,excerpt:btoa(excerpt)}
        },{seconds,style,sample:Boolean(seconds===30&&process.env.SCORE_SAMPLES)})
        if(stats.excerpt)fs.writeFileSync(path.join(process.env.SCORE_SAMPLES,style+'.pcm'),Buffer.from(stats.excerpt,'base64'))
        const {rms,peak,tail,sig,count}=stats
        console.log(style,seconds,'RMS',rms.toFixed(3),'peak',peak.toFixed(3))
        assert.equal(count,style==='mute'||style==='pixel'?0:18)
        assert.equal(tail,0)
        if(style==='mute'){assert.equal(peak,0);continue}
        assert.ok(Number.isFinite(peak)&&peak<1,style+' clipped')
        assert.ok(rms>.018&&rms<.25,style+' level out of range')
        assert.ok(!fingerprints.has(sig),style+' duplicated another arrangement')
        fingerprints.add(sig)
      }
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})

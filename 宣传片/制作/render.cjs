'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')
const {spawn} = require('node:child_process')
const {once} = require('node:events')
const {project,run} = require('./project.cjs')

async function render(role,scene,seconds,times) {
  const {src,work,docs} = project(role)
  const mode = process.argv[2] || 'preview'
  if (!['preview','film'].includes(mode)) throw Error('参数可选 preview 或 film')
  const file = name => work(path.join('素材',name))
  const load = key => JSON.parse(fs.readFileSync(file(key+'.json'),'utf8'))
  if (!fs.existsSync(file('art.json'))) throw Error('先运行同目录下的 capture.cjs')
  const data = {art:load('art'),data:load('data'),tree:load('tree')}
  const images = ['home','drop','library','book'].map(key=>[key,file(key+'.png')])
  images.push(['poster',fs.existsSync(work(role+'.png'))?work(role+'.png'):docs('png')])
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,
    args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080},timezoneId:'Asia/Shanghai'})
    await page.route('**/*',route=>route.abort())
    await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body style="margin:0"><canvas width="1920" height="1080"></canvas></body></html>')
    for (const script of ['film.js',scene]) await page.addScriptTag({path:path.join(src,script)})
    for (const [key,image] of images) {
      const url = 'data:image/png;base64,'+fs.readFileSync(image).toString('base64')
      await page.evaluate(([k,img])=>loadImg(k,img),[key,url])
    }
    await page.evaluate(d=>initFilm(d),data)
    const frame = async (time,kind='jpeg')=>Buffer.from(await page.evaluate(([t,format])=>{
      if(t===-1) titleCard()
      else drawFilm(t)
      return document.querySelector('canvas').toDataURL('image/'+format,.976).split(',')[1]
    },[time,kind]),'base64')
    if (mode==='preview') {
      if (process.argv.length>3) times=process.argv.slice(3).map(Number)
      fs.mkdirSync(work('检查'),{recursive:true})
      for (const time of times) {
        if (!Number.isFinite(time) || time>=seconds || (time<0&&time!==-1)) throw Error('无效时间 '+time)
        const name=time===-1?'cover':String(Math.round(time*100)).padStart(4,'0')
        fs.writeFileSync(work('检查/'+name+'.png'),await frame(time,'png'))
      }
      console.log(role,'preview',times.join(' · '))
      return
    }
    const audio=work('score.wav')
    if (!fs.existsSync(audio)) throw Error('先运行同目录下的 score.py')
    const fps=30, output=work(role+'.mp4')
    const child=spawn('ffmpeg',[
      '-hide_banner','-loglevel','error','-y','-f','image2pipe','-codec:v','mjpeg','-framerate',String(fps),
      '-i','-','-i',audio,'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v','libx264','-preset','fast','-crf','15','-movflags','+faststart',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-threads','6','-c:a','aac','-b:a','192k',output
    ],{stdio:['pipe','ignore','inherit']})
    try {
      await once(child,'spawn')
      const closed=once(child,'close')
      for (let i=0; i<seconds*fps; i++) {
        const buf=await frame(i/fps)
        if (child.exitCode!==null) throw Error('ffmpeg stopped: '+child.exitCode)
        if (!child.stdin.write(buf)) await once(child.stdin,'drain')
        if (i%90===0) console.log('Rendered',i,'of',seconds*fps)
      }
      child.stdin.end()
      const [code]=await closed
      if (code!==0) throw Error('ffmpeg status '+code)
      console.log(output)
    } finally {
      if (child.exitCode===null) child.kill()
    }
  } finally { await browser.close() }
}
if (require.main===module) run(()=>render('game','sky.js',40,[0,2.6,5.85,8.6,9.35,11.25,14,17.8,21.9,25.4,29.2,33.1,38.6]))
module.exports = render

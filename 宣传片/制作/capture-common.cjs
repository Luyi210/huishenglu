'use strict'
const {chromium} = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')
const {spawn} = require('node:child_process')
const {once} = require('node:events')
const assert = require('node:assert/strict')
const {project} = require('./project.cjs')
const QR = require('qrcode-terminal/vendor/QRCode')
const qr = new QR(-1,require('qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel').M)
qr.addData('https://luyi210.github.io/huishenglu/')
qr.make()

// Use the built desktop reader or a Mac bundle. No personal account or chat input.
module.exports = async function capture(role,{title,heading,story}) {
 const {root,work,sample} = project(role)
 const {blob,chats,state} = await sample()
 const out = work('素材')
 const bundle = process.env.ECHO_MAC_APP && path.resolve(process.env.ECHO_MAC_APP,'Contents')
 const node = bundle ? path.join(bundle,'Helpers/node') : process.execPath
 const server = bundle ? path.join(bundle,'Resources/ai/share-server.mjs') : path.join(root,'ai/share-server.mjs')
 if (!bundle && !fs.existsSync(path.join(root,'desktop/年度故事.html'))) {
   throw Error('先在仓库根目录运行 node annual/build.mjs --desktop')
 }
 for (const file of [node,server]) fs.accessSync(file)
 fs.mkdirSync(out,{recursive:true})
 const home = fs.mkdtempSync(path.join(os.tmpdir(),'echo-promo-'))
 const child = spawn(node,[server],{
   env:{HOME:home,USERPROFILE:home,APPDATA:home,LOCALAPPDATA:home,PATH:process.env.PATH,
     SystemRoot:process.env.SystemRoot,TEMP:home,TMP:home,ECHO_NATIVE:'1'},
   stdio:['pipe','pipe','inherit']
 })
 let browser
 try {
   const first = await Promise.race([
     once(child.stdout,'data').then(([chunk])=>chunk.toString().trim()),
     once(child,'close').then(([code])=>{throw Error('桌面服务启动失败 '+code)})
   ])
   assert.match(first,/^ECHO_READY http:\/\/127\.0\.0\.1:\d+\/chatgpt$/)
   const url = first.split(' ')[1]
   const origin=new URL(url).origin
   browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
   const page=await browser.newPage({viewport:{width:1260,height:844},deviceScaleFactor:1.8,timezoneId:'Asia/Shanghai',reducedMotion:'reduce',acceptDownloads:true})
   const errs=[]
   page.on('pageerror',error=>errs.push(error.message))
   await page.route('**/*',r=>{
     if(r.request().url().startsWith(origin+'/'))return r.continue()
     errs.push(r.request().url().split('?')[0].slice(0,62));return r.abort()
   })
   page.setDefaultTimeout(10000)
   await page.goto(url)
   const shot=async file=>{await page.waitForTimeout(250);await page.screenshot({path:out+'/'+file+'.png',animations:'disabled'})}
   const artwork=await page.evaluate(()=>({cover:cover(),sun:sun(0,0,100),stamp:stamp(0,0,1,0),plane:plane(0,0,1,0),seal:seal(0,0,1),mark:document.getElementById('mark').innerHTML}))
   fs.writeFileSync(out+'/art.json',JSON.stringify({...artwork,qr:qr.modules}))
   await shot('home')
   const drop=await page.evaluateHandle(({data,name})=>{
     const bin=Uint8Array.from(atob(data),x=>x.charCodeAt(0)), dt=new DataTransfer()
     dt.items.add(new File([bin],name,{type:'application/zip'}))
     return dt
   },{data:blob.toString('base64'),name:role+'.zip'})
   await page.dispatchEvent('#home','dragover',{dataTransfer:drop})
   await page.waitForSelector('#drop')
   await shot('drop')
   await page.dispatchEvent('#home','drop',{dataTransfer:drop})
   await page.waitForSelector('#deskStory')
   await shot('library')
   const data=await page.evaluate(()=> {
     const {chats,total,days,calendar,hours,first,last,streak,practice,frames,replies,year,longest}=current()
     return {isDemo,chats,total,days,calendar,hours,first,last,streak,practice,frames,replies,year,topics:current().topics.map(x=>x.name),sections:scenes.map(x=>x[0]),longest:longest.count}
   })
   const users=chats.flatMap((c,i)=>Object.values(c.mapping).map(x=>x.message).filter(x=>x?.author?.role==='user').map(x=>({text:x.content.parts[0],d:new Date((x.create_time+28800)*1000).toISOString().slice(0,10),i:i+1}))).sort((a,b)=>a.d.localeCompare(b.d))
   assert.equal(data.isDemo,false);assert.equal(data.year,2026);assert.equal(data.total,users.length);assert.equal(data.chats,chats.length)
   assert.equal(data.days,new Set(users.map(u=>u.d)).size)
   story(data,users)
   assert.ok(data.story.every(Boolean))
   console.log(role, 'imported', data.chats, 'chats and', data.total, 'user turns')
   fs.writeFileSync(out+'/data.json',JSON.stringify(data,null,2))
   await page.click('[data-report=poster]')
   const [poster]=await Promise.all([page.waitForEvent('download'),page.click('#downloadPoster')])
   await poster.saveAs(work(role+'.png'))
   await page.click('#dismiss')
   // Only prewritten fictional analysis enters the reader.
   assert.equal(state.result.counts.user,data.total)
   assert.equal(state.result.counts.chats,data.chats)
   assert.equal(state.result.growth.skills.length,6)
   await page.setViewportSize({width:1260,height:1020})
   await page.evaluate(s=>showCollection(s,'tree'),state)
   await page.waitForTimeout(250)
   await page.click('#modal [data-skill="1"]')
   await page.locator('#modal').screenshot({path:out+'/book.png',animations:'disabled'})
   await page.click('#modal [data-skill="0"]')
   fs.writeFileSync(out+'/tree.json',JSON.stringify(await tree(page,'#partBody')))
   await page.click('#saveCollection')
   await page.check('#includeEvidence')
   const [book]=await Promise.all([page.waitForEvent('download'),page.click('#saveFile')])
   const filename=work(role+'.html')
   await book.saveAs(filename)
   let html=fs.readFileSync(filename,'utf8')
   assert.equal((html.match(/<section id=/g)||[]).length,6)
   assert.ok(html.includes(heading))
   assert.ok(!html.includes('localhost')&&!html.includes('127.0.0.1'))
   // Label this supplemental editorial reading separately from any in-app account run.
   html=html.replace('<h1>2026 年的对话</h1>','<h1>'+title+'</h1>').replace(/<small>虚构记录[^<]+<\/small>/,'<small>虚构记录 · 预写的示例解读，未连接个人账号</small>').replace('回声录　·　私人报告','回声录　·　示例报告').replace('回声录 · 私人报告','回声录 · '+title+'（虚构）').replace('附有原话，请勿公开。','文中引语均来自本次虚构记录。')
   html=html.replace('</style>\n    <main>','@media(max-width:560px){body{font-size:16px}h1{font-size:28px}nav{gap:10px 20px}figure{margin-inline:0}li{grid-template-columns:60px 1fr 72px;font-size:14px;gap:7px}}</style>\n    <main>')
   fs.writeFileSync(filename,html)
   console.log('SAVED HTML',html.length)
   assert.deepEqual(errs,[]); console.log('No external requests or page errors')
 } finally {
   child.stdin.end()
   if (child.exitCode===null && child.signalCode===null) await once(child,'close')
   fs.rmSync(home,{recursive:true,force:true})
   await browser?.close()
 }
}
function tree(page,base){
 return page.evaluate(base=>{
   const root=document.querySelector(base+' .skillTree')
   return {svg:root.querySelector('svg').outerHTML,tags:[...root.querySelectorAll('button')].map(b=>[b.textContent,parseFloat(b.style.left)*7.4,parseFloat(b.style.top)*6.52,parseFloat(b.style.getPropertyValue('--tilt'))])}
 },base)
}

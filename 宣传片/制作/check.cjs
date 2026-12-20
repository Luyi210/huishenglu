'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const {project,run} = require('./project.cjs')

async function check(role) {
  const {work,docs,sample} = project(role)
  const {chats,state} = await sample()
  const raw = chats.map(c=>Object.values(c.mapping).map(x=>x.message)
    .filter(m=>m?.author.role==='user')
    .map(m=>[m.content.parts[0],new Date((m.create_time+28800)*1000).toISOString().slice(0,10)]))
  const total = raw.flat().length
  assert.equal(total,state.result.counts.user)
  console.log(role,'OK',chats.length,'chats,',total,'user turns, 6 skills')
  if (process.argv.includes('--data-only')) return

  const captured = process.argv.includes('--captured')
  const file = captured ? work(role+'.html') : docs('html')
  if (captured) {
    const stats = JSON.parse(fs.readFileSync(work('素材/data.json'),'utf8'))
    assert.equal(stats.total,total)
    assert.equal(Object.values(stats.calendar).reduce((a,b)=>a+b,0),stats.total)
    assert.equal(stats.frames.reduce((a,b)=>a+b.total,0),stats.total)
    assert.equal(stats.days,Object.keys(stats.calendar).length)
  }
  const browser = await require('playwright').chromium.launch({executablePath:process.env.CHROME_PATH})
  try {
    const page = await browser.newPage()
    const bad = []
    page.on('pageerror',e=>bad.push(e.message))
    await page.route('**/*',r=>{
      if (r.request().url().startsWith('file:')) return r.continue()
      bad.push('Unexpected network request')
      return r.abort()
    })
    await page.goto(pathToFileURL(file).href)
    for (const w of [320,390,1024]) {
      await page.setViewportSize({width:w,height:844})
      const result = await page.evaluate(()=>({
        width:document.documentElement.scrollWidth,
        anchors:[...document.querySelectorAll('nav a')].filter(a=>document.getElementById(a.hash.substring(1))).length
      }))
      assert.equal(result.width,w)
      assert.equal(result.anchors,6)
    }
    const refs = await page.$$eval('blockquote',blocks=>blocks.map(b=>[b.firstChild.textContent,b.querySelector('small').innerText]))
    assert(refs.length>0)
    for (const [line,source] of refs) {
      const matches = source.match(/^([\d-]+)\s*·\s*对话\s*(\d+)/)
      assert(matches)
      assert(raw[Number(matches[2])-1].some(([m,d])=>m===line&&d===matches[1]))
    }
    assert.deepEqual(bad,[])
    console.log(role,'OK',refs.length,'quotes matched ZIP, 6 chapters at 320/390/1024px')
  } finally { await browser.close() }
}
if (require.main===module) run(()=>check('game'))
module.exports = check

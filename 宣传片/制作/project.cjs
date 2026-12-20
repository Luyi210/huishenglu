'use strict'
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')

// Keep released inputs read-only. Both films use the same layout from any cwd.
const root = path.resolve(__dirname, '../..')
function project(role) {
  assert(['game','teacher'].includes(role))
  const src = role === 'game' ? __dirname : path.join(root,'宣传片/物理老师版/制作')
  const base = path.resolve(process.env.ECHO_PROMO_OUT || path.join(root,'宣传片/输出'))
  const dest = path.join(base,role)
  const work = name => path.join(dest,name)
  const docs = ext => path.join(root,'docs/stories',role+'.'+ext)

  async function sample() {
    const JSZip = require('jszip')
    const blob = fs.readFileSync(docs('zip'))
    const zip = await JSZip.loadAsync(blob,{checkCRC32:true})
    const raw = await zip.file('conversations.json').async('string')
    if (process.argv.includes('--generated')) {
      const generated = fs.readFileSync(work(role+'.zip'))
      const repeat = await JSZip.loadAsync(generated,{checkCRC32:true})
      const copy = await repeat.file('conversations.json').async('string')
      assert(copy === raw,'生成的 conversations.json 与发布示例不同')
    }
    const chats = JSON.parse(raw)
    const state = require(path.join(src,'book.cjs'))(chats)
    assert.equal(state.result.counts.chats,chats.length)
    assert.equal(state.result.growth.skills.length,6)
    return {blob,chats,state}
  }
  return {role,root,src,dest,work,docs,sample}
}

function run(main) {
  main().catch(error=>{console.error(error); process.exitCode=1})
}
module.exports = {project,run}

'use strict'
const assert = require('node:assert/strict')
const {run} = require('./project.cjs')
const capture = require('./capture-common.cjs')

run(()=>capture('game',{
  title:'云端邮差 · 我的游戏开发年报',
  heading:'跳跃手感',
  story(data,users) {
    assert.equal(data.first.text,'我想做个游戏，踩着云去送信。')
    assert.equal(data.last.text,'朋友刚玩完，问我第二关呢？')
    data.story=['我想做个游戏，踩着云去送信。','明明按了跳，怎么又掉下去了？','我把教程删了，换成三枚金币。','朋友刚玩完，问我第二关呢？','我试了下，走出平台后留六帧，手感好多了。'].map(q=>users.find(u=>u.text.includes(q)))
  }
}))

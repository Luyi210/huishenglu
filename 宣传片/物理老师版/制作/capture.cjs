'use strict'
const assert = require('node:assert/strict')
const {run} = require('../../制作/project.cjs')
const capture = require('../../制作/capture-common.cjs')

run(()=>capture('teacher',{
  title:'物理老师 · 我的课堂年报',
  heading:'实验设计',
  story(data,users) {
    const script=["今天有个学生问我，重的摆球摆得更快吗？", "我差点就把答案告诉他们了。", "两根线一样长，同时放手，两个球几乎同步。", "我把教案里的结论擦掉了，换成一句：你打算怎么验证？", "下课铃响了，还有学生问我，老师，能换根短一点的线再试吗？"]
    assert.equal(data.first.text,script[0])
    assert.equal(data.last.text,script[4])
    data.story=script.map(q=>users.find(u=>u.text===q))
    assert.deepEqual(data.story.map(u=>u.d),['01-08','03-12','04-16','09-10','12-17'].map(s=>'2026-'+s))
    const thread=users.map(u=>u.text).join(' ')
    data.aug=users.find(u=>u.text==='我想先把64厘米那根线收起来，等他们自己提要换。')
    assert.equal(data.aug.d,'2026-08-10')
    assert.ok(thread.includes('十个来回，一个20.1秒，一个20.0秒。') && thread.includes('铝球20.0秒，钢球20.2秒'))
  }
}))

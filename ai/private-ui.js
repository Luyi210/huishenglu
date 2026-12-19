({
  intro(){return para(engine.provider==='openai'?'当前是 OpenAI API 模式。':'当前使用本机 Qwen。')},
  name(engine){return engine.provider==='openai'?'AI 云端版':'AI 本机版'},
  consent(engine){
    const cloud=engine.provider==='openai'
    return '<h3>'+txt(cloud?'云端 · OpenAI API':'本机 · Ollama')+'　'+txt(engine.model)+'</h3>'+
    para(cloud?'确认后，将所选范围的对话原文、日期、角色和阶段笔记分批发送到 OpenAI API，可能产生费用。请求设置 store=false，仍可能涉及服务方的数据保留。':'文本仅发给这台电脑上的模型。大文件可能耗时很久，请保留年报页面。')
  },
  action(engine,state){return engine.provider==='openai'?'同意发送并深读':state.progress?'继续本机深读':'开始本机深读'},
  async ask(engine,state,stage,rows,signal,retry){
    const r=await fetch('/analyze',{method:'POST',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json','X-Echo-Token':engine.token},body:JSON.stringify({stage,rows,retry,angle:state.angle}),signal})
    retry=false
    if(r.status===403)throw Error('本机服务已重启，请刷新页面并重新导入。')
    const data=await r.json()
    if(!r.ok)throw Error(data.error||'本批没有完成。')
    return data
  }
})

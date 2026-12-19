// This code also ships in the offline HTML, where it is inert.
const usePlan=engine?.provider==='chatgpt'
const usageLink='<a href="https://chatgpt.com/settings/usage" target="_blank" rel="noopener noreferrer">管理用量 ↗</a>'
let planInfo=null,choices=[],watchTimer=0,accountView=0
function planLabel(){
  return planInfo?.profiles.find(p=>p.key===planInfo.active)?.label||'尚未连接'
}
async function planAPI(op,data={},signal){
  const r=await fetch('/plan/'+op,{method:'POST',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/json','X-Echo-Token':engine.token},body:JSON.stringify(data),signal})
  if(r.status===403)throw Object.assign(Error('此标签页的连接已过期，请打开最新的年报页面再登录。'),{code:'stale'})
  const value=await r.json()
  if(!r.ok)throw Object.assign(Error(value.error||'未能完成此操作。'),{code:value.code})
  return value
}
function modelMenu(){
  return '<div class="accountLine">使用 ChatGPT 套餐　'+usageLink+'</div>'+small(planLabel())+
    '<label class="planField">分析模型<select id="planModel">'+choices.map(m=>'<option value="'+txt(m.slug)+'"'+(m.slug===engine.model?' selected':'')+'>'+txt(m.name)+'</option>').join('')+'</select></label>'
}
function bindModel(){
  if(el('planModel'))el('planModel').onchange=e=>engine.model=e.target.value
}
function showPlanAccount(action){
  clearTimeout(watchTimer)
  const view=++accountView
  const valid=()=>view===accountView&&modal.open&&!!el('planPanel')
  const draw=(title,body)=>{
    dialog(title,'<div id="planPanel">'+body+'</div>')
  }
  function problem(e){
    if(!valid())return
    const offline=e instanceof TypeError
    const alert=offline?(engine.native?'本机服务已断开。请先保存需要的报告，再退出并重新打开回声录。':'本机年报服务已断开。请在解压后的文件夹中双击“启动ChatGPT年报.command”（Mac）或“Start-ChatGPT.cmd”（Windows），使用新打开的页面。'):e.message
    draw(offline?'本机服务未连接':'连接需要检查','<p role="alert">'+txt(alert)+'</p>'+
      (e.code==='stale'?'<p><a href="/chatgpt" target="_blank" rel="noopener noreferrer">打开新年报页 ↗</a></p>':'')+
      (e.code==='limit'?'<div class="usageAlert">'+usageLink+'</div>':'')+
      '<div class="actions"><button class="primary" id="accountRetry">重新检查</button>'+
      (planInfo?.active?'<button id="accountExit">退出账号</button>':'')+'</div>')
    el('accountRetry').onclick=()=>showPlanAccount(action)
    attach('accountExit',signOut)
  }
  function connectionForm(info){
    const selected=info.active||info.profiles.at(-1)?.key
    draw('连接你的 ChatGPT',
      para('在 OpenAI 官方页面登录并授权。年报只会在你确认深读后，使用这个账号的套餐用量或你允许使用的点数。')+
      (info.message?'<p role="alert">'+txt(info.message)+'</p>':'')+
      (info.active&&!info.enabled?para('已登录，但未获准使用套餐。可以重新授权，也可以直接看普通年报。'):'')+
      (info.profiles.length?'<label class="planField">选择账号<select id="savedPlan">'+info.profiles.map(p=>'<option value="'+txt(p.key)+'"'+(p.key===selected?' selected':'')+'>'+txt(p.label)+'</option>').join('')+'<option value="">添加其他账号或工作区</option></select></label>':'')+
      '<button class="siwc" id="planBegin">Continue with ChatGPT</button>'+
      small('登录不会读取历史聊天。访问凭据只留在本机服务内存，刷新后需重新连接。此电脑保留设备标识、账号关联及掩码邮箱。')+
      (info.active?'<button id="accountExit" class="plain">退出账号</button>':''))
    el('planBegin').onclick=()=>{
      const profile=el('savedPlan')?.value||''
      // Open on the user gesture so a lengthy export stays intact in this tab.
      const pop=window.echoDesktopOpen?null:window.open('about:blank','_blank')
      if(pop)pop.opener=null
      draw('连接 ChatGPT',para('正在准备官方登录页面…'))
      planAPI('begin',{profile,consent:!!profile&&info.active===profile&&!info.enabled}).then(({url})=>{
        if(!valid()){pop?.close();return}
        if(new URL(url).origin!=='https://auth.openai.com')throw Error('登录地址异常，已停止。')
        if(window.echoDesktopOpen)window.echoDesktopOpen(url)
        else if(pop&&!pop.closed)pop.location.replace(url)
        waiting(url)
      }).catch(e=>{pop?.close();problem(e)})
    }
    attach('accountExit',signOut)
  }
  function waiting(url){
    draw('等待你在 OpenAI 授权',para(engine.native?'请在系统浏览器里完成登录和套餐授权，然后回到回声录。':'请在新标签页完成登录和套餐授权，然后回到这里。请保留此页。')+
      '<progress aria-label="等待登录"></progress>'+
      (url?'<p><a href="'+txt(url)+'" target="_blank" rel="noopener noreferrer">没有打开登录页？重新打开 ↗</a></p>':'')+
      '<button class="plain" id="cancelAuth">取消这次登录</button>')
    el('cancelAuth').onclick=async()=>{
      clearTimeout(watchTimer)
      try{await planAPI('cancel');if(valid())showPlanAccount(action)}catch(e){problem(e)}
    }
    watchTimer=setTimeout(()=>refresh(true),1250)
  }
  async function signOut(){
    if(reading){
      deepJob?.controller?.abort()
      deepJob=null
      if(el('deepBtn'))el('deepBtn').textContent='AI 深读 · '+(reading?.partial?'这些片段':'全部对话')
    }
    draw('正在退出',para('正在结束这个标签页的授权。'))
    try{
      const result=await planAPI('logout')
      planInfo=null;choices=[];engine.model=''
      el('useGPT').textContent=engine.native?'Continue with ChatGPT':'连接我的 ChatGPT'
      if(engine.native)refreshDesktop()
      if(!valid())return
      draw('已从本机退出',para(result.revoked?'已清除本次访问凭据。以后可以使用同一个账号重新登录。':'已清除本机凭据，未能确认远端撤销。请到 ChatGPT 设置检查应用授权。')+
        '<button class="primary" id="reconnect">连接账号</button>')
      el('reconnect').onclick=()=>showPlanAccount(action)
    }catch(e){problem(e)}
  }
  function connected(){
    if(engine.native){
      refreshDesktop()
      if(action)return action()
    }
    draw(reading?'确认分析账号':engine.native?'导入对话，生成整本年报':'导入对话，生成手记',modelMenu()+
      para(reading?'只分析你已提供的内容。下一步核对阅读范围和预计用量。':engine.native?'导入 ZIP 或 JSON 后，先在本机统计。确认用量后一次生成六部分深读。':'登录不会读取历史聊天。请导入官方 ZIP 或 JSON。默认生成成长手记和技能树，发送前能改范围。')+
      '<div class="actions">'+(reading?'<button class="primary" id="returnDeep">'+(deepJob?.result?'查看深读报告':'继续分析设置')+'</button>':
        '<button class="primary" id="planImport">导入我的记录</button><button class="secondary" id="planGuide">导出指南</button><button class="plain" id="planPaste">粘贴对话</button>')+'</div>'+
      (reading?'':'<button class="plain" id="planDemo">用三段虚构对话试读</button>')+
      (reading&&deepJob?small('退出账号将清空本次深读进度。'):'')+'<button class="plain" id="accountExit">退出账号</button>')
    bindModel()
    attach('planDemo',openMini)
    attach('planImport',()=>accountPicker.click())
    attach('planPaste',()=>pasteRecords(true))
    attach('planGuide',()=>guide(accountPicker,()=>pasteRecords(true)))
    attach('returnDeep',()=>{if(action)action();else startDeep()})
    el('accountExit').onclick=signOut
  }
  async function refresh(polling=false){
    if(!valid())return
    try{
      const info=await planAPI('status')
      if(!valid())return
      planInfo=info
      if(info.pending){
        if(!polling)return waiting()
        watchTimer=setTimeout(()=>refresh(true),1400)
        return
      }
      if(!info.enabled){
        choices=[];engine.model=''
        el('useGPT').textContent=engine.native?'Continue with ChatGPT':'连接我的 ChatGPT'
        return connectionForm(info)
      }
      el('useGPT').textContent='我的 ChatGPT · 已连接'
      if(info.welcome){
        draw('已授权使用你的 ChatGPT 套餐',para('开始深读后，符合条件的请求会使用你的套餐额度，或你允许使用的点数。可以随时在 ChatGPT 设置里管理用量。')+
          '<div class="actions"><button class="primary" id="planOK">知道了</button>'+usageLink+'</div>')
        el('planOK').onclick=async()=>{
          try{await planAPI('welcome');if(valid())refresh()}catch(e){problem(e)}
        }
        return
      }
      draw('正在读取可用模型',para('已连接 '+planLabel()+'，正在查询这个账号可用的模型。'))
      const data=await planAPI('models')
      if(!valid())return
      choices=data.models
      if(!choices.some(m=>m.slug===engine.model))engine.model=choices[0].slug
      connected()
    }catch(e){problem(e)}
  }
  draw('连接你的 ChatGPT',para('正在检查这台电脑上的连接…'))
  refresh()
}
function installPlan(){
  const links=document.querySelector('.aiLinks')
  if(usePlan){
    document.body.classList.add('planMode')
    document.title='回声录 · 使用自己的 ChatGPT 套餐'
    el('homeAI').textContent='套餐深读'
    links.insertAdjacentHTML('afterbegin','<button id="useGPT">连接我的 ChatGPT</button>')
    el('howAI').hidden=true
    el('useGPT').onclick=()=>showPlanAccount()
    modal.addEventListener('close',()=>{if(!modal.open){clearTimeout(watchTimer);accountView++}})
  }else if(developmentAdapter){
    links.insertAdjacentHTML('beforeend','<a href="/chatgpt" id="planLink">使用我的 ChatGPT</a>')
  }
}
installPlan()

function installDesktopControls(){
  if(!engine?.desktop)return
  if(engine.native){
    setInterval(()=>planAPI('pulse').catch(()=>{}),60000)
    return
  }
  let stopped=false
  const send=async op=>{
    const response=await fetch((usePlan?'/plan/':'/')+op,{method:'POST',redirect:'error',cache:'no-store',
      headers:{'Content-Type':'application/json','X-Echo-Token':engine.token},body:'{}',signal:AbortSignal.timeout(4000)})
    if(!response.ok)throw Error('服务不可用')
  }
  const pulse=setInterval(()=>{if(!stopped)send('pulse').catch(()=>{})},60000)
  const privacy=el('privacyBtn').onclick
  el('privacyBtn').onclick=()=>{
    privacy()
    el('dialogBody').insertAdjacentHTML('beforeend',
      '<h3>本机服务</h3>'+small(stopped?'已停止。请重新运行启动器。':'启动窗口可以关闭。关闭所有年报页后，服务会在没有请求约 30 分钟时自动停止。')+
      (stopped?'':'<button id="endService" class="plain">停止本机服务</button>'))
    attach('endService',()=>{
      dialog('停止本机服务？',para('其他年报页也会断开，未完成的深读将中断。请先保存报告。停止服务会清除本机内存中的访问凭据。如需撤销账号授权，请先在账号面板退出。')+
        '<div class="actions"><button id="stay" class="primary">继续使用</button><button id="confirmStop">停止服务</button></div>')
      el('stay').onclick=cancel
      el('confirmStop').onclick=async()=>{
        try{
          await send('stop')
          stopped=true;clearInterval(pulse)
          dialog('服务正在关闭',para('下次使用 AI 深读时，请重新双击启动器。普通年报仍可在本页查看。'))
        }catch{dialog('未能联系本机服务',para('服务可能已经关闭。请重新运行启动器。'))}
      }
    })
  }
}
installDesktopControls()

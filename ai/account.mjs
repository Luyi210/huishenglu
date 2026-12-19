// Installed, public OAuth client. Only installation and account mappings survive a restart.
// Tokens are server memory only and belong to a single page, never to the loopback port.
import {createHash,createPublicKey,randomBytes,randomUUID,verify} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {planFailure} from './stream.mjs'

const issuer='https://auth.openai.com',resource='https://api.openai.com/v1'
const dyn='dynamic_agent_client',planScope='chatgpt.tokens.use.direct'
const scopes='openid profile email offline_access resource.invoke '+planScope
const fresh=()=>randomBytes(32).toString('base64url')
const digest=s=>createHash('sha256').update(s).digest('base64url')
const fail=(message,code='auth')=>Object.assign(new Error(message),{code,publicMessage:message})
const invalid=()=>fail('账号验证没有通过。请重新连接 ChatGPT。')
const textValue=v=>typeof v==='string'&&v.trim().length>0&&v.length<32768
const registrationOK=id=>typeof id==='string'&&id!==dyn&&/^[a-zA-Z0-9_.~-]{3,255}$/.test(id)
const permitted=g=>g.includes(planScope)&&g.includes('resource.invoke')
const reauthErrors=new Set(['invalid_grant','invalid_refresh_token','token_expired','refresh_token_expired','refresh_token_invalidated','refresh_token_reused'])
const safeNetwork=()=>fail('暂时无法连接 OpenAI，请检查网络后重试。','temporary')

function registry(folder){
  mkdirSync(folder,{mode:0o700,recursive:true})
  const file=join(folder,'registrations.json')
  const write=value=>{
    const tmp=file+'.'+randomUUID()
    writeFileSync(tmp,JSON.stringify(value),{mode:0o600,flag:'wx'})
    renameSync(tmp,file)
  }
  let db
  try{db=JSON.parse(readFileSync(file,'utf8'))}catch(e){
    if(e.code!=='ENOENT')throw e
    db={host:'urn:uuid:'+randomUUID(),people:[]}
    write(db)
  }
  if(!/^urn:uuid:[a-f0-9-]{36}$/.test(db.host)||!Array.isArray(db.people))throw invalid()
  function remember(id,claims,enabled){
    const old=db.people.find(p=>p.id===id)
    const sub=digest(issuer+'|'+claims.sub)
    if(old&&old.sub!==sub)throw invalid()
    const email=typeof claims.email==='string'?claims.email:''
    const hint=email.includes('@')?email.slice(0,1)+'•••@'+email.split('@').at(-1).slice(0,60):'ChatGPT'
    const entry={id,sub,key:old?.key||randomUUID(),hint,welcomed:old?.welcomed||enabled}
    const next={host:db.host,people:[...db.people.filter(p=>p.id!==id),entry]}
    write(next)
    db=next
    return {entry,welcome:enabled&&!old?.welcomed}
  }
  return {host:db.host,remember,lookup:key=>db.people.find(p=>p.key===key),
    profiles:()=>db.people.map(p=>({key:p.key,label:p.hint+' · '+p.key.slice(0,5)}))}
}

async function identity(token,client,nonce,request){
  if(!textValue(token))throw invalid()
  const parts=token.split('.')
  if(parts.length!==3||!parts.every(p=>/^[a-zA-Z0-9_-]+$/.test(p)))throw invalid()
  const decode=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'))
  const header=decode(parts[0])
  if(header.alg!=='RS256'||!textValue(header.kid)||header.crit!==undefined)throw invalid()
  const r=await request(issuer+'/.well-known/jwks.json',{redirect:'error',signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw safeNetwork()
  const matches=(await r.json()).keys.filter(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.key_ops||k.key_ops.includes('verify'))&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'))
  if(matches.length!==1)throw invalid()
  const key=createPublicKey({key:matches[0],format:'jwk'})
  if(!verify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),key,Buffer.from(parts[2],'base64url')))throw invalid()
  const c=decode(parts[1]),now=Date.now()/1000
  const aud=Array.isArray(c.aud)?c.aud:[c.aud]
  if(c.iss!==issuer||!aud.includes(client)||((aud.length>1||c.azp!==undefined)&&c.azp!==client)||
    !textValue(c.sub)||c.nonce!==nonce||!Number.isFinite(c.exp)||c.exp<=now-5||
    !Number.isFinite(c.iat)||c.iat>now+5||(c.nbf!=null&&(!Number.isFinite(c.nbf)||c.nbf>now+5)))throw invalid()
  return c
}

export function createAccounts({origin,folder=join(homedir(),'.config','echo-annual'),request=fetch}){
  let db
  const load=()=>{
    try{return db??=registry(folder)}catch{throw fail('无法读取本机账号登记文件，请检查配置目录的读写权限。','storage')}
  }
  const pages=new Map(),pending=new Map()
  const redirect_uri=origin+'/auth/callback'
  const openPage=key=>{
    const page={time:Date.now(),models:[],auth:null,attempt:null,message:'',welcome:false}
    pages.set(key,page)
    return page
  }
  const cancel=page=>{
    if(page.attempt)pending.delete(page.attempt.state)
    page.attempt=null
  }
  function getPage(key){
    const p=pages.get(key)
    if(p)p.time=Date.now()
    return p
  }
  function clean(){
    for(const [key,p] of pages){
      if(p.attempt&&Date.now()>p.attempt.until){cancel(p);p.message='登录已超时，请重新连接。'}
      if(Date.now()-p.time>2*3600000){cancel(p);pages.delete(key);p.auth=null}
    }
  }
  function begin(p,{profile='',consent=false}){
    const book=load(),prev=profile?book.lookup(profile):null
    if(profile&&!prev)throw invalid()
    cancel(p)
    p.message=''
    const a={page:p,prev,state:fresh(),nonce:fresh(),verifier:fresh(),until:Date.now()+15*60000}
    const query=new URLSearchParams({client_id:prev?.id||dyn,ext_agent_host_id:book.host,
      response_type:'code',redirect_uri,scope:scopes,resource,state:a.state,nonce:a.nonce,
      code_challenge_method:'S256',code_challenge:digest(a.verifier)})
    if(!prev)query.set('agent_name_hint','回声录')
    if(prev&&consent&&p.auth?.key===prev.key&&!permitted(p.auth.scopes))query.set('prompt','consent')
    pending.set(a.state,a)
    p.attempt=a
    return {url:issuer+'/api/accounts/authorize?'+query.toString()}
  }
  const form=(url,values,timeout=20000)=>request(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    redirect:'error',signal:AbortSignal.timeout(timeout),body:new URLSearchParams(values)})
  async function tokens(values,previous){
    const r=await form(issuer+'/api/accounts/oauth/token',{resource,...values})
    const data=await r.json()
    if(!r.ok){
      const code=typeof data.error==='string'?data.error:data.error?.code
      if(previous&&reauthErrors.has(code))throw fail('授权已失效，请重新连接此账号。','expired')
      throw r.status>=500?safeNetwork():fail('OpenAI 没能完成授权，请重新登录并检查套餐权限。')
    }
    if(!textValue(data.access_token)||data.token_type?.toLowerCase()!=='bearer'||!(Number(data.expires_in)>0))throw invalid()
    const granted=typeof data.scope==='string'?data.scope.split(/\s+/):previous?.scopes||[]
    return {identity:data.id_token,accessToken:data.access_token,refresh:textValue(data.refresh_token)?data.refresh_token:previous?.refresh,
      scopes:granted,expires:Date.now()+Number(data.expires_in)*1000}
  }
  async function callback(query){
    const a=pending.get(query.get('state'))
    if(!a||query.getAll('state').length!==1)return 'expired'
    const p=a.page
    pending.delete(a.state)
    try{
      if(a.until<Date.now()||p.attempt!==a||['code','client_id','error','iss'].some(k=>query.getAll(k).length>1))throw invalid()
      if(query.has('iss')&&query.get('iss')!==issuer)throw invalid()
      if(query.has('error'))throw fail(query.get('error')==='access_denied'?'你已取消授权。可以继续查看普通年报。':'ChatGPT 未完成授权。请确认账号及工作区支持套餐用量。')
      const id=query.get('client_id')??a.prev?.id,code=query.get('code')
      if(!registrationOK(id)||!textValue(code)||(a.prev&&a.prev.id!==id))throw invalid()
      const t=await tokens({grant_type:'authorization_code',client_id:id,code,code_verifier:a.verifier,redirect_uri})
      const claims=await identity(t.identity,id,a.nonce,request)
      if(p.attempt!==a)throw invalid()
      const enabled=permitted(t.scopes)
      const {entry,welcome}=load().remember(id,claims,enabled)
      p.auth={id,key:entry.key,accessToken:t.accessToken,refresh:t.refresh,scopes:t.scopes,expires:t.expires}
      p.models=[]
      p.welcome=welcome
      p.message=''
      return enabled?'connected':'permission'
    }catch(e){
      if(p.attempt===a)p.message=e.publicMessage||'OpenAI 登录没有完成，请检查网络和账号后重试。'
      return 'failed'
    }finally{if(p.attempt===a)p.attempt=null}
  }
  function status(p){
    const profiles=load().profiles()
    return {profiles,active:p.auth?.key||'',enabled:!!p.auth&&permitted(p.auth.scopes),pending:!!p.attempt,
      welcome:p.welcome,message:p.message}
  }
  async function access(p){
    const a=p.auth
    if(!a||!permitted(a.scopes))throw fail('请先连接 ChatGPT 并允许回声录使用套餐用量。')
    if(a.expires-Date.now()<60000){
      if(!a.refresh)throw fail('登录已过期，请重新连接 ChatGPT。')
      a.renew??=tokens({grant_type:'refresh_token',client_id:a.id,refresh_token:a.refresh},a)
        .then(t=>{Object.assign(a,{accessToken:t.accessToken,scopes:t.scopes,refresh:t.refresh,expires:t.expires})})
        .catch(e=>{if(e.code==='expired'&&p.auth===a){p.auth=null;p.models=[]}throw e})
        .finally(()=>{a.renew=null})
      await a.renew
      if(a!==p.auth||!permitted(a.scopes))throw invalid()
    }
    return a.accessToken
  }
  async function models(p){
    const current=p.auth,token=await access(p)
    const r=await request(resource+'/models',{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(20000)})
    if(!r.ok)throw await planFailure(r)
    const list=(await r.json()).models
    if(p.auth!==current)throw invalid()
    p.models=Array.isArray(list)?list.filter(m=>m.visibility==='list'&&textValue(m.slug)).map(m=>({slug:m.slug,name:m.display_name||m.slug})):[]
    if(!p.models.length)throw fail('这个账号暂时没有可用模型，请检查套餐或工作区权限。','denied')
    return {models:p.models}
  }
  async function forAnalysis(p,args){
    if(!p.auth||p.auth.key!==args.account||args.confirm!==true)throw fail('当前账号与本次确认不一致，请重新确认。')
    if(!p.models.some(m=>m.slug===args.model))throw fail('请选择此账号可用的模型。','unsupported')
    return {provider:'chatgpt',model:args.model,accessToken:await access(p)}
  }
  async function logout(p){
    cancel(p)
    const a=p.auth
    p.auth=null;p.models=[];p.message='';p.welcome=false
    if(a?.renew)await a.renew.catch(()=>{})
    if(!a?.refresh)return {revoked:true}
    try{
      const discovery=await request(issuer+'/.well-known/openid-configuration',{redirect:'error',signal:AbortSignal.timeout(8000)})
      const meta=await discovery.json()
      if(meta.issuer!==issuer||meta.revocation_endpoint!==issuer+'/api/accounts/oauth/revoke')throw invalid()
      for(let i=0;i<2;i++){
        const r=await form(meta.revocation_endpoint,{client_id:a.id,token:a.refresh,token_type_hint:'refresh_token'},6500).catch(()=>null)
        if(r?.status===200)return {revoked:true}
        if(r&&r.status<500)break
        if(!i)await delay(600)
      }
    }catch{}
    return {revoked:false}
  }
  return {openPage,getPage,clean,callback,begin,status,models,forAnalysis,logout,cancel}
}

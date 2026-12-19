// Offline contract tests. All keys, tokens, account data and network responses are synthetic.
import assert from 'node:assert/strict'
import {createHash,generateKeyPairSync,sign} from 'node:crypto'
import {mkdtempSync,readdirSync,readFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createAccounts} from '../ai/account.mjs'

const origin='http://127.0.0.1:37999',redirect=origin+'/auth/callback'
const auth='https://auth.openai.com',resource='https://api.openai.com/v1'
const tokenURL=auth+'/api/accounts/oauth/token',revokeURL=auth+'/api/accounts/oauth/revoke'
const full='openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const first='oaiapp_fixture1',second='oaiapp_fixture2'
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const jwk={...publicKey.export({format:'jwk'}),alg:'RS256',kid:'test-key',use:'sig'}
const b64=data=>Buffer.from(JSON.stringify(data)).toString('base64url')
const folder=mkdtempSync(join(tmpdir(),'echo-auth-test-'))
const calls=[],secrets=[],unique=new Set()
let attempt,host,scenario={},version=0

function issueID(client){
  const now=Math.floor(Date.now()/1000)
  const claims={iss:auth,sub:'synthetic-subject',email:'fictional@example.invalid',
    iat:now,exp:now+1800,aud:client,nonce:attempt.nonce,...scenario.claims}
  const payload=b64({kid:jwk.kid,alg:'RS256',...scenario.header})+'.'+b64(claims)
  const signature=sign('RSA-SHA256',Buffer.from(payload),privateKey)
  if(scenario.badSignature)signature[0]^=1
  return payload+'.'+signature.toString('base64url')
}
async function request(url,opts={}){
  const form=Object.fromEntries(new URLSearchParams(opts.body))
  calls.push({url,form,opts})
  switch(url){
    case auth+'/.well-known/jwks.json':return Response.json({keys:scenario.keys||[jwk]})
    case auth+'/.well-known/openid-configuration':
      return Response.json({issuer:auth,revocation_endpoint:scenario.revokeURL||revokeURL})
    case revokeURL:return new Response(null,{status:200})
    case resource+'/models':return Response.json({models:[
      {visibility:'hide',slug:'private-model'},
      {visibility:'list',slug:'fixture-model',display_name:'Fixture Model'}
    ]})
    case tokenURL:{
      if(scenario.error)return Response.json({error:scenario.error},{status:scenario.status||400})
      const id_token=form.grant_type==='authorization_code'?issueID(form.client_id):undefined
      const access_token='fake-access-'+(++version),refresh_token='fake-refresh-'+version
      secrets.push(access_token,refresh_token)
      if(id_token)secrets.push(id_token)
      return Response.json({id_token,access_token,refresh_token,token_type:'Bearer',
        expires_in:scenario.ttl??3600,scope:scenario.scope??full})
    }
    default:throw Error('Unexpected mock endpoint')
  }
}
const reload=()=>createAccounts({origin,folder,request})
let api=reload(),page=api.openPage('page-a')
const state=()=>api.status(page)
const start=(params={},fixture={})=>{
  scenario=fixture
  const u=new URL(api.begin(page,params).url)
  assert.equal(u.origin+u.pathname,auth+'/api/accounts/authorize')
  attempt=Object.fromEntries(u.searchParams)
  assert.equal(attempt.redirect_uri,redirect)
  assert.equal(attempt.resource,resource)
  assert.equal(attempt.response_type,'code')
  assert.equal(attempt.code_challenge_method,'S256')
  assert.deepEqual(new Set(attempt.scope.split(' ')),new Set(full.split(' ')))
  assert.match(attempt.ext_agent_host_id,/^urn:uuid:[a-f0-9-]{36}$/)
  host??=attempt.ext_agent_host_id
  assert.equal(attempt.ext_agent_host_id,host)
  for(const x of [attempt.state,attempt.nonce,attempt.code_challenge]){
    assert.match(x,/^[A-Za-z0-9_-]{43,}$/)
    assert.ok(!unique.has(x))
    unique.add(x)
  }
  assert.ok(!('code_verifier' in attempt||'client_secret' in attempt))
  if(!params.profile){
    assert.equal(attempt.client_id,'dynamic_agent_client')
    assert.equal(attempt.agent_name_hint,'回声录')
  }else assert.equal(attempt.agent_name_hint,undefined)
  return new URLSearchParams({state:attempt.state,code:'synthetic-code',iss:auth,
    ...(params.profile?{}:{client_id:first})})
}
function checkPrivacy(){
  assert.deepEqual(readdirSync(folder),['registrations.json'])
  const file=join(folder,'registrations.json')
  if(process.platform!=='win32')assert.equal(statSync(file).mode&0o777,0o600)
  const saved=readFileSync(file,'utf8')+JSON.stringify(state())
  for(const secret of secrets)assert.ok(!saved.includes(secret))
  assert.doesNotMatch(saved,/fictional@example|synthetic-subject|synthetic-code|access_token|refresh_token|id_token|code_verifier/)
}
try{
  const init=start()
  const spoof=new URLSearchParams(init)
  spoof.set('state','wrong-state')
  assert.equal(await api.callback(spoof),'expired')
  assert.ok(state().pending)
  api.cancel(page)
  assert.equal(await api.callback(init),'expired')
  for(const [param,value] of [['error','access_denied'],['iss','https://example.invalid'],
    ['client_id','dynamic_agent_client'],['client_id',null]]){
    const q=start()
    if(value===null)q.delete(param)
    else q.set(param,value)
    assert.equal(await api.callback(q),'failed')
    assert.equal(state().active,'')
  }
  assert.equal(calls.length,0)
  for(const fixture of [
    {badSignature:true},{header:{kid:'other'}},{keys:[jwk,jwk]},
    {keys:[{...jwk,key_ops:['encrypt']}]},{claims:{sub:'   '}},
    {claims:{nonce:'unrelated'}},{claims:{iss:'https://example.invalid'}},
    {claims:{aud:second}},{claims:{aud:[first,second],azp:second}},
    {claims:{exp:0}},{claims:{iat:Date.now()/1000+600}},{claims:{sub:''}}
  ]){
    assert.equal(await api.callback(start({},fixture)),'failed')
    assert.equal(state().profiles.length,0)
    assert.equal(state().enabled,false)
  }

  // A callback scope hint cannot upgrade the token endpoint's actual permission.
  const q=start({},{scope:'openid profile email offline_access resource.invoke'})
  q.set('scope',full)
  const before=calls.length
  assert.equal(await api.callback(q),'permission')
  const exchange=calls[before]
  assert.equal(exchange.url,tokenURL)
  assert.equal(exchange.opts.method,'POST')
  assert.equal(new Headers(exchange.opts.headers).get('content-type'),'application/x-www-form-urlencoded')
  const {code_verifier,...form}=exchange.form
  assert.deepEqual(form,{client_id:first,resource,grant_type:'authorization_code',code:'synthetic-code',redirect_uri:redirect})
  assert.equal(createHash('sha256').update(code_verifier).digest('base64url'),attempt.code_challenge)
  secrets.push(code_verifier)
  const count=calls.length
  assert.equal(await api.callback(q),'expired')
  assert.equal(state().enabled,false)
  await assert.rejects(api.models(page),{code:'auth'})
  assert.equal(calls.length,count)
  const key=state().active
  assert.ok(key)
  checkPrivacy()

  const grant=start({profile:key,consent:true},{ttl:10})
  assert.equal(attempt.prompt,'consent')
  assert.equal(attempt.client_id,first)
  assert.equal(await api.callback(grant),'connected')
  assert.equal(state().welcome,true)
  const originalRefresh='fake-refresh-'+version
  const binding={account:key,model:'fixture-model',confirm:true}
  await assert.rejects(api.forAnalysis(page,binding),{code:'unsupported'})
  scenario={}
  const batch=calls.length
  const results=await Promise.all([api.models(page),api.models(page)])
  assert.deepEqual(results[0],{models:[{slug:'fixture-model',name:'Fixture Model'}]})
  const rotated=calls.slice(batch).filter(c=>c.url===tokenURL)
  assert.equal(rotated.length,1)
  assert.deepEqual(rotated[0].form,{grant_type:'refresh_token',client_id:first,resource,refresh_token:originalRefresh})
  const access='fake-access-'+version
  for(const c of calls.slice(batch).filter(c=>c.url===resource+'/models'))
    assert.equal(new Headers(c.opts.headers).get('authorization'),'Bearer '+access)
  assert.deepEqual(await api.forAnalysis(page,binding),{provider:'chatgpt',model:binding.model,accessToken:access})
  await assert.rejects(api.forAnalysis(page,{...binding,account:'different'}),{code:'auth'})
  await assert.rejects(api.forAnalysis(page,{...binding,confirm:false}),{code:'auth'})
  await assert.rejects(api.forAnalysis(page,{...binding,model:'private-model'}),{code:'unsupported'})
  await assert.rejects(api.forAnalysis(api.openPage('page-b'),binding),{code:'auth'})
  checkPrivacy()
  assert.deepEqual(await api.logout(page),{revoked:true})
  assert.equal(calls.at(-1).url,revokeURL)
  assert.deepEqual(calls.at(-1).form,{client_id:first,token:'fake-refresh-'+version,token_type_hint:'refresh_token'})
  assert.equal(state().active,'')
  await assert.rejects(api.forAnalysis(page,binding),{code:'auth'})

  // Only the host and registration survive restart. Reauth may omit the issued ID.
  api=reload()
  page=api.openPage('new-page')
  assert.equal(state().enabled,false)
  assert.equal(state().profiles[0].key,key)
  const wrong=start({profile:key})
  wrong.set('client_id',second)
  assert.equal(await api.callback(wrong),'failed')
  assert.equal(await api.callback(start({profile:key},{claims:{sub:'different-subject'}})),'failed')
  assert.equal(state().active,'')
  const again=start({profile:key})
  assert.equal(attempt.client_id,first)
  assert.equal(attempt.prompt,undefined)
  assert.equal(await api.callback(again),'connected')
  assert.equal(state().welcome,false)
  await api.models(page)
  const another=start({},{ttl:5})
  another.set('client_id',second)
  assert.equal(await api.callback(another),'connected')
  assert.equal(state().profiles.length,2)
  assert.notEqual(state().active,key)
  await assert.rejects(api.forAnalysis(page,binding),{code:'auth'})
  await assert.rejects(api.forAnalysis(page,{...binding,account:state().active}),{code:'unsupported'})
  scenario={error:'temporarily_unavailable',status:503}
  await assert.rejects(api.models(page),{code:'temporary'})
  assert.equal(state().enabled,true)
  scenario={error:'invalid_grant'}
  await assert.rejects(api.models(page),{code:'expired'})
  assert.equal(state().enabled,false)
  assert.equal(state().active,'')
  assert.equal(await api.callback(start({profile:key})),'connected')
  scenario={revokeURL:'https://example.invalid/revoke'}
  const last=calls.length
  assert.deepEqual(await api.logout(page),{revoked:false})
  assert.equal(calls.length,last+1)
  assert.equal(state().active,'')
  checkPrivacy()
  assert.ok(calls.every(c=>c.opts.redirect==='error'))
  console.log('PASS isolated ChatGPT OAuth, PKCE, replay, signed identity, scope checks, session binding, rotation, revocation and credential privacy')
}finally{
  rmSync(folder,{recursive:true,force:true})
}

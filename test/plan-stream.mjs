import assert from 'node:assert/strict'
import {analyze,planFailure} from '../ai/model.mjs'

// All provider calls are intercepted in-process. No live account, quota, network or export.
const cfg={provider:'chatgpt',model:'account-model',accessToken:'fictional-token',key:'forbidden-api-key'}
const rows=[{chat:1,date:'2026-03-01',role:'user',text:'河流🌊'},{chat:1,date:'2026-03-01',role:'assistant',text:'建议发布'}]
const request={stage:'read',rows}
const facts={facts:[{point:'河流🌊',at:1}]}
const encoded=JSON.stringify(facts)
const frame=event=>'data: '+JSON.stringify(event)+'\r\n\r\n'
const delta=part=>frame({type:'response.output_text.delta',delta:part})
const success=frame({type:'response.completed',response:{status:'completed'}})
const completed=value=>frame({type:'response.completed',response:{status:'completed',output:[
  {type:'reasoning'}, {type:'message',content:[{type:'output_text',text:JSON.stringify(value)}]}
]}})
function stream(s){
  const bytes=new TextEncoder().encode(s)
  return new Response(new ReadableStream({
    start(controller){
      for(const b of bytes)controller.enqueue(Uint8Array.of(b))
      controller.close()
    }
  }),{headers:{'content-type':'text/event-stream'}})
}
let calls=0
const run=(s,req=request,config=cfg)=>analyze(req,config,undefined,async(url,opts)=>{
  calls++
  assert.equal(url,'https://api.openai.com/v1/responses')
  assert.equal(opts.redirect,'error')
  assert.equal(opts.method,'POST')
  assert.equal(opts.headers.Authorization,'Bearer fictional-token')
  assert.equal(opts.headers.Accept,'text/event-stream')
  assert.doesNotMatch(JSON.stringify(opts),/forbidden-api-key/)
  assert.doesNotMatch(opts.body,/fictional-token/)
  const body=JSON.parse(opts.body)
  assert.deepEqual(Object.keys(body).sort(),['input','instructions','model','store','stream','text'])
  assert.equal(body.model,cfg.model)
  assert.equal(body.stream,true)
  assert.equal(body.store,false)
  assert.equal(body.input.length,1)
  assert.equal(body.input[0].role,'user')
  assert.match(body.input[0].content,/河流/)
  assert.equal(body.text.format.type,'json_schema')
  assert.equal(body.text.format.strict,true)
  return stream(s)
})
const mixed=': keepalive\r\n\r\nevent: response.created\ndata: {"response":\ndata: {}}\n\n'+delta(encoded.slice(0,6))+delta(encoded.slice(6))+success+'data: [DONE]\n\n'
assert.deepEqual(await run(mixed),facts)
assert.deepEqual(await run(completed(facts),{...request,stage:'merge'}),facts)
const letter={title:'河流',letter:'你提到河流。',question:'后来呢？',chapters:[{heading:'河流',body:'河流🌊',at:1}]}
assert.deepEqual(await run(completed(letter),{stage:'write',rows:rows.slice(0,1)}),letter)
await assert.rejects(run(completed({facts:[{point:'建议发布',at:2}]})),/引用编号/)
await assert.rejects(run(completed({facts:[{point:'“虚构”',at:1}]})),/引语/)
const safe=kind=>error=>{
  assert.equal(error.code,kind)
  assert.doesNotMatch(error.message+JSON.stringify(error),/private|fictional-token|forbidden-api-key|河流/)
  return true
}
const codes=[
  [429,'subscription_sharing_usage_limit_exceeded','limit'],
  [503,'subscription_sharing_usage_unavailable','temporary'],
  [403,'subscription_sharing_user_not_eligible','denied'],
  [400,'subscription_sharing_unsupported_capability','unsupported'],
  [401,'subscription_sharing_invalid_user','auth']
]
for(const [status,code,kind] of codes){
  const error={code,message:'private'}
  const failure=await planFailure(Response.json({error},{status}))
  assert.equal(failure.status,status)
  safe(kind)(failure)
  const before=calls
  await assert.rejects(run(delta(encoded)+frame({type:'response.failed',response:{error}})+success),safe(kind))
  assert.equal(calls,before+1)
}
safe('denied')(await planFailure(Response.json({detail:'private'},{status:403})))
safe('temporary')(await planFailure(new Response('private',{status:503})))
await assert.rejects(analyze(request,cfg,undefined,async()=>Response.json({detail:'private'},{status:401})),safe('auth'))
await assert.rejects(analyze(request,cfg,undefined,async()=>{throw Error('private')}),safe('temporary'))
for(const end of ['', 'data: [DONE]\n\n','data: {"private":\n\n',frame({type:'error',message:'private'}),frame({type:'response.incomplete'})]){
  await assert.rejects(run(delta(encoded)+end),safe('temporary'))
}
await assert.rejects(run(frame({type:'response.refusal.delta',delta:'private'})+success),safe('denied'))
const last=calls
await assert.rejects(run(mixed,request,{...cfg,accessToken:''}),safe('auth'))
await assert.rejects(run(mixed,request,{...cfg,model:''}),safe('unsupported'))
await assert.rejects(analyze(request,cfg,AbortSignal.abort(),()=>{calls++}),{name:'AbortError'})
assert.equal(calls,last)
console.log('PASS plan-only mocked SSE, all report stages, split UTF-8/CRLF, stream completion, references, limits, failures, cancellation, privacy')

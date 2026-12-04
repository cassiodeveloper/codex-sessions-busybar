import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../dist/io.github.cassiodeveloper.codex/scripts/main.js',import.meta.url),'utf8');
const flush=async()=>{for(let n=0;n<25;n++)await new Promise(resolve=>setImmediate(resolve));};
function harness({configured=true,bridgeFailure=false,pendingBridge=false,pendingDraw=false}={}){
  let handler,unbound=false,nextId=1,resolveBridge,resolveDraw;
  const timers=new Map(),draws=[],calls=[],clears=[];
  const settings={version:1,values:{companion_url:configured?'http://192.0.2.1:17844':'',access_token:configured?'a'.repeat(64):'',refresh_seconds:2}};
  const response=value=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}});
  const payload={schema:1,sessions:[{id:'a'.repeat(32),project:'Test',state:'done',ageSeconds:1}]};
  const fetch=async(input,init)=>{
    const request=typeof input==='string'?new Request(input,init):input;
    const url=new URL(request.url);calls.push(url.pathname);
    if(url.pathname==='/api/version')return response({api_semver:'27.16.0'});
    if(url.pathname==='/api/apps/settings')return response(settings);
    if(url.pathname==='/v1/sessions'){
      if(bridgeFailure)throw new Error('No Wi-Fi');
      if(pendingBridge)return await new Promise(resolve=>{resolveBridge=()=>resolve(response(payload));});
      return response(payload);
    }
    if(url.pathname==='/api/display/draw'){
      if(request.method==='DELETE'){clears.push(true);return response({result:'OK'});}
      draws.push(await request.json());
      if(pendingDraw&&draws.length===1)return await new Promise(resolve=>{resolveDraw=()=>resolve(response({result:'OK'}));});
      return response({result:'OK'});
    }
    throw new Error('Unexpected request '+request.url);
  };
  const addTimer=(fn,delay,repeat)=>{const id=nextId++;timers.set(id,{fn,delay,repeat});return id;};
  vm.runInNewContext(source,{fetch,Request,Response,Headers,URL,AbortController,FormData,
    console:{log(){},warn(){},error(){}},
    setTimeout:(fn,delay)=>addTimer(fn,delay,false),clearTimeout:id=>timers.delete(id),
    setInterval:(fn,delay)=>addTimer(fn,delay,true),clearInterval:id=>timers.delete(id),
    listen:(_type,fn)=>{handler=fn;return()=>{unbound=true;};}});
  return {draws,calls,clears,timers,payload,
    back:()=>handler({key:'back',action:'short'}),
    resolveBridge:()=>resolveBridge(),resolveDraw:()=>resolveDraw(),
    runExit:()=>{for(const[id,timer]of timers)if(timer.delay===0){timers.delete(id);timer.fn();}},
    get unbound(){return unbound;}};
}
test('Back cancels polling, clears its own screen and releases input',async()=>{
  const app=harness();await flush();assert.ok(app.draws.some(draw=>draw.elements.some(e=>e.text==='DONE 1/1')));
  app.back();await flush();app.runExit();
  assert.equal(app.unbound,true);assert.equal(app.timers.size,0);assert.equal(app.clears.length,1);
  const count=app.draws.length;await flush();assert.equal(app.draws.length,count);
});
test('Back during pending remote fetch never redraws or reschedules when it returns',async()=>{
  const app=harness({pendingBridge:true});await flush();const count=app.draws.length;
  app.back();app.runExit();app.resolveBridge();await flush();
  assert.equal(app.draws.length,count);assert.equal(app.timers.size,0);assert.equal(app.clears.length,1);
});
test('Back during an in-flight draw clears only after that draw finishes',async()=>{
  const app=harness({pendingDraw:true});await flush();app.back();app.runExit();await flush();
  assert.equal(app.clears.length,0);app.resolveDraw();await flush();
  assert.equal(app.clears.length,1);assert.equal(app.draws.length,1);assert.equal(app.timers.size,0);
});
test('unconfigured install stays usable and exits without contacting any companion',async()=>{
  const app=harness({configured:false});await flush();assert.ok(!app.calls.includes('/v1/sessions'));
  assert.ok(app.draws.some(draw=>draw.elements.some(e=>e.text==='SETUP')));
  app.back();await flush();app.runExit();assert.equal(app.unbound,true);assert.equal(app.timers.size,0);
});
test('missing network is handled on-device with backoff and Back still exits',async()=>{
  const app=harness({bridgeFailure:true});await flush();
  assert.ok(app.draws.some(draw=>draw.elements.some(e=>e.text==='NO BRIDGE')));
  assert.ok([...app.timers.values()].some(t=>t.delay>=5000));
  app.back();await flush();app.runExit();assert.equal(app.timers.size,0);
});
test('new state arriving during initial draw is coalesced, not lost',async()=>{
  const app=harness({pendingDraw:true});await flush();app.resolveDraw();await flush();
  assert.ok(app.draws.some(draw=>draw.elements.some(e=>e.text==='DONE 1/1')));
  app.back();await flush();app.runExit();
});

test('age updates do not resend the project and restart its native marquee',async()=>{
  const app=harness();await flush();
  app.payload.sessions[0].ageSeconds=3;
  const [id,timer]=[...app.timers].find(([,timer])=>timer.delay===2000);
  app.timers.delete(id);timer.fn();await flush();
  const update=app.draws.at(-1).elements;
  assert.deepEqual(update.map(element=>element.id),['back_activity']);
  assert.ok(update[0].text.includes('3s ago'));
  app.back();await flush();app.runExit();
});

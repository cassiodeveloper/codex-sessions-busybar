import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeHook,SessionStore} from '../companion/events.mjs';
const event=(name,at=1000,session='desktop',turn='turn1')=>normalizeHook({hook_event_name:name,session_id:session,turn_id:turn,cwd:'C:\\Projects\\Sample'},at);
test('only whitelisted metadata leaves the hook, with opaque session and turn IDs',()=>{
  const value=normalizeHook({hook_event_name:'UserPromptSubmit',session_id:'raw-id',turn_id:'raw-turn',cwd:'C:\\Secret\\Project',prompt:'SECRET_PROMPT',tool_input:{command:'SECRET_COMMAND'},last_assistant_message:'SECRET_RESPONSE',transcript_path:'SECRET_PATH'},1000);
  const encoded=JSON.stringify(value);assert.ok(!encoded.includes('SECRET'));assert.ok(!encoded.includes('raw-id'));assert.equal(value.project,'Project');
  assert.deepEqual(Object.keys(value).sort(),['at','event','project','session','turn']);
});
test('desktop and CLI sessions are independent and waiting is prioritized',()=>{
  const store=new SessionStore({now:()=>2000});store.accept(event('UserPromptSubmit',1000,'desktop'));store.accept(event('PermissionRequest',1100,'cli'));
  assert.equal(store.list().length,2);assert.equal(store.list()[0].state,'waiting');
});
test('tool working directories do not rename a session project',()=>{
  const store=new SessionStore({now:()=>2000});store.accept(event('UserPromptSubmit'));
  store.accept({...event('PreToolUse',1100),project:'nested-tool-folder'});assert.equal(store.list()[0].project,'Sample');
});
test('late tool completion cannot reopen a finished turn',()=>{
  const store=new SessionStore({now:()=>2000});store.accept(event('UserPromptSubmit'));store.accept(event('Stop',1100));assert.equal(store.accept(event('PostToolUse',1200)),false);assert.equal(store.list()[0].state,'done');
});
test('late Stop from an older turn does not finish a newer turn',()=>{
  const store=new SessionStore({now:()=>2000});store.accept(event('UserPromptSubmit',1000,'desktop','old'));store.accept(event('UserPromptSubmit',1100,'desktop','new'));assert.equal(store.accept(event('Stop',1200,'desktop','old')),false);assert.equal(store.list()[0].state,'working');
});
test('parallel tool events do not erase an approval signal; next model request clears it',()=>{
  const store=new SessionStore({now:()=>2000});store.accept(event('PermissionRequest'));store.accept(event('PostToolUse',1100));assert.equal(store.list()[0].state,'waiting');store.accept(event('PreModelRequest',1200));assert.equal(store.list()[0].state,'working');
});
test('silence is stale, never fabricated completion; retention is bounded',()=>{
  let now=1000;const store=new SessionStore({now:()=>now,staleMs:1000,retentionMs:10000,limit:2});store.accept(event('UserPromptSubmit'));now=3000;assert.equal(store.list()[0].state,'stale');now=12000;assert.equal(store.list().length,0);
  for(let i=0;i<5;i++)store.accept(event('SessionStart',now,'session'+i));assert.equal(store.rows.size,2);
});
test('invalid, future and subagent events do not impersonate a main session',()=>{
  const store=new SessionStore({now:()=>1000});assert.equal(store.accept({...event('Stop'),session:'invalid'}),false);assert.equal(store.accept(event('Stop',100000)),false);assert.equal(normalizeHook({hook_event_name:'Stop',session_id:'s',agent_id:'child'}),null);
});

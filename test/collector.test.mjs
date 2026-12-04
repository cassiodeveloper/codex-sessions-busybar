import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCollector} from '../companion/server.mjs';
import {normalizeHook} from '../companion/events.mjs';
test('separate loopback ingest and authenticated read-only display endpoint',async()=>{
  const collector=createCollector({bindHost:'127.0.0.1',ingestPort:0,displayPort:0,ingestToken:'i'.repeat(64),displayToken:'d'.repeat(64)});
  // Use explicit ephemeral ports for this isolated test.
  await new Promise(resolve=>collector.local.listen(0,'127.0.0.1',resolve));await new Promise(resolve=>collector.lan.listen(0,'127.0.0.1',resolve));
  const local='http://127.0.0.1:'+collector.local.address().port,lan='http://127.0.0.1:'+collector.lan.address().port;
  try{
    assert.equal((await fetch(lan+'/v1/sessions')).status,401);
    assert.equal((await fetch(lan+'/events',{method:'POST'})).status,404);
    assert.equal((await fetch(local+'/events',{method:'POST',headers:{'X-Codex-Ingest':'d'.repeat(64)}})).status,401);
    const event=normalizeHook({hook_event_name:'UserPromptSubmit',session_id:'private-id',cwd:'C:\\private\\Test',prompt:'DO NOT SEND'});
    assert.equal((await fetch(local+'/events',{method:'POST',headers:{'X-Codex-Ingest':'i'.repeat(64)},body:JSON.stringify(event)})).status,200);
    const response=await fetch(lan+'/v1/sessions',{headers:{'X-Codex-Token':'d'.repeat(64)}}),body=await response.json();
    assert.equal(body.sessions[0].state,'working');assert.ok(!JSON.stringify(body).includes('private'));assert.ok(!JSON.stringify(body).includes('DO NOT SEND'));
    assert.equal((await fetch(lan+'/health')).status,404);
  }finally{await collector.stop();}
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
test('missing collector, malformed and oversized hook input fail open without context or secrets',()=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'codexstatus-test-'));
  const file=path.join(directory,'config.json');
  fs.writeFileSync(file,JSON.stringify({bindHost:'127.0.0.1',ingestPort:65530,displayPort:65531,ingestToken:'i'.repeat(64),displayToken:'d'.repeat(64)}),{mode:0o600});
  try{
    for(const input of ['invalid json',JSON.stringify({hook_event_name:'UserPromptSubmit',session_id:'test',cwd:'C:/Private/Test',prompt:'SECRET_PROMPT'}),JSON.stringify({hook_event_name:'Stop',session_id:'test',tool_response:'SECRET'.repeat(400000)})]){
      const result=spawnSync(process.execPath,['companion/hook.mjs'],{input,encoding:'utf8',env:{...process.env,CODEXSTATUS_CONFIG:file},timeout:2000,maxBuffer:1024*1024});
      assert.equal(result.error,undefined);assert.equal(result.status,0);assert.deepEqual(JSON.parse(result.stdout),{});assert.equal(result.stderr,'');
    }
  }finally{fs.unlinkSync(file);fs.rmdirSync(directory);}
});

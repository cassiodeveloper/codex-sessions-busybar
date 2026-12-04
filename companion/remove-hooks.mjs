import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
const hookFile=path.join(process.env.CODEX_HOME||path.join(os.homedir(),'.codex'),'hooks.json');
const emitter=fileURLToPath(new URL('./hook.mjs',import.meta.url)).replaceAll('\\','/');
const command='node '+JSON.stringify(emitter);
if(fs.existsSync(hookFile)){
  const original=fs.readFileSync(hookFile,'utf8'),definition=JSON.parse(original);
  for(const[event,groups]of Object.entries(definition.hooks||{})){
    if(!Array.isArray(groups))continue;
    const remaining=groups.map(group=>({...group,hooks:group.hooks?.filter(hook=>hook.command!==command)})).filter(group=>group.hooks?.length);
    if(remaining.length)definition.hooks[event]=remaining;else delete definition.hooks[event];
  }
  fs.writeFileSync(hookFile+'.codexstatus-backup-'+Date.now(),original,{mode:0o600});
  fs.writeFileSync(hookFile,JSON.stringify(definition,null,2),{mode:0o600});
}
console.log('Removed only this installation\'s observer hooks. Restart Codex clients if needed.');

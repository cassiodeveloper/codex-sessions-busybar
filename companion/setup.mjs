import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {EVENTS} from './events.mjs';
import {configPath} from './config.mjs';
const host=process.argv[process.argv.indexOf('--host')+1];
if(!process.argv.includes('--host')||net.isIP(host)!==4||host.startsWith('127.')||host==='0.0.0.0')throw new Error('Usage: node companion/setup.mjs --host YOUR_COMPUTER_LAN_IPV4');
const folder=path.dirname(configPath);
fs.mkdirSync(folder,{recursive:true,mode:0o700});
const config=fs.existsSync(configPath)?JSON.parse(fs.readFileSync(configPath,'utf8')):{service:'codexstatus',ingestToken:crypto.randomBytes(32).toString('hex'),displayToken:crypto.randomBytes(32).toString('hex'),ingestPort:17943,displayPort:17944};
if(config.service!=='codexstatus')throw new Error('Existing configuration belongs to another installation');
config.bindHost=host;
fs.writeFileSync(configPath,JSON.stringify(config,null,2),{mode:0o600});
if(process.platform==='win32'){
  const identity=execFileSync('whoami',[],{encoding:'utf8'}).trim();
  execFileSync('icacls.exe',[folder,'/inheritance:r','/grant:r',identity+':(OI)(CI)F'],{stdio:'ignore'});
}
const codexHome=process.env.CODEX_HOME||path.join(os.homedir(),'.codex'),hookFile=path.join(codexHome,'hooks.json');
const original=fs.existsSync(hookFile)?fs.readFileSync(hookFile,'utf8'):null;
const definition=original?JSON.parse(original):{hooks:{}};
definition.hooks ||= {};
const emitter=fileURLToPath(new URL('./hook.mjs',import.meta.url)).replaceAll('\\','/');
const command='node '+JSON.stringify(emitter);
for(const event of EVENTS){
  const groups=definition.hooks[event]||[];
  if(!Array.isArray(groups))throw new Error('Unsupported existing hook configuration: '+event);
  if(!groups.some(group=>group.hooks?.some(hook=>hook.command===command)))groups.push({hooks:[{type:'command',command,async:true,timeout:2}]});
  definition.hooks[event]=groups;
}
fs.mkdirSync(codexHome,{recursive:true});
if(original)fs.writeFileSync(hookFile+'.codexstatus-backup-'+Date.now(),original,{mode:0o600});
fs.writeFileSync(hookFile,JSON.stringify(definition,null,2),{mode:0o600});
console.log('Companion configured; existing hooks preserved.');
console.log('Review and trust the new hooks in Codex Settings > Hooks (desktop) or /hooks (CLI). No trust bypass is used.');
console.log('Companion URL: http://'+host+':'+config.displayPort);
console.log('Display token is stored in the private configuration; copy it to the BUSY Bar app settings locally.');

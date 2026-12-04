import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import net from 'node:net';
export const configPath=process.env.CODEXSTATUS_CONFIG||path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'CodexStatus','config.json');
export function loadConfig(){const config=JSON.parse(fs.readFileSync(configPath,'utf8'));for(const name of ['ingestToken','displayToken'])if(typeof config[name]!=='string'||config[name].length<32)throw new Error('Run companion setup first');if(net.isIP(config.bindHost)!==4)throw new Error('Configure an explicit LAN IPv4 address');for(const port of [config.ingestPort,config.displayPort])if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid configured port');return config;}

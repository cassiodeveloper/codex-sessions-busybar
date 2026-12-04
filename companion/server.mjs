import http from 'node:http';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {loadConfig} from './config.mjs';
import {SessionStore} from './events.mjs';
export function createCollector(config){
  const store=new SessionStore();
  let displayReads=0;
  const authorized=(provided,expected)=>{const a=Buffer.from(String(provided||'')),b=Buffer.from(expected);return a.length===b.length&&crypto.timingSafeEqual(a,b);};
  const reply=(res,code,value)=>{const body=JSON.stringify(value);res.writeHead(code,{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store','Connection':'close'});res.end(body);};
  const local=http.createServer(async(req,res)=>{
    if(req.url==='/health'&&req.method==='GET')return reply(res,200,{service:'codexstatus',pid:process.pid,events:store.events,sessions:store.list().length,displayReads});
    if(req.url!=='/events'||req.method!=='POST')return reply(res,404,{error:'not_found'});
    if(!authorized(req.headers['x-codex-ingest'],config.ingestToken))return reply(res,401,{error:'unauthorized'});
    let text='';
    try{
      for await(const part of req){text+=part;if(text.length>4096){reply(res,413,{error:'too_large'});return;}}
      const accepted=store.accept(JSON.parse(text));reply(res,accepted?200:202,{accepted});
    }catch{reply(res,400,{error:'invalid_event'});}
  });
  const lan=http.createServer((req,res)=>{
    if(req.url!=='/v1/sessions'||req.method!=='GET')return reply(res,404,{error:'not_found'});
    if(!authorized(req.headers['x-codex-token'],config.displayToken))return reply(res,401,{error:'unauthorized'});
    displayReads++;
    reply(res,200,{schema:1,sessions:store.list()});
  });
  local.requestTimeout=3000;lan.requestTimeout=3000;
  return {store,local,lan,async start(){
    await new Promise((resolve,reject)=>{local.once('error',reject);local.listen(config.ingestPort||17943,'127.0.0.1',resolve);});
    try{await new Promise((resolve,reject)=>{lan.once('error',reject);lan.listen(config.displayPort||17944,config.bindHost,resolve);});}catch(error){local.close();throw error;}
  },async stop(){await Promise.all([new Promise(resolve=>local.close(resolve)),new Promise(resolve=>lan.close(resolve))]);}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const collector=createCollector(loadConfig());
  await collector.start();
  console.log('Codex Sessions companion running. No cloud API and no conversation logging.');
  const stop=()=>{void collector.stop().then(()=>process.exit(0));};
  process.on('SIGINT',stop);process.on('SIGTERM',stop);
}

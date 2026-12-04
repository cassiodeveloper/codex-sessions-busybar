import http from 'node:http';
import {loadConfig} from './config.mjs';
import {normalizeHook} from './events.mjs';
// Observer only: never return policy decisions, context, prompts or tool data.
const observedAt=Date.now();
const finish=()=>{process.stdout.write('{}');};
try{
  let data='',oversized=false;
  for await(const part of process.stdin){if(oversized)continue;if(data.length+part.length>2*1024*1024){oversized=true;data='';continue;}data+=part;}
  const event=oversized?null:normalizeHook(JSON.parse(data),observedAt);
  data='';
  if(event){
    const config=loadConfig(),body=JSON.stringify(event);
    await new Promise(resolve=>{
      const request=http.request({host:'127.0.0.1',port:config.ingestPort||17943,path:'/events',method:'POST',headers:{'X-Codex-Ingest':config.ingestToken,'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}},response=>{response.resume();response.on('end',resolve);});
      const timer=setTimeout(()=>{request.destroy();resolve();},250);
      timer.unref();request.on('error',()=>{clearTimeout(timer);resolve();});request.on('close',()=>clearTimeout(timer));request.end(body);
    });
  }
}catch{ /* Monitoring failures never alter the Codex operation. */ }
finish();

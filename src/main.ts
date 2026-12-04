import {device} from '@shared/device';
import {screen,states,type Session} from './screen';
import manifest from './appmeta/manifest.json';
const APP=manifest.id;
let sessions:Session[]=[],selected='',endpoint='',token='',status='SETUP',details=false,stopped=false,polling=false,drawing=false,dirty=false,failures=0;
let timer:ReturnType<typeof setTimeout>|undefined;
let drawPromise:Promise<unknown>=Promise.resolve(),lastFrame='';
let lastElements:Record<string,string>={};
let unbind=()=>{};
const logFailure=()=>console.error(APP+': display request failed');
function draw():void{
  if(stopped)return;if(drawing){dirty=true;return;}dirty=false;
  const elements=screen(sessions,selected,status,details);
  const encoded=JSON.stringify(elements);if(encoded===lastFrame)return;
  const nextElements:Record<string,string>={};
  const updates=elements.filter(element=>{
    const value=JSON.stringify(element);nextElements[element.id]=value;
    return lastElements[element.id]!==value;
  });
  drawing=true;
  drawPromise=device.DisplayDraw({application_name:APP,priority:50,elements:updates}).then(()=>{lastFrame=encoded;lastElements=nextElements;},logFailure).then(()=>{drawing=false;if(dirty&&!stopped)draw();});
}
async function poll():Promise<void>{
  if(stopped||polling||!endpoint)return;
  if(timer!==undefined){clearTimeout(timer);timer=undefined;}polling=true;
  try{
    const response=await fetch(endpoint+'/v1/sessions',{headers:{'X-Codex-Token':token}});
    if(stopped)return;
    if(response.status===401){sessions=[];status='BAD KEY';failures++;}
    else{
      if(!response.ok)throw new Error('Companion response');
      const body=await response.json() as {schema:number;sessions:Session[]};if(stopped)return;
      if(body.schema!==1||!Array.isArray(body.sessions)||body.sessions.length>20)throw new Error('Invalid sessions');
      sessions=body.sessions.filter(row=>row&&/^[a-f0-9]{32}$/.test(row.id)&&Object.prototype.hasOwnProperty.call(states,row.state)&&typeof row.project==='string'&&/^[\x20-\x7e]{1,24}$/.test(row.project)&&Number.isFinite(row.ageSeconds)&&row.ageSeconds>=0).map(row=>({id:row.id,project:row.project,state:row.state,ageSeconds:Math.floor(row.ageSeconds)}));
      if(!sessions.some(row=>row.id===selected))selected=sessions[0]?.id||'';
      status=sessions.length?'CODEX':'NO SESSIONS';failures=0;
    }
  }catch{if(!stopped){sessions=[];status='NO BRIDGE';failures++;}}
  finally{polling=false;if(!stopped){draw();timer=setTimeout(()=>{void poll();},failures?Math.min(30000,5000*failures):2000);}}
}
function stop():void{
  if(stopped)return;stopped=true;if(timer!==undefined)clearTimeout(timer);
  setTimeout(unbind,0);
  void drawPromise.then(()=>device.DisplayClear({application_name:APP})).catch(logFailure);
}
async function load():Promise<void>{
  try{
    const settings=await device.AppsSettingsGet({app_id:APP});if(stopped)return;
    const values=settings.values,url=typeof values.companion_url==='string'?values.companion_url.trim().replace(/\/+$/,''):'';
    if(!/^http:\/\/[a-zA-Z0-9.-]+:[0-9]{2,5}$/.test(url)||typeof values.access_token!=='string'||values.access_token.length<32){status='SETUP';draw();return;}
    endpoint=url;token=values.access_token;status='CONNECT';draw();void poll();
  }catch{if(!stopped){status='SETUP';draw();}}
}
function main():void{
  unbind=listen('input',event=>{
    if(stopped)return;
    if(event.key==='back'&&event.action==='short'){stop();return;}
    if(event.key==='encoder'&&sessions.length){const index=Math.max(0,sessions.findIndex(row=>row.id===selected));selected=sessions[(index+event.delta+sessions.length)%sessions.length].id;draw();return;}
    if(event.key==='ok'&&event.action==='short'){details=!details;draw();return;}
    if(event.key==='start'&&event.action==='short'){if(endpoint)void poll();else void load();}
  });
  draw();void load();
}
main();

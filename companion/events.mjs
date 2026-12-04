import crypto from 'node:crypto';
export const EVENTS=['SessionStart','UserPromptSubmit','PreModelRequest','PreToolUse','PostToolUse','PermissionRequest','Stop','Interrupt','SessionEnd'];
const hash=value=>crypto.createHash('sha256').update(value).digest('hex').slice(0,32);
export function normalizeHook(input,at=Date.now()){
  if(!input||typeof input!=='object'||!EVENTS.includes(input.hook_event_name)||typeof input.session_id!=='string'||!input.session_id||input.session_id.length>256||input.agent_id)return null;
  const project=typeof input.cwd==='string'?input.cwd.replace(/\\/g,'/').replace(/\/+$/,'').split('/').pop():'Codex';
  return {session:hash(input.session_id),turn:typeof input.turn_id==='string'?hash(input.turn_id):'',event:input.hook_event_name,project:(project||'Codex').normalize('NFKD').replace(/[^\x20-\x7e]/g,'').slice(0,24),at};
}
const terminal=new Set(['done','interrupted','closed']);
const states={SessionStart:'idle',UserPromptSubmit:'working',PreModelRequest:'working',PreToolUse:'tool',PostToolUse:'working',PermissionRequest:'waiting',Stop:'done',Interrupt:'interrupted',SessionEnd:'closed'};
const priority={waiting:0,working:1,tool:1,interrupted:2,done:3,idle:4,stale:5};
export class SessionStore{
  constructor({limit=40,staleMs=600000,retentionMs=3600000,now=()=>Date.now()}={}){this.rows=new Map();this.limit=limit;this.staleMs=staleMs;this.retentionMs=retentionMs;this.now=now;this.events=0;}
  accept(event){
    const now=this.now();
    if(!event||!/^[a-f0-9]{32}$/.test(event.session)||!/^(?:[a-f0-9]{32})?$/.test(event.turn)||!EVENTS.includes(event.event)||typeof event.project!=='string'||!/^[\x20-\x7e]{1,24}$/.test(event.project)||!Number.isFinite(event.at)||event.at>now+30000||event.at<now-60000)return false;
    const previous=this.rows.get(event.session);
    if(previous&&event.at<previous.at)return false;
    if(previous?.turn&&event.turn&&previous.turn!==event.turn&&terminal.has(states[event.event]))return false;
    // Asynchronous hooks can settle out of order. Terminal states are sticky
    // within a turn; a late tool/model hook must not reopen a completed turn.
    if(previous&&terminal.has(previous.state)&&event.turn===previous.turn&&!['SessionStart','SessionEnd','Stop','Interrupt'].includes(event.event))return false;
    const state=previous?.state==='waiting'&&['PreToolUse','PostToolUse'].includes(event.event)?'waiting':states[event.event];
    const project=previous&&!['SessionStart','UserPromptSubmit'].includes(event.event)?previous.project:event.project;
    this.rows.set(event.session,{id:event.session,turn:event.turn,project,state,at:event.at});
    this.events++;
    while(this.rows.size>this.limit){const oldest=[...this.rows.values()].sort((a,b)=>a.at-b.at)[0];this.rows.delete(oldest.id);}
    return true;
  }
  list(){
    const now=this.now();
    for(const[id,row]of this.rows)if(now-row.at>this.retentionMs)this.rows.delete(id);
    return [...this.rows.values()].filter(row=>row.state!=='closed').map(row=>({id:row.id,project:row.project,state:!terminal.has(row.state)&&now-row.at>this.staleMs?'stale':row.state,ageSeconds:Math.max(0,Math.floor((now-row.at)/1000))})).sort((a,b)=>priority[a.state]-priority[b.state]||a.ageSeconds-b.ageSeconds).slice(0,20);
  }
}

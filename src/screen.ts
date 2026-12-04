import {column, render, textWidth} from '@busy-app/busy-lib';
import type {device} from '../shared/device';

export type Session = {id:string;project:string;state:string;ageSeconds:number};
export const states:Record<string,[string,string]> = {
  working:['WORKING','#40BBFFFF'], tool:['TOOL','#40BBFFFF'],
  waiting:['WAIT','#FFB547FF'], done:['DONE','#43DF8CFF'],
  interrupted:['STOPPED','#FFB547FF'], idle:['IDLE','#8A98AAFF'], stale:['NO DATA','#8A98AAFF']
};
const WHITE='#EBF4FFFF', MUTED='#FFFFFF99', WIDTH=140;
const scroll={scroll_start_delay:1500,scroll_repeat_delay:2500};
const hints:Record<string,string>={
  working:'Model activity',tool:'Running a tool',waiting:'Check approval in Codex',
  done:'Turn ended',interrupted:'Turn interrupted',idle:'Ready for a prompt',stale:'No recent events',
  SETUP:'Set URL + token in web UI',CONNECT:'Connecting to companion',
  'NO BRIDGE':'Start companion on PC','BAD KEY':'Check display token',
  'NO SESSIONS':'Send a prompt in Codex'
};
function age(seconds:number):string{
  if(seconds<60)return seconds+'s ago';
  if(seconds<3600)return Math.floor(seconds/60)+'m ago';
  return Math.floor(seconds/3600)+'h ago';
}
export function screen(sessions:Session[],selected:string,status:string,details:boolean):Parameters<typeof device.DisplayDraw>[0]['elements']{
  const index=Math.max(0,sessions.findIndex(row=>row.id===selected)),item=sessions[index];
  const [label,color]=item?states[item.state]:[status,'#8A98AAFF'];
  const position=item?(index+1)+'/'+sessions.length:'';
  const project=item?item.project:status==='SETUP'?'OPEN WEB UI':status==='NO BRIDGE'?'START PC':'CODEX';
  const front=render(column({justify:'center',align:'start',gap:2,width:56,height:16},[
    {type:'text',id:'front_state',text:label+(position?' '+position:''),font:'tiny',color,
      width:56,scroll_rate:textWidth(label+(position?' '+position:''),'tiny')>56?450:0,...scroll},
    {type:'text',id:'front_project',text:project,font:'small',color:WHITE,width:56,
      scroll_rate:textWidth(project,'small')>56?600:0,...scroll}
  ]));
  for(const element of front){element.x=(element.x||0)+16;element.timeout=0;}
  const text=(id:string,value:string,y:number)=>({id,type:'text' as const,display:'back' as const,
    x:4,y,align:'top_left' as const,text:value,font:'small' as const,color:WHITE,timeout:0});
  const active=sessions.filter(row=>row.state==='working'||row.state==='tool').length;
  const waiting=sessions.filter(row=>row.state==='waiting').length;
  return [
    ...front,
    {id:'front_terminal',type:'rectangle',display:'front',x:0,y:2,width:13,height:12,
      fill:'solid',fill_colors:['#000000FF'],border_width:1,border_color:color,timeout:0},
    {id:'front_prompt',type:'text',display:'front',x:2,y:5,align:'top_left',text:item?.state==='waiting'?'!':'>_',font:'tiny',color,timeout:0},
    text('back_title','CODEX',3),
    {...text('back_position',position?'SESSION '+position:'DESKTOP + CLI',3),x:144,align:'top_right',color:MUTED},
    {id:'back_rule',type:'rectangle',display:'back',x:4,y:16,width:WIDTH,height:1,
      fill:'solid',fill_colors:['#FFFFFF55'],border_width:0,timeout:0},
    {...text('back_state',label,21),font:'large'},
    {...text('back_project',item?item.project:'Codex Sessions',36),width:WIDTH,
      scroll_rate:textWidth(item?item.project:'Codex Sessions','small')>WIDTH?600:0,...scroll},
    {...text('back_detail',item&&details?'ID '+item.id.slice(0,12):hints[item?item.state:status]||'Waiting for hooks',48),color:MUTED},
    {...text('back_activity',item?age(item.ageSeconds)+'  |  '+active+' active  '+waiting+' wait':'Local session monitor',59),color:MUTED},
    {...text('back_controls','WHEEL select  OK info  BACK exit',71),font:'tiny',color:'#FFFFFF88'}
  ];
}

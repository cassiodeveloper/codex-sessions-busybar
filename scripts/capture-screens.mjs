import fs from 'node:fs';
import {png} from './png.mjs';
const address=process.argv[2];
if(!address||!process.env.BUSY_BAR_TOKEN)throw new Error('Provide device URL and BUSY_BAR_TOKEN environment variable');
fs.mkdirSync('screenshots',{recursive:true});
for(const[name,width,height,index]of[['front',72,16,0],['back',160,80,1]]){
  const res=await fetch(new URL('/api/screen?display='+index,address),{headers:{'X-API-Token':process.env.BUSY_BAR_TOKEN},signal:AbortSignal.timeout(8000)});
  if(!res.ok)throw new Error('Capture HTTP '+res.status);
  const raw=Buffer.from((await res.text()).trim(),'base64'),rgba=Buffer.alloc(width*height*4);
  if(raw.length!==(index===0?width*height*3:width*height/2))throw new Error('Unexpected framebuffer size');
  for(let i=0;i<width*height;i++){
    if(index===0){rgba[i*4]=raw[i*3+2];rgba[i*4+1]=raw[i*3+1];rgba[i*4+2]=raw[i*3];}
    else {const gray=(i%2===0?raw[i>>1]&15:raw[i>>1]>>4)*17;rgba.fill(gray,i*4,i*4+3);}
    rgba[i*4+3]=255;
  }
  fs.writeFileSync('screenshots/'+name+'-1.png',png(width,height,rgba));
  console.log('Captured '+name+' '+width+'x'+height);
}

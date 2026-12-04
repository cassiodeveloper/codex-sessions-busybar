import fs from 'node:fs';
const path=new URL('../node_modules/@busy-app/cli/dist/lib/fontMapsPlugin.js',import.meta.url);
if(fs.existsSync(path)){
  const text=fs.readFileSync(path,'utf8');
  const original="'${resolve(maps, `${f}.json`)}'";
  const fixed="${JSON.stringify(resolve(maps, `${f}.json`))}";
  if(text.includes(original))fs.writeFileSync(path,text.replace(original,fixed));
}

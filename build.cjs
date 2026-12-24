// Generate a self-contained offline copy with only built-in Node modules.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file));
const code=file=>read(file).toString('utf8');
let html=code('index.html');
const scripts=[];
html=html.replace(/<link rel="stylesheet" href="(.+?)">/,(_,file)=>'<style>\n'+code(file)+'\n</style>')
  .replace(/<script defer src="(.+?)"><\/script>/g,(_,file)=>{
    if(file.startsWith('vendor/'))scripts.push('/*\n'+code('vendor/LICENSE')+'\n*/');
    scripts.push(code(file));return '';
  })
  .replace('</body>',()=>'<script>\n'+scripts.join('\n')+'\n</script>\n</body>')
  .replace(/assets\/[a-z-]+\.(svg|png)/g,(file,ext)=>{
    const mime=ext==='svg'?'image/svg+xml':'image/png';
    return 'data:'+mime+';base64,'+read(file).toString('base64');
  });
if(html.includes('assets/') || scripts.length!==8)throw new Error('Missing resource');
const out=path.join(__dirname,'Супер Ярік.html');
fs.writeFileSync(out,html);
console.log(out,fs.statSync(out).size,'bytes');

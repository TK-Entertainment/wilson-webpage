// 每層 svg 拍成透明底的 2 倍圖：node shots.mjs <資料夾> <第幾組/共幾組>
import {open} from './cdp.mjs';import fs from 'fs';import path from 'path';
const [,,dir,part='0/1']=process.argv;const [p,n]=part.split('/').map(Number);const f=fs.readdirSync(dir).filter(x=>x.endsWith('.svg')).sort().filter((x,i)=>i%n==p);
const b=await open(720,1200,{dpr:2});await b.go('about:blank');await b.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
for(const x of f){await b.ev(`document.documentElement.innerHTML='<body style="margin:0;background:none">'+${JSON.stringify(fs.readFileSync(path.join(dir,x),'utf8'))}`);await b.wait(60);const r=await b.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(dir,x.replace('.svg','.png')),Buffer.from(r.data??r.result.data,'base64'))}
b.close();

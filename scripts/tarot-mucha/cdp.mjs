import {spawn} from 'node:child_process';import fs from 'node:fs';
export async function open(w,h,{dpr=1,mobile=false}={}){
 const port=9400+Math.floor(Math.random()*500);const dir=process.cwd()+'/prof-'+port;
 const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+dir,'--no-first-run','--hide-scrollbars','--allow-file-access-from-files',`--window-size=${w},${h}`,'about:blank'],{stdio:'ignore'});
 let ws;for(let i=0;i<60;i++){try{const l=await(await fetch(`http://127.0.0.1:${port}/json`)).json();ws=l.find(t=>t.type=='page').webSocketDebuggerUrl;break}catch{await new Promise(r=>setTimeout(r,200))}}
 const s=new WebSocket(ws);await new Promise(r=>s.onopen=r);let id=0;const P=new Map();const errs=[];
 s.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){P.get(m.id)?.(m);P.delete(m.id)}else if(m.method=='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method=='Runtime.consoleAPICalled'&&m.params.type=='error')errs.push(m.params.args.map(a=>a.value||a.description).join(' '))};
 const send=(method,params={})=>new Promise((r,j)=>{const i=++id;P.set(i,m=>m.error?j(new Error(method+m.error.message)):r(m.result));s.send(JSON.stringify({id:i,method,params}))});
 await send('Page.enable');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:dpr,mobile});if(mobile)await send('Emulation.setTouchEmulationEnabled',{enabled:true});
 const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description);return r.result.value};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 return{send,ev,errs,wait,go:async u=>{await send('Page.navigate',{url:u});for(let i=0;i<150;i++){await wait(200);if(await ev('document.readyState')=='complete')break}},shot:async f=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(f,Buffer.from(r.data,'base64'))},close:()=>{s.close();ch.kill()}}}

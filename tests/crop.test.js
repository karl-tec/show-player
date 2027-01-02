const {chromium}=require('playwright'),cp=require('child_process'),fs=require('fs');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)},zz=ms=>new Promise(r=>setTimeout(r,ms)),PORT='8150',url=`http://127.0.0.1:${PORT}/`;
const K=fs.mkdtempSync('/tmp/crop')+'/p';cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K}`);
// 6 s silence, then a tone, so the cropped wave can be recognised
cp.execSync('ffmpeg -loglevel error -y -f lavfi -i "sine=440:duration=40" -af "volume=0:enable=\'lt(t,6)\'" part.mp3');
const s=cp.spawn('python3',[K+'/server/server.py','--port',PORT]);process.on('exit',()=>s.kill());
(async()=>{
await zz(700);const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errs=[];
const open=async(o,u=url)=>{const p=await(await b.newContext(o)).newPage();await p.addInitScript(()=>{window.els=[];const A=window.Audio;window.Audio=function(...a){const e=new A(...a);window.els.push(e);return e}});p.on('pageerror',e=>errs.push(e.message));await p.goto(u);return p};
const at=p=>p.evaluate(()=>window.els.filter(e=>!e.paused).map(e=>e.currentTime)),secs=t=>t.replace('-','').split(':').reduce((a,x)=>a*60+ +x,0),near=(x,y,d=.35)=>Math.abs(x-y)<=d;
const A=await open({viewport:{width:1280,height:900},userAgent:'Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36'});await A.mouse.click(5,5);await zz(6500);
await A.setInputFiles('#files',['part.mp3','q/ding.mp3','q/s2.mp3']);await zz(4500);
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/143.0 Mobile Safari/537.36'};
const R=await open(PHONE),P=await open(PHONE,url+'play'),O=await open({viewport:{width:1200,height:240}},url+'obs-overlay.html#live');await zz(1500);
const pad=(p,i)=>p.locator('.pad').nth(i),setup=async(p,v)=>{if(await p.isVisible('#tools')!==v)await p.click('#mode');await zz(100)},crop=async(p,i,a,z)=>{await setup(p,true);await pad(p,i).click();await p.click('#pCrop');await zz(150);if(a!=null){await p.fill('#cA',a);await p.press('#cA','Enter')}if(z!=null){await p.fill('#cB',z);await p.press('#cB','Enter')}};
await crop(A,0);ok(await A.inputValue('#cA')==='0:00.0'&&/^0:40\.\d$/.test(await A.inputValue('#cB')),'starts with the whole file');
await A.click('#cA1');ok(await A.inputValue('#cA')==='0:00.1','+0.1');await A.click('#cA0');await A.click('#cA0');ok(await A.inputValue('#cA')==='0:00.0','not before the file starts');
const w=await A.locator('#cWave').boundingBox();const drag=async(x0,x1)=>{await A.mouse.move(w.x+x0*w.width,w.y+60);await A.mouse.down();await A.mouse.move(w.x+x1*w.width,w.y+60,{steps:5});await A.mouse.up()};
await drag(.005,.25);await drag(.995,.5);ok(near(secs(await A.inputValue('#cA')),10,.3)&&near(secs(await A.inputValue('#cB')),20,.3),'handles: '+await A.inputValue('#cA')+' to '+await A.inputValue('#cB'));
await A.screenshot({path:'crop.png'});
await A.click('#cAL');await zz(700);let t=await at(A);ok(t.length===1&&near(t[0],10.7,.5),'listen from the start: '+t);ok(await A.textContent('#cAL')==='Stop','button stops it');await A.click('#cAL');await zz(100);ok((await at(A)).length===0,'stopped');
await A.click('#cBL');await zz(3500);ok((await at(A)).length===0&&await A.textContent('#cBL')==='Last 3 s','the last 3 seconds end at the end');
await A.fill('#cA','0:19');await A.press('#cA','Enter');await A.fill('#cB','5');await A.press('#cB','Enter');ok(await A.inputValue('#cA')==='0:00.0'&&await A.inputValue('#cB')==='0:05.0','a typed end before the start counts');await A.click('#cB0');ok(await A.inputValue('#cB')==='0:04.9','-0.1 at the end');await A.click('#cNo');await zz(200);ok(await pad(A,0).locator('.time').innerText()==='0:40','cancel changes nothing');
await crop(A,0,'10','0:14');await A.click('#cOk');await zz(1500);ok(await pad(A,0).locator('.time').innerText()==='0:04','the button shows the new length');
await setup(A,false);ok(await A.innerText('#dur')==='0:04'&&await R.locator('.pad .time').first().innerText()==='0:04'&&await P.locator('.pad .time').first().innerText()==='0:04','same length on the other devices');
await pad(A,0).dblclick();await zz(1000);t=await at(A);ok(near(t[0],11,.5),'plays from the cropped start: '+t);ok(near(secs(await A.innerText('#left')),3,1)&&near(secs(await R.innerText('#left')),3,1)&&near(secs(await P.innerText('#playing strong')),3,1),'time left everywhere');ok(near(secs(await O.innerText('#left')),3,1)&&await O.innerText('#dur')==='0:04','OBS too');
await zz(3500);ok((await at(A)).length===0&&await A.locator('.pad.on').count()===0,'stops at the cropped end');
// queue goes on at the cropped end
await A.click('#qMode');await pad(A,2).click();await A.click('#qMode');await pad(A,0).dblclick();await zz(4800);t=await at(A);ok(await pad(A,2).evaluate(e=>e.classList.contains('on'))&&t[0]<1.5,'the queue goes on at the cropped end: '+t);await A.dblclick('#stopAll');await zz(300);
// jump on the wave, also from a remote
const v=await A.locator('#wave').boundingBox();await pad(A,0).click();await zz(700);await pad(A,0).dblclick();await zz(300);await A.mouse.dblclick(v.x+v.width*.5,v.y+30);await zz(200);t=await at(A);ok(near(t[0],12.2,.45),'a jump stays inside the crop: '+t);await A.dblclick('#stopAll');await zz(300);
// repeat inside the crop, changed by a remote while it plays
await setup(A,true);await pad(A,0).click();await A.click('#pLoop');await A.click('#pDone');await setup(A,false);await pad(A,0).dblclick();await zz(5200);t=await at(A);ok(t.length===1&&near(t[0],11.2,.6),'repeats inside the crop: '+t);
await setup(R,true);await pad(R,0).click();await R.click('#pCrop');ok(/Stop .part. first/.test(await R.innerText('#toast'))&&!await R.isVisible('#cropDlg'),'a playing song cannot be cropped');await R.click('#pDone');await A.dblclick('#stopAll');await zz(700);
await crop(R,0,'20','25');ok(/on this device/.test(await R.textContent('#cNote')),'a remote says where the preview plays');await R.screenshot({path:'crop-phone.png'});ok(await R.evaluate(()=>{const d=document.querySelector('#cropDlg');return d.scrollWidth<=d.clientWidth&&[...d.querySelectorAll('.cut .btn,.cut input')].every(b=>b.scrollWidth<=b.clientWidth+1)}),'fits the phone');await R.click('#cOk');await zz(1200);await pad(A,0).dblclick();await zz(700);t=await at(A);ok(near(t[0],20.7,.5),'a crop from another device counts: '+t);
await R.click('#toast button');await zz(1200);ok(await pad(P,0).locator('.time').count()===1&&await R.locator('.pad .time').first().innerText()!=='0:05','undo');await A.dblclick('#stopAll');
// kept, switch, whole file
const js=()=>JSON.parse(fs.readFileSync(cp.execSync(`find ${K}/music -name show-settings.json`).toString().split('\n')[0])).tabs[0].pads[0];ok(js().from===10&&js().to===14&&js().dur>39,'stored with the show, the full length too');ok(fs.statSync(cp.execSync(`find ${K}/music -name part.mp3`).toString().trim()).size===fs.statSync('part.mp3').size,'the song file is unchanged');
await A.reload();for(let i=0;i<30&&!/this device/.test(await A.textContent('#snd'));i++)await zz(200);await zz(300);ok(await pad(A,0).locator('.time').innerText()==='0:04','kept after a reload');
await setup(A,true);await A.click('#setBtn');await A.locator('[data-k=crop]').uncheck();await A.click('#setDone');await pad(A,0).click();ok(!await A.isVisible('#pCrop'),'can be switched off');await A.click('#pDone');await A.click('#setBtn');await A.locator('[data-k=crop]').check();await A.click('#setDone');
await crop(A,0);await A.click('#cAll');await A.click('#cOk');await zz(300);ok(await pad(A,0).locator('.time').innerText()==='0:40','back to the whole file');
// a short sound, without the server
const L=await open({viewport:{width:1100,height:800}},'file://'+process.env.WORK+'/app/index.html');await L.setInputFiles('#files',['q/ding.mp3']);await zz(1500);await crop(L,0,'0.5','1.2');await L.click('#cOk');await setup(L,false);const t0=Date.now();await pad(L,0).dblclick();await L.waitForFunction(()=>document.querySelector('.pad.on'));await L.waitForFunction(()=>!document.querySelector('.pad.on'));ok(near(Date.now()-t0,750,350),'a 0.7 s piece of a sound: '+(Date.now()-t0)+' ms');await L.reload();await zz(600);ok(await pad(L,0).locator('.time').innerText()==='0:01','kept without the server');
console.log('errors',errs,'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)})

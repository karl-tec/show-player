const {chromium}=require('playwright'),cp=require('child_process'),fs=require('fs');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)},zz=ms=>new Promise(r=>setTimeout(r,ms)),PORT='8149',url=`http://127.0.0.1:${PORT}/`;
const K=fs.mkdtempSync('/tmp/pho')+'/p';cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K}`);
let s;const run=()=>{s=cp.spawn('python3',[K+'/server/server.py','--port',PORT])};run();process.on('exit',()=>s.kill());
(async()=>{
await zz(700);const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errs=[],wrote=[];
const open=async(o,u=url)=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(u);return p};
const PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/143.0 Mobile Safari/537.36'};
const E=await open(PHONE,url+'play');await zz(400);ok(/no show yet/.test(await E.innerText('#pads')),'empty server: a plain message');
const A=await open({viewport:{width:1280,height:800},userAgent:'Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36'});await A.mouse.click(5,5);await zz(6500);
await A.click('#run2');await A.fill('#rText','1. Opening → Sketch 1\n2. First dance\n3. Sketch 1\n Headset 1: Kim\n Headset 2: Robin\n4. Sketch 2\n Headset 1: Sam\n5. Finale with a rather long name for a part');await A.click('#rBuild');
const part=(p,i)=>p.locator('#tabs [role=tab]').nth(i).click(),on=p=>p.locator('.pad.on').count(),dbl=async(p,l)=>{await l.tap();await zz(90);await l.tap()};
await part(A,1);await A.setInputFiles('#files',['q/s1.mp3','q/s2.mp3','q/ding.mp3']);await zz(2500);await part(A,2);await A.setInputFiles('#files',['q/s3.mp3']);await zz(3000);
await A.click('#phones');ok(/\/play$/.test(await A.textContent('#phPlay'))&&/\/view$/.test(await A.textContent('#phView')),'the player shows the address');await A.click('#phDone');await A.click('#mode');await A.click('#liveBack');
const P=await open(PHONE,url+'play'),M=await open(PHONE,url+'play');P.on('request',r=>{if(r.method()!=='GET')wrote.push(r.method()+' '+new URL(r.url()).pathname)});M.on('request',r=>{if(r.method()!=='GET')wrote.push('mics '+r.url())});await zz(900);
const liveP=p=>p.innerText('#live span'),sel=p=>p.innerText('#tabs [aria-selected=true]');
ok(await liveP(P)==='1. Opening'&&await liveP(M)==='1. Opening','two phones show the live part');ok(await P.locator('#tabs button').count()===5&&await sel(P)==='1. Opening','all parts, opened at the live one');ok(/No sounds/.test(await P.innerText('#pads')),'a part without sounds says so');
ok(await P.locator('canvas,input,select,textarea,a').count()===0,'no wave, nothing to set up');
await part(P,1);await zz(200);ok((await P.locator('.pad b').allTextContents()).join()==='s1,s2,ding','the buttons of the part');ok(await liveP(M)==='1. Opening'&&await liveP(A)==='1. Opening','looking around does not move the live part');
await P.locator('.pad').first().tap();await zz(700);ok(await on(A)===0,'one tap does nothing');
await dbl(P,P.locator('.pad').first());await zz(1200);ok(await on(A)===1&&await on(P)===1,'double tap starts it on the PC');ok(await liveP(P)==='2. First dance'&&await liveP(M)==='2. First dance','a song moves the live part');
ok(/s1/.test(await P.innerText('#playing span'))&&/^0:[23]\d$/.test(await P.innerText('#playing strong')),'shows the song and the time left: '+await P.innerText('#playing strong'));
const d=await P.innerText('.pad.on .time'),e=await A.innerText('.pad.on .time');ok(Math.abs(+d.split(':')[1]-+e.split(':')[1])<=1,`same time as the PC: ${d} / ${e}`);
await dbl(P,P.locator('.pad').nth(2));await zz(600);ok(await on(P)===2&&/s1 \+1/.test(await P.innerText('#playing span')),'a sound plays on top');await P.screenshot({path:'phone-play.png'});
await part(P,2);await zz(200);ok(await P.isVisible('#playing')&&await P.isVisible('#back'),'the song stays visible from another part');await P.screenshot({path:'phone-play2.png'});await P.tap('#back');ok(await sel(P)==='2. First dance\nLive'||await sel(P)==='2. First dance','back to the live part');
await dbl(P,P.locator('.pad').first());await zz(900);ok(await on(A)===0&&await on(P)===0,'double tap stops it');
await A.dblclick('#liveGo');await zz(500);ok(/^3\. Sketch 1/.test(await sel(P))&&await P.innerText('#box')===await M.innerText('#box')&&/Kim/.test(await M.innerText('#box'))&&/Sam\nTake over from Kim/.test(await M.innerText('#box')),'both move along with the show, mics below the buttons');ok(await P.evaluate(()=>document.querySelector('#box').getBoundingClientRect().top>=document.querySelector('.pad').getBoundingClientRect().bottom),'mics are below the buttons');await P.screenshot({path:'phone-mics.png'});await part(P,0);ok(/Mics of this part/.test(await P.innerText('#box'))&&/Hand out now for\n3\. Sketch 1/.test(await P.innerText('#box')),'another part shows its own mics');await P.tap('#back');
await dbl(P,P.locator('.pad').first());await zz(700);await dbl(P,P.locator('#stop'));await zz(700);ok(await on(A)===0&&!await P.isVisible('#playing'),'stop all');
// the page only for viewing
const V=await open(PHONE,url+'view'),sent=[];V.on('request',r=>{if(r.method()!=='GET')sent.push(r.url())});await zz(900);
ok(await V.isVisible('#only')&&!await P.isVisible('#only')&&await liveP(V)===await liveP(P)&&await V.innerText('#box')===await P.innerText('#box'),'view page: the same live part and mics');
await dbl(V,V.locator('.pad').first());await zz(700);ok(await on(A)===0&&/only for viewing/.test(await V.innerText('#toast')),'a double tap starts nothing');
await dbl(P,P.locator('.pad').first());await zz(900);ok(await on(V)===1&&await V.isVisible('#playing')&&await V.locator('#stop').count()===0&&Math.abs(+(await V.innerText('#playing strong')).split(':')[1]-+(await P.innerText('#playing strong')).split(':')[1])<=1,'it shows the running song and time, without a stop button');await V.screenshot({path:'phone-view.png'});
await dbl(V,V.locator('.pad').first());await V.evaluate(()=>{for(const k of ['Enter',' ','1','Escape'])dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}))});await zz(700);ok(await on(A)===1,'and it cannot stop it');
await part(V,1);await zz(200);ok(await liveP(A)===await liveP(P)&&/^3\./.test(await liveP(V)),'looking around changes nothing');await dbl(P,P.locator('#stop'));await zz(700);ok(await on(V)===0&&!sent.length,'it follows the stop and never sends anything '+sent);
// changes made on the PC arrive
await A.click('#mode');await A.locator('.pad').first().click();await A.fill('#pName','New name');await A.click('#pDone');await zz(1500);ok(await P.innerText('.pad b')==='New name','a renamed button arrives');
await A.click('#setBtn');await A.locator('[data-k=remote]').uncheck();await zz(400);await dbl(P,P.locator('.pad').first());await zz(500);ok(await on(A)===0&&/switched off/.test(await P.innerText('#toast')),'remote control off');await A.locator('[data-k=remote]').check();
await A.locator('[data-k=phones]').uncheck();await zz(400);ok(/switched off/.test(await P.innerText('#pads'))&&/switched off/.test(await M.innerText('#pads'))&&!await P.isVisible('#live'),'phone pages off');await A.locator('[data-k=phones]').check();await zz(400);ok(await P.locator('.pad').count()===1,'and on again');
await A.locator('[data-k=mics]').uncheck();await zz(400);ok(/3\. Sketch 1/.test(await liveP(P))&&!await P.isVisible('#box'),'mics can be switched off');await A.locator('[data-k=mics]').check();await A.click('#setDone');await A.click('#mode');
ok((await fetch(url+'mics')).status===404,'the separate mic page is gone');
// connection
s.kill();await zz(800);ok(await P.isVisible('#state')&&await M.isVisible('#state'),'a lost connection is shown');run();await zz(4500);ok(!await P.isVisible('#state')&&await P.locator('.pad').count()===1&&/^3\./.test(await liveP(P)),'and it comes back by itself');
await A.close();await zz(1500);await dbl(P,P.locator('.pad').first());await zz(500);ok(/not connected/.test(await P.innerText('#toast')),'says when the PC is missing');
for(const w of [320,390,844]){await P.setViewportSize({width:w,height:w>800?390:700});await zz(100);ok(await P.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('button')].every(b=>b.offsetHeight===0||b.offsetHeight>=48)),`fits ${w} wide with large buttons`)}
ok([...new Set(wrote)].join()==='POST /api/do','the pages send only start and stop: '+[...new Set(wrote)]);
console.log('errors',errs,'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)})

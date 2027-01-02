const {chromium}=require('playwright'),cp=require('child_process'),fs=require('fs');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)},zz=ms=>new Promise(r=>setTimeout(r,ms)),PORT='8147',url=`http://127.0.0.1:${PORT}/`;
const K=fs.mkdtempSync('/tmp/mic')+'/p';cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K}`);
const s=cp.spawn('python3',[K+'/server/server.py','--port',PORT]);process.on('exit',()=>s.kill());
const TEXT=`SUMMER GALA PROGRAMM 2030

1. WELCOME / SPEECH → THE FOUR CLOWNS

2. MARCH

3. HAT DANCE
ANNOUNCEMENT IDA+KIDS
HEADSET 8\tIDA
HEADSET 9\tOTTO
HEADSET 10\tFINN
4. THE FOUR CLOWNS
ANNOUNCEMENT IDA+KIDS
HEADSET 8\tIDA
HEADSET 9\tOTTO
HEADSET 10\tFINN
THE FOUR CLOWNS
HEADSET 1\tMARA
HEADSET 2\tNILS
HEADSET 7\tNILS GUITAR
1
5. POP MEDLEY → HOME IMPROVEMENT
ANNOUNCEMENT
HEADSET 6\tPIA
HEADSET 8\tEMIL
HEADSET 9\tOTTO
6. HOME IMPROVEMENT
ANNOUNCEMENT
MOD\tBRUNO
HOME IMPROVEMENT
HEADSET 1\tMARA
HEADSET 2\tJULE
7. MAGIC
ANNOUNCEMENT
5\tTILL
1\tCARLA
2\tJULE`;
(async()=>{
await zz(700);const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errs=[];
const open=async(o,u=url)=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>r.status()>=400&&!/show-settings/.test(r.url())&&errs.push(r.status()+' '+r.url()));await p.goto(u);return p};
const A=await open({viewport:{width:1280,height:800},userAgent:'Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36'});await A.mouse.click(5,5);await zz(6500);
const H=await open({viewport:{width:390,height:844}},url+'play'),O=await open({viewport:{width:1920,height:1080}},url+'obs-mics.html#live');
const R=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/143.0 Mobile Safari/537.36'});
await zz(500);
await A.click('#run2');await A.fill('#rText',TEXT);const note=await A.textContent('#rNote');console.log(note);
ok(/^7 parts, 18 mics\./.test(note),'parts and mics are counted');ok(/looks like a title/.test(note),'title is left out');ok(/5, 1, 2 are read as “HEADSET 5”/.test(note),'bare numbers are headsets');
await A.click('#rBuild');await zz(400);await A.click('#mode');await zz(200);
const part=(p,i)=>p.locator('#tabs [role=tab]').nth(i).click(),go=async(p,i)=>{await part(p,i);await p.dblclick('#liveGo')},live=p=>p.locator('#live span').innerText(),T=(p,q)=>p.locator(q).innerText();
ok(await live(A)==='1. WELCOME / SPEECH'&&await A.innerText('#liveGo')==='Go live with next part','the first part is live to begin with');
await part(A,0);await zz(200);let t=await T(A,'#mics');ok(/No mics\./.test(t)&&/Hand out now for\n4\. THE FOUR CLOWNS/.test(t)&&/MARA/.test(t),'arrow: hand out now');ok(/Next mics\n3\. HAT DANCE/.test(t),'next skips parts without mics');
await part(A,3);await zz(900);ok(/Live\n1\./.test(await T(H,'body'))&&/Now\n1\./.test(await T(O,'#box')),'looking at a part on the PC changes neither OBS nor the phone page');ok(await live(A)==='1. WELCOME / SPEECH'&&/^1\./.test(await live(R)),'every device still shows what is live');await A.screenshot({path:'mics-look.png'});
await A.click('#liveGo');await zz(800);ok(await live(A)==='1. WELCOME / SPEECH','one tap does not move it');await A.click('#liveBack');ok(await A.locator('#tabs [aria-selected=true] span').nth(1).innerText()==='WELCOME / SPEECH','back to the live part');
await go(A,3);await zz(1200);ok(await live(A)==='4. THE FOUR CLOWNS'&&/^4\./.test(await live(R)),'live moved on all devices');t=await T(A,'#mics');ok(/EMIL\nTake over from IDA after this part/.test(t),'handover: '+t.split('Next mics')[1].replace(/\n+/g,' / '));ok(!/OTTO\nTake/.test(t),'the same person keeps the mic without a note');
ok(/Live\n4\. THE FOUR CLOWNS/.test(await T(H,'body'))&&/Take over from IDA/.test(await T(H,'body')),'phone page follows');ok(/EMIL\nfrom IDA after this part/.test(await T(O,'#box'))&&/HEADSET 8/.test(await T(O,'#box')),'OBS page shows numbers, names and handovers');
await O.screenshot({path:'mics-obs.png'});await H.screenshot({path:'mics-page.png',fullPage:true});await A.screenshot({path:'mics-player.png'});
ok(await O.evaluate(()=>{const r=document.querySelector('#box').getBoundingClientRect();return r.bottom<=innerHeight&&r.right<=innerWidth}),'OBS list fits the picture');
for(const [w,h] of [[600,900],[1280,720],[400,300]]){await O.setViewportSize({width:w,height:h});await zz(150);ok(await O.evaluate(()=>{const b=document.querySelector('#box');return b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().bottom<=innerHeight+1&&[...document.querySelectorAll('p span')].every(x=>(r=>(r.selectNodeContents(x),r.getBoundingClientRect().height<parseFloat(getComputedStyle(x).fontSize)*2))(document.createRange()))}),`OBS list fits ${w} x ${h} and mic names stay on one line`)}
await A.dblclick('#liveGo');await zz(900);ok(/^5\./.test(await live(A))&&await A.locator('#tabs [aria-selected=true] span').nth(1).innerText().then(t=>t.includes('POP MEDLEY')),'next part live, and the view moves along');t=await T(A,'#mics');ok(/JULE\nLast worn by NILS/.test(t),'who to collect a free mic from');
ok(await R.locator('#tabs [aria-selected=true]').innerText().then(t=>t.includes('POP MEDLEY')),'remote moves along');ok(await R.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'remote fits the phone');
await R.screenshot({path:'mics-remote.png'});
await part(R,5);await zz(500);ok(/Live\n5\./.test(await T(H,'body')),'looking at another part on a remote changes nothing');
await R.dblclick('#liveGo');await zz(700);ok(/Live\n6\./.test(await T(H,'body'))&&/^6\./.test(await live(A)),'a remote can move it');ok(/CARLA\nTake over from MARA/.test(await T(H,'body')),'bare number 1 is headset 1');
await part(A,5);
// round trip and tapping
await A.click('#mode');await A.click('#run');const out=await A.inputValue('#rText');ok(/1\. WELCOME \/ SPEECH → THE FOUR CLOWNS\n2\. MARCH/.test(out)&&/   HEADSET 2: JULE/.test(out),'text can be copied out');
await A.fill('#rText',out);await A.click('#rBuild');await zz(300);await A.click('#run');ok(await A.inputValue('#rText')===out,'text stays the same when read again');
await A.fill('#rText',out.replace(/^   .*\n?/gm,''));ok(/no mics in the text/.test(await A.textContent('#rNote')),'warns before mics are missing');await A.click('#rBuild');await zz(300);await A.click('#run');ok(/HEADSET 2: JULE/.test(await A.inputValue('#rText')),'a text without mics keeps the lists');await A.click('#rCancel');
await part(A,1);await A.click('#micBtn');await A.locator('.w').first().fill('Wanda');await A.click('.grp>.btn');ok(await A.locator('.m').nth(1).inputValue()==='Headset 2','next number is suggested');await A.locator('.w').nth(1).fill('Zoe');await A.screenshot({path:'mics-edit.png'});await A.selectOption('#mPrep',{index:1});ok(/^http:\/\/\d+\.\d+\.\d+\.\d+:8147\/play$/.test(await A.textContent('#mUrl code'))&&!/127\.0/.test(await A.textContent('#mUrl code')),'network address of the phone page: '+(await A.textContent('#mUrl code')).replace(/\d+\.\d+\.\d+/,'x'));
await A.evaluate(()=>{window.print=()=>{window.printed=1}});await A.click('#mPrint');ok(await A.evaluate(()=>window.printed&&document.querySelectorAll('#print section').length===7&&/Wanda/.test(document.querySelector('#print').textContent)),'printable list');
await A.emulateMedia({media:'print'});await A.pdf({path:'mics.pdf'}).catch(()=>{});await A.emulateMedia({media:'screen'});
const N=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/143.0 Mobile Safari/537.36'});await zz(2500);ok(/^6\./.test(await live(N)),'a device that joins later shows the live part: '+await live(N));await N.close();
await zz(1500);await part(R,1);await zz(300);ok(/Wanda/.test(await T(R,'#mics')),'tapped mics reach other devices');
const disk=()=>{for(const d of [K+'/music',...fs.readdirSync(K+'/music').map(x=>K+'/music/'+x)])if(fs.existsSync(d+'/show-settings.json'))return fs.readFileSync(d+'/show-settings.json','utf8')};ok(/Wanda/.test(disk()),'stored on the server');
ok(await A.locator('#live').isHidden(),'no live buttons while setting up');await A.click('#mode');await part(A,1);await zz(300);ok(/^6\./.test(await live(A)),'setting up does not move it');await go(A,3);await zz(600);await part(A,6);await A.reload();await zz(1500);ok(await A.locator('#tabs [aria-selected=true] span').nth(1).innerText()==='THE FOUR CLOWNS','live part after a reload');ok(/Live\n4\./.test(await T(H,'body')),'mic page keeps the part');
// text forms
const read=async x=>{await A.evaluate(()=>{});if(await A.locator('#tools').isHidden())await A.click('#mode');if(!await A.locator('#runDlg').evaluate(d=>d.open))await A.click('#run');await A.fill('#rText',x);return A.textContent('#rNote')};
for(const [x,want] of [['Opening\nWaltz\nSketch',/^3 parts\./],['* Waltz\n  * Tango',/^2 parts\./],['Sketch\n  Actors\n  Headset 1: Kim\n  Red mic: Robin\nFinale',/^2 parts, 2 mics\./],['1. A\nIntermezzo\n2. B',/^3 parts\./],['1. A\n  MOD BERTA\n  Hand mic 2 Kim\n2. Hand in Hand\n3. 4 Friends',/^3 parts, 2 mics\./],['1. Light → dark\n2. B',/No later part is called “dark”/],['1. A\n Headset 1: Kim\n Headset 1: Sam',/given to both Kim and Sam/],['1. Sketch\nActors\nHEADSET 1\nKIM\nMOD\nSAM\n2\nROBIN\n1\n2. Finale',/^2 parts, 3 mics\./],['1 - Opening\n2 - Waltz\n3: Tango',/^3 parts\./],['1. Sketch\nHeadset 1 - Kim\nHandheld: Sam',/^1 part, 2 mics\./]]){const r=await read(x);ok(want.test(r),JSON.stringify(x)+' -> '+r.replace(/\n/g,' '))}
// a song of another part moves it, a sound does not
await A.click('#rCancel');await part(A,4);await A.setInputFiles('#files',['q/s1.mp3','q/ding.mp3']);await zz(3000);await A.click('#mode');await part(A,4);
await A.locator('.pad').nth(1).dblclick();await zz(700);ok(/^4\./.test(await live(R)),'a sound effect does not move it');await A.locator('.pad').nth(0).dblclick();await zz(900);ok(/^5\./.test(await live(R))&&/Now\n5\./.test(await T(O,'#box')),'starting a song of another part moves it');
await part(A,6);await zz(600);ok(/^5\./.test(await live(A))&&/Now\n5\./.test(await T(O,'#box')),'looking around while the song plays changes nothing');await A.dblclick('#stopAll');
// without server
const L=await open({viewport:{width:1000,height:700}},'file://'+process.env.WORK+'/app/index.html');await L.click('#run2');await L.fill('#rText','1. A\n Headset 1: Kim\n2. B\n Headset 1: Sam');await L.click('#rBuild');await L.click('#mode');await zz(300);ok(/Sam\nTake over from Kim/.test(await L.locator('#mics').innerText()),'works without the server');await L.reload();await zz(500);ok(/Kim/.test(await L.locator('#mics').innerText()),'kept after a restart');
console.log('errors',errs,'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)})

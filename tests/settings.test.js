const {chromium}=require('playwright'),cp=require('child_process'),fs=require('fs');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)},zz=ms=>new Promise(r=>setTimeout(r,ms)),PORT='8148',url=`http://127.0.0.1:${PORT}/`;
const K=fs.mkdtempSync('/tmp/set')+'/p';cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K}`);
let s;const run=()=>{s=cp.spawn('python3',[K+'/server/server.py','--port',PORT])};run();process.on('exit',()=>s.kill());
(async()=>{
await zz(700);const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errs=[];
const open=async(o,u=url)=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(u);return p};
const PC={viewport:{width:1280,height:900},userAgent:'Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36'},PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/143.0 Mobile Safari/537.36'};
const A=await open(PC);await A.mouse.click(5,5);await zz(6500);const R=await open(PHONE),O=await open({viewport:{width:1200,height:240}},url+'obs-overlay.html#live'),C=await open({viewport:{width:1280,height:720}},url+'obs-mics.html#live'),H=await open(PHONE,url+'play');
const vis=(p,q)=>p.locator(q).first().isVisible(),setup=async(p,v)=>{if(await vis(p,'#tools')!==v)await p.click('#mode');await zz(100)},menu=async p=>{await setup(p,true);if(!await vis(p,'#setDlg'))await p.click('#setBtn')},put=async(p,k,v)=>{await menu(p);await p.locator(`[data-k=${k}]`).setChecked(v);await p.click('#setDone');await zz(350)},shown=q=>q.evaluate(()=>document.querySelector('#box').classList.contains('on'));
const TEXT='1. Opening → Sketch\n2. Sketch\n Headset 1: Kim\n3. Finale\n Headset 1: Sam';
await A.click('#run2');await A.fill('#rText',TEXT);await A.click('#rBuild');await A.locator('#tabs [role=tab]').nth(1).click();await A.setInputFiles('#files',['q/s1.mp3','q/s2.mp3','q/ding.mp3']);await zz(3500);
await setup(A,false);await A.click('#qMode');await A.locator('.pad').nth(1).click();await A.click('#qMode');await A.locator('.pad').nth(0).dblclick();await zz(1500);
ok(await vis(A,'#queue')&&await vis(A,'#mics')&&await vis(A,'#live')&&await vis(A,'#fade')&&await shown(O)&&await shown(C),'everything is on to begin with');
await menu(A);await A.screenshot({path:'settings.png',fullPage:true});ok(await A.locator('#setList input:checked').count()===19,'19 switches');
await A.click('#setNone');await A.click('#setDone');await zz(900);
const hidden=async p=>{const r=[];for(const q of ['#run','#micBtn','#obs','#newShow','#showSel','#folder','#exp','#imp','#phones','#queue','#mics','#live','#fade','#qMode','#qFade'])if(await vis(p,q))r.push(q);return r.join()};
ok(await hidden(A)===''&&await vis(A,'#more')&&await vis(A,'#add'),'only the deck: setup '+await hidden(A));await A.screenshot({path:'settings-setup.png'});await setup(A,false);ok(await hidden(A)==='','only the deck: show '+await hidden(A));
ok(await A.locator('.pad').count()===3&&await vis(A,'#wave')&&await vis(A,'#stopAll')&&await A.locator('.pad.on').count()===1,'the deck stays and the song plays on');await A.screenshot({path:'settings-deck.png'});
ok(await hidden(R)==='','a phone gets the same settings '+await hidden(R));ok(!await shown(O)&&!await shown(C),'nothing in OBS');ok(/switched off/.test(await H.locator('body').innerText()),'phone page says why it is empty');
await R.locator('#tabs [role=tab]').nth(1).click();await R.locator('.pad.on').first().dblclick();await zz(600);ok(await A.locator('.pad.on').count()===1&&/switched off/.test(await R.locator('#toast').innerText()),'remote control is off');
// the song ends: a hidden queue must not start anything
const w=await A.locator('#wave').boundingBox();await A.mouse.dblclick(w.x+w.width-3,w.y+20);await zz(1800);ok(await A.locator('.pad.on').count()===0,'a hidden queue starts nothing');
await A.keyboard.press('1');await A.keyboard.press('1');await zz(500);ok(await A.locator('.pad.on').count()===0,'number keys are off');
// one by one, also from the phone
await put(R,'queue',true);await setup(R,false);await setup(A,false);ok(await vis(A,'#queue')&&await A.locator('#qList li').count()===1,'the queue is back with its song, switched on from the phone');ok(!await vis(A,'#qFade')&&await vis(A,'#qNext'),'"Fade to next" stays off with the fade buttons');
await put(A,'remote',true);await setup(A,false);await R.locator('.pad').nth(0).dblclick();await zz(900);ok(await A.locator('.pad.on').count()===1,'remote control works again');await A.dblclick('#stopAll');
await put(A,'order',true);await A.click('#run');ok(!/Headset|→/.test(await A.inputValue('#rText')),'mics stay out of the text while they are off');await A.fill('#rText','1. Opening\n2. Sketch\n Headset 9: Eve\n3. Finale');ok(/switched off/.test(await A.textContent('#rNote')),'and typed mics are left out');await A.click('#rBuild');await zz(300);
await put(A,'phones',true);await put(A,'mics',true);await A.click('#run');ok((await A.inputValue('#rText')).replace(/ {3}/g,' ')===TEXT,'the mic lists come back unchanged');await A.click('#rCancel');
await setup(A,false);ok(!await vis(A,'#live'),'live is still off');await A.locator('#tabs [role=tab]').nth(2).click();await zz(600);ok(/(Live|Now)\n3\. Finale/.test(await H.locator('body').innerText()),'without the live part the opened part counts');
await put(A,'live',true);await setup(A,false);await A.locator('#tabs [role=tab]').nth(0).click();await zz(600);ok(/(Live|Now)\n3\. Finale/.test(await H.locator('body').innerText()),'with it, looking around changes nothing');
// kept
ok(JSON.parse(fs.readFileSync(K+'/music/player-settings.json')).keys.on===false,'stored next to the songs');
s.kill();await zz(500);await menu(R);await R.locator('[data-k=keys]').setChecked(true);await R.click('#setDone');run();await zz(5000);ok(await A.evaluate(()=>{document.querySelector('#mode').click();document.querySelector('#setBtn').click();return document.querySelector('[data-k=keys]').checked&&!document.querySelector('[data-k=fades]').checked}),'kept after a server restart, a change made meanwhile arrives');
await A.click('#setAll');await zz(500);const N=await open(PHONE);await zz(1500);await menu(N);ok(await N.locator('#setList input:checked').count()===19,'a new device gets them too');ok(await N.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'fits the phone');await N.screenshot({path:'settings-phone.png'});
// without server
const L=await open({viewport:{width:1100,height:760}},'file://'+process.env.WORK+'/app/index.html');await L.click('#mode');await L.click('#setBtn');await L.click('#setNone');await L.click('#setDone');await L.click('#mode');ok(!await vis(L,'#run2')&&!await vis(L,'#folder3')&&await vis(L,'#add2'),'start page follows');await L.reload();await zz(500);ok(!await vis(L,'#run2'),'kept after a restart');
// bad data does no harm
for(const x of [{options:5},{options:{queue:1}},{options:{queue:{on:'x',at:1}}},{options:{queue:{on:false}}}]){const r=await fetch(url+'api/options',{method:'POST',headers:{'X-Show-Player':'1'},body:JSON.stringify({who:'x',...x})});if(![200,400].includes(r.status))ok(false,JSON.stringify(x)+r.status)}
ok((await fetch(url+'api/options',{method:'POST',body:'{}'})).status===403,'other web sites cannot change them');
console.log('errors',errs,'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)})

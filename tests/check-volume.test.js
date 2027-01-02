// even volume against ffmpeg's loudness meter, and the show check
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)},zz=ms=>new Promise(r=>setTimeout(r,ms));
const K=fs.mkdtempSync('/tmp/chk')+'/p',M=K+'/music/',PORT=8196,url=`http://127.0.0.1:${PORT}/`;cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K}`);
const ff=(a,f)=>cp.execSync(`ffmpeg -loglevel error -y ${a} ${f}`),lufs=f=>+/I:\s+(-?[\d.]+) LUFS\s+Threshold[^]*$/.exec(cp.execSync(`ffmpeg -hide_banner -nostats -i ${f} -af "pan=stereo|c0=c0|c1=c0,ebur128" -f null - 2>&1`).toString().split('Summary:')[1])[1];
ff('-f lavfi -i "anoisesrc=color=pink:d=34:a=0.5:seed=1" -af volume=0dB -ac 2','loud.mp3');ff('-f lavfi -i "anoisesrc=color=brown:d=33:a=0.6:seed=2" -af "volume=enable=\'lt(t,15)\':volume=0.05"','bass.mp3');ff('-f lavfi -i "anoisesrc=color=pink:d=32:a=0.25:seed=3" -ac 2','soft.wav');ff('-f lavfi -i "sine=3000:d=31" -af volume=-30dB','thin.wav');ff('-f lavfi -i "sine=800:d=2" -af volume=10dB','ding2.wav');ff('-f lavfi -i "anullsrc=d=31"','mute.wav');
const F=['loud.mp3','bass.mp3','soft.wav','thin.wav','mute.wav','ding2.wav'];
let err='';const srv=cp.spawn('python3',[K+'/server/server.py','--port',PORT]);srv.stderr.on('data',d=>err+=d);process.on('exit',()=>srv.kill());
(async()=>{await zz(700);const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errs=[];
const open=async(o,u=url)=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(u);return p};
const A=await open({viewport:{width:1280,height:900},userAgent:'Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36'});await A.mouse.click(5,5);await zz(6500);await A.setInputFiles('#files',F);await zz(5000);await A.click('#mode');
const rows=p=>p.$$eval('#lvlList label',l=>l.map(x=>({name:x.querySelector('span').firstChild.textContent,why:x.querySelector('small')?.textContent||'',to:x.querySelector('output').textContent,on:x.querySelector('input').checked,off:x.querySelector('input').disabled})));
const level=async p=>{await p.click('#lvl');await p.waitForFunction(()=>document.querySelector('#lvlList').children.length>0,null,{timeout:60000});return rows(p)};
const L=Object.fromEntries(F.map(f=>[f,f==='mute.wav'?null:lufs(f)]));console.log(L);
let r=await level(A);console.log(r);await A.screenshot({path:'level.png'});const goal=L['soft.wav'],pct=f=>Math.min(100,100*10**((goal-L[f])/20)),to=i=>+/→ (\d+)/.exec(r[i].to)?.[1];
for(const i of [0,1])ok(Math.abs(20*Math.log10(to(i)/pct(F[i])))<.75&&r[i].on,`${F[i]}: ${to(i)} %, ffmpeg says ${pct(F[i]).toFixed(1)} %`);
ok(/fits/.test(r[2].to)&&r[2].off,'the quieter song keeps its volume');ok(/Quieter/.test(r[3].why)&&r[3].off,'one very quiet recording does not pull the others down');ok(r[4].why==='Silent','silence is named');ok(!r[5].on&&!r[5].off&&r[5].why==='Sound','sounds are offered, but not ticked');
const vols=()=>JSON.parse(fs.readFileSync(M+'My show/show-settings.json')).tabs[0].pads.map(p=>p.vol);
ok(vols().every(v=>v===100),'nothing changed so far');await A.click('#lvlOk');await zz(1200);ok(vols()[0]===to(0)&&vols()[1]===to(1)&&vols()[5]===100,'the ticked ones are used: '+vols());
await A.click('#toast button');await zz(1000);ok(vols().every(v=>v===100),'undo');
// a volume set by hand
await A.locator('.pad').first().click();await A.locator('#pVol').fill('90');await A.locator('#pVol').dispatchEvent('change');await A.click('#pDone');r=await level(A);ok(!r[0].on&&/yourself/.test(r[0].why)&&r[1].on,'a volume set by hand is not ticked');await A.click('#lvlOk');await zz(900);ok(vols()[0]===90&&vols()[1]!==100,'and stays');
await level(A);await A.click('#lvlAll');await A.click('#lvlOk');await zz(900);r=await level(A);ok(r.every(x=>x.off)&&/already/.test(await A.textContent('#lvlNote')),'afterwards everything fits');await A.click('#lvlNo');
// show check
const run=async p=>{await p.click('#chk');for(let i=0;i<120;i++){await zz(250);if(!await p.isDisabled('#chkGo'))break}const l=await p.$$eval('#chkList li',l=>l.map(x=>x.className+' '+x.innerText.replace(/\n/g,' | ')));l.unshift(await p.textContent('#chkNote'));await p.click('#chkDone');return l},has=(l,x)=>l.some(t=>x.test(t));
let c=await run(A);console.log(c);ok(has(c,/^ok The sound comes from “Windows PC”/)&&has(c,/^ok All 6 songs/),'sound and songs');ok(has(c,/^warn Nothing to hear \| “mute”$/),'a silent song');ok(has(c,/^warn OBS is not connected/)&&has(c,/^warn No phone page/),'OBS and phones missing');ok(/^No problems, but/.test(c[0]),'summary');
const O=await open({viewport:{width:1200,height:240}},url+'obs-overlay.html'),P=await open({viewport:{width:390,height:780}},url+'play'),B=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14) Chrome/143 Mobile Safari/537.36'});await zz(2500);
// problems in the song files and the mics
await A.click('#run');await A.fill('#rText','1. Speech → Nowhere land\n2. Sketch\n   Headset 1: Kim\n   Headset 1: Robin\n   Headset 2:');await A.click('#rBuild');await zz(1500);
await B.tap('#mode');await zz(500);c=await run(B);console.log(c);ok(has(c,/^ok The sound comes from “Windows PC”/)&&has(c,/^ok All 6 songs/)&&has(c,/^ok OBS shows the song/)&&has(c,/^ok 1 phone page is open/)&&has(c,/^ok 1 other device with the player \| Android phone/),'checked from a phone: the answer of the sound device');
ok(has(c,/^warn A mic is given to two people.*Headset 1 in “Sketch”: Kim and Robin/)&&has(c,/^warn The mic screen/),'mics');await B.tap('#chk');await zz(3500);await B.screenshot({path:'check-phone.png'});await B.tap('#chkDone');
await O.close();await zz(3500);c=await run(A);ok(has(c,/^warn OBS is not connected/),'OBS closed: noticed');
fs.unlinkSync(M+'My show/loud.mp3');await zz(1000);const C=await open({viewport:{width:1280,height:900}});await C.mouse.click(5,5);await zz(3000);
await A.close();await zz(1500);await B.tap('#mode').catch(()=>{});if(!await B.isVisible('#chk'))await B.tap('#mode');c=await run(B);console.log(c);ok(has(c,/^bad The sound device “Windows PC” is not connected/)&&has(c,/^bad “loud” \| The file is missing in the music folder/)&&/^2 problems/.test(c[0]),'sound device gone and a file missing');
// without the server
const X=await open({viewport:{width:1100,height:1000}},'file://'+K+'/show-player.html');await X.setInputFiles('#files',['loud.mp3','ding2.wav']);await zz(3000);await X.click('#mode');c=await run(X);console.log(c);ok(has(c,/^ok The sound comes from this device/)&&has(c,/^ok All 2 songs/)&&!has(c,/phone|server/i),'local version');r=await level(X);ok(r.length===2,'volume in the local version');await X.click('#lvlNo');
await X.evaluate(()=>new Promise(r=>indexedDB.databases().then(l=>{const o=indexedDB.open(l[0].name);o.onsuccess=()=>{const N=[...o.result.objectStoreNames].filter(x=>x!=='kv'),s=o.result.transaction(N,'readwrite').objectStore(N[0]);const k=s.getAllKeys();k.onsuccess=()=>{s.put(new Blob(['broken'],{type:'audio/mpeg'}),k.result[0]);s.transaction.oncomplete=()=>r()}}})));
c=await run(X);console.log(c);ok(has(c,/^bad .*(cannot be played|missing)/),'a broken file is found');await X.click('#chk');await zz(1500);await X.screenshot({path:'check.png'});
console.log('errors',errs,err.slice(0,900),'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length||err?1:0)})().catch(e=>{console.error(e,err);process.exit(1)});

// every show as a text file: written by the server, changed by hand, copied for a new show
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process'),os=require('os');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)};const zz=ms=>new Promise(r=>setTimeout(r,ms));
const D=fs.mkdtempSync('/tmp/text'),K=D+'/p',M=K+'/music/',PORT=8190;cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K} && mkdir ${M}Gala && cp fx/s1.mp3 fx/s2.mp3 ${M}Gala/`);
const ip=Object.values(os.networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal).address,url=`http://${ip}:${PORT}/`;
let err='',srv;const go=()=>{srv=cp.spawn('python3',[K+'/server/server.py','--port',PORT]);srv.stderr.on('data',d=>err+=d);srv.stdout.on('data',d=>{if(/Show texts/.test(d))err+=d})};go();process.on('exit',()=>srv.kill());
const at=f=>{const s=f.replace(/( \(please check\)\.txt|\.md)$/,'');return!fs.existsSync(M+f)&&!/\//.test(f)&&fs.existsSync(M+s)?M+s+'/'+f:M+f};      // the text lies in the folder of its show
const R=f=>{try{return fs.readFileSync(at(f),'utf8')}catch{return''}},W=(f,t)=>fs.writeFileSync(at(f),t),J=d=>{try{return JSON.parse(R(d+'/show-settings.json'))}catch{return null}};
const till=async(f,t,ms=12000)=>{const e=Date.now()+ms;while(Date.now()<e){try{if(await f())return ok(true,t)}catch{}await zz(150)}ok(false,t);console.log('---\n'+R('Gala.md').slice(420))};
const edit=(f,...ab)=>{let t=R(f);for(const [a,b] of ab){if(!t.includes(a))throw Error('not in text: '+a);t=t.replace(a,b)}W(f,t)};
const pads=d=>J(d).tabs.flatMap(t=>t.pads),pad=(d,s)=>pads(d).find(p=>p.src===s);
(async()=>{for(let i=0;i<60;i++){try{await fetch(url);break}catch{await zz(250)}}const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--autoplay-policy=no-user-gesture-required']});const errs=[];
const p=await(await b.newContext({viewport:{width:1180,height:760}})).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);
const names=()=>p.locator('.pad b').allTextContents(),tabs=()=>p.locator('#tabs [role=tab]').allTextContents();
await till(()=>/File: s1\.mp3[^]*File: s2\.mp3/.test(R('Gala.md')),'a text file appears for the show');
// a running order with mics and a crop from the player
await p.click('#mode');await p.click('#run');await p.fill('#rText','1. Speech → Sketch\n2. Waltz\n3. Sketch\n   Announcement\n   Hand mic 1: Alex\n   Headset 2: Kim');await p.click('#rBuild');
await till(()=>/## 1\. Speech\s+Hand out the mics for: Sketch/.test(R('Gala.md'))&&/### Mics\s+#### Announcement\s+- Hand mic 1: Alex\s+- Headset 2: Kim/.test(R('Gala.md')),'parts and mics are in the text');
fs.copyFileSync(at('Gala.md'),D+'/early.md');
// edit by hand
const g0=R('Gala.md');
edit('Gala.md',['- s1\n  - File: s1.mp3','- Opening song\n  - File: s1.mp3\n  - Start: 0:05\n  - End: 0:20,5\n  - Volume: 80 %\n  - Fade out: 3 s\n  - Repeat: yes'],['Headset 2: Kim','Headset 2: Robin\n- Headset 3: Sam'],['## 2. Waltz','## 2. Tango']);
const id=J('Gala').tabs[1].id;
await till(async()=>{const o=pad('Gala','s1.mp3');return o.name==='Opening song'&&o.from===5&&o.to===20.5&&o.vol===80&&o.fade===3&&o.loop},'name, crop, volume, fade and repeat arrive');
ok(J('Gala').tabs[1].name==='Tango'&&J('Gala').tabs[1].id===id,'a renamed part stays the same part');ok(J('Gala').tabs[2].mics[0].list.length===3,'mics arrive');
await till(async()=>(await tabs()).join().includes('Tango'),'the open player shows it');
// an old text in an open editor: only its own changes count
const old=R('Gala.md');await p.locator('#tabs [role=tab]').nth(2).click();await p.click('#renTab');await p.fill('#tName','Big sketch');await p.click('#tDone');
await till(()=>/## 3\. Big sketch/.test(R('Gala.md')),'a change in the player arrives in the text');
W('Gala.md',old.replace('Headset 3: Sam','Headset 3: Sam Lee'));
await till(()=>J('Gala').tabs[2].mics[0].list[2].who==='Sam Lee','an editor with the older text saves');
await till(()=>/Big sketch/.test(R('Gala.md'))&&/Sam Lee/.test(R('Gala.md'))&&J('Gala').tabs[2].name==='Big sketch','and does not undo the change from the player');
W('Gala.md',old.replace('Headset 3: Sam','Headset 3: Sam'));await till(()=>J('Gala').tabs[2].mics[0].list[2].who==='Sam','the same editor takes its change back');
// mistakes
await zz(3500);const good=R('Gala.md'),same=()=>JSON.stringify(J('Gala').tabs);let was=same();
for(const [what,a,b,rx] of [['a wrong time','Start: 0:05','Start: 0:75',/not a time/],['a misspelt word','  - Start:','  - Strat:',/not known/],['the end before the start','End: 0:20.5','End: 0:02',/before the end/],['a missing file','File: s2.mp3','File: nothing.mp3',/no song file/],['half a file',/## 3\.[^]*$/,'## 3. Big',/last line/]]){
  const t=good.replace(a,b);if(t===good)throw Error(what);W('Gala.md',t);await till(()=>rx.test(R('Gala (please check).txt')),what+' is reported');ok(same()===was,'and changes nothing')}
await till(async()=>/Gala\.md: The last line/.test(await p.textContent('#note')),'the player shows it too');ok(/## 3\. Big$/.test(R('Gala.md')),'the text with the mistake is left alone');
W('Gala.md',good);await till(()=>!fs.existsSync(at('Gala (please check).txt')),'corrected: the report disappears');ok(same()===was,'still the same show');
W('Gala.md','');await till(()=>/name of the show/.test(R('Gala (please check).txt')),'an empty file is reported');W('Gala.md',good);await zz(2500);ok(same()===was,'and the show is still there');
// a playing song is not disturbed
await p.click('#mode');await p.locator('#tabs [role=tab]').nth(3).click();await p.locator('.pad',{hasText:'Opening song'}).dblclick();await zz(600);
edit('Gala.md',['## 2. Tango','## 2. Foxtrot'],['- Opening song','- First song']);await till(async()=>(await names()).includes('First song'),'changed while the song plays');ok(await p.locator('.pad.on').count()===1,'the song plays on');await p.dblclick('#stopAll');
// a song leaves and a new one comes
fs.copyFileSync('fx/ding.mp3',M+'Gala/ding.mp3');fs.unlinkSync(M+'Gala/ding.mp3');
await zz(3000);{const t=R('Gala.md'),i=t.indexOf('- s2'),j=t.indexOf('\n\n',i);W('Gala.md',t.slice(0,i)+t.slice(j))}
await till(()=>!pad('Gala','s2.mp3')&&J('Gala').hidden.includes('s2.mp3'),'a song taken out of the text leaves the show');ok(fs.existsSync(M+'Gala/s2.mp3'),'its file stays');
ok(fs.readdirSync(M+'Old show texts').some(f=>/^Gala \d{4}/.test(f)&&/- s2/.test(R('Old show texts/'+f))),'the text before is kept');
await zz(3000);edit('Gala.md',['## 2. Foxtrot','## 2. Foxtrot\n\n### Songs\n\n- Second\n  - File: S2.mp3\n  - Type: sound']);await till(()=>pad('Gala','s2.mp3')?.kind==='sound'&&pad('Gala','s2.mp3').dur>30,'and comes back in another part, with its wave');
// insert a part: numbers are corrected
await zz(3000);edit('Gala.md',['## 2. Foxtrot','## Break\n\n## 2. Foxtrot']);await till(()=>/## 2\. Break\s+## 3\. Foxtrot[^]*## 4\. Big sketch/.test(R('Gala.md')),'a new part, and the numbers are right again');
// copy
await zz(2500);const g=JSON.stringify(J('Gala'));fs.copyFileSync(at('Gala.md'),M+'Gala - Copy.md');
await till(()=>pads('Gala - Copy').length===2&&fs.existsSync(M+'Gala - Copy/s1.mp3'),'a copied text is a new show with the same songs');
const c=J('Gala - Copy');ok(c.name==='Gala - Copy'&&c.id!==J('Gala').id&&c.tabs.length===5&&pad('Gala - Copy','s1.mp3').from===5&&!!pad('Gala - Copy','s1.mp3').peaks,'with its own name, parts, crops and waves');ok(JSON.stringify(J('Gala'))===g,'the first show is unchanged');
await till(async()=>(await p.locator('#showSel option').allTextContents()).some(t=>/Gala - Copy/.test(t)),'the player offers it');
await zz(2500);fs.renameSync(at('Gala - Copy.md'),M+'Gala - Copy/Spring.md');await till(()=>J('Spring')?.name==='Spring'&&!fs.existsSync(M+'Gala - Copy')&&/^# Spring/.test(R('Spring.md')),'renaming the text renames the new show');
await zz(5500);ok(!fs.existsSync(at('Gala - Copy.md'))&&(await p.locator('#showSel option').count())===2,'no third show');
edit('Spring.md',['- First song','- Spring song'],['Headset 2: Robin','Headset 2: Lou']);await till(()=>pad('Spring','s1.mp3').name==='Spring song','the new show has its own text');ok(pad('Gala','s1.mp3').name==='First song','the first one does not follow');
// written by hand, Windows style
W('Tiny.md','\ufeff# Tiny show\r\n\r\n## Start\r\n\r\n### Songs\r\n- Ding\r\n\t- file: ding.mp3\r\n\t- start: 0,5\r\n\r\n### Mics\r\n- Mic 1: Jo\r\n');
await till(()=>/no song file “ding.mp3”/.test(R('Tiny (please check).txt'))&&!J('Tiny'),'a new text waits for its song');fs.copyFileSync('fx/ding.mp3',M+'Gala/ding.mp3');
await till(()=>J('Tiny')?.name==='Tiny show'&&pad('Tiny','ding.mp3').from===.5&&J('Tiny').order&&J('Tiny').tabs[0].mics[0].list[0].who==='Jo','and becomes a show when the song is there');ok(!fs.existsSync(at('Tiny (please check).txt')),'report gone');
// put an old copy back
await zz(2500);const t0=new Date(Date.now()-6e5);cp.execSync(`cp ${D}/early.md ${M}Gala/Gala.md`);fs.utimesSync(at('Gala.md'),t0,t0);await till(()=>pad('Gala','s1.mp3').name==='s1'&&!pad('Gala','s1.mp3').from&&J('Gala').tabs[1].name==='Waltz','an older copy put back restores that state');
// the text is deleted: the show stays
await zz(2500);fs.unlinkSync(at('Gala.md'));await till(()=>/File: s1/.test(R('Gala.md')),'a deleted text comes back, the show stays',15000);
// restart, and texts changed while the server was off
await zz(2500);srv.kill();await zz(500);edit('Gala.md',['- s1','- After restart']);const other=R('Spring.md');go();await till(()=>pad('Gala','s1.mp3').name==='After restart','changes made while the server was off arrive');ok(R('Spring.md')===other,'the other texts are left alone');
srv.kill();await zz(500);fs.rmSync(M+'.show-texts',{recursive:true});go();await zz(5000);ok(J('Gala').tabs.length===4&&pad('Gala','s1.mp3').name==='After restart'&&fs.readdirSync(M,{recursive:true}).filter(f=>/^[^_].*\.md$/.test(f)&&!/Old show|^\./.test(f)).length===3,'without the memory of the server nothing is lost or doubled');
// deleted in the player
await p.click('#mode');await p.selectOption('#showSel',{label:(await p.locator('#showSel option').allTextContents()).find(t=>/Spring/.test(t))});await p.click('#renShow');await p.click('#sDel');await till(()=>!fs.existsSync(at('Spring.md'))&&J('Spring').removed,'a show deleted in the player: its text goes to the old texts');
await p.click('#toast button');await till(()=>/Spring song/.test(R('Spring.md')),'undo brings both back');
const st=()=>cp.execSync(`cd ${M} && cat */*.md */*.json | md5sum`).toString();await zz(5000);const s0=st();await zz(7000);ok(st()===s0,'quiet afterwards');ok(!fs.readdirSync(M,{recursive:true}).some(f=>/\.upload-|\.new-/.test(f)),'no leftovers');
console.log(R('Gala.md'));console.log(fs.readdirSync(M));
console.log('errors',errs,err.slice(0,1500),'\n'+n+' checks',bad,'failed');srv.kill();process.exit(bad||errs.length||err?1:0)})().catch(e=>{console.error(e,err);srv.kill();process.exit(1)})

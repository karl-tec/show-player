// notes for each part: player, running order, text file, phone page, several devices, old data
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)},zz=ms=>new Promise(r=>setTimeout(r,ms));
const K=fs.mkdtempSync('/tmp/note')+'/p',M=K+'/music/',PORT=8195,url=`http://127.0.0.1:${PORT}/`;cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K} && mkdir ${M}Gala && cp fx/s1.mp3 ${M}Gala/`);
// a show and a text from the time before the notes
fs.writeFileSync(M+'Gala/show-settings.json',JSON.stringify({id:'g',name:'Gala',edited:5,order:true,hidden:[],queue:[],tabs:[{id:'a',name:'Speech',mics:[],prep:'',pads:[]},{id:'b',name:'Sketch',mics:[{name:'',list:[{mic:'Headset 1',who:'Kim'}]}],prep:'',pads:[{src:'s1.mp3',name:'Song',kind:'song',color:1,vol:100,fade:0,loop:false,dur:31,from:0,to:0,peaks:null,fsize:9}]}]}));
let err='';const srv=cp.spawn('python3',[K+'/server/server.py','--port',PORT]);srv.stderr.on('data',d=>err+=d);srv.stdout.on('data',d=>{if(/Show texts/.test(d))err+=d});process.on('exit',()=>srv.kill());
const R=()=>{try{return fs.readFileSync(M+'Gala/Gala.md','utf8')}catch{return''}},J=()=>JSON.parse(fs.readFileSync(M+'Gala/show-settings.json'));
const till=async(f,t,ms=12000)=>{const e=Date.now()+ms;while(Date.now()<e){try{if(await f())return ok(true,t)}catch{}await zz(150)}ok(false,t);console.log(R().slice(300))};
(async()=>{await zz(700);const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),errs=[];
const open=async(o,u=url)=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(u);return p};
const A=await open({viewport:{width:1280,height:800}}),B=await open({viewport:{width:1280,height:800}}),P=await open({viewport:{width:390,height:780},hasTouch:true,isMobile:true},url+'play');
await till(()=>/Headset 1: Kim/.test(R()),'an old show gets its text');ok(!/### Notes\n/.test(R()),'without notes');
await A.click('#mode');await A.click('#renTab');await A.fill('#tNote','Light off  \n\nStart the song when Kim sits down');await A.click('#tDone');
await till(()=>J().tabs[0].note==='Light off\nStart the song when Kim sits down','stored with the show');
await till(()=>/## 1\. Speech\s+### Notes\s+- Light off\r?\n- Start the song when Kim sits down/.test(R()),'in the text file');
ok(await A.locator('#mics .say p').innerText()==='Light off\nStart the song when Kim sits down','shown next to the buttons');
await till(async()=>/Light off/.test(await B.locator('#mics').innerText()),'on the other device');await till(async()=>/Light off/.test(await P.locator('#note').innerText()),'on the phone page');
await P.screenshot({path:'notes-phone.png'});await B.screenshot({path:'notes.png'});
await A.locator('#tabs [role=tab]').nth(1).click();await A.locator('#mics .btn',{hasText:'Edit notes'}).click();ok(await A.evaluate(()=>document.activeElement.id)==='tNote','the button in the panel opens the notes');await A.keyboard.type('Curtain');await A.keyboard.press('Enter');await A.keyboard.type('Bell');ok(await A.inputValue('#tNote')==='Curtain\nBell','several lines while typing');await A.click('#tDone');
await till(()=>/- Curtain/.test(R()),'typed notes reach the text file');let t=R();fs.writeFileSync(M+'Gala/Gala.md',t.replace('- Curtain','- Curtain up # now: "go"\n- 3. bow'));await till(()=>J().tabs[1].note==='Curtain up # now: "go"\n3. bow\nBell','changed in the text file');
await till(async()=>/3\. bow/.test(await A.locator('#mics').innerText()),'and shown');
fs.writeFileSync(M+'Gala/Gala.md',t.replace(/### Notes\s+- Light off[^#]*/,''));await till(()=>J().tabs[0].note===''&&J().tabs[1].note.includes('Curtain'),'removed in the text file');
// running order
await A.click('#run');ok(/2\. Sketch\n   Note: Curtain/.test(await A.inputValue('#rText')),'the running order lists the notes');await A.fill('#rText','1. Speech\n   Note: House light down\n   Notiz: Go\n2. Sketch\n   Headset 1: Kim');await A.click('#rBuild');
await till(()=>J().tabs[0].note==='House light down\nGo'&&J().tabs[1].note===''&&J().tabs[1].mics[0].list[0].who==='Kim','notes pasted with the running order');
await A.click('#run');await A.fill('#rText','1. Speech\n2. Sketch\n   Headset 1: Kim\n3. End');ok(/notes stay/.test(await A.textContent('#rNote')),'a text without notes says so');await A.click('#rBuild');await zz(800);ok(J().tabs[0].note==='House light down\nGo'&&J().tabs.length===3,'and keeps them');
// two devices at once: note and mics of the same part
await B.click('#mode');await Promise.all([A,B].map(p=>p.locator('#tabs [role=tab]').nth(2).click()));await Promise.all([A,B].map(p=>p.click('#renTab')));await Promise.all([A.fill('#tNote','From A'),B.fill('#tName','Finale')]);await Promise.all([A,B].map(p=>p.click('#tDone')));await till(()=>J().tabs[2].note==='From A'&&J().tabs[2].name==='Finale','note and name changed at once: both kept');
// off
await A.click('#setBtn');await A.locator('[data-k=notes]').uncheck();await A.click('#setDone');await zz(600);ok(!await A.locator('#mics .say').count()&&await P.locator('#note').isHidden(),'can be switched off');await A.click('#setBtn');await A.locator('[data-k=notes]').check();await A.click('#setDone');
// a device that comes back with data from before the notes must not wipe them
await B.evaluate(()=>new Promise(r=>{const q=indexedDB.databases().then(l=>{const o=indexedDB.open(l[0].name);o.onsuccess=()=>{const s=o.result.transaction('kv','readwrite').objectStore('kv'),g=s.get('lib');g.onsuccess=()=>{const v=g.result;for(const S of v.shows){for(const t of S.tabs)delete t.note;for(const t of S.base?.tabs||[])delete t.note;S.ver='old'}window.__v=v;s.put(v,'lib').onsuccess=()=>r()}}})}));
await B.goto('about:blank');await B.goto(url);await zz(2500);ok(J().tabs[0].note==='House light down\nGo'&&J().tabs[2].note==='From A','a device with older data does not wipe the notes');
const s0=fs.readFileSync(M+'Gala/show-settings.json','utf8');await zz(6000);ok(fs.readFileSync(M+'Gala/show-settings.json','utf8')===s0,'quiet afterwards');
console.log('errors',errs,err.slice(0,900),'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length||err?1:0)})().catch(e=>{console.error(e,err);process.exit(1)});

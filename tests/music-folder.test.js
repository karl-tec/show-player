const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),os=require('os'),cp=require('child_process');
const APP=process.env.WORK+'/app';let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)};const zz=ms=>new Promise(r=>setTimeout(r,ms));
const D=fs.mkdtempSync('/tmp/fold');fs.mkdirSync(D+'/player/music/Christmas/Dances',{recursive:true});
cp.execSync(`cd ${D}/player && cp ${APP}/index.html show-player.html && cd music && ffmpeg -loglevel error -f lavfi -i sine=440:duration=40 -y "01 Opening.mp3" && ffmpeg -loglevel error -f lavfi -i sine=500:duration=5 -y Bell.wav && ffmpeg -loglevel error -f lavfi -i sine=300:duration=60 -y Christmas/Dances/Waltz.mp3 && cp Bell.wav Christmas/ && cp Bell.wav ._junk.wav && echo hi > readme.txt && ffmpeg -loglevel error -f lavfi -i sine=600:duration=33 -y ${D}/Extra.mp3`);
const names=p=>p.locator('.pad b').allTextContents(),tabs=p=>p.locator('#tabs [role=tab] span:nth-child(2)').allTextContents();
(async()=>{
 const T={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/json'};
 const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';try{const d=fs.readFileSync(APP+f);r.setHeader('content-type',T[f.split('.').pop()]);r.end(d)}catch{r.statusCode=404;r.end()}}).listen(0);
 const url=`http://localhost:${srv.address().port}/`,errs=[];
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 // A real folder stands in as browser-private storage with the same API as a picked folder.
 const load=(p,dir)=>p.evaluate(async files=>{const root=await navigator.storage.getDirectory();for(const [path,b64] of files){const a=path.split('/'),nm=a.pop();let h=root;for(const x of a)h=await h.getDirectoryHandle(x,{create:true});const w=await(await h.getFileHandle(nm,{create:true})).createWritable();await w.write(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)));await w.close()}},
   fs.readdirSync(dir,{recursive:true}).filter(f=>fs.statSync(dir+'/'+f).isFile()).map(f=>[f,fs.readFileSync(dir+'/'+f).toString('base64')]));
 const dump=async(p,out)=>{const l=await p.evaluate(async()=>{const o=[];const go=async(h,q)=>{for await(const [n,e] of h.entries())if(e.kind==='directory')await go(e,q+n+'/');else{const u=new Uint8Array(await(await e.getFile()).arrayBuffer());let s='';for(const c of u)s+=String.fromCharCode(c);o.push([q+n,btoa(s)])}};await go(await navigator.storage.getDirectory(),'');return o});
   for(const [f,d] of l){fs.mkdirSync(require('path').dirname(out+'/'+f),{recursive:true});fs.writeFileSync(out+'/'+f,Buffer.from(d,'base64'))}return l.map(x=>x[0]).sort()};
 const dev=async()=>{const c=await b.newContext({viewport:{width:1180,height:760}});await c.addInitScript(()=>{window.showDirectoryPicker=()=>navigator.storage.getDirectory()});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);return p};
 const settle=async p=>{await zz(300);await p.waitForFunction(()=>!/^Reading/.test(document.querySelector('#toast').textContent));await zz(700)};
 const A=await dev();await load(A,D+'/player');
 await A.click('#folder3');await settle(A);
 ok((await names(A)).join()==='01 Opening,Bell','songs loaded, junk ignored: '+await names(A));const shows=p=>p.locator('#showSel option').allTextContents(),go=async(p,l)=>{await p.selectOption('#showSel',{label:l});await zz(300)};
 ok((await shows(A)).join()==='My show,Christmas','folder in music is a show: '+await shows(A));
 await A.click('#mode');await settle(A);await A.locator('.pad').first().click();await A.fill('#pName','Grand opening');await A.locator('#colors button').nth(5).click();await A.click('#pNext');await A.click('#pDone');
 await A.setInputFiles('#files',D+'/Extra.mp3');await settle(A);
 await A.locator('.pad',{hasText:'Bell'}).click();await A.click('#pDel');await zz(900);
 const files=await dump(A,D+'/copy');ok(files.includes('music/Extra.mp3')&&files.includes('music/show-settings.json'),'added song and settings are in the folder: '+files.filter(f=>f.startsWith('music')));
 await A.reload();await settle(A);ok((await names(A)).join()==='Grand opening,Extra','after restart: '+await names(A));
 // drop a new file into the folder, restart
 fs.mkdirSync(D+'/new/music',{recursive:true});fs.copyFileSync(D+'/player/music/01 Opening.mp3',D+'/new/music/New one.mp3');await load(A,D+'/new');await A.reload();await settle(A);ok((await names(A)).includes('New one'),'new file in folder appears on next start: '+await names(A));
 if(await A.locator('#tools').isHidden()){await A.click('#mode');await settle(A)}await A.click('#setBtn');await A.locator('[data-k=queue]').uncheck();await A.click('#setDone');await zz(600);await A.click('#mode');
 await dump(A,D+'/copy');
 const B=await dev();await load(B,D+'/copy');await B.click('#folder3');await settle(B);
 ok((await names(B)).join()===(await names(A)).join()&&true,'second device is identical: '+await names(B)+' | '+await tabs(B));
 ok(await B.locator('#qMode').isHidden()&&fs.existsSync(D+'/copy/music/player-settings.json'),'the feature switches travel with the music folder');
 ok(await B.locator('.pad').first().evaluate(e=>e.style.getPropertyValue('--c'))==='#2f5fb3','colour kept');
 await B.locator('.pad').first().dblclick();await zz(600);ok(await B.locator('.pad.on').count()===1,'plays on second device');await zz(400);await B.dblclick('#stopAll');
 await zz(400);await B.click('#mode');await settle(B);await go(B,'Christmas');ok((await tabs(B)).join()==='Part 1,Dances'&&(await names(B)).join()==='Bell','Christmas has its own tabs and buttons: '+await tabs(B));
 await B.click('#shBtn');await B.click('#shNew');await B.fill('#nName','Summer gala');await B.click('#nOk');await zz(900);await B.setInputFiles('#files',D+'/Extra.mp3');await settle(B);
 const fl=await dump(B,D+'/x');ok(fl.includes('music/Summer gala/Extra.mp3')&&fl.includes('music/Summer gala/show-settings.json'),'new show gets its own folder');
 await B.click('#renShow');await B.click('#sDel');await zz(600);ok(!(await shows(B)).includes('Summer gala'),'show deleted');
 await B.reload();await settle(B);ok(!(await shows(B)).includes('Summer gala'),'stays deleted after restart: '+await shows(B));
 await B.click('#mode');await settle(B);await B.click('#shBtn');await B.click('#shNew');await B.fill('#nName','Summer gala');await B.click('#nOk');await settle(B);ok((await names(B)).join()==='Extra','same name brings its songs back: '+await names(B)+' / '+await shows(B));
 await B.reload();await settle(B);ok((await names(B)).join()==='Extra','last used show opens again');
 await B.click('#mode');await settle(B);await go(B,'My show');await B.click('#mode');
 // edit on B, copy back to A
 await zz(400);await B.click('#mode');await settle(B);await B.locator('.pad').first().click();await B.fill('#pName','Overture');await B.click('#pDone');await zz(900);
 fs.rmSync(D+'/copy',{recursive:true});await dump(B,D+'/copy');await load(A,D+'/copy');await A.reload();await settle(A);ok((await names(A))[0]==='Overture','change comes back to first device: '+await names(A));
 // songs added before the folder existed are not doubled
 const C=await dev();await C.setInputFiles('#files',[D+'/player/music/01 Opening.mp3']);await settle(C);await load(C,D+'/player');await C.click('#mode');await C.click('#folder');await settle(C);ok((await names(C)).filter(x=>/Opening/.test(x)).length===1&&(await names(C)).length===2,'no doubles: '+await names(C));
 // offline file with the plain folder chooser (Firefox, Safari)
 const c=await b.newContext(),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>{delete window.showDirectoryPicker});
 fs.cpSync(D+'/copy/music',D+'/player/music',{recursive:true});
 await p.goto('file://'+D+'/player/show-player.html');await p.setInputFiles('#dir',D+'/player');await settle(p);
 ok((await names(p))[0]==='Overture','plain chooser on file://, whole player folder chosen: '+await names(p));
 await p.click('#mode');await A.click('#mode');await zz(500);await A.screenshot({path:'fsetup.png'});
 console.log('errors',errs,'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)})

// the song editor and the page with all shows, with the server and a second device
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process'),os=require('os');let n=0,bad=0;const ok=(c,m,x='')=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m,c?'':x)};const zz=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=8199,K=fs.mkdtempSync('/tmp/edi')+'/p',M=K+'/music/';cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K}`);
// left and right differ, and each second has its own loudness
cp.execSync(`ffmpeg -loglevel error -f lavfi -i "aevalsrc='0.1*(1+floor(t/10))*sin(2*PI*440*t)|0.05*sin(2*PI*300*t)':d=40:s=44100" ${K}/steps.wav`);
const ip=Object.values(os.networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal).address,url=`http://${ip}:${PORT}/`;
const s=cp.spawn('python3',[K+'/server/server.py','--port',PORT]);process.on('exit',()=>s.kill());
const J=d=>JSON.parse(fs.readFileSync(M+d+'/show-settings.json')),pads=d=>J(d).tabs.flatMap(t=>t.pads);
const till=async(f,t,ms=15000)=>{const e=Date.now()+ms;let x;while(Date.now()<e){try{x=await f();if(x)return ok(true,t)}catch(q){x=q.message}await zz(200)}ok(false,t,x)};
const level=(f,a,l)=>+/mean_volume: (-?[\d.]+)/.exec(cp.spawnSync('ffmpeg',['-ss',a,'-t',l,'-i',f,'-af','pan=mono|c0=c0,volumedetect','-f','null','-']).stderr+'')[1],secs=f=>+cp.execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${f}"`);
(async()=>{for(let i=0;i<60;i++)try{await fetch(url);break}catch{await zz(250)}
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--autoplay-policy=no-user-gesture-required']}),errs=[];
const open=async o=>{const p=await(await b.newContext(o)).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(url);return p},PC={viewport:{width:1280,height:800}},PHONE={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const A=await open(PC);await A.mouse.click(5,5);await zz(6500);const B=await open(PHONE);await zz(1500);
const tools=async p=>{if(!await p.isVisible('#tools'))await p.click('#mode')},wave=async(p,x,y)=>{const q=await p.locator('#edHead').boundingBox();await p.mouse.move(q.x+q.width*x,q.y+60);await p.mouse.down();await p.mouse.move(q.x+q.width*y,q.y+60,{steps:5});await p.mouse.up()},type=async(p,a,c)=>{await p.fill('#edA',a);await p.press('#edA','Enter');await p.fill('#edB',c);await p.press('#edB','Enter')},note=p=>p.textContent('#edNote');
// shows
await tools(A);await A.click('#shBtn');const make=async(p,name,from,kind)=>{if(!await p.isVisible('#sh'))await p.click('#shBtn');await p.click('#shNew');await p.fill('#nName',name);if(from)await p.selectOption('#nFrom',{label:from});if(kind)await p.selectOption('#nKind',kind);await p.click('#nOk');await p.waitForSelector('#sh',{state:'hidden'})};
await make(A,'Dance',null,'music');await make(A,'Theatre',null,'stage');await till(()=>J('Dance').own.mics===false&&J('Theatre').own.mics===true,'two new shows with their own switches on the server');
await A.click('#shBtn');await A.locator('.card',{hasText:'Dance'}).getByText('Open',{exact:true}).click();ok(!await A.isVisible('#sh')&&!await A.isVisible('#micBtn')&&!await A.isVisible('#run'),'the dance show has no mic list');
// editor: a new song
await A.click('#edBtn');ok(await A.isVisible('#edNone'),'empty editor');await A.setInputFiles('#edFiles',[K+'/steps.wav','q/s1.mp3']);await A.locator('#edList button',{hasText:'steps'}).click();await A.waitForFunction(()=>!document.querySelector('#edPlay').disabled);
ok(/Plays 0:40\.0 of 0:40\.0\. The song file stays/.test(await note(A)),'opened',await note(A));
await wave(A,.25,.75);ok(Math.abs(parseFloat((await A.inputValue('#edA')).split(':')[1])-10)<.3,'dragged a selection',await A.inputValue('#edA'));
await type(A,'0:10','0:30');await A.click('#edKeep');ok(/Plays 0:20\.0 of 0:40\.0\. The song file stays/.test(await note(A)),'cropped',await note(A));
await A.locator('#edVol').fill('60');await A.click('#edPut');await A.selectOption('#uShow',{label:'Dance'});await A.click('#uOk');
await till(()=>{const p=pads('Dance')[0];return p.name==='steps'&&p.from===10&&p.to===30&&p.vol===60&&p.kind==='sound'},'put in the show: same file, with crop and volume');ok(fs.readFileSync(M+'Dance/steps.wav').equals(fs.readFileSync(K+'/steps.wav')),'the recording is untouched');
// same song, changed again: the button changes
await A.click('#edUndo');await A.click('#edUndo');ok(/Plays 0:40/.test(await note(A))&&await A.textContent('#edVolO')==='100 %','undo twice',await note(A));await A.click('#edRedo');ok(/Plays 0:20/.test(await note(A)),'redo');await A.click('#edUndo');
await type(A,'0:10','0:30');await A.click('#edCut');await A.fill('#edFo','4,5');await A.press('#edFo','Enter');ok(/Plays 0:20\.0 .*A new file.*4 MB/.test(await note(A)),'a piece cut out of the middle',await note(A));
await type(A,'0','0:05');await A.click('#edHigh');await A.screenshot({path:'ed-pc.png'});await A.click('#edPut');ok(await A.isChecked('#uRep'),'offers to change its button');await A.click('#uOk');
await till(()=>{const p=pads('Dance');return p.length===1&&/edited|steps/.test(p[0].src)&&p[0].src!=='steps.wav'&&Math.abs(p[0].dur-20)<.1&&!p[0].from&&!p[0].to&&p[0].vol===100},'the button has the new file');
const f=M+'Dance/'+pads('Dance')[0].src;ok(Math.abs(secs(f)-20)<.01,'20 seconds long',secs(f));
const o=K+'/steps.wav',near=(x,y,m)=>ok(Math.abs(x-y)<.4,m,x+' '+y);near(level(f,6,3),level(o,6,3),'start as loud as before');near(level(f,1,3),level(o,1,3)+1.94,'the louder piece');near(level(f,10.5,3),level(o,31,3),'then the end of the song');ok(level(f,19,.9)<level(o,39,.9)-12,'faded out');
const H=await A.locator('#edHead').boundingBox();await A.mouse.move(H.x+9,H.y+10);await A.mouse.down();await A.mouse.move(H.x+H.width*.15,H.y+30,{steps:6});await A.mouse.up();ok(Math.abs(await A.inputValue('#edFi')-3)<=.1,'fade in pulled on the wave',await A.inputValue('#edFi'));ok(await A.inputValue('#edFo')==='4.5','the fade out keeps its own length',await A.inputValue('#edFo'));await A.screenshot({path:'ed-fade.png'});
await A.click('#edPlay');await zz(600);ok(await A.textContent('#edPlay')==='Stop','plays');await A.click('#edPlay');ok(await A.textContent('#edPlay')==='Play','stops');
await A.locator('#edVol').fill('200');await A.click('#edReset');await A.click('#edMax');const top=parseInt(await A.textContent('#edVolO'));ok(top===200,'as loud as possible, at most 200 %',top);
// into the other show as well, louder than the file
await A.click('#edPut');await A.uncheck('#uRep');await A.selectOption('#uShow',{label:'Theatre'});await A.selectOption('#uKind','song');await A.click('#uOk');await till(()=>pads('Theatre').length===1&&pads('Theatre')[0].kind==='song','in the other show');near(level(M+'Theatre/'+pads('Theatre')[0].src,1,5),level(o,1,5)+6,'twice as loud');ok(pads('Dance').length===1,'the first show is not touched');
await A.click('#edDone');ok(!await A.isVisible('#ed')&&await A.locator('.pad').count()===1,'back in the player');
// while a song plays there is no preview
await A.click('#mode');await A.locator('.pad').first().dblclick();await zz(700);ok(await A.locator('.pad.on').count()===1,'the edited song plays in the show');await A.click('#mode');await A.click('#edBtn');await A.locator('#edList button').first().click();await A.waitForFunction(()=>!document.querySelector('#edPlay').disabled);await A.click('#edPlay');ok(/audience/.test(await A.textContent('#toast')),'no preview for the audience');await A.click('#edDone');await A.click('#mode');await A.dblclick('#stopAll');await zz(300);
// drafts stay, and a button can be opened here
await A.reload();await zz(2500);await tools(A);await A.click('#edBtn');ok(await A.locator('#edList button').count()===2,'the songs are still in the editor after a reload');await A.click('#edDone');
await A.locator('.pad').first().click();await A.click('#pEd');await A.waitForFunction(()=>!document.querySelector('#edPlay').disabled);ok(await A.isVisible('#ed'),'from a button into the editor');await A.click('#edDel');ok(/removed/.test(await A.textContent('#toast')),'removed from the editor');await A.keyboard.press('Escape');ok(!await A.isVisible('#ed'),'Escape closes it');ok(await A.locator('.pad').count()===1,'the show keeps it');
// the phone
await till(async()=>{await tools(B);await B.click('#shBtn');const c=await B.locator('.card').count();if(c<2)await B.click('#shDone');return c>=2},'the phone sees all shows');await B.screenshot({path:'sh-phone.png'});
await make(B,'Dance 2','Copy of “Dance” with its songs');await till(()=>pads('Dance 2').length===1&&fs.existsSync(M+'Dance 2/'+pads('Dance 2')[0].src)&&J('Dance 2').own.mics===false,'copied on the phone, with songs and switches');ok(J('Dance 2').id!==J('Dance').id,'its own show');
await make(B,'Parts only','Parts and mics of “Theatre”, without songs');await till(()=>J('Parts only').tabs.length===1&&!pads('Parts only').length,'only the parts');
await B.click('#shBtn');await B.locator('.card',{hasText:'Dance 2'}).getByText('Edit').click();await B.fill('#sName','Winter dance');await B.click('#sDone');await till(()=>J('Dance 2').name==='Winter dance'||J('Winter dance'),'renamed without opening it');
await B.locator('.card',{hasText:'Parts only'}).getByText('Edit').click();await B.click('#sDel');await till(()=>J('Parts only').removed,'deleted without opening it');ok(J('Dance').name==='Dance'&&pads('Dance').length===1,'the first show is still the same');
await till(async()=>{if(!await A.isVisible('#sh'))await A.click('#shBtn');return /Winter dance/.test(await A.textContent('#shList'))&&!/Parts only/.test(await A.textContent('#shList'))},'the PC follows');await A.screenshot({path:'sh-pc.png'});await A.click('#shDone');
await B.click('#shDone');await tools(B);await B.click('#edBtn');await B.selectOption('#edFrom',{index:1});await B.waitForFunction(()=>!document.querySelector('#edPlay').disabled);ok(await B.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'the editor fits the phone');await B.screenshot({path:'ed-phone.png'});await B.click('#edDone');
// switches of one show
await tools(A);await A.selectOption('#showSel',{label:'Theatre'});await A.click('#setBtn');ok(await A.isChecked('#own')&&await A.isChecked('[data-k=mics]'),'the theatre show has mics');await A.locator('[data-k=notes]').setChecked(false);await A.screenshot({path:'own.png'});await A.click('#setDone');await till(()=>J('Theatre').own.notes===false&&J('Dance').own.notes===true,'a switch changes only this show');
await A.click('#setBtn');await A.uncheck('#own');await A.click('#setDone');await till(()=>!J('Theatre').own,'back to the common switches');
fs.copyFileSync(M+'Dance/Dance.md',M+'From text.md');await till(()=>J('From text').own.mics===false&&pads('From text').length===1,'a copied text file keeps the switches');
console.log('errors',errs);console.log(n,'checks',bad,'failed');await b.close();process.exit(bad||errs.length?1:0)})();

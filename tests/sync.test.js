// several devices on one server: every change on every device, at the same time, offline and asleep
const {chromium}=require('playwright'),fs=require('fs'),cp=require('child_process'),os=require('os');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)};const zz=ms=>new Promise(r=>setTimeout(r,ms));
const seed=+process.argv[2]||1,PORT=8150+seed;let x=seed*7919;const rnd=k=>(x=(x*1103515245+12345)&0x7fffffff,(x>>8)%k);
const D=fs.mkdtempSync('/tmp/same'),K=D+'/p',M=K+'/music';cp.execSync(`cp -r ${process.env.WORK}/pk/show-player ${K} && cp fx/s1.mp3 fx/s2.mp3 ${M}/`);
let h=fs.readFileSync(K+'/show-player.html','utf8'),i=h.lastIndexOf('}\n</script>');h=h.slice(0,i)+"window.T={get show(){return show},get lib(){return lib},docOf,padsOf,find,save,render,edited,hide,uid,enqueue,kick,useShow,refresh,get tab(){return tab},set tab(v){tab=v}};\n"+h.slice(i);fs.writeFileSync(K+'/show-player.html',h);
const ip=Object.values(os.networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal).address,url=`http://${ip}:${PORT}/`;
const srv=cp.spawn('python3',[K+'/server/server.py','--port',PORT]);process.on('exit',()=>srv.kill());let err='';srv.stderr.on('data',d=>err+=d);
(async()=>{await zz(700);const b=await chromium.launch({executablePath:process.env.CHROME||undefined});const errs=[];
const dev=async()=>{const c=await b.newContext({viewport:{width:1180,height:760}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_/.test(m.text()))errs.push(m.text())});await p.goto(url);return p};
const state=p=>p.evaluate(()=>JSON.stringify(T.lib.shows.map(S=>T.docOf(S)).sort((a,b)=>a.id<b.id?-1:1)));
const all=async(ds,t,f=()=>true)=>{let s;for(let i=0;i<60;i++){s=await Promise.all(ds.map(state));if(s.every(x=>x===s[0])&&await f(JSON.parse(s[0])))return ok(true,t);await zz(200)}ok(false,t);s.forEach(x=>console.log('   ',JSON.stringify(JSON.parse(x).map(d=>[d.name,d.tabs.map(t=>t.name+':'+d.pads.filter(p=>p.tab===t.id).map(p=>p.name)),'q',d.queue.length,'h',d.hidden]))))};
const A=await dev(),B=await dev(),C=await dev(),ds=[A,B,C],names=p=>p.locator('.pad b').allTextContents();
await all(ds,'three devices start with the same songs',d=>d[0].pads.length===2);
if(seed===1){
 for(const p of ds)await p.click('#mode');
 // different fields of one button at the same moment
 const ed=async(p,f)=>{await p.locator('.pad').first().click();await f(p);await p.click('#pDone')};
 await Promise.all([ed(A,p=>p.fill('#pName','Opening')),ed(B,p=>p.locator('#colors button').nth(5).click()),ed(C,p=>p.selectOption('#pFade','1'))]);
 await all(ds,'name, colour and fade changed at once on three devices: all three kept',d=>{const p=d[0].pads.find(p=>p.src==='s1.mp3');return p.name==='Opening'&&p.color===5&&p.fade===1});
 await Promise.all([A.setInputFiles('#files','fx/s3.mp3'),B.setInputFiles('#files','fx/s4.mp3')]);
 await all(ds,'songs added on two devices at once',d=>d[0].pads.length===4);
 await Promise.all([['A',A],['B',B]].map(async([k,p])=>{await p.click('#shBtn');await p.click('#shNew');await p.fill('#nName','Gala');await p.click('#nOk');}));
 await all(ds,'two new shows with the same name at once stay two shows',d=>d.filter(s=>s.name==='Gala').length===2);
 await A.click('#run');await A.fill('#rText','1. Speech\n2. Waltz\n3. Sketch');await A.click('#rBuild');await all(ds,'running order reaches all',d=>d.some(s=>s.order&&s.tabs.length===3));
 const id=await A.evaluate(()=>T.show.id);for(const p of [B,C]){await p.selectOption('#showSel',id);await zz(200)}
 // B has the running order open while C adds a part
 await B.click('#run');await C.click('#addTab');await C.fill('#tName','Encore');await C.click('#tDone');await zz(900);await B.fill('#rText','1. Speech\n2. Tango\n3. Sketch');ok(/Encore/.test(await B.textContent('#rNote')),'editor mentions the new part');await B.click('#rBuild');await all(ds,'part added meanwhile survives',d=>{const s=d.find(s=>s.id===id);return s.tabs.map(t=>t.name).join()==='Speech,Tango,Sketch,Encore'});
 // offline
 await C.context().setOffline(true);await C.locator('.slot').first().waitFor();await C.setInputFiles('#files','fx/s1.mp3');await zz(800);await C.click('#renTab');await C.fill('#tName','Encore late');await C.click('#tDone');
 await A.click('#renShow');await A.fill('#sName','Gala 2027');await A.click('#sDone');await A.setInputFiles('#files','fx/s2.mp3');await zz(1500);await C.context().setOffline(false);
 await all(ds,'device comes back: its changes and the newer ones are both there',d=>{const s=d.find(s=>s.id===id);return s.name==='Gala 2027'&&s.tabs.some(t=>t.name==='Encore late')&&s.pads.length===2});
 // reload while offline-changed is covered by the stored base
 // playing song is not disturbed
 for(const p of [C,A,B])await p.selectOption('#showSel',{index:0});await zz(300);await B.click('#mode');const nm=(await names(B))[0];await B.locator('.pad').first().dblclick();await zz(500);
 await C.locator('.pad').first().click();await C.click('#pNext');await C.click('#pDone');await zz(1200);ok(await B.locator('.pad.on').count()===1&&(await names(B))[1]===nm,'moved elsewhere while it plays: keeps playing, new place shown');
 await C.locator('.pad').nth(1).click();await C.click('#pDel');await zz(1500);ok(await B.locator('.pad.on').count()===1&&/Deleted/.test(await B.locator('.pad.on').textContent()),'deleted elsewhere while it plays: still plays');
 await zz(400);await B.locator('.pad.on').dblclick();await zz(1400);ok(!(await names(B)).includes(nm),'gone after it stops');await all(ds,'and gone everywhere');
 await C.click('#toast button',{timeout:2000}).catch(()=>{});await all(ds,'undo brings it back everywhere',d=>d.some(s=>s.pads.some(p=>p.name===nm)));
 // queue
 await A.click('#mode');for(const p of [A,B])await p.click('#qMode');await Promise.all([A.locator('.pad').nth(0).click(),B.locator('.pad').nth(1).click()]);for(const p of [A,B])await p.click('#qMode');await all(ds,'queue filled from two devices',d=>d.some(s=>s.queue.length===2));
 await B.dblclick('#qNext');await zz(300);await all(ds,'started from the queue: leaves it everywhere',d=>d.some(s=>s.queue.length===1));ok(await A.locator('.pad.on').count()===1,'other devices show it');await zz(300);await B.dblclick('#stopAll');await zz(400);
 // restart of a device keeps working
 await B.reload();await zz(500);await all(ds,'after reload still the same');
 await A.click('#mode');await A.click('#renShow');await A.click('#sDel');await all(ds,'show deleted everywhere',d=>d.length===2);await A.click('#toast button');await all(ds,'undo restores it everywhere with songs',d=>d.length===3&&d.some(s=>s.pads.length===4));
 await A.selectOption('#showSel',{label:'My show'});await zz(500);const E=await dev();await all([...ds,E],'a new device gets exactly the same');for(let i=0;i<60&&await E.evaluate(()=>T.lib.shows.some(S=>T.padsOf(S).some(p=>p.src===null)));i++)await zz(200);await E.locator('.pad').first().dblclick();await zz(700);ok(await E.locator('.pad.on').count()===1,'and plays');
}else{
 // random changes on all devices, some of the time offline
 const ops=[(S)=>{const p=T.padsOf(S)[R%T.padsOf(S).length];if(p)p.name='n'+R},(S)=>{const p=T.padsOf(S)[R%T.padsOf(S).length];if(p)p.vol=R%101},(S)=>{S.tabs.push({id:T.uid(),name:'P'+R,pads:[]})},(S)=>{const a=S.tabs[R%S.tabs.length].pads,b=S.tabs[(R>>3)%S.tabs.length].pads,p=a.shift();if(p)b.push(p)},(S)=>{S.tabs.reverse()},(S)=>{const p=T.padsOf(S)[R%T.padsOf(S).length];if(p)(S.queue||=[]).push({q:T.uid(),id:p.id})},(S)=>{(S.queue||=[]).shift()},(S)=>{S.name='S'+R},(S)=>{const t=S.tabs[R%S.tabs.length];if(S.tabs.length>1&&!t.pads.length)S.tabs.splice(S.tabs.indexOf(t),1)}];
 await Promise.all([A.setInputFiles('#files','fx/s3.mp3'),B.setInputFiles('#files','fx/s4.mp3')]);await all(ds,'four songs',d=>d[0].pads.length===4);
 const off=new Set();
 for(let k=0;k<90;k++){const p=ds[rnd(3)];if(rnd(9)===0){const o=!off.has(p);o?off.add(p):off.delete(p);await p.context().setOffline(o)}
  await p.evaluate(([f,R])=>{new Function('R','T','return '+f)(R,T)(T.show);T.edited()},[ops[rnd(ops.length)].toString(),rnd(100000)]);if(rnd(3)===0)await zz(rnd(300))}
 for(const p of off)await p.context().setOffline(false);
 await all(ds,'90 random changes on 3 devices, partly offline: all the same',d=>d[0].pads.length===4&&new Set(d[0].pads.map(p=>p.src)).size===4);
}
const st=()=>cp.execSync(`cat ${M}/*.json ${M}/*/*.json 2>/dev/null | md5sum`).toString();await zz(1200);const s0=st();await zz(6500);ok(st()===s0,'quiet afterwards: nobody keeps rewriting');
ok(!fs.readdirSync(M,{recursive:true}).some(f=>/upload-/.test(f)),'no leftovers');console.log('errors',errs,err.slice(0,500),'\n'+n+' checks',bad,'failed');srv.kill();process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e,err);srv.kill();process.exit(1)})

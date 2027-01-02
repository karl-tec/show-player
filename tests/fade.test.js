const {chromium}=require('playwright');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)};const zz=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined});const p=await b.newPage({viewport:{width:1180,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{const o=AudioContext.prototype.createGain;window.gs=[];AudioContext.prototype.createGain=function(){const g=o.call(this);if(!/function out|out\b/.test(Error().stack.split('\n')[2]))gs.push(g);return g}});
await p.goto('file://'+process.env.WORK+'/app/index.html');await p.setInputFiles('#files',['s1','s2','s3','ding'].map(x=>`q/${x}.mp3`));await p.waitForFunction(()=>/4 songs/.test(document.querySelector('#toast').textContent));await zz(400);
const pad=t=>p.locator('.pad',{hasText:t}),on=async()=>(await p.locator('.pad.on b').allTextContents()).join(),g=()=>p.evaluate(()=>gs.map(x=>+x.gain.value.toFixed(2)));
await p.click('#qMode');for(const x of ['s2','s3'])await pad(x).click();await p.click('#qMode');await pad('s1').dblclick();await zz(600);
await p.click('#qFade');await zz(700);ok(await on()==='s1','single tap does nothing');
await p.dblclick('#qFade');await zz(2000);let v=await g();await p.screenshot({path:'fade.png'});ok(await on()==='s1,s2'&&v.every(x=>x>.5&&x<.9),'half way both play, volumes '+v);ok(/s2/.test(await p.textContent('#title')),'wave shows the new song');
await zz(2500);v=await g();ok(await on()==='s2'&&v[1]===1,'after 4 s only the new one, volume '+v);ok(await p.locator('#qList li').count()===1,'one left in queue, not two started');
await p.dblclick('#qFade');await zz(800);await p.dblclick('#stopAll');await zz(400);ok(await on()==='','Stop all works during a fade');
await p.click('#qMode');await pad('s1').click();await p.click('#qMode');await p.dblclick('#qFade');await zz(500);ok(await on()==='s1'&&(await g())[0]===1,'nothing playing: starts at full volume');
await p.click('#qMode');await pad('s2').click();await p.click('#qMode');await p.setViewportSize({width:390,height:844});await zz(200);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone fits');await p.screenshot({path:'fadep.png'});
console.log('errors',errs,'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)})

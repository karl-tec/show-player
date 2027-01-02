const {chromium}=require('playwright'),cp=require('child_process');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c)bad++;console.log(c?'ok  ':'FAIL',m)};const zz=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{cp.execSync('for i in 1 2 3; do ffmpeg -loglevel error -y -f lavfi -i "sine=${i}00:duration=4$i" "o$i.mp3"; done');
const b=await chromium.launch({executablePath:process.env.CHROME||undefined});const p=await b.newPage({viewport:{width:1180,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.env.WORK+'/app/index.html');
const parts=()=>p.locator('#tabs [role=tab] span:nth-child(2)').allTextContents(),names=()=>p.locator('.pad b').allTextContents(),tab=i=>p.locator('#tabs [role=tab]').nth(i).click(),set=async t=>{await p.click('#run');await p.fill('#rText',t);const x=await p.textContent('#rNote');await p.click('#rBuild');await zz(200);return x};
const add=async f=>{await p.setInputFiles('#files',f);await p.waitForFunction(()=>/added/.test(document.querySelector('#toast').textContent));await zz(200)};
await p.click('#run2');await p.fill('#rText','1. Opening Speech\n2. First Dance - Waltz\n\n3. Sketch 1\n4. Dance 2 - Horror');await p.click('#rBuild');await zz(300);
ok((await parts()).join('|')==='Opening Speech|First Dance - Waltz|Sketch 1|Dance 2 - Horror','built: '+await parts());
await tab(1);const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.slot.add')]);await fc.setFiles(['o1.mp3','o2.mp3']);await zz(1500);ok((await names()).join()==='o1,o2','plus adds to that part');
await tab(3);await add('o3.mp3');await p.screenshot({path:'order.png'});
let x=await set('* Opening Speech\n* Intermezzo\n* Dance 2 - Zombie\n* Sketch 1\n* First Dance - Waltz\n* Dance 3 - Final');
ok((await parts()).length===6,'updated: '+await parts());ok(/Dance 2 - Zombie.*takes over 1 song/.test(x),'note: '+x.replace(/\n/g,' / '));
await tab(4);ok((await names()).join()==='o1,o2','moved part keeps songs');await tab(2);ok((await names()).join()==='o3','renamed part keeps songs');await tab(5);ok((await names()).length===0,'new part is empty');
x=await set('1) Opening Speech\n2) Sketch 1');ok((await parts()).join('|')==='Opening Speech|Sketch 1|Dance 2 - Zombie|First Dance - Waltz','removed lines with songs are kept at the end: '+await parts());
await p.click('#toast button');await zz(200);ok((await parts()).length===6,'undo');
await p.click('#run');ok((await p.inputValue('#rText')).startsWith('1. Opening Speech\n2. Intermezzo'),'text can be copied out');await p.screenshot({path:'run.png'});await p.click('#rCancel');
await tab(2);await p.click('#mode');await p.locator('.pad').first().dblclick();await zz(700);ok(await p.locator('.pad.on').count()===1,'plays');await p.reload();await zz(600);ok((await parts()).length===6,'kept after restart');
await p.setViewportSize({width:390,height:844});await zz(300);await p.screenshot({path:'ophone.png'});ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone fits');
console.log('errors',errs,'\n'+n+' checks',bad,'failed');process.exit(bad||errs.length?1:0)})().catch(e=>{console.error(e);process.exit(1)})

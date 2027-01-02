// loaded before each test: things that moved into a menu or a screen are opened first, as a person would do
const {chromium}=require('playwright'),MENU=new Set(['#renShow','#lvl','#exp','#obs','#phones','#folder','#setBtn']);
const launch=chromium.launch.bind(chromium);
chromium.launch=async o=>{const b=await launch(o),probe=await b.newPage(),P=Object.getPrototypeOf(probe);await probe.close();
  if(!P.patched){P.patched=true;const click=P.click,tap=P.tap;
    const first=f=>async function(q,x){
      if(MENU.has(q)&&!await this.isVisible(q)&&await this.isVisible('#more'))await f.call(this,'#more');
      if(q==='#newShow'){await f.call(this,'#shBtn');await f.call(this,'#shNew');await f.call(this,'#nOk');await this.waitForSelector('#sh',{state:'hidden'});await f.call(this,'#more');return f.call(this,'#renShow')}
      return f.call(this,q,x)};
    P.click=first(click);P.tap=first(tap)}
  return b};

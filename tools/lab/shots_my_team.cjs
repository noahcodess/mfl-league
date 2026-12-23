const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const q=process.argv[2]||'?demo=coach&step=2',w=+(process.argv[3]||1200),t=process.argv[4]||'o';
const p=await b.newPage({viewport:{width:w,height:w<600?860:1000}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5199/mfl-league/'+q+'#my-overview');await p.waitForTimeout(2500);
const L=p.locator('.tabs.line > .tab-bar button');const n=await L.allTextContents();console.log(n);
for(let i=0;i<n.length;i++){await L.nth(i).click();await p.waitForTimeout(900);const h=await p.evaluate(()=>[document.documentElement.scrollHeight,document.documentElement.scrollWidth]);console.log(n[i],h);await p.screenshot({path:`/tmp/${t}${i}.png`,fullPage:h[0]<3200,...(h[0]>=3200?{}:{})})}
await b.close()})()

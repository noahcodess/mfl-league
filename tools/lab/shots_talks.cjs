const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const U='http://localhost:5199/mfl-league/';
for(const [w,t] of [[1200,'a'],[400,'b']]){
const go=async(q,ms=2500)=>{const p=await b.newPage({viewport:{width:w,height:w<600?860:1000}});p.setDefaultTimeout(4000);p.setDefaultNavigationTimeout(60000);p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(U+q);await p.waitForTimeout(ms);return p};
const T=async(f)=>{try{await f()}catch(e){console.log(t,e.message.slice(0,300))}};const S=(p,n)=>p.screenshot({path:`/tmp/${t}${n}.png`});
let p=await go('?demo=coach&step=2#my-overview');await S(p,1);
await T(()=>p.locator('.cdeal button').first().click());await p.waitForTimeout(1200);await S(p,2);
await T(()=>p.locator('.sn-send').click());await p.waitForTimeout(500);await S(p,3);await p.waitForTimeout(1800);await S(p,4);
console.log(t,await p.evaluate(()=>[document.querySelector('.sn').scrollHeight,document.querySelector('.sn').clientHeight]));await p.close();
p=await go('?demo=coach&step=3#my-fa');await T(()=>p.locator('.row-btn').first().click());await p.waitForTimeout(1200);await S(p,5);await p.close();
p=await go('?demo=coach&step=2#my-picks');await S(p,6);console.log(await p.evaluate(()=>document.documentElement.scrollWidth));await p.close();}
await b.close()})()

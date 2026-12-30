const {_electron}=require('playwright-core'),a=require('assert');
(async()=>{const app=await _electron.launch({args:['.','--no-sandbox','--user-data-dir=/tmp/kt'+Date.now()]});const p=await app.firstWindow();
 await p.fill('[type=password]','1234');await p.click('text=Unlock');
 await p.fill('[placeholder^=Child]','Test');await p.click('text=Add child');
 await p.fill('[placeholder^=YouTube]','https://youtu.be/aqz-KE-bpKQ');await p.click('text=Add video');await p.waitForSelector('li',{state:'attached'});
 await p.click('text=Done, lock');await p.screenshot({path:'/tmp/kid.png'});a.equal(await p.locator('.card').count(),1);await p.click('.card');await p.waitForSelector('.shield');await p.screenshot({path:'/tmp/watch.png'});
 a(await p.evaluate(()=>kt('addKid','x').then(()=>false,()=>true)),'locked mode must refuse changes');
 await p.click('text=Parents');await p.fill('[type=password]','9999');await p.click('text=Unlock');await p.waitForSelector('text=Wrong PIN');
 console.log('E2E PASS');await app.close()})().catch(e=>{console.error(e.message);process.exit(1)});

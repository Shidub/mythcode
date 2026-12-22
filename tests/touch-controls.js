const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push(m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const box=await p.locator('#game canvas').boundingBox();
const tapG=async(gx,gy)=>{await p.touchscreen.tap(box.x+gx*box.width/480,box.y+gy*box.height/320);await p.waitForTimeout(250)};
await tapG(240,160);await p.waitForTimeout(500);
await tapG(150,254); // NEW GAME item
await p.waitForTimeout(1500);
for(let i=0;i<20&&!(await p.evaluate(()=>Input.typing));i++)await tapG(240,280);
console.log('typing',await p.evaluate(()=>Input.typing));await tapG(66,98);await tapG(102,98);await tapG(270,266);await p.waitForTimeout(400);console.log('tname',await p.evaluate(()=>G.state.name));await tapG(230,212);await p.waitForTimeout(400);console.log('inProfile',await p.evaluate(()=>game.scene.getScene('World').inProfile));
for(let i=0;i<12;i++)await tapG(240,280);
await p.screenshot({path:'v_pick.png'});
await tapG(240,120);await tapG(240,120); // tap phoenixel twice -> select+confirm
await p.waitForTimeout(400);await p.screenshot({path:'v_yes.png'});
// tap YES: yesNo menu at x W-96..., y 170: first item y~ 170+8+?
await tapG(430,186);await p.waitForTimeout(400);
for(let i=0;i<40;i++){await tapG(240,280);await p.waitForTimeout(120);if(!(await p.evaluate(()=>game.scene.getScene("World").busy)))break;}await p.screenshot({path:"v_after.png"});
await p.waitForTimeout(500);
console.log(JSON.stringify(await p.evaluate(()=>({team:G.state.team.map(c=>c.id),busy:game.scene.getScene('World').busy,x:G.state.x,y:G.state.y}))));
// dpad hold right
const d=await p.locator('#dpad').boundingBox();
await p.dispatchEvent('#dpad','pointerdown',{clientX:d.x+d.width-10,clientY:d.y+d.height/2,pointerId:1,buttons:1});
await p.waitForTimeout(700);
await p.dispatchEvent('#dpad','pointerup',{pointerId:1});
await p.waitForTimeout(300);
console.log('after dpad',JSON.stringify(await p.evaluate(()=>({x:G.state.x,y:G.state.y}))));
await p.locator('[data-b=menu]').dispatchEvent('pointerdown');await p.locator('[data-b=menu]').dispatchEvent('pointerup');
await p.waitForTimeout(500);await p.screenshot({path:'v_menu.png'});
const l=await ctx.newPage();await l.setViewportSize({width:844,height:390});
await l.route(/fonts\.googleapis/,r=>r.abort());
await l.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await l.waitForTimeout(2500);await l.screenshot({path:'v_land.png'});
console.log(errs.join('\n')||'no errors');await b.close()})();

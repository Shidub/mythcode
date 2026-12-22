const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[],warns=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning')warns.push(m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=180)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
const hasText=t=>p.evaluate(t=>{const f=o=>o.list?o.list.some(f):(o.text||'').includes(t);return game.scene.getScene('UI').children.list.some(o=>o.visible!==false&&f(o))},t);
const zUntil=async(t,max=40)=>{for(let i=0;i<max;i++){if(await hasText(t))return true;await k('z',1,200)}console.log('NO TEXT',t);return false};
const st=()=>p.evaluate(()=>({cores:G.state.bag.core||0,team:G.state.team.map(c=>c.id+':'+c.lvl).join(' '),cloud:(G.state.cloud||G.state.box||[]).length,gifts:JSON.stringify(G.state.gifts)}));
await p.evaluate(()=>{G.state=newState();const S=G.state;S.name='Tess';S.team.push(makeCreature('kitsunode',12));S.flags.starter='kitsunode';DEV.enc='off';const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});await p.waitForTimeout(1500);
await p.evaluate(()=>game.scene.getScene('World').enter('center',11,3,'up'));await p.waitForTimeout(800);
await p.screenshot({path:'gift_city.png',clip:{x:0,y:0,width:1000,height:700}});
let n=0;
const redeem=async(code)=>{await k('z',1,400);await zUntil('GIFT TERMINAL');await k('z',1,500); // GIFT CODE
 await p.keyboard.type(code,{delay:60});await p.waitForTimeout(200);if(++n===2)await p.screenshot({path:'gift_entry.png',clip:{x:0,y:0,width:1000,height:700}});
 await k('Enter',1,500);
 for(let i=0;i<14;i++){if(await hasText('GIFT TERMINAL')&&!(await p.evaluate(()=>game.scene.getScene('World').dlg.busy)))break;
   if(i===1)await p.screenshot({path:`gift_msg_${code}_${n}.png`,clip:{x:0,y:0,width:1000,height:700}});await k('z',1,350)}
 await k('x',3,300);await p.waitForTimeout(400);console.log(code,JSON.stringify(await st()))};
console.log('start',JSON.stringify(await st()));
await redeem('helloworld');await redeem('HelloWorld');await redeem('glitched');await redeem('nope');
console.log('errs',errs,'warns',warns);await b.close()})();

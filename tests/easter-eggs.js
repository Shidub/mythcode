const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=180)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`egg_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const ev=f=>p.evaluate(f);const busy=()=>ev(()=>game.scene.getScene('World').busy);
const hasText=(re,sc='UI')=>p.evaluate(([re,sc])=>{if(!game.scene.isActive(sc))return false;const r=new RegExp(re);const walk=l=>l.some(o=>(o.visible!==false&&typeof o.text==='string'&&r.test(o.text))||(o.list&&walk(o.list)));return walk(game.scene.getScene(sc).children.list)},[re,sc]);
const idle=async()=>{for(let i=0;i<40&&await busy();i++)await k('z',1,250)};
// 1. konami on title, then new game with name VESNA
for(const key of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','x','z'])await k(key,1,120);
await p.waitForTimeout(200);await shot('konami');console.log('konami',await ev(()=>Eggs.konami));
await k('z',1,500);await k('z',1,1500); // start -> NEW GAME
for(let i=0;i<20&&!(await ev(()=>Input.typing));i++)await k('z',1,350);
console.log('typing',await ev(()=>Input.typing));
for(let i=0;i<12;i++)await k('Backspace',1,60);
await p.keyboard.type('Vesna');await k('Enter',1,400);
for(let i=0;i<10&&!(await ev(()=>game.scene.getScene('World').inProfile));i++)await p.waitForTimeout(200);
await k('x',1,400);
let saw=false;for(let i=0;i<12;i++){if(await hasText("That's MY name")){saw=true;await shot('name');}await k('z',1,350)}
console.log('name egg seen',saw,await ev(()=>[G.state.name,G.state.flags.egg_name,G.state.flags.own_retro,G.state.flags.egg_konami]));
// set up a playable state
await ev(()=>{const S=G.state;S.team=[makeCreature('kitsunexus',40)];S.flags.starter='kitsunode';'pip guardian'.split(' ').forEach(f=>S.flags[f]=true);addItem('skysaddle');addItem('harness');DEV.enc='off';
  const w=game.scene.getScene('World');w.busy=false;w.dlg.hide();});
await p.waitForTimeout(300);
// 5. duck: stand west of tree (15,5) and walk right into it 10x
await ev(()=>game.scene.getScene('World').enter('grove',15,5,'right'));await p.waitForTimeout(600);
for(let i=0;i<14;i++){await p.keyboard.down('ArrowRight');await p.waitForTimeout(380);await p.keyboard.up('ArrowRight');await p.waitForTimeout(80);if(await busy()){if(await hasText('SQUEAK'))await shot('duck');await idle()}}
console.log('duck',await ev(()=>[G.state.flags.egg_duck,JSON.stringify(G.state.decor)]));
// 3. PIP 30 chats: simulate 29 prior chats, then pick CHAT
await ev(()=>{G.state.pipChats=29;game.scene.getScene('World').enter('home',11,6,'up')});await p.waitForTimeout(500);
await k('z');for(let i=0;i<10&&!(await hasText('DECOR CATALOGUE'));i++)await k('z',1,300);await k('ArrowDown',2);await k('z',1,500);
for(let i=0;i<8;i++){if(await hasText('made you something'))await shot('pip');await k('z',1,350)}await idle();
console.log('pip',await ev(()=>[G.state.flags.egg_pip,G.state.decor&&G.state.decor.plush]));
await ev(()=>game.scene.getScene('World').cameras.main.stopFollow().centerOn(176,60));await p.waitForTimeout(300);await shot('home_eggs');
await ev(()=>game.scene.getScene('World').cameras.main.startFollow(game.scene.getScene('World').player));
// 4. steps
await ev(()=>{G.state.steps=9999;game.scene.getScene('World').enter('grove',10,8,'down')});await p.waitForTimeout(500);
await idle();await p.keyboard.down('ArrowLeft');await p.waitForTimeout(260);await p.keyboard.up('ArrowLeft');await p.waitForTimeout(700);await shot('steps');await idle();
console.log('steps',await ev(()=>[G.state.steps,G.state.flags.egg_steps,G.state.bag.goldbyte]));
await k('z',8,300);await idle();
// 6. arcade 404 forced
await ev(()=>{G.state.decor.arcade=true;game.scene.getScene('World').enter('home',19,4,'right');});await p.waitForTimeout(600);await idle();
await ev(()=>{window._r=Math.random;Math.random=()=>0.01});await k('z');await p.waitForTimeout(400);await ev(()=>Math.random=window._r);await shot('arcade');await idle();
console.log('404',await ev(()=>[G.state.flags.egg_404,G.state.bag.bytecake]));
// retro outfit + shelf note
console.log('retro open',await ev(()=>outfitOpen('retro')),await ev(()=>DECOR.shelf.desc.slice(-30)));
await ev(()=>{G.state.outfit='retro';Art.buildPlayer(game.scene.getScene('World'))});await p.waitForTimeout(200);await shot('retro');
await ev(()=>checkAchievements());console.log('ach',await ev(()=>ACHIEVEMENTS.filter(a=>a.id.startsWith('egg_')).map(a=>a.id+':'+!!a.test(G.state)).join(' ')));
console.log(errs.join('\n')||'no errors');await b.close()})();

const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){if(key==='z'){const st=await p.evaluate(()=>[Input.typing,!!(game.scene.getScene('World')||{}).inProfile]);if(st[0]){await p.keyboard.type('Tester');await p.keyboard.press('Enter');await p.waitForTimeout(d);continue}if(st[1]){await p.keyboard.press('x');await p.waitForTimeout(d);continue}}await p.keyboard.press(key);await p.waitForTimeout(d)}};
const shot=n=>p.screenshot({path:'p1_'+n+'.png',clip:{x:0,y:0,width:1000,height:680}});
const st=()=>p.evaluate(()=>JSON.stringify({team:G.state.team.map(c=>[c.id,c.lvl,c.hp,c.status||'',c.held||'',c.exp]),bag:G.state.bag,map:G.state.map,x:G.state.x,y:G.state.y,flags:G.state.flags}));
const idle=async()=>{for(let i=0;i<80;i++){if(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy))return;await k('z',1,250)}console.log('NOT IDLE')};
await p.evaluate(()=>{G.state=newState();const S=G.state;
 const a=makeCreature('kitsunode',12);a.held='regencache';S.team.push(a);S.team.push(makeCreature('wispwire',10));S.team.push(makeCreature('golemframe',20));
 for(const k in ITEMS)addItem(k,ITEMS[k].cat==='key'?1:3);S.expShare=true;
 const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
// team screen
await k('c');await k('z');await p.waitForTimeout(200);await shot('team');await k('x');
// bag: pockets
await k('ArrowDown',2);await k('z');await shot('bag_pockets');await k('ArrowDown');await k('z');await shot('bag_med');await k('x');await k('x');await k('x');
await idle();
// use storm shard on wispwire via bag function directly with keys: open bag -> SHARDS (index 4)
await k('c');await k('ArrowDown',2);await k('z');await k('ArrowDown',4);await k('z');await shot('bag_shards');
// list: sunshard, moonshard, stormshard, chromeshard, codeshard -> stormshard index 2
await k('ArrowDown',2);await k('z');await k('ArrowDown');await k('z');await p.waitForTimeout(400);
for(let i=0;i<14;i++){await k('z',1,350)} await shot('evolved');
console.log('after shard',await st());
await k('x',4);await idle();
// wild battle: foe with malware only
await p.evaluate(()=>{const w=game.scene.getScene('World');w.lock(async()=>{const f=makeCreature('glitchimp',10);f.moves=['malware','jamwave'];window.__res=await w.battle({kind:'wild',foes:[f]});await w.afterBattle(window.__res)})});
await p.waitForTimeout(3500);await shot('b_start');
// fight with moonbeam repeatedly
for(let r=0;r<10;r++){await k('z',1,300);await k('z',1,300);for(let i=0;i<10;i++)await k('z',1,260);await shot('b_r'+r);if(await p.evaluate(()=>!game.scene.isActive('Battle')))break;}
await idle();
console.log('after battle',await st(),await p.evaluate(()=>window.__res));
await k('c');await k('z');await shot('team2');await k('x');await k('x');await idle();
// surf: teleport to marsh shore and walk left
await p.evaluate(()=>{const w=game.scene.getScene('World');w.enter('marsh',11,5,'left')});await p.waitForTimeout(800);
await p.keyboard.down('ArrowLeft');await p.waitForTimeout(1900);await p.keyboard.up('ArrowLeft');await p.waitForTimeout(400);await shot('surf');
console.log('surf pos',await st());
await k('z');await p.waitForTimeout(400);await shot('cache');await idle();
console.log('cache',await st());
// decrypt in shrine
await p.evaluate(()=>{const w=game.scene.getScene('World');w.enter('shrine',6,27,'left')});await p.waitForTimeout(800);
await k('z');await p.waitForTimeout(500);await shot('seal_ask');await k('z');await k('z');await p.waitForTimeout(1200);await shot('seal_open');await idle();
await p.keyboard.down('ArrowLeft');await p.waitForTimeout(900);await p.keyboard.up('ArrowLeft');await k('z');await idle();
console.log('decrypt',await st());
// glide
await p.evaluate(()=>{const w=game.scene.getScene('World');w.enter('shrine',27,4,'right')});await p.waitForTimeout(800);
await k('ArrowRight',1,400);await shot('glide');
console.log(errs.join('\n')||'no errors');await b.close()})();

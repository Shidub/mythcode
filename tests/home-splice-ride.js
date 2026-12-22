const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`q6_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const idle=async(max=200)=>{for(let i=0;i<max;i++){if(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')))return true;await k('z',1,230)}console.log('NOT IDLE');return false};
const esc=async(max=40)=>{for(let i=0;i<max;i++){if(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')))return true;await k('x',1,250)}console.log('NOT IDLE (esc)');return false};
const st=()=>p.evaluate(()=>JSON.stringify({map:G.state.map,x:G.state.x,y:G.state.y,team:G.state.team.map(c=>c.id+':'+c.lvl+(c.gl?'G':'')),cloud:G.state.cloud.length,cr:G.state.credits,ride:!!G.state.riding}));
const lock=f=>p.evaluate(f=>{const w=game.scene.getScene('World');w.lock(()=>w[f]())},f);
await p.evaluate(()=>{G.state=newState();const S=G.state;S.name='Tess';
 for(const [id,l] of [['kyubyte',30],['pegasync',30],['golemframe',30],['wispwire',28]])S.team.push(makeCreature(id,l));
 for(const id of ['lumoth','glitchimp','mandrabyte','staticat'])S.cloud.push(makeCreature(id,22));
 S.flags.starter='kitsunode';S.flags.forge=true;S.credits=5000;S.visited={grove:true,marsh:true,city:true};DEV.enc='off';const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
await p.evaluate(()=>game.scene.getScene('World').enter('grove',4,20,'up'));await p.waitForTimeout(800);await shot('house');
await p.keyboard.down('ArrowUp');await p.waitForTimeout(450);await p.keyboard.up('ArrowUp');await p.waitForTimeout(900);console.log('door',await st());await shot('home');
// PIP at 11,5 from 11,6
await p.evaluate(()=>game.scene.getScene('World').enter('home',11,6,'up'));await p.waitForTimeout(500);
await k('z');await idle();await k('z');await idle();console.log('keys',await p.evaluate(()=>[G.state.bag.harness,G.state.bag.skysaddle]));
await p.waitForTimeout(800);await shot('ach');
// garden
await p.evaluate(()=>game.scene.getScene('World').enter('home',10,10,'down'));await p.waitForTimeout(3000);await shot('garden');
console.log('roamers',await p.evaluate(()=>game.scene.getScene('World').roamers.map(r=>r.c.id+'@'+r.x+','+r.y).join(' ')));
// splicer
await lock('splicer');await p.waitForTimeout(400);await k('z',1,400);await p.waitForTimeout(300);await shot('body');await k('z',1,400);await k('ArrowDown');await k('z',1,600);await shot('preview');await k('z',1,500);
await p.waitForTimeout(3500);await shot('splicefx');await esc();
console.log('spliced',await st(),await p.evaluate(()=>JSON.stringify(G.state.splices)));
// gift code
await lock('giftTerminal');await p.waitForTimeout(300);await k('z',1,400);await p.keyboard.type('helloworld',{delay:40});await k('Enter',1,500);await shot('gift');await esc();
console.log('gift',await p.evaluate(()=>[G.state.bag.core,G.state.bag.supercore]));
// trade send: lead... send cloud lumoth (index: team first)
const code=await p.evaluate(()=>{const c=G.state.cloud[0];const k=encodeTrade(c);return k});console.log('code',code);
await p.evaluate(()=>{G.state.cloud.shift()});
// receive in the same save, via UI
await lock('giftTerminal');await p.waitForTimeout(300);await k('ArrowDown',2);await k('z',1,400);await p.keyboard.type(code,{delay:20});await k('Enter',1,500);await shot('recv');await esc();
console.log('recv',await st());
// ride
await p.evaluate(()=>game.scene.getScene('World').enter('grove',16,9,'left'));await p.waitForTimeout(600);
await k('c',1,400);await shot('menu');
const items=await p.evaluate(()=>1);await k('ArrowDown',4);await k('z',1,600);console.log('riding',await st());
const t0=Date.now();await p.keyboard.down('ArrowLeft');await p.waitForTimeout(500);await p.keyboard.up('ArrowLeft');await p.waitForTimeout(300);console.log('ride moved',await st());await shot('ride');
// fly
await p.evaluate(()=>{const w=game.scene.getScene('World');w.lock(()=>w.fly())});await p.waitForTimeout(500);await shot('fly');await k('ArrowDown');await k('z',1,1500);await esc();console.log('flew',await st());
// glitched wild
await p.evaluate(()=>{DEV.glitch=true;DEV.ohko=true;G.state.team[0].moves=['recursion','heavyrack','recursion','recursion'];const w=game.scene.getScene('World');w.lock(()=>w.wild())});await p.waitForTimeout(2600);await shot('glitchbattle');
for(let i=0;i<30&&!(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy));i++)await k('z',1,300);
console.log('ach',await p.evaluate(()=>Object.keys(G.state.ach).join(',')),await p.evaluate(()=>JSON.stringify(G.state.stats)));
// card + trophies + summary of splice
await p.evaluate(()=>{const w=game.scene.getScene('World');w.lock(()=>w.netwalkerMenu())});await p.waitForTimeout(500);await shot('card');await k('ArrowDown');await k('z',1,500);await shot('trophies');await esc();
await p.evaluate(()=>{const w=game.scene.getScene('World');const c=G.state.team.find(c=>c.id.startsWith('x_'))||G.state.cloud.find(c=>c.id.startsWith('x_'));w.lock(()=>summaryScreen(w.ui,c))});await p.waitForTimeout(600);await shot('splicesum');await k('x');
console.log(errs.join('\n')||'no errors');await b.close()})();

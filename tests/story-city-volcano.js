const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){if(key==='z'){const st=await p.evaluate(()=>[Input.typing,!!(game.scene.getScene('World')||{}).inProfile]);if(st[0]){await p.keyboard.type('Tester');await p.keyboard.press('Enter');await p.waitForTimeout(d);continue}if(st[1]){await p.keyboard.press('x');await p.waitForTimeout(d);continue}}await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`q1_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const st=()=>p.evaluate(()=>JSON.stringify({map:G.state.map,x:G.state.x,y:G.state.y,team:G.state.team.map(c=>c.id+':'+c.lvl),flags:Object.keys(G.state.flags).filter(k=>G.state.flags[k]).join(','),cr:G.state.credits}));
const idle=async(max=120)=>{for(let i=0;i<max;i++){if(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')))return true;await k('z',1,230)}console.log('NOT IDLE');return false};
const walk=async(dir,ms)=>{await p.keyboard.down(dir);await p.waitForTimeout(ms);await p.keyboard.up(dir);await p.waitForTimeout(250)};
await p.evaluate(()=>{G.state=newState();G.state.name='Tester';const S=G.state;const c=makeCreature('kyubyte',33);c.moves=['eclipse','recursion','moonbeam','bitbite'];S.team.push(c);S.flags.starter='kitsunode';S.flags.guardian=S.flags.loopback=S.flags.cityIntro=true;DEV.ohko=true;DEV.enc='off';
 window.posOf=(m,ch)=>{const r=MAPS[m].rows;for(let y=0;y<r.length;y++){const x=r[y].indexOf(ch);if(x>=0)return[x,y]}};const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
await p.evaluate(()=>{inflict(G.state.team[0],'heat');const [x,y]=posOf('city','X');game.scene.getScene('World').enter('city',x,y-1,'down')});await p.waitForTimeout(500);
await k('z');await idle();console.log('chef',await p.evaluate(()=>[G.state.bag.solarcell,G.state.team[0].status||'none']));
await p.evaluate(()=>{healAll();game.scene.getScene('World').enter('city',36,15,'right')});await p.waitForTimeout(500);
await k('z');await p.waitForTimeout(800);await shot('arena_menu');await k('z');await p.waitForTimeout(400);await k('z');await p.waitForTimeout(3000);await shot('arena_b1');await idle(300);console.log('arena',await st(),await p.evaluate(()=>G.state.bag.failsafe));
await p.evaluate(()=>{healAll();const [x,y]=posOf('volcano','G');game.scene.getScene('World').enter('volcano',x,y-1,'down')});await p.waitForTimeout(500);
await k('z');await p.waitForTimeout(400);for(let i=0;i<6;i++)await k('z',1,300);await p.waitForTimeout(2500);await shot('forge_battle');await idle(300);console.log('forge',await st(),await p.evaluate(()=>G.state.bag.sigil_ember));
await shot('after');
// glide in volcano to cache
await p.evaluate(()=>game.scene.getScene('World').enter('volcano',30,2,'right'));await p.waitForTimeout(500);
await walk('ArrowRight',1100);await k('z');await idle();console.log('glide cache',await st(),await p.evaluate(()=>G.state.bag.solarcell));
// wild echo
await p.evaluate(()=>{const w=game.scene.getScene('World');w.lock(async()=>{const r=await w.battle({kind:'wild',foes:[makeEcho('staticat',24)]});await w.afterBattle(r)})});
await p.waitForTimeout(3500);await shot('wild_echo');await k('ArrowRight');await k('z');await p.waitForTimeout(300);await k('z');await p.waitForTimeout(300);await k('z');await p.waitForTimeout(600);await shot('echo_core');await idle();
console.log(errs.join('\n')||'no errors');await b.close()})();

const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){if(key==='z'){const st=await p.evaluate(()=>[Input.typing,!!(game.scene.getScene('World')||{}).inProfile]);if(st[0]){await p.keyboard.type('Tester');await p.keyboard.press('Enter');await p.waitForTimeout(d);continue}if(st[1]){await p.keyboard.press('x');await p.waitForTimeout(d);continue}}await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`q3_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const st=()=>p.evaluate(()=>JSON.stringify({map:G.state.map,x:G.state.x,y:G.state.y,team:G.state.team.map(c=>c.id+':'+c.lvl),flags:Object.keys(G.state.flags).filter(k=>G.state.flags[k]&&!k.startsWith('seal')).join(','),cr:G.state.credits}));
const idle=async(max=300)=>{for(let i=0;i<max;i++){if(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')))return true;await k('z',1,230)}console.log('NOT IDLE');return false};
const walk=async(dir,ms)=>{await p.keyboard.down(dir);await p.waitForTimeout(ms);await p.keyboard.up(dir);await p.waitForTimeout(250)};
const near=(m,ch)=>p.evaluate(([m,ch])=>{const M=MAPS[m];let X,Y;M.rows.forEach((r,y)=>{const x=r.indexOf(ch);if(x>=0&&X===undefined){X=x;Y=y}});const free=(x,y)=>{const c=(M.rows[y]||'')[x];return c!==undefined&&!'#~*+!@w^%'.includes(c)&&!M.objs[c]&&!/[0-9]/.test(c)};for(const [dx,dy,d] of [[0,1,'up'],[-1,0,'right'],[1,0,'left'],[0,-1,'down']])if(free(X+dx,Y+dy))return [m,X+dx,Y+dy,d];return null},[m,ch]);
const go=(m,x,y,d)=>p.evaluate(([m,x,y,d])=>{healAll();game.scene.getScene('World').enter(m,x,y,d)},[m,x,y,d]);
await p.evaluate(()=>{G.state=newState();G.state.name='Tester';const S=G.state;const c=makeCreature('kitsunexus',60);c.moves=['eclipse','recursion','moonbeam','bitbite'];const h=makeCreature('heliarch',60);S.team.push(c,h);S.flags.starter='kitsunode';
 ['guardian','loopback','cityIntro','kade1','mira1','kade2','mira2','kade3','echo1','echo2','echo3','echo4'].forEach(f=>S.flags[f]=true);DEV.ohko=true;DEV.enc='off';
 window.posOf=(m,ch)=>{const r=MAPS[m].rows;for(let y=0;y<r.length;y++){const x=r[y].indexOf(ch);if(x>=0)return[x,y]}};const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
// lift locked
await go('city',20,7,'up');await p.waitForTimeout(400);await k('z');await p.waitForTimeout(500);await shot('lift_locked');await idle();console.log('lift locked',await st());
// forge done -> mira hack
await p.evaluate(()=>{G.state.flags.forge=true;addItem('sigil_ember')});
await k('z');for(let i=0;i<7;i++)await k('z',1,350);await shot('lift_mira');await idle(40);await p.waitForTimeout(1200);await shot('peaks_arrive');console.log('peaks',await st());
// walk the trail: echo6 trigger
await go('peaks',17,27,'up');await p.waitForTimeout(300);await walk('ArrowUp',300);await idle();console.log('after echo6',await st());
await go('peaks',9,21,'up');await p.waitForTimeout(300);await walk('ArrowUp',1500);await p.waitForTimeout(300);await shot('glide');await idle();console.log('after glide',await st());
await go('peaks',22,14,'up');await p.waitForTimeout(300);await walk('ArrowUp',400);await idle();console.log('kade4?',await st(),await p.evaluate(()=>G.state.bag.fullpatch));
await go('peaks',16,9,'up');await p.waitForTimeout(300);await walk('ArrowUp',400);await idle();console.log('echo5?',await st());
await go('peaks',17,5,'up');await p.waitForTimeout(300);await walk('ArrowUp',600);await idle();console.log('summit',await st());
await go('peaks',17,3,'up');await p.waitForTimeout(400);await shot('raijin_corrupt');
await k('z');await p.waitForTimeout(400);for(let i=0;i<5;i++)await k('z',1,300);await p.waitForTimeout(2500);await shot('raijin_battle');await idle(300);
console.log('raijin',await st(),await p.evaluate(()=>[G.state.bag.sigil_tempest,game.scene.getScene('World').npcs.find(n=>n.def.kind==='guardian').spr.texture.key]));await shot('raijin_after');
// hermit quest
await p.evaluate(()=>{G.state.team.push(makeCreature('pegasync',35));const [x,y]=posOf('peaks','Q');game.scene.getScene('World').enter('peaks',x,y+1,'up')});await p.waitForTimeout(400);
await k('z');await idle();console.log('hermit',await p.evaluate(()=>[G.state.flags.q_peg,G.state.bag.wormvial]));
await p.evaluate(()=>G.state.team.pop());
// dive
await go('city',39,21,'down');await p.waitForTimeout(300);await shot('city_surf');
await p.evaluate(()=>game.scene.getScene('World').enter('city',39,23,'right'));await p.waitForTimeout(300);await walk('ArrowRight',300);await p.waitForTimeout(800);await idle();console.log('dive',await st());await shot('archive_arrive');
// back out to city and in again
await walk('ArrowDown',300);await p.waitForTimeout(800);await idle();console.log('undive',await st());
await go(...(await near('archive','R')));await p.waitForTimeout(400);await k('z');await p.waitForTimeout(300);
for(let i=0;i<3;i++)await k('z',1,350);await idle(300);console.log('mira3',await st(),await p.evaluate(()=>G.state.bag.reboot));
// echo7 trigger
await go('archive',15,13,'right');await walk('ArrowRight',400);await idle();console.log('echo7',await st());
// moat surf + guardian
await go('archive',19,7,'up');await walk('ArrowUp',600);await p.waitForTimeout(300);console.log('surf moat',await st());await shot('moat');
await go(...(await near('archive','G')));await k('z');await p.waitForTimeout(400);for(let i=0;i<5;i++)await k('z',1,300);await p.waitForTimeout(2500);await shot('akash_battle');await idle(300);
console.log('akash',await st(),await p.evaluate(()=>G.state.bag.sigil_root));await shot('akash_after');
// vault
await go('archive',33,14,'up');await k('z');await p.waitForTimeout(400);await k('z');await idle();await walk('ArrowUp',400);await shot('vault');
for(const ch of 'bcd'){await go(...(await near('archive',ch)));await p.waitForTimeout(300);await k('z');await idle();}
console.log('vault',await p.evaluate(()=>[G.state.bag.luckybit,G.state.bag.hypercore,G.state.bag.failsafe]));
// elder after rootg
console.log(errs.join('\n')||'no errors');await b.close()})();

const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){if(key==='z'){const st=await p.evaluate(()=>[Input.typing,!!(game.scene.getScene('World')||{}).inProfile]);if(st[0]){await p.keyboard.type('Tester');await p.keyboard.press('Enter');await p.waitForTimeout(d);continue}if(st[1]){await p.keyboard.press('x');await p.waitForTimeout(d);continue}}await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`q4_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const st=()=>p.evaluate(()=>JSON.stringify({map:G.state.map,x:G.state.x,y:G.state.y,team:G.state.team.map(c=>c.id+':'+c.lvl),flags:Object.keys(G.state.flags).filter(k=>G.state.flags[k]&&!k.startsWith('seal')).join(','),cr:G.state.credits}));
const idle=async(max=300)=>{for(let i=0;i<max;i++){if(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')))return true;await k('z',1,230)}console.log('NOT IDLE');return false};
const walk=async(dir,ms)=>{await p.keyboard.down(dir);await p.waitForTimeout(ms);await p.keyboard.up(dir);await p.waitForTimeout(250)};
const go=(m,x,y,d)=>p.evaluate(([m,x,y,d])=>{healAll();game.scene.getScene('World').enter(m,x,y,d)},[m,x,y,d]);
await p.evaluate(()=>{G.state=newState();G.state.name='Tester';const S=G.state;S.team.push(makeCreature('kitsunexus',70),makeCreature('heliarch',70));S.team[0].moves=['ninefold','eclipse','recursion','moonbeam'];S.team[1].moves=['supernova','gust','ember','scorch'];S.flags.starter='kitsunode';
 'guardian loopback cityIntro forge lift tempest'.split(' ').forEach(f=>S.flags[f]=true);addItem('sigil_ember');addItem('sigil_tempest');DEV.ohko=true;DEV.enc='off';
 window.posOf=(m,ch)=>{const r=MAPS[m].rows;for(let y=0;y<r.length;y++){const x=r[y].indexOf(ch);if(x>=0)return[x,y]}};const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
await go('shrine',16,2,'up');await walk('ArrowUp',200);await p.waitForTimeout(300);await shot('hatch_locked');await idle();console.log('hatch locked',await st());
await p.evaluate(()=>{G.state.flags.rootg=true;addItem('sigil_root')});
await walk('ArrowUp',200);await p.waitForTimeout(900);await idle();console.log('kernel',await st());await shot('kernel_arrive');
await go('kernel',26,15,'up');await p.waitForTimeout(300);await walk('ArrowUp',300);await idle();console.log('echo9',await st());
await go('kernel',19,17,'left');await p.waitForTimeout(300);await walk('ArrowLeft',400);await idle();console.log('kade5',await st(),await p.evaluate(()=>G.state.bag.fullpatch));
await go('kernel',12,25,'right');await p.waitForTimeout(300);await walk('ArrowRight',400);await idle();console.log('echo10',await st());
await go('kernel',16,28,'down');await p.waitForTimeout(300);console.log('at seal',await st());
await k('z');await p.waitForTimeout(400);await k('z');await idle();await walk('ArrowDown',1400);await idle();console.log('core',await st());await shot('core');
// finale
await k('z');for(let i=0;i<4;i++)await k('z',1,350);await p.waitForTimeout(3000);await shot('final_p1');
for(let i=0;i<300;i++){if(await p.evaluate(()=>!!G.state.flags.loopback1&&!game.scene.isActive('Battle')))break;await k('z',1,230)}
console.log('p1 done',await st());
for(let i=0;i<8;i++)await k('z',1,350);await p.waitForTimeout(3000);await shot('final_p2');
for(let i=0;i<300;i++){if(await p.evaluate(()=>!!G.state.flags.kernel))break;await k('z',1,230)}
for(let i=0;i<40;i++){if(await p.evaluate(()=>game.scene.getScene('UI').children.list.some(o=>o.depth===3001)))break;await k('z',1,300)}
await p.waitForTimeout(2500);await shot('credits');await p.waitForTimeout(4000);await shot('credits2');
await idle(200);console.log('ending',await st(),await p.evaluate(()=>[G.state.bag.omnicore,game.scene.getScene('World').npcs.find(n=>n.def.kind==='guardian').spr.texture.key]));
// bind loopback with sure catch
await p.evaluate(()=>{DEV.sureCatch=true;DEV.ohko=false});
// state-driven: talk until the battle opens, wait for the action menu, then BAG > first Core, repeat until bound
const hasText=(sc,re)=>p.evaluate(([sc,re])=>{if(!game.scene.isActive(sc))return false;const r=new RegExp(re);const walk=l=>l.some(o=>(o.visible!==false&&typeof o.text==='string'&&r.test(o.text))||(o.list&&walk(o.list)));return walk(game.scene.getScene(sc).children.list)},[sc,re]);
const inBattle=()=>p.evaluate(()=>game.scene.isActive('Battle'));
for(let i=0;i<40&&!await inBattle();i++)await k('z',1,300);
for(let tries=0;tries<6&&await inBattle();tries++){
  for(let i=0;i<60&&await inBattle()&&!await hasText('Battle','^FIGHT$');i++)await k('z',1,250);
  if(!await inBattle())break;
  await k('ArrowRight');await k('z',1,400);
  for(let i=0;i<20&&!await hasText('Battle','Core');i++)await p.waitForTimeout(150);
  await k('z',1,400);
  for(let i=0;i<80&&await inBattle()&&!await hasText('Battle','^FIGHT$');i++)await k('z',1,250);
}
await idle();
console.log('bound',await p.evaluate(()=>[G.state.caught.loopback,G.state.team.map(c=>c.id)]));await shot('after_bind');
// rematch
await p.evaluate(()=>{DEV.ohko=true;DEV.sureCatch=false});
await go('city',14,13,'left');await p.waitForTimeout(300);await shot('city_rivals');const cr0=await p.evaluate(()=>G.state.credits);
await k('z');await idle(300);await k('z');await p.waitForTimeout(300);await k('z');await idle(300);
await k('z');await idle(300);console.log('kade6',await st(),cr0);
// champion
await go('city',36,15,'right');await k('z');await p.waitForTimeout(800);await k('ArrowDown');await k('ArrowDown');await shot('arena_menu');await k('z');await p.waitForTimeout(400);await k('z');await idle(600);
console.log('champ',await st(),await p.evaluate(()=>G.state.bag.omnicore));
console.log(errs.join('\n')||'no errors');await b.close()})();

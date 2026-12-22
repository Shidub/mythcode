const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=200)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`shopb_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const busy=()=>p.evaluate(()=>game.scene.getScene('World').busy);
const hasText=re=>p.evaluate(re=>{const r=new RegExp(re);const walk=l=>l.some(o=>(o.visible!==false&&typeof o.text==='string'&&r.test(o.text))||(o.list&&walk(o.list)));return walk(game.scene.getScene('UI').children.list)},re);
const zUntil=async(re,max=30)=>{for(let i=0;i<max;i++){if(await hasText(re))return true;await k('z',1,300)}console.log('MISSING',re);return false};
const go=(m,x,y,d)=>p.evaluate(([m,x,y,d])=>game.scene.getScene('World').enter(m,x,y,d),[m,x,y,d]);
const ev=f=>p.evaluate(f);
await ev(()=>{G.state=newState();G.state.name='Tester';const S=G.state;S.team.push(makeCreature('kitsunexus',40));S.flags.starter='kitsunode';S.credits=60000;addItem('skysaddle');addItem('harness');
 'guardian loopback cityIntro forge pip'.split(' ').forEach(f=>S.flags[f]=true);['grove','marsh','shrine','wastes','city','home'].forEach(m=>S.visited[m]=true);DEV.enc='off';
 const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
await go('city',12,10,'up');await p.waitForTimeout(500);await k('z');await zUntil('Credits');await shot('disc_shop');await k('x',3,300);
// cartographer: buy 6 maps (dig between) to see price change
await go('city',25,10,'up');await p.waitForTimeout(500);await k('z');await zUntil('BUY A MAP');await shot('carto');
for(let n=0;n<6;n++){
  if(!await hasText('BUY A MAP')){await k('z');await zUntil('BUY A MAP')}
  await k('z',1,400); // buy
  await zUntil('^YES$',10); await k('z',1,400);
  for(let i=0;i<10&&!(await hasText('BUY A MAP'));i++)await k('z',1,350);
  await ev(()=>{const S=G.state;S.tmapFound=(S.tmapFound||0)+S.tmaps.length;S.tmaps=[];syncMaps()});
}
console.log('after 6',await ev(()=>JSON.stringify([G.state.tmapBought,tmapPrice(),G.state.credits])));
await shot('carto_tier2');
await k('x',4,300);for(let i=0;i<10&&await busy();i++)await k('z',1,300);
// PIP decor catalogue: buy first 3 items
await go('home',11,6,'up');await p.waitForTimeout(500);await k('z');await zUntil('DECOR CATALOGUE');await shot('pip');await k('z',1,400);await zUntil('Credits');await shot('catalogue');
for(let n=0;n<3;n++){await k('z',1,400);await zUntil('^YES$',6);await k('z',1,400);for(let i=0;i<6&&!(await hasText('Credits'));i++)await k('z',1,350);await k('ArrowDown',1,250)}
await k('x',2,400);for(let i=0;i<10&&await busy();i++)await k('x',1,300);await p.waitForTimeout(600);
console.log('decor',await ev(()=>JSON.stringify(G.state.decor)),await ev(()=>G.state.credits));
await shot('home_after');
// arrange: hide fern
await go('home',11,6,'up');await p.waitForTimeout(500);await k('z');await zUntil('ARRANGE DECOR');await k('ArrowDown');await k('z',1,400);await zUntil('ARRANGE');await k('z',1,300);await k('x',3,400);for(let i=0;i<10&&await busy();i++)await k('x',1,300);
console.log('arranged',await ev(()=>JSON.stringify(G.state.decor)),await ev(()=>game.scene.getScene('World').npcs.filter(n=>n.def.kind==='decor').map(n=>n.def.id).join(',')));
console.log(errs.join('\n')||'no errors');await b.close()})();

const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=200)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`shop_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const idle=async(max=80)=>{for(let i=0;i<max;i++){if(await p.evaluate(()=>game.scene.isActive('World')&&!game.scene.getScene('World').busy))return true;await k('x',1,200)}console.log('NOT IDLE');return false};
const go=(m,x,y,d)=>p.evaluate(([m,x,y,d])=>game.scene.getScene('World').enter(m,x,y,d),[m,x,y,d]);
const ev=f=>p.evaluate(f);
await ev(()=>{G.state=newState();G.state.name='Tester';const S=G.state;S.team.push(makeCreature('kitsunexus',40),makeCreature('heliarch',40));S.flags.starter='kitsunode';S.credits=200000;
 'guardian loopback cityIntro forge pip'.split(' ').forEach(f=>S.flags[f]=true);['grove','marsh','shrine','wastes','city'].forEach(m=>S.visited[m]=true);DEV.enc='off';
 const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
// ---- disc shop: M at (12,9), stand below facing up
await go('city',12,10,'up');await p.waitForTimeout(600);await k('z');await p.waitForTimeout(500);await k('z',1,300);await k('ArrowDown',2);await shot('disc_shop');
await k('z',1,400);await k('x',2,300);await idle();
console.log('discs bought',await ev(()=>Object.keys(G.state.bag).filter(k=>k.startsWith('disc_')).map(k=>k+':'+G.state.bag[k]).join(','),'credits',await ev(()=>G.state.credits)));
console.log('stock', await ev(()=>stockOf('discs').length+' city, '+stockOf('discsX').length+' bazaar; tempest adds '+(G.state.flags.tempest=true,stockOf('discs').length)));
// teach via function: give kitsunexus eclipse disc (Moon) and a non-matching one
console.log('problems',await ev(()=>[discProblem(G.state.team[0],'disc_eclipse'),discProblem(G.state.team[0],'disc_lavascript'),discProblem(G.state.team[1],'disc_lavascript')]));
await ev(()=>{addItem('disc_nightglide');G.state.team[0].moves=G.state.team[0].moves.slice(0,4)});
await ev(()=>{const w=game.scene.getScene('World');w.lock(()=>teachDisc(w,'disc_nightglide'))});await p.waitForTimeout(600);await k('z',1,400);await p.waitForTimeout(300);await shot('teach_forget');await k('z',1,400);await idle();
console.log('taught',await ev(()=>[G.state.team[0].moves.join(','),G.state.bag.disc_nightglide]));
// ---- tailor J (15,9)
await go('city',15,10,'up');await p.waitForTimeout(500);await k('z');await p.waitForTimeout(500);await k('z',1,300);await k('ArrowDown',7,250);await shot('tailor_preview');
await k('z',1,400);await k('z',1,400);await p.waitForTimeout(300);await k('z',1,400);await k('x',3,300);await idle();
console.log('outfit',await ev(()=>[G.state.outfit,Object.keys(G.state.flags).filter(f=>f.startsWith('own_')).join(',')]));
// render all outfits side by side
await ev(()=>{const ui=game.scene.getScene('UI');const ids=Object.keys(OUTFITS);const was=G.state.outfit;window._outs=ids;ids.forEach((id,i)=>{G.state.outfit=id;Art.buildPlayer(game.scene.getScene('World'));for(const d of ['down','up','left']){const src=game.scene.getScene('World').textures.get('p_player_'+d+'_0').getSourceImage();const c=document.createElement('canvas');c.width=16;c.height=16;c.getContext('2d').drawImage(src,0,0);ui.textures.addCanvas('ot_'+id+d,c);ui.add.image(14+(i%15)*31,40+Math.floor(i/15)*90+['down','up','left'].indexOf(d)*26,'ot_'+id+d).setScale(1.5).setDepth(5000)}});G.state.outfit=was;Art.buildPlayer(game.scene.getScene('World'));ui.add.rectangle(0,0,480,320,0x140f22).setOrigin(0).setDepth(4999)});
await p.waitForTimeout(300);await shot('outfits_all');
await ev(()=>{const ui=game.scene.getScene('UI');ui.children.list.filter(o=>o.depth>=4999).forEach(o=>o.destroy())});
// ---- cartographer Z (25,9)
await go('city',25,10,'up');await p.waitForTimeout(500);await k('z');for(let i=0;i<6;i++)await k('z',1,350);await shot('carto_menu');
await k('z',1,400);await k('z',1,400);await p.waitForTimeout(300);for(let i=0;i<4;i++)await k('z',1,350);await k('x',2,300);await idle();
console.log('maps',await ev(()=>JSON.stringify([G.state.tmaps,G.state.tmapBought,G.state.bag.tmap,G.state.credits])));
await ev(()=>{const w=game.scene.getScene('World');w.lock(()=>readMaps(w))});await p.waitForTimeout(700);await shot('map_read');await k('z',1,400);await idle();
// buy 5 more via loop to see tier
const t0=await ev(()=>{const S=G.state;S.tmaps=[];const r=[];for(let i=0;i<12;i++){r.push(tmapPrice());S.tmapBought++;}return r.join(' ')});console.log('price ladder',t0);
// dig: put a map in city, stand next to it
await ev(()=>{const S=G.state;S.tmaps=[newTreasure()];syncMaps()});const tm=await ev(()=>G.state.tmaps[0]);console.log('spot',JSON.stringify(tm));
await ev(()=>{const t=G.state.tmaps[0];game.scene.getScene('World').enter(t.map,t.x,t.y,'down')});await p.waitForTimeout(800);await k('z');await p.waitForTimeout(900);await shot('dig');await idle();
console.log('dug',await ev(()=>[G.state.tmapFound,G.state.tmaps.length,G.state.bag.tmap]));
// loot distribution
console.log('loot', await ev(()=>{const S=G.state;const c={};for(const f of [0,5,12,20]){S.tmapFound=f;S.flags.ch8=f>=20;for(let i=0;i<400;i++){const L=rollLoot({tier:Math.min(5,Math.floor(f/5))});const key=f+':'+(L.rare?'OMNI':L.decor?'decor':L.outfit?'outfit':L.items.some(x=>x[0].startsWith('disc_'))?'disc':L.items.some(x=>ITEMS[x[0]].cat==='held')?'held':'bundle');c[key]=(c[key]||0)+1}}S.decor={};Object.keys(S.flags).filter(k=>k.startsWith('own_')).forEach(k=>delete S.flags[k]);return JSON.stringify(c)}));
// ---- home decor
await ev(()=>{G.state.decor={};});
await go('home',11,6,'up');await p.waitForTimeout(600);await k('z');await p.waitForTimeout(500);await shot('pip_menu');await k('z',1,400);
for(let i=0;i<16;i++){await k('z',1,350);await k('z',1,350);await k('z',1,500);await k('ArrowDown',1,200)}
await k('x',2,400);await idle();await p.waitForTimeout(500);
console.log('decor',await ev(()=>JSON.stringify(G.state.decor)),'credits',await ev(()=>G.state.credits));
await ev(()=>{Object.keys(DECOR).forEach(k=>G.state.decor[k]=true);game.scene.getScene('World').enter('home',10,8,'up')});await p.waitForTimeout(800);
await ev(()=>game.scene.getScene('World').cameras.main.stopFollow().centerOn(176,100));await p.waitForTimeout(300);await shot('home_decor');
await ev(()=>game.scene.getScene('World').cameras.main.startFollow(game.scene.getScene('World').player));
// jukebox at 14,2 : stand at 14,3 facing up
await go('home',14,3,'up');await p.waitForTimeout(500);await k('z');await p.waitForTimeout(400);await k('ArrowDown',2);await k('z',1,500);await idle();console.log('homeMusic',await ev(()=>[G.state.homeMusic,Sound.cur||'']));
await go('home',19,4,'right');await p.waitForTimeout(400);await k('z');await idle();
// bag shows discs pocket and treasure map count
await ev(()=>{const S=G.state;S.tmaps=[newTreasure(),newTreasure()];syncMaps();});
await ev(()=>{const w=game.scene.getScene('World');w.lock(()=>w.bagMenu())});await p.waitForTimeout(500);await shot('bag_pockets');await k('x',3,300);await idle();
console.log(errs.join('\n')||'no errors');await b.close()})();

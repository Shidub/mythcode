const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`q7_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const busy=()=>p.evaluate(()=>!(game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')&&!game.scene.isActive('Double')));
const idle=async(max=500,snapAt=[])=>{for(let i=0;i<max;i++){if(!await busy())return true;if(snapAt.includes(i))await shot('snap'+i);await k(i%9===8?'ArrowDown':'z',1,200)}console.log('NOT IDLE');await shot('stuck');return false};
const st=()=>p.evaluate(()=>JSON.stringify({map:G.state.map,x:G.state.x,y:G.state.y,team:G.state.team.map(c=>c.id+':'+c.lvl+':'+c.hp).join(' '),cr:G.state.credits,rep:G.state.rep,q:Object.fromEntries(Object.entries(G.state.quests).map(([a,b])=>[a,b.end||b.stage])),f:['ch5','wardens1','purgeReady','ch5done','sphinx','prime','ch6'].filter(f=>G.state.flags[f]).join(','),shards:G.state.bag.backupshard||0,crate:G.state.bag.glitchcrate||0}));
const near=(m,ch)=>p.evaluate(([m,ch])=>{const M=MAPS[m];let X,Y;M.rows.forEach((r,y)=>{const x=r.indexOf(ch);if(x>=0&&X===undefined){X=x;Y=y}});const free=(x,y)=>{const c=(M.rows[y]||'')[x];return c!==undefined&&!'#~*+!@w^%'.includes(c)&&!M.objs[c]&&!/[0-9]/.test(c)};for(const [dx,dy,d] of [[0,1,'up'],[-1,0,'right'],[1,0,'left'],[0,-1,'down']])if(free(X+dx,Y+dy))return [m,X+dx,Y+dy,d];return null},[m,ch]);
const go=async(m,x,y,dir)=>{await p.evaluate(([m,x,y,dir])=>{const w=game.scene.getScene('World');w.enter(m,x,y,dir)},[m,x,y,dir]);await p.waitForTimeout(400)};
const talk=async(m,x,y,dir,snaps=[])=>{await p.evaluate(()=>healAll());await go(m,x,y,dir);await k('z',1,300);await idle(500,snaps)};
await p.evaluate(()=>{G.state=newState();const S=G.state;S.name='Tess';
 for(const [id,l] of [['kitsunexus',62],['heliarch',62],['grimwyrm',60],['colossync',60]])S.team.push(makeCreature(id,l));
 Object.assign(S.flags,{starter:'kitsunode',forge:true,tempest:true,rootg:true,kernel:true,champion:true,loopback:true,loopback1:true,lift:true,cityIntro:true});
 S.credits=5000;DEV.enc='off';DEV.ohko=true;const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
// kernel: LOOPBACK
await talk(...(await near('kernel','O')),[3]);console.log('kernel',await st());
// hatch warp
await go('kernel',1,26,'left');await p.keyboard.down('ArrowLeft');await p.waitForTimeout(400);await p.keyboard.up('ArrowLeft');await p.waitForTimeout(800);await idle();await shot('fields_arrive');console.log('warp',await st());
await talk(...(await near('fields','L')));
// wardens double battle with LOOPBACK
await go(...(await near('fields','W')));await k('z',1,300);await p.waitForTimeout(2500);await shot('wardens_intro');await idle(600,[25]);console.log('wardens',await st());
await talk(...(await near('fields','T')),[2]);console.log('term',await st());
await talk(...(await near('fields','s')));
// bazaar
await go('bazaar',17,22,'up');await shot('bazaar');
await talk(...(await near('bazaar','S')));console.log('sable',await st());
await talk(...(await near('bazaar','K')),[30]);console.log('kade',await st());
await talk(...(await near('bazaar','z')));
await go(...(await near('bazaar','H')));await k('ArrowUp');await k('z',1,400);await shot('shop');await k('x',3,300);await idle();
// woods
await go('fields',38,14,'right');await p.keyboard.down('ArrowRight');await p.waitForTimeout(400);await p.keyboard.up('ArrowRight');await p.waitForTimeout(800);await idle();await shot('woods');
await talk(...(await near('woods','E')));console.log('elder',await st());
await talk(...(await near('woods','R')));await talk(...(await near('woods','z')));
// fields: lost myth + grub
await talk(...(await near('fields','Y')));await talk(...(await near('fields','G')));console.log('grub',await st());
// woods: elder -> hunters
await talk(...(await near('woods','E')),[20]);console.log('hunters',await st());
// warp into woods -> purge
await go('fields',38,14,'right');await p.keyboard.down('ArrowRight');await p.waitForTimeout(400);await p.keyboard.up('ArrowRight');await p.waitForTimeout(800);
for(let i=0;i<60;i++){if(await p.evaluate(()=>!!game.scene.getScene('UI').children.list.find(o=>o.type==='Container'&&o.depth>=1000&&o.visible&&o.list.some(t=>t.text==='LOOPBACK'))))break;await k('z',1,250)}
await shot('purge_pick');await k('ArrowDown');await k('z',1,400);await p.waitForTimeout(2000);await shot('purge_battle');await idle(800);console.log('purge',await st());
// terminal with shards
await talk(...(await near('fields','T')));console.log('term2',await st());
// card + quests
await p.evaluate(()=>{const w=game.scene.getScene('World');w.lock(()=>questScreen(w.ui))});await p.waitForTimeout(600);await shot('quests');await k('x');await idle();
// citadel
await go('bazaar',17,1,'up');await p.keyboard.down('ArrowUp');await p.waitForTimeout(400);await p.keyboard.up('ArrowUp');await p.waitForTimeout(800);await idle();await shot('citadel');console.log('cit',await st());
await go(...(await near('citadel','X')));await k('z',1,300);
for(const ans of [1,0,2]){for(let i=0;i<8;i++){await k('z',1,250)}await shot('riddle');await k('ArrowDown',ans);await k('z',1,300)}
await idle();console.log('sphinx',await st());
await talk(...(await near('citadel','P')));console.log('prime',await st());
await talk(...(await near('citadel','R')),[12]);console.log('core',await st());
await shot('end');
console.log('errs',errs.slice(0,5));await b.close()})();

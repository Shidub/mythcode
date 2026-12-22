const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`sq_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const busy=()=>p.evaluate(()=>!(game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')&&!game.scene.isActive('Double')));
const idle=async(max=500,snapAt=[])=>{for(let i=0;i<max;i++){if(!await busy())return true;if(snapAt.includes(i))await shot('snap'+i);await k(i%9===8?'ArrowDown':'z',1,200)}console.log('NOT IDLE');await shot('stuck');return false};
const st=()=>p.evaluate(()=>JSON.stringify({map:G.state.map,x:G.state.x,y:G.state.y,team:G.state.team.map(c=>c.id+':'+c.lvl+':'+c.hp).join(' '),cr:G.state.credits,rep:G.state.rep,q:Object.fromEntries(Object.entries(G.state.quests).map(([a,b])=>[a,b.end||b.stage])),f:['ch6','shoreIntro','lbShore','ritualReady','kadeFree','ch7','miraSaved','ch8','giftRoot','giftUnbound','giftSyndicate'].filter(f=>G.state.flags[f]).join(','),fate:G.state.flags.sableFate,lean:G.state.flags.leaning,x0:[0].filter(f=>G.state.flags[f]).join(',')}));
const near=(m,ch)=>p.evaluate(([m,ch])=>{const M=MAPS[m];let X,Y;M.rows.forEach((r,y)=>{const x=r.indexOf(ch);if(x>=0&&X===undefined){X=x;Y=y}});const free=(x,y)=>{const c=(M.rows[y]||'')[x];return c!==undefined&&!'#~*+!@w^%'.includes(c)&&!M.objs[c]&&!/[0-9]/.test(c)};for(const [dx,dy,d] of [[0,1,'up'],[-1,0,'right'],[1,0,'left'],[0,-1,'down']])if(free(X+dx,Y+dy))return [m,X+dx,Y+dy,d];return null},[m,ch]);
const go=async(m,x,y,dir)=>{await p.evaluate(([m,x,y,dir])=>{const w=game.scene.getScene('World');w.enter(m,x,y,dir)},[m,x,y,dir]);await p.waitForTimeout(400)};
const talk=async(m,x,y,dir,snaps=[])=>{await p.evaluate(()=>healAll());await go(m,x,y,dir);await k('z',1,300);await idle(500,snaps)};
const zidle=async(max=600,snapAt=[])=>{for(let i=0;i<max;i++){if(!await busy())return true;if(snapAt.includes(i))await shot('snap'+i);await k('z',1,200)}console.log('NOT IDLE');await shot('stuck');return false};
const S=f=>p.evaluate(f);
const night=()=>S(()=>{skipTo(22)}),day=()=>S(()=>{skipTo(12)});
const wx=(m,w)=>p.evaluate(([m,w])=>{G.state.wx[m]={w,until:G.state.clock+600}},[m,w]);
const q=id=>p.evaluate(id=>JSON.stringify(G.state.quests[id]||null),id);
const tk=async(m,ch,snaps=[])=>{await p.evaluate(()=>healAll());await go(...(await near(m,ch)));await k('z',1,300);await zidle(600,snaps)};
await p.evaluate(()=>{G.state=newState();const S=G.state;S.name='Tess';
 for(const [id,l] of [['lumoth',20],['golemframe',40],['kitsunexus',62],['heliarch',62]])S.team.push(makeCreature(id,l));
 Object.assign(S.flags,{starter:'kitsunode'});S.credits=5000;
 S.quests={main8:{stage:1,end:'done'}};
 DEV.enc='off';DEV.ohko=true;const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
// 1 ADA
await day();await tk('grove','r');console.log('ada0',await q('ada'));
await day();await go('marsh',38,2,'right');console.log('ghost by day?',await S(()=>!!game.scene.getScene('World').npcs.find(n=>n.def.id==='ada_ghost')));
await night();await go('marsh',38,3,'up');await p.waitForTimeout(300);await shot('ghost');
await tk('marsh','d');console.log('ada after ghost',await q('ada'));
await tk('shrine','l');console.log('ada lantern',await q('ada'));
await night();await tk('marsh','d');console.log('ada end',await q('ada'),await S(()=>JSON.stringify(G.state.team.map(c=>c.id+(c.var||'')+':'+c.lvl+':'+c.moves.join('/'))+' bag:'+G.state.bag.oldnetlink)));
// 2 SWAP
await day();await tk('city','t');console.log('swap0',await q('swap'));
await tk('wastes','s');console.log('swap1',await q('swap'));
await wx('volcano','clear');await tk('volcano','g');console.log('swap still1',await q('swap'));
await wx('volcano','heat');await tk('volcano','g');console.log('swap2',await q('swap'));
await tk('city','t');console.log('swap end',await q('swap'),await S(()=>G.state.team.concat(G.state.cloud).map(c=>c.id).join(',')));
// 3 STARS
await tk('peaks','z');console.log('stars0',await q('stars'));
await day();await wx('peaks','snow');await go('peaks',10,28,'up');console.log('stars by day',await S(()=>game.scene.getScene('World').npcs.filter(n=>/^star\d/.test(n.def.id)).length));
await night();await wx('peaks','snow');await go('peaks',10,28,'up');console.log('stars at snowy night',await S(()=>game.scene.getScene('World').npcs.filter(n=>/^star\d/.test(n.def.id)).length));
for(const c of ['x','y','w']){await night();await wx('peaks','snow');await tk('peaks',c);}
console.log('stars1',await q('stars'),await S(()=>G.state.bag.starfrag));
await tk('archive','s');console.log('stars2',await q('stars'));
await tk('peaks','z');console.log('stars end',await q('stars'),await S(()=>G.state.bag.starchart+' outfit '+outfitOpen('stargazer')));
// 4 BETA
await tk('fields','z');console.log('beta0',await q('beta'),await S(()=>G.state.bag.patchnote));
await tk('bazaar','j');console.log('beta junk',await S(()=>G.state.bag.patchnote+' cr '+G.state.credits));
await night();await tk('woods','n');console.log('beta1',await q('beta'),await S(()=>G.state.bag.patchnote));
await S(()=>{DEV.ohko=false});
await p.evaluate(()=>healAll());await go(...(await near('citadel','t')));await k('z',1,300);
for(let i=0;i<40;i++){await k('z',1,200);if(await S(()=>game.scene.isActive('Battle')))break}
await p.waitForTimeout(2500);await shot('beta_battle');console.log('invert in battle',await S(()=>ENV.invert+' eff Sun>Bloom '+effectiveness('Sun',['Bloom'])));
await S(()=>{DEV.ohko=true});await zidle(800);console.log('beta end',await q('beta'),await S(()=>G.state.bag.betapatch+' invert '+ENV.invert+' eff '+effectiveness('Sun',['Bloom'])));
// 5 YMIR
await tk('nullshore','m');console.log('ymir0',await q('ymir'));
await tk('foundry','k');console.log('keeper no chrome',await S(()=>G.state.bag.mirrorshard));
await S(()=>{const T=G.state.team;const i=T.findIndex(c=>c.id==='golemframe');[T[0],T[i]]=[T[i],T[0]]});
await tk('foundry','k');console.log('keeper chrome',await S(()=>G.state.bag.mirrorshard));
await night();await tk('threshold','m');console.log('ymir1',await q('ymir'));
await tk('staticsea','y',[40]);console.log('ymir end',await q('ymir'),await S(()=>G.state.flags.sq_ymir+' caught '+!!G.state.caught.ymirror));
console.log('ach',await S(()=>Object.keys(G.state.ach||{}).filter(a=>a.startsWith('sq')).join(',')));
console.log('errs',errs.slice(0,5));await b.close()})();

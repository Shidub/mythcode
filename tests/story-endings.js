const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`q9_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const busy=()=>p.evaluate(()=>!(game.scene.isActive('World')&&!game.scene.getScene('World').busy&&!game.scene.isActive('Battle')&&!game.scene.isActive('Double')));
const idle=async(max=500,snapAt=[])=>{for(let i=0;i<max;i++){if(!await busy())return true;if(snapAt.includes(i))await shot('snap'+i);await k(i%9===8?'ArrowDown':'z',1,200)}console.log('NOT IDLE');await shot('stuck');return false};
const st=()=>p.evaluate(()=>JSON.stringify({map:G.state.map,x:G.state.x,y:G.state.y,team:G.state.team.map(c=>c.id+':'+c.lvl+':'+c.hp).join(' '),cr:G.state.credits,rep:G.state.rep,q:Object.fromEntries(Object.entries(G.state.quests).map(([a,b])=>[a,b.end||b.stage])),f:['ch8','thresholdIntro','vesnaT','doorIntro','fin_balance','fin_restore','fin_open','ch9','seaIntro','gh1'].filter(f=>G.state.flags[f]).join(','),fin:G.state.flags.finale,ends:JSON.stringify(G.state.flags.endings||{}),x0:[0].filter(f=>G.state.flags[f]).join(',')}));
const near=(m,ch)=>p.evaluate(([m,ch])=>{const M=MAPS[m];let X,Y;M.rows.forEach((r,y)=>{const x=r.indexOf(ch);if(x>=0&&X===undefined){X=x;Y=y}});const free=(x,y)=>{const c=(M.rows[y]||'')[x];return c!==undefined&&!'#~*+!@w^%'.includes(c)&&!M.objs[c]&&!/[0-9]/.test(c)};for(const [dx,dy,d] of [[0,1,'up'],[-1,0,'right'],[1,0,'left'],[0,-1,'down']])if(free(X+dx,Y+dy))return [m,X+dx,Y+dy,d];return null},[m,ch]);
const go=async(m,x,y,dir)=>{await p.evaluate(([m,x,y,dir])=>{const w=game.scene.getScene('World');w.enter(m,x,y,dir)},[m,x,y,dir]);await p.waitForTimeout(400)};
const talk=async(m,x,y,dir,snaps=[])=>{await p.evaluate(()=>healAll());await go(m,x,y,dir);await k('z',1,300);await idle(500,snaps)};
const zidle=async(max=900,snapAt=[])=>{for(let i=0;i<max;i++){if(!await busy())return true;if(snapAt.includes(i))await shot('snap'+i);await k('z',1,200)}console.log('NOT IDLE');await shot('stuck');return false};
const hasText=t=>p.evaluate(t=>{const f=o=>o.list?o.list.some(f):(o.text||'').includes(t);return game.scene.getScene('UI').children.list.some(o=>o.visible!==false&&f(o))},t);
const zUntil=async(t,max=80)=>{for(let i=0;i<max;i++){if(await hasText(t))return true;await k('z',1,220)}console.log('no text',t);await shot('notext');return false};
const walk=async(dir)=>{const K={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'}[dir];await p.keyboard.down(K);await p.waitForTimeout(400);await p.keyboard.up(K);await p.waitForTimeout(900);await zidle()};
await p.evaluate(()=>{G.state=newState();const S=G.state;S.name='Tess';
 for(const [id,l] of [['kitsunexus',76],['heliarch',75],['voltwraith',74],['sphinxcode',74]])S.team.push(makeCreature(id,l));
 S.team.forEach(c=>{c.moves.sort((a,b)=>(MOVES[b].pow||0)-(MOVES[a].pow||0))});
 Object.assign(S.flags,{starter:'kitsunode',kernel:true,champion:true,ch5:true,ch5done:true,ch6:true,shoreIntro:true,ritualReady:true,ch7:true,miraSaved:true,hollowIntro:true,sableFate:'saved',ch8:true,kadeFree:true,surf:true});
 S.quests={main7:{stage:2,end:'done'},main8:{stage:1,end:'done'},main9:{stage:0,end:null}};S.rep={root:3,unbound:3,syndicate:3};
 DEV.enc='off';DEV.ohko=true;const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
await go('hollow',16,1,'up');await walk('up');await shot('threshold');console.log('thr',await st());
await talk(...(await near('threshold','V')));await talk(...(await near('threshold','L')));console.log('vesna',await st());
await go('threshold',17,1,'up');await walk('up');await shot('door');console.log('door',await st());
await talk('door',7,6,'up');await talk('door',5,8,'up');
// the choice: BALANCE
await go('door',9,4,'up');await k('z',1,300);await zUntil('How should it end?');await shot('choice');await k('ArrowDown',2);await k('z',1,300);
await zidle(900,[20,60,120]);console.log('balance',await st());
await talk('door',7,6,'up');
// relive: RESTORE
await go('door',9,4,'up');await k('z',1,300);await zUntil('Relive');await k('ArrowDown');await k('z',1,300);await zUntil('How should it end?');await k('z',1,300);await zidle(900,[40]);console.log('restore',await st());
// relive: OPEN
await go('door',9,4,'up');await k('z',1,300);await zUntil('Relive');await k('ArrowDown');await k('z',1,300);await zUntil('How should it end?');await k('ArrowDown');await k('z',1,300);await zidle(900,[40]);console.log('open',await st());
// static sea
await go('door',9,2,'up');await walk('up');await shot('sea');console.log('sea',await st());
await talk(...(await near('staticsea','G')));console.log('gh',await st());
console.log('ach',await p.evaluate(()=>Object.keys(G.state.ach||{}).join(',')));
console.log('errs',errs.slice(0,5));await b.close()})();

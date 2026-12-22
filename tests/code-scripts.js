const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=220)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`scr_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
const ev=(f,a)=>p.evaluate(f,a);
const hasText=(re,sc='UI')=>p.evaluate(([re,sc])=>{if(!game.scene.isActive(sc))return false;const r=new RegExp(re);const walk=l=>l.some(o=>(o.visible!==false&&typeof o.text==='string'&&r.test(o.text))||(o.list&&walk(o.list)));return walk(game.scene.getScene(sc).children.list)},[re,sc]);
const zUntil=async(re,sc='UI',max=30)=>{for(let i=0;i<max;i++){if(await hasText(re,sc))return true;await k('z',1,300)}console.log('MISSING',re);return false};
const busy=()=>ev(()=>game.scene.getScene('World').busy);
const idle=async()=>{for(let i=0;i<40&&await busy();i++)await k('z',1,250)};
const esc=async()=>{for(let i=0;i<30&&await busy();i++)await k('x',1,250)};
const waitText=async(re,sc='UI',ms=6000)=>{for(let t=0;t<ms;t+=150){if(await hasText(re,sc))return true;await p.waitForTimeout(150)}console.log('NO',re);return false};
const waitMenu=async(re,ms=6000)=>{for(let t=0;t<ms;t+=150){const m=await ev(()=>G.menuSel&&G.menuSel.title);if(m&&new RegExp(re).test(m))return true;await p.waitForTimeout(150)}console.log('NO MENU',re);return false};
const choose=async(label,title)=>{if(title)await waitMenu(title);for(let i=0;i<16;i++){const l=await ev(()=>G.menuSel&&String(G.menuSel.label));if(l&&l.includes(label))break;await k('ArrowDown',1,140)}await k('z',1,350)};
const zMenu=async(re)=>{for(let i=0;i<12;i++){const m=await ev(()=>G.menuSel&&G.menuSel.title);if(m&&new RegExp(re).test(m))return true;await k('z',1,450)}console.log('NO zMenu',re);return false};
const go=async(m,x,y,d)=>{await ev(([m,x,y,d])=>game.scene.getScene('World').enter(m,x,y,d),[m,x,y,d]);await p.waitForTimeout(500)};
const st=()=>ev(()=>{const S=G.state;return JSON.stringify({snips:Object.keys(S.snips||{}).length,case:!!S.bag.scriptcase,scripts:(S.scripts||[]).map(s=>MOVES[s.id]&&MOVES[s.id].name),run:S.scriptsRun||0,cr:S.credits})});
await ev(()=>{G.state=newState();G.state.name='Tester';const S=G.state;S.team.push(makeCreature('kitsunexus',40),makeCreature('phoenixel',40));S.flags.starter='kitsunode';S.credits=60000;
 'guardian loopback cityIntro forge pip'.split(' ').forEach(f=>S.flags[f]=true);['grove','marsh','shrine','wastes','city','home','center'].forEach(m=>S.visited[m]=true);DEV.enc='off';
 const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
// 1. pick up a snippet before having the case
const adj=await ev(()=>{const [m,x,y]=SNIP_SPOTS[0];for(const [dx,dy,d] of [[-1,0,'right'],[1,0,'left'],[0,1,'up'],[0,-1,'down']]){const c=MAPS[m].rows[y+dy][x+dx];if(c!==undefined&&!SOLID_TILES.includes(c)&&!MAPS[m].objs[c])return [x+dx,y+dy,d]}});
await go('grove',adj[0],adj[1],adj[2]);await shot('snip_grove');await k('z',1,400);await shot('snip_msg');
let saw=false;for(let i=0;i<8;i++){if(await hasText('Glitch City knows'))saw=true;await k('z',1,350)}await idle();
console.log('1 pickup',await st(),'hint',saw);
// 2. coder
await go('city',28,10,'up');await k('z',1,400);await zUntil('Script Case!');await idle();
console.log('2 coder',await st());
await k('z',1,400);await choose('ANY TIPS','Snippets');await waitText('NYX');await shot('coder_tip');await k('z',1,350);await waitMenu('Snippets');await k('x',1,300);await esc();
console.log('2b after menu',await st());
// 3. compile at the Cloud terminal in the Netwalker Center (C at 8,2)
await go('center',8,3,'up');await k('z',1,500);await shot('cloud_menu');await choose('SCRIPT COMPILER','CLOUD TERMINAL');
await choose('COMPILE NEW','Case');
await waitMenu('HEADER');await shot('pick_header');await choose('moon.h');
await waitMenu('DAMAGE');await choose('hit()');
await waitMenu('MODIFIER');await shot('pick_mod');await choose('aim++');
await waitText('Compile moon');await shot('confirm');await choose('YES');await zMenu('Case 1/');
console.log('3 compiled',await st());
// 4. give all snippets, compile code.h + blast + sleep.dll + lock_on
await ev(()=>{for(const k in SNIPS)G.state.snips[k]=true});
await choose('COMPILE NEW','Case');await choose('code.h','HEADER');await choose('blast()','DAMAGE');await choose('sleep.dll','EFFECT');await waitMenu('ADD EFFECT');await shot('add_effect');await choose('(none)');
await choose('lock_on','MODIFIER');await waitText('Compile code');await shot('confirm2');await choose('YES');await zMenu('Case 2/');
console.log('4 compiled',await st());
await choose('VIEW SCRIPTS','Case');await waitMenu('SCRIPTS');await shot('view');await k('x',1,300);
await waitMenu('Case');await k('x',1,300);await esc();
// rules
console.log('rules',await ev(()=>JSON.stringify([['h_moon'],['h_moon','h_sun','p_hit'],['h_moon','x_leech'],['h_moon','s_heat','s_jam'],['h_moon','u_atk'],['h_moon','p_crash','m_quick','x_crit'],['h_virus','s_sleep','m_lock'],['h_moon','p_ping','d_def','u_spd']].map(ps=>{const m=compileScript(ps);return m.err||m.name+' | '+m.desc+' | '+m.cost}))));
// 5. single battle: lead kitsunexus (Moon/Code) runs moon.hit(aim)
await ev(()=>{const w=game.scene.getScene('World');w.lock(()=>w.battle({kind:'wild',foes:[makeCreature('golemframe',50)]}))});
await zUntil('What will','Battle',40);
await k('ArrowRight');await k('z',1,400);await waitMenu('BAG');await shot('bag_pockets');await choose('SCRIPTS');await waitMenu('SCRIPTS');await shot('scripts_pocket');await choose('moon.hit');
const foeHp0=await ev(()=>game.scene.getScene('Battle').foe.hp);
let ran=false;for(let i=0;i<10;i++){if(await hasText('ran moon','Battle')){ran=true;await shot('ran');}if(await hasText('What will','Battle'))break;await k('z',1,350)}
console.log('5 battle ran',ran,'foe hp',foeHp0,'->',await ev(()=>game.scene.getScene('Battle').foe.hp),await st());
// end battle 5
await ev(()=>{game.scene.getScene('Battle').foe.hp=0});
for(let i=0;i<30&&(await ev(()=>game.scene.isActive('Battle')));i++)await k('z',1,300);
await idle();
// 6. wrong type: Phoenixel (Sun/Chrome) leads and tries the Code script
await ev(()=>{const T=G.state.team;T.unshift(T.splice(1,1)[0]);const w=game.scene.getScene('World');w.lock(()=>w.battle({kind:'wild',foes:[makeCreature('golemframe',50)]}))});
await zUntil('What will','Battle',40);
await k('ArrowRight');await k('z',1,400);await choose('SCRIPTS','BAG');await choose('code.blast','SCRIPTS');await p.waitForTimeout(600);
console.log('6 refused',await hasText("can't run",'Battle'),await st());await shot('refused');
for(let i=0;i<4&&!(await hasText('What will','Battle'));i++)await k('z',1,350);
await ev(()=>{game.scene.getScene('Battle').foe.hp=0});
for(let i=0;i<30&&(await ev(()=>game.scene.isActive('Battle')));i++)await k('z',1,300);
await idle();await ev(()=>{const T=G.state.team;T.unshift(T.splice(1,1)[0]);healAll()});
// 7. double battle with a fast sleep script
await ev(()=>{G.state.scripts.push({id:'scr_90',parts:['h_moon','s_sleep','m_quick']});syncScripts();const w=game.scene.getScene('World');w.lock(()=>w.battle({kind:'trainer',trainer:'wardens1',foes:makeTeam(TRAINERS.wardens1.team),double:true}))});
await zUntil('What will','Double',60);
await k('ArrowRight');await k('z',1,400);await choose('SCRIPTS','BAG');await waitMenu('SCRIPTS');await shot('double_scripts');await choose('moon.run(zzz');await p.waitForTimeout(300);await k('z',1,400); // pick target
await zUntil('What will','Double',10);await k('z',1,400);await k('z',1,400);await k('z',1,400); // second mon: FIGHT first move target
let order=[];for(let i=0;i<20;i++){const t=await ev(()=>{const d=game.scene.getScene('Double');return d.dlg&&d.dlg.t?d.dlg.t.text:''});if(t&&order[order.length-1]!==t)order.push(t);if(await hasText('What will','Double'))break;await k('z',1,300)}
console.log('7 double order',order.slice(0,6).join(' || '));console.log(await st());
console.log(errs.join('\n')||'no errors');await b.close()})();

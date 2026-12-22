const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`d1_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
await p.evaluate(()=>{G.state=newState();const S=G.state;S.name='Tess';
 for(const [id,l] of [['kyubyte',55],['pegasync',55],['golemframe',54]])S.team.push(makeCreature(id,l));
 S.flags.starter='kitsunode';S.credits=5000;DEV.enc='off';DEV.ohko=true;const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
const mode=process.argv[2]||'ally';
await p.evaluate(m=>{const w=game.scene.getScene('World');w.lock(async()=>{const cfg={kind:'trainer',trainer:'kade6',foes:makeTeam([['bakunox',52],['gryphonix',52],['chimerax',53]]),double:true};if(m==='ally')cfg.ally=allyFor('loopback');window.RES=await w.battle(cfg);})},mode);
await p.waitForTimeout(2500);await shot('intro');
let shots=0;
for(let i=0;i<400;i++){
  const s=await p.evaluate(()=>({d:game.scene.isActive('Double'),r:window.RES}));
  if(!s.d&&s.r){console.log('result',s.r);break}
  await k('z',1,200);
  if(i===12||i===30||i===60)await shot('t'+i);
}
await shot('end');
console.log('team',await p.evaluate(()=>G.state.team.map(c=>c.id+':'+c.lvl+':'+c.hp).join(' ')));
console.log('errs',errs.slice(0,5));await b.close()})();

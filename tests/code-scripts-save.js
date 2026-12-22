const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{G.state=newState();const S=G.state;S.team.push(makeCreature('kitsunexus',40));S.flags.starter='kitsunode';addItem('scriptcase');S.snips={h_moon:true,p_hit:true,s_sleep:true};
 S.scripts=[{id:'scr_1',parts:['h_moon','p_hit','s_sleep']},{id:'scr_2',parts:['h_moon','s_sleep']}];S.scriptSeq=2;S.map='city';S.x=12;S.y=10;saveGame()});
await p.reload();await p.waitForTimeout(3000);
const r=await p.evaluate(()=>{G.state=loadGame();const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World');return new Promise(res=>setTimeout(()=>res(JSON.stringify({bag:Object.keys(G.state.bag).filter(k=>k.startsWith('scr')),names:G.state.scripts.map(s=>ITEMS[s.id]&&ITEMS[s.id].name),pocket:POCKETS.map(p=>p.id).join(',')})),1500))});
console.log(r);console.log(errs.join('\n')||'no errors');await b.close()})();

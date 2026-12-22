// every snippet spot: spawns on its map, sits on open ground, and the player can stand beside it
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
await p.evaluate(()=>{G.state=newState();const S=G.state;S.team.push(makeCreature('kitsunexus',40));S.flags.starter='kitsunode';DEV.enc='off';const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
await p.waitForTimeout(1500);
const spots=await p.evaluate(()=>SNIP_SPOTS);let bad=0;
for(const [m,x,y,id] of spots){
  const r=await p.evaluate(async([m,x,y,id])=>{const w=game.scene.getScene('World');w.enter(m,x,y+0,'down');await new Promise(r=>setTimeout(r,250));
    const n=w.npcs.filter(n=>n.def.kind==='snip'&&n.def.id===id);const row=MAPS[m].rows[y]||'';
    const nb=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>{const c=(MAPS[m].rows[y+dy]||'')[x+dx];return c!==undefined&&!SOLID_TILES.includes(c)&&!MAPS[m].objs[c]&&!'w^%'.includes(c)}).length;
    return {spawned:n.length,tile:row[x],open:nb}},[m,x,y,id]);
  if(r.spawned!==1||r.open<1||SOLID(r.tile))bad++;
  console.log(m.padEnd(10),x,y,id.padEnd(9),JSON.stringify(r));
}
function SOLID(c){return '#~*+!@'.includes(c)}
console.log('bad',bad,errs.join('\n')||'no errors');await b.close()})();

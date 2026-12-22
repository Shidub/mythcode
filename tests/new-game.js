const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1000,height:760}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+e.stack));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errs.push('console: '+m.text())});
await p.route(/fonts\.googleapis/,r=>r.abort());
await p.evaluate?0:0;
await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(3000);
const k=async(key,n=1,d=170)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
let sn=0;const shot=n=>p.screenshot({path:`q5_${String(++sn).padStart(2,'0')}_${n}.png`,clip:{x:0,y:0,width:1000,height:680}});
await shot('title');
await k('z',1,800); // new game
for(let i=0;i<40;i++){ if(await p.evaluate(()=>Input.typing))break; await k('z',1,250);}
console.log('typing',await p.evaluate(()=>Input.typing));
await p.keyboard.type('Sam Wa',{delay:60});await p.waitForTimeout(200);await shot('name');
await k('Enter',1,600);
console.log('name',await p.evaluate(()=>G.state.name));
await shot('appearance');
await k('ArrowDown');await k('ArrowRight',2);await k('ArrowDown');await k('ArrowRight');await k('ArrowDown');await k('ArrowRight');await k('ArrowDown');await k('ArrowRight');await shot('appearance2');
console.log('look',await p.evaluate(()=>JSON.stringify([G.state.look,G.state.outfit])));
await k('x',1,600);
for(let i=0;i<12;i++)await k('z',1,300);
await shot('afterintro');
console.log(errs.join('\n')||'no errors');await b.close()})();

// the dev menu is off by default and toggled by a code at the Gift Terminal
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:760}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
// the real code is secret, so this test swaps in its own hash
const CODE='TESTCODE',HASH=[...CODE].reduce((x,c)=>((x*33)^c.charCodeAt(0))>>>0,5381);
await p.route('**/js/dev.js',async r=>{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace(/DEV_CODE_HASH = \d+/,'DEV_CODE_HASH = '+HASH)})});
await p.route(/fonts\.googleapis/,r=>r.abort());
const k=async(key,n=1,d=200)=>{for(let i=0;i<n;i++){await p.keyboard.press(key);await p.waitForTimeout(d)}};
const ev=(f,a)=>p.evaluate(f,a);
const hasText=re=>ev(re=>{const r=new RegExp(re);const walk=l=>l.some(o=>(o.visible!==false&&typeof o.text==='string'&&r.test(o.text))||(o.list&&walk(o.list)));return walk(game.scene.getScene('UI').children.list)},re);
const menuT=()=>ev(()=>G.menuSel&&G.menuSel.title);
const start=async()=>{await p.goto((process.env.MYTHCODE_URL||'http://localhost:8765/')+'index.html');await p.waitForTimeout(3000);
 await ev(()=>{G.state=newState();const S=G.state;S.name='Tess';S.team.push(makeCreature('kitsunode',12));S.flags.starter='kitsunode';DEV.enc='off';const t=game.scene.getScene('Title');t.scene.launch('UI');t.scene.start('World')});
 await p.waitForTimeout(1200);await ev(()=>game.scene.getScene('World').enter('center',11,3,'up'));await p.waitForTimeout(600)};
const state=async()=>JSON.stringify({on:await ev(()=>DEV.on),ls:await ev(()=>localStorage.getItem('mythcode-dev')),hint:await ev(()=>getComputedStyle(document.getElementById('devkey')).display)});
const tryBacktick=async()=>{await k('Backquote',1,600);const t=await menuT();const open=t==='DEV MENU';if(open)await k('x',1,400);for(let i=0;i<5&&await ev(()=>game.scene.getScene('World').busy);i++)await k('x',1,250);return open};
const enter=async(code)=>{await k('z',1,500);for(let i=0;i<10&&!(await hasText('GIFT CODE'));i++)await k('z',1,300);await k('z',1,600);
 await p.keyboard.type(code,{delay:60});await k('Enter',1,700);const msg=await ev(()=>{const t=game.scene.getScene('World').dlg;return t&&t.t?t.t.text:''});
 for(let i=0;i<6&&!(await hasText('GIFT CODE'));i++)await k('z',1,300);await k('x',3,300);for(let i=0;i<5&&await ev(()=>game.scene.getScene('World').busy);i++)await k('x',1,250);return msg};
await start();
console.log('default',await state(),'backtick opens',await tryBacktick());
console.log('wrong code ->',(await enter(CODE+'X')).slice(0,40),await state());
console.log('secret on ->',(await enter(CODE.toLowerCase())).slice(0,60),await state());
console.log('backtick opens',await tryBacktick());
await start();console.log('after reload',await state(),'backtick opens',await tryBacktick());
console.log('secret off ->',(await enter(CODE)).slice(0,40),await state(),'backtick opens',await tryBacktick());
console.log(errs.join('\n')||'no errors');await b.close()})();

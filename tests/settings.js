// settings: change by keys and by touch, survive a reload, and really change text, battle and sound
const { chromium } = require('playwright'), assert = require('assert');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1000, height: 760 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.googleapis/, r => r.abort());
  const load = async () => { await p.goto((process.env.MYTHCODE_URL || 'http://localhost:8765/') + 'index.html'); await p.waitForTimeout(2500); };
  const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(200); } };
  const label = () => p.evaluate(() => G.menuSel.label), get = () => p.evaluate(() => [Settings.text, Settings.battle, Settings.music, Settings.sfx, Sound.muted]);
  await load(); await key('z'); await key('ArrowDown'); assert.equal(await label(), 'SETTINGS'); await key('z');
  assert.deepEqual(await get(), [1, 1, 10, 10, false]);
  await key('ArrowRight'); await key('ArrowDown'); await key('z', 2); await key('ArrowDown'); await key('ArrowLeft', 3); await key('ArrowDown'); await key('ArrowLeft', 11); await key('ArrowDown'); await key('z');
  assert.deepEqual(await get(), [2, 3, 7, 0, true]); await p.screenshot({ path: 'settings.png' }); console.log('keys');
  await key('z'); assert.ok(await p.evaluate(() => Sound.mg.gain.value > 0.2 && Sound.mg.gain.value < 0.4 && Sound.sg.gain.value === 0)); console.log('volume');
  // clicks: right half of a row raises it, left half lowers it
  const box = await p.locator('#game canvas').boundingBox(), at = async (x, y) => { await p.mouse.click(box.x + x * box.width / 480, box.y + y * box.height / 320); await p.waitForTimeout(250); };
  await at(428, 148); await at(253, 118); assert.deepEqual(await get(), [2, 3, 6, 1, false]);
  await at(60, 208); assert.equal(await label(), 'SETTINGS'); console.log('touch');
  await load(); assert.deepEqual(await get(), [2, 3, 6, 1, false]); console.log('kept after reload');
  const world = () => p.evaluate(() => { G.state = newState(); const S = G.state; S.name = 'Tess'; S.team.push(makeCreature('kitsunexus', 60)); S.flags.starter = 'kitsunode'; DEV.enc = 'off'; const t = game.scene.getScene('Title'); t.scene.launch('UI'); t.scene.start('World'); });
  await world(); await p.waitForTimeout(1500);
  const text = i => p.evaluate(async i => { Settings.text = i; const d = game.scene.getScene('World').dlg, t = performance.now(); await d.say('A long line of dialogue that takes a little while to type out in full.', { noWait: true }); d.hide(); return performance.now() - t; }, i);
  const slow = await text(0), normal = await text(1), instant = await text(3); console.log('text ms', slow | 0, normal | 0, instant | 0); assert.ok(slow > normal * 1.5 && instant < normal / 2);
  // the same battle, slow and fastest; the overworld keeps its own pace
  const intro = i => p.evaluate(async i => { Settings.battle = i; const w = game.scene.getScene('World'); await new Promise(r => setTimeout(r, 300)); const t = performance.now(); w.lock(async () => { const r = await w.battle({ kind: 'wild', foes: [makeCreature('staticat', 3)] }); }); while (!game.scene.isActive('Battle')) await new Promise(r => setTimeout(r, 10)); const s = game.scene.getScene('Battle'); const t1 = performance.now(); for (let k = 0; k < 3; k++) await s.say('Go!', { auto: 700 }); await tween(s, { targets: {a:0}, a: 1, duration: 600 }); return performance.now() - t1; }, i);
  const fast = await intro(3); assert.equal(await p.evaluate(() => game.scene.getScene('World').time.timeScale), 1);
  await load(); await world(); await p.waitForTimeout(1500); const normalB = await intro(1); console.log('battle ms', fast | 0, normalB | 0); assert.ok(normalB > fast * 1.6);
  console.log(errs.join('\n') || 'no errors'); console.log('ALL OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });

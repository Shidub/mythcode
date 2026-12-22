// save backup: download, load by file and by text, bad files, copying, cancel, and the in-game reminder
const { chromium } = require('playwright'), fs = require('fs'), assert = require('assert');
const URL_ = (process.env.MYTHCODE_URL || 'http://localhost:8765/') + 'index.html';
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async o => { const c = await b.newContext(Object.assign({ viewport: { width: 1000, height: 760 }, acceptDownloads: true }, o)), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/fonts\.googleapis/, r => r.abort()); await p.goto(URL_); await p.waitForTimeout(2500); return p; };
  const key = async (p, k, n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(220); } };
  const label = p => p.evaluate(() => G.menuSel && G.menuSel.label);
  const pick = async (p, name) => { for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { if (await label(p) === name) break; await key(p, k); } assert.equal(await label(p), name); await key(p, 'z'); };
  const btn = (p, name) => p.getByRole('button', { name });
  const stored = p => p.evaluate(() => localStorage.getItem(SAVE_KEY));

  const p = await open();
  await p.evaluate(() => { G.state = newState(); const S = G.state; S.name = 'Tess'; S.team.push(makeCreature('kitsunexus', 40)); S.cloud.push(makeCreature('x_kyubyte_golemframe', 30)); S.caught.kitsunexus = true; S.flags.starter = 'kitsunode'; S.scripts = [{ id: 'scr_1', parts: ['h_moon', 'p_hit'] }]; S.scriptSeq = 1; syncScripts(); S.map = 'city'; S.x = 12; S.y = 10; S.credits = 777; saveGame(); });
  await p.reload(); await p.waitForTimeout(2500); await key(p, 'z');
  assert.equal(await label(p), 'CONTINUE'); await p.screenshot({ path: 'title.png' });
  await pick(p, 'BACKUP'); await p.screenshot({ path: 'dialog.png' });
  const [dl] = await Promise.all([p.waitForEvent('download'), btn(p, 'Download file').click()]);
  assert.match(dl.suggestedFilename(), /^mythcode-backup-\d{4}-\d\d-\d\d\.json$/);
  await dl.saveAs('backup.json'); const text = fs.readFileSync('backup.json', 'utf8');
  assert.equal(JSON.parse(text).save.credits, 777);
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await btn(p, 'Copy as text').click(); await p.waitForTimeout(200);
  assert.equal(JSON.parse(await p.evaluate(() => navigator.clipboard.readText())).save.name, 'Tess'); console.log('download and copy');

  // a second browser with nothing saved
  const q = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await key(q, 'z');
  assert.equal(await label(q), 'NEW GAME'); await pick(q, 'LOAD BACKUP'); await q.screenshot({ path: 'phone.png' });
  const area = q.getByLabel('Backup text');
  for (const [bad, msg] of [['hello', /isn't a complete/], [text.slice(0, 200), /isn't a complete/], ['{"a":1}', /isn't a Mythcode/],
    [text.replace('"kitsunexus"', '"nosuch"'), /damaged/], [text.replace('"kitsunexus"', '"__proto__"'), /damaged/], [text.replace('"v":1', '"v":9'), /newer version/]]) {
    await area.fill(bad); await q.waitForTimeout(100); assert.match(await q.locator('#backup .msg').textContent(), msg);
  }
  assert.equal(await stored(q), null); console.log('bad backups refused');
  await area.fill(''); await q.locator('#backup input[type=file]').setInputFiles('backup.json'); await q.waitForTimeout(300);
  assert.match(await q.locator('#backup .confirm').textContent(), /Tess · team of 1, top Lv40 · 1 bound/); await q.screenshot({ path: 'confirm.png' });
  await btn(q, 'Load this save').click(); await q.waitForTimeout(300);
  assert.equal(await label(q), 'CONTINUE'); await key(q, 'z'); await q.waitForTimeout(1800);
  assert.deepEqual(await q.evaluate(() => [game.scene.isActive('World'), G.state.credits, G.state.map, G.state.team[0].id, sp(G.state.cloud[0].id).name.length > 0, G.state.bag.scr_1]), [true, 777, 'city', 'kitsunexus', true, 1]);
  console.log('loaded on a second device');

  // repairable damage loads with defaults
  const fixed = await q.evaluate(t => { const d = JSON.parse(t); d.save.credits = null; d.save.x = 999; d.save.bag.nosuch = 3; d.save.team[0].held = 'nosuch'; const r = readBackup(JSON.stringify(d)); return [r.err, r.save.credits, r.save.map, r.save.bag.nosuch, r.save.team[0].held]; }, text);
  assert.deepEqual(fixed, [null, 300, 'grove', null, null].map(v => v === null ? undefined : v)); console.log('repairs small damage');

  // replacing a save asks first
  await p.getByLabel('Backup text').fill(text.replace('"Tess"', '"Otto"')); await p.waitForTimeout(200);
  assert.match(await p.locator('#backup .confirm').textContent(), /Otto.*erases.*Tess/); await p.screenshot({ path: 'replace.png' });
  await btn(p, 'Cancel').click(); assert.equal(JSON.parse(await stored(p)).name, 'Tess');
  await p.getByLabel('Backup text').fill(text.replace('"Tess"', '"Otto"')); await btn(p, 'Replace my save').click(); await p.waitForTimeout(300);
  assert.equal(JSON.parse(await stored(p)).name, 'Otto'); assert.equal(await label(p), 'CONTINUE'); console.log('replace asks first');

  // in game: from SETTINGS; keys typed in the window don't reach the game; the reminder shows once
  await key(p, 'z'); await p.waitForTimeout(1500);
  await p.evaluate(() => { G.state.steps = 9000; }); await key(p, 'c');
  for (let i = 0; i < 12 && await label(p) !== 'SAVE'; i++) await key(p, 'ArrowDown'); await key(p, 'z');
  // read messages one at a time: a press too many would pick SAVE again
  const shown = () => p.evaluate(() => { const d = game.scene.getScene('World').dlg; return d.waiting ? d.t.text : ''; }), seen = [];
  for (let i = 0, quiet = 0; i < 40 && quiet < 3; i++) { const t = await shown(); if (t) { seen.push(t); quiet = 0; await key(p, 'z'); } else { quiet++; await p.waitForTimeout(150); } }
  assert.match(seen.join(' '), /Progress saved.*backed up/);
  assert.equal(await p.evaluate(() => backupNudge()), '');
  for (let i = 0; i < 12 && await label(p) !== 'SETTINGS'; i++) await key(p, 'ArrowDown'); await key(p, 'z');
  for (let i = 0; i < 9 && await label(p) !== 'BACK UP SAVE'; i++) await key(p, 'ArrowDown'); await key(p, 'z');
  await btn(p, 'Download file').waitFor(); // opens on the game's next frame
  assert.equal(await p.locator('#backup textarea').count(), 0);
  const [d2] = await Promise.all([p.waitForEvent('download'), p.keyboard.press('Enter')]); assert.ok(d2);
  await key(p, 'Escape'); assert.equal(await p.locator('#backup').count(), 0); assert.equal(await label(p), 'BACK UP SAVE');
  await key(p, 'x', 2); assert.equal(await p.evaluate(() => game.scene.getScene('World').busy), false); console.log('in game');
  console.log(errs.join('\n') || 'no errors'); console.log('ALL OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });

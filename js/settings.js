'use strict';
// Player settings: text speed, battle speed and volume. Kept per browser, apart from the save.
const SETTINGS_KEY = 'mythcode-settings';
const TEXT_SPEEDS = [['SLOW', 0.7], ['NORMAL', 1.6], ['FAST', 4], ['INSTANT', 999]]; // letters per 60th of a second
const BATTLE_SPEEDS = [['SLOW', 0.7], ['NORMAL', 1], ['FAST', 1.6], ['FASTEST', 2.5]];
const Settings = { text: 1, battle: 1, music: 10, sfx: 10 };
try {
  const s = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
  const max = { text: TEXT_SPEEDS.length - 1, battle: BATTLE_SPEEDS.length - 1, music: 10, sfx: 10 };
  for (const k in max) if (Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= max[k]) Settings[k] = s[k];
} catch (e) { /* storage blocked or unreadable: defaults */ }
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(Settings)); } catch (e) { /* not saved */ } }
const textRate = () => TEXT_SPEEDS[Settings.text][1];
// battle scenes run their timers and tweens at the chosen speed; Dialog reads scene.time.timeScale for its own pacing
function applyBattleSpeed(scene) { scene.time.timeScale = scene.tweens.timeScale = BATTLE_SPEEDS[Settings.battle][1]; }

// o.backup: called by the BACK UP SAVE row (left out when there is nothing to back up)
async function settingsScreen(scene, o = {}) {
  const c = screenBg(scene, 'SETTINGS', 1200);
  c.add(txt(scene, W - 14, 10, '← → change · X back', { size: 14, color: COL.dim, ox: 1 }));
  const pick = (k, list) => ({ k, max: list.length - 1, wrap: true, show: () => list[Settings[k]][0] });
  const vol = k => ({ k, max: 10, vol: true, show: () => Settings[k] ? String(Settings[k]) : 'OFF' });
  const rows = [
    Object.assign({ label: 'TEXT SPEED' }, pick('text', TEXT_SPEEDS)),
    Object.assign({ label: 'BATTLE SPEED' }, pick('battle', BATTLE_SPEEDS)),
    Object.assign({ label: 'MUSIC' }, vol('music')),
    Object.assign({ label: 'SOUND EFFECTS' }, vol('sfx')),
    { label: 'ALL SOUND', toggle: true, show: () => Sound.muted ? 'OFF' : 'ON' },
    ...(o.backup ? [{ label: 'BACK UP SAVE', act: o.backup }] : []),
    { label: 'BACK', act: null },
  ];
  let sel = 0, tap = null;
  const rowH = 30, y0 = 44, X = 250;
  const zone = (x, y, w, h, fn) => { const z = scene.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true }); c.add(z); z.on('pointerdown', fn); };
  rows.forEach((r, i) => {
    const y = y0 + i * rowH;
    r.t = txt(scene, 40, y + 4, r.label, { size: 20 }); c.add(r.t);
    if (!r.show) { zone(20, y, W - 40, rowH, () => { tap = [i, 0]; }); return; }
    c.add(txt(scene, X, y + 4, '<', { size: 20, color: COL.dim })); c.add(txt(scene, 424, y + 4, '>', { size: 20, color: COL.dim }));
    r.v = txt(scene, r.vol ? 402 : 340, y + 4, '', { size: 20, color: COL.cyan, ox: 0.5 }); c.add(r.v);
    if (r.vol) { r.g = scene.add.graphics(); c.add(r.g); }
    zone(20, y, X - 40, rowH, () => { tap = [i, 0]; });
    zone(X - 20, y, 110, rowH, () => { tap = [i, -1]; }); zone(X + 90, y, 130, rowH, () => { tap = [i, 1]; });
  });
  const cur = scene.add.triangle(0, 0, 0, 0, 7, 5, 0, 10, COL.accent).setOrigin(0, 0); c.add(cur);
  const draw = () => {
    rows.forEach((r, i) => {
      r.t.setColor(i === sel ? COL.pink : COL.text);
      if (r.v) r.v.setText(r.show());
      if (r.g) { r.g.clear(); for (let k = 0; k < 10; k++) { r.g.fillStyle(k < Settings[r.k] ? COL.border : 0x3a2d57, 1); r.g.fillRect(X + 18 + k * 11, y0 + i * rowH + 9, 8, 12); } }
    });
    cur.setPosition(24, y0 + sel * rowH + 9);
    G.menuSel = { title: 'SETTINGS', sel, label: rows[sel].label }; // read by browser tests
  };
  const change = d => {
    const r = rows[sel];
    if (r.toggle) Sound.toggle();
    else {
      const v = Settings[r.k] + d, n = r.wrap ? (v + r.max + 1) % (r.max + 1) : Math.max(0, Math.min(r.max, v));
      Settings[r.k] = n; saveSettings(); Sound.volumes();
    }
    Sound.sfx('move'); draw();
  };
  draw();
  for (;;) {
    const act = await until(scene, () => {
      let d = 0, a = false;
      if (tap) { sel = tap[0]; if (rows[sel].show) d = tap[1] || (rows[sel].vol ? 0 : 1); else a = true; tap = null; draw(); }
      if (Input.take('up')) { sel = (sel + rows.length - 1) % rows.length; Sound.sfx('move'); draw(); }
      if (Input.take('down')) { sel = (sel + 1) % rows.length; Sound.sfx('move'); draw(); }
      if (Input.take('left')) d = -1; if (Input.take('right')) d = 1;
      if (Input.take('a')) { if (rows[sel].show) d = rows[sel].vol ? 0 : 1; else a = true; }
      if (Input.take('b')) { Sound.sfx('back'); return 'back'; }
      if (d && rows[sel].show) change(d);
      if (a) { Sound.sfx('select'); return rows[sel].act || 'back'; }
    });
    if (act === 'back') break;
    await act(); draw();
  }
  c.destroy();
}

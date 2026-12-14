'use strict';
// Input (keyboard + touch), and reusable UI widgets drawn in Phaser.
const W = 480, H = 320;
const COL = { ink: 0x140f22, panel: 0x1f1833, border: 0x5ef2d6, accent: 0xff5fa2, gold: 0xffd34d, dim: '#8a80a8', text: '#f3eefe', cyan: '#5ef2d6', pink: '#ff5fa2' };
const hexN = s => parseInt(s.slice(1), 16);

// ---------- Input ----------
const Input = {
  held: {}, pressed: {}, last: null,
  press(b) { Sound.unlock(); if (b === 'mute') { Sound.toggle(); return; } if (!this.held[b]) this.pressed[b] = true; this.held[b] = true; if (['up', 'down', 'left', 'right'].includes(b)) this.last = b; },
  release(b) { this.held[b] = false; },
  take(b) { if (this.pressed[b]) { this.pressed[b] = false; return true; } return false; },
  dir() { if (this.last && this.held[this.last]) return this.last; for (const d of ['up', 'down', 'left', 'right']) if (this.held[d]) return d; return null; },
  clear() { this.pressed = {}; },
};
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Space: 'a', Enter: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', KeyC: 'menu', ShiftLeft: 'menu', ShiftRight: 'menu', KeyM: 'mute', Backquote: 'dev' };
window.addEventListener('keydown', e => { const b = KEYMAP[e.code]; if (!b) return; e.preventDefault(); if (!e.repeat) Input.press(b); });
window.addEventListener('keyup', e => { const b = KEYMAP[e.code]; if (b) Input.release(b); });
window.addEventListener('blur', () => { Input.held = {}; });
window.addEventListener('pointerdown', () => Sound.unlock());

function bindTouchPad() {
  const dp = document.getElementById('dpad');
  if (dp) {
    let cur = null;
    const set = d => { if (cur === d) return; if (cur) Input.release(cur); cur = d; if (d) Input.press(d); dp.dataset.dir = d || ''; };
    const from = e => {
      const r = dp.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < r.width * 0.1) return null;
      return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
    };
    dp.addEventListener('pointerdown', e => { e.preventDefault(); dp.setPointerCapture(e.pointerId); set(from(e)); });
    dp.addEventListener('pointermove', e => { if (cur !== null || e.buttons) set(from(e)); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => dp.addEventListener(t, () => set(null)));
  }
  document.querySelectorAll('[data-b]').forEach(el => {
    const b = el.dataset.b;
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('on'); Input.press(b); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, () => { el.classList.remove('on'); Input.release(b); }));
  });
  const m = document.querySelector('[data-b="mute"]');
  const upd = () => { if (m) m.textContent = Sound.muted ? 'MUTED' : 'SOUND'; };
  document.addEventListener('mutechange', upd); upd();
}

// ---------- Async helpers ----------
const wait = (scene, ms) => new Promise(r => scene.time.delayedCall(ms, r));
function until(scene, fn) {
  return new Promise(res => {
    const h = () => { const v = fn(); if (v !== undefined) { scene.events.off('update', h); res(v); } };
    scene.events.on('update', h);
  });
}
const tween = (scene, cfg) => new Promise(r => scene.tweens.add(Object.assign({}, cfg, { onComplete: r })));

// ---------- Drawing ----------
function txt(scene, x, y, s, o = {}) {
  const t = scene.add.text(x, y, s, {
    fontFamily: 'VT323, monospace', fontSize: (o.size || 16) + 'px', color: o.color || COL.text, resolution: 3,
    wordWrap: o.wrap ? { width: o.wrap } : undefined, align: o.align || 'left', lineSpacing: o.ls ?? -2,
    stroke: o.stroke, strokeThickness: o.stroke ? (o.sw || 4) : 0,
  });
  t.setOrigin(o.ox || 0, o.oy || 0);
  return t;
}
function panel(scene, x, y, w, h, o = {}) {
  const g = scene.add.graphics(), c = 5;
  const pts = [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]].map(([a, b]) => new Phaser.Geom.Point(a, b));
  g.fillStyle(o.fill ?? COL.panel, o.alpha ?? 0.97); g.fillPoints(pts, true);
  g.lineStyle(2, o.border ?? COL.border, 1); g.strokePoints(pts, true);
  g.fillStyle(o.accent ?? COL.accent, 1); g.fillRect(x + 10, y - 1, 18, 3);
  return g;
}
function hpColor(f) { return f > 0.5 ? 0x5ef28a : f > 0.2 ? 0xffd34d : 0xff4f6b; }
function bar(g, x, y, w, h, f, color) {
  g.fillStyle(0x0c0916, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(0x3a3150, 1); g.fillRect(x, y, w, h);
  g.fillStyle(color ?? hpColor(f), 1); g.fillRect(x, y, Math.max(0, Math.round(w * f)), h);
}
function typeChip(scene, x, y, type) {
  const c = scene.add.container(x, y), t = txt(scene, 4, -1, type.toUpperCase(), { size: 12, color: '#140f22' });
  const g = scene.add.graphics(); g.fillStyle(hexN(TYPE_COLOR[type || 'None']), 1); g.fillRect(0, 0, t.width + 8, 11);
  c.add([g, t]); c.w = t.width + 10; return c;
}
function chips(scene, x, y, types) { const c = scene.add.container(0, 0); let cx = x; for (const t of types) { const k = typeChip(scene, cx, y, t); c.add(k); cx += k.w; } return c; }

// ---------- Dialog ----------
class Dialog {
  constructor(scene, o = {}) { this.s = scene; this.o = Object.assign({ x: 6, y: 238, w: 468, h: 76, depth: 900 }, o); this.c = null; }
  build() {
    const { x, y, w, h, depth } = this.o, s = this.s;
    this.c = s.add.container(0, 0).setDepth(depth);
    this.c.add(panel(s, x, y, w, h));
    this.t = txt(s, x + 12, y + 8, '', { wrap: w - 30, size: 18 }); this.c.add(this.t);
    this.arrow = s.add.triangle(x + w - 14, y + h - 12, 0, 0, 8, 0, 4, 5, COL.accent).setOrigin(0.5); this.c.add(this.arrow);
    s.tweens.add({ targets: this.arrow, y: '+=3', yoyo: true, repeat: -1, duration: 300 });
    this.zone = s.add.zone(0, 0, W, H).setOrigin(0).setInteractive(); this.zone.on('pointerdown', () => { if (this.waiting) Input.pressed.a = true; });
    this.c.addAt(this.zone, 0);
  }
  show(str) { if (!this.c) this.build(); this.c.setVisible(true); this.t.setText(str); this.arrow.setVisible(false); this.zone.disableInteractive(); }
  async say(str, o = {}) {
    if (!this.c) this.build();
    this.c.setVisible(true); this.arrow.setVisible(false); this.zone.setInteractive(); this.waiting = true;
    let i = 0, n = 0;
    await until(this.s, () => {
      if (Input.take('a') || Input.take('b')) i = str.length;
      i = Math.min(str.length, i + 1.6); this.t.setText(str.slice(0, Math.floor(i)));
      if (++n % 4 === 0 && i < str.length && !o.quiet) Sound.sfx('talk');
      return i >= str.length ? true : undefined;
    });
    if (o.noWait) { this.waiting = false; this.zone.disableInteractive(); return; }
    if (o.auto) {
      let t = 0; await until(this.s, () => { t += this.s.game.loop.delta; return (t >= o.auto || Input.take('a') || Input.take('b')) ? true : undefined; });
    } else {
      this.arrow.setVisible(true);
      await until(this.s, () => (Input.take('a') || Input.take('b')) ? true : undefined);
      Sound.sfx('move');
    }
    this.waiting = false; this.zone.disableInteractive(); this.arrow.setVisible(false);
  }
  hide() { if (this.c) this.c.setVisible(false); }
}

// ---------- Menu ----------
async function menu(scene, o) {
  const it = o.items.map(i => typeof i === 'string' ? { label: i } : i);
  const cols = o.cols || 1, rowH = o.rowH || 20, maxRows = o.max || 99;
  const totalRows = Math.ceil(it.length / cols), visRows = Math.min(totalRows, maxRows);
  const colW = o.colW || 120, w = o.w || colW * cols + 24, titleH = o.title ? 20 : 0;
  const h = o.h || visRows * rowH + 14 + titleH;
  const x = o.x ?? (W - w - 6), y = o.y ?? (236 - h - 4);
  const c = scene.add.container(0, 0).setDepth(o.depth || 1000);
  if (!o.noPanel) c.add(panel(scene, x, y, w, h));
  const ty = y + 8 + titleH + (o.padTop || 0);
  if (o.title) c.add(txt(scene, x + 12, y + 6, o.title, { color: COL.cyan }));
  let sel = Math.min(o.start || 0, it.length - 1), top = 0, chosen;
  const labels = [];
  for (let r = 0; r < visRows; r++) for (let k = 0; k < cols; k++) {
    const t = txt(scene, x + 24 + k * colW, ty + r * rowH, '', { size: o.size || 18 }); c.add(t); labels.push(t);
    const idx = () => (top + r) * cols + k;
    t.setInteractive({ useHandCursor: true });
    t.on('pointerdown', () => { const i = idx(); if (i < it.length) { if (it[i].disabled) { Sound.sfx('bump'); return; } sel = i; chosen = i; } });
  }
  const cur = scene.add.triangle(0, 0, 0, 0, 6, 4, 0, 8, COL.accent).setOrigin(0, 0); c.add(cur);
  const refresh = () => {
    const r0 = Math.floor(sel / cols);
    if (r0 < top) top = r0; if (r0 >= top + visRows) top = r0 - visRows + 1;
    labels.forEach((t, j) => { const e = it[top * cols + j]; t.setText(e ? e.label : ''); t.setColor(e ? (e.disabled ? '#6b6482' : (e.color || COL.text)) : COL.text); });
    cur.setPosition(x + 12 + (sel % cols) * colW, ty + (r0 - top) * rowH + 5);
    if (o.onMove) o.onMove(sel, it[sel]);
  };
  refresh();
  const res = await until(scene, () => {
    if (chosen !== undefined) { Sound.sfx('select'); return chosen; }
    let m = 0;
    if (Input.take('up')) m = -cols; else if (Input.take('down')) m = cols;
    else if (cols > 1 && Input.take('left')) m = -1; else if (cols > 1 && Input.take('right')) m = 1;
    if (m) { let n = sel + m; if (cols === 1) n = (n + it.length) % it.length; if (n >= 0 && n < it.length) { sel = n; Sound.sfx('move'); refresh(); } }
    if (Input.take('a')) { if (it[sel].disabled) { Sound.sfx('bump'); return; } Sound.sfx('select'); return sel; }
    if (Input.take('b') && o.cancel !== false) { Sound.sfx('back'); return -1; }
  });
  c.destroy();
  return res;
}
const yesNo = (scene, o = {}) => menu(scene, Object.assign({ items: ['YES', 'NO'], w: 90, x: W - 96, y: 236 - 66, depth: 1160 }, o)).then(i => i === 0);

// ---------- Full-screen screens ----------
function screenBg(scene, title, depth = 1200) {
  const c = scene.add.container(0, 0).setDepth(depth);
  const g = scene.add.graphics(); g.fillStyle(COL.ink, 0.98); g.fillRect(0, 0, W, H);
  g.lineStyle(1, 0x2a2140, 1); for (let x = 0; x < W; x += 16) g.lineBetween(x, 0, x, H); for (let y = 0; y < H; y += 16) g.lineBetween(0, y, W, y);
  c.add(g);
  c.add(txt(scene, 14, 6, title, { size: 22, color: COL.cyan }));
  c.add(scene.add.rectangle(14, 30, 30, 2, COL.accent).setOrigin(0));
  return c;
}

async function teamScreen(scene, o = {}) {
  const team = G.state.team, c = screenBg(scene, o.title || 'TEAM');
  c.add(txt(scene, W - 14, 10, o.hint || 'Z select · X back', { size: 14, color: COL.dim, ox: 1 }));
  const rows = team.map((m, i) => {
    const y = 38 + i * 46, g = scene.add.graphics(); c.add(g);
    const st = stats(m), s = sp(m.id);
    c.add(scene.add.image(38, y + 21, 'cr_' + m.id).setScale(1.2));
    c.add(txt(scene, 64, y + 2, s.name, { size: 18 }));
    c.add(txt(scene, 170, y + 2, 'Lv' + m.lvl, { size: 18, color: COL.cyan }));
    c.add(chips(scene, 64, y + 24, s.types));
    const hb = scene.add.graphics(); c.add(hb); bar(hb, 260, y + 12, 140, 6, m.hp / st.hp);
    c.add(txt(scene, 410, y + 4, `${m.hp}/${st.hp}`, { size: 16 }));
    if (m.hp <= 0) c.add(txt(scene, 260, y + 20, 'SIGNAL LOST', { size: 14, color: '#ff4f6b' }));
    else if (i === o.mark) c.add(txt(scene, 260, y + 20, 'SWITCHING', { size: 14, color: COL.pink }));
    else if (i === 0) c.add(txt(scene, 260, y + 20, 'LEAD', { size: 14, color: COL.pink }));
    const zone = scene.add.zone(14, y, W - 28, 42).setOrigin(0).setInteractive({ useHandCursor: true }); c.add(zone);
    zone.on('pointerdown', () => { sel = i; chosen = i; });
    return { g, y };
  });
  let sel = o.start || 0, chosen;
  const draw = () => rows.forEach((r, i) => { const mk = i === o.mark; r.g.clear(); r.g.fillStyle(i === sel ? 0x2c2348 : mk ? 0x2a1a33 : COL.panel, 1); r.g.fillRect(14, r.y, W - 28, 42); r.g.lineStyle(2, i === sel ? COL.border : mk ? COL.accent : 0x3a3150, 1); r.g.strokeRect(14, r.y, W - 28, 42); });
  draw();
  const res = await until(scene, () => {
    if (chosen !== undefined) { Sound.sfx('select'); return chosen; }
    if (Input.take('up')) { sel = (sel + team.length - 1) % team.length; Sound.sfx('move'); draw(); }
    if (Input.take('down')) { sel = (sel + 1) % team.length; Sound.sfx('move'); draw(); }
    if (Input.take('a')) { Sound.sfx('select'); return sel; }
    if (Input.take('b') && o.cancel !== false) { Sound.sfx('back'); return -1; }
  });
  if (o.keep) return { i: res, close: () => c.destroy() };
  c.destroy();
  return res;
}
function tapToClose(scene, c) { const z = scene.add.zone(0, 0, W, H).setOrigin(0).setInteractive(); z.on('pointerdown', () => { Input.pressed.a = true; }); c.add(z); }

async function summaryScreen(scene, m) {
  const s = sp(m.id), st = stats(m), c = screenBg(scene, s.name.toUpperCase(), 1300);
  c.add(scene.add.image(84, 120, 'cr_' + m.id).setScale(4));
  c.add(txt(scene, 18, 186, `Lv ${m.lvl}`, { size: 22, color: COL.cyan }));
  c.add(chips(scene, 18, 210, s.types));
  const g = scene.add.graphics(); c.add(g);
  bar(g, 18, 232, 130, 6, m.hp / st.hp); c.add(txt(scene, 18, 240, `HP ${m.hp}/${st.hp}`, { size: 16 }));
  const nxt = m.lvl >= 50 ? 1 : Math.max(0, (m.exp - expFor(m.lvl)) / (expFor(m.lvl + 1) - expFor(m.lvl)));
  bar(g, 18, 264, 130, 4, nxt, 0x5ef2d6); c.add(txt(scene, 18, 270, m.lvl >= 50 ? 'MAX LEVEL' : `${expFor(m.lvl + 1) - m.exp} EXP to Lv ${m.lvl + 1}`, { size: 14, color: COL.dim }));
  c.add(txt(scene, 180, 40, 'STATS', { color: COL.pink }));
  [['ATK', st.atk], ['DEF', st.def], ['SPD', st.spd]].forEach(([k, v], i) => { c.add(txt(scene, 180, 60 + i * 18, k, { color: COL.dim })); c.add(txt(scene, 222, 60 + i * 18, String(v))); bar(g, 256, 66 + i * 18, 100, 4, Math.min(1, v / 80), 0xb7a6ff); });
  c.add(txt(scene, 180, 124, 'MOVES', { color: COL.pink }));
  m.moves.forEach((id, i) => {
    const mv = MOVES[id], y = 144 + i * 24;
    c.add(txt(scene, 180, y, mv.name, { size: 18 }));
    c.add(typeChip(scene, 316, y + 4, mv.type || 'None'));
    c.add(txt(scene, 400, y, mv.pow ? `POW ${mv.pow}` : 'STATUS', { size: 16, color: COL.dim }));
  });
  c.add(txt(scene, 180, 246, s.desc, { size: 15, color: '#c9c1e0', wrap: 284 }));
  tapToClose(scene, c);
  await until(scene, () => (Input.take('a') || Input.take('b')) ? true : undefined);
  Sound.sfx('back'); c.destroy();
}

async function codexScreen(scene) {
  const c = screenBg(scene, 'CODEX');
  c.add(txt(scene, W - 14, 10, `Seen ${seenCount()} · Bound ${caughtCount()} / ${SPECIES.length}`, { size: 16, color: COL.pink, ox: 1 }));
  const cols = 6, cw = 76, ch = 90, ox = 14, oy = 40;
  const cells = SPECIES.map((s, i) => {
    const x = ox + (i % cols) * cw, y = oy + Math.floor(i / cols) * ch, g = scene.add.graphics(); c.add(g);
    const seen = G.state.seen[s.id], got = G.state.caught[s.id];
    if (seen) c.add(scene.add.image(x + 36, y + 38, (got ? 'cr_' : 'crs_') + s.id).setScale(2));
    else c.add(txt(scene, x + 36, y + 38, '?', { size: 32, color: '#3a3150', ox: 0.5, oy: 0.5 }));
    c.add(txt(scene, x + 4, y + 2, String(s.num).padStart(2, '0'), { size: 14, color: got ? COL.cyan : COL.dim }));
    c.add(txt(scene, x + 36, y + 72, seen ? s.name : '???', { size: 14, ox: 0.5, color: got ? COL.text : COL.dim }));
    const z = scene.add.zone(x, y, cw - 4, ch - 4).setOrigin(0).setInteractive({ useHandCursor: true }); c.add(z);
    z.on('pointerdown', () => { sel = i; chosen = i; });
    return { g, x, y };
  });
  let sel = 0, chosen;
  const draw = () => cells.forEach((k, i) => { k.g.clear(); k.g.fillStyle(i === sel ? 0x2c2348 : COL.panel, 1); k.g.fillRect(k.x, k.y, cw - 4, ch - 4); k.g.lineStyle(2, i === sel ? COL.border : 0x3a3150, 1); k.g.strokeRect(k.x, k.y, cw - 4, ch - 4); });
  draw();
  for (;;) {
    chosen = undefined;
    const r = await until(scene, () => {
      if (chosen !== undefined) return chosen;
      let m = 0;
      if (Input.take('left')) m = -1; else if (Input.take('right')) m = 1; else if (Input.take('up')) m = -cols; else if (Input.take('down')) m = cols;
      if (m && sel + m >= 0 && sel + m < SPECIES.length) { sel += m; Sound.sfx('move'); draw(); }
      if (Input.take('a')) return sel;
      if (Input.take('b')) return -1;
    });
    if (r < 0) { Sound.sfx('back'); break; }
    const s = SPECIES[r];
    if (!G.state.seen[s.id]) { Sound.sfx('bump'); continue; }
    Sound.sfx('select');
    const d = screenBg(scene, `#${String(s.num).padStart(2, '0')} ${s.name.toUpperCase()}`, 1300), got = G.state.caught[s.id];
    d.add(scene.add.image(100, 150, (got ? 'cr_' : 'crs_') + s.id).setScale(5));
    d.add(chips(scene, 200, 60, s.types));
    d.add(txt(scene, 200, 80, got ? 'BOUND' : 'SEEN ONLY', { color: got ? COL.cyan : COL.dim }));
    d.add(txt(scene, 200, 110, got ? s.desc : 'Bind this Mythcode to read its full entry.', { size: 18, wrap: 260, color: '#d9d2ee' }));
    if (got && s.evo) d.add(txt(scene, 200, 220, `Evolves into ${sp(s.evo.to).name} at Lv ${s.evo.lv}.`, { size: 16, color: COL.pink }));
    tapToClose(scene, d);
    await until(scene, () => (Input.take('a') || Input.take('b')) ? true : undefined);
    Sound.sfx('back'); d.destroy();
  }
  c.destroy();
}

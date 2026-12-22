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
window.addEventListener('keydown', e => { if (Input.typing && (e.key.length === 1 || e.key === 'Enter')) return; const b = KEYMAP[e.code]; if (!b) return; e.preventDefault(); if (!e.repeat) Input.press(b); });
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
  // shrink the font until the text fits in o.fit pixels
  if (o.fit) for (let z = o.size || 16; t.width > o.fit && z > 10; z--) t.setFontSize(z - 1 + 'px');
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
function statusTag(scene, x, y, c) {
  if (!c.status) return null;
  const S = STATUS[c.status], k = scene.add.container(x, y), t = txt(scene, 4, -1, S.tag, { size: 12, color: '#140f22' });
  const g = scene.add.graphics(); g.fillStyle(hexN(S.color), 1); g.fillRect(0, 0, t.width + 8, 11); g.lineStyle(1, 0x140f22, 1); g.strokeRect(0, 0, t.width + 8, 11);
  k.add([g, t]); k.w = t.width + 10; return k;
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
  // long text is split into pages that fit the box
  async say(str, o = {}) {
    if (!this.c) this.build();
    const lines = this.t.getWrappedText(str), max = this.o.lines || Math.max(1, Math.floor((this.o.h - 10) / 21));
    if (lines.length <= max) return this.page(str, o);
    for (let k = 0; k < lines.length; k += max) await this.page(lines.slice(k, k + max).join(' '), k + max >= lines.length ? o : { quiet: o.quiet });
  }
  async page(str, o) {
    if (str.includes('{name}')) str = str.split('{name}').join(G.state.name || 'Netwalker');
    this.c.setVisible(true); this.arrow.setVisible(false); this.zone.setInteractive(); this.waiting = true;
    let i = 0, n = 0;
    await until(this.s, () => {
      if (Input.take('a') || Input.take('b')) i = str.length;
      i = Math.min(str.length, i + textRate() * this.s.time.timeScale * Math.min(4, this.s.game.loop.delta / 16.67)); this.t.setText(str.slice(0, Math.floor(i)));
      if (++n % 4 === 0 && i < str.length && !o.quiet) Sound.sfx('talk');
      return i >= str.length ? true : undefined;
    });
    if (o.noWait) { this.waiting = false; this.zone.disableInteractive(); return; }
    if (o.auto) {
      let t = 0; await until(this.s, () => { t += this.s.game.loop.delta * this.s.time.timeScale; return (t >= o.auto || Input.take('a') || Input.take('b')) ? true : undefined; });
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
    G.menuSel = { title: o.title || '', sel, label: it[sel] ? it[sel].label : '' }; // read by browser tests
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
    c.add(scene.add.image(38, y + 21, Art.tex(m)).setScale(1.2));
    c.add(txt(scene, 64, y + 2, s.name + (m.gl ? ' ◆' : '') + (m.var ? ' ★' : ''), { size: 18, color: m.gl || m.var ? '#ffd34d' : COL.text, fit: 146 }));
    c.add(txt(scene, 252, y + 2, 'Lv' + m.lvl, { size: 18, color: COL.cyan, ox: 1 }));
    c.add(chips(scene, 64, y + 24, s.types));
    const hb = scene.add.graphics(); c.add(hb); bar(hb, 260, y + 12, 140, 6, m.hp / st.hp);
    c.add(txt(scene, 410, y + 4, `${m.hp}/${st.hp}`, { size: 16 }));
    if (m.hp <= 0) c.add(txt(scene, 260, y + 20, 'SIGNAL LOST', { size: 14, color: '#ff4f6b' }));
    else if (i === o.mark) c.add(txt(scene, 260, y + 20, 'SWITCHING', { size: 14, color: COL.pink }));
    else if (i === 0) c.add(txt(scene, 260, y + 20, 'LEAD', { size: 14, color: COL.pink }));
    const tg = statusTag(scene, 300, y + 23, m); if (tg) c.add(tg);
    if (m.held) c.add(txt(scene, 340, y + 20, '+' + ITEMS[m.held].name, { size: 14, color: '#c9c1e0' }));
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
  const s = sp(m.id), st = stats(m), c = screenBg(scene, s.name.toUpperCase() + (m.gl ? ' ◆ GLITCHED' : '') + (m.var ? ' ★ ' + VARIANTS[m.var].name : '') + (s.splice ? ' · SPLICE' : ''), 1300);
  c.add(scene.add.image(84, 120, Art.tex(m)).setScale(4));
  c.add(txt(scene, 18, 186, `Lv ${m.lvl}`, { size: 22, color: COL.cyan }));
  c.add(txt(scene, 150, 186, '♥'.repeat(hearts(m)) + '♡'.repeat(5 - hearts(m)), { size: 16, color: COL.pink, ox: 1 }));
  c.add(chips(scene, 18, 210, s.types));
  const g = scene.add.graphics(); c.add(g);
  bar(g, 18, 232, 130, 6, m.hp / st.hp); c.add(txt(scene, 18, 240, `HP ${m.hp}/${st.hp}`, { size: 16 }));
  const nxt = m.lvl >= 100 ? 1 : Math.max(0, (m.exp - expFor(m.lvl)) / (expFor(m.lvl + 1) - expFor(m.lvl)));
  bar(g, 18, 264, 130, 4, nxt, 0x5ef2d6); c.add(txt(scene, 18, 270, m.lvl >= 100 ? 'MAX LEVEL' : `${expFor(m.lvl + 1) - m.exp} EXP to Lv ${m.lvl + 1}`, { size: 14, color: COL.dim }));
  c.add(txt(scene, 180, 40, 'STATS', { color: COL.pink }));
  [['ATK', st.atk], ['DEF', st.def], ['SPD', st.spd]].forEach(([k, v], i) => { c.add(txt(scene, 180, 60 + i * 18, k, { color: COL.dim })); c.add(txt(scene, 222, 60 + i * 18, String(v))); bar(g, 256, 66 + i * 18, 100, 4, Math.min(1, v / 80), 0xb7a6ff); });
  c.add(txt(scene, 376, 40, 'HELD', { color: COL.pink }));
  c.add(txt(scene, 376, 58, m.held ? ITEMS[m.held].name : 'Nothing', { size: 15, color: m.held ? COL.text : COL.dim }));
  c.add(txt(scene, 376, 78, 'STATUS', { color: COL.pink }));
  const tg = statusTag(scene, 376, 100, m); if (tg) c.add(tg); else c.add(txt(scene, 376, 96, m.hp > 0 ? 'OK' : 'Lost', { size: 15, color: COL.dim }));
  c.add(txt(scene, 180, 124, 'MOVES', { color: COL.pink }));
  m.moves.forEach((id, i) => {
    const mv = MOVES[id], y = 144 + i * 24;
    c.add(txt(scene, 180, y, mv.name, { size: 18, fit: 132 }));
    c.add(typeChip(scene, 316, y + 4, mv.type || 'None'));
    c.add(txt(scene, 400, y, mv.pow ? `POW ${mv.pow}` : mv.st ? STATUS[mv.st].tag : 'STATUS', { size: 16, color: COL.dim }));
  });
  const pa = PASSIVES[passiveOf(m)];
  if (pa) { c.add(txt(scene, 180, 242, pa.name.toUpperCase(), { size: 15, color: COL.cyan })); c.add(txt(scene, 180, 258, pa.desc + (pa.field ? ' ' + pa.field : ''), { size: 14, color: '#c9c1e0', wrap: 284 })); }
  else c.add(txt(scene, 180, 246, s.desc, { size: 15, color: '#c9c1e0', wrap: 284 }));
  tapToClose(scene, c);
  await until(scene, () => (Input.take('a') || Input.take('b')) ? true : undefined);
  Sound.sfx('back'); c.destroy();
}

async function codexScreen(scene) {
  const c = screenBg(scene, 'CODEX');
  c.add(txt(scene, W - 14, 10, `Seen ${seenCount()} · Bound ${caughtCount()} / ${SPECIES.length}`, { size: 16, color: COL.pink, ox: 1 }));
  const cols = 6, cw = 76, ch = 90, ox = 14, oy = 40, vis = 3, rows = Math.ceil(SPECIES.length / cols);
  const grid = scene.add.container(0, 0); c.add(grid);
  const sb = scene.add.graphics(); c.add(sb);
  let sel = 0, top = 0, chosen;
  const draw = () => {
    const r = Math.floor(sel / cols);
    if (r < top) top = r; if (r >= top + vis) top = r - vis + 1;
    grid.removeAll(true);
    for (let i = top * cols; i < Math.min(SPECIES.length, (top + vis) * cols); i++) {
      const s = SPECIES[i], x = ox + (i % cols) * cw, y = oy + (Math.floor(i / cols) - top) * ch, g = scene.add.graphics(); grid.add(g);
      g.fillStyle(i === sel ? 0x2c2348 : COL.panel, 1); g.fillRect(x, y, cw - 4, ch - 4); g.lineStyle(2, i === sel ? COL.border : 0x3a3150, 1); g.strokeRect(x, y, cw - 4, ch - 4);
      const seen = G.state.seen[s.id], got = G.state.caught[s.id];
      if (seen) grid.add(scene.add.image(x + 36, y + 38, (got ? 'cr_' : 'crs_') + s.id).setScale(2));
      else grid.add(txt(scene, x + 36, y + 38, '?', { size: 32, color: '#3a3150', ox: 0.5, oy: 0.5 }));
      // number tag on a dark backing so it reads over the creature art
      const nt = txt(scene, x + 4, y + 1, String(s.num).padStart(2, '0'), { size: 14, color: got ? COL.cyan : COL.dim });
      const nb = scene.add.graphics(); nb.fillStyle(0x0d0a18, 0.85); nb.fillRect(x + 1, y + 1, nt.width + 6, 16);
      grid.add(nb); grid.add(nt);
      grid.add(txt(scene, x + 36, y + 72, seen ? s.name : '???', { size: 14, ox: 0.5, color: got ? COL.text : COL.dim, fit: cw - 8 }));
      const z = scene.add.zone(x, y, cw - 4, ch - 4).setOrigin(0).setInteractive({ useHandCursor: true }); grid.add(z);
      z.on('pointerdown', () => { sel = i; chosen = i; });
    }
    sb.clear();
    if (rows > vis) { sb.fillStyle(0x3a3150, 1); sb.fillRect(W - 10, oy, 4, vis * ch - 4); sb.fillStyle(COL.border, 1); sb.fillRect(W - 10, oy + (vis * ch - 4) * top / rows, 4, (vis * ch - 4) * vis / rows); }
  };
  // swipe/scroll wheel for touch & mouse
  const wheel = (p, o, dx, dy) => { const n = Phaser.Math.Clamp(sel + Math.sign(dy) * cols, 0, SPECIES.length - 1); if (n !== sel) { sel = n; draw(); } };
  scene.input.on('wheel', wheel);
  draw();
  for (;;) {
    chosen = undefined;
    const r = await until(scene, () => {
      if (chosen !== undefined) return chosen;
      let m = 0;
      if (Input.take('left')) m = -1; else if (Input.take('right')) m = 1; else if (Input.take('up')) m = -cols; else if (Input.take('down')) m = cols;
      if (m) { const n = Phaser.Math.Clamp(sel + m, 0, SPECIES.length - 1); if (n !== sel) { sel = n; Sound.sfx('move'); draw(); } }
      if (Input.take('a')) return sel;
      if (Input.take('b')) return -1;
    });
    if (r < 0) { Sound.sfx('back'); break; }
    const s = SPECIES[r];
    if (!G.state.seen[s.id]) { Sound.sfx('bump'); continue; }
    Sound.sfx('select');
    const d = screenBg(scene, `#${String(s.num).padStart(2, '0')} ${s.name.toUpperCase()}`, 1300), got = G.state.caught[s.id];
    d.add(scene.add.image(100, 150, (got ? 'cr_' : 'crs_') + s.id).setScale(5));
    if (G.state.glitched && G.state.glitched[s.id]) { d.add(scene.add.image(100, 268, Art.tex({ id: s.id, gl: true })).setScale(1.5)); d.add(txt(scene, 128, 262, '◆ GLITCHED FORM', { size: 14, color: '#ffd34d' })); }
    d.add(chips(scene, 200, 60, s.types));
    d.add(txt(scene, 200, 80, got ? 'BOUND' : 'SEEN ONLY', { color: got ? COL.cyan : COL.dim }));
    const dt = txt(scene, 200, 104, got ? s.desc : 'Bind this Mythcode to read its full entry.', { size: got && s.desc.length > 95 ? 16 : 18, wrap: 260, color: '#d9d2ee' }); d.add(dt);
    let ny = 104 + dt.height + 8;
    const pa = PASSIVES[PASSIVE_OF[s.id]];
    if (got && pa) { const pt = txt(scene, 200, ny, `${pa.name}: ${pa.desc}`, { size: 15, color: COL.cyan, wrap: 260 }); d.add(pt); ny += pt.height + 8; }
    if (got && s.evo) d.add(txt(scene, 200, ny, s.evo.fr ? `Evolves into ${sp(s.evo.to).name} with a ${ITEMS[s.evo.item].name}, or through deep friendship${s.evo.time ? ' at ' + s.evo.time : s.evo.wx ? ' in a storm' : ''}.` : s.evo.item ? `Evolves into ${sp(s.evo.to).name} with a ${ITEMS[s.evo.item].name}.` : `Evolves into ${sp(s.evo.to).name} at Lv ${s.evo.lv}.`, { size: 16, color: COL.pink, wrap: 260 }));
    tapToClose(scene, d);
    await until(scene, () => (Input.take('a') || Input.take('b')) ? true : undefined);
    Sound.sfx('back'); d.destroy();
  }
  scene.input.off('wheel', wheel);
  c.destroy();
}

// ---------- Items ----------
// Why item k can't be used on creature c right now (null if it can).
function itemProblem(k, c) {
  const it = ITEMS[k], n = sp(c.id).name, mx = stats(c).hp;
  if (it.cat === 'treat') {
    if (c.hp <= 0) return `${n}'s signal is lost. It can't eat right now.`;
    if (friend(c) >= 255 && !(it.heal && c.hp < mx)) return `${n} already adores you. It's too full to eat more.`;
    return null;
  }
  if (it.revive) return c.hp > 0 ? `${n}'s signal isn't lost. Save the Reboot for later.` : null;
  if (c.hp <= 0) return `${n}'s signal is lost. Only a Reboot or a Restore Terminal can help.`;
  if (it.heal) return c.hp >= mx ? `${n}'s HP is already full.` : null;
  if (it.cure) {
    if (!c.status) return `${n} doesn't have a status condition.`;
    if (it.cure !== 'all' && it.cure !== c.status) return `${n} is ${STATUS[c.status].name}. ${it.name} won't help.`;
    return null;
  }
  if (it.cat === 'evo') { const e = sp(c.id).evo; return e && e.item === k ? null : `It had no effect on ${n}.`; }
  return null;
}
// Apply a heal/revive/cure item (already checked with itemProblem). Returns the message to show.
function applyItem(k, c) {
  const it = ITEMS[k], n = sp(c.id).name, mx = stats(c).hp;
  if (it.cat === 'treat') {
    const h0 = hearts(c); addFriend(c, it.fr); let m = `${n} happily ate the ${it.name}!`;
    if (it.heal) { const h = Math.min(it.heal, mx - c.hp); c.hp += h; if (h) m += ` It recovered ${h} HP.`; }
    return m + (hearts(c) > h0 ? ` ${n} seems to like you more!` : '');
  }
  if (it.revive) { c.hp = Math.max(1, Math.floor(mx * it.revive)); return `${n} rebooted! Its signal is back online.`; }
  if (it.heal) { const h = Math.min(it.heal, mx - c.hp); c.hp += h; return it.heal >= 999 ? `${n}'s HP was fully restored!` : `${n} recovered ${h} HP!`; }
  if (it.cure) { const was = STATUS[c.status].name; cure(c); return `${n} is no longer ${was}!`; }
  return '';
}
// Two-step bag: choose a pocket, then an item. Returns the item key, or null.
const BAG_MEMO = { pocket: 0, idx: {} };
async function bagPicker(scene, o = {}) {
  const S = G.state, pk = POCKETS.filter(p => !o.pockets || o.pockets.includes(p.id));
  const dlg = scene.dlg, keysOf = p => Object.keys(ITEMS).filter(k => p.cats.includes(ITEMS[k].cat) && S.bag[k] > 0);
  for (;;) {
    const memo = o.pockets ? 'b_' : 'w_';
    const pi = await menu(scene, { title: o.title || 'BAG', items: pk.map(p => { const n = keysOf(p).length; return { label: `${p.name.padEnd(10)}${n ? String(n).padStart(2) : ' -'}`, color: n ? COL.text : '#6b6482' }; }),
      w: 160, x: W - 166, y: 8, start: BAG_MEMO[memo + 'p'] || 0, onMove: i => { if (dlg) dlg.show(pk[i].id === 'key' ? 'Key items: Sigils for field abilities, the EXP Share and more.' : `Pocket: ${pk[i].name}`); } });
    if (pi < 0) return null;
    BAG_MEMO[memo + 'p'] = pi;
    const p = pk[pi], keys = keysOf(p);
    if (!keys.length) { Sound.sfx('bump'); if (dlg) dlg.show(`Your ${p.name} pocket is empty.`); continue; }
    const label = k => ITEMS[k].cat === 'script' ? ITEMS[k].name : k === 'expshare' ? `${ITEMS[k].name.padEnd(15)}${S.expShare ? 'ON' : 'OFF'}` : ITEMS[k].cat === 'key' ? (ITEMS[k].stack ? `${ITEMS[k].name.padEnd(15)}x${S.bag[k]}` : ITEMS[k].name) : `${ITEMS[k].name.padEnd(15)}x${S.bag[k]}`;
    const ii = await menu(scene, { title: p.name, items: keys.map(k => ({ label: label(k), color: ITEMS[k].cat === 'key' ? '#ffd34d' : ITEMS[k].cat === 'script' ? TYPE_COLOR[MOVES[k].type] : COL.text })), w: 236, x: W - 242, y: 8, max: 8,
      start: Math.min(BAG_MEMO.idx[p.id] || 0, keys.length - 1), onMove: i => { if (dlg) dlg.show(ITEMS[keys[i]].desc); } });
    if (ii < 0) continue;
    BAG_MEMO.idx[p.id] = ii;
    return keys[ii];
  }
}

// ---------- Evolution (used by battles and by Shards in the Bag) ----------
async function evolveFx(scene, say, m, to) {
  const from = sp(m.id).name;
  const cover = scene.add.rectangle(0, 0, W, H, 0x0c0916, 1).setOrigin(0).setDepth(800);
  const spr = scene.add.image(W / 2, 200, Art.tex(m)).setOrigin(0.5, 1).setScale(4).setDepth(850);
  await say(`What? ${from} is evolving!`);
  Sound.sfx('evolve');
  let d = 260;
  for (let i = 0; i < 16; i++) { spr.setTexture(Art.tex(i % 2 ? { id: to, gl: m.gl } : m)).setAlpha(i % 2 ? 0.6 : 1); await wait(scene, d); d = Math.max(45, d * 0.82); }
  spr.setTexture(Art.tex({ id: to, gl: m.gl })).setAlpha(1);
  scene.cameras.main.flash(500, 255, 255, 255);
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 60;
    const p = scene.add.image(W / 2, 140, 'px').setTint(0xffe14d).setScale(1 + Math.random() * 2).setDepth(860);
    scene.tweens.add({ targets: p, x: W / 2 + Math.cos(a) * r, y: 140 + Math.sin(a) * r, alpha: 0, duration: 500 + Math.random() * 300, onComplete: () => p.destroy() });
  }
  const old = stats(m).hp; m.id = to; m.hp = Math.max(m.hp > 0 ? 1 : 0, m.hp + stats(m).hp - old);
  G.state.seen[to] = true; G.state.caught[to] = true;
  await say(`${from} evolved into ${sp(to).name}!`);
  spr.destroy(); cover.destroy();
}

// ---------- Name entry ----------
// letter grid driven by arrows/Z, typed keys, Backspace and touch. Returns the name.
async function nameEntry(scene, o = {}) {
  const max = o.max || 10, rows = o.code ? ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZ-.', '0123456789'] : ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZ-.\' ', 'abcdefghij', 'klmnopqrst', 'uvwxyz!?'];
  const keys = rows.map(r => r.split('')); keys.push(['DEL', 'OK']);
  let name = (o.start || '').slice(0, max), r = 0, k = 0, act;
  const c = scene.add.container(0, 0).setDepth(1400);
  c.add(scene.add.rectangle(0, 0, W, H, COL.ink, 0.96).setOrigin(0).setInteractive());
  c.add(panel(scene, 30, 14, 420, 292));
  c.add(txt(scene, W / 2, 22, o.title || 'What is your name?', { size: 20, color: COL.cyan, ox: 0.5 }));
  const nt = txt(scene, W / 2, 50, '', { size: max > 16 ? 18 : 26, ox: 0.5 }); c.add(nt);
  const cells = [];
  keys.forEach((row, ri) => row.forEach((ch, ki) => {
    const wide = ri === keys.length - 1, x = wide ? 150 + ki * 120 : 66 + ki * 36, y = 96 + ri * 28;
    const t = txt(scene, x, y, ch === ' ' ? '␣' : ch, { size: 20, ox: 0.5 }); c.add(t);
    t.setInteractive({ useHandCursor: true }); t.on('pointerdown', () => { r = ri; k = ki; act = true; });
    cells.push({ ri, ki, t });
  }));
  c.add(txt(scene, W / 2, 284, o.hint || 'Type or pick · BACKSPACE delete · ENTER done', { size: 13, color: COL.dim, ox: 0.5 }));
  const draw = () => {
    nt.setText((name || '') + (name.length < max ? '_' : ''));
    for (const e of cells) e.t.setColor(e.ri === r && e.ki === k ? COL.pink : (e.ri === keys.length - 1 ? COL.cyan : COL.text));
  };
  // typed letters go straight in; Enter confirms
  let typed = '', enter = false;
  const onKey = e => {
    if (e.key === 'Enter') { enter = true; return; }
    if (e.key.length === 1 && /[A-Za-z0-9 .'!?-]/.test(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); typed += e.key; }
  };
  const onPaste = e => { const t = (e.clipboardData || window.clipboardData).getData('text') || ''; typed += t.replace(/[^A-Za-z0-9 .'!?-]/g, ''); e.preventDefault(); };
  window.addEventListener('keydown', onKey); window.addEventListener('paste', onPaste); Input.typing = true;
  draw();
  const res = await until(scene, () => {
    if (typed) { name = (name + (o.upper ? typed.toUpperCase() : typed)).slice(0, max); Sound.sfx('move'); typed = ''; draw(); }
    if (enter) { enter = false; Input.clear(); if (name.trim()) return name.trim(); if (o.allowEmpty) return ''; Sound.sfx('bump'); }
    let m = false;
    if (Input.take('up')) { r = (r + keys.length - 1) % keys.length; m = true; }
    if (Input.take('down')) { r = (r + 1) % keys.length; m = true; }
    if (Input.take('left')) { k--; m = true; } if (Input.take('right')) { k++; m = true; }
    if (m) { k = (k + keys[r].length) % keys[r].length; Sound.sfx('move'); draw(); }
    if (Input.take('b')) { if (!name && o.allowEmpty) return ''; name = name.slice(0, -1); Sound.sfx('back'); draw(); }
    if (Input.take('a') || act) {
      act = false; const ch = keys[r][Math.min(k, keys[r].length - 1)];
      if (ch === 'OK') { if (name.trim()) { Sound.sfx('select'); return name.trim(); } Sound.sfx('bump'); }
      else if (ch === 'DEL') { name = name.slice(0, -1); Sound.sfx('back'); }
      else if (name.length < max) { name += ch; Sound.sfx('move'); }
      draw();
    }
  });
  window.removeEventListener('keydown', onKey); window.removeEventListener('paste', onPaste); Input.typing = false;
  c.destroy();
  return res;
}

// ---------- Phase 6: trophies and codes ----------
async function trophyScreen(scene) {
  const S = G.state, c = screenBg(scene, `ACHIEVEMENTS ${achCount()} / ${ACHIEVEMENTS.length}`, 1300), per = 7;
  let top = 0;
  const list = scene.add.container(0, 0); c.add(list);
  const draw = () => {
    list.removeAll(true);
    ACHIEVEMENTS.slice(top, top + per).forEach((a, i) => {
      const y = 42 + i * 38, got = S.ach && S.ach[a.id];
      list.add(txt(scene, 22, y, got ? '★' : '☆', { size: 20, color: got ? '#ffd34d' : '#4a4266' }));
      list.add(txt(scene, 46, y - 2, got ? a.name : '? ? ?', { size: 17, color: got ? COL.text : COL.dim }));
      list.add(txt(scene, 46, y + 17, (got && a.show ? a.show : a.desc) + (a.reward && a.reward.flag === 'glitchlens' ? ' (reward: Glitch Lens)' : ''), { size: 13, color: got ? '#c9c1e0' : '#6b6482' }));
    });
  };
  c.add(txt(scene, W - 14, 10, '▲▼ scroll · X back', { size: 14, color: COL.dim, ox: 1 }));
  draw(); tapToClose(scene, c);
  await until(scene, () => {
    if (Input.take('down') && top + per < ACHIEVEMENTS.length) { top++; Sound.sfx('move'); draw(); }
    if (Input.take('up') && top > 0) { top--; Sound.sfx('move'); draw(); }
    return (Input.take('a') || Input.take('b')) ? true : undefined;
  });
  Sound.sfx('back'); c.destroy();
}
// show a trade code big enough to copy by hand; also tries the clipboard
async function showCode(scene, code, title) {
  const c = screenBg(scene, title, 1300);
  c.add(txt(scene, W / 2, 110, code, { size: 26, color: COL.cyan, ox: 0.5 }));
  let copied = false; try { if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => { copied = true; note.setText('Copied to your clipboard. Paste it into the other save\'s Gift Terminal.'); }).catch(() => {}); } catch (e) { /* no clipboard */ }
  const note = txt(scene, W / 2, 160, 'Write this code down, then enter it at RECEIVE TRADE in the other save.', { size: 15, color: '#c9c1e0', ox: 0.5, wrap: 420 }); c.add(note);
  tapToClose(scene, c);
  await until(scene, () => (Input.take('a') || Input.take('b')) ? true : undefined);
  Sound.sfx('back'); c.destroy();
  return copied;
}
// ---------- Phase 6: splicing screens ----------
async function spliceScreen(scene, a, b) {
  const id = spliceId(a.id, b.id), s = sp(id), out = { id, gl: a.gl || b.gl }, c = screenBg(scene, 'SPLICE PREVIEW', 1300);
  const st = (x, y, m) => { c.add(scene.add.image(x, y, Art.tex(m)).setScale(2).setOrigin(0.5, 1)); };
  st(70, 120, a); st(190, 120, b);
  c.add(txt(scene, 130, 80, '+', { size: 28, color: COL.cyan, ox: 0.5 })); c.add(txt(scene, 250, 80, '=', { size: 28, color: COL.cyan, ox: 0.5 }));
  c.add(scene.add.image(360, 140, Art.tex(out)).setScale(3).setOrigin(0.5, 1));
  c.add(txt(scene, 70, 126, `${sp(a.id).name}\nBODY`, { size: 14, ox: 0.5, color: COL.dim, align: 'center' }));
  c.add(txt(scene, 190, 126, `${sp(b.id).name}\nCODE`, { size: 14, ox: 0.5, color: COL.dim, align: 'center' }));
  c.add(txt(scene, 360, 146, s.name + (out.gl ? ' ◆' : ''), { size: 20, ox: 0.5, color: out.gl ? '#ffd34d' : COL.text }));
  const ch = chips(scene, 0, 172, s.types); let w = 0; ch.each(k => { w += k.w; }); ch.x = 360 - w / 2; c.add(ch);
  const lvl = Math.round((a.lvl + b.lvl) / 2), pa = PASSIVES[PASSIVE_OF[b.id]];
  c.add(txt(scene, 24, 204, `Lv ${lvl} · HP ${s.base.hp} ATK ${s.base.atk} DEF ${s.base.def} SPD ${s.base.spd}`, { size: 15 }));
  if (pa) c.add(txt(scene, 24, 226, `Passive: ${pa.name}`, { size: 15, color: COL.cyan }));
  c.add(txt(scene, 24, 248, `${sp(a.id).name} and ${sp(b.id).name} will be used up.`, { size: 15, color: COL.pink, wrap: 300 }));
  const r = await menu(scene, { items: ['SPLICE', 'CANCEL'], w: 120, x: W - 130, y: 240, depth: 1350 });
  c.destroy();
  return r === 0;
}
async function spliceFx(scene, a, b, out) {
  const c = scene.add.container(0, 0).setDepth(1300);
  c.add(scene.add.rectangle(0, 0, W, H, 0x0a0814, 0.94).setOrigin(0));
  const A = scene.add.image(120, 190, Art.tex(a)).setScale(3).setOrigin(0.5, 1), B = scene.add.image(360, 190, Art.tex(b)).setScale(3).setOrigin(0.5, 1).setFlipX(true);
  c.add([A, B]);
  Sound.sfx('evolve');
  await Promise.all([tween(scene, { targets: A, x: W / 2, duration: 1100, ease: 'Cubic.in' }), tween(scene, { targets: B, x: W / 2, duration: 1100, ease: 'Cubic.in' })]);
  for (let i = 0; i < 10; i++) { A.setTintFill(i % 2 ? 0x5ef2d6 : 0xff5fa2); B.setTintFill(i % 2 ? 0xff5fa2 : 0x5ef2d6); await wait(scene, 60); }
  scene.cameras.main.flash(400, 255, 255, 255);
  A.destroy(); B.destroy();
  const R = scene.add.image(W / 2, 190, Art.tex(out)).setScale(0).setOrigin(0.5, 1); c.add(R);
  for (let i = 0; i < 16; i++) { const p = scene.add.image(W / 2, 150, 'px').setTint(i % 2 ? 0x5ef2d6 : 0xff5fa2).setScale(3); c.add(p); const an = i / 16 * Math.PI * 2; scene.tweens.add({ targets: p, x: W / 2 + Math.cos(an) * 120, y: 150 + Math.sin(an) * 90, alpha: 0, duration: 700 }); }
  Sound.sfx('caught');
  await tween(scene, { targets: R, scale: 4, duration: 500, ease: 'Back.out' });
  c.add(txt(scene, W / 2, 200, sp(out.id).name, { size: 26, ox: 0.5, color: out.gl ? '#ffd34d' : COL.cyan }));
  await wait(scene, 900);
  c.destroy();
}

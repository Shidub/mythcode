'use strict';
const FOE = { x: 352, y: 148 }, ME = { x: 118, y: 234 };
const BTHEME = {
  grove:  { sky: [0x132a3d, 0x3f7d6a], ground: 0x2c6448, grid: 0x5ef2d6, orb: 0xfff4b0, plat: 0x3f8a5c, hills: 0x1f4a44 },
  marsh:  { sky: [0x151a33, 0x3d4f6e], ground: 0x2a454e, grid: 0xff5fa2, orb: 0xb7a6ff, plat: 0x3b5e62, hills: 0x222a45 },
  wastes: { sky: [0x3a2a3d, 0xd88a5a], ground: 0x9a7f5e, grid: 0xffd34d, orb: 0xfff0b0, plat: 0xb3966c, hills: 0x5a4a50 },
  city:   { sky: [0x0c0a1e, 0x3a2a5e], ground: 0x2c2a40, grid: 0x5ef2d6, orb: 0xff5fa2, plat: 0x3c3a56, hills: 0x1a1830 },
  volcano:{ sky: [0x1a0808, 0x7a2a14], ground: 0x3a2424, grid: 0xff7a3c, orb: 0xffb03a, plat: 0x4a3030, hills: 0x2a1414 },
  peaks:  { sky: [0x6fa8dc, 0xe8f0ff], ground: 0xdfe8f4, grid: 0x6fb7ff, orb: 0xffffff, plat: 0xc0d0e4, hills: 0x9ab0c8 },
  archive:{ sky: [0x04101e, 0x0e3a4a], ground: 0x163a42, grid: 0x5ef2d6, orb: 0x9fe8ff, plat: 0x1f4a52, hills: 0x0a2230 },
  kernel: { sky: [0x000000, 0x2a0614], ground: 0x12060c, grid: 0xff2a5a, orb: 0x5ef2d6, plat: 0x2a0a18, hills: 0x1a0410, eclipse: true },
  fields: { sky: [0x4a3a2a, 0xc8a878], ground: 0x8a7a5a, grid: 0xe8dcc0, orb: 0xfff0c8, plat: 0xa8936c, hills: 0x5a4a3a },
  bazaar: { sky: [0x1a0e1a, 0x5a2a3a], ground: 0x3a2a2a, grid: 0xffb03a, orb: 0xffd34d, plat: 0x5a4646, hills: 0x241c20 },
  woods:  { sky: [0x0e1418, 0x2a3a4a], ground: 0x22302a, grid: 0xff4f8b, orb: 0xc8a0e0, plat: 0x34463e, hills: 0x1e3a32 },
  citadel:{ sky: [0x8aa0b8, 0xeef4fa], ground: 0xc9d3dc, grid: 0x5ef2d6, orb: 0xffffff, plat: 0xe2e8f0, hills: 0xaebbcb },
  nullshore:{ sky: [0x5a6a7a, 0xc8d4dc], ground: 0xd8d0b8, grid: 0x5ef2d6, orb: 0xffffff, plat: 0xc8bea4, hills: 0x3a4a5a },
  foundry:{ sky: [0x1a0a06, 0x6a2a10], ground: 0x3a2a24, grid: 0xffb03a, orb: 0xff7a3c, plat: 0x5a4034, hills: 0x241410 },
  threshold:{ sky: [0x04040e, 0x2a2a6a], ground: 0x1a1838, grid: 0x9fe8ff, orb: 0xffd34d, plat: 0x26244c, hills: 0x06061a },
  door:   { sky: [0xa8a0c0, 0xf8f6fc], ground: 0xe8e4f0, grid: 0xffd34d, orb: 0xffffff, plat: 0xd0cce0, hills: 0xc0b8d8 },
  staticsea:{ sky: [0x16161e, 0x6a6a74], ground: 0x4a4a54, grid: 0xff4f8b, orb: 0xc8c8d0, plat: 0x3a3a44, hills: 0x1a1a22 },
  hollow: { sky: [0x000000, 0x2a0618], ground: 0x14060e, grid: 0xff2a5a, orb: 0xff2a5a, plat: 0x2a0a1a, hills: 0x0a0208, eclipse: true },
  shrine: { sky: [0x0c0918, 0x2d2347], ground: 0x251f3a, grid: 0xb7a6ff, orb: 0xff5fa2, plat: 0x3a3158, hills: 0x171329, eclipse: true },
};
const stageMul = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
function lerpCol(a, b, t) { const c = (x, s) => (x >> s) & 255, m = s => Math.round(c(a, s) + (c(b, s) - c(a, s)) * t); return (m(16) << 16) | (m(8) << 8) | m(0); }
// passive, weather and time-of-day damage multiplier for user u hitting t with move m
function envMul(u, t, m) {
  const pu = passiveOf(u), pt = passiveOf(t), ut = sp(u.id).types, W = WEATHER[ENV.weather] || WEATHER.clear, day = ENV.tod === 'day' || ENV.tod === 'dawn';
  let x = 1;
  if (pu === 'pinch' && ut.includes(m.type) && u.hp < stats(u).hp / 3) x *= 1.5;
  if (pu === 'nightowl' && ENV.night) x *= 1.25;
  if (pu === 'solar' && day) x *= 1.25;
  if (pu === 'stormrider' && ENV.weather !== 'clear') x *= 1.3;
  if ((pu === 'conductor' || pu === 'thunderlord') && (m.type === 'Storm' || m.type === 'Pulse')) x *= 1.2;
  if (pu === 'kindler' && m.type === 'Sun') x *= 1.2;
  if (pu === 'sprouter' && m.type === 'Bloom') x *= 1.2;
  if ((pu === 'decoder' || pu === 'architect') && m.type === 'Code') x *= 1.2;
  if (pt === 'heatsink' && m.type === 'Sun') x *= 0.75;
  if (pt === 'insulated' && m.type === 'Pulse') x *= 0.5;
  if (W.boost === m.type) x *= 1.3;
  if (W.weak === m.type) x *= 0.75;
  return x;
}
function calcDamage(u, t, m, su, stt) {
  const us = stats(u), ts = stats(t), pu = passiveOf(u), pt = passiveOf(t);
  const atk = us.atk * stageMul(su.atk) * (u.status === 'heat' ? 0.75 : 1) * (pu === 'forgeheart' ? 1.2 : 1), def = ts.def * stageMul(stt.def) * (pt === 'thickshell' ? 1.25 : 1);
  const amp = u.held && ITEMS[u.held].amp === m.type ? 1.2 : 1;
  let eff = effectiveness(m.type, sp(t.id).types);
  if (pu === 'rootaccess' && eff < 1) eff = 1;
  if (t.held === 'betapatch' && eff > 1) eff = 1;
  const gate = pt === 'twofaced' && eff > 1 ? 0.7 : 1;
  const stab = m.type && sp(u.id).types.includes(m.type) ? 1.5 : 1;
  const mine = G.state && G.state.team && G.state.team.includes(u);
  const crit = Math.random() < 0.0625 * (mine && friend(u) >= 200 ? 2 : 1) * (m.crit || 1);
  const d = ((2 * u.lvl / 5 + 2) * m.pow * atk / def / 50 + 2) * stab * eff * gate * amp * envMul(u, t, m) * (crit ? 1.5 : 1) * (0.85 + Math.random() * 0.15);
  return { dmg: Math.max(1, Math.floor(d)), eff, crit };
}

class BattleScene extends Phaser.Scene {
  constructor(key = 'Battle') { super(key); }
  init(cfg) { this.cfg = cfg; }
  create() {
    applyBattleSpeed(this);
    const C = this.cfg;
    this.th = BTHEME[C.theme] || BTHEME.grove;
    this.stage = new Map(); this.disp = {}; this.runTries = 0;
    ENV.weather = C.weather || 'clear'; ENV.tod = C.tod || 'day'; ENV.night = ENV.tod === 'night'; ENV.invert = !!C.invert;
    this.drawBg();
    this.drawEnv();
    this.dlg = new Dialog(this);
    this.foe = C.foes[0];
    this.mine = G.state.team.find(c => c.hp > 0);
    this.used = new Set([this.mine]);
    this.foeScale = C.kind === 'boss' ? 3.6 : 3;
    if (C.kind === 'boss') {
      this.aura = this.add.ellipse(FOE.x, FOE.y - 54, 150, 150, 0xff5fa2, 0.18);
      this.tweens.add({ targets: this.aura, scale: 1.15, alpha: 0.32, yoyo: true, repeat: -1, duration: 700 });
    }
    this.foeSpr = this.add.image(FOE.x, FOE.y, texOf(this.foe)).setOrigin(0.5, 1).setScale(this.foeScale).setDepth(10);
    this.mySpr = this.add.image(ME.x, ME.y, Art.tex(this.mine)).setOrigin(0.5, 1).setScale(3).setFlipX(true).setVisible(false).setDepth(10);
    this.foeBox = this.add.container(0, 0).setDepth(20); this.myBox = this.add.container(0, 0).setDepth(20);
    this.run();
  }
  async run() {
    let r;
    try { r = await this.battle(); } catch (e) { console.error(e); r = 'run'; }
    G.state.team.forEach(c => { delete c.boost; });
    ENV.invert = false;
    await wait(this, 150);
    this.cfg.onEnd(r);
  }

  // ---------- background ----------
  drawBg() {
    const t = this.th, g = this.add.graphics(), hz = 118;
    for (let i = 0; i < 12; i++) { g.fillStyle(lerpCol(t.sky[0], t.sky[1], i / 11), 1); g.fillRect(0, i * hz / 12, W, hz / 12 + 1); }
    for (let i = 0; i < 50; i++) { g.fillStyle(0xffffff, 0.2 + Math.random() * 0.6); g.fillRect(Math.random() * W, Math.random() * hz * 0.8, Math.random() < 0.2 ? 2 : 1, 1); }
    g.fillStyle(t.orb, 0.25); g.fillCircle(70, 46, 30); g.fillStyle(t.orb, 1); g.fillCircle(70, 46, 22);
    if (t.eclipse) { g.fillStyle(t.sky[0], 1); g.fillCircle(76, 43, 20); }
    g.fillStyle(t.hills, 1);
    let x = 0; while (x < W) { const w = 16 + Math.floor(Math.random() * 40), h = 8 + Math.floor(Math.random() * 34); g.fillRect(x, hz - h, w, h); if (Math.random() < 0.4) { g.fillStyle(t.grid, 0.8); g.fillRect(x + 4, hz - h + 4, 2, 2); g.fillStyle(t.hills, 1); } x += w; }
    g.fillStyle(t.ground, 1); g.fillRect(0, hz, W, H - hz);
    g.lineStyle(1, t.grid, 0.22);
    for (let k = 1; k < 12; k++) { const y = hz + k * k * 1.6; g.lineBetween(0, y, W, y); }
    for (let k = -12; k <= 12; k++) g.lineBetween(240 + k * 10, hz, 240 + k * 70, H);
    const plat = (x, y, w, h) => { g.fillStyle(0x000000, 0.25); g.fillEllipse(x, y + 3, w, h); g.fillStyle(t.plat, 1); g.fillEllipse(x, y, w, h); g.lineStyle(2, t.grid, 0.6); g.strokeEllipse(x, y, w - 14, h - 8); };
    plat(FOE.x, FOE.y - 6, 170, 34); plat(ME.x, ME.y - 6, 190, 38);
    for (let i = 0; i < 10; i++) {
      const p = this.add.image(Math.random() * W, 40 + Math.random() * 150, 'px').setTint(t.grid).setAlpha(0.5);
      this.tweens.add({ targets: p, y: '-=40', alpha: 0, duration: 2500 + Math.random() * 2500, repeat: -1, delay: Math.random() * 2000 });
    }
  }

  // ---------- info boxes ----------
  drawFoeBox() {
    const c = this.foeBox, f = this.foe, s = sp(f.id); c.removeAll(true);
    c.add(panel(this, 10, 10, 212, 66));
    c.add(txt(this, 22, 12, s.name, { size: 20, fit: 140, color: f.gl ? '#ffd34d' : COL.text }));
    if (f.gl) c.add(txt(this, 210, 36, '◆ GLITCHED', { size: 14, color: '#ffd34d', ox: 1 }));
    c.add(txt(this, 210, 12, 'Lv' + f.lvl, { size: 18, color: COL.cyan, ox: 1 }));
    const ch = chips(this, 22, 36, s.types); c.add(ch);
    if (this.cfg.kind === 'wild' && G.state.caught[f.id] && !f.echo) c.add(this.add.image(204, 41, 'core').setScale(1));
    if (f.echo) { c.add(txt(this, 210, 32, 'ECHO', { size: 14, color: COL.pink, ox: 1 })); }
    c.add(txt(this, 22, 50, 'HP', { size: 14, color: COL.dim }));
    const tg = statusTag(this, 0, 36, f); if (tg) { let wsum = 0; ch.each(k => { wsum += k.w; }); tg.x = 22 + wsum + 2; c.add(tg); }
    this.foeHp = this.add.graphics(); c.add(this.foeHp);
    this.disp[f.uid] = f.hp; this.redrawHp('foe');
    this.drawRoster();
  }
  // Netwalker battles: one pip per foe Mythcode, dimmed and crossed out once defeated
  drawRoster() {
    if (this.cfg.kind !== 'trainer') return;
    if (!this.roster) this.roster = this.add.container(0, 0).setDepth(20);
    const c = this.roster, foes = this.cfg.foes, down = foes.filter(f => f.hp <= 0).length;
    c.removeAll(true);
    c.add(panel(this, 10, 82, 212, 42, { accent: COL.border }));
    c.add(txt(this, 20, 84, TRAINERS[this.cfg.trainer].name.toUpperCase(), { size: 16, color: COL.pink }));
    foes.forEach((f, i) => {
      const x = 204 - (foes.length - 1 - i) * 16, y = 93, out = f.hp <= 0;
      const im = this.add.image(x, y, 'core').setScale(f === this.foe && !out ? 1.3 : 1).setAlpha(out ? 0.3 : 1); c.add(im);
      if (out) { const g = this.add.graphics(); g.lineStyle(2, 0xff4f6b, 1); g.lineBetween(x - 5, y - 5, x + 5, y + 5); g.lineBetween(x + 5, y - 5, x - 5, y + 5); c.add(g); }
    });
    c.add(txt(this, 20, 102, `${foes.length - down} left · ${down} defeated`, { size: 15, color: COL.dim }));
  }
  drawMyBox() {
    const c = this.myBox, m = this.mine, s = sp(m.id); c.removeAll(true);
    c.add(panel(this, 262, 150, 212, 70));
    c.add(txt(this, 274, 154, s.name + (m.var ? ' ★' : ''), { size: 20, fit: 140, color: m.var ? '#ffd34d' : COL.text }));
    c.add(txt(this, 462, 154, 'Lv' + m.lvl, { size: 18, color: COL.cyan, ox: 1 }));
    this.myHp = this.add.graphics(); c.add(this.myHp);
    this.myHpT = txt(this, 462, 186, '', { size: 16, ox: 1 }); c.add(this.myHpT);
    this.myExp = this.add.graphics(); c.add(this.myExp);
    const tg = statusTag(this, 274, 189, m); if (tg) c.add(tg);
    if (m.held) c.add(txt(this, tg ? 306 : 274, 186, ITEMS[m.held].name, { size: 14, color: COL.dim }));
    this.disp[m.uid] = m.hp; this.redrawHp('me'); this.redrawExp(m.exp);
  }
  redrawHp(which) {
    if (which === 'foe') { const f = this.foe; this.foeHp.clear(); bar(this.foeHp, 44, 57, 164, 6, this.disp[f.uid] / stats(f).hp); return; }
    const m = this.mine, mx = stats(m).hp, v = this.disp[m.uid];
    this.myHp.clear(); bar(this.myHp, 274, 180, 120, 6, v / mx);
    this.myHpT.setText(`${Math.ceil(v)}/${mx}`);
  }
  redrawExp(v) {
    const m = this.mine, a = expFor(m.lvl), b = expFor(m.lvl + 1);
    this.myExp.clear(); bar(this.myExp, 274, 208, 188, 3, m.lvl >= 100 ? 1 : Phaser.Math.Clamp((v - a) / (b - a), 0, 1), 0x5ef2d6);
  }
  animHp(c) {
    const which = c === this.mine ? 'me' : c === this.foe ? 'foe' : null;
    if (!which) return Promise.resolve();
    const from = this.disp[c.uid] ?? c.hp, to = c.hp;
    return new Promise(r => this.tweens.addCounter({ from, to, duration: Math.min(900, Math.abs(from - to) * 22 + 200),
      onUpdate: tw => { this.disp[c.uid] = tw.getValue(); this.redrawHp(which); },
      onComplete: () => { this.disp[c.uid] = to; this.redrawHp(which); r(); } }));
  }
  animExp(from, to) {
    return new Promise(r => this.tweens.addCounter({ from, to, duration: 500, onUpdate: tw => this.redrawExp(tw.getValue()), onComplete: () => { this.redrawExp(to); r(); } }));
  }

  // ---------- helpers ----------
  say(s, o) { return this.dlg.say(s, o); }
  st(c) { if (!this.stage.has(c.uid)) this.stage.set(c.uid, { atk: 0, def: 0, spd: 0 }); return this.stage.get(c.uid); }
  speed(c) { return stats(c).spd * stageMul(this.st(c).spd) * (c.status === 'jam' ? 0.5 : 1); }
  boxes() { this.drawFoeBox(); this.drawMyBox(); }
  // hooks the double-battle scene overrides
  sprOf(c, mine) { return mine ? this.mySpr : this.foeSpr; }
  actives() { return [[this.mine, true], [this.foe, false]]; }
  onField(c) { return c === this.mine; }
  owned(c) { return G.state.team.includes(c); }
  glitchFx() {
    for (let i = 0; i < 14; i++) {
      const p = this.add.image(FOE.x + Phaser.Math.Between(-50, 50), FOE.y - Phaser.Math.Between(10, 100), 'px').setTint(i % 2 ? 0x5ef2d6 : 0xff5fa2).setScale(2).setDepth(30).setAlpha(0);
      this.tweens.add({ targets: p, alpha: 1, scale: 4, yoyo: true, delay: i * 50, duration: 220, onComplete: () => p.destroy() });
    }
  }
  label(c, mine) { const n = cname(c); if (mine || this.cfg.kind === 'boss') return n; return (this.cfg.kind === 'wild' ? 'Wild ' : 'Foe ') + n; }
  markSeen(c) { G.state.seen[c.id] = true; }
  lunge(spr, mine) { return tween(this, { targets: spr, x: spr.x + (mine ? 26 : -26), y: spr.y + (mine ? -8 : 6), duration: 110, yoyo: true, ease: 'Quad.out' }); }
  blink(spr) { return tween(this, { targets: spr, alpha: 0.15, duration: 60, yoyo: true, repeat: 2 }); }
  burst(spr, type, n = 14) {
    const col = hexN(TYPE_COLOR[type || 'None']), cx = spr.x, cy = spr.y - (spr.displayHeight || 40) / 2;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d = 20 + Math.random() * 40;
      const p = this.add.image(cx, cy, 'px').setTint(col).setScale(1 + Math.random() * 2).setDepth(30);
      this.tweens.add({ targets: p, x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, alpha: 0, duration: 400 + Math.random() * 300, onComplete: () => p.destroy() });
    }
  }
  statFx(spr, up) {
    for (let i = 0; i < 10; i++) {
      const x = spr.x - 36 + Math.random() * 72, y = spr.y - (up ? 10 : 90) + Math.random() * 20;
      const p = this.add.image(x, y, 'px').setTint(up ? 0x7dff8a : 0x6fb7ff).setScale(1.5, 4).setDepth(30);
      this.tweens.add({ targets: p, y: y + (up ? -70 : 70), alpha: 0, duration: 600, delay: i * 40, onComplete: () => p.destroy() });
    }
  }
  async faint(spr) { Sound.sfx('faint'); await tween(this, { targets: spr, y: spr.y + 40, alpha: 0, duration: 450, ease: 'Quad.in' }); spr.setVisible(false); }

  // night tint, weather particles and label
  drawEnv() {
    if (!this.cfg.indoor) {
      const tint = { night: [0x10104a, 0.42], dusk: [0xff6a3c, 0.16], dawn: [0xffc890, 0.12] }[ENV.tod];
      if (tint) this.add.rectangle(0, 0, W, H, tint[0], tint[1]).setOrigin(0).setDepth(5);
    }
    const w = ENV.weather;
    if (w === 'clear') return;
    this.add.text(W - 8, 4, WEATHER[w].name.toUpperCase(), { fontFamily: 'VT323, monospace', fontSize: '16px', color: '#e8e0ff', stroke: '#140f22', strokeThickness: 3 }).setOrigin(1, 0).setDepth(25);
    if (w === 'fog') this.add.rectangle(0, 0, W, H, 0xd8d8e8, 0.18).setOrigin(0).setDepth(6);
    if (w === 'heat') this.add.rectangle(0, 0, W, H, 0xff8a3c, 0.08).setOrigin(0).setDepth(6);
    this.time.addEvent({ delay: 60, loop: true, callback: () => weatherParticle(this, w, 0, 0, W, H, 6) });
  }
  // a passive's on-entry effect
  async entry(c, mine) {
    const p = passiveOf(c), others = this.actives().filter(([o, m]) => m !== mine && o && o.hp > 0).map(([o]) => o);
    if (p === 'intimidate' && others.length) { await this.say(`${this.label(c, mine)}'s Intimidate!`, { auto: 600 }); for (const o of others) await this.applyStages(o, { atk: -1 }, !mine); }
    if (p === 'quickboot') { await this.say(`${this.label(c, mine)}'s Quick Boot!`, { auto: 600 }); await this.applyStages(c, { spd: 1 }, mine); }
  }

  // ---------- flow ----------
  async battle() {
    const C = this.cfg, S = G.state;
    Sound.music(C.music || (C.kind === 'boss' ? 'boss' : 'battle'));
    this.markSeen(this.foe);
    if (C.kind === 'trainer') {
      const tr = TRAINERS[C.trainer];
      const ts = this.add.image(FOE.x, FOE.y, `p_${tr.look}_down_0`).setOrigin(0.5, 1).setScale(6).setDepth(11);
      this.foeSpr.setVisible(false);
      await this.say(`${tr.name} wants to battle!`);
      if (C.invert) { this.glitchFx(); await this.say('The type chart flickers and flips! Super effective is now weak, and weak is now super effective!'); }
      await tween(this, { targets: ts, x: W + 80, duration: 400, ease: 'Quad.in' }); ts.destroy();
      this.foeSpr.setVisible(true).setScale(0);
      Sound.sfx('throw');
      await tween(this, { targets: this.foeSpr, scale: this.foeScale, duration: 350, ease: 'Back.out' });
      this.drawFoeBox();
      await this.say(`${tr.name} deployed ${cname(this.foe)}!`, { auto: 700 });
    } else {
      this.foeSpr.x = W + 90;
      await tween(this, { targets: this.foeSpr, x: FOE.x, duration: 550, ease: 'Cubic.out' });
      this.drawFoeBox();
      if (C.kind === 'boss') { this.cameras.main.shake(500, 0.012); for (const l of C.bossLines || []) await this.say(l); }
      else if (C.legend) await this.say(C.legendLine || `${sp(this.foe.id).name} descends from its altar!`);
      else if (this.foe.echo) { this.cameras.main.flash(200, 255, 79, 139); await this.say(`An Echo of ${sp(this.foe.id).name} glitched into existence!`); }
      else if (this.foe.gl) { this.glitchFx(); Sound.sfx('evolve'); await this.say(`A GLITCHED ${sp(this.foe.id).name} flickered out of the static! Its colours are all wrong...`); }
      else await this.say(`A wild ${sp(this.foe.id).name} materialized from the static!`);
    }
    await this.sendOut(this.mine);
    await this.entry(this.mine, true);
    await this.entry(this.foe, false);

    for (;;) {
      const act = await this.chooseAction();
      if (act.type === 'run') {
        if (C.kind !== 'wild') { await this.say("There's no disconnecting from this battle!"); continue; }
        this.runTries++;
        const p = 0.55 + (this.speed(this.mine) - this.speed(this.foe)) / Math.max(1, this.speed(this.foe)) * 0.5 + this.runTries * 0.12;
        if (C.legend ? Math.random() < 0.3 : Math.random() < p) { Sound.sfx('run'); await this.say('You disconnected safely!'); return 'run'; }
        await this.say("Couldn't disconnect!");
      }
      if (act.type === 'switch') await this.switchTo(act.idx, false);
      if (act.type === 'item') { const r = await this.useItem(act); if (r === 'caught' || r === 'run') return r; }
      const fm = this.foeMove();
      const turn = act.type === 'move'
        ? ((MOVES[act.move].prio || this.speed(this.mine) > this.speed(this.foe) || (this.speed(this.mine) === this.speed(this.foe) && Math.random() < 0.5))
          ? [[this.mine, this.foe, act.move, true], [this.foe, this.mine, fm, false]]
          : [[this.foe, this.mine, fm, false], [this.mine, this.foe, act.move, true]])
        : [[this.foe, this.mine, fm, false]];
      let broke = false;
      for (const [u, t, m, mine] of turn) {
        await this.doMove(u, t, m, mine);
        const r = await this.checkFaints();
        if (r === 'cont') { broke = true; break; }
        if (r) return r;
      }
      if (!broke) {
        await this.endRound();
        const r = await this.checkFaints();
        if (r && r !== 'cont') return r;
      }
    }
  }

  async chooseAction() {
    const S = G.state;
    for (;;) {
      this.dlg.show(`What will ${sp(this.mine.id).name} do?`);
      const i = await menu(this, { items: ['FIGHT', 'BAG', 'TEAM', 'RUN'], cols: 2, colW: 84, x: 288, y: 238, w: 186, h: 76, rowH: 28, cancel: false, size: 20 });
      if (i === 0) { const mv = await this.fightMenu(); if (mv) return { type: 'move', move: mv }; }
      if (i === 1) { const r = await this.bagMenu(); if (r) return r; }
      if (i === 2) {
        const t = await teamScreen(this, { title: 'Switch to which Mythcode?' });
        if (t >= 0) {
          const c = S.team[t];
          if (c === this.mine) await this.say(`${sp(c.id).name} is already battling!`);
          else if (c.hp <= 0) await this.say(`${sp(c.id).name}'s signal is lost. It can't fight.`);
          else return { type: 'switch', idx: t };
        }
      }
      if (i === 3) return { type: 'run' };
    }
  }
  async fightMenu() {
    const m = this.mine, info = this.add.container(0, 0).setDepth(1001);
    this.dlg.t.setText('');
    info.add(panel(this, 312, 238, 162, 76));
    const tT = txt(this, 324, 244, '', { size: 18 }), tP = txt(this, 324, 264, '', { size: 16, color: COL.dim }), tE = txt(this, 324, 284, '', { size: 16 });
    info.add([tT, tP, tE]);
    const i = await menu(this, {
      items: m.moves.map(id => ({ label: MOVES[id].name, color: TYPE_COLOR[MOVES[id].type || 'None'] })),
      cols: 2, colW: 146, x: 6, y: 238, w: 302, h: 76, rowH: 28, size: m.moves.some(id => MOVES[id].name.length > 12) ? 15 : 18, start: Math.max(0, m.moves.indexOf(m.lastMove)),
      onMove: k => {
        const mv = MOVES[m.moves[k]];
        tT.setText((mv.type || 'Neutral').toUpperCase()).setColor(TYPE_COLOR[mv.type || 'None']);
        tP.setText(mv.pow ? `Power ${mv.pow} · ${mv.acc}%` : mv.acc ? `Status · ${mv.acc}%` : 'Status move');
        const e = mv.pow ? effectiveness(mv.type, sp(this.foe.id).types) : 1;
        tE.setText(!mv.pow ? statusText(mv) : e > 2 ? 'Devastating!' : e > 1 ? 'Super effective' : e < 0.5 ? 'Barely works' : e < 1 ? 'Not very effective' : 'Normal damage')
          .setColor(!mv.pow ? COL.dim : e > 1 ? '#7dff8a' : e < 1 ? '#ff8f8f' : COL.dim);
      },
    });
    info.destroy();
    if (i < 0) return null;
    m.lastMove = m.moves[i];
    return m.moves[i];
  }
  async bagMenu() {
    const S = G.state, C = this.cfg;
    const k = await bagPicker(this, { pockets: ['core', 'med', 'battle', 'script'] });
    if (!k) return null;
    const it = ITEMS[k];
    if (it.cat === 'script') { const why = scriptProblem(k, this.mine); if (why) { await this.say(why); return null; } return { type: 'move', move: k }; }
    if (it.catch) {
      if (C.kind === 'boss') { await this.say(C.noBind || "The Guardian's loop repels the Core! You can't bind it while it rages."); return null; }
      if (C.kind !== 'wild') { await this.say("You can't bind another Netwalker's Mythcode!"); return null; }
      if (this.foe.echo) { await this.say("It's an Echo, just a corrupted copy. There's nothing real to bind!"); return null; }
      return { type: 'item', item: k };
    }
    if (it.escape) {
      if (C.kind !== 'wild' || C.legend) { await this.say("The Escape Key can't break out of this battle!"); return null; }
      return { type: 'item', item: k };
    }
    if (it.boost) return { type: 'item', item: k };
    const t = await teamScreen(this, { title: `Use ${it.name} on which Mythcode?` });
    if (t < 0) return null;
    const why = itemProblem(k, S.team[t]);
    if (why) { await this.say(why); return null; }
    return { type: 'item', item: k, target: t };
  }
  async useItem(a) {
    const S = G.state, it = ITEMS[a.item]; S.bag[a.item]--;
    if (it.catch) return this.throwCore(a.item);
    if (it.escape) { Sound.sfx('run'); await this.say('You used the Escape Key and disconnected instantly!'); return 'run'; }
    if (it.boost) {
      await this.say(`You used the ${it.name} on ${sp(this.mine.id).name}!`, { auto: 500 });
      await this.applyStages(this.mine, { [it.boost]: 2 }, true);
      return 'ok';
    }
    const c = S.team[a.target];
    await this.say(applyItem(a.item, c));
    if (c === this.mine) { Sound.sfx('heal'); await this.animHp(c); this.drawMyBox(); }
    else Sound.sfx('heal');
    return 'ok';
  }
  async throwCore(k) {
    const S = G.state, f = this.foe, s = sp(f.id);
    await this.say(`You threw a ${ITEMS[k].name}!`, { auto: 350 });
    const core = this.add.image(ME.x + 20, ME.y - 70, 'core').setScale(2.4).setDepth(40);
    Sound.sfx('throw');
    await new Promise(r => this.tweens.addCounter({ from: 0, to: 1, duration: 600, onComplete: r, onUpdate: tw => {
      const t = tw.getValue(); core.x = Phaser.Math.Linear(ME.x + 20, FOE.x, t); core.y = Phaser.Math.Linear(ME.y - 70, FOE.y - 60, t) - Math.sin(t * Math.PI) * 90; core.angle = t * 720;
    } }));
    this.cameras.main.flash(160, 94, 242, 214);
    this.burst(this.foeSpr, 'Code', 10);
    await tween(this, { targets: this.foeSpr, scale: 0, alpha: 0.2, duration: 280 });
    await tween(this, { targets: core, y: FOE.y - 12, duration: 400, ease: 'Bounce.out' });
    const hpF = f.hp / stats(f).hp;
    const p = Phaser.Math.Clamp((1 - 0.7 * hpF) * s.catch * ITEMS[k].catch * (passiveOf(this.mine) === 'lure' ? 1.25 : 1), 0.02, 0.97), q = Math.pow(p, 1 / 3);
    let w = 0; while (w < 3 && (DEV.sureCatch || ITEMS[k].sure || Math.random() < q)) w++;
    for (let i = 0; i < w; i++) {
      await wait(this, 380); Sound.sfx('shake');
      await tween(this, { targets: core, angle: -28, duration: 90, yoyo: true });
      await tween(this, { targets: core, angle: 28, duration: 90, yoyo: true });
    }
    await wait(this, 450);
    if (w === 3) {
      Sound.sfx('caught'); this.burst(core, 'Pulse', 18); core.setAlpha(0.8);
      const first = !S.caught[f.id];
      await this.say(`Bound! ${s.name} is now part of your collection!`);
      S.caught[f.id] = true; S.seen[f.id] = true; delete f.boost; if (f.gl) { S.glitched = S.glitched || {}; S.glitched[f.id] = true; }
      if (first) await this.say(`${s.name}'s data was added to the Codex.`);
      if (S.team.length < 6) S.team.push(f);
      else { f.hp = stats(f).hp; S.cloud.push(f); await this.say(`Your team is full, so ${s.name} was sent to the Cloud.`); }
      return 'caught';
    }
    core.destroy(); Sound.sfx('free');
    this.foeSpr.setScale(this.foeScale).setAlpha(1);
    this.burst(this.foeSpr, 'Virus', 10);
    await this.say(['Argh! It broke free!', 'Almost had it!', 'So close! The Core cracked open!', 'It shook loose at the last second!'][w]);
    return 'ok';
  }
  foeMove(f = this.foe, foeT = this.mine) {
    const ms = f.moves;
    if (this.cfg.kind === 'wild' && !this.cfg.legend) return Phaser.Utils.Array.GetRandom(ms);
    const tgt = sp(foeT.id).types, st = this.st(f), mx = stats(f).hp;
    const score = id => {
      const m = MOVES[id];
      if (m.pow) return m.pow * effectiveness(m.type, tgt) * (m.type && sp(f.id).types.includes(m.type) ? 1.5 : 1) * m.acc / 100;
      if (m.heal) return f.hp < mx * 0.45 ? 90 : 0;
      if (m.st) return canInflict(foeT, m.st) ? 55 : 0;
      if (m.self) return Object.keys(m.self).some(k => st[k] < 2) ? 40 : 0;
      if (m.foe) return 30;
      return 10;
    };
    if (Math.random() < 0.2) return Phaser.Utils.Array.GetRandom(ms);
    return ms.slice().sort((a, b) => score(b) - score(a))[0];
  }
  async doMove(u, t, id, mine) {
    const un = this.label(u, mine), us = this.sprOf(u, mine), ts = this.sprOf(t, !mine);
    if (u.status === 'dorm') {
      if (--u.stt > 0) { this.statusFx(us, 'dorm'); await this.say(`${un} is dormant... Zzz.`, { auto: 750 }); return; }
      cure(u); this.boxes(); await this.say(`${un} woke up!`, { auto: 700 });
    }
    if (u.status === 'jam' && Math.random() < 0.25) { this.statusFx(us, 'jam'); Sound.sfx('weakhit'); await this.say(`${un} is jammed! It can't move!`, { auto: 800 }); return; }
    if (u.status === 'virus' && u.moves.length > 1 && Math.random() < 0.4) {
      id = Phaser.Utils.Array.GetRandom(u.moves.filter(x => x !== id));
      this.statusFx(us, 'virus'); await this.say(`${un} is corrupted! It ignored orders!`, { auto: 800 });
    }
    const m = MOVES[id];
    if (m.script && mine) { spendScript(id); this.cameras.main.flash(160, 125, 255, 138); await this.say(`${un} ran ${m.name}!`, { auto: 450, quiet: true }); }
    else await this.say(`${un} used ${m.name}!`, { auto: 450, quiet: true });
    const acc = Math.min(100, m.acc * (passiveOf(u) === 'keen' ? 1.2 : 1) * (ENV.weather === 'fog' && !sp(u.id).types.includes('Moon') ? 0.9 : 1));
    if (m.acc && u.held !== 'starchart' && Math.random() * 100 >= acc) { Sound.sfx('miss'); await this.say('But it missed!', { auto: 700 }); return; }
    if (m.pow) {
      await this.lunge(us, mine);
      const r = calcDamage(u, t, m, this.st(u), this.st(t));
      Sound.sfx(r.eff > 1 ? 'superhit' : r.eff < 1 ? 'weakhit' : 'hit');
      this.burst(ts, m.type); this.blink(ts);
      if (r.eff > 1 || r.crit) this.cameras.main.shake(220, 0.01);
      if (DEV.ohko && mine) r.dmg = t.hp;
      const lethal = r.dmg >= t.hp && t.hp > 1 && !(DEV.ohko && mine);
      const lastline = lethal && passiveOf(t) === 'lastline' && t.hp >= stats(t).hp;
      const tough = lethal && !lastline && this.owned(t) && friend(t) >= 150 && Math.random() < (friend(t) >= 220 ? 0.2 : 0.1);
      const saved = lethal && !lastline && !tough && t.held === 'failsafe';
      if (lastline || tough || saved) r.dmg = t.hp - 1;
      t.hp = Math.max(0, t.hp - r.dmg);
      await this.animHp(t);
      if (lastline) await this.say(`${this.label(t, !mine)} held on with Last Line!`, { auto: 900 });
      if (tough) { Sound.sfx('up'); await this.say(`${this.label(t, !mine)} toughed it out so you wouldn't worry!`, { auto: 1000 }); }
      if (passiveOf(u) === 'leech' && u.hp > 0 && u.hp < stats(u).hp) { u.hp = Math.min(stats(u).hp, u.hp + Math.max(1, Math.floor(r.dmg / 8))); await this.animHp(u); await this.say(`${un} leeched some HP!`, { auto: 600 }); }
      if (saved) { delete t.held; Sound.sfx('up'); await this.say(`${this.label(t, !mine)} held on with its Failsafe!`, { auto: 900 }); this.boxes(); }
      if (r.crit) await this.say('A critical hit!', { auto: 700 });
      if (r.eff > 2) await this.say("It's devastating!", { auto: 800 });
      else if (r.eff > 1) await this.say("It's super effective!", { auto: 800 });
      else if (r.eff < 1) await this.say("It's not very effective...", { auto: 800 });
      if (m.drain && u.hp > 0) { const h = Math.max(1, Math.floor(r.dmg * m.drain)); u.hp = Math.min(stats(u).hp, u.hp + h); await this.animHp(u); await this.say(`${un} drained some energy!`, { auto: 700 }); }
      if (m.foe && t.hp > 0 && Math.random() < (m.chance || 1)) await this.applyStages(t, m.foe, !mine);
      if (m.st && t.hp > 0 && Math.random() < m.stc * (passiveOf(u) === 'scrambler' ? 2 : 1)) await this.tryInflict(t, m.st, !mine, false);
      if (m.self && u.hp > 0) await this.applyStages(u, m.self, mine);
    } else {
      if (m.st) await this.tryInflict(t, m.st, !mine, true);
      this.burst(us, m.type, 8);
      if (m.self) await this.applyStages(u, m.self, mine);
      if (m.foe) await this.applyStages(t, m.foe, !mine);
      if (m.heal) {
        const mx = stats(u).hp;
        if (u.hp >= mx) await this.say('But its HP is already full!', { auto: 700 });
        else { u.hp = Math.min(mx, u.hp + Math.floor(mx * m.heal)); Sound.sfx('heal'); await this.animHp(u); await this.say(`${un} restored its HP!`, { auto: 700 }); }
      }
    }
  }
  async applyStages(c, ch, mine) {
    const s = this.st(c), spr = this.sprOf(c, mine), name = this.label(c, mine);
    for (const [k, v] of Object.entries(ch)) {
      const nv = Phaser.Math.Clamp(s[k] + v, -4, 4), sn = { atk: 'ATK', def: 'DEF', spd: 'SPD' }[k];
      if (nv === s[k]) { await this.say(`${name}'s ${sn} won't go any ${v > 0 ? 'higher' : 'lower'}!`, { auto: 700 }); continue; }
      s[k] = nv; Sound.sfx(v > 0 ? 'up' : 'down'); this.statFx(spr, v > 0);
      await this.say(`${name}'s ${sn} ${v > 0 ? 'rose' : 'fell'}!`, { auto: 750 });
    }
  }
  async tryInflict(c, st, mine, loud) {
    const S = STATUS[st], name = this.label(c, mine);
    if (!canInflict(c, st)) {
      if (loud) await this.say(c.status === st ? `${name} is already ${S.name}!` : c.status ? 'But it failed!' : `${name} is immune! ${S.immune} types can't be ${S.name}.`, { auto: 900 });
      return;
    }
    inflict(c, st);
    this.statusFx(this.sprOf(c, mine), st); Sound.sfx('down');
    this.boxes();
    await this.say(name + S.got, { auto: 850 });
  }
  statusFx(spr, st) {
    const col = hexN(STATUS[st].color);
    for (let i = 0; i < 12; i++) {
      const x = spr.x - 30 + Math.random() * 60, y = spr.y - 20 - Math.random() * 60;
      const p = this.add.image(x, y, 'px').setTint(col).setScale(st === 'dorm' ? 2 : 1.5).setDepth(30);
      this.tweens.add({ targets: p, y: y - 24, x: x + (st === 'virus' ? (Math.random() - 0.5) * 30 : 0), alpha: 0, duration: 500 + Math.random() * 300, delay: i * 30, onComplete: () => p.destroy() });
    }
  }
  // end of round: heat damage, virus countdown, Regen Cache
  async endRound() {
    for (const [c, mine] of this.actives()) {
      if (!c || c.hp <= 0) continue;
      const n = this.label(c, mine), mx = stats(c).hp, spr = this.sprOf(c, mine);
      if (c.status === 'heat') {
        c.hp = Math.max(0, c.hp - Math.max(1, Math.floor(mx / 12)));
        Sound.sfx('weakhit'); this.statusFx(spr, 'heat'); this.blink(spr);
        await this.animHp(c); await this.say(`${n} is hurt by the heat!`, { auto: 700 });
      }
      if (c.hp > 0 && c.status === 'virus' && --c.stt <= 0) { cure(c); this.boxes(); await this.say(`${n} purged the virus!`, { auto: 750 }); }
      if (c.hp > 0 && c.held && ITEMS[c.held].regen && c.hp < mx) {
        c.hp = Math.min(mx, c.hp + Math.max(1, Math.floor(mx * ITEMS[c.held].regen)));
        Sound.sfx('heal'); await this.animHp(c); await this.say(`${n} restored a little HP with its ${ITEMS[c.held].name}.`, { auto: 700 });
      }
      const p = passiveOf(c), Wd = WEATHER[ENV.weather] || {}, types = sp(c.id).types;
      const heal = async (f, msg) => { if (c.hp <= 0 || c.hp >= mx) return; c.hp = Math.min(mx, c.hp + Math.max(1, Math.floor(mx * f))); Sound.sfx('heal'); await this.animHp(c); await this.say(msg, { auto: 650 }); };
      if (p === 'regrowth') await heal(1 / 16, `${n} regrew a little HP.`);
      if (p === 'eternal' && c.hp < mx / 2) await heal(1 / 8, `${n}'s Eternal Loop restored its HP!`);
      if (Wd.heal && types.includes(Wd.heal)) await heal(1 / 16, `${n} soaked up the pollen.`);
      if (c.hp > 0 && Wd.chip && !types.some(t => Wd.chip.includes(t)) && p !== 'stormrider') {
        c.hp = Math.max(0, c.hp - Math.max(1, Math.floor(mx / 16))); this.blink(spr); await this.animHp(c);
        await this.say(`${n} is buffeted by the ${Wd.name.toLowerCase()}!`, { auto: 650 });
      }
      if (this.owned(c) && c.hp > 0 && c.status && friend(c) >= 180 && Math.random() < 0.1) { cure(c); this.boxes(); await this.say(`${n} shook off its status so you wouldn't worry!`, { auto: 900 }); }
    }
  }
  async checkFaints() {
    const C = this.cfg, S = G.state;
    let any = false;
    if (this.foe.hp <= 0) {
      any = true; cure(this.foe);
      if (this.aura) { this.tweens.killTweensOf(this.aura); this.tweens.add({ targets: this.aura, alpha: 0, duration: 400 }); }
      await this.faint(this.foeSpr);
      this.drawRoster();
      await this.say(this.foe.echo ? `${this.label(this.foe, false)} shattered into harmless static!` : C.kind === 'wild' ? `The wild ${sp(this.foe.id).name} dissolved into data!` : `${this.label(this.foe, false)} was defeated!`);
      if (this.mine.hp > 0) await this.gainExp(this.foe);
      const next = C.foes.find(f => f.hp > 0);
      if (!next) return this.victory();
      this.foe = next; this.markSeen(next);
      this.foeSpr.setTexture(texOf(next)).setPosition(FOE.x, FOE.y).setAlpha(1).setVisible(true).setScale(0);
      Sound.sfx('throw');
      await tween(this, { targets: this.foeSpr, scale: this.foeScale, duration: 350, ease: 'Back.out' });
      this.drawFoeBox();
      await this.say(`${TRAINERS[C.trainer].name} deployed ${cname(next)}!`);
      await this.entry(next, false);
    }
    if (this.mine.hp <= 0) {
      any = true; cure(this.mine); addFriend(this.mine, -1); this.drawMyBox();
      await this.faint(this.mySpr);
      await this.say(`${sp(this.mine.id).name}'s signal was lost!`);
      if (!S.team.some(c => c.hp > 0)) { await this.say('You have no Mythcodes left that can fight...'); return 'lose'; }
      let t;
      do { t = await teamScreen(this, { title: 'Send out which Mythcode?', cancel: false, start: Math.max(0, S.team.findIndex(c => c.hp > 0 && !this.onField(c))) }); if (S.team[t].hp <= 0) await this.say("That one's signal is lost!"); } while (S.team[t].hp <= 0);
      await this.switchTo(t, true);
    }
    return any ? 'cont' : null;
  }
  async switchTo(i, forced) {
    const c = G.state.team[i];
    if (!forced) { await this.say(`Come back, ${sp(this.mine.id).name}!`, { auto: 450 }); await tween(this, { targets: this.mySpr, x: -60, duration: 280 }); }
    this.stage.delete(this.mine.uid);
    this.mine = c;
    await this.sendOut(c);
  }
  async sendOut(c) {
    this.mySpr.setTexture(Art.tex(c)).setVisible(true).setAlpha(1).setPosition(ME.x, ME.y).setScale(0);
    this.drawMyBox();
    Sound.sfx('throw');
    this.burst({ x: ME.x, y: ME.y, displayHeight: 80 }, 'Code', 12);
    await tween(this, { targets: this.mySpr, scale: 3, duration: 350, ease: 'Back.out' });
    await this.say(`Go, ${sp(c.id).name}!`, { auto: 450 });
    if (this.used) { this.used.add(c); if (this.foe && this.foe.hp > 0 && this.drawn) await this.entry(c, true); }
    this.drawn = true;
  }
  async gainExp(f) {
    const base = Math.max(1, Math.floor(sp(f.id).exp * f.lvl / 5 * (this.cfg.kind === 'wild' ? 1 : 1.5) * (f.echo ? 1.3 : 1)));
    await this.giveExp(this.mine, base);
    const S = G.state;
    if (S.expShare && has('expshare')) {
      const rest = S.team.filter(c => c !== this.mine && c.hp > 0 && c.lvl < 100);
      if (!rest.length) return;
      const half = Math.max(1, Math.floor(base / 2));
      await this.say(`The EXP Share sent ${half} EXP to each of your other Mythcodes!`, { auto: 900 });
      for (const c of rest) await this.giveExp(c, half);
    }
  }
  async giveExp(m, gain) {
    if (m.lvl >= 100) return;
    if (m.held && ITEMS[m.held].expx) gain = Math.floor(gain * ITEMS[m.held].expx);
    const active = this.onField(m);
    if (active) await this.say(`${sp(m.id).name} gained ${gain} EXP!`, { auto: 700 });
    let left = gain;
    while (left > 0 && m.lvl < 100) {
      const need = expFor(m.lvl + 1) - m.exp, step = Math.min(left, need), from = m.exp;
      m.exp += step; left -= step;
      if (active) await this.animExp(from, m.exp);
      if (m.exp >= expFor(m.lvl + 1)) await this.levelUp(m);
    }
  }
  async levelUp(m) {
    const old = stats(m); m.lvl++; const ns = stats(m); m.hp = Math.min(ns.hp, m.hp + ns.hp - old.hp); addFriend(m, 2);
    Sound.sfx('levelup');
    if (this.onField(m)) { this.boxes(); this.statFx(this.sprOf(m, true), true); }
    await this.say(`${sp(m.id).name} grew to Lv ${m.lvl}!`);
    for (const [l, mv] of sp(m.id).learn) if (l === m.lvl && !m.moves.includes(mv)) await this.learn(m, mv);
  }
  async learn(m, mv) {
    const n = sp(m.id).name, mn = MOVES[mv].name;
    if (m.moves.length < 4) { m.moves.push(mv); Sound.sfx('levelup'); await this.say(`${n} learned ${mn}!`); return; }
    await this.say(`${n} wants to learn ${mn}, but it already knows 4 moves.`);
    this.dlg.show(`Forget a move to make room for ${mn}?`);
    const i = await menu(this, { title: 'Forget which move?', items: [...m.moves.map(id => ({ label: MOVES[id].name, color: TYPE_COLOR[MOVES[id].type || 'None'] })), `Keep old moves`], w: 220, x: W - 226 });
    if (i < 0 || i === 4) { await this.say(`${n} did not learn ${mn}.`); return; }
    const old = MOVES[m.moves[i]].name; m.moves[i] = mv;
    await this.say(`${n} forgot ${old} and learned ${mn}!`);
  }
  async victory() {
    const C = this.cfg, S = G.state;
    Sound.music('none'); Sound.sfx('victory');
    const lucky = S.team.some(c => c.held === 'luckybit') ? 2 : 1;
    if (C.kind === 'wild') { const cr = (6 + this.foe.lvl * 3) * lucky; S.credits += cr; await this.say(`You recovered ${cr} credits from the data.`); }
    else {
      const tr = TRAINERS[C.trainer];
      if (C.kind === 'trainer') { if (!tr.monsters) await this.say(`You defeated ${tr.name}!`); await this.say(tr.win); }
      if (tr.reward) { S.credits += tr.reward * lucky; await this.say(`You earned ${tr.reward * lucky} credits!`); }
    }
    if (lucky > 1 && (C.kind === 'wild' || TRAINERS[C.trainer].reward)) await this.say('The Lucky Bit doubled your earnings!', { auto: 900 });
    for (const c of this.used) if (c.hp > 0) addFriend(c, 1);
    bump('wins'); if (ENV.tod === 'night') bump('nightWins');
    if (C.kind === 'wild') for (const c of S.team) if (passiveOf(c) === 'scavenger' && Math.random() < 0.2) {
      const k = Phaser.Utils.Array.GetRandom(LOOT[C.map] || LOOT.grove); addItem(k);
      await this.say(`${sp(c.id).name} scavenged a ${ITEMS[k].name} from the battle!`, { auto: 1000 });
    }
    await this.evolutions();
    return 'win';
  }
  async evolutions() {
    for (const m of G.state.team) {
      const e = sp(m.id).evo; if (!e || m.hp <= 0) continue;
      if (e.lv && m.lvl >= e.lv) await evolveFx(this, t => this.say(t), m, e.to);
      else if (friendEvoReady(m)) { await this.say(`${sp(m.id).name} trusts you completely...`); await evolveFx(this, t => this.say(t), m, e.to); }
    }
  }
}
const texOf = c => Art.tex(c);
function statusText(m) {
  const parts = [];
  if (m.self) for (const k in m.self) parts.push(`+${k.toUpperCase()}`);
  if (m.foe) for (const k in m.foe) parts.push(`foe -${k.toUpperCase()}`);
  if (m.heal) parts.push('heal 50%');
  if (m.st) parts.push(STATUS[m.st].name);
  return parts.join(' ');
}

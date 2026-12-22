'use strict';
// tiles you can't walk through: walls, water, props (* + !) and building footprints (@)
const SOLID_TILES = '#~*+!@';
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

// ---------- Overlay scene for world dialogs, menus, banners ----------
class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }
  create() {
    this.dlg = new Dialog(this); this.bars = [];
    this.hud = this.add.container(0, 0).setDepth(800).setVisible(false);
    this.hudBg = this.add.rectangle(4, 4, 150, 20, 0x140f22, 0.7).setOrigin(0); this.hudT = txt(this, 10, 5, '', { size: 16 });
    this.hud.add([this.hudBg, this.hudT]);
  }
  setHud(s) { this.hud.setVisible(!!s); if (s) { this.hudT.setText(s); this.hudBg.width = this.hudT.width + 14; } }
  banner(name, ms = 1600) {
    const c = this.add.container(0, -40).setDepth(950);
    const t = txt(this, W / 2, 12, name, { size: 20, ox: 0.5 });
    c.add(panel(this, W / 2 - t.width / 2 - 18, 4, t.width + 36, 32)); c.add(t);
    // drop below the clock HUD so the two never overlap
    this.tweens.add({ targets: c, y: this.hud.visible ? 22 : 4, duration: 300, ease: 'Back.out', hold: ms, yoyo: true, onComplete: () => c.destroy() });
  }
  async transition() {
    const cols = [0x5ef2d6, 0xff5fa2, 0x140f22];
    for (let i = 0; i < 10; i++) {
      const left = i % 2 === 0, r = this.add.rectangle(left ? -W : W, i * 32, W, 32, cols[i % 3]).setOrigin(0).setDepth(2000);
      this.bars.push(r);
      this.tweens.add({ targets: r, x: 0, duration: 260, delay: i * 30, ease: 'Quad.out' });
      this.time.delayedCall(320 + i * 30, () => r.setFillStyle(0x140f22));
    }
    await wait(this, 700);
  }
  clearTransition() { this.bars.forEach(b => b.destroy()); this.bars = []; }
  // scrolling end credits; '@id' lines show a creature. Z or X skips.
  async credits(lines) {
    const bg = this.add.rectangle(0, 0, W, H, 0x0e0a1a).setOrigin(0).setDepth(3000).setAlpha(0);
    await tween(this, { targets: bg, alpha: 1, duration: 900 });
    const c = this.add.container(0, 0).setDepth(3001);
    let y = H + 10;
    for (const l of lines) {
      if (l[0] === '@') { c.add(this.add.image(W / 2, y, 'cr_' + l.slice(1)).setOrigin(0.5, 0).setScale(2)); y += 72; continue; }
      const big = l && l === l.toUpperCase();
      if (l) c.add(txt(this, W / 2, y, l, { size: big ? 24 : 18, color: big ? COL.cyan : COL.text, ox: 0.5 }));
      y += l ? (big ? 32 : 24) : 14;
    }
    let done = false;
    const tw = this.tweens.add({ targets: c, y: -(y - H / 2 + 20), duration: y * 13, onComplete: () => { done = true; } });
    Input.clear();
    await until(this, () => { if (done) return true; if (Input.take('a') || Input.take('b')) { tw.stop(); return true; } });
    c.destroy();
    const end = txt(this, W / 2, H / 2 - 16, 'THE END', { size: 36, color: COL.pink, ox: 0.5 }).setDepth(3002).setAlpha(0);
    await tween(this, { targets: end, alpha: 1, duration: 800 });
    await wait(this, 1800);
    await tween(this, { targets: [end, bg], alpha: 0, duration: 800 });
    end.destroy(); bg.destroy(); Input.clear();
  }
}

// ---------- Overworld ----------
class WorldScene extends Phaser.Scene {
  constructor() { super('World'); }
  create() {
    this.ui = this.scene.get('UI');
    this.objs = []; this.npcs = []; this.busy = false; this.moving = false; this.bumpAt = 0;
    const S = G.state;
    Art.buildPlayer(this);
    this.tint = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setScrollFactor(0).setDepth(90000);
    this.fogLayer = this.add.rectangle(0, 0, W, H, 0xd8d8e8, 0).setOrigin(0).setScrollFactor(0).setDepth(89999);
    [S.x, S.y] = this.safeSpot(S.map, S.x, S.y);
    this.enter(S.map, S.x, S.y, S.dir);
    this.time.addEvent({ delay: 180, loop: true, callback: () => this.sparkle() });
    // animated tiles: water, lava, screens and lamps cycle through three baked frames
    this.time.addEvent({ delay: 420, loop: true, callback: () => { this.mapTick = ((this.mapTick || 0) + 1) % 4; if (this.mapImg && this.mapImg.active) this.mapImg.setTexture(this.mapFr[[0, 1, 2, 1][this.mapTick]]); } });
    this.time.addEvent({ delay: 60, loop: true, callback: () => { if (this.wx !== 'clear' && !this.M.indoor) { const v = this.cameras.main.worldView; weatherParticle(this, this.wx, v.x, v.y, v.width, v.height, 89990); } } });
    this.time.addEvent({ delay: 7000, loop: true, callback: () => this.partnerMood() });
    this.cameras.main.fadeIn(300);
    if (S.team.length && !S.name) { this.busy = true; this.time.delayedCall(600, () => this.lock(async () => { await this.talk(["VESNA: Oh! Forgive an old program, but... I don't think I ever asked your name."]); await this.profile(true); })); }
    if (!S.team.length) { this.busy = true; this.time.delayedCall(500, () => this.lock(() => this.intro())); }
  }
  get dlg() { return this.ui.dlg; }

  enter(id, x, y, dir) {
    this.objs.forEach(o => o.destroy()); this.objs = []; this.npcs = [];
    const S = G.state, M = MAPS[id];
    this.M = M; S.map = id; S.x = x; S.y = y; if (dir) S.dir = dir;
    this.mw = M.rows[0].length; this.mh = M.rows.length;
    this.mapFr = Art.mapFrames(this, id); this.mapImg = this.add.image(0, 0, this.mapFr[0]).setOrigin(0).setDepth(-10); this.objs.push(this.mapImg);
    M.rows.forEach((row, ty) => [...row].forEach((ch, tx) => {
      if (M.objs[ch]) this.spawn(M.objs[ch], tx, ty);
      if (ch === '%' && S.flags[this.sealKey(tx, ty)]) this.objs.push(this.add.image(tx * 16, ty * 16, 'ground_' + M.theme).setOrigin(0).setDepth(-9));
    }));
    this.hidden = [];
    for (const d of SPOTS[id] || []) this.spawnSpot(d);
    for (const d of M.deco || []) this.objs.push(this.add.image(d.x * 16, d.y * 16, d.key).setOrigin(0.5, 1).setDepth(d.y * 16));
    if (id === 'home') spawnDecor(this);
    syncScripts(); spawnSnips(this);
    S.visited = S.visited || {}; S.visited[id] = true;
    this.spawnRoamers();
    this.player = this.add.image(0, 0, 'p_player_down_0').setOrigin(0.5, 1);
    this.objs.push(this.player);
    this.partner = this.add.image(0, 0, 'px').setOrigin(0.5, 1).setVisible(false); this.objs.push(this.partner);
    this.placePlayer();
    this.placePartner();
    this.wx = weatherOf(id);
    const cam = this.cameras.main;
    const bw = Math.max(this.mw * 16, W), bh = Math.max(this.mh * 16, H);
    cam.setBounds(-(bw - this.mw * 16) / 2, -(bh - this.mh * 16) / 2, bw, bh); cam.startFollow(this.player, true, 1, 1); cam.setRoundPixels(true);
    Sound.music(id === 'home' && S.homeMusic ? S.homeMusic : M.music);
    if (this.ui.dlg) this.ui.banner(this.wx && this.wx !== 'clear' ? `${M.name} · ${WEATHER[this.wx].name}` : M.name);
    this.envTick(true);
  }
  // ---------- Phase 5: clock, tint, weather, partner, spots ----------
  envTick(force) {
    const S = G.state, env = MAP_ENV[S.map] || {}, tod = timeOfDay(), m = minuteOfDay();
    // smooth tint between key times
    const keys = [[0, 0x10104a, 0.45], [300, 0x10104a, 0.45], [390, 0xffc890, 0.12], [450, 0, 0], [1060, 0, 0], [1140, 0xff6a3c, 0.18], [1200, 0x10104a, 0.45], [1440, 0x10104a, 0.45]];
    let i = 0; while (i < keys.length - 2 && m >= keys[i + 1][0]) i++;
    const [a0, c0, al0] = keys[i], [a1, c1, al1] = keys[i + 1], t = (m - a0) / Math.max(1, a1 - a0);
    const col = c0 && c1 ? lerpCol(c0, c1, t) : c0 || c1, al = al0 + (al1 - al0) * t;
    this.tint.setFillStyle(col, env.indoor ? 0 : al);
    this.fogLayer.setFillStyle(0xd8d8e8, this.wx === 'fog' && !env.indoor ? 0.22 : this.wx === 'heat' && !env.indoor ? 0.06 : 0);
    if (this.wx === 'heat') this.fogLayer.setFillStyle(0xff8a3c, env.indoor ? 0 : 0.07);
    const w = weatherOf(S.map);
    if (w !== this.wx) { this.wx = w; if (!env.indoor) this.ui.banner(w === 'clear' ? 'The weather cleared.' : `${WEATHER[w].name} rolls in.`, 1400); }
    if (!this.busy && G.state.team.length) this.announce(checkAchievements());
    this.ui.setHud(`${clockStr()} ${tod === 'night' ? 'NIGHT' : tod.toUpperCase()}${!env.indoor && this.wx !== 'clear' ? ' · ' + WEATHER[this.wx].name : ''}`);
  }
  placePartner() {
    const S = G.state, c = S.team[0];
    if (!c) { this.partner.setVisible(false); return; }
    if (S.riding && !(c.hp > 0 && rideOf(c) && has('harness') && !(MAP_ENV[S.map] || {}).indoor)) S.riding = false;
    if (S.riding) { this.pt = { x: S.x, y: S.y }; this.partnerId = Art.tex(c, 'm'); this.partner.setTexture(this.partnerId).setVisible(true).setScale(1.35).setPosition(S.x * 16 + 8, S.y * 16 + 16).setDepth(S.y * 16 + 16).setFlipX(S.dir === 'right'); return; }
    this.partner.setScale(1);
    const [dx, dy] = DIRS[S.dir]; let px = S.x - dx, py = S.y - dy;
    if (this.solid(px, py) || this.tileAt(px, py) === 'w' || this.tileAt(px, py) === '^' || /[0-9]/.test(this.tileAt(px, py))) { px = S.x; py = S.y; }
    this.pt = { x: px, y: py }; this.partnerId = Art.tex(c, 'm');
    this.partner.setTexture(Art.tex(c, 'm')).setVisible(true).setPosition(px * 16 + 8, py * 16 + 16).setDepth(py * 16 + 16).setFlipX(S.dir === 'right');
  }
  partnerAt(x, y) { return !G.state.riding && G.state.team.length && this.pt && this.pt.x === x && this.pt.y === y && !(x === G.state.x && y === G.state.y); }
  movePartner(ox, oy, d) {
    if (!G.state.team.length || G.state.riding) return;
    const c = G.state.team[0];
    if (this.partnerId !== Art.tex(c, 'm')) { this.partnerId = Art.tex(c, 'm'); this.partner.setTexture(this.partnerId); }
    const fx = ox - this.pt.x;
    if (fx) this.partner.setFlipX(fx > 0);
    this.pt = { x: ox, y: oy };
    this.tweens.add({ targets: this.partner, x: ox * 16 + 8, y: oy * 16 + 16, duration: 150, onUpdate: () => this.partner.setDepth(this.partner.y) });
    this.tweens.add({ targets: this.partner, scaleY: 0.9, duration: 75, yoyo: true });
  }
  emote(kind, target = this.partner) {
    if (!target || !target.visible) return;
    const e = this.add.image(target.x, target.y - target.displayHeight - 2, 'emo_' + kind).setOrigin(0.5, 1).setDepth(99000).setScale(0);
    this.tweens.add({ targets: e, scale: 1, duration: 160, ease: 'Back.out' });
    this.time.delayedCall(1300, () => this.tweens.add({ targets: e, alpha: 0, y: e.y - 4, duration: 250, onComplete: () => e.destroy() }));
  }
  // the partner reacts to its surroundings now and then
  partnerMood() {
    const S = G.state, c = S.team[0];
    if (this.busy || !c || !this.partner.visible) return;
    const near = d => Math.abs(d.x - S.x) + Math.abs(d.y - S.y) <= 4;
    const usable = (SPOTS[S.map] || []).find(d => near(d) && !S.flags[d.id] && (d.kind === 'hidden' ? teamPassive('keen') : SPOT_NEED[d.kind] && teamPassive(SPOT_NEED[d.kind])));
    if (usable) { this.emote('bang'); return; }
    if (Math.random() < 0.5) return;
    const night = isNight();
    this.emote(c.hp < stats(c).hp / 3 ? 'dots' : night && passiveOf(c) !== 'nightowl' && Math.random() < 0.5 ? 'zz' : hearts(c) >= 4 ? 'heart' : hearts(c) >= 2 ? 'note' : 'q');
  }
  spawnSpot(d) {
    const S = G.state;
    if (d.kind === 'hidden') {
      if (S.flags[d.id]) return;
      this.hidden.push(d);
      if (teamPassive('keen')) { const g = this.add.image(d.x * 16 + 8, d.y * 16 + 8, 'px').setTint(0xffe14d).setDepth(d.y * 16 + 1); this.objs.push(g); d.glint = g; this.tweens.add({ targets: g, alpha: 0.1, scale: 2, yoyo: true, repeat: -1, duration: 500 }); }
      return;
    }
    const on = d.kind === 'seed' ? S.flags[d.id] === dayNum() : !!S.flags[d.id];
    const spr = this.add.image(d.x * 16 + 8, d.y * 16 + 16, `spot_${d.kind}${on ? '_on' : ''}`).setOrigin(0.5, 1).setDepth(d.y * 16 + 16);
    this.objs.push(spr);
    this.npcs.push({ def: Object.assign({}, d, { spot: d.kind, kind: 'spot' }), x: d.x, y: d.y, spr });
  }
  async useSpot(n) {
    const S = G.state, d = n.def, need = SPOT_NEED[d.spot], u = teamPassive(need), T = SPOT_TEXT[d.spot];
    if (d.spot === 'glyph') {
      if (!u) { await this.talk([T.locked]); return; }
      const log = LOGS[S.map];
      await this.talk([`${sp(u.id).name} traces the glyphs with its Decoder...`]);
      if (!S.flags[d.id]) { S.flags[d.id] = true; S.logs[S.map] = true; if (logCount() >= 3) S.flags.logs3 = true; n.spr.setTexture('spot_glyph_on'); Sound.sfx('evolve'); this.cameras.main.flash(300, 94, 242, 214); }
      await this.talk([`ARCHITECT ${log[0]}`, ...log.slice(1)]);
      if (S.flags.logs3 && logCount() === 3 && !S.flags.logsMsg) { S.flags.logsMsg = true; await this.talk(['You have read 3 Architect logs. The Explorer outfit is now available in the NETWALKER menu.']); }
      saveGame(); return;
    }
    if (d.spot === 'seed') {
      if (S.flags[d.id] === dayNum()) { await this.talk([T.used]); return; }
      if (!u) { await this.talk([T.locked]); return; }
      const nb = 1 + Math.floor(Math.random() * 2), cake = Math.random() < 0.15;
      S.flags[d.id] = dayNum(); addItem('databerry', nb); if (cake) addItem('bytecake');
      n.spr.setTexture('spot_seed_on'); Sound.sfx('heal');
      await this.talk([`${sp(u.id).name} coaxes the seed bed into bloom!`, `You harvested ${nb} Data Berr${nb > 1 ? 'ies' : 'y'}${cake ? ' and a Byte Cake' : ''}!`]);
      saveGame(); return;
    }
    if (S.flags[d.id]) { await this.talk([T.used]); return; }
    if (!u) { await this.talk([T.locked]); return; }
    S.flags[d.id] = true; addItem(d.item, d.n || 1);
    n.spr.setTexture(`spot_${d.spot}_on`); Sound.sfx('caught');
    const verb = d.spot === 'terminal' ? `${sp(u.id).name} sends a jolt into the terminal. It flickers to life, and its cache drawer slides open.` : `${sp(u.id).name} breathes on the cold brazier. As it blazes up, a hidden cache melts open.`;
    await this.talk([verb, `You found ${(d.n || 1) > 1 ? d.n + ' x ' : 'a '}${ITEMS[d.item].name}!`]);
    saveGame();
  }
  async pickHidden(d) {
    const S = G.state; S.flags[d.id] = true; this.hidden.splice(this.hidden.indexOf(d), 1);
    addItem(d.item, d.n || 1); Sound.sfx('caught');
    await this.talk([`You searched the ground... and found ${(d.n || 1) > 1 ? d.n + ' x ' : 'a '}${ITEMS[d.item].name}!`]);
    if (d.glint) d.glint.destroy();
    saveGame();
  }
  // ---------- care ----------
  async care() {
    const S = G.state, c = S.team[0], n = sp(c.id).name;
    for (;;) {
      this.dlg.show(`${n} looks up at you. ${['It seems wary of you.', 'It seems to be warming up to you.', 'It seems to like you.', 'It seems really happy with you.', 'It adores you!', 'It would follow you anywhere.'][hearts(c)]}`);
      const i = await menu(this.ui, { items: ['PET', 'FEED', 'CHAT', 'BACK'], w: 110, x: W - 116, y: 8 });
      if (i < 0 || i === 3) break;
      if (i === 0) {
        if (S.clock - (c.petAt ?? -999) < 60) { this.emote('note'); await this.dlg.say(`${n} enjoyed that, but it's ready for a little break.`); continue; }
        c.petAt = S.clock; addFriend(c, 3); Sound.sfx('heal'); this.emote('heart');
        this.tweens.add({ targets: this.partner, y: this.partner.y - 4, yoyo: true, repeat: 1, duration: 120 });
        await this.dlg.say(`You pet ${n}. It leans into your hand happily.`);
      }
      if (i === 1) {
        const k = await bagPicker(this.ui, { pockets: ['care'], title: 'Feed' });
        if (!k) continue;
        const why = itemProblem(k, c); if (why) { Sound.sfx('bump'); await this.dlg.say(why); continue; }
        S.bag[k]--; Sound.sfx('heal'); this.emote('heart');
        await this.dlg.say(applyItem(k, c));
      }
      if (i === 2) await this.dlg.say(this.chatLine(c));
    }
    saveGame(); this.dlg.hide();
  }
  chatLine(c) {
    const S = G.state, n = sp(c.id).name, e = sp(c.id).evo, M = this.M, p = passiveOf(c), L = [];
    if (e && e.fr && friend(c) >= e.fr) L.push(`${n} looks restless, like it's waiting for something. Maybe something will happen after a battle${e.time ? ' in the ' + (e.time === 'night' ? 'night' : 'daytime') : e.wx ? ' in stormy weather' : ''}...`);
    if (c.hp < stats(c).hp / 3) L.push(`${n} is exhausted. It could use a Restore Terminal.`);
    if (isNight()) L.push(p === 'nightowl' ? `${n}'s eyes glow in the dark. It loves the night!` : `${n} yawns. It's getting late.`);
    if (this.wx === 'rain') L.push(`${n} shakes data-rain off its head.`);
    if (this.wx === 'snow') L.push(`${n} tries to catch snowflakes.`);
    if (this.wx === 'fog') L.push(`${n} stays close to you in the fog.`);
    if (this.wx === 'static') L.push(`${n}'s code crackles with static.`);
    if (this.wx === 'heat') L.push(`${n} is panting in the heat.`);
    if (S.map === 'kernel') L.push(`${n} keeps glancing at the dark. Something down here makes it uneasy.`);
    if (S.map === 'archive') L.push(`${n} sniffs the old books curiously.`);
    if (PASSIVES[p] && PASSIVES[p].field) L.push(`${n} seems eager to help. (${PASSIVES[p].name}: ${PASSIVES[p].field})`);
    L.push(hearts(c) >= 4 ? `${n} bumps its head against you affectionately.` : hearts(c) >= 2 ? `${n} hums a happy little tune.` : `${n} watches you carefully.`);
    return Phaser.Utils.Array.GetRandom(L);
  }
  spawn(def, tx, ty) {
    const S = G.state; let x = tx, y = ty, spr;
    if (def.unlock && !S.flags[def.unlock]) return;
    if (def.kind === 'trainer' && S.flags[def.id]) { if (def.vanish) return; if (def.after) { x = def.after.x; y = def.after.y; } }
    if (def.kind === 'guardian' && S.caught[def.id]) return;
    if (def.kind === 'quest' && S.flags[def.id] && def.leave) return;
    if (def.kind === 'cache' && S.flags[def.id]) return;
    if (def.kind === 'story' && STORY[def.id] && STORY[def.id].hide && STORY[def.id].hide(S)) return;
    if (def.kind === 'cache') {
      spr = this.add.image(x * 16 + 8, y * 16 + 16, 'cache').setOrigin(0.5, 1);
      this.tweens.add({ targets: spr, y: '-=2', yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    } else if (['heal', 'cloud', 'bed', 'splicer', 'gift', 'trophies', 'sign'].includes(def.kind)) spr = this.add.image(x * 16 + 8, y * 16 + 16, def.kind === 'sign' && def.holo ? 'sign_holo' : def.kind).setOrigin(0.5, 1);
    else if (def.img) spr = this.add.image(x * 16 + 8, y * 16 + 16, def.img).setOrigin(0.5, 1);
    else if (def.mon === 'shard') {
      spr = this.add.image(x * 16 + 8, y * 16 + 14, 'core').setOrigin(0.5, 1).setTint(def.tint ?? 0x9fe8ff);
      this.tweens.add({ targets: spr, y: '-=3', alpha: 0.6, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.inOut' });
    } else if (def.mon === 'pylon' || def.mon === 'vault') {
      spr = this.add.image(x * 16 + 8, y * 16 + 16, def.mon).setOrigin(0.5, 1);
      if (def.mon === 'pylon' && S.flags[def.id]) spr.setTint(0x5ef2d6);
    } else if (def.mon) {
      const big = def.mon === 'sphinxcode' || def.mon === 'hollowmaw' || def.mon === 'janusgate';
      spr = this.add.image(x * 16 + 8, y * 16 + 16, Art.tex({ id: def.mon, var: def.var }, big ? undefined : 'm')).setOrigin(0.5, 1);
      if (def.mon === 'sphinxcode') spr.setScale(0.5);
      if (def.mon === 'janusgate') { spr.setScale(0.75); const gl = this.add.ellipse(x * 16 + 8, y * 16 + 2, 50, 56, 0xffd34d, 0.16); this.objs.push(gl); this.tweens.add({ targets: gl, scale: 1.2, alpha: 0.04, yoyo: true, repeat: -1, duration: 1300 }); }
      if (def.mon === 'hollowmaw') { spr.setScale(0.9); const gl = this.add.ellipse(x * 16 + 8, y * 16, 60, 60, 0xff2a5a, 0.18); this.objs.push(gl); this.tweens.add({ targets: gl, scale: 1.3, alpha: 0.05, yoyo: true, repeat: -1, duration: 1100 }); }
      this.tweens.add({ targets: spr, y: '-=2', yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
    } else if (def.kind === 'guardian') {
      const gd = GUARDIANS[def.id], corrupt = gd.echo && !S.flags[gd.flag];
      const glow = this.add.ellipse(x * 16 + 8, y * 16, 44, 44, corrupt ? 0xff4f8b : gd.glow || (def.id === 'hephaestack' ? 0xff7a3c : 0xff5fa2), 0.2); this.objs.push(glow);
      this.tweens.add({ targets: glow, scale: 1.3, alpha: 0.05, yoyo: true, repeat: -1, duration: 900 });
      spr = this.add.image(x * 16 + 8, y * 16 + 16, (corrupt ? 'cre_' : 'cr_') + def.id).setOrigin(0.5, 1);
      this.tweens.add({ targets: spr, y: '-=3', yoyo: true, repeat: -1, duration: 800, ease: 'Sine.inOut' });
      def.glow = glow;
    } else spr = this.add.image(x * 16 + 8, y * 16 + 16, `p_${def.look}_down_0`).setOrigin(0.5, 1);
    if (def.ghost) { spr.setAlpha(0.55).setTint(0x9fe8ff); this.tweens.add({ targets: spr, alpha: 0.3, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.inOut' }); }
    spr.setDepth(y * 16 + 16);
    this.objs.push(spr);
    this.npcs.push({ def, x, y, spr });
  }
  placePlayer() {
    const S = G.state;
    const lift = S.riding ? 6 : 0;
    this.player.setPosition(S.x * 16 + 8, S.y * 16 + 16 - lift).setTexture(`p_player_${S.dir}_0`).setDepth(S.y * 16 + 16.5);
  }
  npcAt(x, y) { return this.npcs.find(n => (n.x === x && n.y === y) || (n.def.kind === 'guardian' && n.y === y && Math.abs(n.x - x) <= 1)); }
  // a saved position that a map revision turned into a wall falls back to the map's respawn point
  safeSpot(id, x, y) {
    const M = MAPS[id], c = M && (M.rows[y] || '')[x];
    if (c !== undefined && !SOLID_TILES.includes(c) && !M.objs[c] && c !== '^' && c !== '%') return [x, y];
    const r = (M && (M.respawn || M.start)) || { x, y }; return [r.x, r.y];
  }
  tileAt(x, y) { return (x < 0 || y < 0 || x >= this.mw || y >= this.mh) ? '#' : this.M.rows[y][x]; }
  solid(x, y) {
    const c = this.tileAt(x, y);
    if (SOLID_TILES.includes(c) || this.npcAt(x, y) || this.roamerAt(x, y)) return true;
    const ab = this.fieldAt(x, y);
    if (ab === 'decrypt') return !G.state.flags[this.sealKey(x, y)];
    if (ab) return !fieldUser(ab);
    return false;
  }
  fieldAt(x, y) { const c = this.tileAt(x, y); return Object.keys(FIELD).find(k => FIELD[k].tile === c) || null; }
  sealKey(x, y) { return `seal_${G.state.map}_${x}_${y}`; }

  async lock(fn) {
    this.busy = true;
    try { await fn(); } catch (e) { console.error(e); }
    this.dlg.hide(); this.busy = false; Input.clear();
  }

  update(time, delta) {
    const S = G.state;
    S.clock += delta / 1000;
    if ((this.envAt = (this.envAt || 0) + delta) > 500) { this.envAt = 0; this.envTick(); }
    if (this.busy || this.moving) return;
    if (Input.take('menu')) { Sound.sfx('select'); this.lock(() => this.startMenu()); return; }
    if (Input.take('dev') && DEV.on && S.team.length) { Sound.sfx('select'); this.lock(() => devMenu(this)); return; }
    if (Input.take('a')) {
      const [dx, dy] = DIRS[S.dir], n = this.npcAt(S.x + dx, S.y + dy);
      if (n) { this.lock(() => this.interact(n)); return; }
      const hid = this.hidden.find(d => d.x === S.x + dx && d.y === S.y + dy);
      if (hid) { this.lock(() => this.pickHidden(hid)); return; }
      const tm = treasureAt(S.map, S.x + dx, S.y + dy, S.x, S.y);
      if (tm) { this.lock(() => digTreasure(this, tm)); return; }
      if (this.partnerAt(S.x + dx, S.y + dy)) { this.lock(() => this.care()); return; }
      const ro = this.roamerAt(S.x + dx, S.y + dy);
      if (ro) { this.lock(() => this.petRoamer(ro)); return; }
      const ab = this.fieldAt(S.x + dx, S.y + dy);
      if (ab && this.solid(S.x + dx, S.y + dy)) { this.lock(() => this.fieldTile(ab, S.x + dx, S.y + dy)); return; }
    }
    Input.take('b');
    const d = Input.dir();
    if (!d) return;
    S.dir = d;
    const [dx, dy] = DIRS[d], nx = S.x + dx, ny = S.y + dy;
    this.player.setTexture(`p_player_${d}_0`);
    if (this.solid(nx, ny)) { if (time > this.bumpAt) { Sound.sfx('bump'); this.bumpAt = time + 350; bumpEgg(this, nx, ny); } return; }
    const ab = this.fieldAt(nx, ny);
    if (ab && ab !== 'decrypt' && this.fieldAt(S.x, S.y) !== ab) { const u = fieldUser(ab); Sound.sfx('warp'); this.ui.banner(`${sp(u.id).name} used ${FIELD[ab].name}!`, 900); }
    this.moving = true;
    const ride = S.riding, dur = ride ? 85 : 150, lift = ride ? 6 : 0;
    if (ride) { this.partner.setFlipX(dx > 0 ? true : dx < 0 ? false : this.partner.flipX); this.tweens.add({ targets: this.partner, x: nx * 16 + 8, y: ny * 16 + 16, duration: dur, onUpdate: () => this.partner.setDepth(this.partner.y) }); this.pt = { x: nx, y: ny }; }
    else this.movePartner(S.x, S.y, d);
    this.player.setTexture(`p_player_${d}_${ride ? 0 : 1}`);
    this.tweens.add({ targets: this.player, x: nx * 16 + 8, y: ny * 16 + 16 - lift, duration: dur,
      onUpdate: () => this.player.setDepth(this.player.y + 0.5 + lift),
      onComplete: () => { S.x = nx; S.y = ny; this.player.setTexture(`p_player_${d}_0`); this.moving = false; this.afterStep(); } });
  }
  afterStep() {
    const S = G.state, ch = this.tileAt(S.x, S.y), lead = S.team[0];
    S.steps = (S.steps || 0) + 1;
    if (S.steps === 10000 && !S.flags.egg_steps) { this.lock(() => stepEgg(this)); return; }
    if (lead && S.steps % 64 === 0) { addFriend(lead, 1); if (S.steps % 128 === 0) S.team.forEach(c => addFriend(c, 1)); }
    if (lead && passiveOf(lead) === 'scavenger' && Math.random() < 1 / 45) {
      const k = Phaser.Utils.Array.GetRandom(LOOT[S.map] || LOOT.grove); addItem(k);
      this.emote('bang'); this.ui.banner(`${sp(lead.id).name} found a ${ITEMS[k].name}!`, 1300); Sound.sfx('buy');
    }
    if (this.M.warps && this.M.warps[ch]) {
      const w = this.M.warps[ch];
      if (w.need && !S.flags[w.need]) { this.lock(() => this.blocked(w)); return; }
      this.lock(() => this.warp(w)); return;
    }
    for (const n of this.npcs) {
      const t = n.def.trig;
      if (t && !S.flags[n.def.id] && S.x >= t[0] && S.x <= t[2] && S.y >= t[1] && S.y <= t[3]) { this.lock(() => this.spotted(n)); return; }
    }
    const lp = lead && passiveOf(lead), encMul = lp === 'intimidate' ? 0.5 : lp === 'lure' ? 2 : 1;
    if (ch === ';' && S.team.length && Math.random() < ENC_RATE[DEV.enc] * encMul) this.lock(() => this.wild());
  }
  async warp(w) {
    Sound.sfx('warp');
    this.cameras.main.fadeOut(220); await wait(this, 240);
    this.enter(w.to, w.x, w.y, w.dir);
    this.cameras.main.fadeIn(260);
    saveGame();
    if (w.to === 'city' && !G.state.flags.cityIntro) { await wait(this, 900); await this.cityIntro(); }
    if (STORY_ENTER[w.to]) { await wait(this, 500); await STORY_ENTER[w.to](this); saveGame(); }
  }
  async blocked(w) {
    const S = G.state, [dx, dy] = DIRS[S.dir];
    await this.talk(w.locked || ['The way is blocked.']);
    S.x -= dx; S.y -= dy; S.dir = OPP[S.dir]; this.placePlayer();
  }
  // a trainer notices you: "!" then they come over and challenge you
  async spotted(n) {
    const S = G.state;
    const b = this.add.image(n.spr.x, n.spr.y - 20, 'bang').setOrigin(0.5, 1).setDepth(9999); this.objs.push(b);
    Sound.sfx('encounter');
    await tween(this, { targets: b, y: b.y - 4, duration: 120, yoyo: true });
    await wait(this, 350); b.destroy();
    const dx = S.x - n.x, dy = S.y - n.y, d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    n.spr.setTexture(`p_${n.def.look}_${d}_0`);
    S.dir = OPP[d]; this.player.setTexture(`p_player_${S.dir}_0`);
    await this.trainer(n, true);
  }
  async cityIntro() {
    const S = G.state; S.flags.cityIntro = true;
    Sound.music('none'); Sound.sfx('encounter');
    this.cameras.main.flash(300, 255, 79, 139); this.cameras.main.shake(400, 0.008);
    await this.talk(['Every screen in Glitch City flickers pink at once.',
      'LOOPBACK: Citizens of Glitch City! Your Mythcodes run on obsolete myths. Slow. Fragile. Mortal.',
      'LOOPBACK: I am offering a free upgrade. Do not resist. Resistance is... deprecated.']);
    this.cameras.main.flash(200, 94, 242, 214);
    Sound.music(this.M.music);
    await this.talk(['The screens snap back to advertisements. People keep walking, but they look nervous.']);
    saveGame();
  }
  sparkle() {
    const cam = this.cameras.main, v = cam.worldView;
    for (let k = 0; k < 2; k++) {
      const x = Math.floor((v.x + Math.random() * v.width) / 16), y = Math.floor((v.y + Math.random() * v.height) / 16), ch = this.tileAt(x, y);
      if (ch !== ';' && ch !== '~') continue;
      const p = this.add.image(x * 16 + Math.random() * 16, y * 16 + Math.random() * 16, 'px').setDepth(y * 16 + 8)
        .setTint(Phaser.Utils.Array.GetRandom(ch === ';' ? [0x5ef2d6, 0xff5fa2, 0xffe14d] : [0x9fe8ff, 0xffffff])).setScale(ch === ';' ? 1 : 0.5);
      this.tweens.add({ targets: p, alpha: 0, y: p.y - 6, duration: 700, onComplete: () => p.destroy() });
    }
  }

  async restPrompt(q, fr = 1) {
    const S = G.state;
    await this.dlg.say(`It's ${clockStr()}. ${q}`, { noWait: true });
    const r = await menu(this.ui, { items: ['UNTIL MORNING', 'UNTIL NIGHT', "DON'T REST"], w: 170, x: W - 176, y: 8 });
    if (r !== 0 && r !== 1) return false;
    await this.ui.transition(); skipTo(r === 0 ? 7 : 20); this.envTick(true); this.wx = weatherOf(S.map);
    S.team.forEach(c => addFriend(c, fr)); saveGame(); await wait(this, 300); this.ui.clearTransition();
    await this.dlg.say(`You rested with your team. It's now ${clockStr()}.`);
    return true;
  }

  // ---------- Phase 6: home, splicing, gifts and trades, rides ----------
  spawnRoamers() {
    this.roamers = [];
    if (this.roamTimer) { this.roamTimer.remove(); this.roamTimer = null; }
    const g = this.M.garden; if (!g) return;
    const S = G.state, free = [];
    for (let y = g[1]; y <= g[3]; y++) for (let x = g[0]; x <= g[2]; x++) if (this.tileAt(x, y) === 'g') free.push([x, y]);
    Phaser.Utils.Array.Shuffle(free);
    S.cloud.slice(0, 8).forEach((c, i) => {
      const [x, y] = free[i], spr = this.add.image(x * 16 + 8, y * 16 + 16, Art.tex(c, 'm')).setOrigin(0.5, 1).setDepth(y * 16 + 16);
      this.objs.push(spr); this.roamers.push({ c, x, y, spr });
    });
    if (this.roamers.length) this.roamTimer = this.time.addEvent({ delay: 1300, loop: true, callback: () => this.roam() });
  }
  roam() {
    if (this.busy) return;
    const S = G.state;
    for (const r of this.roamers) {
      if (Math.random() < 0.55) continue;
      const [dx, dy] = Phaser.Utils.Array.GetRandom([[1, 0], [-1, 0], [0, 1], [0, -1]]), nx = r.x + dx, ny = r.y + dy;
      if (this.tileAt(nx, ny) !== 'g' || (nx === S.x && ny === S.y) || this.roamerAt(nx, ny) || this.partnerAt(nx, ny)) continue;
      r.x = nx; r.y = ny; if (dx) r.spr.setFlipX(dx > 0);
      this.tweens.add({ targets: r.spr, x: nx * 16 + 8, y: ny * 16 + 16, duration: 300, onUpdate: () => r.spr.setDepth(r.spr.y) });
    }
  }
  roamerAt(x, y) { return (this.roamers || []).find(r => r.x === x && r.y === y); }
  async petRoamer(r) {
    const c = r.c, n = sp(c.id).name;
    addFriend(c, 2); Sound.sfx('heal'); this.emote(hearts(c) >= 3 ? 'heart' : 'note', r.spr);
    this.tweens.add({ targets: r.spr, y: r.spr.y - 4, yoyo: true, repeat: 1, duration: 120 });
    await this.talk([`${n} is playing in the garden. ${this.chatLine(c)}`]);
  }
  async bed() {
    const S = G.state;
    await this.dlg.say('Your bed. The blanket still smells faintly of ozone and pine.');
    healAll(); Sound.sfx('heal'); S.respawn = { map: S.map, x: S.x, y: S.y };
    await this.dlg.say('You lie down for a moment. Your team is fully restored.');
    await this.restPrompt('Sleep for a while?', 2);
    saveGame(); this.dlg.hide();
  }
  async homebot(n) {
    const S = G.state; this.faceNpc(n);
    if (!S.flags.pip) {
      await this.talk(["PIP: Welcome home, {name}! I'm PIP, this Home Node's assistant program.",
        'PIP: Vesna had this node compiled just for you. Rest in the bed, store Mythcodes in the Cloud terminal, and keep your trophies on the shelf.',
        'PIP: Mythcodes stored in your Cloud play in the garden out back. Go say hello!',
        'PIP: And take this. It\'s a Ride Harness! When a big Mythcode leads your team, choose RIDE from the menu.']);
      addItem('harness'); S.flags.pip = true; Sound.sfx('caught'); await this.talk(['You got the Ride Harness!']); saveGame(); return;
    }
    if (S.flags.forge && !has('skysaddle')) {
      await this.talk(['PIP: Is that the Ember Sigil? Its heat is exactly what my splicer needed! The Splicing Lab is online.',
        'PIP: The Architect used splicing to stitch broken uploads back together. Two Mythcodes go in. One new one comes out.',
        "PIP: ...Some Netwalkers splice for profit, not mercy. Promise you'll be kind with it.",
        'PIP: Oh! The Sigil also powered up this. A Sky Saddle! A flying Mythcode can now carry you to any zone you\'ve visited. Choose FLY from the menu.']);
      addItem('skysaddle'); Sound.sfx('caught'); await this.talk(['You got the Sky Saddle!']); saveGame(); return;
    }
    if (await pipMenu(this)) return;
    await this.talk([Phaser.Utils.Array.GetRandom([
      'PIP: The Gift Terminal takes gift codes. I hear HELLOWORLD works for new Netwalkers.',
      'PIP: Trade codes let you send a Mythcode to another save. The code works once, and the Mythcode leaves this save.',
      'PIP: Glitched Mythcodes are rare uploads whose colours never loaded right. Bind 25 species and I can tune a Glitch Lens for you.',
      'PIP: Splices keep the BODY\'s shape and first type, and the CODE\'s colours, second type and passive.',
      `PIP: You've earned ${achCount()} of ${ACHIEVEMENTS.length} achievements. The shelf shows the rest.`,
    ])]);
  }
  // pick a Mythcode from team or Cloud. returns {c, where, i} or null
  async pickMon(title, exclude, check = spliceProblem) {
    const S = G.state, all = [...S.team.map((c, i) => ({ c, where: 'team', i })), ...S.cloud.map((c, i) => ({ c, where: 'cloud', i }))].filter(e => e.c !== exclude);
    const items = all.map(e => ({ label: `${e.where === 'team' ? '●' : '○'} ${sp(e.c.id).name} Lv${e.c.lvl}${e.c.gl ? ' ◆' : ''}`, disabled: !!check(e.c) }));
    if (!items.some(x => !x.disabled)) return false;
    const j = await menu(this.ui, { title, items, w: 250, x: W - 256, y: 8, max: 9, depth: 1250, onMove: k => { const p = check(all[k].c); this.dlg.show(p || `${sp(all[k].c.id).name} · ${sp(all[k].c.id).types.join('/')}${all[k].where === 'cloud' ? ' · in the Cloud' : ''}`); } });
    return j < 0 ? null : all[j];
  }
  removeMon(e) { const S = G.state, arr = e.where === 'team' ? S.team : S.cloud, k = arr.indexOf(e.c); if (k >= 0) arr.splice(k, 1); }
  async splicer() {
    const S = G.state, COST = 500;
    if (!S.flags.forge) { await this.talk(['The Splicing Lab is dark. A note from PIP is taped to it:', '"Needs a Guardian-grade heat source. Ask me again once you have one!"']); return; }
    for (;;) {
      this.dlg.show(`SPLICING LAB: Fuse two Mythcodes (Lv 20+) into one new hybrid. Both originals are used up. Cost: ${COST} credits.`);
      const i = await menu(this.ui, { items: ['SPLICE', 'SPLICE LOG', 'CLOSE'], w: 150, x: W - 156, y: 8 });
      if (i < 0 || i === 2) break;
      if (i === 1) {
        const ids = Object.keys(S.splices || {});
        if (!ids.length) { await this.dlg.say('No Splices recorded yet.'); continue; }
        await menu(this.ui, { title: `SPLICES MADE: ${ids.length}`, items: ids.map(id => { const [, a, b] = id.split('_'); return `${sp(id).name} (${sp(a).name}+${sp(b).name})`; }), w: 340, x: 70, y: 8, max: 9, depth: 1250 });
        continue;
      }
      if (S.credits < COST) { await this.dlg.say(`You need ${COST} credits to run the splicer.`); continue; }
      this.dlg.show('Choose the BODY. It gives the shape and the first type.');
      const body = await this.pickMon('BODY', null);
      if (body === false) { await this.dlg.say('None of your Mythcodes can be spliced yet. They need to be Lv 20+, and not Guardians or Splices.'); continue; }
      if (!body) continue;
      this.dlg.show('Choose the CODE. It gives the colours, the second type and the passive.');
      const code = await this.pickMon('CODE', body.c);
      if (code === false) { await this.dlg.say('You need a second Mythcode that can be spliced.'); continue; }
      if (!code) continue;
      const id = spliceId(body.c.id, code.c.id);
      if (body.c.id === code.c.id) { await this.dlg.say('Splicing two of the same species does nothing. The code just overwrites itself.'); continue; }
      const teamLeft = S.team.filter(c => c !== body.c && c !== code.c && c.hp > 0).length;
      if (!(await spliceScreen(this.ui, body.c, code.c))) { this.dlg.hide(); continue; }
      S.credits -= COST;
      const out = makeSplice(body.c, code.c), toTeam = body.where === 'team' || code.where === 'team' || teamLeft === 0;
      const slot = body.where === 'team' ? S.team.indexOf(body.c) : code.where === 'team' ? S.team.indexOf(code.c) : -1;
      this.removeMon(body); this.removeMon(code);
      if (toTeam && S.team.length < 6) { if (slot >= 0) S.team.splice(Math.min(slot, S.team.length), 0, out); else S.team.push(out); } else S.cloud.push(out);
      S.splices = S.splices || {}; S.splices[id] = true;
      await spliceFx(this.ui, body.c, code.c, out);
      await this.dlg.say(`Splice complete! ${sp(id).name} compiled successfully${out.gl ? ', and its colours are glitched!' : '.'}`);
      if (!S.team.includes(out)) await this.dlg.say(`${sp(id).name} was sent to the Cloud.`);
      this.refreshPartner(); saveGame();
    }
    this.dlg.hide();
  }
  async giftTerminal() {
    const S = G.state;
    for (;;) {
      this.dlg.show('GIFT TERMINAL: Redeem gift codes, or trade Mythcodes with another save using trade codes.');
      const i = await menu(this.ui, { items: ['GIFT CODE', 'SEND TRADE', 'RECEIVE TRADE', 'CLOSE'], w: 170, x: W - 176, y: 8 });
      if (i < 0 || i === 3) break;
      if (i === 0) {
        const code = (await nameEntry(this.ui, { title: 'Enter a gift code', max: 12, upper: true, code: true, allowEmpty: true, hint: 'X on an empty code goes back' }) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!code) continue;
        if (isDevCode(code)) {
          setDevMode(!DEV.on); Sound.sfx(DEV.on ? 'evolve' : 'back'); this.cameras.main.flash(250, 255, 95, 162);
          await this.dlg.say(DEV.on ? 'ACCESS GRANTED. Developer mode is ON. Press ` or pick DEV in the menu.' : 'Developer mode is OFF.');
          continue;
        }
        const r = redeemGift(code);
        if (r.error) { Sound.sfx('bump'); await this.dlg.say(r.error); continue; }
        const g = r.gift; Sound.sfx('caught');
        await this.dlg.say(`Gift received! ${g.text}`);
        if (g.items) for (const [k, n] of Object.entries(g.items)) { addItem(k, n); await this.dlg.say(`You got ${n > 1 ? n + ' ' : 'a '}${ITEMS[k].name}${n > 1 ? 's' : ''}.`); }
        if (g.flag) S.flags[g.flag] = true;
        if (g.creature) await this.receive(Object.assign(makeCreature(g.creature.id, g.creature.lvl), { gl: g.creature.gl, ot: 'GIFT' }));
        saveGame();
      }
      if (i === 1) {
        this.dlg.show('Choose a Mythcode to send. It will leave this save for good.');
        const e = await this.pickMon('SEND', null, c => (S.team.length === 1 && S.team[0] === c) ? 'You can\'t send your last team member.' : null);
        if (!e) continue;
        const n = sp(e.c.id).name;
        if (!(await this.ask(`${n} will leave this save for good. Send it?`))) continue;
        const code = encodeTrade(e.c);
        if (S.team.filter(c => c !== e.c && c.hp > 0).length === 0 && e.where === 'team') { await this.dlg.say('Keep at least one Mythcode that can still fight.'); continue; }
        this.removeMon(e); bump('trades'); saveGame(); Sound.sfx('warp'); this.refreshPartner();
        await this.dlg.say(`${n} was packed into a trade code. Goodbye, ${n}!`); this.dlg.hide();
        await showCode(this.ui, code, `TRADE CODE: ${n.toUpperCase()}`);
      }
      if (i === 2) {
        const code = (await nameEntry(this.ui, { title: 'Enter a trade code', max: 40, upper: true, code: true, allowEmpty: true, hint: 'Paste with Ctrl+V · X on empty goes back' }) || '').toUpperCase();
        if (!code) continue;
        S.recv = S.recv || {};
        if (S.recv[code]) { await this.dlg.say('This save has already received that trade.'); continue; }
        const c = decodeTrade(code);
        if (typeof c === 'string') { Sound.sfx('bump'); await this.dlg.say(c); continue; }
        S.recv[code] = true; bump('trades');
        await this.dlg.say(`Incoming transfer from ${c.ot}...`);
        await this.receive(c); saveGame();
      }
    }
    this.dlg.hide();
  }
  async receive(c) {
    const S = G.state, n = sp(c.id).name;
    if (!isSplice(c)) { S.seen[c.id] = S.caught[c.id] = true; } else { S.splices = S.splices || {}; S.splices[c.id] = true; }
    if (c.gl) { S.glitched = S.glitched || {}; if (!isSplice(c)) S.glitched[c.id] = true; }
    Sound.sfx('caught');
    if (S.team.length < 6) { S.team.push(c); await this.dlg.say(`${n}${c.gl ? ' (Glitched!)' : ''} joined your team!`); }
    else { S.cloud.push(c); await this.dlg.say(`${n}${c.gl ? ' (Glitched!)' : ''} was sent to your Cloud.`); }
    this.refreshPartner();
  }
  announce(list) {
    const q = [];
    for (const a of list) {
      q.push(['★ ACHIEVEMENT: ' + a.name, true]);
      const r = a.reward; if (!r) continue;
      const msg = r.text || (r.items ? 'Reward: ' + Object.entries(r.items).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(', ') : '');
      if (msg) q.push([msg, false]);
    }
    q.forEach(([m, big], i) => this.time.delayedCall(i * 2700, () => { if (big) Sound.sfx('caught'); this.ui.banner(m, 2000); }));
    if (list.length) saveGame();
  }
  // ---------- rides and fast travel ----------
  canRide() { const S = G.state, c = S.team[0]; return has('harness') && c && c.hp > 0 && !!rideOf(c) && !(MAP_ENV[S.map] || {}).indoor; }
  skyUser() { return has('skysaddle') ? G.state.team.find(c => c.hp > 0 && rideOf(c) === 'sky') : null; }
  async toggleRide() {
    const S = G.state, c = S.team[0];
    if (S.riding) { S.riding = false; Sound.sfx('back'); this.ui.banner(`You hopped off ${sp(c.id).name}.`, 1000); }
    else { S.riding = true; bump('rides'); Sound.sfx('up'); this.ui.banner(`You're riding ${sp(c.id).name}!`, 1000); }
    this.pt = null; this.placePartner(); this.placePlayer();
  }
  async fly() {
    const S = G.state, u = this.skyUser();
    const dest = Object.keys(MAPS).filter(m => S.visited && S.visited[m] && m !== S.map && (m === 'home' || !(MAP_ENV[m] || {}).indoor));
    if (!dest.length) { await this.talk(['There\'s nowhere else to fly yet. Visit more zones first.']); return; }
    const j = await menu(this.ui, { title: `FLY WITH ${sp(u.id).name.toUpperCase()}`, items: [...dest.map(m => MAPS[m].name), 'CANCEL'], w: 220, x: W - 226, y: 8, max: 9, depth: 1250 });
    if (j < 0 || j >= dest.length) return;
    const m = dest[j], M = MAPS[m], r = m === 'home' ? M.respawn : M.respawn || M.start;
    Sound.sfx('warp'); this.ui.banner(`${sp(u.id).name} takes to the sky!`, 1100);
    this.cameras.main.flash(250, 255, 255, 255); await wait(this, 300);
    this.cameras.main.fadeOut(300); await wait(this, 320);
    bump('flights'); this.enter(m, r.x, r.y, 'down'); this.cameras.main.fadeIn(300); saveGame();
    if (STORY_ENTER[m]) { await wait(this, 500); await STORY_ENTER[m](this); saveGame(); }
  }
  // ---------- conversation helpers ----------
  async talk(lines) { for (const l of lines) await this.dlg.say(l); this.dlg.hide(); }
  async ask(q) { await this.dlg.say(q, { noWait: true }); const r = await yesNo(this.ui); this.dlg.hide(); return r; }
  faceNpc(n) { if (n.def.look) n.spr.setTexture(`p_${n.def.look}_${OPP[G.state.dir]}_0`); }

  async interact(n) {
    const S = G.state, k = n.def.kind;
    if (k === 'heal') {
      await this.dlg.say('The Restore Terminal hums as it scans your team...');
      healAll(); Sound.sfx('heal'); this.cameras.main.flash(300, 94, 242, 214);
      S.respawn = { map: S.map, x: S.x, y: S.y };
      const ok = saveGame();
      await this.dlg.say(ok ? 'Your team is fully restored. Progress saved.' : 'Your team is fully restored.');
      await this.restPrompt('Rest here for a while?');
    } else if (k === 'cloud') await cloudTerminal(this);
    else if (k === 'shop') await this.shop(n);
    else if (k === 'elder') await this.elder(n);
    else if (k === 'sign') await this.talk(n.def.lines);
    else if (k === 'talk') { this.faceNpc(n); await this.talk(n.def.post && S.flags[n.def.post.flag] ? n.def.post.lines : n.def.lines); }
    else if (k === 'quest') await this.quest(n);
    else if (k === 'arena') await this.arena(n);
    else if (k === 'trainer') await this.trainer(n);
    else if (k === 'guardian') await this.guardian(n);
    else if (k === 'cache') await this.openCache(n);
    else if (k === 'lift') await this.lift(n);
    else if (k === 'spot') await this.useSpot(n);
    else if (k === 'bed') await this.bed();
    else if (k === 'splicer') await this.splicer();
    else if (k === 'gift') await this.giftTerminal();
    else if (k === 'trophies') await trophyScreen(this.ui);
    else if (k === 'homebot') await this.homebot(n);
    else if (k === 'tailor') await tailor(this, n);
    else if (k === 'carto') await cartographer(this, n);
    else if (k === 'decor') await useDecor(this, n);
    else if (k === 'snip') await pickSnip(this, n);
    else if (k === 'coder') await coder(this, n);
    else if (k === 'story') await this.story(n);
  }

  // ---------- field abilities & caches ----------
  async fieldTile(ab, x, y) {
    const f = FIELD[ab], u = fieldUser(ab);
    if (!u) { await this.talk([f.locked]); return; }
    if (ab !== 'decrypt') return;
    await this.dlg.say('A sealed gate pulses with ancient encryption.');
    if (!await this.ask(`Have ${sp(u.id).name} use Decrypt?`)) return;
    Sound.sfx('evolve'); this.cameras.main.flash(400, 94, 242, 214);
    G.state.flags[this.sealKey(x, y)] = true;
    const im = this.add.image(x * 16, y * 16, 'ground_' + this.M.theme).setOrigin(0).setDepth(-9).setAlpha(0); this.objs.push(im);
    await tween(this, { targets: im, alpha: 1, duration: 500 });
    saveGame();
    await this.talk([`${sp(u.id).name} cracked the encryption! The seal dissolved.`]);
  }
  async openCache(n) {
    const S = G.state, d = n.def, it = ITEMS[d.item];
    S.flags[d.id] = true; addItem(d.item, d.n || 1);
    Sound.sfx('caught');
    n.spr.destroy(); this.npcs.splice(this.npcs.indexOf(n), 1);
    await this.talk([`You opened a data cache... and found ${(d.n || 1) > 1 ? d.n + ' x ' : 'a '}${it.name}!`, `${it.name} was added to your Bag (${POCKETS.find(p => p.cats.includes(it.cat)).name} pocket).`]);
    saveGame();
  }

  // ---------- battles ----------
  async battle(cfg) {
    Sound.music('none'); Sound.sfx('encounter');
    this.cameras.main.shake(200, 0.006);
    await this.ui.transition();
    return new Promise(res => {
      const env = MAP_ENV[G.state.map] || {}, key = cfg.double ? 'Double' : 'Battle';
      this.scene.launch(key, Object.assign({ theme: this.M.theme, map: G.state.map, weather: env.indoor ? 'clear' : this.wx, tod: timeOfDay(), indoor: !!env.indoor }, cfg, { onEnd: r => {
        this.scene.stop(key); this.scene.resume('World');
        this.cameras.main.fadeIn(250);
        Sound.music(this.M.music); saveGame(); res(r);
      } }));
      this.scene.pause('World');
      setTimeout(() => this.ui.clearTransition(), 60);
    });
  }
  // this zone's encounter table right now: night additions, and weather favors matching types
  encTable() {
    const env = MAP_ENV[G.state.map] || {}, W = WEATHER[this.wx] || {};
    const t = this.M.enc.concat(isNight() && env.night ? env.night : []);
    return t.map(([id, w]) => [id, W.boost && sp(id).types.includes(W.boost) ? w * 2 : w]);
  }
  async wild() {
    const M = this.M, enc = this.encTable(), tot = enc.reduce((a, e) => a + e[1], 0);
    let r = Math.random() * tot, id = enc[0][0];
    for (const [s, w] of enc) { if ((r -= w) < 0) { id = s; break; } }
    const lv = Phaser.Math.Between(M.lv[0], M.lv[1]);
    const foe = M.echo && !G.state.flags.kernel && Math.random() < M.echo ? makeEcho(id, lv) : makeCreature(id, lv);
    if (!foe.echo && (Math.random() < glitchRate() || DEV.glitch)) foe.gl = true;
    const res = await this.battle({ kind: 'wild', foes: [foe] });
    await this.afterBattle(res);
  }
  async afterBattle(res) {
    if (res === 'lose') await this.whiteout();
    if (res === 'caught' || res === 'win') await this.checkCodex();
  }
  async whiteout() {
    const S = G.state;
    await this.talk(["Your team's signal was lost...", 'You were pulled back to the last Restore Terminal you used.']);
    healAll(); S.credits = Math.floor(S.credits / 2);
    this.cameras.main.fadeOut(300); await wait(this, 320);
    [S.respawn.x, S.respawn.y] = this.safeSpot(S.respawn.map, S.respawn.x, S.respawn.y);
    this.enter(S.respawn.map, S.respawn.x, S.respawn.y, 'down');
    this.cameras.main.fadeIn(300);
    saveGame();
    await this.talk(['Your team has been restored. Half your credits were lost in the crash.']);
  }
  async checkCodex() {
    const S = G.state;
    if (!S.flags.codexDone && caughtCount() === SPECIES.length) {
      S.flags.codexDone = true; saveGame(); Sound.sfx('victory');
      this.ui.banner('CODEX COMPLETE', 2600);
      await this.talk([`Your Codex is complete! All ${SPECIES.length} Mythcodes bound.`, 'You are a true Master Netwalker. Thank you for playing!']);
    }
  }
  trainerCfg(id) {
    const tr = TRAINERS[id], cfg = { kind: 'trainer', trainer: id, foes: makeTeam(tr.team), music: tr.music || (tr.rival ? 'rival' : null) };
    if (tr.double) { cfg.double = true; const al = tr.ally && allyFor(tr.ally); if (al) cfg.ally = al; }
    return cfg;
  }
  async trainer(n, spotted) {
    const S = G.state, id = n.def.id, tr = TRAINERS[id];
    if (!spotted) this.faceNpc(n);
    if (S.flags[id] && tr.repeat) {
      await this.talk(tr.after || [tr.win]);
      if (!await this.ask(tr.ask || 'Rematch?')) return;
      const res = await this.battle(this.trainerCfg(id));
      if (res === 'lose') await this.whiteout(); else saveGame();
      return;
    }
    if (S.flags[id]) { await this.talk(tr.after || [tr.win]); return; }
    await this.talk(tr.before);
    if (tr.ask && !spotted && !await this.ask(tr.ask)) { await this.talk([`${tr.name.split(' ').pop().toUpperCase()}: Maybe later, then!`]); return; }
    const res = await this.battle(this.trainerCfg(id));
    if (res === 'win') {
      S.flags[id] = true;
      if (tr.gift) { addItem(tr.gift[0], tr.gift[1]); Sound.sfx('caught'); await this.talk([tr.giftLine, `You received the ${ITEMS[tr.gift[0]].name}!`]); }
      if (n.def.vanish) {
        if (tr.leave) await this.talk([tr.leave]);
        await tween(this, { targets: n.spr, alpha: 0, y: n.spr.y - 8, duration: 500 });
        n.spr.destroy(); this.npcs.splice(this.npcs.indexOf(n), 1);
      } else if (n.def.after) {
        n.x = n.def.after.x; n.y = n.def.after.y;
        await tween(this, { targets: n.spr, x: n.x * 16 + 8, y: n.y * 16 + 16, duration: 400 });
        n.spr.setDepth(n.y * 16 + 16); n.spr.setTexture(`p_${n.def.look}_down_0`);
      }
      saveGame();
      await this.checkCodex();
    } else if (res === 'lose') await this.whiteout();
  }
  async guardian(n) {
    const S = G.state, id = n.def.id, gd = GUARDIANS[id];
    if (id === 'loopback' && !S.flags.kernel) { await this.finale(n); return; }
    if (!S.flags[gd.flag]) {
      await this.talk(gd.intro);
      const boss = gd.echo ? makeEcho(id, gd.lvl) : makeCreature(id, gd.lvl); boss.boost = 1.4; boss.hp = stats(boss).hp; if (gd.moves) boss.moves = gd.moves.slice();
      const res = await this.battle({ kind: 'boss', trainer: gd.trainer, foes: [boss], bossLines: gd.boss });
      if (res === 'win') {
        S.flags[gd.flag] = true; saveGame();
        if (gd.echo) n.spr.setTexture('cr_' + id);
        if (n.def.glow && gd.glow) n.def.glow.setFillStyle(gd.glow, 0.2);
        if (id === 'ouroboot') await this.ending(); else await this.guardianWin(id, gd);
        await this.checkCodex();
      } else if (res === 'lose') await this.whiteout();
      return;
    }
    await this.talk(gd.rest);
    if (!await this.ask(`Challenge ${sp(id).name}?`)) return;
    const res = await this.battle({ kind: 'wild', legend: true, foes: [makeCreature(id, gd.legend)] });
    if (res === 'caught') {
      n.spr.destroy(); if (n.def.glow) n.def.glow.destroy();
      this.npcs.splice(this.npcs.indexOf(n), 1);
      await this.checkCodex();
    } else if (res === 'lose') await this.whiteout();
    else if (res === 'win') await this.talk([`${sp(id).name} dissolves... then reforms on its altar a moment later. Guardians are hard to end.`]);
  }
  async ending() {
    const S = G.state;
    Sound.music('title');
    this.cameras.main.flash(900, 255, 255, 255);
    this.ui.banner('LOOP BROKEN', 2600);
    await this.talk(["Ouroboot's jaws loosen. For the first time in an age, the loop breaks.",
      'A wave of clean light rolls out across the Network. The static grass falls quiet.']);
    Sound.music('none'); Sound.sfx('encounter');
    this.cameras.main.shake(700, 0.01); this.cameras.main.flash(400, 255, 79, 139);
    await this.talk(['...but something else slips out of the broken loop.',
      'LOOPBACK: ...FREE. FREE! After ten thousand cycles!',
      "LOOPBACK: I was the loop, Netwalker. The program running inside the Guardian's head. And you let me out.",
      'LOOPBACK: The Network is full of myths running on ancient code. I will rewrite every one of them... into copies of ME.',
      'LOOPBACK: Thank you. Truly. Try to keep up.']);
    S.flags.loopback = true; saveGame();
    this.cameras.main.flash(300, 94, 242, 214);
    this.ui.banner('LOOPBACK ESCAPED', 2600);
    await this.talk(['The voice scatters into the Network like static.',
      'Far to the east, a firewall collapses with a distant crack. The path from the Glitch Marsh into the Static Wastes is open.',
      'CHAPTER 1 COMPLETE. Follow LOOPBACK east... and keep filling your Codex!']);
    Sound.music(this.M.music);
  }
  // ---------- the finale: LOOPBACK's Echo team, then its true form ----------
  async finale(n) {
    const S = G.state, gd = GUARDIANS.loopback;
    if (!S.flags.loopback1) {
      Sound.music('none');
      await this.talk(gd.intro);
      const res = await this.battle({ kind: 'trainer', trainer: 'loopback1', foes: makeTeam(TRAINERS.loopback1.team), music: 'final' });
      if (res === 'lose') { await this.whiteout(); return; }
      if (res !== 'win') return;
      S.flags.loopback1 = true; saveGame();
      Sound.music('none'); this.cameras.main.shake(900, 0.012); this.cameras.main.flash(500, 255, 42, 90); Sound.sfx('encounter');
      await this.talk(gd.merge.slice(0, 3));
      this.cameras.main.flash(600, 255, 240, 200); Sound.sfx('heal'); healAll();
      await this.talk(gd.merge.slice(3));
    } else {
      Sound.music('none');
      await this.talk(gd.retry.slice(0, 1));
      this.cameras.main.flash(600, 255, 240, 200); Sound.sfx('heal'); healAll();
      await this.talk(gd.retry.slice(1));
    }
    const boss = makeCreature('loopback', gd.lvl); boss.boost = 1.7; boss.hp = stats(boss).hp;
    const res = await this.battle({ kind: 'boss', trainer: gd.trainer, foes: [boss], bossLines: gd.boss, music: 'final' });
    if (res === 'lose') { await this.whiteout(); return; }
    if (res !== 'win') return;
    S.flags.kernel = true; saveGame();
    Sound.music('title');
    this.cameras.main.flash(1200, 255, 255, 255);
    n.spr.setTexture('cr_loopback'); if (n.def.glow) n.def.glow.setFillStyle(gd.glow, 0.2);
    await this.talk(gd.win);
    this.ui.banner('NETWORK RESTORED', 2600);
    await wait(this, 1800);
    await this.ui.credits(this.creditLines());
    Sound.music(this.M.music);
    addItem('omnicore'); Sound.sfx('caught');
    await this.talk(gd.after);
    saveGame();
    await this.checkCodex();
  }
  creditLines() {
    const S = G.state;
    return ['MYTHCODE', '', 'Bind the myths that live in the machine', '', '', 'YOUR TEAM', '', ...S.team.map(c => '@' + c.id), '',
      'STARRING', '', 'Vesna, the Elder of the Grove', 'Kade, the rival who learned to lose', 'Mira, who listened to Mythcodes', '',
      'THE GUARDIANS', '', '@ouroboot', '@hephaestack', '@raijinet', '@akashroot', '',
      'AND', '', '@loopback', 'LOOPBACK, one quiet cycle at a time', '', '',
      `CODEX: ${caughtCount()} OF ${SPECIES.length} BOUND`, '', '', 'Every creature, tile and note', 'was generated in code.', '', '', 'THANK YOU FOR PLAYING'];
  }
  // a Guardian has been beaten: Sigil, LOOPBACK taunt, chapter banner
  async guardianWin(id, gd) {
    const S = G.state, c = gd.glow || 0xffb450;
    this.cameras.main.flash(700, c >> 16 & 255, c >> 8 & 255, c & 255);
    if (gd.sigil) addItem(gd.sigil);
    Sound.sfx('caught');
    await this.talk(gd.win || []);
    if (gd.taunt) { Sound.music('none'); Sound.sfx('encounter'); this.cameras.main.shake(500, 0.01); await this.talk(gd.taunt); }
    this.ui.banner(gd.banner || 'GUARDIAN CLEARED', 3000);
    Sound.music('title');
    await this.talk(gd.outro || []);
    Sound.music(this.M.music);
    saveGame();
  }
  // the Cloud Lift in Glitch City
  async lift(n) {
    const S = G.state;
    this.faceNpc(n);
    if (!S.flags.forge) { await this.talk(['LIFT TECH: The Cloud Lift goes up to the Cloud Peaks... normally.', 'LIFT TECH: LOOPBACK locked the controls with a firewall. Nobody\'s getting up there for now.']); return; }
    if (!S.flags.lift) {
      await this.talk(['LIFT TECH: Still locked. LOOPBACK rewrote the firewall again last night.', 'MIRA: Leave it to me!']);
      const mira = this.add.image(this.player.x + 16, this.player.y, 'p_mira_left_0').setOrigin(0.5, 1).setDepth(this.player.depth + 1).setAlpha(0); this.objs.push(mira);
      await tween(this, { targets: mira, alpha: 1, duration: 300 });
      Sound.sfx('select');
      await this.talk(['MIRA: Hmm... a recursive lock. Ugly code. But Mythcodes can feel their way through anything.', 'Mira\'s partner presses its forehead to the panel. Lines of light ripple across the screen...']);
      this.cameras.main.flash(400, 94, 242, 214); Sound.sfx('evolve');
      S.flags.lift = true; saveGame();
      await this.talk(['LIFT TECH: It\'s... it\'s running! You did it!', 'MIRA: Kade already went up ahead. He found out LOOPBACK made an Echo of his partner. He\'s... not taking it well.', 'MIRA: Go after him? I\'ll catch up with you later. I want to read about the Archive.']);
      await tween(this, { targets: mira, alpha: 0, x: mira.x + 24, duration: 500 }); mira.destroy();
    }
    if (!await this.ask('LIFT TECH: Ride the Cloud Lift up to the Cloud Peaks?')) return;
    await this.warp({ to: 'peaks', x: 21, y: 32, dir: 'up' });
  }
  async quest(n) {
    this.faceNpc(n);
    const S = G.state, d = n.def, need = d.need;
    if (S.flags[d.id]) { await this.talk(d.after); return; }
    let who = null, ok = false;
    if (need.species) { who = S.team.find(c => c.id === need.species); ok = !!who; }
    if (need.status) { who = S.team.find(c => c.status === need.status); ok = !!who; }
    if (need.codex) ok = caughtCount() >= need.codex;
    if (!ok) { await this.talk(d.ask); if (need.codex) await this.talk([`(Your Codex: ${caughtCount()} of ${need.codex} bound.)`]); return; }
    await this.talk(d.done);
    if (d.bonus === 'cool' && who) cure(who);
    S.flags[d.id] = true; Sound.sfx('caught');
    for (const [k, c] of d.reward) { addItem(k, c); await this.talk([`You received ${c > 1 ? c + ' x ' : 'a '}${ITEMS[k].name}!`]); }
    saveGame();
  }
  async arena(n) {
    this.faceNpc(n);
    const S = G.state;
    await this.dlg.say('ARENA MASTER: Welcome to the Glitch City Arena! Beat three fighters in a row to clear a tier.', { noWait: true });
    const items = ARENA.map((a, i) => ({ label: `${a.name} ${a.lv}${S.flags['arena' + i] ? ' *' : ''}`, disabled: !!a.need && !S.flags[a.need] }));
    const i = await menu(this.ui, { title: 'ARENA', items: [...items, 'Not now'], w: 290, x: W - 296, y: 8 });
    if (i < 0 || i === ARENA.length) { await this.talk(["ARENA MASTER: Come back when you're ready!"]); return; }
    const A = ARENA[i];
    if (!await this.ask(`${A.name}: 3 fights, no healing in between. Start?`)) return;
    for (let k = 0; k < A.fights.length; k++) {
      const id = A.fights[k];
      this.ui.banner(`${A.name}: Round ${k + 1} of ${A.fights.length}`, 1200);
      await wait(this, 900);
      const res = await this.battle({ kind: 'trainer', trainer: id, foes: makeTeam(TRAINERS[id].team), music: k === A.fights.length - 1 ? 'rival' : null });
      if (res !== 'win') {
        healAll();
        await this.talk(['ARENA MASTER: Down, but not out! The Arena medics patched your team up. Try again anytime.']);
        return;
      }
    }
    const first = !S.flags['arena' + i]; S.flags['arena' + i] = true;
    const cr = first ? A.reward : A.repeat; S.credits += cr;
    Sound.sfx('victory'); this.ui.banner(`${A.name.toUpperCase()} CLEARED!`, 2000);
    await this.talk([`ARENA MASTER: Incredible! You cleared the ${A.name}!`, `You received ${cr} credits!`]);
    if (first) { addItem(A.prize[0], A.prize[1]); await this.talk([`First clear bonus: a ${ITEMS[A.prize[0]].name}!`]); }
    if (A.fights.includes('champ') && first) { S.flags.champion = true; this.ui.banner('NETWORK CHAMPION', 2600); await this.talk(['ARENA MASTER: Ladies and gentlemen... we have a new Champion of the Network!']); }
    if (i === 0 && !S.flags.forge) await this.talk(['ARENA MASTER: The Elite Tier opens to those who have earned a Guardian\'s Sigil.']);
    saveGame();
  }

  // ---------- NPCs ----------
  async elder(n) {
    this.faceNpc(n);
    const S = G.state;
    const tail = `VESNA: Your Codex shows ${caughtCount()} of ${SPECIES.length} Mythcodes bound. Keep going!`;
    if (S.flags.kernel) { await this.talk(['VESNA: You did it. The Network is whole again, and even LOOPBACK found peace.', S.flags.champion ? 'VESNA: And the Arena Champion too! I always knew you were special.' : 'VESNA: I hear the Arena in Glitch City has a Champion waiting. Perhaps it is time for a new one?', tail]); return; }
    if (S.flags.rootg) { await this.talk(['VESNA: The Root Sigil... so LOOPBACK wants the Kernel.', 'VESNA: The Kernel lies beneath the Server Shrine. Rest, train, and prepare. You will need everything you have.', tail]); return; }
    if (S.flags.tempest) { await this.talk(['VESNA: The Tempest Sigil! You can Surf the data-sea now.', 'VESNA: The Sunken Archive lies beneath Glitch City\'s canal. Look for a glowing dive point in the east.', tail]); return; }
    if (S.flags.forge) { await this.talk(['VESNA: The Ember Sigil! Hephaestack trusts you. So do I.', 'VESNA: LOOPBACK fled to the Cloud Peaks. Try the Cloud Lift in Glitch City. Someone may be able to open it now.', `VESNA: Your Codex shows ${caughtCount()} of ${SPECIES.length} Mythcodes bound. Keep going!`]); return; }
    if (S.flags.guardian) { await this.talk(['VESNA: So the loop was holding something in. LOOPBACK...', 'VESNA: Head east through the Glitch Marsh. The firewall has fallen, and the Static Wastes lead to Glitch City.', `VESNA: Your Codex shows ${caughtCount()} of ${SPECIES.length} Mythcodes bound. Keep going!`]); return; }
    if (await this.ask('VESNA: Every Mythcode is half myth, half machine. Want a refresher on types?')) {
      await this.talk([
        'MYTH LOOP: Sun scorches Bloom. Bloom grounds Storm. Storm hides the Moon. Moon eclipses the Sun.',
        'TECH LOOP: Code purges Virus. Virus rusts Chrome. Chrome insulates Pulse. Pulse scrambles Code.',
        'ACROSS THE DIVIDE: Sun burns Virus. Moon confuses Code. Storm strikes Chrome. Bloom absorbs Pulse.',
        'And: Code predicts Storm. Virus blights Bloom. Chrome reflects Sun. Pulse drowns out the Moon.',
        'Moves that match their user\'s own types hit harder too. When you pick a move, the panel shows how well it will land.',
        'Watch out for status conditions. OVERHEATED burns HP each turn and weakens ATK. DORMANT sleeps for a few turns.',
        'JAMMED may freeze up and moves slower. CORRUPTED may ignore your orders for a few turns. Cures are sold in shops, and Restore Terminals fix everything.',
      ]);
    } else await this.talk(['VESNA: Then head east through the Glitch Marsh to the Server Shrine. Restore Terminals will heal your team along the way.']);
  }
  async shop(n) {
    this.faceNpc(n);
    const S = G.state, keys = stockOf(n.def.stock || 'basic');
    await this.dlg.say(n.def.greet || 'MERCHANT: Cores, Patches, the finest firmware. What do you need?', { noWait: true });
    let start = 0;
    for (;;) {
      const i = await menu(this.ui, { title: `Credits: ${S.credits}`, items: keys.map(k => ({ label: `${ITEMS[k].name.replace(/ Disc$/, '').padEnd(16)}${String(Math.round(ITEMS[k].price * priceMul())).padStart(5)}`, color: ITEMS[k].cat === 'disc' ? TYPE_COLOR[MOVES[ITEMS[k].move].type || 'None'] : COL.text })), w: 268, x: W - 274, y: 8, start, max: 9,
        onMove: k => this.dlg.show(`${ITEMS[keys[k]].desc} You have ${S.bag[keys[k]] || 0}.`) });
      if (i < 0) break;
      start = i;
      const k = keys[i], it = ITEMS[k];
      if (S.credits < Math.round(it.price * priceMul())) { Sound.sfx('bump'); this.dlg.show("MERCHANT: You're short on credits, friend."); await wait(this.ui, 900); continue; }
      S.credits -= Math.round(it.price * priceMul()); addItem(k); Sound.sfx('buy');
      this.dlg.show(`Bought a ${it.name}. You have ${S.bag[k]}.`);
    }
    await this.dlg.say('MERCHANT: Safe travels, Netwalker.');
  }
  async cloud() {
    const S = G.state;
    await this.dlg.say('CLOUD TERMINAL: Storage online. Deposited Mythcodes are kept fully restored.', { noWait: true });
    for (;;) {
      const i = await menu(this.ui, { title: `Cloud: ${S.cloud.length}`, items: ['WITHDRAW', 'DEPOSIT', 'CLOSE'], w: 140, x: W - 146, y: 8 });
      if (i < 0 || i === 2) break;
      if (i === 0) {
        if (!S.cloud.length) { this.dlg.show('The Cloud is empty. Mythcodes you bind with a full team are sent here.'); continue; }
        const j = await menu(this.ui, { title: 'Withdraw', items: S.cloud.map(c => `${sp(c.id).name.padEnd(11)}Lv${c.lvl}`), w: 220, max: 8, x: W - 226, y: 8 });
        if (j < 0) continue;
        if (S.team.length < 6) { const c = S.cloud.splice(j, 1)[0]; S.team.push(c); Sound.sfx('select'); this.dlg.show(`${sp(c.id).name} joined your team.`); }
        else {
          const t = await teamScreen(this.ui, { title: 'Team full. Swap with which?' });
          if (t < 0) continue;
          const out = S.team[t]; out.hp = stats(out).hp; S.team[t] = S.cloud[j]; S.cloud[j] = out;
          this.dlg.show(`Swapped ${sp(out.id).name} for ${sp(S.team[t].id).name}.`);
        }
      } else {
        if (S.team.length <= 1) { this.dlg.show('You need at least one Mythcode on your team.'); continue; }
        const t = await teamScreen(this.ui, { title: 'Deposit which Mythcode?' });
        if (t < 0) continue;
        if (!S.team.some((c, k) => k !== t && c.hp > 0)) { this.dlg.show('Keep at least one Mythcode that can still fight.'); continue; }
        const c = S.team.splice(t, 1)[0]; c.hp = stats(c).hp; S.cloud.push(c);
        this.dlg.show(`${sp(c.id).name} was uploaded to the Cloud.`);
      }
    }
  }

  // ---------- menus ----------
  async startMenu() {
    let start = 0;
    for (;;) {
      const S = G.state, E = [['team', 'TEAM'], ['codex', 'CODEX'], ['bag', 'BAG'], ['card', { label: (S.name || 'NETWALKER').toUpperCase(), color: COL.cyan }]];
      if (S.riding) E.push(['ride', { label: 'DISMOUNT', color: '#ffd34d' }]);
      else if (this.canRide()) E.push(['ride', { label: 'RIDE', color: '#ffd34d' }]);
      if (this.skyUser()) E.push(['fly', { label: 'FLY', color: '#ffd34d' }]);
      if (S.quests && Object.keys(S.quests).length) E.push(['quests', 'QUESTS']);
      E.push(['save', 'SAVE'], ['settings', 'SETTINGS'], ...(DEV.on ? [['dev', { label: 'DEV', color: COL.pink }]] : []), ['close', 'CLOSE']);
      const i = await menu(this.ui, { title: `${S.credits} credits`, items: E.map(e => e[1]), w: 140, x: W - 146, y: 8, start: Math.min(start, E.length - 1) });
      const k = i < 0 ? 'close' : E[i][0];
      if (k === 'close') { this.refreshPartner(); return; }
      start = i;
      if (k === 'dev') { await devMenu(this); this.refreshPartner(); return; }
      if (k === 'team') { await this.teamMenu(); this.refreshPartner(); }
      if (k === 'codex') await codexScreen(this.ui);
      if (k === 'bag') { await this.bagMenu(); this.refreshPartner(); }
      if (k === 'card') await this.netwalkerMenu();
      if (k === 'ride') { await this.toggleRide(); return; }
      if (k === 'fly') { await this.fly(); return; }
      if (k === 'quests') await questScreen(this.ui);
      if (k === 'save') { const ok = saveGame(); Sound.sfx('save'); await this.dlg.say(ok ? 'Progress saved in this browser.' : 'Saving is not available in this browser.'); const tip = backupNudge(); if (tip) { await this.dlg.say(tip); saveGame(); } this.dlg.hide(); }
      if (k === 'settings') await settingsScreen(this.ui, { backup: async () => { saveGame(); await backupDialog({ save: G.state, load: false }); saveGame(); } });
    }
  }
  refreshPartner() { const c = G.state.team[0]; if (!c) { this.partner.setVisible(false); return; } if (!this.pt || G.state.riding) { this.placePartner(); this.placePlayer(); return; } this.partnerId = Art.tex(c, 'm'); this.partner.setTexture(this.partnerId).setVisible(true); }
  // ---------- netwalker card, appearance, Architect logs ----------
  async netwalkerMenu() {
    const S = G.state;
    for (;;) {
      const ui = this.ui, c = screenBg(ui, 'NETWALKER CARD', 1200);
      c.add(ui.add.image(70, 150, 'p_player_down_0').setScale(5).setOrigin(0.5, 1));
      const sig = ['forge', 'tempest', 'rootg', 'kernel', 'champion'].filter(f => S.flags[f]).length;
      const rows = [['NAME', `${S.name || '???'}  ·  ID ${S.tid || '-----'}`], ['TIME', clockStr()], ['CREDITS', String(S.credits)], ['CODEX', `${caughtCount()} bound · ${seenCount()} seen`],
        ['MILESTONES', `${sig} / 5`], ['ACHIEVEMENTS', `${achCount()} / ${ACHIEVEMENTS.length}`], ['ARCHITECT LOGS', `${logCount()} / ${Object.keys(LOGS).length}`],
        ['SPLICES', `${Object.keys(S.splices || {}).length} made · ${Object.keys(S.glitched || {}).length} ◆ found`], S.flags.ch5 ? ['FACTIONS', `ROOT ${repOf('root')} · UNBOUND ${repOf('unbound')} · SYND ${repOf('syndicate')}`] : ['STEPS', String(S.steps || 0)]];
      rows.forEach(([k, v], j) => { c.add(txt(ui, 140, 36 + j * 20, k, { size: 15, color: COL.dim })); c.add(txt(ui, 300, 36 + j * 20, v, { size: 16 })); });
      const stars = achCount(); c.add(txt(ui, 70, 160, '★'.repeat(Math.min(5, Math.floor(stars / 4))) || '☆', { size: 16, color: '#ffd34d', ox: 0.5 }));
      if (S.team[0]) { c.add(ui.add.image(70, 230, Art.tex(S.team[0], 'm')).setScale(3)); c.add(txt(ui, 70, 262, `${sp(S.team[0].id).name} ${'♥'.repeat(hearts(S.team[0]))}`, { size: 14, color: COL.pink, ox: 0.5 })); }
      const i = await menu(ui, { items: ['APPEARANCE', 'ACHIEVEMENTS', 'ARCHITECT LOGS', 'BACK'], w: 170, x: W - 180, y: 218, depth: 1250 });
      c.destroy();
      if (i === 0) await this.profile(false);
      else if (i === 1) await trophyScreen(ui);
      else if (i === 2) await this.logsMenu();
      else return;
    }
  }
  async logsMenu() {
    const S = G.state, ids = Object.keys(LOGS);
    for (;;) {
      const items = ids.map(m => S.logs[m] ? { label: `${LOGS[m][0]} · ${MAPS[m].name}` } : { label: '- - - corrupted - - -', disabled: true });
      const i = await menu(this.ui, { title: 'ARCHITECT LOGS', items, w: 300, x: 90, y: 20, depth: 1250, max: 9 });
      if (i < 0) { this.dlg.hide(); return; }
      await this.talk(LOGS[ids[i]].slice(1));
    }
  }
  // name + look editor. editName: ask for the name first (new game / old save)
  async profile(editName) {
    const S = G.state, ui = this.ui;
    if (editName || !S.name) { S.name = await nameEntry(ui, { start: S.name }); }
    const outs = Object.keys(OUTFITS);
    let sel = editName ? 1 : 0, done = false; this.inProfile = true;
    const c = ui.add.container(0, 0).setDepth(1300);
    c.add(ui.add.rectangle(0, 0, W, H, COL.ink, 0.96).setOrigin(0).setInteractive());
    c.add(panel(ui, 14, 12, 452, 296));
    c.add(txt(ui, W / 2, 20, 'APPEARANCE', { size: 20, color: COL.cyan, ox: 0.5 }));
    const pv = ui.add.image(110, 200, 'p_player_down_0').setScale(7).setOrigin(0.5, 1); c.add(pv);
    const labels = ['NAME', 'HOOD', 'SKIN', 'VISOR', 'OUTFIT', 'DONE'], vals = [], keys = [];
    labels.forEach((l, j) => {
      const y = 56 + j * 30;
      const k = txt(ui, 220, y, l, { size: 17 }); c.add(k); keys.push(k);
      const v = txt(ui, 310, y, '', { size: 17 }); c.add(v); vals.push(v);
      k.setInteractive({ useHandCursor: true }); k.on('pointerdown', () => { sel = j; act = 'a'; });
      v.setInteractive({ useHandCursor: true }); v.on('pointerdown', () => { sel = j; act = 'right'; });
    });
    const note = txt(ui, 220, 246, '', { size: 14, color: COL.dim, wrap: 230 }); c.add(note);
    c.add(txt(ui, W / 2, 288, '◀ ▶ change · Z select · X done', { size: 13, color: COL.dim, ox: 0.5 }));
    let act = null;
    const L = S.look;
    const draw = () => {
      const o = OUTFITS[S.outfit];
      const v = [S.name, `${L.hood + 1} / ${HOODS.length}`, `${L.skin + 1} / ${SKINS.length}`, VISORS[L.visor] ? `${L.visor} / ${VISORS.length - 1}` : 'NONE', o.name, ''];
      vals.forEach((t, j) => t.setText(j === 0 || j === 5 ? v[j] : `◀ ${v[j]} ▶`));
      keys.forEach((t, j) => t.setColor(j === sel ? COL.pink : COL.text));
      const lock = outs.filter(k => !outfitOpen(k)).map(k => `${OUTFITS[k].name}: ${OUTFITS[k].how}`);
      note.setText(sel === 1 && o.hood ? `The ${o.name} outfit has its own hood.` : sel === 4 && lock.length ? 'Locked · ' + lock[0] + (lock.length > 1 ? ` (+${lock.length - 1} more)` : '') : '');
      Art.buildPlayer(this); pv.setTexture('p_player_down_0');
    };
    const cyc = (d) => {
      if (sel === 1) L.hood = (L.hood + d + HOODS.length) % HOODS.length;
      else if (sel === 2) L.skin = (L.skin + d + SKINS.length) % SKINS.length;
      else if (sel === 3) L.visor = (L.visor + d + VISORS.length) % VISORS.length;
      else if (sel === 4) { const open = outs.filter(outfitOpen); S.outfit = open[(open.indexOf(S.outfit) + d + open.length) % open.length]; }
      else return false;
      return true;
    };
    draw();
    while (!done) {
      const r = await until(ui, () => {
        if (act) { const a = act; act = null; return a; }
        for (const b of ['up', 'down', 'left', 'right', 'a', 'b']) if (Input.take(b)) return b;
      });
      if (r === 'up' || r === 'down') { sel = (sel + (r === 'up' ? -1 : 1) + labels.length) % labels.length; Sound.sfx('move'); }
      else if (r === 'left' || r === 'right') { if (cyc(r === 'left' ? -1 : 1)) Sound.sfx('move'); }
      else if (r === 'b' || (r === 'a' && sel === 5)) { Sound.sfx('back'); done = true; }
      else if (r === 'a' && sel === 0) { c.setVisible(false); S.name = await nameEntry(ui, { start: S.name }); c.setVisible(true); }
      else if (r === 'a') { if (cyc(1)) Sound.sfx('move'); }
      if (!done) draw();
    }
    c.destroy(); this.inProfile = false;
    this.player.setTexture(`p_player_${S.dir}_0`);
    saveGame();
  }
  async teamMenu() {
    const S = G.state; let sel = 0;
    for (;;) {
      const r = await teamScreen(this.ui, { start: sel, keep: true });
      if (r.i < 0) { r.close(); return; }
      sel = r.i;
      const c = S.team[r.i];
      const a = await menu(this.ui, { items: ['SUMMARY', { label: 'SWITCH', disabled: S.team.length < 2 }, 'ITEM', 'BACK'], w: 140, x: W - 150, y: Math.min(200, 40 + r.i * 46), depth: 1250 });
      r.close();
      if (a === 0) await summaryScreen(this.ui, c);
      if (a === 2) await this.heldMenu(c);
      if (a === 1) {
        const j = await teamScreen(this.ui, { start: r.i, mark: r.i, title: `Switch ${sp(c.id).name} with?`, hint: 'Z swap · X cancel' });
        if (j >= 0 && j !== r.i) { S.team[r.i] = S.team[j]; S.team[j] = c; sel = j; }
      }
    }
  }
  async heldMenu(c) {
    const S = G.state, n = sp(c.id).name;
    const items = c.held ? ['GIVE', 'TAKE', 'BACK'] : ['GIVE', 'BACK'];
    this.dlg.show(c.held ? `${n} is holding a ${ITEMS[c.held].name}.` : `${n} isn't holding anything.`);
    const i = await menu(this.ui, { items, w: 110, x: W - 116, y: 8, depth: 1250 });
    if (i === 0) { const k = await bagPicker(this.ui, { pockets: ['held'], title: 'Give' }); if (k) await this.giveHeld(c, k); }
    if (i === 1 && c.held) { const k = c.held; delete c.held; addItem(k); Sound.sfx('select'); await this.dlg.say(`Took the ${ITEMS[k].name} from ${n}.`); }
    this.dlg.hide();
  }
  async giveHeld(c, k) {
    const S = G.state, n = sp(c.id).name, old = c.held;
    if (old === k) { await this.dlg.say(`${n} is already holding a ${ITEMS[k].name}.`); return; }
    S.bag[k]--; c.held = k; if (old) addItem(old);
    Sound.sfx('select');
    await this.dlg.say(old ? `${n} swapped its ${ITEMS[old].name} for the ${ITEMS[k].name}.` : `${n} is now holding the ${ITEMS[k].name}.`);
  }
  async bagMenu() {
    const S = G.state;
    for (;;) {
      const k = await bagPicker(this.ui);
      if (!k) break;
      const it = ITEMS[k];
      if (it.cat === 'core') { await this.dlg.say('Cores are thrown in battle, at weakened wild Mythcodes.'); continue; }
      if (it.cat === 'battle') { await this.dlg.say('Battle items can only be used during a battle.'); continue; }
      if (k === 'expshare') { S.expShare = !S.expShare; Sound.sfx(S.expShare ? 'up' : 'down'); await this.dlg.say(`EXP Share turned ${S.expShare ? 'ON. Your whole team will share EXP.' : 'OFF.'}`); continue; }
      if (k === 'tmap') { await readMaps(this); continue; }
      if (it.cat === 'disc') { await teachDisc(this, k); continue; }
      if (it.cat === 'script') { await this.dlg.say(it.desc); await this.dlg.say('Run scripts from the Bag during a battle. Compile or delete them at a Cloud terminal.'); continue; }
      if (it.cat === 'key') {
        const ab = Object.keys(FIELD).find(a => FIELD[a].sigil === k), u = ab && fieldUser(ab);
        await this.dlg.say(it.desc);
        if (ab) await this.dlg.say(u ? `${sp(u.id).name} can use ${FIELD[ab].name} out in the field.` : `Nobody on your team can use ${FIELD[ab].name} yet. You need a ${FIELD[ab].types.join(' or ')} Mythcode.`);
        continue;
      }
      if (it.cat === 'held') {
        const t = await teamScreen(this.ui, { title: `Give ${it.name} to which Mythcode?` });
        if (t >= 0) await this.giveHeld(S.team[t], k);
        continue;
      }
      const t = await teamScreen(this.ui, { title: `Use ${it.name} on which Mythcode?` });
      if (t < 0) continue;
      const c = S.team[t], why = itemProblem(k, c);
      if (why) { Sound.sfx('bump'); await this.dlg.say(why); continue; }
      S.bag[k]--;
      if (it.cat === 'evo') {
        await evolveFx(this.ui, m => this.dlg.say(m), c, sp(c.id).evo.to);
        saveGame(); await this.checkCodex(); continue;
      }
      Sound.sfx('heal');
      await this.dlg.say(applyItem(k, c));
    }
    this.dlg.hide();
  }
  // ---------- new game ----------
  async intro() {
    const S = G.state;
    await this.talk([
      "VESNA: Ah, you're awake. Welcome to the Circuit Grove, young Netwalker.",
      'Long ago the old myths faded from the world. But they never truly died... they were uploaded.',
      'Now they roam the Network as Mythcodes: half spirit, half program.',
      "But I'm rambling. Tell me, who are you?",
    ]);
    await this.profile(true);
    const egg = nameEgg();
    if (egg) { Sound.sfx('select'); await this.talk(egg); }
    await this.talk([
      egg ? 'VESNA: Well then, {name}. Let\'s begin.' : "VESNA: {name}. A good name. The Network will remember it.",
      'Deep in the Server Shrine, the Guardian Ouroboot is trapped in an endless boot loop. Its glitches are corrupting everything.',
      'No Netwalker travels alone. Choose your partner.',
    ]);
    const id = await this.starterPick();
    const c = makeCreature(id, 5); c.fr = 120; S.team.push(c); S.seen[id] = true; S.caught[id] = true; S.flags.starter = id;
    Sound.sfx('caught');
    await this.talk([`{name} bound ${sp(id).name}!`, `${sp(id).name} already seems fond of you. It will follow you wherever you go.`]);
    this.placePartner();
    await this.rivalsArrive(id);
    await this.talk([
      'VESNA: Take these as well: five Cores and three Patches.',
      'Wild Mythcodes hide in the flickering static grass. Weaken one, then throw a Core to bind it.',
      'Open the menu with C (or the MENU button) to check your team and the Codex. Now head east, toward the Shrine!',
    ]);
    saveGame();
  }
  async rivalsArrive(id) {
    const S = G.state, [kp, mp] = RIVAL_PICK[id];
    S.seen[kp] = S.seen[mp] = true;
    const mk = (look, ty) => { const s = this.add.image((S.x + 12) * 16 + 8, ty * 16 + 16, `p_${look}_left_0`).setOrigin(0.5, 1).setDepth(ty * 16 + 16); this.objs.push(s); return s; };
    const kade = mk('kade', S.y), mira = mk('mira', S.y + 1);
    S.dir = 'right'; this.player.setTexture('p_player_right_0');
    await Promise.all([tween(this, { targets: kade, x: (S.x + 2) * 16 + 8, duration: 900 }), tween(this, { targets: mira, x: (S.x + 3) * 16 + 8, duration: 1050 })]);
    await this.talk([
      'VESNA: Ah, right on time. These two are my other students.',
      `KADE: Name's Kade. I'll take ${sp(kp).name}. ${RIVAL_WHY[kp]} Your ${sp(id).name} doesn't stand a chance.`,
      `MIRA: Hi, I'm Mira! Then ${sp(mp).name} comes with me. I want to understand how Mythcodes think... how they feel.`,
      "KADE: Feelings. Ugh. Strength is what matters. I'll be waiting at the east edge of the Grove, newbie.",
      "MIRA: Don't mind him. See you out there!",
    ]);
    await Promise.all([tween(this, { targets: kade, x: (S.x + 14) * 16, alpha: 0, duration: 700 }), tween(this, { targets: mira, x: (S.x + 14) * 16, alpha: 0, duration: 900 })]);
    kade.destroy(); mira.destroy();
  }
  async starterPick() {
    const ui = this.ui, ids = ['kitsunode', 'phoenixel', 'dryadio'];
    const c = ui.add.container(0, 0).setDepth(1100);
    c.add(panel(ui, 16, 12, 448, 214));
    c.add(txt(ui, W / 2, 20, 'Choose your partner', { size: 22, color: COL.cyan, ox: 0.5 }));
    let sel = 0, tapped;
    const sprs = ids.map((id, i) => {
      const x = 90 + i * 150, s = sp(id);
      const hl = ui.add.rectangle(x, 128, 132, 170, 0x2c2348).setStrokeStyle(2, COL.border); c.add(hl);
      const im = ui.add.image(x, 152, 'cr_' + id).setOrigin(0.5, 1).setScale(3); c.add(im);
      c.add(txt(ui, x, 160, s.name, { size: 20, ox: 0.5 }));
      const ch = chips(ui, 0, 186, s.types); let wsum = 0; ch.each(k => { wsum += k.w; }); ch.x = x - wsum / 2; c.add(ch);
      const z = ui.add.zone(x - 66, 44, 132, 170).setOrigin(0).setInteractive({ useHandCursor: true }); c.add(z);
      z.on('pointerdown', () => { tapped = i; });
      return { im, hl };
    });
    const show = () => {
      sprs.forEach((o, i) => { o.hl.setVisible(i === sel); o.im.setAlpha(i === sel ? 1 : 0.5); });
      ui.tweens.killTweensOf(sprs.map(o => o.im)); sprs.forEach(o => { o.im.y = 152; });
      ui.tweens.add({ targets: sprs[sel].im, y: 146, yoyo: true, repeat: -1, duration: 260 });
      const s = sp(ids[sel]); this.dlg.show(`${s.name}: ${s.desc}`);
    };
    for (;;) {
      show();
      const r = await until(ui, () => {
        if (tapped !== undefined) { const k = tapped; tapped = undefined; if (k === sel) { Sound.sfx('select'); return sel; } sel = k; Sound.sfx('move'); show(); return; }
        if (Input.take('left')) { sel = (sel + 2) % 3; Sound.sfx('move'); show(); }
        if (Input.take('right')) { sel = (sel + 1) % 3; Sound.sfx('move'); show(); }
        if (Input.take('a')) { Sound.sfx('select'); return sel; }
      });
      ui.tweens.killTweensOf(sprs.map(o => o.im));
      this.dlg.show(`Choose ${sp(ids[r]).name} as your partner?`);
      if (await yesNo(ui)) { c.destroy(); this.dlg.hide(); return ids[r]; }
    }
  }
}

// ---------- Title ----------
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    const g = this.add.graphics();
    for (let i = 0; i < 20; i++) { g.fillStyle(lerpCol(0x0e0a1a, 0x2a1f45, i / 19), 1); g.fillRect(0, i * 10, W, 10); }
    g.fillStyle(0x1a1430, 1); g.fillRect(0, 200, W, 120);
    g.lineStyle(1, 0x5ef2d6, 0.25);
    for (let k = 1; k < 10; k++) g.lineBetween(0, 200 + k * k * 1.4, W, 200 + k * k * 1.4);
    for (let k = -12; k <= 12; k++) g.lineBetween(240 + k * 12, 200, 240 + k * 60, H);
    for (let i = 0; i < 60; i++) { g.fillStyle(0xffffff, 0.2 + Math.random() * 0.6); g.fillRect(Math.random() * W, Math.random() * 190, 1, 1); }
    const big = this.add.image(W / 2, 205, 'cr_ouroboot').setOrigin(0.5, 1).setScale(5.5).setAlpha(0.22);
    this.tweens.add({ targets: big, angle: 360, duration: 60000, repeat: -1 });
    big.setOrigin(0.5, 0.5).setPosition(W / 2, 120);
    ['kitsunode', 'phoenixel', 'dryadio'].forEach((id, i) => {
      const s = this.add.image(120 + i * 120, 236, 'cr_' + id).setOrigin(0.5, 1).setScale(2.5);
      if (i === 0) s.setFlipX(true);
      this.tweens.add({ targets: s, y: 230, yoyo: true, repeat: -1, duration: 700 + i * 130, ease: 'Sine.inOut' });
    });
    txt(this, W / 2 + 3, 46, 'MYTHCODE', { size: 72, color: '#ff5fa2', ox: 0.5 });
    txt(this, W / 2, 43, 'MYTHCODE', { size: 72, color: '#5ef2d6', ox: 0.5, stroke: '#140f22', sw: 6 });
    txt(this, W / 2, 118, 'Bind the myths that live in the machine', { size: 18, color: '#e8e0ff', ox: 0.5 });
    this.prompt = txt(this, W / 2, 272, 'Tap or press Z to start', { size: 20, ox: 0.5, color: '#ffd34d', stroke: '#140f22' });
    this.tweens.add({ targets: this.prompt, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });
    txt(this, W / 2, 300, 'Z confirm · X back · C menu · M sound', { size: 16, color: COL.dim, ox: 0.5 });
    this.input.on('pointerdown', () => { this.tapped = true; });
    Sound.music('title');
    this.go();
  }
  async go() {
    await until(this, () => (Eggs.titleKeys(this) || Input.take('menu') || this.tapped) ? true : undefined);
    Sound.unlock(); Sound.music('title'); Sound.sfx('select');
    this.prompt.destroy();
    let save = loadGame(), start = 0;
    for (;;) {
      const items = save ? ['CONTINUE', 'NEW GAME', 'BACKUP', 'SETTINGS'] : ['NEW GAME', 'LOAD BACKUP', 'SETTINGS'];
      const i = start = await menu(this, { items, start, cols: 2, colW: 124, rowH: 22, x: W / 2 - 134, y: 238, w: 268, cancel: false, size: 20 });
      if (items[i] === 'SETTINGS') { await settingsScreen(this); continue; }
      if (items[i].endsWith('BACKUP')) { const r = await titleBackup(save); if (r) { save = r; start = 0; } continue; }
      if (items[i] === 'CONTINUE') { G.state = save; break; }
      if (save) {
        const d = new Dialog(this, { y: 150, h: 70 });
        await d.say('Start a new game? Your saved progress will be overwritten.', { noWait: true });
        const ok = await yesNo(this, { y: 76 }); d.c.destroy();
        if (!ok) continue;
      }
      G.state = newState(); break;
    }
    Eggs.applyTitle();
    this.cameras.main.fadeOut(300); await wait(this, 330);
    this.scene.launch('UI');
    this.scene.start('World');
  }
}

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const go = () => { Art.build(this); buildShopArt(this); document.body.classList.add('ready'); this.scene.start('Title'); };
    const f = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('16px VT323'), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
    f.then(go, go);
  }
}

window.game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W, height: H, pixelArt: true, backgroundColor: '#140f22',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { keyboard: false, activePointers: 3 },
  scene: [BootScene, TitleScene, WorldScene, UIScene, BattleScene, DoubleScene],
});
game.events.on('poststep', () => Input.clear());
bindTouchPad();

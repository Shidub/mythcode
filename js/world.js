'use strict';
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

// ---------- Overlay scene for world dialogs, menus, banners ----------
class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }
  create() { this.dlg = new Dialog(this); this.bars = []; }
  banner(name, ms = 1600) {
    const c = this.add.container(0, -40).setDepth(950);
    const t = txt(this, W / 2, 12, name, { size: 20, ox: 0.5 });
    c.add(panel(this, W / 2 - t.width / 2 - 18, 4, t.width + 36, 32)); c.add(t);
    this.tweens.add({ targets: c, y: 4, duration: 300, ease: 'Back.out', hold: ms, yoyo: true, onComplete: () => c.destroy() });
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
}

// ---------- Overworld ----------
class WorldScene extends Phaser.Scene {
  constructor() { super('World'); }
  create() {
    this.ui = this.scene.get('UI');
    this.objs = []; this.npcs = []; this.busy = false; this.moving = false; this.bumpAt = 0;
    const S = G.state;
    this.enter(S.map, S.x, S.y, S.dir);
    this.time.addEvent({ delay: 180, loop: true, callback: () => this.sparkle() });
    this.cameras.main.fadeIn(300);
    if (!S.team.length) { this.busy = true; this.time.delayedCall(500, () => this.lock(() => this.intro())); }
  }
  get dlg() { return this.ui.dlg; }

  enter(id, x, y, dir) {
    this.objs.forEach(o => o.destroy()); this.objs = []; this.npcs = [];
    const S = G.state, M = MAPS[id];
    this.M = M; S.map = id; S.x = x; S.y = y; if (dir) S.dir = dir;
    this.mw = M.rows[0].length; this.mh = M.rows.length;
    this.objs.push(this.add.image(0, 0, 'map_' + id).setOrigin(0).setDepth(-10));
    M.rows.forEach((row, ty) => [...row].forEach((ch, tx) => {
      if (M.objs[ch]) this.spawn(M.objs[ch], tx, ty);
      if (ch === '%' && S.flags[this.sealKey(tx, ty)]) this.objs.push(this.add.image(tx * 16, ty * 16, 'ground_' + M.theme).setOrigin(0).setDepth(-9));
    }));
    this.player = this.add.image(0, 0, 'p_player_down_0').setOrigin(0.5, 1);
    this.objs.push(this.player);
    this.placePlayer();
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.mw * 16, this.mh * 16); cam.startFollow(this.player, true, 1, 1); cam.setRoundPixels(true);
    Sound.music(M.music);
    if (this.ui.dlg) this.ui.banner(M.name);
  }
  spawn(def, tx, ty) {
    const S = G.state; let x = tx, y = ty, spr;
    if (def.kind === 'trainer' && S.flags[def.id]) { x = def.after.x; y = def.after.y; }
    if (def.kind === 'guardian' && S.caught.ouroboot) return;
    if (def.kind === 'cache' && S.flags[def.id]) return;
    if (def.kind === 'cache') {
      spr = this.add.image(x * 16 + 8, y * 16 + 16, 'cache').setOrigin(0.5, 1);
      this.tweens.add({ targets: spr, y: '-=2', yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    } else if (def.kind === 'heal' || def.kind === 'cloud') spr = this.add.image(x * 16 + 8, y * 16 + 16, def.kind).setOrigin(0.5, 1);
    else if (def.kind === 'guardian') {
      const glow = this.add.ellipse(x * 16 + 8, y * 16, 44, 44, 0xff5fa2, 0.2); this.objs.push(glow);
      this.tweens.add({ targets: glow, scale: 1.3, alpha: 0.05, yoyo: true, repeat: -1, duration: 900 });
      spr = this.add.image(x * 16 + 8, y * 16 + 16, 'cr_ouroboot').setOrigin(0.5, 1);
      this.tweens.add({ targets: spr, y: '-=3', yoyo: true, repeat: -1, duration: 800, ease: 'Sine.inOut' });
      def.glow = glow;
    } else spr = this.add.image(x * 16 + 8, y * 16 + 16, `p_${def.look}_down_0`).setOrigin(0.5, 1);
    spr.setDepth(y * 16 + 16);
    this.objs.push(spr);
    this.npcs.push({ def, x, y, spr });
  }
  placePlayer() {
    const S = G.state;
    this.player.setPosition(S.x * 16 + 8, S.y * 16 + 16).setTexture(`p_player_${S.dir}_0`).setDepth(S.y * 16 + 16.5);
  }
  npcAt(x, y) { return this.npcs.find(n => (n.x === x && n.y === y) || (n.def.kind === 'guardian' && n.y === y && Math.abs(n.x - x) <= 1)); }
  tileAt(x, y) { return (x < 0 || y < 0 || x >= this.mw || y >= this.mh) ? '#' : this.M.rows[y][x]; }
  solid(x, y) {
    const c = this.tileAt(x, y);
    if (c === '#' || c === '~' || this.npcAt(x, y)) return true;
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

  update(time) {
    if (this.busy || this.moving) return;
    const S = G.state;
    if (Input.take('menu')) { Sound.sfx('select'); this.lock(() => this.startMenu()); return; }
    if (Input.take('dev') && S.team.length) { Sound.sfx('select'); this.lock(() => devMenu(this)); return; }
    if (Input.take('a')) {
      const [dx, dy] = DIRS[S.dir], n = this.npcAt(S.x + dx, S.y + dy);
      if (n) { this.lock(() => this.interact(n)); return; }
      const ab = this.fieldAt(S.x + dx, S.y + dy);
      if (ab && this.solid(S.x + dx, S.y + dy)) { this.lock(() => this.fieldTile(ab, S.x + dx, S.y + dy)); return; }
    }
    Input.take('b');
    const d = Input.dir();
    if (!d) return;
    S.dir = d;
    const [dx, dy] = DIRS[d], nx = S.x + dx, ny = S.y + dy;
    this.player.setTexture(`p_player_${d}_0`);
    if (this.solid(nx, ny)) { if (time > this.bumpAt) { Sound.sfx('bump'); this.bumpAt = time + 350; } return; }
    const ab = this.fieldAt(nx, ny);
    if (ab && ab !== 'decrypt' && this.fieldAt(S.x, S.y) !== ab) { const u = fieldUser(ab); Sound.sfx('warp'); this.ui.banner(`${sp(u.id).name} used ${FIELD[ab].name}!`, 900); }
    this.moving = true;
    this.player.setTexture(`p_player_${d}_1`);
    this.tweens.add({ targets: this.player, x: nx * 16 + 8, y: ny * 16 + 16, duration: 150,
      onUpdate: () => this.player.setDepth(this.player.y + 0.5),
      onComplete: () => { S.x = nx; S.y = ny; this.player.setTexture(`p_player_${d}_0`); this.moving = false; this.afterStep(); } });
  }
  afterStep() {
    const S = G.state, ch = this.tileAt(S.x, S.y);
    if (this.M.warps && this.M.warps[ch]) { this.lock(() => this.warp(this.M.warps[ch])); return; }
    if (ch === ';' && S.team.length && Math.random() < ENC_RATE[DEV.enc]) this.lock(() => this.wild());
  }
  async warp(w) {
    Sound.sfx('warp');
    this.cameras.main.fadeOut(220); await wait(this, 240);
    this.enter(w.to, w.x, w.y, w.dir);
    this.cameras.main.fadeIn(260);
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
    } else if (k === 'cloud') await this.cloud();
    else if (k === 'shop') await this.shop(n);
    else if (k === 'elder') await this.elder(n);
    else if (k === 'talk') { this.faceNpc(n); await this.talk(n.def.lines); }
    else if (k === 'trainer') await this.trainer(n);
    else if (k === 'guardian') await this.guardian(n);
    else if (k === 'cache') await this.openCache(n);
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
      this.scene.launch('Battle', Object.assign({ theme: this.M.theme }, cfg, { onEnd: r => {
        this.scene.stop('Battle'); this.scene.resume('World');
        this.cameras.main.fadeIn(250);
        Sound.music(this.M.music); saveGame(); res(r);
      } }));
      this.scene.pause('World');
      setTimeout(() => this.ui.clearTransition(), 60);
    });
  }
  async wild() {
    const M = this.M, tot = M.enc.reduce((a, e) => a + e[1], 0);
    let r = Math.random() * tot, id = M.enc[0][0];
    for (const [s, w] of M.enc) { if ((r -= w) < 0) { id = s; break; } }
    const foe = makeCreature(id, Phaser.Math.Between(M.lv[0], M.lv[1]));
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
    this.enter(S.respawn.map, S.respawn.x, S.respawn.y, 'down');
    this.cameras.main.fadeIn(300);
    saveGame();
    await this.talk(['Your team has been restored. Half your credits were lost in the crash.']);
  }
  async checkCodex() {
    const S = G.state;
    if (!S.flags.codexDone && caughtCount() === SPECIES.length) {
      S.flags.codexDone = true; saveGame(); Sound.sfx('victory');
      await this.talk([`Your Codex is complete! All ${SPECIES.length} Mythcodes bound.`, 'You are a true Master Netwalker. Thank you for playing!']);
    }
  }
  async trainer(n) {
    const S = G.state, id = n.def.id, tr = TRAINERS[id];
    this.faceNpc(n);
    if (S.flags[id]) { await this.talk(tr.after); return; }
    await this.talk(tr.before);
    const res = await this.battle({ kind: 'trainer', trainer: id, foes: tr.team.map(([s, l]) => makeCreature(s, l)) });
    if (res === 'win') {
      S.flags[id] = true; n.x = n.def.after.x; n.y = n.def.after.y;
      await tween(this, { targets: n.spr, x: n.x * 16 + 8, y: n.y * 16 + 16, duration: 400 });
      n.spr.setDepth(n.y * 16 + 16); n.spr.setTexture(`p_${n.def.look}_down_0`);
      if (tr.gift) { addItem(tr.gift[0], tr.gift[1]); Sound.sfx('caught'); await this.talk([tr.giftLine, `You received a ${ITEMS[tr.gift[0]].name}!`]); }
      saveGame();
      await this.checkCodex();
    } else if (res === 'lose') await this.whiteout();
  }
  async guardian(n) {
    const S = G.state;
    if (!S.flags.guardian) {
      await this.talk(['A colossal serpent of light coils around the altar.', 'Its tail is caught in its own jaws. It reboots... and reboots... and reboots...', 'OUROBOOT: ...LOOP. DETECTED. INTRUDER. WILL. BE. RECOMPILED.']);
      const boss = makeCreature('ouroboot', 22); boss.boost = 1.4; boss.hp = stats(boss).hp;
      const res = await this.battle({ kind: 'boss', trainer: 'guardian', foes: [boss] });
      if (res === 'win') { S.flags.guardian = true; saveGame(); await this.ending(); await this.checkCodex(); }
      else if (res === 'lose') await this.whiteout();
      return;
    }
    await this.talk(['The Guardian rests on the altar, its loop finally broken.', 'It watches you calmly, as if waiting to see whether you can bind it.']);
    if (!await this.ask('Challenge Ouroboot?')) return;
    const res = await this.battle({ kind: 'wild', legend: true, foes: [makeCreature('ouroboot', 25)] });
    if (res === 'caught') {
      n.spr.destroy(); if (n.def.glow) n.def.glow.destroy();
      this.npcs.splice(this.npcs.indexOf(n), 1);
      await this.checkCodex();
    } else if (res === 'lose') await this.whiteout();
    else if (res === 'win') await this.talk(['Ouroboot dissolves... then reforms on the altar a moment later. Loops are hard to end.']);
  }
  async ending() {
    Sound.music('title');
    this.cameras.main.flash(900, 255, 255, 255);
    this.ui.banner('NETWORK STABILIZED', 3200);
    await this.talk([
      "Ouroboot's jaws loosen. For the first time in an age, the loop breaks.",
      'A wave of clean light rolls out across the Network. The static grass falls quiet.',
      'You stabilized the Network! Thank you for playing the first chapter of Mythcode.',
      `Your journey isn't over: bind all ${SPECIES.length} Mythcodes to complete the Codex. The Guardian still waits at the altar...`,
    ]);
    Sound.music(this.M.music);
  }

  // ---------- NPCs ----------
  async elder(n) {
    this.faceNpc(n);
    const S = G.state;
    if (S.flags.guardian) { await this.talk(['VESNA: You broke the loop. The whole Network breathes easier.', `VESNA: Your Codex shows ${caughtCount()} of ${SPECIES.length} Mythcodes bound. Keep going!`]); return; }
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
    const S = G.state, keys = STOCK[n.def.stock || 'basic'];
    await this.dlg.say('MERCHANT: Cores, Patches, the finest firmware. What do you need?', { noWait: true });
    let start = 0;
    for (;;) {
      const i = await menu(this.ui, { title: `Credits: ${S.credits}`, items: keys.map(k => `${ITEMS[k].name.padEnd(15)}${String(ITEMS[k].price).padStart(5)}`), w: 236, x: W - 242, y: 8, start, max: 9,
        onMove: k => this.dlg.show(`${ITEMS[keys[k]].desc} You have ${S.bag[keys[k]] || 0}.`) });
      if (i < 0) break;
      start = i;
      const k = keys[i], it = ITEMS[k];
      if (S.credits < it.price) { Sound.sfx('bump'); this.dlg.show("MERCHANT: You're short on credits, friend."); await wait(this.ui, 900); continue; }
      S.credits -= it.price; addItem(k); Sound.sfx('buy');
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
      const S = G.state;
      const i = await menu(this.ui, { title: `${S.credits} credits`, items: ['TEAM', 'CODEX', 'BAG', 'SAVE', Sound.muted ? 'SOUND: OFF' : 'SOUND: ON', { label: 'DEV', color: COL.pink }, 'CLOSE'], w: 140, x: W - 146, y: 8, start });
      if (i < 0 || i === 6) return;
      start = i;
      if (i === 5) { await devMenu(this); return; }
      if (i === 0) await this.teamMenu();
      if (i === 1) await codexScreen(this.ui);
      if (i === 2) await this.bagMenu();
      if (i === 3) { const ok = saveGame(); Sound.sfx('save'); await this.dlg.say(ok ? 'Progress saved in this browser.' : 'Saving is not available in this browser.'); this.dlg.hide(); }
      if (i === 4) Sound.toggle();
    }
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
      'Deep in the Server Shrine, the Guardian Ouroboot is trapped in an endless boot loop. Its glitches are corrupting everything.',
      'No Netwalker travels alone. Choose your partner.',
    ]);
    const id = await this.starterPick();
    const c = makeCreature(id, 5); S.team.push(c); S.seen[id] = true; S.caught[id] = true;
    Sound.sfx('caught');
    await this.talk([
      `You bound ${sp(id).name}!`,
      'VESNA: Take these as well: five Cores and three Patches.',
      'Wild Mythcodes hide in the flickering static grass. Weaken one, then throw a Core to bind it.',
      'Open the menu with C (or the MENU button) to check your team and the Codex. Now head east, toward the Shrine!',
    ]);
    saveGame();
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
    await until(this, () => (Input.take('a') || Input.take('menu') || this.tapped) ? true : undefined);
    Sound.unlock(); Sound.music('title'); Sound.sfx('select');
    this.prompt.destroy();
    const save = loadGame(), items = save ? ['CONTINUE', 'NEW GAME'] : ['NEW GAME'];
    for (;;) {
      const i = await menu(this, { items, x: W / 2 - 75, y: 246, w: 150, cancel: false, size: 20 });
      if (items[i] === 'CONTINUE') { G.state = save; break; }
      if (save) {
        const d = new Dialog(this, { y: 150, h: 70 });
        await d.say('Start a new game? Your saved progress will be overwritten.', { noWait: true });
        const ok = await yesNo(this, { y: 76 }); d.c.destroy();
        if (!ok) continue;
      }
      G.state = newState(); break;
    }
    this.cameras.main.fadeOut(300); await wait(this, 330);
    this.scene.launch('UI');
    this.scene.start('World');
  }
}

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const go = () => { Art.build(this); document.body.classList.add('ready'); this.scene.start('Title'); };
    const f = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('16px VT323'), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
    f.then(go, go);
  }
}

window.game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W, height: H, pixelArt: true, backgroundColor: '#140f22',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { keyboard: false, activePointers: 3 },
  scene: [BootScene, TitleScene, WorldScene, UIScene, BattleScene],
});
game.events.on('poststep', () => Input.clear());
bindTouchPad();

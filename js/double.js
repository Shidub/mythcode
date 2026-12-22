'use strict';
// Double battles: two Mythcodes a side. The player's side can be two of their own,
// or one of theirs plus an ally Netwalker's (controlled by the AI).
const DSLOT = {
  foe: [{ x: 318, y: 132, s: 2.4 }, { x: 424, y: 118, s: 2.4 }],
  me:  [{ x: 92, y: 236, s: 2.6 }, { x: 206, y: 244, s: 2.6 }],
};

class DoubleScene extends BattleScene {
  constructor() { super('Double'); }
  create() {
    applyBattleSpeed(this);
    const C = this.cfg, S = G.state;
    this.th = BTHEME[C.theme] || BTHEME.grove;
    this.stage = new Map(); this.disp = {}; this.runTries = 0;
    ENV.weather = C.weather || 'clear'; ENV.tod = C.tod || 'day'; ENV.night = ENV.tod === 'night'; ENV.invert = !!C.invert;
    this.drawBg();
    this.drawEnv();
    this.dlg = new Dialog(this);
    this.foeScale = 2.4;
    this.allyTeam = C.ally ? C.ally.team : null;
    const own = S.team.filter(c => c.hp > 0);
    const mine = this.allyTeam ? [own[0], this.allyTeam.find(c => c.hp > 0)] : [own[0], own[1] || null];
    const foes = C.foes.filter(f => f.hp > 0);
    this.slots = {
      me: mine.map((c, i) => this.mkSlot(c, true, i, this.allyTeam && i === 1 ? 'ally' : 'player')),
      foe: [0, 1].map(i => this.mkSlot(foes[i] || null, false, i, 'foe')),
    };
    this.used = new Set(mine.filter(c => c && this.owned(c)));
    this.mine = mine[0]; this.foe = foes[0];
    this.run();
  }
  mkSlot(c, mine, i, owner) {
    const P = DSLOT[mine ? 'me' : 'foe'][i];
    const spr = this.add.image(P.x, P.y, c ? Art.tex(c) : 'px').setOrigin(0.5, 1).setScale(P.s).setFlipX(mine).setVisible(false).setDepth(10 + i);
    const box = this.add.container(0, 0).setDepth(20);
    return { c, spr, box, mine, i, owner, P };
  }
  drawBg() {
    // reuse the single-battle backdrop, then paint double platforms over the single ones
    super.drawBg();
    const t = this.th, g = this.add.graphics().setDepth(1);
    const cover = (x, y, w, h) => { g.fillStyle(t.ground, 1); g.fillEllipse(x, y + 2, w + 8, h + 8); };
    cover(FOE.x, FOE.y - 6, 170, 34); cover(ME.x, ME.y - 6, 190, 38);
    g.lineStyle(1, t.grid, 0.22);
    for (let k = 1; k < 12; k++) { const y = 118 + k * k * 1.6; g.lineBetween(0, y, W, y); }
    const plat = (x, y, w, h) => { g.fillStyle(0x000000, 0.25); g.fillEllipse(x, y + 3, w, h); g.fillStyle(t.plat, 1); g.fillEllipse(x, y, w, h); g.lineStyle(2, t.grid, 0.6); g.strokeEllipse(x, y, w - 14, h - 8); };
    for (const P of DSLOT.foe) plat(P.x, P.y - 5, 120, 26);
    for (const P of DSLOT.me) plat(P.x, P.y - 5, 130, 28);
  }

  // ---------- slots ----------
  all() { return [...this.slots.me, ...this.slots.foe]; }
  slotOf(c) { return this.all().find(s => s.c === c) || null; }
  sprOf(c) { const s = this.slotOf(c); return s ? s.spr : this.add.image(-100, -100, 'px'); }
  actives() { return this.all().filter(s => s.c && s.c.hp > 0).map(s => [s.c, s.mine]); }
  onField(c) { return !!this.slotOf(c); }
  alive(side) { return this.slots[side].filter(s => s.c && s.c.hp > 0); }
  label(c, mine) {
    const n = cname(c), s = this.slotOf(c);
    if (s && s.owner === 'ally') return `${this.cfg.ally.name}'s ${n}`;
    return mine ? n : 'Foe ' + n;
  }

  // ---------- boxes ----------
  boxes() { for (const s of this.all()) this.drawBox(s); this.drawRoster(); }
  drawFoeBox() { this.boxes(); }
  drawMyBox() { this.boxes(); }
  drawBox(s) {
    const b = s.box; b.removeAll(true);
    const c = s.c; if (!c) return;
    const x = s.mine ? 266 : 10, y = s.mine ? 144 + s.i * 46 : 8 + s.i * 46, w = 206;
    const sc = sp(c.id), tag = s.owner === 'ally' ? COL.pink : null;
    b.add(panel(this, x, y, w, 42, tag ? { accent: tag } : undefined));
    b.add(txt(this, x + 10, y + 2, sc.name, { size: 17, fit: 120, color: c.gl ? '#ffd34d' : tag || COL.text }));
    b.add(txt(this, x + w - 10, y + 2, 'Lv' + c.lvl, { size: 16, color: COL.cyan, ox: 1 }));
    const tg = statusTag(this, x + w - 58, y + 4, c); if (tg) { tg.x = x + w - 50 - (tg.w || 26); b.add(tg); }
    s.hpG = this.add.graphics(); b.add(s.hpG);
    if (s.mine) { s.hpT = txt(this, x + w - 10, y + 20, '', { size: 14, ox: 1 }); b.add(s.hpT); } else s.hpT = null;
    if (this.disp[c.uid] === undefined) this.disp[c.uid] = c.hp;
    this.redrawSlot(s);
  }
  redrawSlot(s) {
    if (!s.hpG || !s.c) return;
    const c = s.c, mx = stats(c).hp, v = this.disp[c.uid] ?? c.hp, x = s.mine ? 276 : 20, y = s.mine ? 144 + s.i * 46 : 8 + s.i * 46;
    s.hpG.clear(); bar(s.hpG, x, y + 28, s.mine ? 118 : 182, 5, v / mx);
    if (s.hpT) s.hpT.setText(`${Math.ceil(v)}/${mx}`);
  }
  redrawHp() { for (const s of this.all()) this.redrawSlot(s); }
  redrawExp() {}
  animExp() { return Promise.resolve(); }
  animHp(c) {
    const s = this.slotOf(c);
    if (!s) return Promise.resolve();
    const from = this.disp[c.uid] ?? c.hp, to = c.hp;
    return new Promise(r => this.tweens.addCounter({ from, to, duration: Math.min(900, Math.abs(from - to) * 22 + 200),
      onUpdate: tw => { this.disp[c.uid] = tw.getValue(); this.redrawSlot(s); },
      onComplete: () => { this.disp[c.uid] = to; this.redrawSlot(s); r(); } }));
  }
  drawRoster() {
    if (!this.roster) this.roster = this.add.container(0, 0).setDepth(20);
    const c = this.roster, foes = this.cfg.foes, down = foes.filter(f => f.hp <= 0).length;
    c.removeAll(true);
    c.add(txt(this, 12, 100, `${TRAINERS[this.cfg.trainer].name.toUpperCase()} · ${foes.length - down} left`, { size: 15, color: COL.pink }));
  }

  // ---------- flow ----------
  async appear(s, anim = true) {
    if (!s.c) return;
    this.markSeen(s.c);
    s.spr.setTexture(Art.tex(s.c)).setPosition(s.P.x, s.P.y).setAlpha(1).setVisible(true).setScale(anim ? 0 : s.P.s);
    this.drawBox(s);
    if (anim) { Sound.sfx('throw'); this.burst({ x: s.P.x, y: s.P.y, displayHeight: 70 }, 'Code', 10); await tween(this, { targets: s.spr, scale: s.P.s, duration: 320, ease: 'Back.out' }); }
  }
  async battle() {
    const C = this.cfg, tr = TRAINERS[C.trainer];
    Sound.music(C.music || 'battle');
    const ts = tr.monsters ? null : this.add.image(372, 128, `p_${tr.look}_down_0`).setOrigin(0.5, 1).setScale(5).setDepth(11);
    if (tr.monsters) for (const s of this.slots.foe) await this.appear(s);
    let as = null;
    if (C.ally) as = this.add.image(150, 236, `p_${C.ally.look}_down_0`).setOrigin(0.5, 1).setScale(5).setDepth(11).setFlipX(true);
    await this.say(C.intro || `${tr.name} challenges you to a DOUBLE battle!`);
    if (C.ally) await this.say(`${C.ally.name} is fighting at your side!`);
    if (ts) {
      await tween(this, { targets: ts, x: W + 80, duration: 400, ease: 'Quad.in' }); ts.destroy();
      for (const s of this.slots.foe) await this.appear(s);
    }
    this.drawRoster();
    if (!tr.monsters) await this.say(`${tr.name} deployed ${this.slots.foe.filter(s => s.c).map(s => cname(s.c)).join(' and ')}!`, { auto: 800 });
    if (as) { await tween(this, { targets: as, x: -80, duration: 400, ease: 'Quad.in' }); as.destroy(); }
    for (const s of this.slots.me) await this.appear(s);
    const names = this.slots.me.filter(s => s.c).map(s => (s.owner === 'ally' ? `${C.ally.name}'s ` : '') + cname(s.c));
    await this.say(`Go, ${names.join(' and ')}!`, { auto: 700 });
    this.drawn = true;
    for (const s of this.all()) if (s.c) await this.entry(s.c, s.mine);

    for (;;) {
      // 1. gather actions: the player picks for their own slots, the AI for the rest
      const acts = [];
      for (const s of this.slots.me) {
        if (!s.c || s.c.hp <= 0) continue;
        if (s.owner === 'ally') { acts.push(this.aiAction(s)); continue; }
        acts.push(await this.chooseFor(s, acts));
      }
      for (const s of this.slots.foe) if (s.c && s.c.hp > 0) acts.push(this.aiAction(s));
      for (const a of acts) a.user = a.slot.c;
      const r = await this.runTurn(acts);
      if (r) return r;
    }
  }
  aiAction(s) {
    const opp = this.alive(s.mine ? 'foe' : 'me');
    let best = null;
    for (const o of opp) {
      const mv = this.foeMove(s.c, o.c), m = MOVES[mv];
      const sc = m.pow ? m.pow * effectiveness(m.type, sp(o.c.id).types) * (1.3 - o.c.hp / stats(o.c).hp * 0.3) : 40;
      if (!best || sc > best.sc + Math.random() * 10) best = { sc, mv, t: o.c };
    }
    if (!best) return { type: 'none', slot: s };
    return { type: 'move', slot: s, move: best.mv, target: best.t };
  }
  async chooseFor(s, acts) {
    const S = G.state, c = s.c;
    for (;;) {
      this.focus(s);
      this.dlg.show(`What will ${sp(c.id).name} do?`);
      const i = await menu(this, { items: ['FIGHT', 'BAG', 'TEAM', 'RUN'], cols: 2, colW: 84, x: 288, y: 238, w: 186, h: 76, rowH: 28, cancel: false, size: 20 });
      if (i === 0) {
        this.mine = c; this.foe = this.alive('foe')[0].c;
        const mv = await this.fightMenu();
        if (!mv) continue;
        const m = MOVES[mv];
        const needsTarget = m.pow || m.st || m.foe;
        if (!needsTarget) return { type: 'move', slot: s, move: mv, target: null };
        const t = await this.pickTarget(m);
        if (t) return { type: 'move', slot: s, move: mv, target: t };
      }
      if (i === 1) {
        this.mine = c;
        const k = await bagPicker(this, { pockets: ['med', 'battle', 'script'] });
        if (!k) continue;
        const it = ITEMS[k];
        if (it.cat === 'script') {
          const why = scriptProblem(k, c); if (why) { await this.say(why); continue; }
          const m = MOVES[k];
          if (!(m.pow || m.st || m.foe)) return { type: 'move', slot: s, move: k, target: null };
          const t = await this.pickTarget(m); if (t) return { type: 'move', slot: s, move: k, target: t }; continue;
        }
        if (it.catch || it.escape) { await this.say("That won't work in a Netwalker battle!"); continue; }
        if (it.boost) return { type: 'item', slot: s, item: k };
        const t = await teamScreen(this, { title: `Use ${it.name} on which Mythcode?` });
        if (t < 0) continue;
        const why = itemProblem(k, S.team[t]);
        if (why) { await this.say(why); continue; }
        return { type: 'item', slot: s, item: k, target: t };
      }
      if (i === 2) {
        const t = await teamScreen(this, { title: 'Switch to which Mythcode?' });
        if (t < 0) continue;
        const n = S.team[t];
        if (this.onField(n)) await this.say(`${sp(n.id).name} is already battling!`);
        else if (n.hp <= 0) await this.say(`${sp(n.id).name}'s signal is lost. It can't fight.`);
        else if (acts.some(a => a.type === 'switch' && a.idx === t)) await this.say(`${sp(n.id).name} is already coming in!`);
        else return { type: 'switch', slot: s, idx: t };
      }
      if (i === 3) await this.say("There's no disconnecting from this battle!");
    }
  }
  focus(s) {
    if (this.marker) this.marker.destroy();
    this.marker = this.add.triangle(s.P.x, s.P.y - s.spr.displayHeight - 8, 0, 0, 10, 0, 5, 7, 0xffd34d).setDepth(40);
    this.tweens.add({ targets: this.marker, y: '-=4', yoyo: true, repeat: -1, duration: 300 });
  }
  async pickTarget(m) {
    const opp = this.alive('foe');
    if (opp.length < 2) return opp[0] ? opp[0].c : null;
    this.dlg.show(`Use ${m.name} on which foe?`);
    const items = opp.map(o => {
      const e = m.pow ? effectiveness(m.type, sp(o.c.id).types) : 1;
      return { label: `${sp(o.c.id).name}${e > 1 ? ' ▲' : e < 1 ? ' ▼' : ''}`, color: e > 1 ? '#7dff8a' : e < 1 ? '#ff8f8f' : null };
    });
    const k = await menu(this, { items, x: 288, y: 238, w: 186, h: 76, rowH: 28, size: 18,
      onMove: j => { if (this.marker) this.marker.destroy(); const o = opp[j]; this.marker = this.add.triangle(o.P.x, o.P.y - o.spr.displayHeight - 8, 0, 0, 10, 0, 5, 7, 0xff5fa2).setDepth(40); } });
    if (this.marker) { this.marker.destroy(); this.marker = null; }
    return k < 0 ? null : opp[k].c;
  }
  async runTurn(acts) {
    if (this.marker) { this.marker.destroy(); this.marker = null; }
    const S = G.state;
    const pri = a => a.type === 'switch' ? 0 : a.type === 'item' ? 1 : 2;
    const fast = a => (MOVES[a.move] && MOVES[a.move].prio) || 0;
    acts.sort((a, b) => pri(a) - pri(b) || (pri(a) === 2 ? fast(b) - fast(a) || this.speed(b.slot.c) - this.speed(a.slot.c) || Math.random() - 0.5 : 0));
    for (const a of acts) {
      const s = a.slot, u = s.c;
      if (!u || u.hp <= 0 || a.user !== u) continue;
      if (a.type === 'switch') {
        const n = S.team[a.idx];
        if (n.hp <= 0 || this.onField(n)) continue;
        await this.say(`Come back, ${sp(u.id).name}!`, { auto: 450 });
        await tween(this, { targets: s.spr, x: -60, duration: 280 });
        this.stage.delete(u.uid); s.c = n; this.used.add(n);
        await this.appear(s);
        await this.say(`Go, ${sp(n.id).name}!`, { auto: 450 });
        await this.entry(n, true);
        continue;
      }
      if (a.type === 'item') {
        const it = ITEMS[a.item]; S.bag[a.item]--;
        if (it.boost) { await this.say(`You used the ${it.name} on ${sp(u.id).name}!`, { auto: 500 }); await this.applyStages(u, { [it.boost]: 2 }, true); }
        else { const c = S.team[a.target]; await this.say(applyItem(a.item, c)); Sound.sfx('heal'); await this.animHp(c); this.boxes(); }
        continue;
      }
      if (a.type !== 'move') continue;
      let t = a.target;
      const m = MOVES[a.move], opp = this.alive(s.mine ? 'foe' : 'me');
      if (!opp.length) break;
      if (t && (t.hp <= 0 || !this.onField(t))) t = Phaser.Utils.Array.GetRandom(opp).c;
      if (!t) t = (m.pow || m.st || m.foe) ? Phaser.Utils.Array.GetRandom(opp).c : opp[0].c;
      await this.doMove(u, t, a.move, s.mine);
      const r = await this.checkFaints();
      if (r) return r;
    }
    await this.endRound();
    return await this.checkFaints();
  }
  async checkFaints() {
    const C = this.cfg, S = G.state;
    for (const s of this.all()) {
      const c = s.c;
      if (!c || c.hp > 0 || s.gone) continue;
      cure(c); this.stage.delete(c.uid);
      if (this.owned(c)) addFriend(c, -1);
      await this.faint(s.spr);
      s.box.removeAll(true);
      if (!s.mine) {
        this.drawRoster();
        await this.say(`${this.label(c, false)} was defeated!`);
        await this.gainExp(c);
      } else await this.say(`${this.label(c, true)}'s signal was lost!`);
      s.gone = true;
    }
    if (!C.foes.some(f => f.hp > 0)) { for (const s of this.all()) s.gone = false; return this.victory(); }
    if (!S.team.some(c => c.hp > 0)) { await this.say('You have no Mythcodes left that can fight...'); return 'lose'; }
    // refill empty slots from the benches
    for (const s of this.all()) {
      if (!s.gone) continue;
      s.gone = false;
      let n = null;
      if (!s.mine) n = C.foes.find(f => f.hp > 0 && !this.onField(f));
      else if (s.owner === 'ally') n = this.allyTeam.find(f => f.hp > 0 && !this.onField(f));
      else if (S.team.some(c => c.hp > 0 && !this.onField(c))) {
        let t;
        do { t = await teamScreen(this, { title: 'Send out which Mythcode?', cancel: false, start: Math.max(0, S.team.findIndex(c => c.hp > 0 && !this.onField(c))) }); if (S.team[t].hp <= 0 || this.onField(S.team[t])) await this.say("That one can't go in!"); } while (S.team[t].hp <= 0 || this.onField(S.team[t]));
        n = S.team[t]; this.used.add(n);
      }
      // an ally that runs out hands its slot to the player's bench
      if (!n && s.owner === 'ally' && S.team.some(c => c.hp > 0 && !this.onField(c))) {
        await this.say(`${C.ally.name} is out of Mythcodes! You'll have to cover both sides.`);
        s.owner = 'player';
        let t;
        do { t = await teamScreen(this, { title: 'Send out which Mythcode?', cancel: false, start: Math.max(0, S.team.findIndex(c => c.hp > 0 && !this.onField(c))) }); } while (S.team[t].hp <= 0 || this.onField(S.team[t]));
        n = S.team[t]; this.used.add(n);
      }
      s.c = n;
      if (!n) { s.spr.setVisible(false); continue; }
      delete this.disp[n.uid];
      await this.appear(s);
      await this.say(s.mine ? `Go, ${sp(n.id).name}!` : (TRAINERS[C.trainer].monsters ? `${cname(n)} joins the fight!` : `${TRAINERS[C.trainer].name} deployed ${cname(n)}!`), { auto: 600 });
      await this.entry(n, s.mine);
    }
    // your own creatures all down while the ally still stands = loss
    if (!this.slots.me.some(s => s.c && s.c.hp > 0 && this.owned(s.c)) && !S.team.some(c => c.hp > 0)) return 'lose';
    return null;
  }
  async gainExp(f) {
    const S = G.state, base = Math.max(1, Math.floor(sp(f.id).exp * f.lvl / 5 * 1.5));
    const on = this.slots.me.filter(s => s.c && s.c.hp > 0 && this.owned(s.c)).map(s => s.c);
    for (const c of on) await this.giveExp(c, base);
    if (S.expShare && has('expshare')) {
      const rest = S.team.filter(c => !on.includes(c) && c.hp > 0 && c.lvl < 100);
      if (!rest.length) return;
      const half = Math.max(1, Math.floor(base / 2));
      await this.say(`The EXP Share sent ${half} EXP to each of your other Mythcodes!`, { auto: 900 });
      for (const c of rest) await this.giveExp(c, half);
    }
  }
  async victory() {
    if (this.allyTeam) for (const c of this.allyTeam) c.hp = stats(c).hp;
    return super.victory();
  }
}

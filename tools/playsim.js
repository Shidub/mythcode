// Headless full-game playthrough: loads the real data.js, state.js and battle math, then simulates every story battle in order.
// Usage: node tools/playsim.js [runs] [starter]   env: W=wild battles per zone (default 6), ITEMS=0 to forbid healing items, END=restore|open|balance
// node play.js [runs] [starter]   env: W=wild per zone, ITEMS=0 to forbid potions, CSV=1
const fs = require('fs'), vm = require('vm'), R = require('path').join(__dirname, '..', 'js') + '/';
const ctx = { console, Math, JSON, Object, Array, String, Number, Set, Map, localStorage: { getItem() { return null }, setItem() {} } };
ctx.Phaser = { Math: { Clamp: (v, a, b) => Math.max(a, Math.min(b, v)) }, Utils: { Array: { GetRandom: a => a[Math.floor(Math.random() * a.length)] } } };
ctx.window = ctx; vm.createContext(ctx);
const bat = fs.readFileSync(R + 'battle.js', 'utf8'); const cut = bat.indexOf('class BattleScene');
let st = fs.readFileSync(R + 'state.js', 'utf8').replace(/function weatherParticle[\s\S]*?\n}\n/, '');
vm.runInContext(fs.readFileSync(R + 'data.js', 'utf8') + '\n' + st + '\n' + bat.slice(0, cut).replace("'use strict';", '') +
  '\nthis.X={TRAINERS,SPECIES,SPECIES_BY_ID,MAPS,MOVES,ITEMS,GUARDIANS,ALLIES,ENV,G,stats,makeCreature,makeTeam,makeEcho,calcDamage,envMul,effectiveness,canInflict,inflict,cure,passiveOf,sp,expFor,lineAt,newState,WEATHER,stageMul,allyFor,teamId};', ctx);
const X = ctx.X, { TRAINERS: T, MAPS, MOVES, ITEMS, SPECIES_BY_ID: SP, G, ENV } = X;
ENV.weather = 'clear'; ENV.tod = 'day';
const rnd = a => a[Math.floor(Math.random() * a.length)];
const bst = id => { const b = SP[id].base; return b.hp + b.atk + b.def + b.spd; };
// ---------- story order ----------
const BOSS = {}; for (const [id, g] of Object.entries(X.GUARDIANS)) BOSS[g.trainer] = { id, lvl: g.lvl, echo: g.echo, boost: 1.4 };
const DBL = { purge: 'kade', hunters: 'mira', sable2: 'kade', swarm: 'loopback', mira_final: 'rk', rk_final: 'mira', door_final: 'council' };
const SEQ = (process.env.SEQ || [
  '@grove', 'kade1', '@marsh', 'juno', 'mira1', '@shrine', 'sol', 'guardian', '@wastes', 'echo1', 'echo2', 'kade2', '@city', 'mira2', 'echo3', 'echo4',
  '@volcano', 'kade3', 'forge', '@peaks', 'echo5', 'echo6', 'storm', 'kade4', '@archive', 'echo7', 'echo8', 'mira3', 'root',
  '@kernel', 'echo9', 'kade5', 'echo10', 'loopback1', 'loopback2',
  '@fields', 'wardens1', 'synd1', '@woods', 'synd2', 'hunter1', 'hunter2', 'hunters', '@citadel', 'purge', 'cw1', 'cw2', 'cw3', 'prime',
  '@nullshore', 'whisper1', 'whisper2', 'whisper3', '@foundry', 'eng1', 'eng2', 'eng3', 'sable2', '@hollow', 'swarm', 'hw1', 'hw2', 'maw',
  '@threshold', 'tw1', 'tu1', 'ts1', 'FINAL'].join(' ')).split(' ');
const ENDING = process.env.END || 'restore';
// ---------- battle engine (mirrors BattleScene.doMove/endRound/foeMove) ----------
const newSt = () => ({ atk: 0, def: 0, spd: 0 });
function speed(c, s) { return X.stats(c).spd * X.stageMul(s.spd) * (c.status === 'jam' ? 0.5 : 1); }
function foeMove(f, t, fs, wild) {
  const ms = f.moves; if (wild) return rnd(ms);
  const tgt = X.sp(t.id).types, mx = X.stats(f).hp;
  const score = id => { const m = MOVES[id];
    if (m.pow) return m.pow * X.effectiveness(m.type, tgt) * (m.type && X.sp(f.id).types.includes(m.type) ? 1.5 : 1) * m.acc / 100;
    if (m.heal) return f.hp < mx * 0.45 ? 90 : 0; if (m.st) return X.canInflict(t, m.st) ? 55 : 0;
    if (m.self) return Object.keys(m.self).some(k => fs[k] < 2) ? 40 : 0; if (m.foe) return 30; return 10; };
  if (Math.random() < 0.2) return rnd(ms);
  return ms.slice().sort((a, b) => score(b) - score(a))[0];
}
// expected damage of move id from u onto t (player's greedy choice)
function expDmg(u, t, id, su, stt) {
  const m = MOVES[id]; if (!m.pow) return 0;
  let e = X.effectiveness(m.type, X.sp(t.id).types); if (X.passiveOf(u) === 'rootaccess' && e < 1) e = 1;
  const us = X.stats(u), ts = X.stats(t), stab = m.type && X.sp(u.id).types.includes(m.type) ? 1.5 : 1;
  return ((2 * u.lvl / 5 + 2) * m.pow * us.atk * X.stageMul(su.atk) / (ts.def * X.stageMul(stt.def)) / 50 + 2) * stab * e * X.envMul(u, t, m) * (m.acc || 100) / 100 * 0.925;
}
function myMove(u, t, su, stt) {
  let best = u.moves[0], bv = -1;
  for (const id of u.moves) { const v = expDmg(u, t, id, su, stt); if (v > bv) { bv = v; best = id; } }
  // use a stat boost once if healthy and no attack is strong
  const setup = u.moves.find(id => MOVES[id].self && MOVES[id].self.atk && !MOVES[id].pow);
  if (setup && su.atk < 2 && u.hp > X.stats(u).hp * 0.8 && bv * 3 < t.hp) return setup;
  return best;
}
function doMove(u, t, id, su, stt) {
  if (u.status === 'dorm') { if (--u.stt > 0) return; X.cure(u); }
  if (u.status === 'jam' && Math.random() < 0.25) return;
  if (u.status === 'virus' && u.moves.length > 1 && Math.random() < 0.4) id = rnd(u.moves.filter(x => x !== id));
  const m = MOVES[id];
  const acc = Math.min(100, m.acc * (X.passiveOf(u) === 'keen' ? 1.2 : 1));
  if (m.acc && Math.random() * 100 >= acc) return;
  const stg = (c, s, ch) => { for (const [k, v] of Object.entries(ch)) s[k] = Math.max(-4, Math.min(4, s[k] + v)); };
  if (m.pow) {
    const r = X.calcDamage(u, t, m, su, stt);
    const lethal = r.dmg >= t.hp && t.hp > 1;
    if (lethal && X.passiveOf(t) === 'lastline' && t.hp >= X.stats(t).hp) r.dmg = t.hp - 1;
    t.hp = Math.max(0, t.hp - r.dmg);
    if (X.passiveOf(u) === 'leech' && u.hp > 0) u.hp = Math.min(X.stats(u).hp, u.hp + Math.max(1, Math.floor(r.dmg / 8)));
    if (m.drain && u.hp > 0) u.hp = Math.min(X.stats(u).hp, u.hp + Math.max(1, Math.floor(r.dmg * m.drain)));
    if (m.foe && t.hp > 0 && Math.random() < (m.chance || 1)) stg(t, stt, m.foe);
    if (m.st && t.hp > 0 && Math.random() < m.stc * (X.passiveOf(u) === 'scrambler' ? 2 : 1) && X.canInflict(t, m.st)) X.inflict(t, m.st);
  } else {
    if (m.st && X.canInflict(t, m.st)) X.inflict(t, m.st);
    if (m.self) stg(u, su, m.self); if (m.foe) stg(t, stt, m.foe);
    if (m.heal) u.hp = Math.min(X.stats(u).hp, u.hp + Math.floor(X.stats(u).hp * m.heal));
  }
}
function endRound(c) {
  if (!c || c.hp <= 0) return; const mx = X.stats(c).hp, p = X.passiveOf(c);
  if (c.status === 'heat') c.hp = Math.max(0, c.hp - Math.max(1, Math.floor(mx / 12)));
  if (c.hp > 0 && c.status === 'virus' && --c.stt <= 0) X.cure(c);
  if (c.hp > 0 && p === 'regrowth') c.hp = Math.min(mx, c.hp + Math.max(1, Math.floor(mx / 16)));
  if (c.hp > 0 && p === 'eternal' && c.hp < mx / 2) c.hp = Math.min(mx, c.hp + Math.max(1, Math.floor(mx / 8)));
}
// matchup score: how well c does against foe f
const matchup = (c, f) => {
  const off = Math.max(...c.moves.map(id => expDmg(c, f, id, newSt(), newSt()))) / X.stats(f).hp;
  const def = Math.max(...f.moves.map(id => expDmg(f, c, id, newSt(), newSt()))) / Math.max(1, c.hp);
  return off - def * 0.8;
};
const pickBest = (team, f) => team.filter(c => c.hp > 0).sort((a, b) => matchup(b, f) - matchup(a, f))[0];
// returns {win, turns, potions, fainted}
function battle(P, foes, kind, ally) {
  const S = P.state, wild = kind === 'wild';
  const mine = S.team.concat(ally || []);
  let me = pickBest(mine, foes[0]), sm = newSt(), fi = 0, f = foes[0], sf = newSt(), turns = 0, pots = 0, fainted = 0;
  for (; turns < 400; turns++) {
    // item: heal if low and we still out-damage
    const mx = X.stats(me).hp;
    let used = false;
    if (!ally || S.team.includes(me)) if (P.useItems && me.hp < mx * 0.33 && f.hp > expDmg(me, f, myMove(me, f, sm, sf), sm, sf)) {
      const k = ['fullpatch', 'megapatch', 'patch', 'databerry'].find(k => S.bag[k] > 0);
      if (k) { S.bag[k]--; me.hp = Math.min(mx, me.hp + ITEMS[k].heal); pots++; used = true; }
    }
    const fm = foeMove(f, me, sf, wild);
    const order = used ? [[f, me, fm, sf, sm]] : (speed(me, sm) > speed(f, sf) || (speed(me, sm) === speed(f, sf) && Math.random() < 0.5))
      ? [[me, f, myMove(me, f, sm, sf), sm, sf], [f, me, fm, sf, sm]] : [[f, me, fm, sf, sm], [me, f, myMove(me, f, sm, sf), sm, sf]];
    let broke = false;
    for (const [u, t, m, su, stt] of order) {
      if (u.hp <= 0 || t.hp <= 0) continue;
      doMove(u, t, m, su, stt);
      if (f.hp <= 0) { if (me.hp > 0 && S.team.includes(me)) gainExp(P, me, f, kind); X.cure(f); fi++; if (fi >= foes.length) return { win: true, turns, pots, fainted };
        f = foes[fi]; sf = newSt(); broke = true; break; }
      if (me.hp <= 0) { X.cure(me); fainted++; const n = pickBest(mine, f); if (!n) return { win: false, turns, pots, fainted }; me = n; sm = newSt(); broke = true; break; }
    }
    if (!broke) { endRound(me); endRound(f);
      if (f.hp <= 0) { fi++; if (fi >= foes.length) return { win: true, turns, pots, fainted }; f = foes[fi]; sf = newSt(); }
      if (me.hp <= 0) { fainted++; const n = pickBest(mine, f); if (!n) return { win: false, turns, pots, fainted }; me = n; sm = newSt(); } }
  }
  return { win: false, turns, pots, fainted, timeout: true };
}
function gainExp(P, me, f, kind) {
  const base = Math.max(1, Math.floor(X.sp(f.id).exp * f.lvl / 5 * (kind === 'wild' ? 1 : 1.5) * (f.echo ? 1.3 : 1)));
  giveExp(me, base);
  if (P.state.bag.expshare) for (const c of P.state.team) if (c !== me && c.hp > 0) giveExp(c, Math.max(1, Math.floor(base / 2)));
}
function giveExp(c, g) {
  if (c.lvl >= 100) return; c.exp += g;
  while (c.lvl < 100 && c.exp >= X.expFor(c.lvl + 1)) {
    const old = X.stats(c).hp; c.lvl++; c.hp = Math.min(X.stats(c).hp, c.hp + X.stats(c).hp - old);
    const s = X.sp(c.id); if (s.evo && s.evo.lv && c.lvl >= s.evo.lv) { const r = c.hp / old; c.id = s.evo.to; }
    for (const [l, mv] of X.sp(c.id).learn) if (l === c.lvl && !c.moves.includes(mv)) learn(c, mv);
  }
}
const mval = (c, id) => { const m = MOVES[id]; if (!m.pow) return m.self && m.self.atk ? 60 : m.heal ? 50 : 20; return m.pow * (m.acc || 100) / 100 * (X.sp(c.id).types.includes(m.type) ? 1.5 : 1) * (m.type ? 1 : 0.9); };
function learn(c, mv) {
  if (c.moves.length < 4) { c.moves.push(mv); return; }
  // keep type coverage: replace weakest move unless it is the only move of its type
  const w = c.moves.slice().sort((a, b) => mval(c, a) - mval(c, b))[0];
  if (mval(c, mv) > mval(c, w)) c.moves[c.moves.indexOf(w)] = mv;
}
const heal = S => S.team.forEach(c => { c.hp = X.stats(c).hp; X.cure(c); });
function power(c) { return bst(c.id) * c.lvl; }
function catchFrom(P, zone) {
  const M = MAPS[zone]; const enc = M.enc.map(e => e[0]).filter(id => SP[id]);
  // a player tends to catch the strongest thing they see that isn't already on the team
  const have = new Set(P.state.team.map(c => c.id));
  const pick = enc.filter(id => !have.has(id)).sort((a, b) => bst(b) - bst(a))[Math.random() < 0.5 ? 0 : 1] || enc[0];
  const c = X.makeCreature(pick, M.lv[0]); c.fr = 70;
  const S = P.state;
  if (S.team.length < 6) S.team.push(c);
  else { const weak = S.team.slice().sort((a, b) => power(a) - power(b))[0]; if (power(c) > power(weak) * 0.9) S.team[S.team.indexOf(weak)] = c; }
}
function shop(P) {
  const S = P.state, cost = { patch: 80, megapatch: 220, fullpatch: 550 }, budget = S.credits * 0.4;
  const k = S.team[0].lvl >= 50 ? 'fullpatch' : S.team[0].lvl >= 25 ? 'megapatch' : 'patch';
  let spent = 0; while ((S.bag[k] || 0) < 5 && spent + cost[k] <= budget) { S.bag[k] = (S.bag[k] || 0) + 1; spent += cost[k]; }
  S.credits -= spent; P.spent += spent;
}
function foesOf(tid) {
  if (BOSS[tid]) { const b = BOSS[tid]; const c = b.echo ? X.makeEcho(b.id, T[tid].team[0][1] || b.lvl) : X.makeCreature(b.id, b.lvl); c.boost = b.id === 'loopback' && tid === 'loopback2' ? c.boost : 1.4; c.hp = X.stats(c).hp; if (X.GUARDIANS[b.id].moves) c.moves = X.GUARDIANS[b.id].moves.slice(); return [c]; }
  if (tid === 'maw') { const c = X.makeCreature('hollowmaw', T.maw.team[0][1]); c.boost = 1.3; c.hp = X.stats(c).hp; return [c]; }
  return X.makeTeam(T[tid].team);
}
function run(starter) {
  G.state = X.newState(); const S = G.state; S.flags.starter = starter;
  const P = { state: S, useItems: process.env.ITEMS !== '0', log: [], spent: 0, retries: 0 };
  S.team.push(X.makeCreature(starter, 5)); S.credits = 300;
  const W = +(process.env.W || 6);
  let zone = 'grove';
  const fightTrainer = (tid, foes, ally) => {
    let tries = 0, r;
    for (;;) {
      heal(S); shop(P); tries++;
      const f = foes(); const a = ally ? X.allyFor(ally).team : null;
      const lv0 = S.team.map(c => c.lvl);
      r = battle(P, f, 'trainer', a);
      const top = Math.max(...lv0), avg = lv0.reduce((x, y) => x + y) / lv0.length;
      P.log.push({ tid, tries, win: r.win, foeMax: Math.max(...f.map(c => c.lvl)), top, avg: +avg.toFixed(1), pots: r.pots, fainted: r.fainted, cr: S.credits });
      if (r.win) { if (T[tid] && T[tid].reward) S.credits += T[tid].reward; if (T[tid] && T[tid].gift) S.bag[T[tid].gift[0]] = 1; if (tid === 'mira1') S.bag.expshare = 1; return; }
      if (tries >= 6) { P.log[P.log.length - 1].stuck = true; return; }
      // lost: grind some wild battles then retry
      for (let i = 0; i < 4; i++) wildFight(P, zone); P.retries++;
    }
  };
  for (const s of SEQ) {
    if (s[0] === '@') { zone = s.slice(1); if (MAPS[zone].enc && MAPS[zone].enc.length) { catchFrom(P, zone); for (let i = 0; i < W; i++) wildFight(P, zone); } continue; }
    if (s === 'FINAL') {
      const tid = { restore: 'mira_final', open: 'rk_final', balance: 'door_final' }[ENDING];
      fightTrainer(tid, () => { const f = X.makeTeam(T[tid].team); if (ENDING === 'balance') f.forEach(c => { c.boost = 1.25; c.hp = X.stats(c).hp; }); return f; }, DBL[tid]);
      if (ENDING !== 'balance') { const id = ENDING === 'restore' ? 'hollowmaw' : 'rootkeeper';
        fightTrainer('rkboss', () => { const c = X.makeCreature(id, T.rkboss.team[0][1]); c.boost = id === 'rootkeeper' ? 1.6 : +(process.env.HB||1.05); c.hp = X.stats(c).hp; return [c]; }); }
      continue;
    }
    if (!T[s] && s !== 'maw') { console.error('no trainer', s); continue; }
    fightTrainer(s, () => foesOf(s), DBL[s]);
  }
  return P;
}
function wildFight(P, zone) {
  const M = MAPS[zone], S = P.state; if (!M.enc || !M.enc.length) return;
  const tw = M.enc.reduce((a, e) => a + e[1], 0); let r = Math.random() * tw, id = M.enc[0][0];
  for (const [i, w] of M.enc) { r -= w; if (r <= 0) { id = i; break; } }
  const lv = M.lv[0] + Math.floor(Math.random() * (M.lv[1] - M.lv[0] + 1));
  const f = X.makeCreature(id, lv); heal(S);
  const res = battle(P, [f], 'wild');
  if (res.win) S.credits += 6 + lv * 3;
}
// ---------- driver ----------
const N = +(process.argv[2] || 60), starters = process.argv[3] ? [process.argv[3]] : ['kitsunode', 'phoenixel', 'dryadio'];
const agg = {};
const order = [];
for (const stt of starters) for (let i = 0; i < N; i++) {
  const P = run(stt);
  const first = {};
  for (const e of P.log) {
    const a = agg[e.tid] || (agg[e.tid] = { n: 0, firstWin: 0, tries: 0, stuck: 0, gap: 0, pots: 0, fainted: 0, foe: e.foeMax, top: 0, cr: 0 });
    if (!order.includes(e.tid)) order.push(e.tid);
    if (!first[e.tid]) { first[e.tid] = 1; a.n++; a.firstWin += e.win ? 1 : 0; a.gap += e.foeMax - e.avg; a.top += e.top; a.cr += e.cr; }
    a.tries++; a.pots += e.pots; a.fainted += e.fainted; if (e.stuck) a.stuck++;
  }
}
const pad = (s, n) => String(s).padEnd(n);
console.log(pad('fight', 11) + pad('foeLv', 6) + pad('teamTop', 8) + pad('gap', 6) + pad('win1st', 7) + pad('tries', 6) + pad('pots', 6) + pad('KOs', 6) + pad('stuck', 6) + 'credits');
for (const t of order) { const a = agg[t];
  console.log(pad(t + (DBL[t] ? '*' : BOSS[t] || t === 'maw' || t === 'rkboss' ? '!' : ''), 11) + pad(a.foe, 6) + pad((a.top / a.n).toFixed(1), 8) + pad((a.gap / a.n).toFixed(1), 6) + pad(Math.round(a.firstWin / a.n * 100) + '%', 7)
    + pad((a.tries / a.n).toFixed(2), 6) + pad((a.pots / a.n).toFixed(1), 6) + pad((a.fainted / a.tries).toFixed(1), 6) + pad(a.stuck, 6) + Math.round(a.cr / a.n)); }

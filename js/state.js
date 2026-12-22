'use strict';
// Game state, creature math, saving.
const SAVE_KEY = 'mythcode-save-v2'; // v2: statuses, held items, sigils (v1 saves are not carried over)
const G = { state: null };

function newState() {
  const m = MAPS.grove;
  return { map: 'grove', x: m.start.x, y: m.start.y, dir: 'down', team: [], cloud: [],
    bag: { core: 5, patch: 3 }, credits: 300, expShare: false,
    seen: {}, caught: {}, flags: {}, respawn: { map: 'grove', x: m.respawn.x, y: m.respawn.y }, uid: 1,
    name: '', look: { hood: 0, skin: 0, visor: 1 }, outfit: 'netwalker', clock: 8 * 60, steps: 0, wx: {}, logs: {},
    visited: {}, splices: {}, glitched: {}, gifts: {}, recv: {}, ach: {}, stats: {}, rep: { root: 0, unbound: 0, syndicate: 0 }, quests: {}, tid: 10000 + Math.floor(Math.random() * 90000) };
}
const has = k => (G.state.bag[k] || 0) > 0;
function addItem(k, n = 1) { const b = G.state.bag; b[k] = (b[k] || 0) + n; if (ITEMS[k].cat === 'key' && !ITEMS[k].stack) b[k] = Math.min(1, b[k]); }
// can this creature receive status st? (one status at a time, and some types are immune)
const PASSIVE_IMMUNE = { firewall: ['virus'], heatsink: ['heat'], forgeheart: ['heat'], thunderlord: ['jam'], worldmemory: ['heat', 'dorm', 'jam', 'virus'], architect: ['virus'] };
function canInflict(c, st) {
  if (c.hp <= 0 || c.status) return false;
  if (STATUS[st].immune && sp(c.id).types.includes(STATUS[st].immune)) return false;
  const pi = PASSIVE_IMMUNE[passiveOf(c)];
  return !(pi && pi.includes(st));
}
function inflict(c, st) {
  c.status = st;
  c.stt = st === 'dorm' ? 2 + Math.floor(Math.random() * 3) : st === 'virus' ? 2 + Math.floor(Math.random() * 4) : 0;
}
function cure(c) { delete c.status; delete c.stt; }
// the team member that lets you use a field ability, or null
function fieldUser(ab) {
  const f = FIELD[ab];
  if (!has(f.sigil)) return null;
  return G.state.team.find(c => c.hp > 0 && sp(c.id).types.some(t => f.types.includes(t))) || null;
}
const sp = id => SPECIES_BY_ID[id] || (id && id.startsWith('x_') ? spliceSp(id) : undefined);
// ---------- Splices: hybrid species made in the Splicing Lab. id = x_<body>_<code> ----------
const NO_SPLICE = ['ouroboot', 'hephaestack', 'raijinet', 'akashroot', 'loopback', 'hollowmaw', 'janusgate', 'rootkeeper'];
const SPLICE_CACHE = {};
function blendName(a, b) {
  const v = /[aeiouy]/i, ends = i => i <= a.length && v.test(a[i - 1]);
  let i = [4, 5, 6].find(ends) || [3, 2].find(ends) || 4;
  let k = Math.floor(b.length / 2); while (k < b.length - 2 && (v.test(b[k]) || !v.test(b[k + 1]))) k++;
  const pre = a.slice(0, i), suf = b.slice(k).toLowerCase();
  let n = pre + (pre.slice(-1).toLowerCase() === suf[0] ? suf.slice(1) : suf);
  if (n.length > 11) n = n.slice(0, 11);
  return n;
}
function spliceSp(id) {
  if (SPLICE_CACHE[id]) return SPLICE_CACHE[id];
  const [, a, b] = id.split('_'), A = SPECIES_BY_ID[a], B = SPECIES_BY_ID[b];
  if (!A || !B) return undefined;
  const t1 = A.types[0], t2 = B.types.find(t => t !== t1), base = {};
  for (const k of ['hp', 'atk', 'def', 'spd']) base[k] = Math.round((A.base[k] + B.base[k]) / 2 * 1.1);
  const lv = {}; for (const [l, m] of [...A.learn, ...B.learn]) lv[m] = Math.min(lv[m] ?? 99, l);
  const learn = Object.entries(lv).map(([m, l]) => [l, m]).sort((x, y) => x[0] - y[0]);
  return SPLICE_CACHE[id] = { id, name: blendName(A.name, B.name), types: t2 ? [t1, t2] : [t1], base, learn, exp: Math.round((A.exp + B.exp) / 2), catch: 0.1, num: 0, splice: [a, b],
    desc: `A ${A.name} body running ${B.name} code. It was spliced in your lab, and exists nowhere else in the Network.` };
}
const spliceId = (a, b) => `x_${a}_${b}`;
const isSplice = c => c.id.startsWith('x_');
// can creature c go into the splicer?
function spliceProblem(c) {
  const n = cname(c);
  if (isSplice(c)) return `${n} is already a Splice. Its code can't take another graft.`;
  if (NO_SPLICE.includes(c.id)) return `${n}'s code is Guardian-grade. The splicer refuses it.`;
  if (c.lvl < 20) return `${n} needs to be at least Lv 20. Weaker code falls apart in the splicer.`;
  return null;
}
// the hybrid made from two creatures (both are used up)
function makeSplice(body, code) {
  const c = makeCreature(spliceId(body.id, code.id), Math.round((body.lvl + code.lvl) / 2));
  c.fr = Math.round((friend(body) + friend(code)) / 2);
  if (body.gl || code.gl) c.gl = true;
  // keep the parents' best moves when they fit
  const keep = [...body.moves.slice(0, 2), ...code.moves.slice(0, 2)].filter((m, i, a) => a.indexOf(m) === i);
  if (keep.length >= 2) c.moves = [...keep, ...c.moves.filter(m => !keep.includes(m))].slice(0, 4);
  return c;
}
// ---------- Glitched variants ----------
const glitchRate = () => (G.state.flags.glitchlens ? 1 / 128 : 1 / 256) * (typeof ENV !== 'undefined' && ENV.weather === 'glitch' ? 8 : 1) * (G.state.bag && G.state.bag.glitchradar ? 2 : 1);
const expFor = l => Math.floor(0.8 * l * l * l);
function stats(c) {
  const b = sp(c.id).base, l = c.lvl, f = v => Math.floor(v * 2 * l / 100) + 5;
  let hp = Math.floor(b.hp * 2 * l / 100) + l + 10;
  if (c.boost) hp = Math.floor(hp * c.boost);
  return { hp, atk: f(b.atk), def: f(b.def), spd: f(b.spd) };
}
function makeCreature(id, lvl) {
  const c = { id, lvl, exp: expFor(lvl), moves: [], uid: G.state ? G.state.uid++ : 0, fr: 70 };
  for (const [l, m] of sp(id).learn) if (l <= lvl && !c.moves.includes(m)) { c.moves.push(m); if (c.moves.length > 4) c.moves.shift(); }
  c.hp = stats(c).hp;
  return c;
}
function healAll() { for (const c of G.state.team) { c.hp = stats(c).hp; cure(c); } }
function caughtCount() { return SPECIES.filter(s => G.state.caught[s.id]).length; }
function seenCount() { return SPECIES.filter(s => G.state.seen[s.id]).length; }
function writeSave(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
function saveGame() { return writeSave(G.state); }
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || !s.team || !MAPS[s.map]) return null;
    return Object.assign(newState(), s);
  } catch (e) { return null; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }

// ---------- Rivals & Echoes ----------
function playerStarter() { const S = G.state; return S.flags.starter || ['kitsunode', 'phoenixel', 'dryadio'].find(id => S.caught[id]) || 'kitsunode'; }
function rivalStarter(who) { return RIVAL_PICK[playerStarter()][who === 'kade' ? 0 : 1]; }
// follow a species' level evolutions up to lvl (e.g. a Lv34 rival starter is fully evolved)
function lineAt(id, lvl) { let s = sp(id); while (s.evo && s.evo.lv && lvl >= s.evo.lv) s = sp(s.evo.to); return s.id; }
function makeEcho(id, lvl) {
  const c = makeCreature(id, lvl); c.echo = true; c.boost = 1.15;
  if (!c.moves.includes('echoshriek')) { if (c.moves.length >= 4) c.moves.shift(); c.moves.push('echoshriek'); }
  c.hp = stats(c).hp; return c;
}
// team entries: ['id', lvl], ['$kade', lvl] (rival's starter line), ['@id', lvl] (an Echo)
// '@$kade' is an Echo of the rival's starter line
function teamId(s, l) { return s[0] === '$' ? lineAt(rivalStarter(s.slice(1)), l) : s; }
function makeTeam(team) {
  return team.map(([s, l]) => s[0] === '@' ? makeEcho(teamId(s.slice(1), l), l) : makeCreature(teamId(s, l), l));
}
const cname = c => (c.echo ? 'Echo ' : '') + sp(c.id).name;

// ---------- Friendship ----------
const friend = c => c.fr ?? 70;
function addFriend(c, n) { c.fr = Math.max(0, Math.min(255, friend(c) + n)); }
const hearts = c => Math.min(5, Math.floor(friend(c) / 51));

// ---------- Clock: 1 real second = 1 game minute, so a day lasts 24 real minutes ----------
const ENV = { night: false, weather: 'clear', tod: 'day' };
const minuteOfDay = () => Math.floor(G.state.clock) % 1440;
const dayNum = () => Math.floor(G.state.clock / 1440) + 1;
function timeOfDay(m = minuteOfDay()) { const h = m / 60; return h >= 5 && h < 7 ? 'dawn' : h >= 7 && h < 18 ? 'day' : h >= 18 && h < 20 ? 'dusk' : 'night'; }
const isNight = () => timeOfDay() === 'night';
function clockStr() { const m = minuteOfDay(); return `DAY ${dayNum()} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
// fast-forward the clock to the next given hour
function skipTo(hour) { const S = G.state, m = minuteOfDay(); let d = hour * 60 - m; if (d <= 0) d += 1440; S.clock += d; }

// ---------- Weather: rolled per zone, lasts 4 game hours ----------
function weatherOf(map) {
  const S = G.state, env = MAP_ENV[map];
  if (!env || env.indoor || !env.wx) return 'clear';
  const cur = S.wx[map];
  if (cur && S.clock < cur.until && WEATHER[cur.w]) return cur.w;
  const tot = env.wx.reduce((a, e) => a + e[1], 0); let r = Math.random() * tot, w = 'clear';
  for (const [k, n] of env.wx) { if ((r -= n) < 0) { w = k; break; } }
  S.wx[map] = { w, until: S.clock + 240 };
  return w;
}

// ---------- Profile ----------
const outfitOpen = k => !OUTFITS[k].need || !!G.state.flags[OUTFITS[k].need];
function playerLook() {
  const S = G.state, L = S.look || {}, O = OUTFITS[S.outfit] || OUTFITS.netwalker;
  return { hood: O.hood || HOODS[L.hood || 0], coat: O.coat, skin: SKINS[L.skin || 0], visor: VISORS[L.visor ?? 1], trim: O.trim, hat: O.hat, hatc: O.hatc, cape: O.cape, scarf: O.scarf, stripe: O.stripe };
}
const logCount = () => Object.keys(G.state.logs || {}).length;

// friendship evolution: high friendship plus the right time of day or weather
function friendEvoReady(c) {
  const e = sp(c.id).evo;
  if (!e || !e.fr || friend(c) < e.fr) return false;
  if (e.time === 'night' && ENV.tod !== 'night') return false;
  if (e.time === 'day' && !(ENV.tod === 'day' || ENV.tod === 'dawn')) return false;
  if (e.wx && !e.wx.includes(ENV.weather)) return false;
  return true;
}
// one weather particle inside the rectangle (x, y, w, h)
function weatherParticle(scene, w, x0, y0, ww, hh, depth) {
  const r = Math.random, add = (x, y, tint, sx, sy) => scene.add.image(x, y, 'px').setTint(tint).setScale(sx, sy).setDepth(depth);
  if (w === 'rain') { const p = add(x0 + r() * ww, y0 - 10, 0x9fd8ff, 0.5, 4).setAlpha(0.7); scene.tweens.add({ targets: p, y: y0 + hh, x: p.x - 30, duration: 500 + r() * 200, onComplete: () => p.destroy() }); }
  else if (w === 'snow') { if (r() < 0.6) return; const p = add(x0 + r() * ww, y0 - 6, 0xffffff, 1, 1); scene.tweens.add({ targets: p, y: y0 + hh, x: p.x + (r() - 0.5) * 60, duration: 3000 + r() * 2000, onComplete: () => p.destroy() }); }
  else if (w === 'static') { if (r() < 0.7) return; const p = add(x0 + r() * ww, y0 + r() * hh, 0xffe14d, 1, 1); scene.tweens.add({ targets: p, alpha: 0, duration: 200, yoyo: true, repeat: 1, onComplete: () => p.destroy() }); }
  else if (w === 'heat') { if (r() < 0.8) return; const p = add(x0 + r() * ww, y0 + hh, 0xffb03a, 0.5, 0.5).setAlpha(0.6); scene.tweens.add({ targets: p, y: y0 + r() * hh, alpha: 0, duration: 2500, onComplete: () => p.destroy() }); }
  else if (w === 'glitch') { if (r() < 0.6) return; const c = [0xff4f8b, 0x5ef2d6, 0xffd34d, 0xffffff][Math.floor(r() * 4)]; const p = add(x0 + r() * ww, y0 + r() * hh, c, 2 + Math.floor(r() * 3), 1 + Math.floor(r() * 2)).setAlpha(0.9); scene.tweens.add({ targets: p, alpha: 0, x: p.x + (r() - 0.5) * 20, duration: 200 + r() * 400, onComplete: () => p.destroy() }); }
  else if (w === 'void') { if (r() < 0.7) return; const p = add(x0 + r() * ww, y0 + hh, r() < 0.7 ? 0xff2a5a : 0x5ef2d6, 1, 1).setAlpha(0.8); scene.tweens.add({ targets: p, y: y0 + r() * hh * 0.6, alpha: 0, duration: 1800 + r() * 1200, onComplete: () => p.destroy() }); }
  else if (w === 'pollen') { if (r() < 0.75) return; const p = add(x0 + r() * ww, y0 + r() * hh, r() < 0.5 ? 0xdcff8a : 0xffe14d, 0.5, 0.5); scene.tweens.add({ targets: p, x: p.x + 40, y: p.y - 20, alpha: 0, duration: 3000, onComplete: () => p.destroy() }); }
  else if (w === 'fog') { if (r() < 0.93) return; const p = scene.add.ellipse(x0 + r() * ww, y0 + r() * hh, 90, 30, 0xffffff, 0.08).setDepth(depth); scene.tweens.add({ targets: p, x: p.x + 60, alpha: 0, duration: 4000, onComplete: () => p.destroy() }); }
}
// the first team member with passive p (for field effects), or null
const teamPassive = p => G.state.team.find(c => passiveOf(c) === p) || null;

// ---------- Phase 6: stats, achievements, trade codes ----------
function bump(k, n = 1) { const st = G.state.stats || (G.state.stats = {}); st[k] = (st[k] || 0) + n; }
// newly earned achievements (also grants their rewards)
function checkAchievements() {
  const S = G.state, got = [];
  S.ach = S.ach || {};
  for (const a of ACHIEVEMENTS) {
    if (S.ach[a.id]) continue;
    let ok = false; try { ok = !!a.test(S); } catch (e) { ok = false; }
    if (!ok) continue;
    S.ach[a.id] = true; got.push(a);
    const r = a.reward; if (!r) continue;
    if (r.items) for (const [k, n] of Object.entries(r.items)) addItem(k, n);
    if (r.flag) S.flags[r.flag] = true;
  }
  return got;
}
const achCount = () => Object.keys(G.state.ach || {}).length;
// trade codes: MC-<payload>-<check>. payload = species.level.moves.friendship.glitched.trainer
const b36 = n => n.toString(36).toUpperCase();
function codeHash(str) { let h = 2166136261; for (const ch of str.toUpperCase()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return b36(h % 46656).padStart(3, '0'); }
const SP_INDEX = id => SPECIES.findIndex(s => s.id === id);
const MOVE_KEYS = Object.keys(MOVES);
function encodeTrade(c) {
  const spc = (isSplice(c) ? c.id.split('_').slice(1) : [c.id]).map(i => b36(SP_INDEX(i)).padStart(2, '0')).join('');
  const mvp = c.moves.map(m => b36(MOVE_KEYS.indexOf(m)).padStart(2, '0')).join('');
  const ot = (G.state.name || 'NET').replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toUpperCase() || 'NET';
  const payload = [spc, b36(c.lvl), mvp, b36(friend(c)), c.gl ? 'G' : 'N', ot].join('.');
  return `MC-${payload}-${codeHash(payload)}`;
}
// returns a creature, or a string explaining what's wrong
function decodeTrade(code) {
  const m = /^MC-(.+)-([0-9A-Z]{3})$/i.exec(code.trim().replace(/\s+/g, ''));
  if (!m) return 'That doesn\'t look like a trade code. They start with MC-.';
  const payload = m[1]; if (codeHash(payload) !== m[2].toUpperCase()) return 'The code\'s checksum doesn\'t match. Check for typos.';
  const [spc, lv, mvp, fr, gl, ot] = payload.split('.');
  const ids = ((spc || '').match(/.{2}/g) || []).map(t => SPECIES[parseInt(t, 36)]); if (!ids.length || ids.length > 2 || ids.some(x => !x)) return 'Unknown species in that code.';
  const id = ids.length === 2 ? spliceId(ids[0].id, ids[1].id) : ids[0].id;
  const lvl = Phaser.Math.Clamp(parseInt(lv, 36) || 1, 1, 100);
  const c = makeCreature(id, lvl);
  const moves = (mvp || '').match(/.{2}/g) || [];
  const mk = moves.map(t => MOVE_KEYS[parseInt(t, 36)]).filter(Boolean);
  if (mk.length) c.moves = mk.slice(0, 4);
  c.fr = Phaser.Math.Clamp(parseInt(fr, 36) || 70, 0, 255);
  if (gl === 'G') c.gl = true;
  c.ot = ot || 'NET';
  return c;
}

// an ally Netwalker's team, levelled to keep pace with the player
function allyFor(id) {
  const A = ALLIES[id]; if (!A) return null;
  const top = Math.max(1, ...G.state.team.map(c => c.lvl));
  const team = A.team.map(([s, d, min]) => { const l = Math.min(100, Math.max(min, top + d)); return makeCreature(teamId(s, l), l); });
  return { name: A.name, look: A.look, team };
}

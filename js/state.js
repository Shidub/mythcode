'use strict';
// Game state, creature math, saving.
const SAVE_KEY = 'mythcode-save-v2'; // v2: statuses, held items, sigils (v1 saves are not carried over)
const G = { state: null };

function newState() {
  const m = MAPS.grove;
  return { map: 'grove', x: m.start.x, y: m.start.y, dir: 'down', team: [], cloud: [],
    bag: { core: 5, patch: 3 }, credits: 300, expShare: false,
    seen: {}, caught: {}, flags: {}, respawn: { map: 'grove', x: m.respawn.x, y: m.respawn.y }, uid: 1,
    name: '', look: { hood: 0, skin: 0, visor: 1 }, outfit: 'netwalker', clock: 8 * 60, steps: 0, wx: {}, logs: {} };
}
const has = k => (G.state.bag[k] || 0) > 0;
function addItem(k, n = 1) { const b = G.state.bag; b[k] = (b[k] || 0) + n; if (ITEMS[k].cat === 'key') b[k] = Math.min(1, b[k]); }
// can this creature receive status st? (one status at a time, and some types are immune)
const PASSIVE_IMMUNE = { firewall: ['virus'], heatsink: ['heat'], forgeheart: ['heat'], thunderlord: ['jam'], worldmemory: ['heat', 'dorm', 'jam', 'virus'] };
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
const sp = id => SPECIES_BY_ID[id];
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
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.state)); return true; } catch (e) { return false; } }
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
  return { hood: O.hood || HOODS[L.hood || 0], coat: O.coat, skin: SKINS[L.skin || 0], visor: VISORS[L.visor ?? 1], trim: O.trim };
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
  else if (w === 'pollen') { if (r() < 0.75) return; const p = add(x0 + r() * ww, y0 + r() * hh, r() < 0.5 ? 0xdcff8a : 0xffe14d, 0.5, 0.5); scene.tweens.add({ targets: p, x: p.x + 40, y: p.y - 20, alpha: 0, duration: 3000, onComplete: () => p.destroy() }); }
  else if (w === 'fog') { if (r() < 0.93) return; const p = scene.add.ellipse(x0 + r() * ww, y0 + r() * hh, 90, 30, 0xffffff, 0.08).setDepth(depth); scene.tweens.add({ targets: p, x: p.x + 60, alpha: 0, duration: 4000, onComplete: () => p.destroy() }); }
}
// the first team member with passive p (for field effects), or null
const teamPassive = p => G.state.team.find(c => passiveOf(c) === p) || null;

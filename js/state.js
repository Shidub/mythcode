'use strict';
// Game state, creature math, saving.
const SAVE_KEY = 'mythcode-save-v2'; // v2: statuses, held items, sigils (v1 saves are not carried over)
const G = { state: null };

function newState() {
  const m = MAPS.grove;
  return { map: 'grove', x: m.start.x, y: m.start.y, dir: 'down', team: [], cloud: [],
    bag: { core: 5, patch: 3 }, credits: 300, expShare: false,
    seen: {}, caught: {}, flags: {}, respawn: { map: 'grove', x: m.respawn.x, y: m.respawn.y }, uid: 1 };
}
const has = k => (G.state.bag[k] || 0) > 0;
function addItem(k, n = 1) { const b = G.state.bag; b[k] = (b[k] || 0) + n; if (ITEMS[k].cat === 'key') b[k] = Math.min(1, b[k]); }
// can this creature receive status st? (one status at a time, and some types are immune)
function canInflict(c, st) { return c.hp > 0 && !c.status && !(STATUS[st].immune && sp(c.id).types.includes(STATUS[st].immune)); }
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
  const c = { id, lvl, exp: expFor(lvl), moves: [], uid: G.state ? G.state.uid++ : 0 };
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

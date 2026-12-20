'use strict';
// ============================================================
//  CODE SCRIPTS
//  Snippets of code are found out in the world. Once found, a snippet is
//  yours for good. At any Cloud terminal you combine 2-4 snippets into a
//  Script: a one-shot attack that any Mythcode of the script's type can run
//  from the Bag in battle (it takes that Mythcode's turn). Running a script
//  uses it up; the snippets stay, so you can compile it again.
//  Scripts live in the Script Case (5 slots, upgradable to 10).
// ============================================================

// cat: head (the script's type, exactly one), pay (damage, at most one),
// mod (accuracy and speed, at most one), fx (effects, at most one status).
const SNIPS = {
  h_moon:   { cat: 'head', name: 'moon.h',   type: 'Moon' },
  h_sun:    { cat: 'head', name: 'sun.h',    type: 'Sun' },
  h_storm:  { cat: 'head', name: 'storm.h',  type: 'Storm' },
  h_bloom:  { cat: 'head', name: 'bloom.h',  type: 'Bloom' },
  h_code:   { cat: 'head', name: 'code.h',   type: 'Code' },
  h_virus:  { cat: 'head', name: 'virus.h',  type: 'Virus' },
  h_chrome: { cat: 'head', name: 'chrome.h', type: 'Chrome' },
  h_pulse:  { cat: 'head', name: 'pulse.h',  type: 'Pulse' },

  p_ping:   { cat: 'pay', name: 'ping()',  tag: 'ping',  pow: 40,  acc: 100, cost: 100 },
  p_hit:    { cat: 'pay', name: 'hit()',   tag: 'hit',   pow: 60,  acc: 95,  cost: 200 },
  p_burst:  { cat: 'pay', name: 'burst()', tag: 'burst', pow: 75,  acc: 90,  cost: 350 },
  p_blast:  { cat: 'pay', name: 'blast()', tag: 'blast', pow: 90,  acc: 85,  cost: 600 },
  p_crash:  { cat: 'pay', name: 'crash()', tag: 'crash', pow: 110, acc: 75,  cost: 1000 },

  m_aim:    { cat: 'mod', name: 'aim++',   tag: 'aim',  aim: 10,    cost: 150, desc: '+10% accuracy.' },
  m_lock:   { cat: 'mod', name: 'lock_on', tag: 'lock', lock: true, cost: 500, desc: 'The script never misses.' },
  m_quick:  { cat: 'mod', name: 'async',   tag: 'fast', prio: true, cost: 600, desc: 'Runs before the foe can move, at 3/4 power.' },

  s_heat:   { cat: 'fx', name: 'heat.dll',  tag: 'heat', st: 'heat',  cost: 300 },
  s_sleep:  { cat: 'fx', name: 'sleep.dll', tag: 'zzz',  st: 'dorm',  cost: 400 },
  s_jam:    { cat: 'fx', name: 'jam.dll',   tag: 'jam',  st: 'jam',   cost: 300 },
  s_virus:  { cat: 'fx', name: 'virus.dll', tag: 'vir',  st: 'virus', cost: 300 },
  d_atk:    { cat: 'fx', name: 'foe.atk--', tag: '-atk', foe: { atk: -1 }, cost: 150 },
  d_def:    { cat: 'fx', name: 'foe.def--', tag: '-def', foe: { def: -1 }, cost: 150 },
  d_spd:    { cat: 'fx', name: 'foe.spd--', tag: '-spd', foe: { spd: -1 }, cost: 150 },
  u_atk:    { cat: 'fx', name: 'self.atk++', tag: '+atk', self: { atk: 1 }, cost: 200 },
  u_def:    { cat: 'fx', name: 'self.def++', tag: '+def', self: { def: 1 }, cost: 200 },
  u_spd:    { cat: 'fx', name: 'self.spd++', tag: '+spd', self: { spd: 1 }, cost: 200 },
  x_leech:  { cat: 'fx', name: 'leech()',   tag: 'leech', drain: 0.5, pay: true, cost: 400, desc: 'Heals the user by half the damage dealt. Needs a damage snippet.' },
  x_crit:   { cat: 'fx', name: 'crit.exe',  tag: 'crit',  crit: 3,    pay: true, cost: 300, desc: 'Triples the chance of a critical hit. Needs a damage snippet.' },
};
const SNIP_CATS = { head: 'HEADER', pay: 'DAMAGE', mod: 'MODIFIER', fx: 'EFFECT' };
const SCRIPT_CAP = 5, SCRIPT_CAP_MAX = 10, CASE_PRICES = [3000, 5000, 8000, 12000, 18000];

// where snippets lie in the world, in story order (each spot vanishes once you own its snippet)
const SNIP_SPOTS = [
  ['grove', 17, 1, 'p_ping'], ['grove', 1, 18, 'd_spd'],
  ['marsh', 5, 2, 'd_atk'], ['marsh', 22, 22, 'h_bloom'],
  ['shrine', 8, 6, 'u_atk'], ['shrine', 22, 11, 'h_code'],
  ['wastes', 4, 19, 's_virus'], ['wastes', 26, 6, 'h_virus'],
  ['city', 40, 21, 'd_def'], ['city', 11, 21, 'h_pulse'],
  ['volcano', 34, 28, 'p_burst'], ['volcano', 12, 14, 's_heat'], ['volcano', 27, 22, 'h_sun'],
  ['peaks', 24, 20, 's_jam'], ['peaks', 5, 21, 'u_def'], ['peaks', 3, 26, 'h_storm'],
  ['archive', 26, 7, 's_sleep'], ['archive', 2, 16, 'h_moon'],
  ['kernel', 31, 7, 'p_blast'], ['kernel', 2, 7, 'h_chrome'],
  ['fields', 1, 5, 'x_crit'], ['woods', 37, 1, 'u_spd'], ['citadel', 27, 10, 'm_lock'],
  ['nullshore', 22, 13, 'x_leech'], ['hollow', 30, 7, 'm_quick'], ['threshold', 18, 11, 'p_crash'],
];
const CODER_AT = { map: 'city', x: 28, y: 9 };

ITEMS.scriptcase = { name: 'Script Case', cat: 'key', price: 0, desc: 'Holds compiled Scripts. Compile them from your snippets at any Cloud terminal, then run them from the Bag in battle.' };
POCKETS.splice(POCKETS.findIndex(p => p.id === 'key'), 0, { id: 'script', name: 'SCRIPTS', cats: ['script'] });

ACHIEVEMENTS.push(
  { id: 'script1', name: 'Hello, World', desc: 'Run your first Script in battle.', test: S => (S.scriptsRun || 0) >= 1 },
  { id: 'snipall', name: 'Full Stack', desc: 'Find every code snippet.', test: S => Object.keys(SNIPS).every(k => S.snips && S.snips[k]) },
);

const ownSnips = cat => Object.keys(SNIPS).filter(k => SNIPS[k].cat === cat && G.state.snips && G.state.snips[k]);
const scriptCap = () => Math.min(SCRIPT_CAP_MAX, SCRIPT_CAP + (G.state.caseUp || 0));

// what a set of snippets compiles to, or { err } if it can't compile
function compileScript(parts) {
  const P = parts.map(k => SNIPS[k]), by = c => P.filter(p => p.cat === c);
  const head = by('head'), pay = by('pay')[0], mod = by('mod')[0], fx = by('fx');
  if (head.length !== 1) return { err: 'A script needs exactly one header.' };
  if (parts.length < 2) return { err: 'Add at least one more snippet.' };
  if (parts.length > 4) return { err: 'A script can hold at most 4 snippets.' };
  if (by('pay').length > 1 || by('mod').length > 1) return { err: 'Only one damage and one modifier snippet per script.' };
  if (fx.filter(f => f.st).length > 1) return { err: 'Only one status effect per script.' };
  if (!pay && fx.some(f => f.pay)) return { err: `${fx.find(f => f.pay).name} needs a damage snippet.` };
  if (!pay && !fx.length) return { err: 'Add a damage or an effect snippet.' };
  const type = head[0].type, m = { type, script: true, cost: P.reduce((a, p) => a + (p.cost || 0), 0) };
  const hitsFoe = !!pay || fx.some(f => f.st || f.foe);
  m.pow = pay ? Math.round(pay.pow * (mod && mod.prio ? 0.75 : 1)) : 0;
  m.acc = !hitsFoe ? 0 : pay ? pay.acc : 90;
  if (mod && mod.aim && m.acc) m.acc = Math.min(100, m.acc + mod.aim);
  if (mod && mod.lock && hitsFoe) m.acc = 0;
  if (mod && mod.prio) m.prio = 1;
  for (const f of fx) {
    if (f.st) { m.st = f.st; m.stc = pay ? 0.3 : 1; }
    if (f.foe) { m.foe = Object.assign(m.foe || {}, f.foe); if (pay) m.chance = 0.5; }
    if (f.self) m.self = Object.assign(m.self || {}, f.self);
    if (f.drain) m.drain = f.drain;
    if (f.crit) m.crit = f.crit;
  }
  const tags = [...fx, ...(mod ? [mod] : [])].map(p => p.tag);
  m.name = `${type.toLowerCase()}.${pay ? pay.tag : 'run'}(${tags.join(',')})`;
  m.desc = scriptText(m);
  return m;
}
function scriptText(m) {
  const L = [m.type.toUpperCase(), m.pow ? `Power ${m.pow}` : 'No damage', m.acc ? `${m.acc}%` : (m.pow || m.st || m.foe) ? 'never misses' : 'self'];
  if (m.prio) L.push('moves first');
  if (m.st) L.push(`${m.stc < 1 ? Math.round(m.stc * 100) + '% ' : ''}${STATUS[m.st].name}`);
  const stg = (o, who) => Object.entries(o).map(([k, v]) => `${who} ${k.toUpperCase()}${v > 0 ? '+' : '-'}`).join(' ');
  if (m.foe) L.push((m.chance ? '50% ' : '') + stg(m.foe, 'foe'));
  if (m.self) L.push(stg(m.self, 'own'));
  if (m.drain) L.push('drains HP');
  if (m.crit) L.push('high crit');
  return L.join(' · ') + `. Only a ${m.type} Mythcode can run it.`;
}

// rebuild the Bag entries and battle moves for the scripts in the Script Case
function syncScripts() {
  const S = G.state; if (!S) return;
  S.scripts = S.scripts || [];
  for (const k of Object.keys(ITEMS)) if (k.startsWith('scr_') && !S.scripts.some(s => s.id === k)) { delete ITEMS[k]; delete MOVES[k]; }
  for (const k of Object.keys(S.bag)) if (k.startsWith('scr_') && !S.scripts.some(s => s.id === k)) delete S.bag[k];
  for (const s of S.scripts) {
    const m = compileScript(s.parts);
    if (m.err) continue;
    MOVES[s.id] = m;
    ITEMS[s.id] = { name: m.name, cat: 'script', price: 0, desc: m.desc };
    S.bag[s.id] = 1;
  }
}
// a script was run in battle: it leaves the case (its move stays defined until the next sync)
function spendScript(id) {
  const S = G.state, i = (S.scripts || []).findIndex(s => s.id === id);
  if (i < 0) return;
  S.scripts.splice(i, 1); delete S.bag[id]; S.scriptsRun = (S.scriptsRun || 0) + 1;
}
// can this Mythcode run that script? returns the reason it can't, or null
function scriptProblem(k, c) {
  const m = MOVES[k];
  if (!m || !m.script) return 'That script is corrupted.';
  if (!sp(c.id).types.includes(m.type)) return `${sp(c.id).name} can't run ${m.name}. Only a ${m.type} Mythcode can run a ${m.type} script.`;
  return null;
}

// ---------- the world: snippet pickups and the coder ----------
function spawnSnips(w) {
  const S = G.state;
  for (const [map, x, y, id] of SNIP_SPOTS) {
    if (map !== S.map || (S.snips && S.snips[id])) continue;
    w.spawn({ kind: 'snip', id, img: 'snip' }, x, y);
    const n = w.npcs[w.npcs.length - 1];
    w.tweens.add({ targets: n.spr, y: '-=3', alpha: 0.7, yoyo: true, repeat: -1, duration: 650, ease: 'Sine.inOut' });
  }
  if (S.map === CODER_AT.map) w.spawn({ kind: 'coder', look: 'coder' }, CODER_AT.x, CODER_AT.y);
}
async function pickSnip(w, n) {
  const S = G.state, s = SNIPS[n.def.id];
  S.snips = S.snips || {}; S.snips[n.def.id] = true;
  Sound.sfx('caught'); w.cameras.main.flash(200, 94, 242, 214);
  n.spr.destroy(); w.npcs.splice(w.npcs.indexOf(n), 1);
  const what = s.cat === 'head' ? `a ${s.type} header. Scripts built on it run on ${s.type} Mythcodes.`
    : s.cat === 'pay' ? `a damage snippet. Power ${s.pow}, ${s.acc}% accuracy.`
    : s.desc || (s.st ? `an effect snippet that can leave the foe ${STATUS[s.st].name}.` : s.foe ? `an effect snippet that lowers the foe's ${Object.keys(s.foe)[0].toUpperCase()}.` : `an effect snippet that raises your own ${Object.keys(s.self)[0].toUpperCase()}.`);
  const L = [`You found a code snippet: ${s.name}!`, `It's ${what}`];
  if (!S.bag.scriptcase) L.push("It's raw code with nothing to run it on. Maybe someone in Glitch City knows what to do with it.");
  else L.push('Compile it into a Script at any Cloud terminal.');
  await w.talk(L);
  saveGame();
}
async function coder(w, n) {
  const S = G.state; w.faceNpc(n);
  S.snips = S.snips || {};
  if (!S.bag.scriptcase) {
    const had = Object.keys(S.snips).length, types = sp(playerStarter()).types;
    await w.talk([
      "NYX: Psst. Netwalker. You ever wonder what Mythcodes are actually made of?",
      'NYX: Code. Little snippets of it, scattered all over the Network. Find them and you can stitch them into Scripts: one-shot attacks your Mythcodes can run in a pinch.',
      had ? `NYX: Wait, you've already picked up ${had} snippet${had > 1 ? 's' : ''}? Ha! You're a natural.` : 'NYX: Snippets glint in quiet corners. Dead ends, behind trees, that kind of place.',
      "NYX: Here. Take my old Script Case, and a few snippets to get you started. One header for each of your partner's types, a damage snippet and an aim booster.",
    ]);
    addItem('scriptcase');
    for (const k of [...types.map(t => 'h_' + t.toLowerCase()), 'p_hit', 'm_aim']) S.snips[k] = true;
    S.scripts = S.scripts || []; Sound.sfx('caught');
    await w.talk([
      'You got the Script Case!',
      'NYX: Every script needs a header, which sets its type. Only a Mythcode of that type can run it. Add 1 to 3 more snippets for damage, accuracy and effects.',
      'NYX: Compile scripts at any Cloud terminal. Run one from the Bag in battle and it takes your Mythcode\'s turn. Then it\'s spent, but your snippets aren\'t, so compile it again next time.',
    ]);
    saveGame(); return;
  }
  for (;;) {
    const up = S.caseUp || 0, price = CASE_PRICES[up];
    const items = ['HOW SCRIPTS WORK', price ? `UPGRADE CASE  ${price}` : 'CASE IS MAXED', 'ANY TIPS?', 'BYE'];
    const i = await menu(w.ui, { title: `Snippets ${Object.keys(S.snips).filter(k => SNIPS[k]).length}/${Object.keys(SNIPS).length}`, items, w: 210, x: W - 216, y: 8 });
    if (i < 0 || i === 3) break;
    if (i === 0) await w.talk([
      'NYX: Header first: it sets the type. Then up to 3 more: one damage snippet, one modifier, and effects.',
      'NYX: Damage plus an effect? The effect has a chance to land. Effects alone? They always land, if the script hits.',
      'NYX: Compile at Cloud terminals. Your case holds ' + scriptCap() + ' scripts right now. Each one costs a few credits to compile.',
    ]);
    if (i === 1) {
      if (!price) { await w.talk(['NYX: That case is as big as they get. Ten slots of pure chaos.']); continue; }
      if (S.credits < price) { Sound.sfx('bump'); await w.talk([`NYX: A bigger case costs ${price} credits. Come back when you've got it.`]); continue; }
      if (!await w.ask(`Expand the Script Case to ${scriptCap() + 1} slots for ${price} credits?`)) continue;
      S.credits -= price; S.caseUp = up + 1; Sound.sfx('buy');
      await w.talk([`NYX: Done. Your case holds ${scriptCap()} scripts now.`]); saveGame();
    }
    if (i === 2) {
      const next = SNIP_SPOTS.find(([m, , , id]) => !S.snips[id] && S.visited && S.visited[m]);
      await w.talk([next ? `NYX: Word on the Network is there's a snippet still lying around ${MAPS[next[0]].name}. Check the dead ends.` : "NYX: I haven't heard of any snippets you could reach right now. Keep exploring."]);
    }
  }
}

// ---------- the compiler (at Cloud terminals) ----------
async function cloudTerminal(w) {
  if (!G.state.bag.scriptcase) return w.cloud();
  const i = await menu(w.ui, { title: 'CLOUD TERMINAL', items: ['CLOUD STORAGE', 'SCRIPT COMPILER', 'CLOSE'], w: 190, x: W - 196, y: 8 });
  if (i === 0) return w.cloud();
  if (i === 1) return compiler(w);
}
async function compiler(w) {
  const S = G.state; syncScripts();
  await w.dlg.say('SCRIPT COMPILER: Combine 2-4 snippets into a one-shot Script.', { noWait: true });
  for (;;) {
    const i = await menu(w.ui, { title: `Case ${S.scripts.length}/${scriptCap()}`, items: ['COMPILE NEW', 'VIEW SCRIPTS', 'DELETE A SCRIPT', 'CLOSE'], w: 180, x: W - 186, y: 8 });
    if (i < 0 || i === 3) break;
    if (i === 0) {
      if (S.scripts.length >= scriptCap()) { Sound.sfx('bump'); await w.dlg.say('Your Script Case is full. Run or delete a script first.'); continue; }
      const parts = await buildScript(w);
      if (!parts) continue;
      const m = compileScript(parts);
      if (m.err) { Sound.sfx('bump'); await w.dlg.say(m.err); continue; }
      w.dlg.show(`${m.name}: ${m.desc}`);
      if (S.credits < m.cost) { Sound.sfx('bump'); await w.dlg.say(`Compiling that costs ${m.cost} credits. You have ${S.credits}.`); continue; }
      if (!await w.ask(`Compile ${m.name} for ${m.cost} credits?`)) continue;
      S.credits -= m.cost; S.scriptSeq = (S.scriptSeq || 0) + 1;
      S.scripts.push({ id: 'scr_' + S.scriptSeq, parts }); syncScripts(); Sound.sfx('evolve'); w.cameras.main.flash(250, 94, 242, 214);
      await w.dlg.say(`Compiled ${m.name}! It's in the SCRIPTS pocket of your Bag.`); saveGame();
    }
    if (i === 1 || i === 2) {
      if (!S.scripts.length) { await w.dlg.say('Your Script Case is empty.'); continue; }
      const k = await menu(w.ui, { title: i === 1 ? 'SCRIPTS' : 'DELETE WHICH?', items: S.scripts.map(s => ({ label: MOVES[s.id].name, color: TYPE_COLOR[MOVES[s.id].type] })), w: 236, x: W - 242, y: 8, max: 8,
        onMove: j => w.dlg.show(MOVES[S.scripts[j].id].desc) });
      if (k < 0 || i === 1) continue;
      if (!await w.ask(`Delete ${MOVES[S.scripts[k].id].name}? Your snippets are kept.`)) continue;
      S.scripts.splice(k, 1); syncScripts(); Sound.sfx('back'); saveGame();
    }
  }
  w.dlg.hide();
}
// pick a header, then damage, a modifier and effects; returns the snippet ids or null
async function buildScript(w) {
  const S = G.state, parts = [];
  const preview = extra => { const ps = [...parts, ...(extra ? [extra] : [])], m = compileScript(ps); w.dlg.show(`${ps.map(k => SNIPS[k].name).join(' + ')}\n${m.err ? m.err : m.name + ': ' + m.desc}`); };
  const pickOne = async (title, keys, allowNone) => {
    if (!keys.length) return allowNone ? 'none' : null;
    const items = [...(allowNone ? [{ label: '(none)', color: COL.dim }] : []), ...keys.map(k => ({ label: SNIPS[k].name, color: SNIPS[k].type ? TYPE_COLOR[SNIPS[k].type] : COL.text }))];
    const j = await menu(w.ui, { title, items, w: 176, x: W - 182, y: 8, max: 9, onMove: j2 => preview(allowNone && j2 === 0 ? null : keys[j2 - (allowNone ? 1 : 0)]) });
    if (j < 0) return null;
    return allowNone && j === 0 ? 'none' : keys[j - (allowNone ? 1 : 0)];
  };
  const h = await pickOne('HEADER', ownSnips('head'), false); if (!h) return null; parts.push(h);
  const p = await pickOne('DAMAGE', ownSnips('pay'), true); if (!p) return null; if (p !== 'none') parts.push(p);
  const hitsFoe = () => parts.some(k => SNIPS[k].cat === 'pay');
  const fxOk = () => ownSnips('fx').filter(k => !parts.includes(k) && (hitsFoe() || !SNIPS[k].pay) && !(SNIPS[k].st && parts.some(q => SNIPS[q].st)));
  if (parts.length === 1 && !fxOk().length) { Sound.sfx('bump'); await w.dlg.say("A script needs a damage or an effect snippet, and you don't have an effect snippet yet."); return null; }
  while (parts.length < 4) {
    const f = await pickOne(parts.length === 1 ? 'EFFECT' : 'ADD EFFECT', fxOk(), parts.length > 1); if (!f) return null;
    if (f === 'none') break; parts.push(f);
  }
  if (parts.length < 4) {
    const targets = parts.some(k => SNIPS[k].cat === 'pay' || SNIPS[k].st || SNIPS[k].foe);
    const mods = ownSnips('mod').filter(k => targets || SNIPS[k].prio);
    const m = await pickOne('MODIFIER', mods, true); if (!m) return null; if (m !== 'none') parts.push(m);
  }
  return parts;
}

// ---------- art ----------
function buildScriptArt(scene) {
  const { PX } = Art, add = (k, p) => { if (scene.textures.exists(k)) scene.textures.remove(k); scene.textures.addCanvas(k, p.canvas()); };
  const p = new PX(16, 16);
  p.layer(l => { l.poly([[8, 3], [13, 8], [8, 13], [3, 8]], '#1a3a4a'); });
  p.poly([[8, 4], [12, 8], [8, 12], [4, 8]], '#5ef2d6');
  p.rect(6, 7, 1, 2, '#0f2a33'); p.rect(9, 7, 1, 2, '#0f2a33'); p.set(7, 6, '#0f2a33'); p.set(8, 9, '#0f2a33');
  p.set(8, 5, '#e8fffb'); p.set(10, 7, '#e8fffb'); p.outline(); add('snip', p);
}

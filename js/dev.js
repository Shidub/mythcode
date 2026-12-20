'use strict';
// Developer menu: tools for testing. Opened with ` (backtick) or DEV in the start menu.
// It's off by default. A secret code at any Gift Terminal switches it on or off for this
// browser (see DEVELOPING.md). Only a hash of the code is kept here.
const DEV_KEY = 'mythcode-dev', DEV_CODE_HASH = 2089431464;
const DEV = { enc: 'normal', sureCatch: false, ohko: false, glitch: false, on: false };
try { DEV.on = localStorage.getItem(DEV_KEY) === '1'; } catch (e) { /* storage blocked: stays off */ }
function devHash(s) { let x = 5381; for (const c of s) x = ((x * 33) ^ c.charCodeAt(0)) >>> 0; return x; }
function isDevCode(code) { return devHash(String(code || '').toUpperCase()) === DEV_CODE_HASH; }
function devShowKey() { const k = document.getElementById('devkey'); if (k) k.style.display = DEV.on ? '' : 'none'; }
function setDevMode(on) {
  DEV.on = !!on;
  try { if (on) localStorage.setItem(DEV_KEY, '1'); else localStorage.removeItem(DEV_KEY); } catch (e) { /* not saved */ }
  if (!on) Object.assign(DEV, { enc: 'normal', sureCatch: false, ohko: false, glitch: false });
  devShowKey();
}
devShowKey();
const ENC_RATE = { off: 0, normal: 0.1, always: 1 };

function devSetLevel(c, l) {
  l = Phaser.Math.Clamp(l, 1, 100);
  const old = stats(c).hp; c.lvl = l; c.exp = expFor(l);
  const mx = stats(c).hp; c.hp = c.hp <= 0 ? 0 : Phaser.Math.Clamp(c.hp + mx - old, 1, mx);
}
function devSetSpecies(c, id) {
  const S = G.state, f = stats(c).hp ? c.hp / stats(c).hp : 1;
  c.id = id; c.moves = makeCreature(id, c.lvl).moves;
  c.hp = Math.round(stats(c).hp * f); S.seen[id] = S.caught[id] = true;
}
const onOff = v => v ? 'ON' : 'OFF';

async function devPickSpecies(ui, title) {
  const i = await menu(ui, { title, items: SPECIES.map(s => ({ label: `${String(s.num).padStart(2, '0')} ${s.name}`, color: TYPE_COLOR[s.types[0]] })), w: 200, x: 8, y: 8, max: 9, depth: 1300 });
  return i < 0 ? null : SPECIES[i].id;
}
async function devPickLevel(ui, title = 'Level') {
  const lv = [1, 5, 10, 14, 15, 16, 18, 20, 22, 25, 30, 40, 50, 55, 60, 70, 100];
  const i = await menu(ui, { title, items: lv.map(String), w: 110, x: 214, y: 8, max: 9, depth: 1300 });
  return i < 0 ? null : lv[i];
}

async function devMenu(w) {
  const S = G.state, ui = w.ui, dlg = w.dlg;
  let start = 0;
  for (;;) {
    dlg.show(`DEV · ${S.credits} credits · team ${S.team.length} · cloud ${S.cloud.length} · Codex ${caughtCount()}/${SPECIES.length}`);
    const items = ['Edit creature', 'Add creature', 'Heal whole team', 'Credits +1000', 'Items +10 each', 'Key items: give all', 'Teleport', 'Start battle',
      'Codex: bind all', 'Codex: reset', 'Story flags', `Encounters: ${DEV.enc.toUpperCase()}`, `Sure catch: ${onOff(DEV.sureCatch)}`, `One-hit KO: ${onOff(DEV.ohko)}`, 'Time & weather', `Glitched wilds: ${onOff(DEV.glitch)}`, 'Phase 6 tools', 'Phase 7 tools', 'Phase 8 tools', 'Phase 9 tools', 'Scripts: case + all snippets', 'Close'];
    const i = await menu(ui, { title: 'DEV MENU', items, w: 210, x: 8, y: 8, max: 9, start, depth: 1250 });
    if (i < 0 || i === items.length - 1) break;
    start = i;
    if (i === 0) await devEditCreature(w);
    if (i === 1) {
      const id = await devPickSpecies(ui, 'Add which?'); if (!id) continue;
      const lv = await devPickLevel(ui); if (!lv) continue;
      const c = makeCreature(id, lv); S.seen[id] = S.caught[id] = true;
      if (S.team.length < 6) S.team.push(c); else S.cloud.push(c);
      Sound.sfx('caught'); dlg.show(`Added ${sp(id).name} Lv${lv} to the ${S.team.length <= 6 && S.team.includes(c) ? 'team' : 'Cloud'}.`); await wait(ui, 800);
    }
    if (i === 2) { healAll(); Sound.sfx('heal'); }
    if (i === 3) { S.credits += 1000; Sound.sfx('buy'); }
    if (i === 4) { for (const k in ITEMS) if (ITEMS[k].cat !== 'key' && ITEMS[k].cat !== 'script') addItem(k, 10); Sound.sfx('buy'); }
    if (i === 5) { for (const k in ITEMS) if (ITEMS[k].cat === 'key' && !ITEMS[k].story) addItem(k); S.expShare = true; Sound.sfx('save'); dlg.show('Gave the EXP Share (ON) and all three Sigils.'); await wait(ui, 900); }
    if (i === 6) { if (await devTeleport(w)) break; }
    if (i === 7) { if (await devBattle(w)) break; }
    if (i === 8) { SPECIES.forEach(s => { S.seen[s.id] = S.caught[s.id] = true; }); Sound.sfx('save'); }
    if (i === 9) { S.seen = {}; S.caught = {}; S.team.forEach(c => { S.seen[c.id] = S.caught[c.id] = true; }); Sound.sfx('back'); }
    if (i === 10) await devFlags(w);
    if (i === 11) DEV.enc = { off: 'normal', normal: 'always', always: 'off' }[DEV.enc];
    if (i === 12) DEV.sureCatch = !DEV.sureCatch;
    if (i === 13) DEV.ohko = !DEV.ohko;
    if (i === 14) await devTime(w);
    if (i === 15) DEV.glitch = !DEV.glitch;
    if (i === 16) { if (await devPhase6(w)) break; }
    if (i === 17) { if (await devPhase7(w)) break; }
    if (i === 18) { if (await devPhase8(w)) break; }
    if (i === 19) { if (await devPhase9(w)) break; }
    if (i === 20) { addItem('scriptcase'); S.snips = S.snips || {}; for (const k in SNIPS) S.snips[k] = true; S.caseUp = 5; S.credits += 20000; syncScripts(); Sound.sfx('save'); dlg.show('Gave the Script Case (10 slots), every snippet and 20000 credits.'); await wait(ui, 900); }
  }
  dlg.hide();
}

async function devEditCreature(w) {
  const S = G.state, ui = w.ui, dlg = w.dlg;
  if (!S.team.length) { dlg.show('No creatures on the team. Use Add creature.'); await wait(ui, 900); return; }
  const t = await teamScreen(ui, { title: 'DEV: edit which?' });
  if (t < 0) return;
  const c = S.team[t];
  let start = 0;
  for (;;) {
    const st = stats(c), evo = sp(c.id).evo;
    dlg.show(`${sp(c.id).name} Lv${c.lvl} · HP ${c.hp}/${st.hp} · ATK ${st.atk} DEF ${st.def} SPD ${st.spd} · ${c.status ? STATUS[c.status].name + ' · ' : ''}${c.held ? 'holds ' + ITEMS[c.held].name + ' · ' : ''}${c.moves.map(m => MOVES[m].name).join(', ')}`);
    const items = ['Level +1', 'Level +5', 'Level -1', 'Set level...', { label: evo ? `Evolve now (${sp(evo.to).name})` : 'Evolve now', disabled: !evo },
      'Change species...', 'Edit moves...', 'Default moves', 'Full heal', 'Set HP to 1', 'Faint (0 HP)', 'Set status...', 'Held item...', 'Summary', { label: 'Release', disabled: S.team.length < 2 }, `Friendship +50 (${friend(c)})`, 'Friendship -50', 'Friendship max', 'Back'];
    const i = await menu(ui, { title: `EDIT ${sp(c.id).name.toUpperCase()}`, items, w: 230, x: 8, y: 8, max: 9, start, depth: 1260 });
    if (i < 0 || i === items.length - 1) return;
    start = i;
    if (i === 0) devSetLevel(c, c.lvl + 1);
    if (i === 1) devSetLevel(c, c.lvl + 5);
    if (i === 2) devSetLevel(c, c.lvl - 1);
    if (i === 3) { const lv = await devPickLevel(ui, 'Set level'); if (lv) devSetLevel(c, lv); }
    if (i === 4) { const old = stats(c).hp; c.id = evo.to; c.hp = c.hp <= 0 ? 0 : c.hp + stats(c).hp - old; S.seen[c.id] = S.caught[c.id] = true; Sound.sfx('evolve'); }
    if (i === 5) { const id = await devPickSpecies(ui, 'Turn into...'); if (id) devSetSpecies(c, id); }
    if (i === 6) await devEditMoves(w, c);
    if (i === 7) c.moves = makeCreature(c.id, c.lvl).moves;
    if (i === 8) { c.hp = st.hp; cure(c); Sound.sfx('heal'); }
    if (i === 9) c.hp = 1;
    if (i === 10) { c.hp = 0; cure(c); }
    if (i === 11) {
      const ks = Object.keys(STATUS), j = await menu(ui, { title: 'Status', items: [...ks.map(k => ({ label: STATUS[k].name, color: STATUS[k].color })), 'None (cure)'], w: 160, x: 244, y: 8, depth: 1300 });
      if (j >= 0) { cure(c); if (j < ks.length && c.hp > 0) inflict(c, ks[j]); Sound.sfx('select'); }
    }
    if (i === 12) {
      const ks = Object.keys(ITEMS).filter(k => ITEMS[k].cat === 'held'), j = await menu(ui, { title: 'Held item', items: [...ks.map(k => ITEMS[k].name), 'None'], w: 190, x: 244, y: 8, max: 9, depth: 1300 });
      if (j >= 0) { if (j < ks.length) c.held = ks[j]; else delete c.held; Sound.sfx('select'); }
    }
    if (i === 13) await summaryScreen(ui, c);
    if (i === 14) { S.team.splice(S.team.indexOf(c), 1); dlg.show(`Released ${sp(c.id).name}.`); await wait(ui, 700); return; }
    if (i === 15) addFriend(c, 50);
    if (i === 16) addFriend(c, -50);
    if (i === 17) c.fr = 255;
    if (i >= 15 && i <= 17) Sound.sfx(i === 16 ? 'down' : 'up');
    if ([0, 1, 2, 3].includes(i)) Sound.sfx('levelup');
    if (i === 4) S.seen[c.id] = S.caught[c.id] = true;
  }
}

async function devEditMoves(w, c) {
  const ui = w.ui, ids = Object.keys(MOVES);
  for (;;) {
    const slots = [0, 1, 2, 3].map(k => c.moves[k] ? { label: MOVES[c.moves[k]].name, color: TYPE_COLOR[MOVES[c.moves[k]].type || 'None'] } : { label: '- empty -', color: COL.dim });
    const s = await menu(ui, { title: 'Which slot?', items: slots, w: 180, x: 244, y: 8, depth: 1300 });
    if (s < 0) return;
    const items = ids.map(id => { const m = MOVES[id]; return { label: `${m.name.padEnd(13)}${m.pow ? String(m.pow).padStart(3) : 'sts'}`, color: TYPE_COLOR[m.type || 'None'] }; });
    items.push({ label: '(remove move)', color: COL.pink });
    const k = await menu(ui, { title: `Slot ${s + 1}`, items, w: 230, x: 244, y: 8, max: 9, depth: 1310,
      onMove: j => w.dlg.show(j < ids.length ? `${MOVES[ids[j]].name}: ${(MOVES[ids[j]].type || 'Neutral')} · ${MOVES[ids[j]].pow ? 'Power ' + MOVES[ids[j]].pow + ' · ' + MOVES[ids[j]].acc + '%' : statusText(MOVES[ids[j]])}` : 'Remove the move in this slot.') });
    if (k < 0) continue;
    if (k === ids.length) { if (c.moves[s] && c.moves.length > 1) c.moves.splice(s, 1); else Sound.sfx('bump'); continue; }
    const mv = ids[k];
    const dup = c.moves.indexOf(mv);
    if (dup >= 0 && dup !== s) { Sound.sfx('bump'); w.dlg.show('It already knows that move.'); await wait(ui, 700); continue; }
    if (c.moves[s]) c.moves[s] = mv; else c.moves.push(mv);
    Sound.sfx('select');
  }
}

async function devTeleport(w) {
  const dests = [
    ['Circuit Grove: start', 'grove', MAPS.grove.start.x, MAPS.grove.start.y],
    ['Circuit Grove: east exit', 'grove', 38, 12],
    ['Glitch Marsh: entrance', 'marsh', 1, 11],
    ['Glitch Marsh: Juno bridge', 'marsh', 27, 11],
    ['Glitch Marsh: north exit', 'marsh', 29, 1],
    ['Server Shrine: entrance', 'shrine', 16, 28],
    ['Server Shrine: Sol gate', 'shrine', 16, 9],
    ['Server Shrine: Guardian altar', 'shrine', 16, 5],
    ['Marsh: data-sea shore (Surf)', 'marsh', 11, 5],
    ['Shrine: chasm edge (Glide)', 'shrine', 27, 4],
    ['Shrine: sealed gate (Decrypt)', 'shrine', 6, 27],
    ['Static Wastes: entrance', 'wastes', 1, 5],
    ['Static Wastes: outpost', 'wastes', 23, 11],
    ['Glitch City: plaza', 'city', 20, 14],
    ['Netwalker Center', 'center', 9, 6], ['Glitch Mart', 'mart', 9, 5],
    ['Glitch City: Arena', 'city', 36, 16],
    ['Volcano: entrance', 'volcano', 17, 1],
    ['Volcano: outpost', 'volcano', 3, 13],
    ['Volcano: Guardian chamber', 'volcano', 22, 27],
    ['Glitch City: Cloud Lift', 'city', 21, 6],
    ['Glitch City: dive point', 'city', 39, 23],
    ['Cloud Peaks: lift', 'peaks', 21, 32],
    ['Cloud Peaks: chasm edge', 'peaks', 9, 20],
    ['Cloud Peaks: summit', 'peaks', 17, 4],
    ['Sunken Archive: entrance', 'archive', 19, 29],
    ['Sunken Archive: outpost', 'archive', 18, 23],
    ['Sunken Archive: moat', 'archive', 19, 7],
    ['Sunken Archive: vault gate', 'archive', 33, 14],
    ['Server Shrine: Kernel hatch', 'shrine', 16, 2],
    ['Kernel: entrance', 'kernel', 16, 2],
    ['Kernel: Kade', 'kernel', 20, 17],
    ['Kernel: Core (LOOPBACK)', 'kernel', 16, 31],
    ['Glitch City: rematches', 'city', 4, 14],
  ];
  const i = await menu(w.ui, { title: 'Teleport', items: dests.map(d => d[0]), w: 250, x: 220, y: 8, max: 9, depth: 1300 });
  if (i < 0) return false;
  const [, m, x, y] = dests[i];
  Sound.sfx('warp'); w.enter(m, x, y, 'up'); saveGame();
  return true;
}

async function devBattle(w) {
  const S = G.state, ui = w.ui;
  if (!S.team.some(c => c.hp > 0)) { w.dlg.show('Your team needs a creature that can fight.'); await wait(ui, 900); return false; }
  const tids = Object.keys(TRAINERS).filter(k => TRAINERS[k].look);
  const items = ['Wild: pick species', 'Wild Echo: pick species', 'Wild: from this zone', ...tids.map(k => `Trainer: ${TRAINERS[k].name} (${k})`), ...Object.keys(GUARDIANS).map(g => `Boss: ${sp(g).name}`)];
  const i = await menu(ui, { title: 'Start battle', items, w: 250, x: 220, y: 8, max: 9, depth: 1300 });
  if (i < 0) return false;
  let res;
  if (i <= 1) {
    const id = await devPickSpecies(ui, i ? 'Echo species' : 'Wild species'); if (!id) return false;
    const lv = await devPickLevel(ui); if (!lv) return false;
    res = await w.battle({ kind: 'wild', foes: [i ? makeEcho(id, lv) : makeCreature(id, lv)] });
  } else if (i === 2) { w.dlg.hide(); await w.wild(); return true; }
  else if (i < 3 + tids.length) { const id = tids[i - 3]; res = await w.battle({ kind: 'trainer', trainer: id, foes: makeTeam(TRAINERS[id].team), music: TRAINERS[id].rival ? 'rival' : null }); }
  else { const g = Object.keys(GUARDIANS)[i - 3 - tids.length], gd = GUARDIANS[g], b = gd.echo && g !== 'loopback' ? makeEcho(g, gd.lvl) : makeCreature(g, gd.lvl); b.boost = 1.4; b.hp = stats(b).hp; if (gd.moves) b.moves = gd.moves.slice(); res = await w.battle({ kind: 'boss', trainer: gd.trainer, foes: [b], bossLines: gd.boss }); }
  w.dlg.hide();
  await w.afterBattle(res);
  return true;
}

async function devFlags(w) {
  const S = G.state;
  const F = [['juno', 'Juno beaten'], ['sol', 'Sol beaten'], ['guardian', 'Ouroboot beaten'], ['loopback', 'LOOPBACK escaped'], ['kade1', 'Kade 1 beaten'], ['mira1', 'Mira 1 beaten'],
    ['echo1', 'Echo 1 freed'], ['echo2', 'Echo 2 freed'], ['kade2', 'Kade 2 beaten'], ['cityIntro', 'City broadcast seen'], ['mira2', 'Mira 2 beaten'], ['arena0', 'Arena Ace cleared'],
    ['echo3', 'Echo 3 freed'], ['echo4', 'Echo 4 freed'], ['kade3', 'Kade 3 beaten'], ['forge', 'Hephaestack beaten'], ['arena1', 'Arena Elite cleared'],
    ['lift', 'Cloud Lift unlocked'], ['echo5', 'Echo 5 freed'], ['kade4', 'Kade 4 beaten'], ['echo6', 'Echo 6 freed'], ['tempest', 'Raijinet beaten'],
    ['echo7', 'Echo 7 freed'], ['mira3', 'Mira 3 beaten'], ['echo8', 'Echo 8 freed'], ['rootg', 'Akashroot beaten'],
    ['echo9', 'Echo 9 freed'], ['kade5', 'Kade 5 beaten'], ['echo10', 'Echo 10 freed'], ['loopback1', 'LOOPBACK phase 1 beaten'], ['kernel', 'LOOPBACK defeated'],
    ['arena2', 'Arena Champion cleared'], ['champion', 'Network Champion']];
  const GS = Object.keys(GUARDIANS);
  let start = 0;
  for (;;) {
    const items = [...F.map(([k, n]) => `${n}: ${onOff(S.flags[k])}`), ...GS.map(g => `${sp(g).name} bound: ${onOff(S.caught[g])}`), 'Back'];
    const i = await menu(w.ui, { title: 'Story flags', items, w: 250, x: 220, y: 8, max: 9, start, depth: 1300 });
    if (i < 0 || i === items.length - 1) break;
    start = i;
    if (i < F.length) S.flags[F[i][0]] = !S.flags[F[i][0]];
    else { const g = GS[i - F.length]; S.caught[g] = !S.caught[g]; }
  }
  // respawn NPCs so trainers and Guardians reflect the flags
  w.enter(S.map, S.x, S.y, S.dir);
  if (w.npcAt(S.x, S.y)) { const r = MAPS[S.map].respawn || MAPS[S.map].start; w.enter(S.map, r.x, r.y, 'down'); }
}

async function devTime(w) {
  const S = G.state, ui = w.ui, dlg = w.dlg;
  for (;;) {
    dlg.show(`DEV · ${clockStr()} (${timeOfDay()}) · weather here: ${WEATHER[w.wx || 'clear'].name}`);
    const wk = Object.keys(WEATHER);
    const items = ['Dawn (6:00)', 'Day (12:00)', 'Dusk (19:00)', 'Night (23:00)', '+1 hour', ...wk.map(k => 'Weather: ' + WEATHER[k].name), 'Back'];
    const i = await menu(ui, { title: 'TIME & WEATHER', items, w: 200, x: 8, y: 8, max: 9, depth: 1260 });
    if (i < 0 || i === items.length - 1) return;
    if (i < 4) skipTo([6, 12, 19, 23][i]);
    else if (i === 4) S.clock += 60;
    else { S.wx[S.map] = { w: wk[i - 5], until: S.clock + 240 }; }
    Sound.sfx('select'); w.envTick(true);
  }
}

async function devPhase6(w) {
  const S = G.state, ui = w.ui, dlg = w.dlg;
  for (;;) {
    dlg.show(`DEV · achievements ${achCount()}/${ACHIEVEMENTS.length} · splices ${Object.keys(S.splices || {}).length} · riding ${onOff(S.riding)}`);
    const items = ['Give Harness + Saddle + lab', 'Go home', 'Add random Splice', 'Make lead Glitched', 'Visit every zone', 'Unlock all achievements', 'Reset achievements', 'Show trade code of lead', 'Back'];
    const i = await menu(ui, { title: 'PHASE 6', items, w: 250, x: 8, y: 8, max: 9, depth: 1260 });
    if (i < 0 || i === items.length - 1) return;
    if (i === 0) { addItem('harness'); addItem('skysaddle'); S.flags.forge = true; S.flags.pip = true; }
    if (i === 1) { w.enter('home', 10, 7, 'down'); dlg.hide(); return 'warped'; }
    if (i === 2) {
      const ok = SPECIES.filter(s => !NO_SPLICE.includes(s.id)), a = Phaser.Utils.Array.GetRandom(ok).id; let b = a; while (b === a) b = Phaser.Utils.Array.GetRandom(ok).id;
      const c = makeSplice(makeCreature(a, 30), makeCreature(b, 30)); S.splices = S.splices || {}; S.splices[c.id] = true;
      if (S.team.length < 6) S.team.push(c); else S.cloud.push(c);
      dlg.show(`Added ${sp(c.id).name} (${sp(a).name} + ${sp(b).name}).`); await wait(ui, 900);
    }
    if (i === 3 && S.team[0]) { S.team[0].gl = true; S.glitched = S.glitched || {}; S.glitched[S.team[0].id] = true; w.refreshPartner(); }
    if (i === 4) { S.visited = S.visited || {}; Object.keys(MAPS).forEach(m => { S.visited[m] = true; }); }
    if (i === 5) { S.ach = {}; ACHIEVEMENTS.forEach(a => { S.ach[a.id] = true; }); }
    if (i === 6) S.ach = {};
    if (i === 7 && S.team[0]) await showCode(ui, encodeTrade(S.team[0]), 'DEV: LEAD AS TRADE CODE');
    Sound.sfx('select');
  }
}

async function devPhase7(w) {
  const S = G.state, ui = w.ui, dlg = w.dlg;
  for (;;) {
    dlg.show(`DEV · rep ROOT ${repOf('root')} UNB ${repOf('unbound')} SYN ${repOf('syndicate')} · ch5 ${onOff(S.flags.ch5)} · ch5 done ${onOff(S.flags.ch5done)} · ch6 ${onOff(S.flags.ch6)}`);
    const items = ['Start chapter 5 (open hatch)', 'Finish chapter 5 (open Citadel)', 'Go: Deprecated Fields', 'Go: Patch Bazaar', 'Go: Fragment Woods', 'Go: Rollback Citadel',
      'Give 3 Backup Shards', 'Rep +2 all factions', 'Rep reset', 'Double battle test (LOOPBACK)', 'Double battle test (solo)', 'Quest log', 'Back'];
    const i = await menu(ui, { title: 'PHASE 7', items, w: 270, x: 8, y: 8, max: 9, depth: 1260 });
    if (i < 0 || i === items.length - 1) return;
    if (i === 0) { Object.assign(S.flags, { kernel: true, ch5: true }); S.quests = S.quests || {}; if (!S.quests.main5) S.quests.main5 = { stage: 0, end: null }; }
    if (i === 1) { Object.assign(S.flags, { kernel: true, ch5: true, purgeReady: true, ch5done: true }); S.quests = S.quests || {}; S.quests.main5 = { stage: 2, end: 'done' }; if (!S.quests.main6) S.quests.main6 = { stage: 0, end: null }; }
    const go = { 2: ['fields', 20, 12], 3: ['bazaar', 17, 11], 4: ['woods', 19, 14], 5: ['citadel', 14, 28] }[i];
    if (go) { w.enter(go[0], go[1], go[2], 'up'); dlg.hide(); return 'warped'; }
    if (i === 6) S.bag.backupshard = 3;
    if (i === 7) { S.rep = S.rep || {}; for (const f of ['root', 'unbound', 'syndicate']) S.rep[f] = (S.rep[f] || 0) + 2; }
    if (i === 8) S.rep = { root: 0, unbound: 0, syndicate: 0 };
    if (i === 9 || i === 10) {
      dlg.hide();
      const cfg = { kind: 'trainer', trainer: 'wardens1', foes: makeTeam(TRAINERS.wardens1.team), double: true };
      if (i === 9) cfg.ally = allyFor('loopback');
      const r = await w.battle(cfg); if (r === 'lose') healAll();
      return 'warped';
    }
    if (i === 11) await questScreen(ui);
  }
}

async function devPhase8(w) {
  const S = G.state, ui = w.ui, dlg = w.dlg;
  const Q = (id, stage, end = null) => { S.quests = S.quests || {}; S.quests[id] = { stage, end }; };
  for (;;) {
    dlg.show(`DEV · ch6 ${onOff(S.flags.ch6)} · ch7 ${onOff(S.flags.ch7)} · ch8 ${onOff(S.flags.ch8)} · Kade free ${onOff(S.flags.kadeFree)} · leaning ${S.flags.leaning || '-'}`);
    const items = ['Skip to Act 3 (finish ch6)', 'Finish Shore side quests', 'Finish chapter 7 (open Hollow)', 'Go: Null Shore', 'Go: Syndicate Foundry', 'Go: The Hollow',
      'Free Kade', 'Rep +5 all factions', 'Double battle test (Kade)', 'Fight Hollowmaw (boss)', 'Back'];
    const i = await menu(ui, { title: 'PHASE 8', items, w: 270, x: 8, y: 8, max: 9, depth: 1260 });
    if (i < 0 || i === items.length - 1) return;
    if (i === 0) { Object.assign(S.flags, { kernel: true, ch5: true, purgeReady: true, ch5done: true, prime: true, ch6: true }); Q('main5', 2, 'done'); Q('main6', 0, 'done'); }
    if (i === 1) { Object.assign(S.flags, { whisper1: true, whisper2: true, whisper3: true, pylon1: true, pylon2: true, pylon3: true, kadeFree: true, ritualReady: true, lbShore: true, shoreIntro: true });
      Q('whispers', 0, 'done'); Q('pylons', 0, 'done'); Q('kadedebt', 0, 'paid'); Q('main7', 2); }
    if (i === 2) { Object.assign(S.flags, { ch6: true, ritualReady: true, shoreIntro: true, ch7: true }); Q('main7', 2, 'done'); if (!quest('main8')) Q('main8', 0); }
    const go = { 3: ['nullshore', 20, 14], 4: ['foundry', 14, 25], 5: ['hollow', 15, 26] }[i];
    if (go) { w.enter(go[0], go[1], go[2], 'up'); dlg.hide(); return 'warped'; }
    if (i === 6) S.flags.kadeFree = true;
    if (i === 7) { S.rep = S.rep || {}; for (const f of ['root', 'unbound', 'syndicate']) S.rep[f] = (S.rep[f] || 0) + 5; }
    if (i === 8) {
      dlg.hide();
      const cfg = w.trainerCfg('sable2'); cfg.ally = allyFor('kade');
      const r = await w.battle(cfg); if (r === 'lose') healAll();
      return 'warped';
    }
    if (i === 9) {
      dlg.hide();
      const boss = makeCreature('hollowmaw', TRAINERS.maw.team[0][1]); boss.boost = 1.3; boss.hp = stats(boss).hp;
      const r = await w.battle({ kind: 'boss', trainer: 'maw', foes: [boss], music: 'final', noBind: 'Hollowmaw swallows the Core whole!' });
      if (r === 'lose') healAll();
      return 'warped';
    }
  }
}

async function devPhase9(w) {
  const S = G.state, ui = w.ui, dlg = w.dlg;
  const Q = (id, stage, end = null) => { S.quests = S.quests || {}; S.quests[id] = { stage, end }; };
  for (;;) {
    dlg.show(`DEV · ch8 ${onOff(S.flags.ch8)} · ending ${S.flags.finale || '-'} · seen ${Object.keys(S.flags.endings || {}).join(',') || '-'} · Glitched ${Object.keys(S.glitched || {}).length}`);
    const items = ['Skip to the finale (finish ch8)', 'Go: The Threshold', 'Go: The Door', 'Go: The Static Sea', 'Set ending: Restore', 'Set ending: Open Door', 'Set ending: Balance',
      'Rep +3 all factions', 'Test: Balance double battle', 'Test: ROOTKEEPER boss', 'Back'];
    const i = await menu(ui, { title: 'PHASE 9', items, w: 270, x: 8, y: 8, max: 9, depth: 1260 });
    if (i < 0 || i === items.length - 1) return;
    if (i === 0) { Object.assign(S.flags, { kernel: true, ch5: true, ch5done: true, prime: true, ch6: true, shoreIntro: true, ritualReady: true, ch7: true, miraSaved: true, ch8: true, leaning: S.flags.leaning || 'balance' });
      Q('main7', 2, 'done'); Q('main8', 1, 'done'); if (!quest('main9')) Q('main9', 0); }
    const go = { 1: ['threshold', 17, 25], 2: ['door', 9, 12], 3: ['staticsea', 16, 23] }[i];
    if (go) { w.enter(go[0], go[1], go[2], 'up'); dlg.hide(); return 'warped'; }
    if (i >= 4 && i <= 6) { const r = ['restore', 'open', 'balance'][i - 4]; S.flags.ch8 = true; S.flags.finale = r; S.flags.endings = S.flags.endings || {}; S.flags.endings[r] = true; Q('main9', 1, r); }
    if (i === 7) { S.rep = S.rep || {}; for (const f of ['root', 'unbound', 'syndicate']) S.rep[f] = (S.rep[f] || 0) + 3; }
    if (i === 8) {
      dlg.hide();
      const cfg = w.trainerCfg('door_final'); cfg.ally = allyFor('council'); cfg.foes.forEach(f => { f.boost = 1.25; f.hp = stats(f).hp; });
      const r = await w.battle(cfg); if (r === 'lose') healAll();
      return 'warped';
    }
    if (i === 9) {
      dlg.hide();
      const boss = makeCreature('rootkeeper', TRAINERS.rkboss.team[0][1]); boss.boost = 1.6; boss.hp = stats(boss).hp;
      const r = await w.battle({ kind: 'boss', trainer: 'rkboss', foes: [boss], music: 'final', noBind: 'It is far too strong to bind right now!' });
      if (r === 'lose') healAll();
      return 'warped';
    }
  }
}

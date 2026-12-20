'use strict';
// ---------- Things to spend credits on: Move Discs, home decor, outfits and treasure maps ----------
// Loaded after world.js. Adds to ITEMS, STOCK and OUTFITS, and provides the scripts the World scene calls.

// ===== Move Discs =====
// move: [price, tier]. tier 0: Glitch City from the start, 1: Glitch City after the Tempest Sigil,
// 2: the Bazaar broker, 3: treasure maps only
const DISCS = {
  rootnet: [1800, 0], nightglide: [2500, 0], lavascript: [2500, 0], cyclone: [2500, 0], neurotoxin: [2500, 0], flashover: [2500, 0],
  thunderhead: [3000, 0], rotbloom: [3000, 0], recursion: [3000, 0], trojan: [3000, 0], heavyrack: [3000, 0], surge: [3000, 0],
  eclipse: [3500, 0], solarflare: [3500, 0], tidal: [3500, 0],
  photosynth: [2000, 0], compile: [2000, 0], firewall: [2000, 0], overclock: [2000, 0], malware: [2000, 0], lullaby: [2000, 0], scorch: [2000, 0],
  coilsqueeze: [4500, 1], megavolt: [6000, 1], infinite: [6000, 1], worldroot: [7000, 1], titanframe: [7000, 1], supernova: [8000, 1],
  forgehammer: [8000, 2], overdrive: [9000, 2], kernelpanic: [9000, 2], skyfall: [9000, 2], akashic: [9000, 2], jamwave: [2500, 2], pixiedust: [2500, 2], dreamveil: [2500, 2],
  magmacore: [10000, 3], thunderwing: [10000, 3], labyrinth: [9000, 3], raijindrum: [10000, 3], bonequake: [9000, 3], lockjaw: [8000, 3], hungerbite: [8000, 3], auspice: [8000, 3],
};
for (const [m, [price, tier]] of Object.entries(DISCS)) {
  const mv = MOVES[m]; if (!mv) continue;
  ITEMS['disc_' + m] = { name: mv.name + ' Disc', cat: 'disc', price, move: m, tier,
    desc: `Teaches ${mv.name} (${mv.type || 'Neutral'}, ${mv.pow ? 'Power ' + mv.pow : 'status move'}). ${mv.type ? `Any ${mv.type} Mythcode can learn it.` : 'Any Mythcode can learn it.'} Used up when taught.` };
}
const discKeys = f => Object.keys(ITEMS).filter(k => ITEMS[k].cat === 'disc' && f(ITEMS[k]));
// a shop's stock, worked out when you open it
function stockOf(id) {
  const S = G.state;
  if (id === 'discs') return discKeys(it => it.tier === 0 || (it.tier === 1 && S.flags.tempest));
  if (id === 'discsX') return discKeys(it => it.tier === 1 || it.tier === 2);
  return STOCK[id] || STOCK.basic;
}
function discProblem(c, k) {
  const mv = MOVES[ITEMS[k].move], n = sp(c.id).name;
  if (c.moves.includes(ITEMS[k].move)) return `${n} already knows ${mv.name}.`;
  if (mv.type && !sp(c.id).types.includes(mv.type)) return `${n} can't learn ${mv.name}. Only ${mv.type} Mythcodes can.`;
  return null;
}
async function teachDisc(w, k) {
  const S = G.state, it = ITEMS[k], mv = MOVES[it.move];
  const t = await teamScreen(w.ui, { title: `Teach ${mv.name} to which Mythcode?` });
  if (t < 0) return;
  const c = S.team[t], n = sp(c.id).name, why = discProblem(c, k);
  if (why) { Sound.sfx('bump'); await w.dlg.say(why); return; }
  if (c.moves.length >= 4) {
    w.dlg.show(`${n} already knows 4 moves. Forget one to make room for ${mv.name}?`);
    const i = await menu(w.ui, { title: 'Forget which move?', items: [...c.moves.map(id => ({ label: MOVES[id].name, color: TYPE_COLOR[MOVES[id].type || 'None'] })), 'Cancel'], w: 220, x: W - 226, y: 8 });
    if (i < 0 || i === 4) { await w.dlg.say(`${n} did not learn ${mv.name}. You kept the disc.`); return; }
    const old = MOVES[c.moves[i]].name; c.moves[i] = it.move; S.bag[k]--;
    Sound.sfx('levelup'); await w.dlg.say(`${n} forgot ${old} and learned ${mv.name}!`);
  } else { c.moves.push(it.move); S.bag[k]--; Sound.sfx('levelup'); await w.dlg.say(`${n} learned ${mv.name}!`); }
  saveGame();
}

// ===== Outfits from the tailors (and a few found with treasure maps) =====
const SHOP_OUTFITS = {
  street:   { name: 'Street Runner', coat: '#2a2a3a', trim: '#ff5fa2', hat: 'cap', hatc: '#ff5fa2', price: 2000, shop: 'city', desc: 'A cap and a quick-dry jacket.' },
  sunset:   { name: 'Sunset', coat: '#e0662c', trim: '#ffd34d', hood: '#ffb03a', price: 2500, shop: 'city', desc: 'Warm colours for long walks.' },
  mint:     { name: 'Mint Byte', coat: '#5fbfa0', trim: '#ffffff', hood: '#c8fff0', price: 2500, shop: 'city', desc: 'Fresh and clean.' },
  circuit:  { name: 'Circuit Weave', coat: '#1a3a2a', trim: '#5ef2d6', stripe: '#5ef2d6', price: 3000, shop: 'city', desc: 'Fabric woven with glowing traces.' },
  wanderer: { name: 'Wanderer', coat: '#4a3a5a', trim: '#ffd34d', scarf: '#ff7a3c', price: 3500, shop: 'city', desc: 'A long scarf for windy zones.' },
  noir:     { name: 'Noir', coat: '#141018', trim: '#c8c8d0', hat: 'top', hatc: '#141018', price: 6000, shop: 'city', desc: 'A top hat and a sharp coat.' },
  knight:   { name: 'Firewall Knight', coat: '#8a90a8', trim: '#ff5fa2', hood: '#c0c8d8', cape: '#3a3f52', price: 12000, shop: 'city', desc: 'Armour plating and a heavy cape.' },
  monarch:  { name: 'Monarch', coat: '#5a2a8a', trim: '#ffd34d', cape: '#8a2a3a', hat: 'crown', hatc: '#ffd34d', price: 18000, shop: 'city', desc: 'A crown, a cape, the works.' },
  ghost:    { name: 'Static Ghost', coat: '#d8d8e0', trim: '#9a9aa8', hood: '#e8e8f0', price: 8000, shop: 'bazaar', desc: 'Pale as old static.' },
  oni:      { name: 'Oni', coat: '#8a1a1a', trim: '#ffd34d', hat: 'horns', hatc: '#ffe9c0', price: 10000, shop: 'bazaar', desc: 'Two little horns, very fierce.' },
  kitsune:  { name: 'Kitsune', coat: '#f4f0ff', trim: '#ff5fa2', hat: 'ears', hatc: '#ffb03a', price: 10000, shop: 'bazaar', desc: 'Fox ears from an old festival pattern.' },
  hollowed: { name: 'Hollowed', coat: '#1a0610', trim: '#ff2a5a', cape: '#2a0618', price: 15000, shop: 'bazaar', desc: 'It feels like it is watching you back.' },
  hunter:   { name: 'Treasure Hunter', coat: '#6b4a2a', trim: '#ffd34d', hat: 'cap', hatc: '#8a5a2a', scarf: '#c83a2a', tmap: 0, desc: 'Found with a treasure map.' },
  corsair:  { name: 'Corsair', coat: '#2a1a3a', trim: '#ffd34d', hat: 'tricorn', hatc: '#1a1424', scarf: '#ff2a5a', tmap: 3, desc: 'Found with a treasure map.' },
  prism:    { name: 'Prism', coat: '#3a2a6a', trim: '#ff5fa2', stripe: '#5ef2d6', hood: '#ffd34d', tmap: 6, desc: 'Found with a treasure map.' },
  seraph:   { name: 'Seraph', coat: '#ffffff', trim: '#ffd34d', hood: '#fff4d0', hat: 'halo', hatc: '#ffe14d', cape: '#e8e4f4', tmap: 12, desc: 'Found with a treasure map.' },
};
for (const [k, o] of Object.entries(SHOP_OUTFITS)) {
  OUTFITS[k] = Object.assign({ need: 'own_' + k, how: o.shop ? `Sold at ${o.shop === 'city' ? 'Threads in Glitch City' : 'the stitcher in the Patch Bazaar'}.` : 'Found with a treasure map.' }, o);
}
async function tailor(w, n) {
  w.faceNpc(n);
  const S = G.state, ids = Object.keys(OUTFITS).filter(k => OUTFITS[k].shop === n.def.stock), dir = S.dir;
  let wear = S.outfit, start = Math.max(0, ids.indexOf(S.outfit));
  const show = () => { Art.buildPlayer(w); w.player.setTexture('p_player_down_0'); };
  await w.dlg.say(n.def.greet, { noWait: true });
  for (;;) {
    const owned = k => !!S.flags['own_' + k];
    const i = await menu(w.ui, { title: `Credits: ${S.credits}`, items: ids.map(k => ({ label: `${OUTFITS[k].name.padEnd(16)}${owned(k) ? (k === wear ? ' WORN' : 'OWNED') : String(OUTFITS[k].price).padStart(6)}`, color: owned(k) ? COL.cyan : COL.text })),
      w: 262, x: W - 268, y: 8, start, max: 9,
      onMove: j => { const k = ids[j]; S.outfit = k; show(); w.dlg.show(owned(k) ? `You own the ${OUTFITS[k].name} outfit. Choose it to change into it.` : `Trying on: ${OUTFITS[k].name}. ${OUTFITS[k].desc}`); } });
    if (i < 0) break;
    start = i; const k = ids[i], o = OUTFITS[k];
    if (owned(k)) { wear = k; Sound.sfx('select'); w.dlg.show(`You changed into the ${o.name} outfit.`); await wait(w.ui, 700); continue; }
    if (S.credits < o.price) { Sound.sfx('bump'); w.dlg.show("THREADS: That one's a little out of your budget right now."); await wait(w.ui, 1000); continue; }
    if (!await w.ask(`Buy the ${o.name} outfit for ${o.price} credits?`)) continue;
    S.credits -= o.price; S.flags['own_' + k] = true; wear = k; S.outfit = k; show(); Sound.sfx('buy');
    await w.dlg.say(`You bought the ${o.name} outfit and changed into it! You can switch outfits any time from APPEARANCE on your Trainer Card.`);
  }
  S.outfit = wear; S.dir = dir; Art.buildPlayer(w); w.placePlayer(); saveGame();
  await w.dlg.say('Come back any time. New patterns arrive... eventually.');
}

// ===== Home decor =====
// at: tile in the Home Node. wall: drawn on the wall row. floor: a rug drawn under everything. rare: treasure maps only
const DECOR = {
  fern:     { name: 'Data Fern', price: 1500, at: [1, 7], desc: 'A potted fern with leaves like circuit traces.' },
  lavalamp: { name: 'Lava Lamp', price: 2000, at: [8, 2], desc: 'Blobs of warm code drift up and down. Very relaxing.' },
  poster:   { name: 'Partner Poster', price: 1200, at: [13, 1], wall: true, desc: 'A poster of your first partner, looking heroic.' },
  netmap:   { name: 'Network Poster', price: 1200, at: [4, 1], wall: true, desc: 'A map of the Network. Someone has drawn a little heart on Circuit Grove.' },
  bonsai:   { name: 'Byte Bonsai', price: 2500, at: [20, 7], desc: 'It grows one pixel a year.' },
  rug:      { name: 'Glitch Rug', price: 3000, at: [9, 3], floor: true, desc: 'A soft rug in a pattern that never quite loads the same way twice.' },
  shelf:    { name: 'Archive Shelf', price: 3500, at: [3, 2], desc: 'Old manuals, a few logs, and a book called "So You Bound a Legend".' },
  tank:     { name: 'Data Tank', price: 6000, at: [1, 4], desc: 'Little packet-fish swim laps in glowing water.' },
  jukebox:  { name: 'Jukebox', price: 7000, at: [14, 2], desc: 'Plays the songs of zones you have visited. Use it to change your home music.' },
  arcade:   { name: 'Arcade Cabinet', price: 8000, at: [20, 4], desc: 'Loaded with SNAKE.EXE. Your high score is saved.' },
  holotree: { name: 'Holo Tree', price: 10000, at: [16, 10], desc: 'A tree of light for the garden. Your Mythcodes nap under it.' },
  fountain: { name: 'Code Fountain', price: 12000, at: [5, 10], desc: 'A fountain of bubbling data for the garden.' },
  statue:   { name: 'Guardian Statue', price: 20000, at: [16, 5], desc: 'A statue of Ouroboot, the first Guardian you faced.' },
  scope:    { name: 'Star Scope', at: [13, 2], rare: true, desc: 'A brass telescope from an old map. The stars look closer than they should.' },
  idol:     { name: 'Golden Idol', at: [5, 5], rare: true, desc: 'A small gold idol dug up from a treasure spot. It hums.' },
  neon:     { name: 'Neon Sign', at: [17, 1], wall: true, rare: true, desc: 'A buzzing sign that says HOME in pink light.' },
};
function spawnDecor(w) {
  const S = G.state, D = S.decor || {};
  for (const [id, d] of Object.entries(DECOR)) {
    if (!D[id]) continue;
    const [x, y] = d.at;
    if (d.floor) { w.objs.push(w.add.image(x * 16, y * 16, 'dec_' + id).setOrigin(0).setDepth(-8)); continue; }
    w.spawn({ kind: 'decor', id, img: 'dec_' + id }, x, y);
    if (d.wall) { const n = w.npcs[w.npcs.length - 1]; n.spr.setOrigin(0.5, 0.5).setPosition(x * 16 + 8, y * 16 + 8).setDepth(-5); }
  }
}
async function useDecor(w, n) {
  const S = G.state, id = n.def.id, d = DECOR[id];
  if (id === 'jukebox') {
    const songs = ['home', ...new Set(Object.keys(S.visited || {}).filter(m => MAPS[m] && TRACKS[MAPS[m].music] && MAPS[m].music !== 'home').map(m => MAPS[m].music))];
    const names = songs.map(s => s === 'home' ? 'Home Node' : (Object.values(MAPS).find(m => m.music === s) || {}).name || s);
    const i = await menu(w.ui, { title: 'JUKEBOX', items: names, w: 200, x: W - 206, y: 8, max: 9, start: Math.max(0, songs.indexOf(S.homeMusic || 'home')) });
    if (i < 0) return;
    S.homeMusic = songs[i]; Sound.music(songs[i]); await w.dlg.say(`The jukebox clicks over to the ${names[i]} song.`); return;
  }
  if (id === 'arcade') {
    const sc = Math.random() < 0.025 ? 404 : 40 + Math.floor(Math.random() * 400);
    if (await arcadeEgg(w, sc)) { S.arcadeHi = Math.max(S.arcadeHi || 0, sc); return; }
    S.arcadeHi = Math.max(S.arcadeHi || 0, sc);
    Sound.sfx('select'); await w.dlg.say(`You play a round of SNAKE.EXE... Score: ${sc}! High score: ${S.arcadeHi}.`);
    if (sc >= 400) { addItem('databerry'); Sound.sfx('buy'); await w.dlg.say('A Data Berry drops out of the prize slot!'); }
    return;
  }
  await w.talk([d.desc]);
}
async function decorShop(w) {
  const S = G.state; S.decor = S.decor || {};
  const ids = Object.keys(DECOR).filter(k => !DECOR[k].rare || k in S.decor);
  let start = 0, changed = false;
  for (;;) {
    const i = await menu(w.ui, { title: `Credits: ${S.credits}`, items: ids.map(k => ({ label: `${DECOR[k].name.padEnd(16)}${k in S.decor ? 'OWNED' : String(DECOR[k].price).padStart(6)}`, color: k in S.decor ? COL.cyan : COL.text })),
      w: 262, x: W - 268, y: 8, start, max: 9, onMove: j => w.dlg.show(DECOR[ids[j]].desc) });
    if (i < 0) break;
    start = i; const k = ids[i], d = DECOR[k];
    if (k in S.decor) { w.dlg.show('You already own that. Use ARRANGE to show or hide it.'); await wait(w.ui, 900); continue; }
    if (S.credits < d.price) { Sound.sfx('bump'); w.dlg.show("PIP: We can't afford that one yet!"); await wait(w.ui, 900); continue; }
    if (!await w.ask(`Order the ${d.name} for ${d.price} credits?`)) continue;
    S.credits -= d.price; S.decor[k] = true; changed = true; Sound.sfx('buy');
    await w.dlg.say(`PIP: Ordered! The ${d.name} is compiling into the room now.`);
  }
  return changed;
}
async function decorArrange(w) {
  const S = G.state, ids = Object.keys(S.decor || {});
  if (!ids.length) { await w.dlg.say("PIP: We don't own any decorations yet. Try the catalogue!"); return false; }
  let start = 0, changed = false;
  for (;;) {
    const i = await menu(w.ui, { title: 'ARRANGE', items: ids.map(k => `${DECOR[k].name.padEnd(16)}${S.decor[k] ? ' SHOWN' : 'HIDDEN'}`), w: 262, x: W - 268, y: 8, start, max: 9 });
    if (i < 0) break;
    start = i; S.decor[ids[i]] = !S.decor[ids[i]]; changed = true; Sound.sfx('select');
  }
  return changed;
}
// PIP's menu. Returns true when the player picked something other than chatting
async function pipMenu(w) {
  const i = await menu(w.ui, { title: 'PIP', items: ['DECOR CATALOGUE', 'ARRANGE DECOR', 'CHAT', 'BYE'], w: 180, x: W - 186, y: 8 });
  if (i === 2) {
    if (await pipChatEgg(w)) return true;
    if (Math.random() < 0.25) { await w.talk([Phaser.Utils.Array.GetRandom(PIP_HINTS)]); return true; }
    return false;
  }
  if (i === 0 || i === 1) {
    w.dlg.show(i === 0 ? 'PIP: Here is this season\'s catalogue! Everything is delivered instantly.' : 'PIP: What should I show or hide?');
    const changed = i === 0 ? await decorShop(w) : await decorArrange(w);
    if (changed) { const S = G.state; saveGame(); w.enter('home', S.x, S.y, S.dir); }
  }
  return true;
}

// ===== Treasure maps =====
const TMAP_PRICES = [1500, 2500, 4000, 6000, 8500, 12000];
const tmapTier = () => Math.min(TMAP_PRICES.length - 1, Math.floor((G.state.tmapBought || 0) / 5));
const tmapPrice = () => TMAP_PRICES[tmapTier()];
const syncMaps = () => { const S = G.state; S.tmaps = S.tmaps || []; if (S.tmaps.length) S.bag.tmap = S.tmaps.length; else delete S.bag.tmap; };
ITEMS.tmap = { name: 'Treasure Map', cat: 'key', stack: true, price: 0, desc: 'A hand-drawn map with an X on it. Read it from your Bag, then find the spot and press A next to it to dig.' };
// outdoor zones the player has visited
function tmapZones() {
  const S = G.state;
  return Object.keys(MAPS).filter(m => S.visited && S.visited[m] && MAPS[m].enc && MAPS[m].enc.length && !(MAP_ENV[m] || {}).indoor);
}
// a random open tile you can walk to from where you arrive in the zone
function tmapSpot(id) {
  const M = MAPS[id], R = M.rows, H = R.length, Wd = R[0].length, at = (x, y) => (R[y] || '')[x];
  const blocked = (x, y) => { const c = at(x, y); return c === undefined || SOLID_TILES.includes(c) || !!M.objs[c] || 'w^%'.includes(c) || /[0-9]/.test(c); };
  const starts = [];
  for (const W2 of Object.values(MAPS)) for (const wp of Object.values(W2.warps || {})) if (wp.to === id) starts.push([wp.x, wp.y]);
  if (M.start) starts.push([M.start.x, M.start.y]); if (M.respawn) starts.push([M.respawn.x, M.respawn.y]);
  const seen = new Map(), q = [];
  for (const [x, y] of starts) if (!seen.has(x + ',' + y)) { seen.set(x + ',' + y, 0); q.push([x, y]); }
  while (q.length) {
    const [x, y] = q.shift(), d = seen.get(x + ',' + y);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (seen.has(k) || blocked(nx, ny)) continue; seen.set(k, d + 1); q.push([nx, ny]); }
  }
  const taken = new Set([...(SPOTS[id] || []).map(s => s.x + ',' + s.y), ...(M.deco || []).map(s => s.x + ',' + s.y), ...(G.state.tmaps || []).filter(t => t.map === id).map(t => t.x + ',' + t.y)]);
  const ok = [...seen.entries()].filter(([k, d]) => d >= 4 && !taken.has(k)).map(([k]) => k.split(',').map(Number)).filter(([x, y]) => x > 0 && y > 0 && x < Wd - 1 && y < H - 1 && !blocked(x, y));
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
}
function newTreasure() {
  const zones = tmapZones().sort(() => Math.random() - 0.5);
  for (const m of zones) { const p = tmapSpot(m); if (p) return { map: m, x: p[0], y: p[1], tier: tmapTier(), ox: 3 + Math.floor(Math.random() * 9), oy: 2 + Math.floor(Math.random() * 6) }; }
  return null;
}
async function cartographer(w, n) {
  w.faceNpc(n);
  const S = G.state; S.tmaps = S.tmaps || [];
  if (!S.flags.cartoMet) {
    S.flags.cartoMet = true;
    await w.talk(['CARTOGRAPHER: Ah, a Netwalker! I walk the zones and mark where old caches got buried under the static.',
      'CARTOGRAPHER: I sell the maps. Each one has an X in a zone you\'ve already been to. Find the spot, stand next to it, and dig.',
      'CARTOGRAPHER: What\'s down there? Could be supplies, a Move Disc, something for your home... I never dig them myself. Bad back.',
      'CARTOGRAPHER: The more maps you buy, the harder the good spots are to find, so the price goes up every five. But the finds get better too.']);
  }
  for (;;) {
    const price = tmapPrice();
    w.dlg.show(`CARTOGRAPHER: You've dug up ${S.tmapFound || 0} so far. You're carrying ${S.tmaps.length} unfound map${S.tmaps.length === 1 ? '' : 's'}.`);
    const i = await menu(w.ui, { title: `Credits: ${S.credits}`, items: [`BUY A MAP  ${String(price).padStart(6)}`, 'HOW IT WORKS', 'BYE'], w: 220, x: W - 226, y: 8 });
    if (i < 0 || i === 2) break;
    if (i === 1) {
      await w.talk(['CARTOGRAPHER: Read a map from your Bag. It shows the zone and a sketch of the ground around the X.',
        'CARTOGRAPHER: Walk there, stand next to the X (or right on it) and press A to dig. You can carry up to three maps at a time.',
        `CARTOGRAPHER: Maps cost more every five you buy. The next price jump is after map ${(Math.floor((S.tmapBought || 0) / 5) + 1) * 5}.`]);
      continue;
    }
    if (S.tmaps.length >= 3) { await w.dlg.say("CARTOGRAPHER: Three maps at once is plenty. Go dig some of those up first!"); continue; }
    if (S.credits < price) { Sound.sfx('bump'); await w.dlg.say("CARTOGRAPHER: Maps aren't free, friend. Come back with a few more credits."); continue; }
    const t = newTreasure();
    if (!t) { await w.dlg.say("CARTOGRAPHER: Hmm. You haven't been anywhere I have maps for yet. Explore a bit first!"); continue; }
    if (!await w.ask(`Buy a treasure map for ${price} credits?`)) continue;
    const tierWas = tmapTier();
    S.credits -= price; S.tmapBought = (S.tmapBought || 0) + 1; S.tmaps.push(t); syncMaps(); Sound.sfx('buy');
    await w.talk([`You bought a Treasure Map! It shows somewhere in ${MAPS[t.map].name}. Read it from your Bag.`]);
    if (tmapTier() > tierWas) await w.talk([`CARTOGRAPHER: That's ${S.tmapBought} maps. Word gets around... the easy spots are gone. My next maps cost ${tmapPrice()} credits, but they lead to better finds.`]);
    saveGame();
  }
  await w.dlg.say('CARTOGRAPHER: Happy digging!');
}
// colour for a map tile on the parchment sketch
function sketchCol(c, lava) {
  if (lava && '~w'.includes(c)) return 0xe0602a;
  if (c === '#') return 0x5a3a24; if (c === '@') return 0x7a5034; if ('~w'.includes(c)) return 0x6a8ab0; if (c === '^') return 0x3a3048; if (c === '%') return 0x7a5a9a;
  if ('*!+'.includes(c)) return 0x5a7a44; if (',;'.includes(c)) return 0xa8b878; if (c === '=' || c === '_') return 0xc8a878; if (/[0-9]/.test(c)) return 0xb04030;
  return 0xe8d8b0;
}
async function showTreasure(ui, t) {
  const M = MAPS[t.map], S = G.state, cw = 11, gw = 19, gh = 11;
  const x0 = Math.max(0, Math.min(M.rows[0].length - gw, t.x - t.ox)), y0 = Math.max(0, Math.min(M.rows.length - gh, t.y - t.oy));
  const c = ui.add.container(0, 0).setDepth(1300);
  c.add(ui.add.rectangle(0, 0, W, H, COL.ink, 0.85).setOrigin(0));
  const px = (W - gw * cw) / 2, py = 52;
  c.add(ui.add.rectangle(px - 12, py - 36, gw * cw + 24, gh * cw + 92, 0xf0e0b8).setOrigin(0).setStrokeStyle(3, 0x8a6a3a));
  c.add(txt(ui, W / 2, py - 30, M.name.toUpperCase(), { size: 20, color: '#5a3a24', ox: 0.5 }));
  const g = ui.add.graphics(); c.add(g);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const ch = (M.rows[y0 + y] || '')[x0 + x]; if (ch === undefined) continue; g.fillStyle(sketchCol(ch, M.theme === 'volcano'), 0.9).fillRect(px + x * cw, py + y * cw, cw - 1, cw - 1); }
  const sx = px + (t.x - x0) * cw + cw / 2, sy = py + (t.y - y0) * cw + cw / 2;
  g.lineStyle(3, 0xd02a2a).lineBetween(sx - 5, sy - 5, sx + 5, sy + 5).lineBetween(sx + 5, sy - 5, sx - 5, sy + 5);
  c.add(txt(ui, px - 6, py - 32, 'N↑', { size: 13, color: '#8a6a3a' }));
  c.add(txt(ui, W / 2, py + gh * cw + 6, S.map === t.map ? "You're in the right zone!" : 'Somewhere in this zone.', { size: 13, color: S.map === t.map ? '#b02a2a' : '#5a3a24', ox: 0.5 }));
  c.add(txt(ui, W / 2, py + gh * cw + 24, 'Press A beside the X to dig.', { size: 13, color: '#5a3a24', ox: 0.5 }));
  tapToClose(ui, c);
  await until(ui, () => (Input.take('a') || Input.take('b')) || undefined);
  c.destroy();
}
async function readMaps(w) {
  const S = G.state; syncMaps();
  if (!S.tmaps.length) { await w.dlg.say('You have no unfound treasure maps.'); return; }
  let i = 0;
  if (S.tmaps.length > 1) {
    i = await menu(w.ui, { title: 'TREASURE MAPS', items: S.tmaps.map((t, j) => `Map ${j + 1}: ${MAPS[t.map].name}`), w: 240, x: W - 246, y: 8 });
    if (i < 0) return;
  }
  await showTreasure(w.ui, S.tmaps[i]);
}
// a map whose X is at (x, y) here, or at the tile the player stands on
function treasureAt(map, x, y, px, py) { return (G.state.tmaps || []).find(t => t.map === map && ((t.x === x && t.y === y) || (t.x === px && t.y === py))); }
// ---- what you dig up ----
const BUNDLES = [[['hypercore', 4]], [['fullpatch', 3]], [['restore', 6]], [['reboot', 3]], [['bytecake', 6]], [['megapatch', 8]], [['atkchip', 3], ['defchip', 3], ['spdchip', 3]], [['supercore', 6], ['patch', 6]]];
const HELD_LOOT = ['lunarlens', 'solarcell', 'stormcap', 'seeddrive', 'logicgate', 'wormvial', 'chromeplate', 'pulsecoil', 'regencache', 'failsafe', 'luckybit'];
const pick = a => a[Math.floor(Math.random() * a.length)];
function rollLoot(t) {
  const S = G.state, f = S.tmapFound || 0, scale = TMAP_PRICES[t.tier || 0] / 1500, out = { items: [], decor: null, outfit: null };
  const bundle = (mul = 1) => { for (const [k, n] of pick(BUNDLES)) out.items.push([k, Math.max(1, Math.ceil(n * scale * mul))]); };
  // very rare: only after many finds and late in the story
  if (f >= 15 && (S.flags.ch8 || S.flags.finale) && Math.random() < 0.04) { out.items.push(['omnicore', 1]); out.rare = true; return out; }
  if (f >= 10 && Math.random() < 0.05) { out.items.push(['goldbyte', 2]); bundle(0.5); return out; }
  const decor = Object.keys(DECOR).filter(k => !(k in (S.decor || {})) && (!DECOR[k].rare || f >= 4));
  const outfits = Object.keys(SHOP_OUTFITS).filter(k => SHOP_OUTFITS[k].tmap !== undefined && SHOP_OUTFITS[k].tmap <= f && !S.flags['own_' + k]);
  const pools = [['bundle', 34], ['held', 14], ['disc', 24]];
  if (decor.length) pools.push(['decor', 12]);
  if (outfits.length) pools.push(['outfit', 10]);
  let r = Math.random() * pools.reduce((a, p) => a + p[1], 0), kind = 'bundle';
  for (const [k, wgt] of pools) { r -= wgt; if (r <= 0) { kind = k; break; } }
  if (kind === 'bundle') bundle();
  if (kind === 'held') { out.items.push([pick(HELD_LOOT), 1]); bundle(0.5); }
  if (kind === 'disc') {
    const rareDisc = f >= 8 && Math.random() < 0.5;
    const pool = discKeys(it => rareDisc ? it.tier === 3 : (t.tier >= 2 ? it.tier >= 1 && it.tier <= 2 : it.tier <= 1));
    const k = pick(pool); out.items.push([k, 1]);
    if (ITEMS[k].price < TMAP_PRICES[t.tier || 0] * 1.2) bundle(0.5);
  }
  if (kind === 'decor') { const rare = decor.filter(k => DECOR[k].rare); out.decor = rare.length && Math.random() < 0.5 ? pick(rare) : pick(decor); }
  if (kind === 'outfit') out.outfit = pick(outfits);
  return out;
}
async function digTreasure(w, t) {
  const S = G.state;
  S.tmaps.splice(S.tmaps.indexOf(t), 1); S.tmapFound = (S.tmapFound || 0) + 1; syncMaps();
  Sound.sfx('evolve'); w.cameras.main.shake(250, 0.006);
  const fx = w.add.image(t.x * 16 + 8, t.y * 16 + 16, 'cache').setOrigin(0.5, 1).setDepth(t.y * 16 + 17).setScale(0);
  w.tweens.add({ targets: fx, scale: 1, y: fx.y - 6, duration: 400, ease: 'Back.out' });
  await wait(w, 500);
  const L = rollLoot(t), lines = ['You dug where the X was... and found a buried cache!'];
  for (const [k, n] of L.items) { addItem(k, n); lines.push(`Found ${n > 1 ? n + ' x ' : 'a '}${ITEMS[k].name}!`); }
  if (L.decor) { S.decor = S.decor || {}; S.decor[L.decor] = true; lines.push(`Found the ${DECOR[L.decor].name}! PIP will set it up in your Home Node.`); }
  if (L.outfit) { S.flags['own_' + L.outfit] = true; lines.push(`Found the ${OUTFITS[L.outfit].name} outfit! Change into it from APPEARANCE on your Trainer Card.`); }
  if (L.rare) lines.push('An OMNI CORE! It never fails to bind. Treasure hunters dream of finding one of these.');
  Sound.sfx('caught');
  await w.talk(lines);
  fx.destroy(); bump('treasures'); saveGame();
}

// ===== Art for decor =====
function buildShopArt(scene) {
  const { PX, dk, lt } = Art, add = (k, p) => { if (scene.textures.exists(k)) scene.textures.remove(k); scene.textures.addCanvas(k, p.canvas()); };
  const pot = (p, c = '#a8603a') => { p.layer(l => l.rect(4, 11, 8, 5, c)); p.rect(4, 11, 8, 1, '#c88050'); };
  let p;
  p = new PX(16, 16); pot(p); p.layer(l => { l.ell(8, 7, 6, 5, '#3f8a5c'); }); p.path([[8, 11], [8, 4]], '#5ef2d6'); p.path([[8, 8], [5, 5]], '#5ef2d6'); p.path([[8, 7], [11, 4]], '#5ef2d6'); p.outline(); add('dec_fern', p);
  p = new PX(16, 16); pot(p, '#3a3f52'); p.rect(7, 6, 2, 5, '#6b4a3a'); p.layer(l => { l.ell(5, 5, 3, 2, '#62b371'); l.ell(11, 4, 3, 2, '#62b371'); l.ell(8, 3, 3, 2, '#4f9e5f'); }); p.outline(); add('dec_bonsai', p);
  p = new PX(16, 24); p.layer(l => { l.rect(5, 19, 6, 4, '#3a3f52'); l.poly([[5, 19], [11, 19], [10, 5], [6, 5]], '#ff5fa2'); }); p.rect(6, 3, 4, 2, '#3a3f52');
  p.ell(8, 9, 1.5, 2, '#ffd34d'); p.ell(8, 15, 2, 1.5, '#ffb03a'); p.set(7, 12, '#ffe9a0'); p.outline(); add('dec_lavalamp', p);
  p = new PX(16, 16); p.rect(1, 1, 14, 14, '#2a2440'); p.rect(2, 2, 12, 12, '#3a3158'); p.ell(8, 9, 4, 4, '#5ef2d6'); p.ell(8, 5, 3, 2, '#ffd34d'); p.rect(3, 12, 10, 1, '#ff5fa2'); p.outline(); add('dec_poster', p);
  p = new PX(16, 16); p.rect(1, 1, 14, 14, '#e8d8b0'); p.rect(3, 3, 4, 3, '#4f9e5f'); p.rect(8, 3, 5, 4, '#6a8ab0'); p.rect(3, 8, 6, 4, '#b89a72'); p.rect(10, 9, 3, 3, '#ff2a5a'); p.set(4, 4, '#ff5fa2'); p.outline(); add('dec_netmap', p);
  p = new PX(64, 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 64; x++) { const b = x < 3 || y < 3 || x > 60 || y > 44, s = ((x >> 2) + (y >> 2)) % 3; p.set(x, y, b ? '#ff5fa2' : s === 0 ? '#3a2a6a' : s === 1 ? '#4a3a8a' : '#2a7a7a'); } add('dec_rug', p);
  p = new PX(16, 24); p.layer(l => l.rect(1, 2, 14, 21, '#6b4a3a')); for (const y of [4, 10, 16]) { p.rect(2, y + 5, 12, 1, '#4a3428'); for (let x = 2; x < 14; x += 2) p.rect(x, y, 2, 5, ['#ff5fa2', '#5ef2d6', '#ffd34d', '#b7a6ff', '#72d66a', '#ff7a3c'][(x + y) % 6]); } p.outline(); add('dec_shelf', p);
  p = new PX(16, 24); p.layer(l => { l.rect(1, 16, 14, 7, '#3a3f52'); l.rect(1, 3, 14, 13, '#2a5a8a'); }); p.rect(2, 4, 12, 11, '#3a8ac4'); p.rect(2, 4, 12, 2, '#9fe8ff');
  p.rect(4, 8, 3, 2, '#ffd34d'); p.set(7, 9, '#ffd34d'); p.rect(9, 11, 3, 2, '#ff5fa2'); p.set(8, 12, '#ff5fa2'); p.set(12, 7, '#ffffff'); p.set(5, 13, '#5ef2d6'); p.outline(); add('dec_tank', p);
  p = new PX(16, 24); p.layer(l => { l.rect(2, 4, 12, 19, '#7a2a5a'); l.ell(8, 5, 6, 4, '#7a2a5a'); }); p.ell(8, 8, 4, 3, '#ffd34d'); p.ell(8, 8, 2, 1.5, '#ff7a3c');
  for (let i = 0; i < 4; i++) p.rect(4 + i * 2, 13, 1, 5, ['#5ef2d6', '#ff5fa2', '#ffd34d', '#b7a6ff'][i]); p.rect(4, 19, 8, 2, '#3a1a2a'); p.outline(); add('dec_jukebox', p);
  p = new PX(16, 24); p.layer(l => { l.rect(2, 1, 12, 22, '#2a2f52'); }); p.rect(3, 3, 10, 8, '#0a1a1a'); p.rect(4, 6, 5, 1, '#72d66a'); p.rect(8, 4, 1, 3, '#72d66a'); p.set(11, 8, '#ff5fa2');
  p.rect(3, 13, 10, 3, '#3a3f6a'); p.set(5, 14, '#ff5fa2'); p.set(9, 14, '#5ef2d6'); p.set(11, 14, '#ffd34d'); p.rect(2, 1, 12, 1, '#ff5fa2'); p.outline(); add('dec_arcade', p);
  p = new PX(16, 24); p.rect(7, 15, 2, 8, '#8a90a8'); p.layer(l => { l.ell(8, 9, 7, 7, '#5ef2d6'); }); p.ell(8, 9, 5, 5, '#9fe8ff'); p.set(5, 7, '#ffffff'); p.set(10, 11, '#ffffff'); p.set(8, 4, '#ffd34d'); p.outline(); add('dec_holotree', p);
  p = new PX(24, 24); p.layer(l => { l.ell(12, 18, 11, 5, '#8a90a8'); }); p.ell(12, 18, 9, 3.5, '#3a8ac4'); p.rect(10, 6, 4, 12, '#a8b0c0'); p.ell(12, 6, 4, 2, '#a8b0c0');
  p.path([[12, 4], [9, 1], [7, 6]], '#9fe8ff'); p.path([[12, 4], [15, 1], [17, 6]], '#9fe8ff'); p.set(12, 2, '#ffffff'); p.outline(); add('dec_fountain', p);
  p = new PX(16, 24); p.layer(l => { l.rect(2, 18, 12, 5, '#8a90a8'); }); p.ring(8, 10, 6, '#c0c8d8'); p.ring(8, 10, 5, '#a8b0c0'); p.rect(6, 8, 4, 4, '#a8b0c0'); p.set(7, 9, '#5ef2d6'); p.set(9, 9, '#5ef2d6'); p.rect(3, 19, 10, 1, '#c0c8d8'); p.outline(); add('dec_statue', p);
  p = new PX(16, 24); p.path([[4, 22], [8, 14]], '#6b4a3a'); p.path([[12, 22], [8, 14]], '#6b4a3a'); p.path([[8, 22], [8, 14]], '#6b4a3a'); p.layer(l => l.line(3, 13, 13, 5, '#c9a04a', 3)); p.set(13, 5, '#9fe8ff'); p.outline(); add('dec_scope', p);
  p = new PX(16, 16); p.layer(l => { l.rect(4, 12, 8, 3, '#8a6a2a'); l.ell(8, 7, 4, 5, '#ffd34d'); }); p.ell(8, 5, 2.5, 2.5, '#ffe9a0'); p.set(7, 5, '#ff2a5a'); p.set(9, 5, '#ff2a5a'); p.rect(5, 10, 6, 1, '#c9a04a'); p.outline(); add('dec_idol', p);
  p = new PX(16, 16); p.rect(0, 3, 16, 10, '#1a0a14'); p.rect(1, 4, 14, 8, '#2a0a1e');
  for (const [x, y] of [[2, 6], [2, 7], [2, 8], [3, 7], [4, 6], [4, 7], [4, 8], [6, 6], [6, 7], [6, 8], [7, 6], [7, 8], [8, 6], [8, 7], [8, 8], [10, 6], [10, 7], [10, 8], [11, 6], [12, 6], [12, 7], [12, 8], [13, 6], [13, 8]]) p.set(x, y, '#ff5fa2');
  p.outline(); add('dec_neon', p);
  if (typeof buildEggArt === 'function') buildEggArt(scene);
  if (typeof buildScriptArt === 'function') buildScriptArt(scene);
}

// ===== Achievements for spenders =====
ACHIEVEMENTS.push(
  { id: 'tmap10', name: 'X Marks the Spot', desc: 'Dig up 10 treasure-map caches.', test: S => (S.tmapFound || 0) >= 10 },
  { id: 'decor8', name: 'Home Sweet Node', desc: 'Own 8 home decorations.', test: S => Object.keys(S.decor || {}).length >= 8 },
);

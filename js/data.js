'use strict';
// ---------- Types ----------
const TYPES = ['Moon', 'Sun', 'Storm', 'Bloom', 'Code', 'Virus', 'Chrome', 'Pulse'];
const TYPE_COLOR = {
  Moon: '#b7a6ff', Sun: '#ffb03a', Storm: '#6fb7ff', Bloom: '#72d66a',
  Code: '#3ee0c8', Virus: '#ff4f8b', Chrome: '#c3ccd4', Pulse: '#ffe14d', None: '#d8d2c4'
};
// attacker type -> defender types it hits for double damage
const STRONG = {
  Sun: ['Bloom', 'Virus'], Moon: ['Sun', 'Code'], Storm: ['Moon', 'Chrome'], Bloom: ['Storm', 'Pulse'],
  Code: ['Virus', 'Storm'], Virus: ['Chrome', 'Bloom'], Chrome: ['Pulse', 'Sun'], Pulse: ['Code', 'Moon']
};
function effectiveness(mt, defTypes) {
  if (!mt) return 1;
  let m = 1;
  for (const d of defTypes) {
    if (STRONG[mt].includes(d)) m *= 1.6;
    else if (STRONG[d].includes(mt) || d === mt) m *= 0.625;
  }
  return m;
}

// ---------- Moves ----------
// pow 0 = status. self/foe: stat stage changes. heal: fraction of max HP. drain: fraction of damage.
// st: status inflicted on the target (always for status moves, with chance stc for attacks).
const MOVES = {
  ping:      { name: 'Ping', type: null, pow: 35, acc: 100 },
  glare:     { name: 'Glare', type: null, pow: 0, acc: 100, foe: { atk: -1 } },
  moonbeam:  { name: 'Moonbeam', type: 'Moon', pow: 45, acc: 100 },
  eclipse:   { name: 'Eclipse', type: 'Moon', pow: 80, acc: 90 },
  dreamveil: { name: 'Dreamveil', type: 'Moon', pow: 0, acc: 0, self: { def: 1 } },
  ember:     { name: 'Ember Ping', type: 'Sun', pow: 45, acc: 100, st: 'heat', stc: 0.1 },
  solarflare:{ name: 'Solar Flare', type: 'Sun', pow: 85, acc: 90 },
  gust:      { name: 'Gust Packet', type: 'Storm', pow: 45, acc: 100 },
  thunderhead:{ name: 'Thunderhead', type: 'Storm', pow: 80, acc: 90, st: 'jam', stc: 0.15 },
  vine:      { name: 'Vine Patch', type: 'Bloom', pow: 45, acc: 100 },
  rootnet:   { name: 'Root Network', type: 'Bloom', pow: 65, acc: 95, drain: 0.5 },
  photosynth:{ name: 'Photosynth', type: 'Bloom', pow: 0, acc: 0, heal: 0.5 },
  bitbite:   { name: 'Bit Bite', type: 'Code', pow: 45, acc: 100 },
  recursion: { name: 'Recursion', type: 'Code', pow: 80, acc: 90 },
  compile:   { name: 'Compile', type: 'Code', pow: 0, acc: 0, self: { atk: 1 } },
  corrupt:   { name: 'Corrupt', type: 'Virus', pow: 40, acc: 100, chance: 0.3, foe: { def: -1 } },
  trojan:    { name: 'Trojan Fang', type: 'Virus', pow: 80, acc: 90, st: 'virus', stc: 0.2 },
  chromebash:{ name: 'Chrome Bash', type: 'Chrome', pow: 45, acc: 100 },
  heavyrack: { name: 'Heavy Rack', type: 'Chrome', pow: 80, acc: 90 },
  firewall:  { name: 'Firewall', type: 'Chrome', pow: 0, acc: 0, self: { def: 1 } },
  zap:       { name: 'Static Zap', type: 'Pulse', pow: 45, acc: 100, st: 'jam', stc: 0.1 },
  surge:     { name: 'Power Surge', type: 'Pulse', pow: 80, acc: 90 },
  overclock: { name: 'Overclock', type: 'Pulse', pow: 0, acc: 0, self: { atk: 1, spd: 1 } },
  infinite:  { name: 'Infinite Loop', type: 'Code', pow: 90, acc: 85 },
  // status moves
  scorch:    { name: 'Scorch Script', type: 'Sun', pow: 0, acc: 85, st: 'heat' },
  lullaby:   { name: 'Lull Protocol', type: 'Moon', pow: 0, acc: 75, st: 'dorm' },
  jamwave:   { name: 'Jam Wave', type: 'Pulse', pow: 0, acc: 90, st: 'jam' },
  malware:   { name: 'Malware', type: 'Virus', pow: 0, acc: 85, st: 'virus' },
  // signature moves of the final forms
  ninefold:  { name: 'Ninefold Mirage', type: 'Moon', pow: 100, acc: 85, st: 'dorm', stc: 0.1 },
  supernova: { name: 'Supernova.exe', type: 'Sun', pow: 100, acc: 85, st: 'heat', stc: 0.2 },
  worldroot: { name: 'World Root', type: 'Bloom', pow: 95, acc: 90, drain: 0.35 },
  megavolt:  { name: 'Megavolt Gale', type: 'Storm', pow: 90, acc: 90, st: 'jam', stc: 0.2 },
  titanframe:{ name: 'Titan Frame', type: 'Chrome', pow: 95, acc: 90, self: { def: 1 } },
};

// ---------- Statuses ----------
// Cured by the item named in cure (or System Restore / a Restore Terminal). immune: types that can't get it.
const STATUS = {
  heat:  { name: 'Overheated', tag: 'HOT', color: '#ff7a3c', immune: 'Sun', cure: 'coolant',
           got: ' is overheating!', desc: 'Loses HP each turn. ATK is lowered.' },
  dorm:  { name: 'Dormant', tag: 'DRM', color: '#b7a6ff', immune: null, cure: 'wakeping',
           got: ' went dormant!', desc: 'Sleeps for 1-3 turns.' },
  jam:   { name: 'Jammed', tag: 'JAM', color: '#ffe14d', immune: 'Pulse', cure: 'defrag',
           got: ' is jammed!', desc: 'May lose its turn. SPD is lowered.' },
  virus: { name: 'Corrupted', tag: 'COR', color: '#ff4f8b', immune: 'Virus', cure: 'antivirus',
           got: ' was corrupted!', desc: 'May disobey and use another move for 2-5 turns.' },
};

// ---------- Species ----------
const SPECIES = [
  { id: 'kitsunode', name: 'Kitsunode', types: ['Moon', 'Code'], base: { hp: 45, atk: 55, def: 45, spd: 65 }, exp: 64, catch: 0.45,
    learn: [[1, 'ping'], [1, 'moonbeam'], [6, 'glare'], [10, 'bitbite'], [14, 'dreamveil'], [19, 'recursion'], [22, 'lullaby'], [25, 'eclipse'], [34, 'ninefold'], [40, 'infinite']], evo: { lv: 16, to: 'kyubyte' },
    desc: 'A fox spirit whose tails are fiber-optic cables. It hides its true form behind encrypted moonlight.' },
  { id: 'kyubyte', name: 'Kyubyte', types: ['Moon', 'Code'], base: { hp: 70, atk: 82, def: 65, spd: 95 }, exp: 150, catch: 0.2,
    learn: [[1, 'ping'], [1, 'moonbeam'], [6, 'glare'], [10, 'bitbite'], [14, 'dreamveil'], [19, 'recursion'], [22, 'lullaby'], [25, 'eclipse'], [34, 'ninefold'], [40, 'infinite']], evo: { lv: 34, to: 'kitsunexus' },
    desc: 'Nine tails, nine processes. It runs illusions in parallel until its foes forget what is real.' },
  { id: 'kitsunexus', name: 'Kitsunexus', types: ['Moon', 'Code'], base: { hp: 88, atk: 104, def: 80, spd: 116 }, exp: 230, catch: 0.1,
    learn: [[1, 'ping'], [1, 'moonbeam'], [6, 'glare'], [10, 'bitbite'], [14, 'dreamveil'], [19, 'recursion'], [22, 'lullaby'], [25, 'eclipse'], [34, 'ninefold'], [40, 'infinite']],
    desc: 'A celestial fox crowned in a ring of moonlit data. Each tail hosts a whole sky of illusions.' },
  { id: 'phoenixel', name: 'Phoenixel', types: ['Sun', 'Chrome'], base: { hp: 45, atk: 60, def: 52, spd: 55 }, exp: 64, catch: 0.45,
    learn: [[1, 'ping'], [1, 'ember'], [6, 'glare'], [10, 'chromebash'], [12, 'scorch'], [14, 'firewall'], [19, 'solarflare'], [25, 'heavyrack'], [34, 'supernova'], [40, 'titanframe']], evo: { lv: 16, to: 'helioframe' },
    desc: 'A chrome-feathered firebird. When its battery runs dry it reboots from its own ashes.' },
  { id: 'helioframe', name: 'Helioframe', types: ['Sun', 'Chrome'], base: { hp: 75, atk: 90, def: 78, spd: 70 }, exp: 150, catch: 0.2,
    learn: [[1, 'ping'], [1, 'ember'], [6, 'glare'], [10, 'chromebash'], [12, 'scorch'], [14, 'firewall'], [19, 'solarflare'], [25, 'heavyrack'], [34, 'supernova'], [40, 'titanframe']], evo: { lv: 34, to: 'heliarch' },
    desc: 'Its wings are solar panels forged in a dying star. A halo of plasma marks it as a sun-deity reborn.' },
  { id: 'heliarch', name: 'Heliarch', types: ['Sun', 'Chrome'], base: { hp: 92, atk: 112, def: 96, spd: 84 }, exp: 230, catch: 0.1,
    learn: [[1, 'ping'], [1, 'ember'], [6, 'glare'], [10, 'chromebash'], [12, 'scorch'], [14, 'firewall'], [19, 'solarflare'], [25, 'heavyrack'], [34, 'supernova'], [40, 'titanframe']],
    desc: 'A sun-sovereign of molten chrome. Its wingbeat can reboot a dead star or melt a city grid.' },
  { id: 'dryadio', name: 'Dryadio', types: ['Bloom', 'Pulse'], base: { hp: 52, atk: 50, def: 55, spd: 48 }, exp: 64, catch: 0.45,
    learn: [[1, 'ping'], [1, 'vine'], [6, 'glare'], [10, 'zap'], [12, 'jamwave'], [14, 'photosynth'], [19, 'rootnet'], [25, 'surge'], [34, 'worldroot'], [40, 'overclock']], evo: { lv: 16, to: 'yggdrasync' },
    desc: 'A sapling spirit that drinks current through its roots. Its leaves blink like status lights.' },
  { id: 'yggdrasync', name: 'Yggdrasync', types: ['Bloom', 'Pulse'], base: { hp: 88, atk: 75, def: 85, spd: 58 }, exp: 150, catch: 0.2,
    learn: [[1, 'ping'], [1, 'vine'], [6, 'glare'], [10, 'zap'], [12, 'jamwave'], [14, 'photosynth'], [19, 'rootnet'], [25, 'surge'], [34, 'worldroot'], [40, 'overclock']], evo: { lv: 34, to: 'eldergrid' },
    desc: 'A world-tree whose branches carry data between realms. Whole villages of wisps live in its canopy.' },
  { id: 'eldergrid', name: 'Eldergrid', types: ['Bloom', 'Pulse'], base: { hp: 110, atk: 92, def: 104, spd: 66 }, exp: 230, catch: 0.1,
    learn: [[1, 'ping'], [1, 'vine'], [6, 'glare'], [10, 'zap'], [12, 'jamwave'], [14, 'photosynth'], [19, 'rootnet'], [25, 'surge'], [34, 'worldroot'], [40, 'overclock']],
    desc: 'An ancient grid-tree that powers entire realms. Its roots are the cables of the old world.' },
  { id: 'glitchimp', name: 'Glitchimp', types: ['Virus', 'Moon'], base: { hp: 40, atk: 50, def: 35, spd: 60 }, exp: 50, catch: 0.7,
    learn: [[1, 'ping'], [4, 'glare'], [7, 'corrupt'], [10, 'moonbeam'], [12, 'malware'], [15, 'trojan'], [22, 'eclipse']], evo: { lv: 14, to: 'gremlinux' },
    desc: 'A mischievous imp that nests in unpatched code. Its giggle comes out as corrupted audio.' },
  { id: 'gremlinux', name: 'Gremlinux', types: ['Virus', 'Moon'], base: { hp: 65, atk: 80, def: 55, spd: 85 }, exp: 130, catch: 0.35,
    learn: [[1, 'ping'], [4, 'glare'], [7, 'corrupt'], [10, 'moonbeam'], [12, 'malware'], [15, 'trojan'], [22, 'eclipse']],
    desc: 'A bat-winged gremlin that chews through firewalls at midnight. Crashes follow wherever it flies.' },
  { id: 'wispwire', name: 'Wispwire', types: ['Storm', 'Pulse'], base: { hp: 38, atk: 48, def: 32, spd: 72 }, exp: 52, catch: 0.7,
    learn: [[1, 'ping'], [4, 'gust'], [8, 'zap'], [11, 'overclock'], [14, 'jamwave'], [18, 'thunderhead'], [23, 'surge'], [30, 'megavolt']], evo: { item: 'stormshard', to: 'voltwraith' },
    desc: 'A will-o\'-wisp of stray voltage. Travelers who follow its glow end up lost in the cables.' },
  { id: 'voltwraith', name: 'Voltwraith', types: ['Storm', 'Pulse'], base: { hp: 62, atk: 88, def: 55, spd: 110 }, exp: 160, catch: 0.25,
    learn: [[1, 'ping'], [4, 'gust'], [8, 'zap'], [11, 'overclock'], [14, 'jamwave'], [18, 'thunderhead'], [23, 'surge'], [30, 'megavolt']],
    desc: 'A Wispwire that swallowed a Storm Shard. It rides lightning between transmission towers.' },
  { id: 'golemframe', name: 'Golemframe', types: ['Chrome', 'Bloom'], base: { hp: 72, atk: 58, def: 82, spd: 25 }, exp: 90, catch: 0.5,
    learn: [[1, 'ping'], [1, 'chromebash'], [7, 'firewall'], [12, 'vine'], [17, 'heavyrack'], [22, 'rootnet'], [30, 'titanframe']], evo: { item: 'chromeshard', to: 'colossync' },
    desc: 'A moss-covered server rack that woke up one day. It guards forgotten archives for centuries.' },
  { id: 'colossync', name: 'Colossync', types: ['Chrome', 'Bloom'], base: { hp: 100, atk: 85, def: 115, spd: 30 }, exp: 175, catch: 0.25,
    learn: [[1, 'ping'], [1, 'chromebash'], [7, 'firewall'], [12, 'vine'], [17, 'heavyrack'], [22, 'rootnet'], [30, 'titanframe']],
    desc: 'A Golemframe rebuilt around a Chrome Shard. Whole forests grow on its cooling fins.' },
  { id: 'wyrmware', name: 'Wyrmware', types: ['Code', 'Storm'], base: { hp: 45, atk: 56, def: 45, spd: 56 }, exp: 62, catch: 0.45,
    learn: [[1, 'ping'], [1, 'bitbite'], [7, 'gust'], [12, 'compile'], [17, 'recursion'], [23, 'thunderhead']], evo: { lv: 18, to: 'dracodex' },
    desc: 'A serpent made of scrolling code. Its shed skins leave behind perfectly readable logs.' },
  { id: 'dracodex', name: 'Dracodex', types: ['Code', 'Storm'], base: { hp: 80, atk: 92, def: 70, spd: 80 }, exp: 160, catch: 0.2,
    learn: [[1, 'ping'], [1, 'bitbite'], [7, 'gust'], [12, 'compile'], [17, 'recursion'], [23, 'thunderhead']],
    desc: 'A storm dragon that indexes every lightning strike. Legends say it remembers the first line ever written.' },
  { id: 'lumoth', name: 'Lumoth', types: ['Moon', 'Pulse'], base: { hp: 40, atk: 42, def: 40, spd: 55 }, exp: 50, catch: 0.65,
    learn: [[1, 'ping'], [5, 'moonbeam'], [8, 'zap'], [11, 'dreamveil'], [13, 'lullaby'], [17, 'surge'], [22, 'eclipse']], evo: { lv: 15, to: 'lunarray' },
    desc: 'A moth spirit drawn to glowing screens. Its wings display the phases of the moon.' },
  { id: 'lunarray', name: 'Lunarray', types: ['Moon', 'Pulse'], base: { hp: 65, atk: 75, def: 60, spd: 88 }, exp: 135, catch: 0.3,
    learn: [[1, 'ping'], [5, 'moonbeam'], [8, 'zap'], [11, 'dreamveil'], [13, 'lullaby'], [17, 'surge'], [22, 'eclipse']],
    desc: 'Its wings are a mosaic of tiny screens. On clear nights it broadcasts the sky to anyone watching.' },
  { id: 'mandrabyte', name: 'Mandrabyte', types: ['Bloom', 'Virus'], base: { hp: 50, atk: 56, def: 45, spd: 40 }, exp: 58, catch: 0.55,
    learn: [[1, 'ping'], [4, 'glare'], [7, 'vine'], [9, 'corrupt'], [13, 'photosynth'], [15, 'malware'], [17, 'trojan'], [22, 'rootnet']],
    desc: 'A root spirit pulled from infected soil. Its scream crashes every device in earshot.' },
  { id: 'krakenet', name: 'Krakenet', types: ['Storm', 'Virus'], base: { hp: 62, atk: 66, def: 50, spd: 50 }, exp: 80, catch: 0.4,
    learn: [[1, 'gust'], [1, 'corrupt'], [8, 'glare'], [10, 'malware'], [14, 'trojan'], [20, 'thunderhead']],
    desc: 'A kraken lurking in the deep net. Its tentacles hijack any connection left open.' },
  { id: 'cerberwall', name: 'Cerberwall', types: ['Chrome', 'Moon'], base: { hp: 66, atk: 72, def: 72, spd: 60 }, exp: 95, catch: 0.35,
    learn: [[1, 'ping'], [1, 'chromebash'], [6, 'glare'], [10, 'moonbeam'], [14, 'firewall'], [19, 'heavyrack'], [24, 'eclipse']],
    desc: 'A three-headed firewall hound. One head reads, one writes, and one bites intruders.' },
  { id: 'ouroboot', name: 'Ouroboot', types: ['Code', 'Moon'], base: { hp: 100, atk: 92, def: 88, spd: 80 }, exp: 250, catch: 0.15,
    learn: [[1, 'infinite'], [1, 'eclipse'], [1, 'trojan'], [1, 'compile']],
    desc: 'The Guardian of the Network: a serpent forever devouring its own tail in an endless boot loop.' },
];
const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s, i) => [s.id, Object.assign(s, { num: i + 1 })]));

// ---------- Items ----------
// cat: core | med | cure | battle | evo | held | key. Pockets group categories in the Bag.
const AMP = (name, type, desc) => ({ name, cat: 'held', price: 0, amp: type, desc: `Held: ${type} moves hit 20% harder. ${desc}` });
const ITEMS = {
  core:      { name: 'Core', cat: 'core', price: 100, catch: 1, desc: 'Binds a weakened Mythcode. Lower HP, better odds.' },
  supercore: { name: 'Super Core', cat: 'core', price: 250, catch: 1.7, desc: 'A high-capacity Core with much better odds.' },
  hypercore: { name: 'Hyper Core', cat: 'core', price: 450, catch: 2.5, desc: 'Military-grade binding firmware. Excellent odds.' },
  patch:     { name: 'Patch', cat: 'med', price: 80, heal: 25, desc: 'Restores 25 HP to one Mythcode.' },
  megapatch: { name: 'Mega Patch', cat: 'med', price: 220, heal: 90, desc: 'Restores 90 HP to one Mythcode.' },
  fullpatch: { name: 'Full Patch', cat: 'med', price: 550, heal: 9999, desc: 'Fully restores the HP of one Mythcode.' },
  reboot:    { name: 'Reboot', cat: 'med', price: 600, revive: 0.5, desc: 'Brings back a Mythcode whose signal was lost, with half its HP.' },
  coolant:   { name: 'Coolant', cat: 'cure', price: 120, cure: 'heat', desc: 'Cools an Overheated Mythcode.' },
  wakeping:  { name: 'Wake Ping', cat: 'cure', price: 120, cure: 'dorm', desc: 'Wakes a Dormant Mythcode.' },
  defrag:    { name: 'Defrag', cat: 'cure', price: 120, cure: 'jam', desc: 'Unjams a Jammed Mythcode.' },
  antivirus: { name: 'Antivirus', cat: 'cure', price: 150, cure: 'virus', desc: 'Purges the virus from a Corrupted Mythcode.' },
  restore:   { name: 'Sys Restore', cat: 'cure', price: 300, cure: 'all', desc: 'Cures any status condition.' },
  atkchip:   { name: 'ATK Chip', cat: 'battle', price: 180, boost: 'atk', desc: 'Battle only: sharply raises ATK of the active Mythcode.' },
  defchip:   { name: 'DEF Chip', cat: 'battle', price: 180, boost: 'def', desc: 'Battle only: sharply raises DEF of the active Mythcode.' },
  spdchip:   { name: 'SPD Chip', cat: 'battle', price: 180, boost: 'spd', desc: 'Battle only: sharply raises SPD of the active Mythcode.' },
  escapekey: { name: 'Escape Key', cat: 'battle', price: 200, escape: true, desc: 'Battle only: always escapes from a wild Mythcode.' },
  sunshard:  { name: 'Sun Shard', cat: 'evo', price: 0, desc: 'A crystal of trapped sunlight. Some Mythcodes evolve when they absorb it.' },
  moonshard: { name: 'Moon Shard', cat: 'evo', price: 0, desc: 'A sliver of the night sky. Some Mythcodes evolve when they absorb it.' },
  stormshard:{ name: 'Storm Shard', cat: 'evo', price: 0, desc: 'Crackles with captured lightning. Evolves Wispwire.' },
  chromeshard:{ name: 'Chrome Shard', cat: 'evo', price: 0, desc: 'Flawless alloy from the first servers. Evolves Golemframe.' },
  codeshard: { name: 'Code Shard', cat: 'evo', price: 0, desc: 'A fragment of source code. Some Mythcodes evolve when they absorb it.' },
  lunarlens: AMP('Lunar Lens', 'Moon', 'A lens ground from moonstone.'),
  solarcell: AMP('Solar Cell', 'Sun', 'Always warm to the touch.'),
  stormcap:  AMP('Storm Capacitor', 'Storm', 'Stores a thunderstorm.'),
  seeddrive: AMP('Seed Drive', 'Bloom', 'A hard drive sprouting leaves.'),
  logicgate: AMP('Logic Gate', 'Code', 'Perfectly true. Always.'),
  wormvial:  AMP('Worm Vial', 'Virus', 'Do not open.'),
  chromeplate: AMP('Chrome Plate', 'Chrome', 'Mirror-polished.'),
  pulsecoil: AMP('Pulse Coil', 'Pulse', 'Hums at 60 hertz.'),
  regencache:{ name: 'Regen Cache', cat: 'held', price: 1200, regen: 1 / 16, desc: 'Held: restores a little HP at the end of every turn.' },
  failsafe:  { name: 'Failsafe', cat: 'held', price: 900, failsafe: true, desc: 'Held: survives one knockout hit with 1 HP. Used up when it triggers.' },
  luckybit:  { name: 'Lucky Bit', cat: 'held', price: 1000, lucky: true, desc: 'Held: doubles the credits you earn from battles.' },
  expshare:  { name: 'EXP Share', cat: 'key', price: 0, desc: 'When ON, Mythcodes that did not battle still get half the EXP.' },
  sigil_ember:  { name: 'Ember Sigil', cat: 'key', price: 0, desc: 'Grants GLIDE: a Sun or Storm Mythcode can carry you over chasms.' },
  sigil_tempest:{ name: 'Tempest Sigil', cat: 'key', price: 0, desc: 'Grants SURF: a Code or Pulse Mythcode can ride the data-sea.' },
  sigil_root:   { name: 'Root Sigil', cat: 'key', price: 0, desc: 'Grants DECRYPT: a Code or Virus Mythcode can open sealed gates.' },
};
const POCKETS = [
  { id: 'core', name: 'CORES', cats: ['core'] },
  { id: 'med', name: 'MEDICINE', cats: ['med', 'cure'] },
  { id: 'battle', name: 'BATTLE', cats: ['battle'] },
  { id: 'held', name: 'HELD', cats: ['held'] },
  { id: 'evo', name: 'SHARDS', cats: ['evo'] },
  { id: 'key', name: 'KEY ITEMS', cats: ['key'] },
];
const STOCK = {
  basic: ['core', 'supercore', 'patch', 'megapatch', 'coolant', 'wakeping', 'defrag', 'antivirus'],
  marsh: ['core', 'supercore', 'patch', 'megapatch', 'reboot', 'coolant', 'wakeping', 'defrag', 'antivirus', 'restore', 'atkchip', 'defchip', 'spdchip', 'escapekey'],
  shrine: ['supercore', 'hypercore', 'megapatch', 'fullpatch', 'reboot', 'restore', 'atkchip', 'defchip', 'spdchip', 'regencache', 'failsafe', 'luckybit'],
};

// ---------- Field abilities ----------
// Each needs its Sigil plus a Mythcode of one of the listed types on the team.
const FIELD = {
  glide:   { name: 'Glide', sigil: 'sigil_ember', types: ['Sun', 'Storm'], tile: '^',
             locked: 'A deep chasm. Updrafts swirl below. A Sun or Storm Mythcode could Glide across... with the Ember Sigil.' },
  surf:    { name: 'Surf', sigil: 'sigil_tempest', types: ['Code', 'Pulse'], tile: 'w',
             locked: 'A sea of raw data. A Code or Pulse Mythcode could Surf it... with the Tempest Sigil.' },
  decrypt: { name: 'Decrypt', sigil: 'sigil_root', types: ['Code', 'Virus'], tile: '%',
             locked: 'A sealed gate, locked with ancient encryption. It needs the Root Sigil and a Code or Virus Mythcode.' },
};

// ---------- Trainers ----------
const TRAINERS = {
  juno: { name: 'Netwalker Juno', look: 'juno', team: [['wispwire', 10], ['glitchimp', 11], ['krakenet', 12]], reward: 450,
    before: ['JUNO: This bridge is my checkpoint. Nobody crosses without a handshake.', 'Let\'s see if your packets hold up!'],
    win: 'JUNO: Connection... terminated. Fine, you can pass.',
    gift: ['stormshard', 1], giftLine: 'JUNO: Take this Storm Shard too. Wispwire goes wild for them. Use it from your Bag.',
    after: ['JUNO: Krakenet is Storm and Virus. Code moves predict storms, and Sun burns infections.'] },
  sol: { name: 'Archivist Sol', look: 'sol', team: [['golemframe', 16], ['cerberwall', 16], ['wyrmware', 18]], reward: 900,
    before: ['SOL: I catalogue everything that enters the Shrine.', 'You will be filed under "defeated."'],
    win: 'SOL: An error in my records. You may approach the Guardian.',
    gift: ['chromeshard', 1], giftLine: 'SOL: Per protocol, the victor receives a Chrome Shard from the archive. Golemframe evolves with it.',
    after: ['SOL: Ouroboot is Code and Moon. Pulse disrupts both. Bring a Pulse move if you have one.'] },
  guardian: { name: 'Guardian Ouroboot', team: [['ouroboot', 22]], reward: 2000 },
};

// ---------- Maps ----------
// # blocked  ~ water/void  . ground  , flowers  ; static grass  = path  digits = warps
// ^ chasm (Glide)  w data-sea (Surf)  % sealed gate (Decrypt)
// Letters are objects defined in objs.
const MAPS = {
  grove: {
    name: 'Circuit Grove', theme: 'grove', music: 'grove', lv: [2, 5],
    enc: [['glitchimp', 30], ['lumoth', 28], ['wispwire', 24], ['mandrabyte', 14], ['dryadio', 4]],
    rows: [
      '####################################',
      '#,,......###.......#####.......,,a.#',
      '#..H.C...##..;;;;...###...;;;;;;...#',
      '#........##.;;;;;;.........;;;;;;..#',
      '#..M.....=..;;;;;;.....,...;;;;;...#',
      '#...,....=...;;;;.......,.........##',
      '##.......=............####........##',
      '#.....E..=....,,......####...;;;;..#',
      '#........=............##....;;;;;;.#',
      '#..,,....===========........;;;;;;.#',
      '#..,,..K...........=........;;;;...#',
      '##.....#####.......=...............1',
      '#......#####.......================1',
      '#..~~~~..##...;;;;.....,..##.......#',
      '#.~~~~~~......;;;;;;......##..;;;..#',
      '#.~~~~~~.....;;;;;;;;.........;;;;.#',
      '#..~~~~.......;;;;;;....;;;..;;;;;.#',
      '#.............,;;;;.....;;;;..;;...#',
      '#...####...............;;;;;;......#',
      '#...####....,,.....##...;;;;....####',
      '#..........,,......##..............#',
      '####################################',
    ],
    objs: {
      H: { kind: 'heal' }, C: { kind: 'cloud' }, M: { kind: 'shop', look: 'merchant', stock: 'basic' },
      a: { kind: 'cache', id: 'c_grove1', item: 'wakeping', n: 2 },
      E: { kind: 'elder', look: 'elder' },
      K: { kind: 'talk', look: 'kid', lines: ['The flickery patches are static grass. Wild Mythcodes hide in there!', 'Knock their HP down before you throw a Core. A weak Mythcode is much easier to bind.'] },
    },
    warps: { 1: { to: 'marsh', x: 1, y: 12, dir: 'right' } },
    start: { x: 6, y: 9 }, respawn: { x: 3, y: 3 },
  },
  marsh: {
    name: 'Glitch Marsh', theme: 'marsh', music: 'marsh', lv: [8, 12],
    enc: [['wispwire', 18], ['krakenet', 18], ['mandrabyte', 16], ['wyrmware', 18], ['lumoth', 12], ['glitchimp', 12], ['kitsunode', 6]],
    rows: [
      '###################33###################',
      '#......;;;;;.....##.==.##.....;;;;;....#',
      '#.....;;;;;;;....##.==.##....;;;;;;;...#',
      '#wwww..;;;;;.....##.==.##...;;;;;;;....#',
      '#wwwwww..........##.==.##........~~~~~~#',
      '#bwwwwwww...;;;;....==.......;;;..~~~~~#',
      '#wwwwwwww..;;;;;;...==......;;;;;..~~~~#',
      '#.wwwwww...;;;;;;...==.......;;;.......#',
      '#...www.....;;;;~~~~==~~~~~.....;;;;...#',
      '#..............~~~~~A~~~~~~~...;;;;;;..#',
      '#.H.C.M........~~~~~=~~~~~~~~...;;;;...#',
      '#.........;;;;.~~~~~=~~~~~~~~..........#',
      '2==================.=.......N..;;;;;...#',
      '2.........;;;;;;......;;;;.....;;;;;;..#',
      '#..,.....;;;;;;;;....;;;;;;.....;;;;...#',
      '#........;;;;;;;....;;;;;;;;...........#',
      '#~~~.......;;;;......;;;;;;....~~~~....#',
      '#~~~~~...............;;;;.....~~~~~~...#',
      '#~~~~~~~.....,..............~~~~~~~~~.a#',
      '########################################',
    ],
    objs: {
      H: { kind: 'heal' }, C: { kind: 'cloud' },
      A: { kind: 'trainer', id: 'juno', look: 'juno', after: { x: 22, y: 12 } },
      M: { kind: 'shop', look: 'merchant', stock: 'marsh' },
      a: { kind: 'cache', id: 'c_marsh1', item: 'antivirus', n: 2 },
      b: { kind: 'cache', id: 'c_marsh2', item: 'hypercore', n: 3 },
      N: { kind: 'talk', look: 'fisher', lines: ['They say the Archivist in the Server Shrine trusts Chrome types.', 'Storm and Virus moves rust right through Chrome. Just saying.'] },
    },
    warps: { 2: { to: 'grove', x: 34, y: 12, dir: 'left' }, 3: { to: 'shrine', x: 15, y: 26, dir: 'up' } },
    respawn: { x: 2, y: 11 },
  },
  shrine: {
    name: 'Server Shrine', theme: 'shrine', music: 'shrine', lv: [14, 18],
    enc: [['golemframe', 22], ['cerberwall', 20], ['wyrmware', 16], ['krakenet', 14], ['gremlinux', 10], ['lunarray', 10], ['phoenixel', 8]],
    rows: [
      '################################',
      '#############......#############',
      '############...G.....###########',
      '############..........##########',
      '#~~~~~~~~~~##....==...##^^^^^^a#',
      '#~~~~~~~~~~##....==...##^^^^^^^#',
      '#~~~~~~~~~~####.==.####^^^^^^^^#',
      '#;;;;;;....#####B######.....;;;#',
      '#;;;;;......###.==.###......;;;#',
      '#;;;;.......###.==.###.......;;#',
      '#c..........###.==.###.........#',
      '#..;;;;.........==.........;;;.#',
      '#.;;;;;;........==........;;;;;#',
      '#.;;;;;;;.......==.......;;;;;;#',
      '#..;;;;;.......====.......;;;;.#',
      '##.......###...==...###........#',
      '##.......###...==...###.....N..#',
      '#..;;;;..###...==...###..;;;;..#',
      '#.;;;;;;.......==.......;;;;;;.#',
      '#.;;;;;;.......==.......;;;;;;.#',
      '#..;;;;........==........;;;;..#',
      '#~~~~~.........==.........~~~~~#',
      '#~~~~~~...H.C..==...M.....~~~~~#',
      '#~~~~~~........==..........~~~~#',
      '#####..........==..........#####',
      '#####..........==..........#####',
      '#d..%..........==..........#####',
      '###############44###############',
    ],
    objs: {
      H: { kind: 'heal' }, C: { kind: 'cloud' },
      B: { kind: 'trainer', id: 'sol', look: 'sol', after: { x: 15, y: 8 } },
      G: { kind: 'guardian' },
      M: { kind: 'shop', look: 'merchant', stock: 'shrine' },
      a: { kind: 'cache', id: 'c_shrine1', item: 'moonshard', n: 1 },
      c: { kind: 'cache', id: 'c_shrine2', item: 'pulsecoil', n: 1 },
      d: { kind: 'cache', id: 'c_shrine3', item: 'codeshard', n: 1 },
      N: { kind: 'talk', look: 'monk', lines: ['Ouroboot has looped since before the first boot.', 'It is Code and Moon. A Pulse move scrambles both halves at once. That is your best weapon.'] },
    },
    warps: { 4: { to: 'marsh', x: 20, y: 1, dir: 'down' } },
    respawn: { x: 10, y: 23 },
  },
};

// ---------- Music ----------
// One token per eighth note: note name starts a note, ~ holds it, . is a rest.
const TRACKS = {
  grove: { bpm: 104, voices: [
    { wave: 'square', vol: 0.11, notes: 'E5 ~ A5 ~ B5 ~ C6 B5 A5 ~ E5 ~ G5 ~ ~ ~ F5 ~ A5 ~ C6 ~ B5 A5 G5 ~ E5 ~ D5 ~ ~ ~ E5 ~ A5 ~ B5 ~ C6 D6 E6 ~ D6 C6 B5 ~ G5 ~ A5 ~ ~ ~ ~ ~ . . . . . . . . . .' },
    { wave: 'triangle', vol: 0.22, notes: 'A2 ~ E3 ~ A3 ~ E3 ~ F2 ~ C3 ~ F3 ~ C3 ~ D3 ~ A3 ~ D3 ~ A2 ~ E2 ~ B2 ~ E3 ~ B2 ~' },
  ] },
  marsh: { bpm: 92, voices: [
    { wave: 'triangle', vol: 0.18, notes: 'C5 ~ E5 ~ G5 ~ B5 ~ A5 ~ ~ ~ G5 ~ E5 ~ F5 ~ A5 ~ C6 ~ B5 ~ G5 ~ ~ ~ ~ ~ . . E5 ~ G5 ~ B5 ~ D6 ~ C6 ~ ~ ~ B5 ~ A5 ~ G5 ~ F5 ~ E5 ~ D5 ~ E5 ~ ~ ~ ~ ~ . .' },
    { wave: 'square', vol: 0.06, notes: 'C3 G3 C4 G3 C3 G3 C4 G3 A2 E3 A3 E3 A2 E3 A3 E3 F2 C3 F3 C3 F2 C3 F3 C3 G2 D3 G3 D3 G2 D3 B3 D3' },
  ] },
  shrine: { bpm: 84, voices: [
    { wave: 'square', vol: 0.09, notes: 'E5 ~ ~ ~ D#5 ~ E5 ~ B4 ~ ~ ~ ~ ~ . . C5 ~ ~ ~ B4 ~ A4 ~ B4 ~ ~ ~ ~ ~ . . E5 ~ ~ ~ F#5 ~ G5 ~ F#5 ~ E5 ~ D#5 ~ B4 ~ C5 ~ B4 ~ A4 ~ G4 ~ F#4 ~ ~ ~ ~ ~ . .' },
    { wave: 'triangle', vol: 0.22, notes: 'E2 ~ B2 ~ E3 ~ B2 ~ E2 ~ B2 ~ E3 ~ B2 ~ A2 ~ E3 ~ A3 ~ E3 ~ B1 ~ F#2 ~ B2 ~ F#2 ~' },
  ] },
  battle: { bpm: 152, hat: true, voices: [
    { wave: 'square', vol: 0.1, notes: 'A4 ~ C5 ~ E5 ~ A5 G5 ~ E5 ~ D5 C5 ~ D5 ~ E5 ~ ~ ~ C5 ~ B4 ~ A4 ~ B4 ~ G#4 ~ ~ ~ A4 ~ C5 ~ E5 ~ A5 B5 ~ C6 ~ B5 A5 ~ G5 ~ A5 ~ ~ ~ E5 ~ D5 ~ C5 ~ B4 ~ A4 ~ ~ ~' },
    { wave: 'triangle', vol: 0.24, notes: 'A2 A3 A2 A3 A2 A3 G2 G3 F2 F3 F2 F3 E2 E3 E2 E3' },
  ] },
  boss: { bpm: 140, hat: true, voices: [
    { wave: 'square', vol: 0.1, notes: 'D5 ~ ~ A4 ~ ~ D#5 ~ D5 ~ C5 ~ A4 ~ ~ ~ D5 ~ ~ F5 ~ ~ E5 ~ D#5 ~ D5 ~ C#5 ~ ~ ~ D5 ~ ~ A5 ~ ~ G#5 ~ G5 ~ F5 ~ E5 ~ ~ ~ F5 ~ E5 ~ D#5 ~ D5 ~ C#5 ~ A4 ~ ~ ~ ~ ~' },
    { wave: 'sawtooth', vol: 0.07, notes: 'D2 D2 . D2 D#2 . D2 . C2 C2 . C2 C#2 . A1 .' },
  ] },
  title: { bpm: 96, voices: [
    { wave: 'triangle', vol: 0.2, notes: 'A4 ~ E5 ~ A5 ~ B5 ~ C6 ~ ~ ~ B5 ~ G5 ~ A5 ~ ~ ~ E5 ~ ~ ~ . . . . . . . . F5 ~ C6 ~ B5 ~ A5 ~ G5 ~ ~ ~ E5 ~ G5 ~ A5 ~ ~ ~ ~ ~ ~ ~ . . . . . . . .' },
    { wave: 'square', vol: 0.05, notes: 'A3 C4 E4 A4 E4 C4 A3 C4 F3 A3 C4 F4 C4 A3 G3 B3' },
  ] },
};

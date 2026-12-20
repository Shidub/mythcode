'use strict';
// ---------- Easter eggs: small hidden surprises. None of them matter for the story. ----------
// Loaded after shops.js. The World and Title scenes call these hooks.

OUTFITS.retro = { name: 'Retro', coat: '#306230', trim: '#9bbc0f', hood: '#0f380f', need: 'own_retro', how: 'An old code from an older era.' };
Object.assign(DECOR, {
  plush: { name: 'PIP Plush', at: [2, 3], rare: true, desc: 'A soft plush of PIP. PIP insists it is "not that cute". It is that cute.' },
  duck:  { name: 'Debug Duck', at: [18, 2], rare: true, desc: 'A rubber duck. Explain your problems to it and they somehow get solved.' },
});
DECOR.shelf.desc = 'Old manuals, a few logs, and a book called "So You Bound a Legend". A sticky note on the spine reads: ↑ ↑ ↓ ↓ ← → ← → B A.';
ACHIEVEMENTS.push(
  { id: 'egg_konami', name: 'Old School', desc: '???', show: 'Enter the old code on the title screen.', test: S => !!S.flags.egg_konami },
  { id: 'egg_name', name: 'Name Game', desc: '???', show: 'Make Vesna do a double take at your name.', test: S => !!S.flags.egg_name },
  { id: 'egg_pip', name: 'Best Friends', desc: '???', show: 'Chat with PIP 30 times.', test: S => !!S.flags.egg_pip },
  { id: 'egg_steps', name: 'Ten Thousand Steps', desc: '???', show: 'Walk 10,000 steps.', test: S => !!S.flags.egg_steps },
  { id: 'egg_duck', name: 'Rubber Duck Debugging', desc: '???', show: 'Shake the Debug Duck out of its bush.', test: S => !!S.flags.egg_duck },
  { id: 'egg_404', name: 'Score Not Found', desc: '???', show: 'Score exactly 404 on SNAKE.EXE.', test: S => !!S.flags.egg_404 },
);

// 1. The old code on the title screen: ↑ ↑ ↓ ↓ ← → ← → B A
const KONAMI = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'];
const Eggs = {
  seq: [], konami: false,
  // called every frame on the title screen; returns true when A is pressed (to start)
  titleKeys(scene) {
    for (const b of ['up', 'down', 'left', 'right', 'b']) if (Input.take(b)) this.seq.push(b);
    if (!Input.take('a')) return false;
    this.seq.push('a'); this.seq = this.seq.slice(-10);
    if (!this.konami && this.seq.join() === KONAMI.join()) {
      this.konami = true; Sound.unlock(); Sound.sfx('evolve'); scene.cameras.main.flash(500, 155, 188, 15);
      const t = txt(scene, W / 2, 150, 'RETRO MODE UNLOCKED', { size: 26, color: '#9bbc0f', ox: 0.5, stroke: '#0f380f', sw: 4 }).setDepth(50);
      scene.tweens.add({ targets: t, y: 140, alpha: 0, delay: 1400, duration: 700, onComplete: () => t.destroy() });
      this.seq = [];
      return false; // the next A starts the game
    }
    return true;
  },
  // after a save is loaded or a new game made
  applyTitle() { if (this.konami && G.state) { G.state.flags.own_retro = true; G.state.flags.egg_konami = true; } },
};

// 2. Special names. Returns lines for Vesna to say, or null
function nameEgg() {
  const S = G.state, n = (S.name || '').trim().toUpperCase();
  const lines = {
    VESNA: ["VESNA: ...Vesna? That's MY name. Well. The Network did always like a pattern."],
    KADE: ["VESNA: Kade? Oh dear. There's a boy down the path with that name, and he will NOT like sharing it."],
    MIRA: ['VESNA: Mira? How lovely. You may meet a girl with the same name. Try not to confuse each other.'],
    PIP: ['VESNA: Pip? Like the little home assistant? It will be thrilled. Possibly too thrilled.'],
    LOOPBACK: ['VESNA: ...LOOPBACK. I would rather you did not joke about that name, child.', 'VESNA: ...But I suppose the Network will remember it.'],
    ARCHITECT: ['VESNA: The Architect? Ha! The Architect was much taller. And much more worried.'],
    MYTHCODE: ['VESNA: Mythcode? You named yourself after... everything? Bold. I like bold.'],
    OUROBOOT: ['VESNA: Ouroboot? You named yourself after... after... after... Oh dear, now I\'m looping too.'],
  }[n];
  if (!lines) return null;
  S.flags.egg_name = true;
  return lines;
}

// 3. Chatting with PIP. Returns true when the egg played (so PIP skips its usual line)
async function pipChatEgg(w) {
  const S = G.state; S.pipChats = (S.pipChats || 0) + 1;
  if (S.pipChats !== 30) return false;
  S.decor = S.decor || {}; S.decor.plush = true; S.flags.egg_pip = true;
  await w.talk(['PIP: That\'s thirty chats! You know, most Netwalkers just walk past me...', 'PIP: I, um. I made you something. Please don\'t laugh.', 'PIP gave you a PIP Plush! It\'s sitting by your bed now.']);
  Sound.sfx('caught'); saveGame(); w.enter('home', S.x, S.y, S.dir);
  return true;
}

// 4. The Netlink pedometer
async function stepEgg(w) {
  const S = G.state;
  if (S.steps !== 10000 || S.flags.egg_steps) return;
  S.flags.egg_steps = true; addItem('goldbyte', 2);
  await w.talk(['Your Netlink beeps: *** 10,000 STEPS! ***', 'A tiny confetti animation plays on its screen. It is very proud of you.', 'Two Golden Bytes pop out of the charging port!']);
  Sound.sfx('levelup');
}

// 5. The Debug Duck: bump the twin bushes by the river, east of Vesna's lab, in Circuit Grove ten times
const DUCK_TREE = { map: 'grove', tiles: ['16,5', '16,6'] };
function bumpEgg(w, x, y) {
  const S = G.state;
  if (S.map !== DUCK_TREE.map || !DUCK_TREE.tiles.includes(x + ',' + y) || (S.decor && S.decor.duck)) return;
  w.duckBumps = (w.duckBumps || 0) + 1;
  if (w.duckBumps === 5) w.lock(() => w.talk(['The bush rustles. Something squeaks inside it.']));
  if (w.duckBumps < 10) return;
  w.lock(async () => {
    S.decor = S.decor || {}; S.decor.duck = true; S.flags.egg_duck = true;
    Sound.sfx('caught'); w.cameras.main.shake(200, 0.005);
    await w.talk(['*SQUEAK!* A rubber duck falls out of the bush and bonks you on the head.', 'It has "DEBUG" written on its belly. It seems to be judging your code.', 'You got the Debug Duck! PIP will find a spot for it in your Home Node.']);
    saveGame();
  });
}
// a hint, mixed into PIP's usual chatter
const PIP_HINTS = [
  'PIP: Funny story. The two round bushes by the river, east of Vesna\'s lab, squeak if you bump into them. Over and over. I counted. A lot.',
  'PIP: I heard SNAKE.EXE has a secret score. The programmers had a strange sense of humour about missing things.',
];

// 6. SNAKE.EXE score 404, checked by the arcade cabinet
async function arcadeEgg(w, score) {
  const S = G.state;
  if (score !== 404) return false;
  S.flags.egg_404 = true; addItem('bytecake', 3);
  Sound.sfx('evolve');
  await w.talk(['You play a round of SNAKE.EXE... Score: 404!', 'The screen flickers. ERROR 404: SCORE NOT FOUND.', 'The cabinet panics and dispenses three Byte Cakes to make it up to you.']);
  return true;
}

function buildEggArt(scene) {
  const { PX } = Art, add = (k, p) => { if (scene.textures.exists(k)) scene.textures.remove(k); scene.textures.addCanvas(k, p.canvas()); };
  let p = new PX(16, 16);
  p.layer(l => { l.ell(8, 11, 5, 4, '#c8d0e0'); l.ell(8, 6, 5, 4.5, '#e8ecf4'); });
  p.rect(5, 5, 6, 3, '#1a2a3a'); p.rect(6, 6, 1, 1, '#5ef2d6'); p.rect(9, 6, 1, 1, '#5ef2d6'); p.set(8, 1, '#ff5fa2'); p.rect(8, 2, 1, 1, '#c8d0e0');
  p.set(4, 12, '#ff9ac0'); p.set(12, 12, '#ff9ac0'); p.outline(); add('dec_plush', p);
  p = new PX(16, 16);
  p.layer(l => { l.ell(8, 11, 6, 4, '#ffd34d'); l.ell(10, 5, 3.5, 3.5, '#ffd34d'); });
  p.rect(12, 5, 3, 2, '#ff7a3c'); p.set(10, 4, '#1a1030'); p.rect(5, 11, 4, 1, '#e8b030'); p.set(3, 9, '#ffe9a0'); p.outline(); add('dec_duck', p);
}

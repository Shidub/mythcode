// ============================================================
//  GIFT CODES
//  Secret codes players type at a Gift Terminal for a reward.
//  Terminals: the Netwalker Center in Glitch City, and the Home Node.
//
//  TO ADD A CODE: add a line to GIFTS below.
//  TO REMOVE A CODE: delete its line (or comment it out with //).
//
//  The key is the code itself. Codes are not case-sensitive and may
//  only use letters and numbers (A-Z, 0-9), up to 12 characters.
//  Players can type "test", "Test" or "TEST" and all three work.
//
//  Each entry can give any mix of these:
//    items:    { itemId: count, ... }      ids are the keys of ITEMS in data.js
//    creature: { id: 'speciesId', lvl: 5 } a Mythcode with default stats and moves
//              (add gl: true for a Glitched one)
//    flag:     'flagName'                  sets a story/unlock flag (outfits use this)
//    text:     'Shown when the gift is received.'
//    reuse:    true                        can be redeemed any number of times
//                                          (leave it out for one use per save)
// ============================================================
const GIFTS = {
  // ---- test codes ----
  TEST:  { items: { core: 10 }, reuse: true, text: 'A test bundle of Cores. This code works again and again.' },
  TEST2: { creature: { id: 'mimicache', lvl: 5 }, text: 'A test Mythcode. This code works only once.' },

  // ---- player codes ----
  HELLOWORLD: { items: { core: 10, supercore: 5 }, text: 'A starter bundle for every Netwalker.' },
  MYTHCODE:   { items: { bytecake: 3, goldbyte: 1 }, text: 'Treats from the Mythcode team.' },
  GLITCHED:   { creature: { id: 'glitchimp', lvl: 10, gl: true }, text: 'A Mythcode whose colours never loaded right.' },
  ARCHITECT:  { flag: 'gift_architect', text: 'The Architect\'s old coat. Change into it from your Netwalker card.' },
  REBOOT:     { items: { reboot: 5, fullpatch: 3 }, text: 'Emergency supplies.' },
};

// Checks the table once at startup so a typo shows in the browser console
// instead of breaking the terminal mid-game.
(function checkGifts() {
  for (const [code, g] of Object.entries(GIFTS)) {
    const bad = m => console.warn(`Gift code ${code}: ${m}`);
    if (!/^[A-Z0-9]{1,12}$/.test(code)) bad('codes must be 1-12 capital letters or digits');
    for (const k of Object.keys(g.items || {})) if (!ITEMS[k]) bad(`unknown item "${k}"`);
    if (g.creature && !SPECIES.some(s => s.id === g.creature.id)) bad(`unknown species "${g.creature.id}"`);
    if (!g.items && !g.creature && !g.flag) bad('gives nothing');
  }
})();

// Redeems a code. Returns { gift } on success or { error } with a message.
// Records the code in the save so one-use codes can't be redeemed again.
function redeemGift(rawCode) {
  const S = G.state, code = String(rawCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const g = GIFTS[code];
  if (!g) return { error: 'That code isn\'t valid.' };
  S.gifts = S.gifts || {};
  if (S.gifts[code] && !g.reuse) return { error: 'You\'ve already redeemed that code.' };
  S.gifts[code] = (+S.gifts[code] || 0) + 1;   // how many times this save has used it
  return { gift: g, code };
}

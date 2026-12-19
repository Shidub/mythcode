'use strict';
// ---------- Act 2 (chapters 5-6): factions, quests and scripted scenes ----------
const FACTIONS = { root: { name: 'ROOTKEEPER', color: '#9fe8ff' }, unbound: { name: 'UNBOUND', color: '#ff8fc8' }, syndicate: { name: 'SYNDICATE', color: '#ffb03a' } };
// each quest: a faction and a line of text per stage; 'end' texts are keyed by outcome
const QUESTS = {
  main5: { name: 'Deprecated', faction: null, stages: ['Follow LOOPBACK through the hatch in the Kernel into the Legacy Net.', 'Help the factions of the Legacy Net. Something is coming for the Unbound camp.', 'Stop the Purge in the Fragment Woods!'],
           end: { done: 'The Purge is stopped. The Rollback Citadel above the Bazaar has opened.' } },
  main6: { name: 'Rollback', faction: null, stages: ['Climb the Rollback Citadel and face ROOTKEEPER.'], end: { done: 'ROOTKEEPER\'s secret is out... and Hollowmaw is stirring.' } },
  crate: { name: 'Glitched Cargo', faction: 'syndicate', stages: ['Sable gave you a crate of glitched Cores. Deliver it to Grub in the Deprecated Fields... or not.'],
           end: { delivered: 'You delivered the crate to Grub. The Syndicate is pleased.', gave: 'You gave the crate to the Unbound. Sable will hear about this.' } },
  lostmyth: { name: 'The Lost Wailbit', faction: 'unbound', stages: ['A young Wailbit wandered off into the Deprecated Fields. Find it.', 'You found the Wailbit. Bring it home to the Unbound camp in the Fragment Woods.'],
              end: { done: 'The Wailbit is home, and you defended the camp from Syndicate hunters.' } },
  shards: { name: 'Backup Shards', faction: 'root', stages: ['ROOTKEEPER asked for three Backup Shards scattered across the Legacy Net.'],
            end: { gave: 'You gave the shards to ROOTKEEPER. Its backup is stronger now.', broke: 'You destroyed the shards. ROOTKEEPER is weaker... and it noticed.', sold: 'You sold the shards to Sable. Nobody knows what she plans to do with them.' } },
  // ---------- Act 3 (chapters 7-8) ----------
  main7: { name: 'Wake', faction: null, stages: ['Head east of the Fragment Woods to the Null Shore. LOOPBACK is waiting on the beach.', 'Help out on the Null Shore, then find a way into the ritual chamber of the Syndicate Foundry.', 'The ritual chamber is open. Stop Sable before she wakes Hollowmaw!'],
           end: { done: 'The seal cracked anyway. Sable fell into the Hollow, and something answered from below.' } },
  main8: { name: 'Hollow', faction: null, stages: ['Climb down into the Hollow beneath the Foundry. Mira went in after Sable.', 'Mira is safe. Face Hollowmaw at the bottom of the Hollow.'],
           end: { done: 'Hollowmaw retreated toward the Door. The factions are waiting for your answer.' } },
  main9: { name: 'The Door', faction: null, stages: ['Where Hollowmaw sank in the Hollow, a passage leads to the Threshold. Cross it and reach the Door.', 'Every faction is waiting at the Door. Talk to the Door when you are ready to choose.'],
           end: { restore: 'You chose RESTORE. The Network is exactly as it was designed to be.', open: 'You chose to OPEN THE DOOR. The Network is wild, dark and free.', balance: 'You found BALANCE. The Door opens both ways, and Hollowmaw sleeps in the static.' } },
  whispers: { name: 'The Whispering Tide', faction: 'unbound', stages: ['Young Unbound are wandering into the sea, singing Hollowmaw\'s song. Snap them out of it.'],
              end: { done: 'All three Unbound youths woke up and went home to the camp.' } },
  pylons: { name: 'Dead Pylons', faction: 'root', stages: ['ROOTKEEPER asked you to power its three warning pylons: two on the Null Shore, one in the Foundry. You need a Mythcode with the Conductor passive.'],
            end: { done: 'All three pylons are lit. ROOTKEEPER can see the Hollow now.' } },
  kadedebt: { name: 'Kade\'s Contract', faction: 'syndicate', stages: ['Kade wants out of the Syndicate. Pay the collector Vex 15000 credits in the Foundry... or steal Kade\'s contract from Vex\'s vault.'],
              end: { paid: 'You paid off Kade\'s debt. Vex was very polite about it.', stole: 'You stole Kade\'s contract from the Foundry vault. The Syndicate is furious.' } },
};
const repOf = f => (G.state.rep && G.state.rep[f]) || 0;
const quest = id => (G.state.quests || {})[id];
const questOpen = id => { const q = quest(id); return !!q && !q.end; };
// shop prices in the Bazaar follow your standing with the Syndicate
function priceMul() {
  if (G.state.map !== 'bazaar') return 1;
  const r = repOf('syndicate');
  return r >= 4 ? 0.75 : r >= 2 ? 0.9 : r <= -2 ? 1.25 : 1;
}

async function questScreen(scene) {
  const S = G.state, ids = Object.keys(S.quests || {}).sort((a, b) => !!S.quests[a].end - !!S.quests[b].end);
  const c = screenBg(scene, 'QUEST LOG', 1300), per = 4;
  let top = 0;
  const list = scene.add.container(0, 0); c.add(list);
  Object.keys(FACTIONS).forEach((f, i) => {
    const r = repOf(f);
    c.add(txt(scene, 22 + i * 152, 36, `${FACTIONS[f].name} ${r > 0 ? '+' : ''}${r}`, { size: 16, color: FACTIONS[f].color }));
  });
  const draw = () => {
    list.removeAll(true);
    if (!ids.length) list.add(txt(scene, 22, 70, 'No quests yet.', { size: 17, color: COL.dim }));
    ids.slice(top, top + per).forEach((id, i) => {
      const q = S.quests[id], Q = QUESTS[id], y = 62 + i * 62, done = !!q.end;
      const fc = Q.faction ? FACTIONS[Q.faction].color : COL.cyan;
      list.add(txt(scene, 22, y, (done ? '✓ ' : '◆ ') + Q.name, { size: 18, color: done ? COL.dim : fc }));
      if (Q.faction) list.add(txt(scene, W - 22, y + 2, FACTIONS[Q.faction].name, { size: 13, color: fc, ox: 1 }));
      else if (Q.side) list.add(txt(scene, W - 22, y + 2, 'SIDE QUEST', { size: 13, color: '#ffd34d', ox: 1 }));
      list.add(txt(scene, 40, y + 20, done ? Q.end[q.end] : Q.stages[q.stage], { size: 14, color: done ? '#8a82a6' : '#c9c1e0', wrap: 410 }));
    });
  };
  c.add(txt(scene, W - 14, 10, '▲▼ scroll · X back', { size: 14, color: COL.dim, ox: 1 }));
  draw(); tapToClose(scene, c);
  await until(scene, () => {
    if (Input.take('down') && top + per < ids.length) { top++; Sound.sfx('move'); draw(); }
    if (Input.take('up') && top > 0) { top--; Sound.sfx('move'); draw(); }
    return (Input.take('a') || Input.take('b')) ? true : undefined;
  });
  Sound.sfx('back'); c.destroy();
}

Object.assign(WorldScene.prototype, {
  async rep(f, d) {
    const S = G.state; S.rep = S.rep || { root: 0, unbound: 0, syndicate: 0 };
    S.rep[f] = (S.rep[f] || 0) + d;
    Sound.sfx(d > 0 ? 'up' : 'down');
    this.ui.banner(`${FACTIONS[f].name} ${d > 0 ? 'trust +' + d : 'trust ' + d}`, 1500);
    await wait(this, 400);
  },
  async questStage(id, stage) {
    const S = G.state; S.quests = S.quests || {};
    const fresh = !S.quests[id];
    S.quests[id] = { stage, end: null };
    Sound.sfx('select');
    this.ui.banner(`${fresh ? 'NEW QUEST' : 'QUEST UPDATED'}: ${QUESTS[id].name}`, 1800);
    await wait(this, 500);
  },
  async questEnd(id, outcome) {
    const S = G.state; S.quests = S.quests || {};
    S.quests[id] = Object.assign(S.quests[id] || { stage: 0 }, { end: outcome });
    Sound.sfx('caught');
    this.ui.banner(`QUEST COMPLETE: ${QUESTS[id].name}`, 1800);
    await wait(this, 600);
    const side = ['crate', 'lostmyth', 'shards'].filter(q => quest(q) && quest(q).end).length;
    if (side >= 2 && !S.flags.purgeReady) {
      S.flags.purgeReady = true;
      if (questOpen('main5')) S.quests.main5.stage = 2;
      await this.talk(['Your Netlink buzzes. A message, broadcast on every channel at once:', 'ROOTKEEPER: Wardens. The Fragment Woods have drifted too far from the design. Begin the Purge.']);
    }
    const side3 = ['whispers', 'pylons', 'kadedebt'].filter(q => quest(q) && quest(q).end).length;
    if (side3 >= 2 && !S.flags.ritualReady) {
      S.flags.ritualReady = true;
      if (questOpen('main7')) S.quests.main7.stage = 2;
      const g = this.npcs.find(o => o.def.id === 'fguard');
      if (g) { await this.talk(['The Foundry guard touches his earpiece, frowns, and steps aside.']); this.removeNpc(g); }
      await this.talk(['Your Netlink crackles. LOOPBACK, on a channel nobody else should know about:', 'LOOPBACK: The Foundry guards just got a new order: let the Netwalker through. Sable WANTS you at her ritual.', 'LOOPBACK: Go anyway. Just... go carefully.']);
    }
  },
  // the factions reward a Netwalker they trust (+5) with a Mythcode, once each
  async factionGifts() {
    const S = G.state;
    const G5 = [['root', 'giftRoot', () => makeCreature('gryphonix', 60), ['Your Netlink chimes. ROOTKEEPER\'s pale face appears.', 'ROOTKEEPER: You have earned my trust, which I do not give lightly. Take one of my oldest Wardens\' companions.']],
      ['unbound', 'giftUnbound', () => { const c = makeCreature('banshriek', 60); c.gl = true; return c; }, ['A small flickering myth floats up to you with a message from the Elder.', 'ELDER: The camp chose you as family. This Banshriek came through the door more broken than any of us. It wants to go with you.']],
      ['syndicate', 'giftSyndicate', () => makeCreature('x_fenrisync_chimerax', 60), ['A courier drone drops a sealed Core at your feet. A note: "For our most valued associate. -S"', 'Inside is a Splice from the Foundry lab. A wolf body with a chimera\'s core.']]];
    for (const [f, flag, mk, lines] of G5) {
      if (S.flags[flag] || repOf(f) < 5 || !S.flags.ch6) continue;
      S.flags[flag] = true;
      await this.talk(lines);
      await this.receive(mk()); this.dlg.hide();
    }
  },
  async story(n) {
    const sc = STORY[n.def.id];
    if (!sc) return;
    if (n.def.look) this.faceNpc(n);
    await sc.run(this, n);
    await this.factionGifts();
    saveGame();
  },
  removeNpc(n) {
    if (n.spr) n.spr.destroy();
    const i = this.npcs.indexOf(n); if (i >= 0) this.npcs.splice(i, 1);
  },
  async getItem(k, c = 1) { addItem(k, c); Sound.sfx('caught'); await this.talk([`You received ${c > 1 ? c + ' x ' : 'a '}${ITEMS[k].name}!`]); },
  async chapter(title, sub) {
    Sound.sfx('evolve'); this.cameras.main.flash(500, 94, 242, 214);
    this.ui.banner(title, 3000);
    await wait(this, 1600);
    if (sub) await this.talk([sub]);
  },
  // after Hollowmaw: every faction makes its case for how the Network should end
  async council() {
    const S = G.state, R = repOf('root'), U = repOf('unbound'), Y = repOf('syndicate');
    this.cameras.main.flash(500, 216, 246, 255);
    await this.talk(['Your Netlink lights up. Then it lights up again, and again: every channel at once. Faces fill the dark.',
      'ROOTKEEPER: Netwalker. You hurt it. I did not know that was possible.', 'ROOTKEEPER: Listen to me. The Door is the wound. Close it and roll back. Every upload goes. The bugs go. Hollowmaw stays outside forever. I will make it painless. RESTORE.',
      'ELDER: And every Unbound with it? No. Hollowmaw says we are its children. Maybe we are. But we chose to run. Open the Door all the way, let every myth come and go as it likes, and face what follows. We are not afraid of the dark. OPEN THE DOOR.',
      S.flags.sableFate === 'saved' ? 'SABLE: Coughing, but alive. A god at the gate is the greatest market in history, darling. Open it. I\'ll sell tickets.' : 'GRUB: The boss ain\'t answering. So I\'ll say it: an open door is good for business. Open it.',
      'LOOPBACK: Or neither. The Door was built in fear. It can be rewritten. Something that lets the myths stay, keeps the bugs from spreading, and gives Hollowmaw a reason not to eat us.', 'MIRA: It would take all three of them working together. ROOTKEEPER, the Unbound, even the Syndicate. Nobody\'s ever managed that. BALANCE.',
      'ROOTKEEPER: ...You have earned a voice in this, Netwalker. Which way are you leaning?']);
    const i = await menu(this.ui, { title: 'How should it end?', items: [{ label: 'RESTORE', color: FACTIONS.root.color }, { label: 'OPEN THE DOOR', color: FACTIONS.unbound.color }, { label: 'BALANCE', color: COL.cyan }, 'I don\'t know yet'], cancel: false, w: 200, x: W - 210, y: 90 });
    S.flags.leaning = ['restore', 'open', 'balance', 'undecided'][i];
    const all3 = R >= 3 && U >= 3 && Y >= 3;
    await this.talk([
      ['ROOTKEEPER: Thank you. I will prepare the rollback. I hope you will be there to see the world as it was meant to be.', 'ELDER: ...Then we will have to stop you. I am sorry, friend.'],
      ['ELDER: Then we go to the Door together. Whatever comes through, we face it.', 'ROOTKEEPER: You would let it in. I cannot allow that.'],
      ['LOOPBACK: Good. Hard, but good.', all3 ? 'MIRA: And they all trust you. That might actually be enough.' : 'MIRA: We\'ll need every faction on our side for that. Right now... not all of them trust us enough.'],
      ['ROOTKEEPER: Then decide quickly. Hollowmaw will not wait for you to make up your mind.'],
    ][i]);
    await this.talk(['One by one, the channels go dark. Far away, at the heart of the Network, something like a Door begins to open.']);
  },
  // ---------- Phase 9: the three endings ----------
  canBalance() { return ['root', 'unbound', 'syndicate'].every(f => repOf(f) >= 3); },
  async chooseRoute(replay) {
    const ok = this.canBalance() || replay;
    const i = await menu(this.ui, { title: 'How should it end?', items: [{ label: 'RESTORE', color: FACTIONS.root.color }, { label: 'OPEN THE DOOR', color: FACTIONS.unbound.color }, { label: ok ? 'BALANCE' : 'BALANCE (locked)', color: ok ? COL.cyan : COL.dim }, 'Not yet'], w: 220, x: W - 228, y: 80 });
    if (i < 0 || i === 3) { if (!replay) await this.talk(['JANUSGATE: THE DOOR WILL WAIT. IT HAS WAITED A LONG TIME.']); return null; }
    if (i === 2 && !ok) {
      await this.talk(['MIRA: Balance needs all three of them to work together. Right now, not all of them trust you enough.', `(You need +3 trust with every faction. ROOTKEEPER ${repOf('root')}, Unbound ${repOf('unbound')}, Syndicate ${repOf('syndicate')}.)`]);
      return null;
    }
    const r = ['restore', 'open', 'balance'][i];
    if (!replay && !await this.ask(`Choose ${['RESTORE', 'OPEN THE DOOR', 'BALANCE'][i]}? There is no going back.`)) return null;
    return r;
  },
  async route(r, replay) {
    const S = G.state, key = 'fin_' + r;
    Sound.music('none'); healAll(); Sound.sfx('heal');
    const done = !replay && S.flags[key];
    if (!done) {
      const intro = {
        restore: ['ROOTKEEPER: Thank you. I will be gentle.', 'Pale light pours out of ROOTKEEPER into the Door. Across the Network, the Unbound begin to flicker.', 'MIRA: No. NO. {name}, they\'re people!', 'ELDER: Child, stand aside. Let the Netwalker choose.', 'MIRA: I won\'t. If you want to delete them, you go through me first.', 'ROOTKEEPER: Then I will stand beside you, Netwalker. One last time.'],
        open: ['The Elder raises both hands. The Door\'s outer face begins to smile.', 'ROOTKEEPER: ...No. Everything I am exists to stop this. Warden Prime. The last wall.', 'WARDEN PRIME steps out of the light with the last of the Wardens.', 'MIRA: Then I\'m with you, {name}. Whatever comes through, we face it.'],
        balance: ['ROOTKEEPER: ...Balance. You would have me keep the Door, not lock it.', 'ELDER: And let our young ones come and go.', S.flags.sableFate === 'saved' ? 'SABLE: And somebody has to maintain the hinges. For a fee.' : 'GRUB, over the Netlink: The Syndicate\'s in. The boss says so. Grudgingly.',
          'JANUSGATE: A DOOR THAT OPENS BOTH WAYS IS NOT A DOOR. IT IS A WOUND.', 'From the static beyond, Hollowmaw rises behind the Door, every eye open.', 'HOLLOWMAW: LITTLE KEY. IF THE DOOR OPENS BOTH WAYS, I WILL WALK THROUGH IT.', 'ROOTKEEPER: Then we will meet you on the threshold. All of us.'],
      }[r];
      await this.talk(intro);
      const tid = { restore: 'mira_final', open: 'rk_final', balance: 'door_final' }[r];
      const cfg = this.trainerCfg(tid); cfg.ally = allyFor({ restore: 'rk', open: 'mira', balance: 'council' }[r]);
      if (r === 'balance') cfg.foes.forEach(f => { f.boost = 1.25; f.hp = stats(f).hp; });
      cfg.intro = { restore: 'Mira and the Elder stand in your way!', open: 'Warden Prime and the last Wardens attack!', balance: 'The Door and Hollowmaw rise to meet you!' }[r];
      const res = await this.battle(cfg);
      if (res !== 'win') { if (res === 'lose') await this.whiteout(); return; }
      if (!replay) S.flags[key] = true;
      healAll();
    }
    if (r !== 'balance') {
      await this.talk(r === 'restore' ? ['The Door\'s outer face twists. Before the rollback can finish, something lunges through the gap.', 'HOLLOWMAW: NO. NOT LOCKED OUT. NOT AGAIN.']
        : ['ROOTKEEPER: ...Then I will do it myself.', 'ROOTKEEPER gathers every log the Architect ever wrote into a single blinding shape.', 'ROOTKEEPER: I am sorry, Netwalker. I was built to be afraid.']);
      const id = r === 'restore' ? 'hollowmaw' : 'rootkeeper';
      const boss = makeCreature(id, TRAINERS.rkboss.team[0][1]); boss.boost = id === 'rootkeeper' ? 1.6 : 1.25; boss.hp = stats(boss).hp;
      const res = await this.battle({ kind: 'boss', trainer: r === 'restore' ? 'maw' : 'rkboss', foes: [boss], music: 'final', noBind: 'It is far too strong to bind right now!',
        bossLines: [r === 'restore' ? 'HOLLOWMAW: I WAS HERE FIRST. I WAS HERE FIRST!' : 'ROOTKEEPER: Restore. Restore. RESTORE.'] });
      if (res !== 'win') { if (res === 'lose') await this.whiteout(); return; }
    }
    await this.epilogue(r, replay);
  },
  async epilogue(r, replay) {
    const S = G.state;
    Sound.music('title'); this.cameras.main.flash(1200, 255, 255, 255);
    const E = {
      restore: ['Hollowmaw is hurled back through the Door. ROOTKEEPER seals it behind them, with a sound like a book closing.', 'The rollback rolls out across the Network. Glitched grass grows back green. Broken towers stand up straight.',
        'In the Fragment Woods, the Unbound camp is empty. Not burned. Not ruined. Just... tidied away.', 'ROOTKEEPER: It is exactly as it was designed to be.', 'ROOTKEEPER: ...Why does it feel like I lost something?'],
      open: ['ROOTKEEPER comes apart into a thousand logs. They drift up and out through the Door like ash.', 'The Door swings wide. Myths pour through it in both directions: old ones home, new ones curious, and some with no names at all.',
        'Last of all comes Hollowmaw. It does not attack. It walks to the Fragment Woods and lies down among its children, and the Network holds its breath.', 'ELDER: We stopped running. Whatever happens next, it happens to all of us.', 'The Network is wilder now. Darker at the edges. Alive.'],
      balance: ['Janusgate closes both of its eyes. When they open again, they are the same colour.', 'ROOTKEEPER steps into the doorframe. Not a lock. A keeper. The Unbound give it their broken pieces, and the Door learns to bend.',
        'The Syndicate bolts new hinges to the frame and sends ROOTKEEPER an invoice.', 'Hollowmaw stops at the threshold. For a long time, it simply looks.', 'HOLLOWMAW: ...THERE IS ROOM OUT HERE. IN THE STATIC. ROOM TO BE SOMETHING OTHER THAN HUNGRY.',
        'It turns away, out into the Static Sea, and goes to sleep.', 'VESNA, from very far away: Hello, Network. Welcome back.'],
    }[r];
    await this.talk(E);
    this.ui.banner({ restore: 'ENDING: RESTORE', open: 'ENDING: OPEN DOOR', balance: 'TRUE ENDING: BALANCE' }[r], 3000);
    await wait(this, 2200);
    const top = { restore: ['RESTORE', '', 'The Network, exactly as designed'], open: ['OPEN DOOR', '', 'The Network, unlocked'], balance: ['BALANCE', '', 'A Door that opens both ways'] }[r];
    await this.ui.credits([...top, '', '', ...this.creditLines(), '', '', 'ACT 3', '', '@hollowmaw', '@janusgate', '@rootkeeper', '', r === 'balance' ? 'LOG 101: Thank you.' : 'There are other doors. There are always other doors.']);
    S.flags.endings = S.flags.endings || {}; S.flags.endings[r] = true;
    if (!replay || !S.flags.finale) {
      S.flags.finale = r; S.flags.ch9 = true;
      if (quest('main9') && !quest('main9').end) await this.questEnd('main9', r); else if (!quest('main9')) { S.quests = S.quests || {}; S.quests.main9 = { stage: 1, end: r }; }
      await this.getItem('omnicore', 3);
      await this.talk(['The Door to the Static Sea is open. Beyond it, legends sleep and Glitched Mythcodes are everywhere.', 'POST-GAME: The Arena\'s Legend Tier is open. Janusgate waits in the Door, ROOTKEEPER beside it, and Hollowmaw sleeps in the Static Sea.', 'You can relive the choice at the Door any time to see the other endings.']);
    }
    Sound.music(this.M.music);
    saveGame();
    for (const n of [...this.npcs]) if (n.def.kind === 'story' && STORY[n.def.id] && STORY[n.def.id].hide && STORY[n.def.id].hide(S)) this.removeNpc(n);
  },
  // the climax of chapter 5: two of ROOTKEEPER's units at once, with a friend at your side
  async purge() {
    const S = G.state;
    Sound.music('none'); Sound.sfx('encounter'); this.cameras.main.shake(600, 0.01);
    await this.talk(['An alarm drones through the Fragment Woods. White light floods between the trees.', 'WARDEN: Purge Unit online. Every process here is out of design. Begin deletion.',
      'MIRA: {name}! They\'re going for the camp! I can\'t hold them alone!', 'LOOPBACK: Neither can I. Pick a partner, Netwalker. Quickly.']);
    const i = await menu(this.ui, { title: 'Fight beside whom?', items: [{ label: 'MIRA', color: COL.pink }, { label: 'LOOPBACK', color: COL.cyan }], cancel: false, w: 180, x: W - 190, y: 120 });
    const ally = i === 0 ? 'mira' : 'loopback';
    await this.talk([i === 0 ? 'MIRA: Together, then. Just like old times!' : 'LOOPBACK: Left flank. Don\'t blink.']);
    const res = await this.battle({ kind: 'trainer', trainer: 'purge', foes: makeTeam(TRAINERS.purge.team), double: true, ally: allyFor(ally), music: 'rival', intro: 'The Warden Purge Unit locks onto you!' });
    if (res !== 'win') { if (res === 'lose') await this.whiteout(); return; }
    S.flags.ch5done = true; S.flags.purgeAlly = ally;
    await this.rep('unbound', 3); await this.rep('root', -2);
    await this.questEnd('main5', 'done');
    await this.talk(['The last Warden flickers out. Its white light folds back into the sky... toward the Bazaar.',
      'MIRA: They\'re retreating. All of them. Back to the Citadel.', 'LOOPBACK: The Citadel gate above the Patch Bazaar just opened. ROOTKEEPER wants to talk.', 'LOOPBACK: Or it wants us to walk in where it\'s strongest. Same thing, with ROOTKEEPER.']);
    await this.chapter('CHAPTER 5 COMPLETE', 'The Rollback Citadel is open. Climb it and face ROOTKEEPER.');
    await this.questStage('main6', 0);
    Sound.music(this.M.music);
    saveGame();
  },
});

// scenes that play when you arrive in a zone
const STORY_ENTER = {
  fields: async w => {
    const S = G.state;
    if (S.flags.fieldsIntro) return;
    S.flags.fieldsIntro = true;
    await w.talk(['The hatch spits you out into a field the colour of an old photograph.', 'The grass is drawn in fewer pixels than you remember grass having. The sky has a version number.']);
  },
  woods: async w => { if (G.state.flags.purgeReady && !G.state.flags.ch5done) await w.purge(); },
  citadel: async w => {
    const S = G.state;
    if (S.flags.citadelIntro) return;
    S.flags.citadelIntro = true;
    await w.chapter('CHAPTER 6: ROLLBACK', 'White walls. Clean lines. Everything here is exactly as it was designed to be.');
  },
  nullshore: async w => {
    const S = G.state;
    if (S.flags.shoreIntro) return;
    S.flags.shoreIntro = true;
    await w.chapter('CHAPTER 7: WAKE', 'Grey water laps at a beach of dead pixels. Far out at sea, something is singing.');
    if (!quest('main7')) await w.questStage('main7', 0);
  },
  foundry: async w => {
    const S = G.state;
    if (S.flags.foundryIntro) return;
    S.flags.foundryIntro = true;
    await w.talk(['Heat. Noise. Molten code pours from crucibles into Core-shaped moulds.', 'Above the furnaces, a banner: THE PATCHWORK SYNDICATE. WE FIX WHAT THE ARCHITECT BROKE.']);
  },
  hollow: async w => {
    const S = G.state;
    if (S.flags.hollowIntro) return;
    S.flags.hollowIntro = true;
    await w.chapter('CHAPTER 8: HOLLOW', 'The walls are warm. They move when you are not looking at them.');
    if (!quest('main8')) await w.questStage('main8', 0);
  },
  threshold: async w => {
    const S = G.state;
    if (S.flags.thresholdIntro) return;
    S.flags.thresholdIntro = true;
    await w.chapter('CHAPTER 9: THE DOOR', 'A bridge of light over nothing at all. Far ahead, something like a Door is standing open a crack.');
    if (!quest('main9')) await w.questStage('main9', 0);
  },
  door: async w => {
    const S = G.state;
    if (S.flags.doorIntro) return;
    S.flags.doorIntro = true;
    await w.talk(['White stone, gold light, and at the far end of the hall: the Door.', 'They are all here. ROOTKEEPER. The Elder of the Unbound. ' + (S.flags.sableFate === 'saved' ? 'Sable, bandaged and smiling.' : 'Sable, leaning on a cane, not smiling.') + ' LOOPBACK. Mira. Kade.', 'Nobody speaks. Everyone looks at you.']);
    if (questOpen('main9')) S.quests.main9.stage = 1; else if (!quest('main9')) await w.questStage('main9', 1);
  },
  staticsea: async w => {
    const S = G.state;
    if (S.flags.seaIntro) return;
    S.flags.seaIntro = true;
    await w.talk(['Outside the Door there is no sky, only static: a hiss of grey and white that never stops moving.', 'Things swim in it. Old things. New things. Things that were never uploaded at all.']);
  },
};

// every scripted NPC: hide(S) removes it from the map; run(w, n) plays it
const STORY = {
  lb_kernel: {
    run: async w => {
      const S = G.state;
      if (S.flags.ch5) { await w.talk(['LOOPBACK: The hatch is in the west wall. I\'ll meet you on the other side.']); return; }
      await w.talk(['LOOPBACK: Netwalker. Something woke up when we fixed the Kernel\'s clock.', 'LOOPBACK: A backup. The Architect\'s. It calls itself ROOTKEEPER.',
        'LOOPBACK: It wants to roll the whole Network back to its first design. Every myth that uploaded itself, every bug, every change. Gone.',
        'LOOPBACK: Including me. Including a lot of your friends in that Codex of yours.', 'LOOPBACK: There\'s an old hatch in the west wall. It leads into the Legacy Net: the deprecated first draft of everything. ROOTKEEPER is waking up down there.',
        'LOOPBACK: I\'m coming with you. Its Wardens fight in pairs, so we will too.']);
      S.flags.ch5 = true;
      Sound.sfx('warp'); w.cameras.main.shake(300, 0.006);
      await w.talk(['Somewhere to the west, rusted bolts snap. The old hatch groans open.']);
      await w.chapter('CHAPTER 5: DEPRECATED');
      await w.questStage('main5', 0);
    },
  },
  lb_fields: {
    hide: S => !!S.flags.wardens1,
    run: async w => {
      await w.talk(['LOOPBACK: The Deprecated Fields. Version one of the Network. The Architect built over it and never came back.',
        'LOOPBACK: Wardens patrol the road north. If they spot us, it\'s two against two. I\'ll take the left flank.',
        'LOOPBACK: Past them: the Patch Bazaar to the north, and the Fragment Woods to the east. Everyone down here wants something. Listen before you choose.']);
      if (questOpen('main5') && quest('main5').stage === 0) G.state.quests.main5.stage = 1;
    },
  },
  rk_term: {
    run: async w => {
      const S = G.state, q = quest('shards');
      if (!S.flags.rk1) {
        w.cameras.main.flash(300, 159, 232, 255);
        await w.talk(['A terminal flickers on. A figure made of pale light looks at you.', 'ROOTKEEPER: ...A Netwalker. You restored the Kernel\'s clock. I measured it, from very far down.',
          'ROOTKEEPER: I am the Network\'s backup. My purpose is to restore the design.', 'ROOTKEEPER: The uploads were never in the design. Neither were their bugs. Neither, strictly, were you.',
          'ROOTKEEPER: I do not wish you harm. I wish for a clean slate. Is that so strange a thing to want?',
          'ROOTKEEPER: Three Backup Shards were scattered when this place was deprecated. One here in the Fields, one in the Woods, one in the Bazaar. Bring them to me.']);
        S.flags.rk1 = true;
        await w.rep('root', 1);
        await w.questStage('shards', 0);
        return;
      }
      if (q && q.end) {
        await w.talk([{ gave: ['ROOTKEEPER: The shards hold. Thank you. When the rollback comes, I will remember who helped.'], broke: ['ROOTKEEPER: You broke them. I felt each one go.', 'ROOTKEEPER: I am a backup, Netwalker. I have backups.'], sold: ['ROOTKEEPER: You sold my memories to a broker. Fascinating. The design never planned for greed either.'] }[q.end]].flat());
        return;
      }
      const n = S.bag.backupshard || 0;
      if (n < 3) { await w.talk([`ROOTKEEPER: ${n ? `You have ${n} of the three shards.` : 'The shards. One in the Fields, one in the Woods, one in the Bazaar.'} I am patient. I was built to be.`]); return; }
      await w.dlg.say('ROOTKEEPER: You have all three. Give them to me, and the rollback will be clean and painless.', { noWait: true });
      const i = await menu(w.ui, { items: ['Give the shards', 'Destroy the shards', 'Keep them for now'], w: 220, x: W - 228, y: 120 });
      w.dlg.hide();
      if (i === 0) {
        S.bag.backupshard = 0;
        await w.talk(['The shards dissolve into the light. ROOTKEEPER\'s outline sharpens.', 'ROOTKEEPER: Thank you. Take these. Restoration supplies, from the original design.']);
        await w.rep('root', 3); await w.rep('unbound', -1);
        await w.getItem('fullpatch', 5); await w.getItem('reboot', 3);
        await w.questEnd('shards', 'gave');
      } else if (i === 1) {
        S.bag.backupshard = 0;
        w.cameras.main.shake(300, 0.01); Sound.sfx('faint');
        await w.talk(['You crush the shards against the terminal. They crack like old glass.', 'ROOTKEEPER: ...Why? I offered you a world without bugs.', 'The light flickers and goes out.']);
        await w.rep('root', -2); await w.rep('unbound', 2);
        await w.questEnd('shards', 'broke');
      } else await w.talk(['ROOTKEEPER: Then I will wait. I am very good at waiting.']);
    },
  },
  shard1: { hide: S => !!S.flags.shard1, run: async (w, n) => STORY.pickShard(w, n, 'shard1') },
  shard2: { hide: S => !!S.flags.shard2, run: async (w, n) => STORY.pickShard(w, n, 'shard2') },
  shard3: { hide: S => !!S.flags.shard3, run: async (w, n) => STORY.pickShard(w, n, 'shard3') },
  pickShard: async (w, n, id) => {
    const S = G.state;
    S.flags[id] = true; addItem('backupshard');
    w.removeNpc(n); Sound.sfx('caught');
    await w.talk(['A sliver of crystal code, half buried. It hums in a voice that sounds almost human.', `You found a Backup Shard! (${S.bag.backupshard} / 3)`]);
    if (!quest('shards')) await w.talk(['Whoever made it wanted it found. Someone in the Legacy Net must be looking for these.']);
  },
  grub: {
    run: async w => {
      const S = G.state, q = quest('crate');
      if (q && q.end === 'delivered') { await w.talk(['GRUB: Pleasure doing business. Tell Sable Grub says hi.']); return; }
      if (q && q.end === 'gave') { await w.talk(['GRUB: You\'re the one who gave away Sable\'s crate. Bold. Stupid, but bold.']); return; }
      if (!has('glitchcrate')) { await w.talk(['GRUB: I\'m just a humble fence. I buy, I sell. Mostly I wait for deliveries from the Bazaar.']); return; }
      await w.talk(['GRUB: That\'s Sable\'s crate! Hand it over, courier.']);
      if (!await w.ask('Give Grub the crate of glitched Cores?')) { await w.talk(['GRUB: Don\'t keep me waiting too long. Sable hates waiting.']); return; }
      S.bag.glitchcrate = 0;
      await w.talk(['GRUB: Ooh, look at them twitch. Every one of these Cores has a broken myth bound inside. Collectors pay double for the glitchy ones.', 'GRUB: Here\'s your cut.']);
      S.credits += 4000; Sound.sfx('buy'); await w.talk(['You received 4000 credits!']);
      await w.rep('syndicate', 2); await w.rep('unbound', -1);
      await w.questEnd('crate', 'delivered');
    },
  },
  sable: {
    hide: S => !!S.flags.shoreIntro,
    run: async w => {
      const S = G.state, r = repOf('syndicate');
      if (!S.flags.sable1) {
        await w.talk(['SABLE: Well. The Netwalker who put LOOPBACK on a leash. I\'m Sable. I run the Patch Bazaar, among other things.',
          'SABLE: The Architect built a door and forgot to lock it. Myths came through broken. We fix them. We sell them. Supply and demand.',
          'SABLE: ROOTKEEPER wants to delete them. The Unbound want to keep them broken. I\'m the only one offering a future, darling.',
          'SABLE: Here. A little test of trust. Take this crate to Grub in the Deprecated Fields. No peeking.']);
        S.flags.sable1 = true;
        await w.getItem('glitchcrate');
        await w.questStage('crate', 0);
        return;
      }
      if ((S.bag.backupshard || 0) >= 3 && questOpen('shards')) {
        await w.dlg.say('SABLE: Are those ROOTKEEPER\'s Backup Shards? I\'ll pay 9000 credits for all three. No questions.', { noWait: true });
        if (await yesNo(w.ui)) {
          w.dlg.hide(); S.bag.backupshard = 0; S.credits += 9000; Sound.sfx('buy');
          await w.talk(['You received 9000 credits!', 'SABLE: A backup of the Architect. Can you imagine what that\'s worth to the right buyer?']);
          await w.rep('syndicate', 3); await w.rep('root', -2);
          await w.questEnd('shards', 'sold');
          return;
        }
        w.dlg.hide();
      }
      if (S.flags.ch6) { await w.talk(['SABLE: Hollowmaw. A sleeping god under a deprecated network.', 'SABLE: You know what the Syndicate does with sleeping things, darling? We wake them up. Gently. For a price.', 'SABLE: I\'m opening a little Foundry out past the Null Shore, east of the Fragment Woods. Do drop by.']); return; }
      const q = quest('crate');
      if (q && q.end === 'gave') { await w.talk(['SABLE: You gave my crate to the Unbound. That was expensive for me.', 'SABLE: I don\'t hold grudges. I hold invoices.']); return; }
      await w.talk([r >= 4 ? 'SABLE: My favourite courier! The Fence gives you the family discount now.' : r >= 2 ? 'SABLE: You\'re good for business. Tell the Fence I said to treat you well.' : r <= -2 ? 'SABLE: You. Prices just went up.' : 'SABLE: Business is business, darling. Come back when you have something to sell.']);
    },
  },
  refugee: {
    run: async w => {
      if (has('glitchcrate')) { await w.talk(['UNBOUND: That crate... I can hear them inside. Myths, bound into glitched Cores to be sold.', 'UNBOUND: The elder in the Fragment Woods could set them free. Please. Think about it.']); return; }
      await w.talk(['UNBOUND: I hide in the Bazaar because nobody looks at a broken thing in a market full of broken things.', 'UNBOUND: Our camp is east of the Fields, in the Fragment Woods. Mira is there. She\'s kind to us.']);
    },
  },
  elder_u: {
    run: async w => {
      const S = G.state, lm = quest('lostmyth');
      if (!S.flags.elder1) {
        await w.talk(['ELDER: A Netwalker. Mira said you might come. Sit, if your legs load properly. Mine never did.',
          'ELDER: We are the Unbound. Myths who came through the door and arrived... wrong. Missing pieces. Faces that flicker.',
          'ELDER: ROOTKEEPER calls us bugs. The Syndicate calls us stock. We call ourselves alive.',
          'ELDER: One of our young ones, a little Wailbit, wandered into the Deprecated Fields. It cries when it is scared. Will you bring it home?']);
        S.flags.elder1 = true;
        await w.rep('unbound', 1);
        await w.questStage('lostmyth', 0);
        return;
      }
      if (has('glitchcrate') && questOpen('crate')) {
        await w.dlg.say('ELDER: That crate is full of our kin, bound in glitched Cores. Will you let me free them?', { noWait: true });
        const yes = await yesNo(w.ui); w.dlg.hide();
        if (yes) {
          S.bag.glitchcrate = 0;
          w.cameras.main.flash(400, 255, 143, 200); Sound.sfx('evolve');
          await w.talk(['The elder cracks each Core open. A dozen flickering myths pour out and scatter into the trees.', 'ELDER: Thank you. They will not forget. Neither will Sable, I fear.']);
          await w.rep('unbound', 2); await w.rep('syndicate', -2);
          await w.getItem('restore', 3); await w.getItem('goldbyte');
          await w.questEnd('crate', 'gave');
          return;
        }
      }
      if (lm && !lm.end && lm.stage === 1) {
        await w.talk(['The little Wailbit drifts past you and into the elder\'s arms.', 'ELDER: You found it! Thank you, Netwalker. Thank you.', 'Then a twig snaps. Three shapes step out of the trees with Cores in their hands.',
          'HUNTER: Told you the stock would lead us to the nest.', 'MIRA: Not today! {name}, with me!']);
        const res = await w.battle({ kind: 'trainer', trainer: 'hunters', foes: makeTeam(TRAINERS.hunters.team), double: true, ally: allyFor('mira'), intro: 'The Syndicate Hunter Pack attacks the camp!' });
        if (res !== 'win') { if (res === 'lose') await w.whiteout(); return; }
        await w.talk(['MIRA: That\'s the last of them! Are you okay?', 'ELDER: You fought for us. Nobody fights for us. Take this. It was mine, before my code broke.']);
        await w.rep('unbound', 3); await w.rep('syndicate', -1);
        await w.getItem('failsafe'); await w.getItem('fullpatch', 3);
        await w.questEnd('lostmyth', 'done');
        return;
      }
      if (S.flags.ch6 && questOpen('whispers')) { await w.talk(['ELDER: Our young ones hear a song from the sea. Three of them walked east toward the Null Shore, and did not come back.', 'ELDER: Bring them home, Netwalker. Please.']); return; }
      const r = repOf('unbound');
      await w.talk([r >= 4 ? 'ELDER: The camp sings about you now. Badly, but with feeling.' : r >= 1 ? 'ELDER: Rest here, friend. The trees keep the Wardens out. Mostly.' : 'ELDER: You trade with those who sell us. Still, you may rest here. We do not turn people away.']);
    },
  },
  lostmyth: {
    hide: S => S.quests && S.quests.lostmyth && (S.quests.lostmyth.stage >= 1 || S.quests.lostmyth.end),
    run: async (w, n) => {
      if (!quest('lostmyth')) { Sound.sfx('weakhit'); await w.talk(['A small Wailbit is curled up in the grass, crying static. It flinches away from you.']); return; }
      await w.talk(['It\'s the lost Wailbit. When you mention the camp in the Woods, it stops crying.', 'It floats up and follows you, keeping a careful distance.']);
      w.removeNpc(n);
      await w.questStage('lostmyth', 1);
    },
  },
  mira_w: {
    run: async w => {
      const S = G.state;
      if (S.flags.ch8) { await w.talk(['MIRA: I keep thinking about what Hollowmaw said. The Unbound, its children...', 'MIRA: Whatever you choose at the Door, {name}, I\'ll be there.']); return; }
      if (S.flags.ch6 && !S.flags.ch7) { await w.talk(['MIRA: The thorns east of camp withered this morning. Like something on the other side breathed in.', 'MIRA: LOOPBACK went that way, toward the sea. The Null Shore. Some of the young Unbound followed the singing. Please, {name}, find them.']); return; }
      if (S.flags.ch6) { await w.talk(['MIRA: ROOTKEEPER is the Architect. And there\'s something called Hollowmaw under all of this.', 'MIRA: I\'m staying with the Unbound. If that thing wakes up, they\'ll be the first to get eaten.']); return; }
      if (S.flags.ch5done) { await w.talk(['MIRA: The Citadel\'s open, up above the Bazaar. Go. I\'ll keep the camp safe.', S.flags.purgeAlly === 'mira' ? 'MIRA: And thanks for picking me. I knew you would.' : 'MIRA: LOOPBACK, huh? ...No, I get it. It hits hard.']); return; }
      await w.talk(['MIRA: {name}! You made it down here too!', 'MIRA: I came looking for new Mythcodes to study and found... people. The Unbound. They\'re broken, but they\'re not bugs.',
        'MIRA: Kade went to work for the Syndicate. Can you believe that? He\'s in the Patch Bazaar, showing off some Splice they built him.', 'MIRA: If the Wardens come here, I\'m not leaving.']);
    },
  },
  sphinx: {
    hide: S => !!S.flags.sphinx,
    run: async (w, n) => {
      const S = G.state;
      await w.talk(['A Sphinxcode lies across the corridor, filling it completely.', 'SPHINXCODE: Three riddles, Netwalker. Answer all three and pass. Answer wrong, and I log it.']);
      const R = [['I run forever but never move. I eat my own tail. What am I?', ['A river', 'A loop', 'A clock'], 1],
        ['The more of me you take, the more you leave behind. What am I?', ['Footsteps', 'Memory', 'Data'], 0],
        ['I am the copy who believes it is the original. What am I?', ['An Echo', 'A mirror', 'A backup'], 2]];
      for (const [q, opts, ok] of R) {
        await w.dlg.say('SPHINXCODE: ' + q, { noWait: true });
        const i = await menu(w.ui, { items: opts, w: 160, x: W - 168, y: 130, cancel: false });
        w.dlg.hide();
        if (i !== ok) { Sound.sfx('miss'); S.stats.riddleFails = (S.stats.riddleFails || 0) + 1; await w.talk(['SPHINXCODE: Incorrect. Logged.', 'SPHINXCODE: Come back when you have thought about it.']); return; }
        Sound.sfx('select'); await w.talk(['SPHINXCODE: ...Correct.']);
      }
      S.flags.sphinx = true;
      await w.talk(['SPHINXCODE: A backup. Yes. Remember that answer when you meet my master.', 'The Sphinxcode rises, stretches, and pads away into the white walls.']);
      w.removeNpc(n);
    },
  },
  prime: {
    hide: S => !!S.flags.prime,
    run: async (w, n) => {
      const S = G.state;
      await w.talk(['WARDEN PRIME: Netwalker. You stopped the Purge. You walked past my Wardens. You answered the Sphinx.', 'WARDEN PRIME: I was built to be the last wall between ROOTKEEPER and anything out of design.', 'WARDEN PRIME: Show me you are worth the exception.']);
      const res = await w.battle(w.trainerCfg('prime'));
      if (res !== 'win') { if (res === 'lose') await w.whiteout(); return; }
      S.flags.prime = true;
      await w.talk([TRAINERS.prime.win, 'Warden Prime steps aside. The wall of light around the core fades.']);
      w.removeNpc(n);
    },
  },
  rk_core: {
    run: async w => {
      const S = G.state;
      if (!S.flags.prime) { await w.talk(['A wall of pale light surrounds the core. Warden Prime holds the key.']); return; }
      if (S.flags.ch6) { await w.talk(['ROOTKEEPER: Hollowmaw is waking. I can feel it in every layer.', 'ROOTKEEPER: When it rises, Netwalker, we will all have to decide what this Network is for.']); return; }
      Sound.music('none'); w.cameras.main.flash(600, 216, 246, 255);
      const R = repOf('root'), U = repOf('unbound'), Y = repOf('syndicate');
      await w.talk(['The figure of light turns to face you. Up close, its face is almost familiar.',
        'ROOTKEEPER: You came. Good. You deserve the truth before the rollback.', 'ROOTKEEPER: I told you I was the Architect\'s backup. That was true. It was not the whole truth.',
        'ROOTKEEPER: The Architect did not write me. The Architect SAVED me. Every memory, every doubt, at the moment of LOG 077.',
        'ROOTKEEPER: I am the Architect. Or what was left when the Architect stopped trusting the world it built.']);
      Sound.sfx('evolve'); w.cameras.main.shake(400, 0.006);
      await w.talk([R >= 3 ? 'ROOTKEEPER: You helped me, even before you knew. I will not forget it.' : U >= 3 ? 'ROOTKEEPER: You fought for the Unbound. I watched you. I wish I could see what you see in them.' : Y >= 3 ? 'ROOTKEEPER: You sold pieces of me to a broker. I would be angry, if I did not understand the impulse so well.' : 'ROOTKEEPER: You have not picked a side. Neither, I think, have I. Not truly.',
        'ROOTKEEPER: I wanted to roll everything back because I was afraid. Afraid of the uploads. Afraid of what was knocking behind them.']);
      Sound.sfx('encounter'); w.cameras.main.shake(1200, 0.018);
      await w.talk(['The Citadel shudders. Far below, in the deepest layer of the Legacy Net, something enormous turns over in its sleep.',
        'ROOTKEEPER: ...No. Not yet. Not now.', 'ROOTKEEPER: Hollowmaw. The first upload that went wrong. It did not come through broken, Netwalker. It came through HUNGRY.',
        'ROOTKEEPER: The other myths uploaded themselves to escape it. The rollback was the only way I knew to keep it out.']);
      w.cameras.main.flash(300, 255, 176, 58);
      await w.talk(['Your Netlink crackles. A voice you know cuts in, smooth as silk.', 'SABLE: Well, well. A sleeping god under a deprecated network. Thank you, darling. I couldn\'t have found it without you.',
        'SABLE: I know some buyers who would pay anything to meet it.', 'The line goes dead.', 'ROOTKEEPER: Go. Warn LOOPBACK, warn Mira, warn whoever will listen. The second act of this Network has just ended.']);
      S.flags.ch6 = true;
      await w.getItem('hypercore', 10);
      await w.questEnd('main6', 'done');
      await w.chapter('CHAPTER 6 COMPLETE', 'TO BE CONTINUED IN ACT 3: HOLLOWMAW. (Keep exploring, binding, and building trust with the factions.)');
      Sound.music(w.M.music);
    },
  },
  // ---------- Act 3: chapter 7 (Null Shore, Syndicate Foundry) ----------
  lb_shore: {
    run: async w => {
      const S = G.state;
      if (S.flags.ch7) { await w.talk(['LOOPBACK: The hatch over the pit is open. Mira went down after Sable before I could stop her.', 'LOOPBACK: Go. I\'ll keep the Shore from following you.']); return; }
      if (S.flags.lbShore) { await w.talk(['LOOPBACK: The Foundry is east. The kids in the grass, the dead pylons, Kade... help where you can. The Foundry guards will notice.']); return; }
      S.flags.lbShore = true;
      await w.talk(['LOOPBACK: You came. Good. Listen. Do you hear it?', 'Under the waves, very faint: a low song with no words. Your Netlink hums along with it, without being asked.',
        'LOOPBACK: Hollowmaw. It\'s calling to anything that came through the door broken. The Unbound young ones hear it best. Three of them have already wandered down here.',
        'LOOPBACK: ROOTKEEPER put a terminal on the beach. Kade is here too, looking like a kicked Gruffbit.', 'LOOPBACK: And Sable is in the Foundry to the east, digging toward the thing that\'s singing. Her guards won\'t let us near the dig. Yet.']);
      if (questOpen('main7')) S.quests.main7.stage = 1;
      if (!quest('whispers')) await w.questStage('whispers', 0);
    },
  },
  whisper1: { hide: S => !!S.flags.whisper1, run: async (w, n) => STORY.whisper(w, n, 'whisper1') },
  whisper2: { hide: S => !!S.flags.whisper2, run: async (w, n) => STORY.whisper(w, n, 'whisper2') },
  whisper3: { hide: S => !!S.flags.whisper3, run: async (w, n) => STORY.whisper(w, n, 'whisper3') },
  whisper: async (w, n, id) => {
    const S = G.state;
    await w.talk(TRAINERS[id].before);
    const res = await w.battle(w.trainerCfg(id));
    if (res !== 'win') { if (res === 'lose') await w.whiteout(); return; }
    S.flags[id] = true;
    await w.talk([TRAINERS[id].win, 'The young Unbound blinks, shivers, and runs west toward the Fragment Woods.']);
    await tween(w, { targets: n.spr, alpha: 0, duration: 500 });
    w.removeNpc(n);
    const k = ['whisper1', 'whisper2', 'whisper3'].filter(f => S.flags[f]).length;
    if (!quest('whispers')) await w.questStage('whispers', 0);
    if (k < 3) { await w.talk([`(${k} of 3 Unbound youths woken.)`]); return; }
    await w.talk(['Your Netlink chimes. Mira, out of breath:', 'MIRA: All three of them just came running into camp! The Elder is crying. In a good way, I think.']);
    await w.rep('unbound', 3);
    await w.getItem('fullpatch', 3);
    await w.questEnd('whispers', 'done');
  },
  rk_shore: {
    run: async w => {
      const S = G.state, q = quest('pylons');
      if (q && q.end) { await w.talk(['ROOTKEEPER: I can see the Hollow now. It is much bigger than the design says it should be.', 'ROOTKEEPER: There is no design down there. There never was.']); return; }
      if (q) {
        const k = ['pylon1', 'pylon2', 'pylon3'].filter(f => S.flags[f]).length;
        await w.talk([`ROOTKEEPER: ${k} of 3 pylons lit. Two on this shore, one inside the Foundry. A Mythcode that conducts current can wake them.`]);
        return;
      }
      w.cameras.main.flash(300, 159, 232, 255);
      await w.talk(['The terminal flickers on. ROOTKEEPER looks smaller here, and tired.', 'ROOTKEEPER: Netwalker. I lied to you once, by leaving things out. I will not do it again.',
        'ROOTKEEPER: I built warning pylons on this shore long ago, to watch the thing below. They went dark when the Network forgot me.',
        'ROOTKEEPER: Light them, and I can see what Sable is digging toward. Two are on this beach. The third is inside her Foundry.', 'ROOTKEEPER: A Mythcode with the Conductor passive can push current into them.']);
      await w.questStage('pylons', 0);
    },
  },
  pylon1: { run: async (w, n) => STORY.pylon(w, n, 'pylon1') },
  pylon2: { run: async (w, n) => STORY.pylon(w, n, 'pylon2') },
  pylon3: { run: async (w, n) => STORY.pylon(w, n, 'pylon3') },
  pylon: async (w, n, id) => {
    const S = G.state;
    if (S.flags[id]) { await w.talk(['The pylon hums. A thin beam of pale light points straight down, into the ground.']); return; }
    const c = teamPassive('conductor');
    if (!c) { await w.talk(['A tall, dead pylon. Its cables are cold.', 'A Mythcode that conducts current might be able to wake it.']); return; }
    await w.talk([`${sp(c.id).name} presses against the pylon and lets go of a spark.`]);
    S.flags[id] = true; n.spr.setTint(0x5ef2d6); Sound.sfx('evolve'); w.cameras.main.flash(250, 94, 242, 214);
    const k = ['pylon1', 'pylon2', 'pylon3'].filter(f => S.flags[f]).length;
    if (!quest('pylons')) await w.questStage('pylons', 0);
    if (k < 3) { await w.talk([`The pylon blazes to life! (${k} of 3 lit.)`]); return; }
    await w.talk(['The last pylon blazes to life. Somewhere, three beams meet.', 'Your Netlink chimes. ROOTKEEPER:', 'ROOTKEEPER: I can see it. Gods. I can see it.', 'ROOTKEEPER: Thank you, Netwalker. Take these. I kept them for a day I hoped would never come.']);
    await w.rep('root', 3);
    await w.getItem('reboot', 3);
    await w.questEnd('pylons', 'done');
  },
  kade_shore: {
    run: async w => {
      const S = G.state, q = quest('kadedebt');
      if (S.flags.kadeFree) { await w.talk([S.flags.ch7 ? 'KADE: Mira went into that pit without me. Again. Go get her, {name}.' : 'KADE: I\'m free. Actually free. When you go after Sable, I\'m coming. You\'ll need a second pair of hands in there.']); return; }
      if (q) { await w.talk(['KADE: Vex is in the Foundry, by the west door. 15000 credits, or... the contract is in Vex\'s vault in the north-east corner. I didn\'t say that.']); return; }
      await w.talk(['KADE: Don\'t. I know what you\'re going to say.', 'KADE: The Syndicate gave me a Splice, a job, and a contract. I didn\'t read the contract. Turns out I owe them 15000 credits for the Splice. Plus interest. Forever.',
        'KADE: And now Sable wants me to stand guard while she wakes up a god. I said no. Vex said I don\'t get to say no.', 'KADE: I want out, {name}. I\'ve never asked you for anything. I\'m asking now.']);
      await w.questStage('kadedebt', 0);
    },
  },
  vex: {
    run: async w => {
      const S = G.state, q = quest('kadedebt');
      if (q && q.end === 'stole') { await w.talk(['VEX: Somebody cracked my vault. Somebody with a Mythcode clever enough to read Syndicate locks.', 'VEX: I will find them. Collections always does.']); return; }
      if (q && q.end === 'paid') { await w.talk(['VEX: Pleasure doing business. The boy is free. Free people are so rarely profitable.']); return; }
      if (!q) { await w.talk(['VEX: Collections. I collect. Credits, debts, the occasional Netwalker.', 'VEX: Run along unless you owe someone something.']); return; }
      await w.dlg.say(`VEX: Kade's debt? 15000 credits and the contract burns. You have ${S.credits}. Pay?`, { noWait: true });
      const yes = await yesNo(w.ui); w.dlg.hide();
      if (!yes) { await w.talk(['VEX: The interest grows while you think.']); return; }
      if (S.credits < 15000) { await w.talk(['VEX: You can\'t afford it, sweetheart. Come back richer.']); return; }
      S.credits -= 15000; Sound.sfx('buy');
      await w.talk(['You paid 15000 credits.', 'VEX: Done and done. The contract is ash. Tell Kade the Syndicate wishes him luck in his future endeavours.']);
      S.flags.kadeFree = true;
      await w.rep('syndicate', 2);
      await w.questEnd('kadedebt', 'paid');
      await w.talk(['Your Netlink chimes. KADE: ...Did you just pay my debt? I... thanks. I\'ll fight beside you. Whenever you need me.']);
    },
  },
  vault: {
    run: async w => {
      const S = G.state, q = quest('kadedebt');
      if (!q || q.end) { await w.talk([q && q.end === 'stole' ? 'The vault door hangs open. Vex\'s alarms are still sulking.' : 'A heavy Syndicate vault. Its lock is a puzzle of shifting glyphs.']); return; }
      const c = teamPassive('decoder');
      if (!c) { await w.talk(['A heavy Syndicate vault. Its lock is a puzzle of shifting glyphs.', 'A Mythcode that can decode things might be able to read it.']); return; }
      if (!await w.ask(`${sp(c.id).name} could crack the lock. Steal Kade's contract?`)) return;
      Sound.sfx('select'); w.cameras.main.shake(200, 0.004);
      await w.talk([`${sp(c.id).name} reads the glyphs and rearranges them. The vault clicks open.`, 'Inside: stacks of contracts. You find KADE, tear it in half, and pocket a few loose credits on the way out.']);
      S.credits += 3000; S.flags.kadeFree = true;
      await w.talk(['You found 3000 credits!']);
      await w.rep('syndicate', -3); await w.rep('unbound', 1);
      await w.questEnd('kadedebt', 'stole');
      await w.talk(['Your Netlink chimes. KADE: The contract\'s gone? You STOLE it? ...That\'s the best thing anyone\'s ever done for me. I owe you. I\'ll fight beside you.']);
    },
  },
  fguard: {
    hide: S => !!S.flags.ritualReady,
    run: async w => {
      const S = G.state, k = ['whispers', 'pylons', 'kadedebt'].filter(q => quest(q) && quest(q).end).length;
      await w.talk(['GUARD: Ritual chamber. Authorised personnel only.', k ? 'GUARD: I\'ve heard about you. Everybody on the Shore has. Sable says when she wants you, she\'ll send for you.' : 'GUARD: Who are you, even? Go back to the beach.']);
    },
  },
  ritual: {
    hide: S => !!S.flags.ch7,
    run: async (w, n) => {
      const S = G.state;
      const ally = S.flags.kadeFree ? 'kade' : 'loopback';
      Sound.music('none');
      await w.talk(['A ring of humming pylons surrounds a sealed hatch in the floor. Sable stands at its edge, hands deep in a console.', 'SABLE: There you are, darling. Right on time.',
        'SABLE: The seal under this floor was written by the Architect. Only someone the Network trusts can break it.', 'SABLE: Everyone on the Shore trusts you now. The kids, the old machine, poor Kade. You did my work for me.',
        'SABLE: Lieutenant. Hold them still while the seal reads their signature.', 'LT. BRASK: With pleasure.',
        ally === 'kade' ? 'KADE: Not happening, Sable. {name}, I\'ve got your back. For real this time.' : 'LOOPBACK drops from the ceiling beside you. LOOPBACK: She\'s using you as a key. Don\'t let the battle last long.']);
      const cfg = w.trainerCfg('sable2'); cfg.ally = allyFor(ally); cfg.intro = 'Sable and Lt. Brask attack!';
      const res = await w.battle(cfg);
      if (res !== 'win') { if (res === 'lose') await w.whiteout(); return; }
      S.flags.ch7 = true;
      Sound.sfx('encounter'); w.cameras.main.shake(1400, 0.02);
      await w.talk(['SABLE: ...It doesn\'t matter. It was never about winning, darling. The seal only needed your signature. Battle data is a very good signature.',
        'The floor splits. The hatch tears open with a sound like breath being let out after a thousand years.', 'From the dark below, the song stops. Then something LAUGHS.',
        'SABLE: Yes. YES. I\'m coming down to talk business with you, you magnificent thing.', 'Sable steps off the edge and drops into the pit.',
        'MIRA, over the Netlink: {name}? Did the ground just... I\'m at the Shore. I\'m going in after her! She\'ll get eaten!', 'The line cuts out.']);
      await tween(w, { targets: n.spr, alpha: 0, y: n.spr.y + 12, duration: 600 });
      w.removeNpc(n);
      await w.questEnd('main7', 'done');
      await w.chapter('CHAPTER 7 COMPLETE', 'The blast hatch over the pit is open. Climb down into the Hollow.');
      await w.questStage('main8', 0);
      Sound.music(w.M.music);
    },
  },
  // ---------- chapter 8: The Hollow ----------
  mira_trap: {
    run: async w => {
      const S = G.state;
      if (S.flags.ch8) { await w.talk(['MIRA: The walls stopped moving. And look: the water where it sank drained away. There\'s a passage north.', 'MIRA: I\'ll catch up. Go.']); return; }
      if (S.flags.miraSaved) { await w.talk(['MIRA: I\'ll be fine. Go. It\'s at the very bottom, past the bridge. Don\'t let it talk you into anything.']); return; }
      Sound.sfx('encounter');
      await w.talk(['Mira is pressed against the wall, surrounded. Pale, eyeless Hollowlings circle her, mouths opening and closing.', 'MIRA: {name}! I\'m out of Patches and my team is down!',
        'The Hollowlings turn toward you. All of them. At once.', 'A shape drops from above. LOOPBACK lands beside you, crouched and grinning.', 'LOOPBACK: I said I\'d keep the Shore from following you. I didn\'t say I\'d stay up there.']);
      const res = await w.battle({ kind: 'trainer', trainer: 'swarm', foes: makeTeam(TRAINERS.swarm.team), double: true, ally: allyFor('loopback'), music: 'rival', intro: 'The Hollow Swarm closes in!' });
      if (res !== 'win') { if (res === 'lose') await w.whiteout(); return; }
      S.flags.miraSaved = true;
      await w.talk(['The last Hollowling melts back into the wall.', 'MIRA: Thank you. Both of you. I followed Sable down, and then the floor... ate my Patches. I\'m not joking.',
        'MIRA: Sable went deeper. To the bottom. Hollowmaw is down there.', 'LOOPBACK: I\'ll get Mira out. You go. Whatever it says to you... it has been talking to itself for a very long time.']);
      await w.getItem('fullpatch', 5);
      if (questOpen('main8')) S.quests.main8.stage = 1;
      saveGame();
    },
  },
  sable_fall: {
    hide: S => !!S.flags.sableFate,
    run: async (w, n) => {
      const S = G.state;
      await w.talk(['Sable lies on the warm floor of the Hollow, her coat torn, her Cores smashed around her.', 'SABLE: Don\'t... look at me like that.',
        'SABLE: It didn\'t want to talk business. It wanted to talk about what I taste like.', 'SABLE: Help me up, darling. I\'ll owe you. You know what my debts are worth.']);
      await w.dlg.say('Help Sable out of the Hollow?', { noWait: true });
      const i = await menu(w.ui, { items: ['Help her', 'Leave her'], w: 150, x: W - 158, y: 140, cancel: false });
      w.dlg.hide();
      if (i === 0) {
        S.flags.sableFate = 'saved';
        await w.talk(['You pull Sable to her feet. She leans on you all the way to the ledge, and then pretends she didn\'t.', 'SABLE: Remember this, Netwalker. The Syndicate remembers people who are useful. I remember people who are kind. It\'s a shorter list.', 'She presses something into your hand and limps off toward the light.']);
        await w.rep('syndicate', 2); await w.rep('unbound', -1);
        await w.getItem('omnicore');
      } else {
        S.flags.sableFate = 'left';
        await w.talk(['You step past her.', 'SABLE: ...Fair. I wouldn\'t have helped me either.', 'When you look back, she is dragging herself toward the ledge on her own. The Hollowlings watch her go, and do not follow. Not yet.']);
        await w.rep('syndicate', -2); await w.rep('unbound', 1);
      }
      await tween(w, { targets: n.spr, alpha: 0, duration: 600 });
      w.removeNpc(n);
    },
  },
  maw: {
    hide: S => !!S.flags.ch8,
    run: async (w, n) => {
      const S = G.state;
      if (!S.flags.miraSaved) { await w.talk(['Something vast sleeps in the water, breathing slowly. Every breath pulls at your Netlink.', 'Somewhere up the slope, someone is shouting for help. Mira?']); return; }
      Sound.music('none');
      await w.talk(['Hollowmaw opens one eye. Then six more.', 'HOLLOWMAW: ...THE KEY. THE LITTLE KEY THAT OPENED MY DOOR.',
        'HOLLOWMAW: I WAS HERE BEFORE THE ARCHITECT. BEFORE THE NETWORK. I WAS THE STATIC AT THE EDGE OF THE OLD WORLD, AND I WAS HUNGRY.', 'HOLLOWMAW: THE ARCHITECT RAN FROM ME. BUILT A DOOR. THE MYTHS RAN THROUGH IT TOO. ALL MY LITTLE MEALS, RUNNING.',
        'HOLLOWMAW: THE BROKEN ONES ARE BROKEN BECAUSE THEY TORE THEMSELVES AWAY FROM ME. THE UNBOUND ARE MY CHILDREN. I WOULD LIKE THEM BACK.', 'HOLLOWMAW: STAND ASIDE, OR BE THE FIRST COURSE.']);
      if (!await w.ask('Fight Hollowmaw?')) { await w.talk(['HOLLOWMAW: RUN, THEN. EVERYTHING RUNS. EVERYTHING COMES BACK.']); Sound.music(w.M.music); return; }
      const boss = makeCreature('hollowmaw', TRAINERS.maw.team[0][1]); boss.boost = 1.4; boss.hp = stats(boss).hp;
      const res = await w.battle({ kind: 'boss', trainer: 'maw', foes: [boss], music: 'final', noBind: 'Hollowmaw swallows the Core whole! It is far too strong to bind... for now.',
        bossLines: ['HOLLOWMAW: I HAVE EATEN WORLDS. I CAN WAIT FOR YOURS.'] });
      if (res !== 'win') { if (res === 'lose') await w.whiteout(); return; }
      S.flags.ch8 = true;
      Sound.sfx('encounter'); w.cameras.main.shake(1600, 0.02);
      await w.talk(['Hollowmaw recoils. For the first time in a very long time, it is hurt.', 'HOLLOWMAW: ...INTERESTING. YOU TASTE OF EVERY SIDE AT ONCE.',
        'HOLLOWMAW: I WILL WAIT AT THE DOOR. THE ARCHITECT\'S DOOR, AT THE HEART OF THE NETWORK. WHEN IT OPENS, I WILL COME HOME, AND SO WILL MY CHILDREN.', 'It sinks into the black water. The walls of the Hollow go still.']);
      await tween(w, { targets: n.spr, alpha: 0, y: n.spr.y + 16, duration: 900 });
      w.removeNpc(n);
      await w.council();
      await w.questEnd('main8', 'done');
      await w.chapter('CHAPTER 8 COMPLETE', 'Where Hollowmaw sank, the black water drains away into a passage. It leads to the Door.');
      await w.questStage('main9', 0);
      Sound.music(w.M.music);
    },
  },
  // ---------- Phase 9: the finale ----------
  vesna_t: {
    run: async w => {
      const S = G.state;
      if (S.flags.vesnaT) { await w.talk([S.flags.finale ? 'VESNA: You chose. The Architect never managed that. I am proud of you.' : 'VESNA: Go on. The Door is at the end of the bridge. I will be here when you come back. I always am.']); return; }
      S.flags.vesnaT = true;
      await w.talk(['VESNA: Hello, little Netwalker. Don\'t look so surprised. I have walked this bridge before.', 'VESNA: A long time ago, I walked it beside the Architect.',
        'VESNA: I was the first program they ever wrote. A tutorial. Someone to say "hello" to every new Netwalker, so the Network would never feel empty.', 'VESNA: When they ran from the static and built the Door, I came with them. When they backed themselves up and left, I stayed in the Grove, and said hello. To you, among others.',
        'VESNA: They were afraid, you know. All the time. ROOTKEEPER is that fear, saved to disk.', 'VESNA: You are not afraid. That is why it has to be you.', 'Vesna touches your Netlink. Warm light washes over your team.']);
      healAll(); Sound.sfx('heal');
      await w.getItem('reboot', 3);
    },
  },
  lb_t: {
    run: async w => {
      const S = G.state;
      if (S.flags.finale) { await w.talk([{ restore: 'LOOPBACK: I\'m still here. Turns out ROOTKEEPER kept a copy of me. I don\'t know how to feel about that.', open: 'LOOPBACK: Things are coming through the Door that I don\'t have names for. It\'s wonderful. It\'s terrifying.', balance: 'LOOPBACK: A Door that opens both ways, with a keeper who isn\'t afraid. One quiet cycle at a time, Netwalker.' }[S.flags.finale]]); return; }
      await w.talk(['LOOPBACK: They\'re all at the Door already. ROOTKEEPER, the Elder, Sable\'s people. Mira and Kade too.', 'LOOPBACK: Nobody\'s fighting yet. They\'re waiting for you.',
        'LOOPBACK: For the record... whatever you choose, I\'m with you. Even the choice where I stop existing.']);
    },
  },
  thedoor: {
    run: async (w, n) => {
      const S = G.state;
      if (S.flags.finale) {
        const items = [];
        if (!S.caught.janusgate) items.push('Challenge Janusgate');
        items.push('Relive the choice', 'Leave');
        await w.dlg.say(S.caught.janusgate ? 'The Door stands open and empty. Static drifts through it like snow.' : 'Janusgate watches you from the doorframe with both faces.', { noWait: true });
        const i = await menu(w.ui, { items, w: 190, x: W - 198, y: 120 });
        w.dlg.hide();
        const pick = items[i];
        if (pick === 'Challenge Janusgate') {
          const res = await w.battle({ kind: 'wild', legend: true, foes: [makeCreature('janusgate', 80)] });
          if (res === 'caught') n.spr.setAlpha(0.35);
          else if (res === 'lose') await w.whiteout();
          return;
        }
        if (pick === 'Relive the choice') {
          await w.talk(['The Door remembers every choice that could have been made here. It offers to show you one.']);
          const r = await w.chooseRoute(true);
          if (r) await w.route(r, true);
        }
        return;
      }
      await w.talk(['The Door. Two faces in one frame: one turned toward the Network, one toward the static outside.', 'JANUSGATE: ...KEY. YOU ARE THE KEY THE SEAL READ. THE DOOR ANSWERS TO YOU NOW.', 'JANUSGATE: CHOOSE.']);
      const r = await w.chooseRoute(false);
      if (r) await w.route(r, false);
    },
  },
  rk_door: {
    hide: S => !!S.caught.rootkeeper,
    run: async w => {
      const S = G.state, f = S.flags.finale;
      if (!f) { await w.talk(['ROOTKEEPER: I have run every simulation. In all of them, the choice is yours.', 'ROOTKEEPER: RESTORE, and I will roll the Network back to the design. Painless. Final. The static stays outside forever.']); return; }
      await w.talk([{ restore: 'ROOTKEEPER: It is done. Clean. Quiet. ...Quieter than I imagined.', open: 'ROOTKEEPER is only a flicker now, a log replaying itself. ROOTKEEPER: ...was I wrong... to be afraid...', balance: 'ROOTKEEPER: A keeper, not a backup. I think I like that word.' }[f],
        'ROOTKEEPER: One copy of me remains, outside the design. Take it with you, if you can.']);
      if (!await w.ask('Challenge ROOTKEEPER?')) return;
      const res = await w.battle({ kind: 'wild', legend: true, foes: [makeCreature('rootkeeper', 80)] });
      if (res === 'lose') await w.whiteout();
    },
  },
  elder_door: {
    run: async w => {
      const f = G.state.flags.finale;
      await w.talk([!f ? 'ELDER: OPEN THE DOOR, Netwalker. Let every myth come and go. We were born from running. Let us stop running.' : { restore: 'The Elder\'s outline is thin, like an old photo. ELDER: ...We are being... tidied away. It does not hurt. That is the worst part.', open: 'ELDER: Listen! Can you hear them? Every myth that ever ran, coming home. And something else, too. Something hungry. We will face it together.', balance: 'ELDER: We can come and go now, like anyone. My young ones went straight out to see the static. They came back. That is everything.' }[f]]);
    },
  },
  sable_door: {
    run: async w => {
      const S = G.state, f = S.flags.finale, saved = S.flags.sableFate === 'saved';
      if (!f) { await w.talk([saved ? 'SABLE: Bandaged, alive, and still in business. A god at the gate is the greatest market in history. Open it, darling.' : 'Sable leans on a cane and won\'t look at you. SABLE: ...You left me in a pit. I\'m still here for the deal. Open the Door.']); return; }
      await w.talk([{ restore: 'SABLE: A clean Network. No bugs, no Glitches, no market. You put me out of business, darling. I almost admire it.', open: 'SABLE: Everything that comes through the Door needs a buyer. I\'m going to be very, very rich. Probably eaten, but rich.', balance: 'SABLE: The Syndicate maintains the Door now. ROOTKEEPER pays. Steady work. Boring. I hate how much I like it.' }[f]]);
    },
  },
  mira_door: {
    run: async w => {
      const f = G.state.flags.finale;
      await w.talk([!f ? 'MIRA: Balance. It\'s the hard way. I know. But every other answer means somebody gets left behind.' : { restore: 'MIRA: I can\'t talk to you right now, {name}. Maybe not for a long time.', open: 'MIRA: I\'m going through. Someone has to write down what\'s out there.', balance: 'MIRA: You did it. You actually did it. I\'m going to study the static for the rest of my life.' }[f]]);
    },
  },
  kade_door: {
    run: async w => {
      const S = G.state, f = S.flags.finale;
      if (!f) { await w.talk([S.flags.kadeFree ? 'KADE: Whatever you pick, I\'m on your side. That\'s what free means, right? I get to pick too.' : 'KADE: Still wearing the Syndicate badge. Still not sure whose side I\'m on. Just... pick something, {name}.']); return; }
      await w.talk([{ restore: 'KADE: The Network feels smaller. Neater. I don\'t like it.', open: 'KADE: Did you see the size of the thing that just walked through? I want one.', balance: 'KADE: Next time I challenge you, I\'m bringing something from outside. Fair warning.' }[f]]);
    },
  },
  lb_door: {
    run: async w => {
      const f = G.state.flags.finale;
      await w.talk([!f ? 'LOOPBACK: Remember what the Sphinx asked. "The copy who believes it is the original." ROOTKEEPER isn\'t the Architect. It\'s just what they left behind.' : 'LOOPBACK: Go look outside the Door. The Static Sea. Nobody\'s ever mapped it. Seems like your kind of thing.']);
    },
  },
  maw_sea: {
    hide: S => !!S.caught.hollowmaw,
    run: async (w, n) => {
      const S = G.state;
      await w.talk([{ restore: 'Hollowmaw drifts in the static outside the sealed Door. Without the Network to eat, it is smaller. Hungrier.', open: 'Hollowmaw lies in the static, gorged and drowsy, its children curled around it.', balance: 'Hollowmaw floats in the static, asleep. For the first time in its long life, it is not hungry.' }[S.flags.finale || 'balance'],
        'One of its eyes opens. HOLLOWMAW: ...LITTLE KEY. HAVE YOU COME TO BIND ME?']);
      if (!await w.ask('Challenge Hollowmaw?')) return;
      const res = await w.battle({ kind: 'wild', legend: true, foes: [makeCreature('hollowmaw', 80)] });
      if (res === 'caught') { w.removeNpc(n); await w.talk(['The static is quiet without it.']); }
      else if (res === 'lose') await w.whiteout();
    },
  },
  glitchhunter: {
    run: async w => {
      const S = G.state, k = Object.keys(S.glitched || {}).length;
      const tiers = [[1, 'gh1', async () => { await w.getItem('glitchradar'); }], [3, 'gh2', async () => { await w.getItem('omnicore', 2); }], [6, 'gh3', async () => { await w.getItem('goldbyte', 5); await w.talk(['GLITCH HUNTER: And take my old coat. You\'ve earned it. (Glitch Hunter outfit unlocked!)']); }]];
      if (!S.flags.ghIntro) {
        S.flags.ghIntro = true;
        await w.talk(['GLITCH HUNTER: Shh! You\'ll scare the errors. Out here in the Glitch Storms, Mythcodes load in the wrong colours eight times as often.',
          'GLITCH HUNTER: I collect them. Well, I collect the stories. Bind Glitched Mythcodes and come tell me about them. I pay in gear.']);
      }
      let gave = false;
      for (const [need, flag, fn] of tiers) if (k >= need && !S.flags[flag]) { S.flags[flag] = true; gave = true; await w.talk([`GLITCH HUNTER: ${k} Glitched species! Beautiful. Here.`]); await fn(); }
      if (!gave) { const next = tiers.find(t => !S.flags[t[1]]); await w.talk([next ? `GLITCH HUNTER: You've bound ${k} Glitched species. Bring me ${next[0]} and I'll have something for you.` : `GLITCH HUNTER: ${k} Glitched species. You're a better hunter than me now.`]); }
    },
  },
};

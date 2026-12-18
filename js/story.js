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
  },
  async story(n) {
    const sc = STORY[n.def.id];
    if (!sc) return;
    if (n.def.look) this.faceNpc(n);
    await sc.run(this, n);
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
      if (S.flags.ch6) { await w.talk(['SABLE: Hollowmaw. A sleeping god under a deprecated network.', 'SABLE: You know what the Syndicate does with sleeping things, darling? We wake them up. Gently. For a price.']); return; }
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
};

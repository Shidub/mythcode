'use strict';
// ---------- Hidden side quests: optional chains that are easy to miss ----------
// Each one starts from an out-of-the-way NPC or object, shows up in the Quest Log once found,
// and ends with something you can't get anywhere else.
Object.assign(QUESTS, {
  ada: { name: 'Ada\'s Echo', faction: null, side: true,
    stages: ['A rusted Netlink in Circuit Grove plays a message from a Netwalker called Ada. She mentions "the marsh lights". Glitch Marsh, after dark?',
      'Ada\'s echo haunts the northeast reeds of Glitch Marsh at night. She wants to see a Lumoth leading your team, like her old partner.',
      'Ada\'s partner, Lantern, is still waiting in the Server Shrine, "in the cold room where the fans never stop". Find it.',
      'Lantern is following you. Bring it to Ada in Glitch Marsh, after dark.'],
    end: { done: 'Ada said goodbye. Lantern chose to stay with you.' } },
  swap: { name: 'The Swap Meet', faction: null, side: true,
    stages: ['Tinker in a Glitch City back alley needs a Prism Lens. Start by trading his Broken Radio to the scrapper in the Static Wastes.',
      'The scrapper traded you Desert Glass. The glassblower at Firewall Volcano can shape it, but only during a heat wave.',
      'You have a Prism Lens. Bring it back to Tinker in Glitch City.'],
    end: { done: 'Tinker\'s prism showed something no one had seen in years: Unicode.' } },
  stars: { name: 'The Stargazer', faction: null, side: true,
    stages: ['An old stargazer at the Cloud Peaks summit says three stars fall on snowy nights. Find them on the Peaks when it snows after dark.',
      'You have all three Star Fragments. The Star Cataloguer in the Sunken Archive\'s west reading room can read them.',
      'The Cataloguer decoded the stars. Tell the stargazer on the Cloud Peaks summit.'],
    end: { done: 'The stars were the Architect\'s first map. The stargazer gave you her Star Chart.' } },
  beta: { name: 'Beta Build', faction: null, side: true,
    stages: ['A sign in a dead end of the Deprecated Fields asks testers for the lost patch notes of Beta Build 0.3. One was taped to it. Find the other two.',
      'You have all three Patch Notes. "Testers report to the Citadel." Somewhere in the Rollback Citadel, someone is still waiting.'],
    end: { done: 'You beat the Beta Tester on the inverted type chart. Beta Build 0.3 finally shipped... to you.' } },
  ymir: { name: 'The First Myth', faction: null, side: true,
    stages: ['A mirror shard on the Null Shore showed you a giant asleep under the Network. A scrap keeper in the Syndicate Foundry hoards old chrome, and the Threshold sky is clearest at night. Find two more shards.',
      'You have three mirror shards. They all point to a still pool on the middle islet of the Static Sea.'],
    end: { done: 'You met the first Mythcode, Ymirror, the giant the Network was built from.' } },
});

const sideDone = id => !!(quest(id) && quest(id).end);
const sideAt = (id, st) => !!(quest(id) && !quest(id).end && quest(id).stage === st);
const lead = () => G.state.team.find(c => c.hp > 0);
const peaksStarsOut = S => isNight() && weatherOf('peaks') === 'snow';

Object.assign(STORY, {
  // ===== 1. Ada's Echo =====
  ada_link: {
    hide: S => !!quest('ada'),
    run: async (w, n) => {
      w.removeNpc(n);
      addItem('rustylink'); Sound.sfx('select');
      await w.talk(['Half buried in the moss: a Netlink, the old brick-shaped kind. Its screen flickers on.',
        '"...this is Netwalker Ada, first generation. If anyone finds this... my partner is still out by the marsh lights. Tell Lantern I\'m sorry I didn\'t come back..."',
        'The message loops. You received a Rusted Netlink.']);
      await w.questStage('ada', 0);
    },
  },
  ada_ghost: {
    hide: S => sideDone('ada') || !quest('ada') || !isNight(),
    run: async (w, n) => {
      const S = G.state, q = quest('ada');
      if (q.stage === 0) {
        await w.talk(['A Netwalker made of faint blue light is standing in the reeds, looking at the water.',
          'ADA: ...You can see me? Nobody can see me. Oh, you have my old Netlink.',
          'ADA: I\'ve been waiting so long I forgot what Lantern looks like. Lantern was a Lumoth. Then a Lunarray, all gold.',
          'ADA: Could you... show me one? A Lumoth, or a Lunarray, leading your team. Just so I can remember.']);
        await w.questStage('ada', 1);
      }
      if (quest('ada').stage === 1) {
        const c = lead();
        if (!c || !['lumoth', 'lunarray'].includes(c.id)) { await w.talk(['ADA: A Lumoth, leading your team. They glow at night, in Circuit Grove and here in the marsh.']); return; }
        await w.talk([`ADA: Oh... look at your ${sp(c.id).name}. That\'s exactly how Lantern used to flutter.`,
          'ADA: I remember now. The night the Network crashed, I told Lantern to hide in the Server Shrine, in the cold room where the fans never stop.',
          'ADA: I never came back for it. Would you go? Tell it it\'s safe now.']);
        await w.questStage('ada', 2);
        return;
      }
      if (q.stage === 2) { await w.talk(['ADA: The Server Shrine. The cold room where the fans never stop. Please.']); return; }
      if (q.stage === 3) {
        await w.talk(['The golden Lunarray behind you goes completely still. Then it flies straight into Ada\'s arms.',
          'ADA: Lantern! You waited. Twenty years, and you waited.',
          'ADA: ...I can\'t stay. I was only ever an echo, waiting for this.',
          'ADA: Lantern, go with this Netwalker. They came back for you, which is more than I managed.',
          'ADA: And take my Netlink, the one that works. Everything you learn, you\'ll learn faster with it.']);
        const c = makeCreature('lunarray', 22); c.var = 'lantern'; c.fr = 200;
        c.moves = ['oldlight', 'moonbeam', 'dreamveil', 'zap'];
        S.flags.sq_ada = true;
        await w.receive(c);
        await w.getItem('oldnetlink');
        if (S.bag.rustylink) S.bag.rustylink = 0;
        await w.talk(['Ada smiles, and the blue light drifts apart into the reeds like fireflies.']);
        w.removeNpc(n);
        await w.questEnd('ada', 'done');
      }
    },
  },
  ada_lantern: {
    hide: S => !sideAt('ada', 2),
    run: async (w, n) => {
      await w.talk(['A Lunarray with golden wings is pressed against the cold air vents, shivering. It flinches when it sees you.',
        'You tell it about Ada. Slowly, it uncurls, and follows you, keeping close.']);
      w.removeNpc(n);
      await w.questStage('ada', 3);
    },
  },

  // ===== 2. The Swap Meet =====
  swap_tinker: {
    run: async w => {
      const S = G.state;
      if (sideDone('swap')) { await w.talk(['TINKER: Unicode still visits the prism some nights. Sorry, you\'re not getting it back.', 'TINKER: ...The prism, I mean. Unicode\'s yours.']); return; }
      if (!quest('swap')) {
        await w.talk(['TINKER: Psst. You. You look like someone who walks a lot.',
          'TINKER: I\'m building a prism projector. The legends say if you shine every character set through one prism at once, a unicorn made of text comes to look.',
          'TINKER: All I\'m missing is a Prism Lens. Nobody sells them. But everybody trades.']);
        if (!await w.ask('Help Tinker get a Prism Lens?')) { await w.talk(['TINKER: Suit yourself. I\'ll be here. I\'m always here.']); return; }
        await w.talk(['TINKER: Take this Broken Radio. There\'s a scrapper hiding out in the northeast of the Static Wastes who\'d trade a kidney for one.']);
        await w.getItem('oldradio');
        await w.questStage('swap', 0);
        return;
      }
      if (!has('prismlens')) { await w.talk(['TINKER: No lens yet? Radio to the scrapper in the Wastes, glass to the glassblower at the Volcano. Easy. Probably.']); return; }
      S.bag.prismlens = 0;
      await w.talk(['TINKER: THE LENS! Oh, it\'s perfect. Stand back.',
        'Tinker slots the lens into a box of wires and cranks a handle. A beam of light splits into every letter of every alphabet at once.',
        'Something steps out of the beam. A white horse, with a horn like a rainbow made of text.',
        'TINKER: ...It\'s real. It\'s actually real. And it\'s looking at you, not me.',
        'TINKER: Go on. I only wanted to see it. Trading fair is how you meet one, apparently. You earned it.']);
      S.flags.sq_swap = true;
      const c = makeCreature('unicode', 30); c.fr = 120;
      await w.receive(c);
      await w.questEnd('swap', 'done');
    },
  },
  swap_scrapper: {
    run: async w => {
      if (!quest('swap') || sideDone('swap') || !has('oldradio')) { await w.talk(['SCRAPPER: Static\'s good for business. Lightning hits the sand, makes glass. Glass sells.']); return; }
      await w.talk(['SCRAPPER: Is that... a working-ish Broken Radio? The old kind, with a real dial?',
        'SCRAPPER: I\'ll give you the best thing I\'ve got. Desert Glass, struck by lightning in the storm last week.']);
      G.state.bag.oldradio = 0;
      await w.getItem('desertglass');
      await w.talk(['SCRAPPER: You want it shaped, see the glassblower down at Firewall Volcano. West side. She only lights her kiln in a heat wave, mind.']);
      await w.questStage('swap', 1);
    },
  },
  swap_glass: {
    run: async w => {
      if (!quest('swap') || sideDone('swap') || !has('desertglass')) { await w.talk(['GLASSBLOWER: When the heat rolls in off the lava, I make glass. Otherwise I nap.']); return; }
      if (weatherOf(G.state.map) !== 'heat') { await w.talk(['GLASSBLOWER: Desert Glass! Lovely. But my kiln won\'t take it at this temperature.', 'GLASSBLOWER: Come back during a heat wave. You\'ll know it when you feel it.']); return; }
      G.state.bag.desertglass = 0;
      await w.talk(['GLASSBLOWER: Feel that heat? Perfect. Hand it over.', 'She turns the glass in the lava glow until it splits the light into strange, flickering letters.']);
      await w.getItem('prismlens');
      await w.questStage('swap', 2);
    },
  },

  // ===== 3. The Stargazer =====
  star_gazer: {
    run: async w => {
      const S = G.state;
      if (sideDone('stars')) { await w.talk(['STARGAZER: The Architect drew the stars first, then built everything under them. Now you know too.']); return; }
      if (!quest('stars')) {
        await w.talk(['STARGAZER: Shh. I\'m counting.',
          'STARGAZER: The stars up here aren\'t stars. They\'re old logs, still twinkling. And on snowy nights, three of them always fall onto the Peaks.',
          'STARGAZER: I\'m too old to go looking in the snow. Would you? Wait for snow, wait for dark. Then look around the mountain.']);
        await w.questStage('stars', 0);
        return;
      }
      if (quest('stars').stage < 2) { await w.talk([`STARGAZER: ${S.bag.starfrag || 0} of 3 stars. ${S.bag.starfrag >= 3 ? 'Take them to the Star Cataloguer in the Sunken Archive. She reads old things.' : 'Snow. Dark. Look around the mountain.'}`]); return; }
      await w.talk(['STARGAZER: She decoded them? The Architect\'s first map... I always knew.',
        'STARGAZER: Then my chart is finished, and I\'ve no more use for it. Take it. Hold it, and you\'ll never lose your aim.',
        'STARGAZER: And take this coat. Stargazers should look the part.']);
      S.flags.sq_stars = true;
      await w.getItem('starchart');
      await w.talk(['Unlocked the Stargazer outfit! Change it on your Trainer Card.']);
      await w.questEnd('stars', 'done');
    },
  },
  star1: { hide: S => STORY.starHidden(S, 'star1'), run: async (w, n) => STORY.pickStar(w, n, 'star1') },
  star2: { hide: S => STORY.starHidden(S, 'star2'), run: async (w, n) => STORY.pickStar(w, n, 'star2') },
  star3: { hide: S => STORY.starHidden(S, 'star3'), run: async (w, n) => STORY.pickStar(w, n, 'star3') },
  starHidden: (S, id) => !!S.flags[id] || !sideAt('stars', 0) || !peaksStarsOut(S),
  pickStar: async (w, n, id) => {
    const S = G.state;
    S.flags[id] = true; addItem('starfrag'); w.removeNpc(n); Sound.sfx('caught');
    await w.talk(['A fallen star, half sunk in the snow. It blinks like a cursor.', `You found a Star Fragment! (${S.bag.starfrag} / 3)`]);
    if (S.bag.starfrag >= 3) await w.questStage('stars', 1);
  },
  star_cat: {
    run: async w => {
      if (!sideAt('stars', 1)) { await w.talk(['STAR CATALOGUER: Every star in the Network sky is a file. I catalogue them. Nobody ever asks about them.']); return; }
      await w.talk(['STAR CATALOGUER: Fallen stars? Three of them! Let me see...',
        'She lines up the three fragments on her desk. Their blinking falls into the same rhythm.',
        'STAR CATALOGUER: They\'re not files. They\'re coordinates. This is the Architect\'s first map, drawn before a single zone existed.',
        'STAR CATALOGUER: Look: the Grove, the Kernel... and something huge underneath all of it, marked only "Y".',
        'STAR CATALOGUER: Tell your stargazer. She\'ll want to know she was right.']);
      G.state.bag.starfrag = 0;
      await w.questStage('stars', 2);
    },
  },

  // ===== 4. Beta Build =====
  beta_sign: {
    run: async w => {
      const S = G.state;
      await w.talk(['A faded sign, half hidden behind the rocks:', '"BETA BUILD 0.3 - TESTERS WANTED. Our patch notes blew away. Collect all three and report to the Citadel. Reward: early access!"']);
      if (quest('beta')) return;
      addItem('patchnote'); Sound.sfx('select');
      await w.talk(['A page of patch notes is still taped to the back. You took it. (1 / 3)', '"...v0.3: SUPER EFFECTIVE and NOT VERY EFFECTIVE swapped for testing..."']);
      await w.questStage('beta', 0);
    },
  },
  beta_junk: {
    run: async w => {
      const S = G.state;
      if (!questOpen('beta') || S.flags.beta_bought) { await w.talk(['JUNK DEALER: Junk! Lovely junk! Old manuals, dead batteries, a single sock!']); return; }
      await w.dlg.say(`JUNK DEALER: Patch notes? I\'ve got a page of those. Beta Build, very collectible. 2000 credits. You have ${S.credits}.`, { noWait: true });
      const yes = await yesNo(w.ui); w.dlg.hide();
      if (!yes) { await w.talk(['JUNK DEALER: It\'ll only go up in value!']); return; }
      if (S.credits < 2000) { await w.talk(['JUNK DEALER: Come back with more credits, friend.']); return; }
      S.credits -= 2000; Sound.sfx('buy'); S.flags.beta_bought = true; addItem('patchnote');
      await w.talk([`You bought a page of Patch Notes! (${S.bag.patchnote} / 3)`, '"...v0.3: tester build only. Do NOT let this ship..."']);
      await STORY.betaCheck(w);
    },
  },
  beta_note: {
    hide: S => !!S.flags.beta_note || !questOpen('beta') || !isNight(),
    run: async (w, n) => {
      const S = G.state;
      S.flags.beta_note = true; addItem('patchnote'); w.removeNpc(n); Sound.sfx('caught');
      await w.talk(['A page pinned to a tree, glowing faintly in the dark. You could never have spotted it in daylight.', `You found a page of Patch Notes! (${S.bag.patchnote} / 3)`, '"...v0.3: testers, meet in the Citadel. Bring your best team, and your worst."']);
      await STORY.betaCheck(w);
    },
  },
  betaCheck: async w => { if ((G.state.bag.patchnote || 0) >= 3 && sideAt('beta', 0)) await w.questStage('beta', 1); },
  beta_tester: {
    run: async w => {
      const S = G.state;
      if (sideDone('beta')) { await w.talk(['BETA TESTER: Version 0.3, shipped at last. To one person. Best launch ever.']); return; }
      if (!sideAt('beta', 1)) { await w.talk(['A grey, half-rendered Netwalker is standing very still in the corner.', 'BETA TESTER: ...Waiting for build 0.3. Notes incomplete. Waiting...']); return; }
      await w.talk(['BETA TESTER: Patch notes! All three! You\'re a tester!',
        'BETA TESTER: Build 0.3 swaps the type chart. Super effective is weak. Weak is super effective. Nobody ever played it, because I never found a second tester.',
        'BETA TESTER: Test it with me. Everything you know is wrong. Ready?']);
      if (!await w.ask('Battle on the INVERTED type chart?')) { await w.talk(['BETA TESTER: Waiting. I\'m good at waiting.']); return; }
      const res = await w.battle(Object.assign(w.trainerCfg('betatester'), { invert: true }));
      if (res !== 'win') { if (res === 'lose') await w.whiteout(); return; }
      S.bag.patchnote = 0; S.flags.sq_beta = true;
      await w.talk(['BETA TESTER: Inverted and you still won. Test PASSED.', 'BETA TESTER: Take the Beta Patch. It never shipped, so it\'s one of a kind. Whoever holds it shrugs off super-effective hits.']);
      await w.getItem('betapatch');
      await w.questEnd('beta', 'done');
    },
  },

  // ===== 5. The First Myth =====
  ymir_shard1: {
    hide: S => !!S.flags.ymir_shard1 || !sideDone('main8'),
    run: async (w, n) => STORY.pickMirror(w, n, 'ymir_shard1', ['A sliver of mirror half buried in the pale sand. Your reflection isn\'t in it.',
      'Instead, it shows a giant made of chrome, curled up asleep. Mountains and seas grow along its back. A tiny Network, built on its body.']),
  },
  ymir_keeper: {
    run: async (w, n) => {
      const S = G.state;
      if (!questOpen('ymir') || S.flags.ymir_shard2) { await w.talk(['SCRAP KEEPER: Chrome. Old chrome. The older it is, the shinier. Don\'t touch.']); return; }
      const c = lead();
      await w.talk(['SCRAP KEEPER: A mirror shard? I\'ve got one like that. Oldest chrome in the Foundry. Doesn\'t rust. Doesn\'t even scratch.']);
      if (!c || !sp(c.id).types.includes('Chrome')) { await w.talk(['SCRAP KEEPER: I only trade chrome with chrome. Come back with a Chrome-type Mythcode leading your team, and we\'ll talk.']); return; }
      await w.talk([`SCRAP KEEPER: Now THAT\'s a fine ${sp(c.id).name}. Look at the shine on it. Alright, take the shard. Like goes to like.`]);
      await STORY.pickMirror(w, null, 'ymir_shard2', ['The shard shows the same sleeping giant, closer now. Its eyes are open a crack.']);
    },
  },
  ymir_shard3: {
    hide: S => !!S.flags.ymir_shard3 || !questOpen('ymir') || !isNight(),
    run: async (w, n) => STORY.pickMirror(w, n, 'ymir_shard3', ['A mirror shard floats in the night air, catching starlight.', 'In it, the giant is awake, looking straight at you.']),
  },
  pickMirror: async (w, n, id, lines) => {
    const S = G.state;
    S.flags[id] = true; addItem('mirrorshard'); if (n) w.removeNpc(n); Sound.sfx('caught');
    await w.talk(lines.concat([`You found a Mirror Shard! (${S.bag.mirrorshard} / 3)`]));
    if (!quest('ymir')) await w.questStage('ymir', 0);
    if (S.bag.mirrorshard >= 3) await w.questStage('ymir', 1);
  },
  ymir_pool: {
    hide: S => !!S.caught.ymirror,
    run: async w => {
      const S = G.state;
      if (!sideAt('ymir', 1) && !sideDone('ymir')) { await w.talk(['A perfectly still pool. The static sea all around it roars, but its surface doesn\'t move at all.']); return; }
      if (!sideDone('ymir')) {
        await w.talk(['You hold the three mirror shards over the pool. They fly from your hands and fit together on the surface.',
          'The pool becomes a mirror. In it, the chrome giant sits up.',
          'YMIRROR: ...SMALL ONE. YOU FOUND THE PIECES OF ME THAT THE ARCHITECT THREW AWAY.',
          'YMIRROR: I WAS THE FIRST. THE ARCHITECT WAS LONELY, AND I WAS ASLEEP, AND SO THE NETWORK GREW ON ME LIKE MOSS ON A STONE.',
          'YMIRROR: I DO NOT MIND. BUT I WOULD LIKE TO SEE IT WITH MY OWN EYES. SHOW ME YOU ARE STRONG ENOUGH TO CARRY ME.']);
        S.bag.mirrorshard = 0; S.flags.sq_ymir = true;
        await w.questEnd('ymir', 'done');
      } else await w.talk(['The mirror-pool ripples. Ymirror is waiting for you.']);
      if (!await w.ask('Challenge Ymirror?')) return;
      Sound.music('final');
      const res = await w.battle({ kind: 'wild', legend: true, foes: [makeCreature('ymirror', 76)], legendLine: 'Ymirror steps out of the mirror-pool!' });
      Sound.music(w.M.music);
      if (res === 'lose') { await w.whiteout(); return; }
      if (S.caught.ymirror) { await w.talk(['The mirror-pool is just water now. Ymirror has come to see the world.']); w.removeNpc(w.npcs.find(o => o.def.id === 'ymir_pool')); }
      else await w.talk(['Ymirror sinks back into the mirror-pool. It will wait. It is very good at waiting.']);
    },
  },
});

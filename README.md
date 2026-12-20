# Mythcode

A browser creature-collector RPG in which every creature ("Mythcode") is half mythical spirit and half digital program. It's built with Phaser 3, and all art and sound are generated in code.

## Run it

You can serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Phaser loads from cdnjs.

## Controls

| Action  | Keyboard            | Touch        |
|---------|---------------------|--------------|
| Move    | Arrows / WASD       | D-pad        |
| Confirm | Z / Space / Enter   | A, or tap    |
| Back    | X / Esc / Backspace | B            |
| Menu    | C / Shift           | MENU         |
| Sound   | M                   | SOUND        |

On a phone held upright, the controls sit lower and larger, with MENU and SOUND under the A and B buttons. Held sideways, the D-pad and buttons sit on either side of the screen.

## What's in the game

**Story (Chapters 1 to 4).** Vesna gives you a starter. Your two rivals take the other two:

- **Kade** is power-driven and always picks the starter that beats yours. You face him five times, and he's waiting for rematches after the game.
- **Mira** is friendly and curious. After you beat her, she gives you the EXP Share, a Sun Shard and hints.

Breaking Guardian Ouroboot's loop releases **LOOPBACK**, a rogue AI that was trapped inside it. LOOPBACK flees east and starts possessing Netwalkers and copying Mythcodes as corrupted **Echoes**. You follow it through the Static Wastes to Glitch City and down into the Firewall Volcano. There, Guardian Hephaestack gives you the Ember Sigil (Glide). Chapter 2 ends with LOOPBACK locking the Cloud Lift to the Cloud Peaks.

In Chapter 3, Mira hacks the Cloud Lift open and you ride up to the **Cloud Peaks**. To reach the summit you Glide over the Sky Chasm. Along the way Kade fights you for the fourth time: LOOPBACK has made an Echo of his partner. At the top, LOOPBACK has corrupted the Guardian **Raijinet**, and purging it earns the Tempest Sigil (Surf). You then Surf to a dive point in Glitch City's canal and sink into the **Sunken Archive**. There the Guardian **Akashroot** gives you the Root Sigil (Decrypt). LOOPBACK reveals that the three Sigils are keys to the **Kernel**, which lies beneath the Server Shrine.

In Chapter 4, the three Sigils open a hatch behind Ouroboot's altar that leads down into the **Kernel**. Getting through takes all three field abilities and a final battle against Kade. In the Core, you face LOOPBACK in two phases:
1. Its Echo copies of three Guardians.
2. Its true form, Loopback.

After the credits roll, the post-game opens:
- Loopback can be bound in the Core.
- The Arena's **Champion Tier** opens, ending with Champion Vega.
- Kade and Mira wait in Glitch City for rematches you can repeat.
- Wild Echoes are gone for good.

- **52 species.** Each starter has a three-stage line (evolving at Lv 16 and Lv 34). Other lines evolve by level or with Shards (Storm, Chrome, Sun, Moon and Code). There are four Guardians, plus Loopback.
- **Echoes** are glitched copies of Mythcodes. They appear in later zones and in the teams of possessed Echo Netwalkers. They have more HP, know Echo Shriek and give more EXP, but they can't be bound.
- **9 zones:** Circuit Grove, Glitch Marsh, Server Shrine, Static Wastes, Glitch City, Firewall Volcano, Cloud Peaks, Sunken Archive and the Kernel.
- **Glitch City** is the hub. It has:
  - a general shop and a held-item boutique;
  - four side quests: show a Voltwraith, show a Colossync, bind 20 species, and bring an Overheated Mythcode;
  - an **Arena** with three tiers. Each tier is three fights in a row with no healing in between. The Elite Tier opens after the Ember Sigil, and the Champion Tier opens after the finale.
- Two more side quests: the hermit in the Cloud Peaks wants to see a Pegasync, and the Archive librarian rewards a 40-species Codex.
- Trainers spot you when you walk into their line of sight. Rival battles have their own music.
- 8 types: Moon, Sun, Storm and Bloom on the myth side; Code, Virus, Chrome and Pulse on the tech side. Super-effective hits do ×1.6 and resisted hits do ×0.625. Moves that match the user's type get ×1.5.
- 4 status conditions:

  | Status     | Effect                                             | Immune type | Cure      |
  |------------|----------------------------------------------------|-------------|-----------|
  | Overheated | Loses 1/12 of max HP each turn; ATK ×0.75          | Sun         | Coolant   |
  | Dormant    | Sleeps for 1–3 turns                               | none        | Wake Ping |
  | Jammed     | 25% chance to lose its turn; SPD ×0.5              | Pulse       | Defrag    |
  | Corrupted  | 40% chance to use a different move, for 2–5 turns  | Virus       | Antivirus |

  Sys Restore and Restore Terminals cure any status.
- **Bag pockets:**
  - **Cores**, including the Omni Core, which never fails. You get one at the end of the story and another for clearing the Champion Tier.
  - **Medicine:** heals, cures and Reboot.
  - **Battle:** stat Chips and the Escape Key.
  - **Held:** 8 type amplifiers, Regen Cache, Failsafe and Lucky Bit. Give or take them from the Team menu.
  - **Shards**
  - **Key items:** the EXP Share toggle and the Sigils.
- **Field abilities** need a Sigil plus a Mythcode of a matching type:
  - **Glide** (`^` chasms): Sun or Storm.
  - **Surf** (`w` data-sea): Code or Pulse.
  - **Decrypt** (`%` sealed gates): Code or Virus.

  The Ember Sigil (Glide) comes from the volcano, the Tempest Sigil (Surf) from the Cloud Peaks, and the Root Sigil (Decrypt) from the Sunken Archive. Sealed gates and the data-sea hide caches in earlier zones, so they're worth revisiting.
- Data caches are hidden around every zone.
- A developer menu (backtick key, or DEV in the start menu). It can:
  - edit creatures (level, species, moves, status, held item);
  - give credits, items or all key items;
  - teleport to every zone;
  - start a battle with any species, Echo, trainer, rival or Guardian;
  - toggle story flags;
  - set the encounter rate, sure catch and one-hit KO;
  - set the time of day and the weather, and raise or lower friendship;
  - force Glitched wild encounters, give the ride items, add a random Splice, and unlock achievements;
  - (Phase 7 tools) start or finish Chapter 5, jump to the Legacy Net zones, give Backup Shards, change faction trust, and start a test double battle.

**Living world (Phase 5).**

- **You.** Pick a name and a look (hood, skin, visor). Outfits unlock as you progress. The start menu has a Netwalker card with your stats and the Architect logs you've found.
- **Partner.** Your lead Mythcode follows you around. Face it and press Z to pet it, feed it treats or chat.
- **Friendship.** Shown as hearts. It goes up from walking, winning, levelling and treats (Data Berry, Byte Cake, Golden Byte). A high-friendship Mythcode lands more critical hits, sometimes hangs on at 1 HP and can shake off status. Staticat, Wispwire, Scarabyte and Pixsprite can also evolve through friendship, at the right time of day or in the right weather.
- **Clock and weather.** One real second is one game minute. Dawn, day, dusk and night tint the world. Some Mythcodes only appear at night. Each zone rolls its own weather: Data Rain, Solar Flare, Static Storm, Fog, Snow Crash or Pollen Bloom. Weather boosts some types, weakens others, and can chip or heal in battle. Rest at a terminal to skip to morning or night.
- **Passive abilities.** Every species has one (shown in its summary and Codex entry). Some also work out in the field:
  - Decoder reads the Architect's glyphs.
  - Conductor powers up dead terminals.
  - Kindler lights braziers.
  - Sprouter grows berries in seed beds once a day.
  - Keen Sensors makes hidden items sparkle.
  - Scavenger finds items as you walk.
  - Intimidate and Lure change how often wild Mythcodes appear.

**Home, Splicing and extras (Phase 6).**

- **Home Node.** The cottage in the south-west of Circuit Grove is yours. It has a bed (heal and sleep), a Cloud terminal, a trophy shelf, a Gift Terminal, the Splicing Lab and PIP, your home assistant. Mythcodes stored in the Cloud play in the back garden; walk up and press Z to pet them.
- **Splicing.** Once you hold the Ember Sigil, the lab fuses two Mythcodes (Lv 20+, not Guardians or Splices) into a permanent hybrid. The BODY gives the shape and first type; the CODE gives the colours, second type and passive. Both originals are used up, and every pairing makes a different species with its own name and art.
- **Glitched Mythcodes.** About 1 wild Mythcode in 256 loads with the wrong colours. Bind 25 species to get the Glitch Lens, which doubles the odds.
- **Rides and flying.** PIP gives you a Ride Harness: when a big Mythcode leads your team, choose RIDE from the menu to move twice as fast. After the Ember Sigil you also get a Sky Saddle: a flying Mythcode can FLY you to any zone you've visited, including home.
- **Achievements.** 22 of them, some with rewards. See them on the trophy shelf or the Netwalker card, which now shows your trainer ID.
- **Gift and trade codes.** Redeem gift codes at a Gift Terminal: one in Glitch City's Netwalker Center and one at home (try HELLOWORLD). Codes live in `js/gifts.js`; see *Adding gift codes* below. SEND TRADE turns a Mythcode into a short code and removes it from your save; RECEIVE TRADE in another save brings it in. Codes can be pasted.

**Act 2: the Legacy Net (Phase 7).**

After the credits, talk to LOOPBACK in the Kernel (it now stands near the west wall). It explains that ROOTKEEPER, the Architect's backup, has woken up and wants to roll the Network back to its first design. A hatch in the Kernel's west wall opens into the Legacy Net.

- **Chapter 5: Deprecated.** Four new zones at Lv 52 to 62: the Deprecated Fields, the Patch Bazaar (a town), the Fragment Woods (the Unbound camp) and the Rollback Citadel.
- **Three factions.** ROOTKEEPER, the Unbound (badly uploaded myths) and the Patchwork Syndicate (humans who sell upload bugs). Your choices raise or lower your trust with each one. Trust changes their dialogue, and Syndicate trust changes prices at the Bazaar shop. The Netwalker card shows your trust, and QUESTS in the start menu opens the quest log.
- **Quest chains.** Deliver Sable's crate of glitched Cores to Grub, or give it to the Unbound. Find the lost Wailbit and defend the Unbound camp. Collect three Backup Shards for ROOTKEEPER, then give them, destroy them or sell them to Sable. Finishing two of the three starts the Purge.
- **Double battles.** Two Mythcodes a side. You pick a move and a target for each of yours; an ally Netwalker (LOOPBACK or Mira) can fight beside you. If the ally runs out, you cover both slots. The Wardens, the Hunter Pack and the Purge are double battles.
- **Chapter 6: Rollback.** Climb the Citadel, answer the Sphinxcode's three riddles, beat Warden Prime and learn who ROOTKEEPER really is.
- **30 new species**, including Baku, griffin, banshee, minotaur, Anansi, tsukumogami, kelpie, leshy, thunderbird, sphinx and wendigo lines, plus Wardroid and the Syndicate's stitched-together Chimerax. The Codex now has 82 species. Kade fights with a Splice now.
- 4 new Architect logs, 13 new moves, 4 new music tracks and 5 new achievements.

**Act 3: Hollowmaw (Phase 8).**

After Chapter 6, the thorns east of the Unbound camp wither away. The path leads to the Null Shore.

- **Chapter 7: Wake.** Three new zones at Lv 62 to 72: the Null Shore (a grey beach where Hollowmaw's song carries over the water), the Syndicate Foundry and the Hollow below it.
- **Three new side quests, one per faction.** Snap three entranced Unbound youths out of Hollowmaw's song. Light ROOTKEEPER's three warning pylons (you need a Mythcode with the Conductor passive). Free Kade from his Syndicate contract: pay the collector Vex 15000 credits, or crack Vex's vault with a Decoder and steal it. Finishing two of the three opens Sable's ritual chamber.
- **Kade as an ally.** Free him and he fights beside you in the ritual double battle against Sable and Lt. Brask.
- **Chapter 8: Hollow.** Save Mira from the Hollow Swarm with LOOPBACK, decide whether to help Sable out of the pit, then face Hollowmaw, the legendary hunger that the Architect built the Door to escape. Afterwards every faction makes its case for how the story should end (Restore, Open the Door or Balance), and you say which way you're leaning. The finale comes in Phase 9.
- **Faction gifts.** Reach +5 trust with a faction and it sends you a Mythcode: a Gryphonix from ROOTKEEPER, a Glitched Banshriek from the Unbound, or a Splice from the Syndicate.
- **29 new species**, including Leviathan, Fenrir, Umibozu, Bunyip, Gashadokuro, Chupacabra, Tanuki, Roc, Talos, Homunculus, Naga, Hydra, Isonade and Nue lines, plus the Hollowling line and Hollowmaw itself. The Codex now has 111 species.
- A new Void weather in the Hollow, 3 new Architect logs (including LOG 000), 16 new moves, 3 new music tracks and 5 new achievements.
- Dev menu: Phase 8 tools jump to Act 3, finish chapters or side quests, free Kade, add faction trust, and test the Kade double battle or the Hollowmaw fight.

**Finale and post-game (Phase 9).**

After Chapter 8, the black water where Hollowmaw sank drains away into a passage north.

- **Chapter 9: The Door.** The Threshold (Lv 72–76) is a bridge of light over nothing, with a Warden, an Unbound zealot and a Syndicate elite racing you to the Door. Vesna waits halfway across and finally tells you how she knew the Architect.
- **Three endings.** At the Door, every faction is waiting, and you choose:
  - **Restore** (ROOTKEEPER): fight Mira and the Elder with ROOTKEEPER beside you, then Hollowmaw.
  - **Open the Door** (the Unbound): fight Warden Prime and the last Wardens with Mira beside you, then ROOTKEEPER itself.
  - **Balance** (the true ending): only possible with +3 trust in all three factions. The council fights beside you against the Door's guardian Janusgate and Hollowmaw together.
  Each ending has its own epilogue and credits. Afterwards you can relive the choice at the Door to see the others.
- **Post-game.**
  - The Door opens onto the Static Sea (Lv 78–86), where Glitch Storms make Glitched Mythcodes 8 times as common. The Glitch Hunter there rewards you for Glitched species you've bound, including a Glitch Radar that doubles the odds everywhere.
  - Bind the three legendaries of Act 3: Janusgate (in the Door), ROOTKEEPER (beside it) and Hollowmaw (asleep in the Static Sea).
  - The Arena's Legend Tier (Lv 79–83): Kade, Mira and Champion Vega, Unchained.
- **26 new species**, including Anubis, Quetzalcoatl, Yatagarasu, Jörmungandr, Baba Yaga's hut, Mothman, Sleipnir, Ammit, Cockatrice, Pixiu, Manticore, Tikbalang and Nekomata lines, plus Janusgate and ROOTKEEPER. The Codex now has 137 species.
- Two new passives (Two-Faced, Architect), 15 new moves, Glitch Storm weather, 3 new music tracks, 3 new Architect logs, 3 new outfits and 7 new achievements.
- Dev menu: Phase 9 tools jump to the finale zones, set an ending, and test the Balance battle or the ROOTKEEPER fight.

**Quality pass.** Wild-monster double battles (the Door, the Hollow Swarm) no longer show a trainer sprite. Hollowmaw now learns its signature move Endless Hunger at Lv 75. Long names shrink to fit in battle boxes, the Team and Summary screens and the Codex, and Codex entries no longer overlap.

**Map revision, part 1 (pilot).**

- **New look for every map:** water, paths and static grass now have rounded, blended edges, and banks shade the water. Forests are a continuous leafy canopy with trunks along the edge. Water, lava, data-sea, city windows and lamps animate gently.
- **Circuit Grove redesigned:** a winding route east across a stream and its wooden bridge, Vesna's cottage, your Home Node as a real house, a fenced garden, a pond, and two hidden corners (one with a new cache).
- **Glitch City redesigned:** real buildings, including a Cloud Lift station, an Arena hall and apartment blocks. There's a holo-fountain plaza, a two-lane avenue, a canal with a bridge, a park, and a sealed back alley.
- **Two new interiors:** the **Netwalker Center** (heal, Cloud and gift terminals) and the **Glitch Mart** (shop and boutique). Walk through their doors.
- **Signposts** you can read.
- Old saves that stood somewhere that's now a wall are moved to the map's safe spot.

**Map revision, part 2.**

- **Zone walls with character:** the Glitch Marsh has mossy dead trees with dripping vines, the Static Wastes are dunes of half-buried monitors, Firewall Volcano has basalt cliffs with glowing lava cracks, the Cloud Peaks have snowy pines, and the Server Shrine is lined with blinking server racks.
- **Glitch Marsh redesigned:** a winding boardwalk with an outpost by the entrance. Juno now guards the only bridge north to the shrine. There's a data-sea bay with a Surf-only cove, and hidden pockets in the trees.
- **Server Shrine redesigned:** a temple with a golden nave and void pits. Side chapels hold a rack maze to the west and a Glide crossing to the east. Sol guards the inner gate, and the Guardian's altar sits above the Kernel hatch.
- **Static Wastes redesigned:** a canyon that winds between monitor dunes past a static-pool oasis outpost. There are north ruins, a hidden southwest hollow and an eastern pass to Glitch City.
- **Firewall Volcano redesigned:** the path spirals down from the crater rim to an outpost, across a lava-lake bridge, along the east ledge and down to the magma chamber. A Glide-only ledge and a hidden shore are still there.
- **Cloud Peaks redesigned:** a switchback trail from the Cloud Lift. The Sky Chasm still needs Glide. A winding west ledge leads to the hermit, and a hidden east ledge holds a cache.
- Each of these zones now has a signpost.

**Map revision, part 3 (the rest of the Network).**

- **More zone walls:** the Archive is lined with bookshelves. The Kernel, Citadel and Foundry each have their own racks or machinery (red-lit, white panels, rusted with amber lights). Fragment Woods and the Deprecated Fields have their own canopies. Null Shore, The Hollow, the Static Sea and The Threshold have rock in their own colours (pale dunes, dark flesh-rock with red cracks, grey stone flecked with static, and a starfield).
- **Sunken Archive:** a library island. Shelf aisles wind through the stacks, the reading hall is the outpost, the vault sits behind a Decrypt seal, and the Guardian waits across a Surf moat.
- **The Kernel:** a winding descent past three barriers: a Glide bridge over the void, a data-stream to Surf, and the Decrypt seal to the Core.
- **Deprecated Fields:** sepia woods, fenced wheat fields around the old terminal, ponds and hay bales. Paths lead to the Bazaar, the Woods and the Kernel hatch.
- **The Bazaar:** twisting market alleys around a central plaza, with a back alley that hides a shard.
- **Fragment Woods:** a dense forest with the Unbound camp in a central clearing, hunters in the grass, and a hidden shard grove.
- **Rollback Citadel:** white terraces that zigzag up. The Sphinx guards the only doorway to the sanctum.
- **The Threshold:** floating platforms in the void, joined by light bridges into one long winding route.
- **The Static Sea:** an archipelago. You Surf the static to reach the far isles. Two caches that used to be unreachable now sit on islets you can get to.
- **Null Shore:** a winding beach between dunes, a pier, and a sandbar out at sea.
- **Syndicate Foundry:** a loading hall, a works floor with molten channels and catwalks, and the guarded gate to the ritual chamber.
- **The Hollow:** a cavern that winds up past black pools to where the Maw sleeps.

**Mid- and late-game balance.** Levels were tuned so a player who fights every story trainer and a handful of wild Mythcodes per zone meets trainers about 0-4 levels above their team, and bosses about 4-8 above.

- **Mid-game:** story trainers from the Server Shrine to the Sunken Archive are 1-3 levels lower. The guardians are lower too: Hephaestack is Lv 33 (was 36), Raijinet Lv 39 (was 43) and Akashroot Lv 45 (was 49). When you return to bind them, they are Lv 36, 42 and 47.
- **The Kernel is no longer a wall.** Its trainers are 3-5 levels lower (Kade's ace is Lv 49, not 54), LOOPBACK's final form is Lv 55, not 61, and wild Mythcodes are Lv 45-50.
- **Fuller late teams.** Ten trainers who had only two Mythcodes now have three, from the Fields to the Threshold (Syndicate scouts, a hunter, Citadel Wardens, the Entranced Unbound, Foundry engineers and the Syndicate Elite).
- **Late zones keep pace.** Trainers in Null Shore, the Foundry and The Hollow are 1-2 levels higher. Sable & Lt. Brask (Lv 67-69) now outrank the Foundry engineers. The Maw is Lv 74, the Threshold trainers are Lv 73-75, the final doubles are Lv 76-78, the Door is Lv 79 and the Rootkeeper is Lv 80.
- **Fixes:** the EXP bar now fills properly past Lv 50. The Maw, final-boss and LOOPBACK levels now come from the game data instead of numbers written into the story code.
- **Full-playthrough pass:** a simulated run of every story battle in order, using the game's own damage, type and EXP rules, flagged a few spikes:
  - **Guardian Ouroboot** is Lv 19 (was 22). In the first fight it uses lighter moves (Bit Bite, Moonbeam, Compile, Eclipse), not its full legendary set. When you return to bind it, it has its full moves. Guardians can now have a separate `moves` list for their first fight.
  - **Kade's first battle** is Lv 6 (was 7). **Juno** is Lv 9-11 (was 10-12). **The first Echo in the Cloud Peaks** is Lv 34/36 (was 35/37).
  - **Hollowmaw** is a little less tanky: 1.3× HP at the Maw (was 1.4×) and 1.05× HP in the Restore ending's final fight (was 1.25×).

**Type rebalance.** Moon was on 49 species and Bloom on only 21. Each type is now on 31-39 species, and all 28 type pairs are used.

- **Retyped lines** (their moves changed to match):
  - Scarabyte/Khepricore → Bloom/Sun
  - Yagahut/Yagafort → Chrome/Bloom
  - Kasabyte/Chochinode/Tsukumogear → Chrome/Pulse
  - Mantibit/Manticode → Virus/Sun
  - Kelpix/Kelpiewave → Storm/Bloom
  - Anubit/Anubyte → Sun/Code
  - Bakubit/Bakudream/Bakunox → Pulse/Code
  - Hydrabit/Hydragon → Virus/Bloom
- **Move types:** Weigh the Heart is now a Sun move, and Dream Eater.exe is a Pulse move.
- **New lines:**
  - **Kodabit → Kodasol** (Bloom/Sun tree spirits, signature move Sunbloom), in Fragment Woods, the Citadel and the Threshold.
  - **Rahubit → Rahusk** (Moon/Sun eclipse demons, signature move Swallow the Sun), in the Foundry, The Hollow and the Static Sea.
- **More encounters:** Ifritron now appears in Glitch City and Infernode in the Sunken Archive, so Sun types turn up in more zones.

**Things to spend credits on.** Credits used to pile up with little to buy. Now there are four optional ways to spend them, and none of them is needed to finish the game.

- **Move Discs.** The disc dealer in Glitch City sells 22 discs from the start, and 6 stronger ones after you earn the Tempest Sigil. The disc broker in the Patch Bazaar sells 14 more, including the strongest. A disc teaches one move to any Mythcode that shares the move's type (or to any Mythcode, for Neutral moves), and it is used up when taught. If your Mythcode already knows 4 moves, you choose one to forget, or cancel and keep the disc. Discs have their own DISCS pocket in the Bag. Eight rare discs only come from treasure maps.
- **Outfits.** Threads in Glitch City sells 8 outfits (2,000-18,000 credits) and the stitcher in the Bazaar sells 4 more. Outfits can now have hats (cap, top hat, tricorn, crown, horns, fox ears, halo), capes, scarves and stripes. Your character tries each outfit on live as you scroll the list. Four more outfits only come from treasure maps. Change outfits any time from APPEARANCE on your Trainer Card.
- **Home decorations.** Talk to PIP in your Home Node and pick DECOR CATALOGUE. There are 13 pieces (1,200-20,000 credits): plants, posters, a lava lamp, a rug, a shelf, a Data Tank, a jukebox, an arcade cabinet, a garden fountain and holo tree, and a Guardian statue. Each has its own spot in the room. ARRANGE DECOR shows or hides what you own. The jukebox plays the song of any zone you've visited and makes it your home music. The arcade cabinet keeps a high score and sometimes drops a Data Berry. Three more pieces only come from treasure maps.
- **Treasure maps.** The cartographer in Glitch City (and another in the Bazaar) sells maps. Each map marks a random spot in an outdoor zone you've already visited. Read it from the Bag to see a sketch of the ground around the X. Go there, stand beside the X (or on it) and press A to dig. You can carry 3 maps at a time.
  - **Price:** 1,500 credits for the first 5 maps, then 2,500, 4,000, 6,000, 8,500 and finally 12,000, going up every 5 maps you buy.
  - **Loot:** rolled when you dig, so you don't know what you'll get until you get there. It's always worth a bit more than the map cost: a bundle of supplies scaled to the price, a held item, a Move Disc, a home decoration or an outfit. Rare discs, rare decor and rare outfits join the pool as you dig up more. After 15 finds, and only after you've beaten Hollowmaw at the Maw, there is a 4% chance of an Omni Core, which never fails to bind.
- **Achievements:** X Marks the Spot (dig up 10 caches) and Home Sweet Node (own 8 decorations).

**Hidden side quests.** Five optional quest chains are tucked into quiet corners of the Network. None of them is needed to finish the game, and every one can be missed. Once you find one, it shows in the Quest Log as a SIDE QUEST. Some steps only work at night, in certain weather, or with a certain Mythcode leading your team. Sleeping skips time if you're waiting for dark.

<details><summary>Hints (spoilers)</summary>

- **Ada's Echo:** something glints in a dead end of Circuit Grove. Reward: Lantern, a one-of-a-kind golden Lunarray with its own move, Old Light, and the Old Netlink (held: +50% EXP).
- **The Swap Meet:** someone in a Glitch City back alley needs a lens. A trade chain through the Static Wastes and Firewall Volcano (in a heat wave). Reward: the secret Mythcode Unicode (Code/Sun) with its signature move Prism Horn.
- **The Stargazer:** a lookout near the Cloud Peaks summit. Stars fall on snowy nights; the Sunken Archive reads them. Reward: the Star Chart (held: moves never miss) and the Stargazer outfit.
- **Beta Build:** an old sign in a Deprecated Fields dead end. Patch notes in the Bazaar and in the Woods at night, then a battle in the Citadel on an inverted type chart. Reward: the Beta Patch (held: super-effective hits deal normal damage).
- **The First Myth:** after The Hollow, a mirror shard on the far Null Shore. More in the Foundry (lead with a Chrome type) and the Threshold at night, then a pool in the Static Sea. Reward: a battle with the legendary Ymirror (Code/Chrome), which you can bind.

Each one also has a secret achievement, and finishing all five earns one more.
</details>

### Easter eggs

Six small secrets are hidden around the game, each with its own hidden achievement. There are no clues in-game beyond a few hints from PIP and a sticky note on a bookshelf.

<details><summary>Where they are (spoilers)</summary>

- **Old School:** on the title screen, enter ↑ ↑ ↓ ↓ ← → ← → B A (B is X), then press A. Unlocks the Retro outfit.
- **Name Game:** name yourself after someone in the game (try VESNA, KADE, MIRA, PIP, LOOPBACK or ARCHITECT) or after the game itself.
- **Best Friends:** chat with PIP at home 30 times. PIP makes you a PIP Plush.
- **Ten Thousand Steps:** take your 10,000th step. A pedometer gift appears.
- **Rubber Duck Debugging:** walk into the two round bushes by the river, east of Professor Vesna's lab in Circuit Grove, ten times. Something squeaks; a Debug Duck falls out.
- **Score Not Found:** score exactly 404 on the home arcade cabinet's SNAKE.EXE (a rare roll).
</details>

Saves are stored in the browser under the key `mythcode-save-v2`.

## Code map

| File           | What it holds |
|----------------|---------------|
| `js/data.js`   | Types, the type chart, moves, species, items, trainers, ASCII maps and music. |
| `js/gifts.js`  | Gift codes and the code that redeems them. |
| `js/art.js`    | The procedural pixel-art engine: creatures, characters and tiles. |
| `js/audio.js`  | WebAudio chiptune music and sound effects. |
| `js/state.js`  | Save data, stat formulas and creature creation. |
| `js/ui.js`     | Input (keyboard and touch), dialog, menus, and the Team, Summary and Codex screens. |
| `js/battle.js` | The battle scene. |
| `js/double.js` | Double battles (extends the battle scene). |
| `js/world.js`  | The overworld, the UI overlay, the title and boot scenes, and game setup. |
| `js/story.js`  | Acts 2 and 3 and the finale: factions, quests, the quest log and scripted scenes (`STORY`, `STORY_ENTER`). |
| `js/sidequests.js` | The five hidden side quests (adds to `QUESTS` and `STORY`). |
| `js/eggs.js` | The easter eggs: title code, name reactions, PIP's plush, pedometer, Debug Duck and the 404 score. |
| `js/shops.js` | Move Discs, the tailors' outfits, home decor and treasure maps (adds to `ITEMS`, `OUTFITS` and `ACHIEVEMENTS`). |
| `tools/playsim.js` | Balance checker, run with Node, not part of the game. It simulates every story battle in order and prints first-try win rates. `node tools/playsim.js 60` |

## Adding gift codes

All gift codes are in `js/gifts.js`, one line each. To add a code, add a line; to remove one, delete it.

```js
TEST:  { items: { core: 10 }, reuse: true, text: 'A test bundle of Cores.' },
TEST2: { creature: { id: 'mimicache', lvl: 5 }, text: 'A test Mythcode.' },
```

- The key is the code. Players can type it in any case. Use only A-Z and 0-9, up to 12 characters.
- A code can give `items` (item ids and counts), a `creature` (`id`, `lvl`, optional `gl: true` for Glitched) and a `flag` (unlocks, such as outfits).
- Codes work once per save unless they have `reuse: true`.
- A typo (unknown item or species) shows as a warning in the browser console when the game loads.
- `TEST` (10 Cores, reusable) and `TEST2` (Mimicache Lv 5, once) are test codes; delete them before release.

## How to extend it

- **Add a creature:** add an entry to `SPECIES` in `js/data.js` and a drawing function to `CREATURES` in `js/art.js`.
- **Add a map:** add an ASCII map to `MAPS`. The legend:
  - `#` walls, trees or city blocks; `~` water; `;` static grass; `=` paths; `_` a bridge over water.
  - `*` a bush, rock, planter or crate; `+` a fence or railing; `!` a lamp post; `"` small ground detail you can walk over.
  - `@` a building's footprint. List each building in the map's `buildings` (`x`, `y`, `w`, `h`, `style`, `door` column, `open: true` for a door you can enter); put a warp digit at the door to lead inside.
  - `^`, `w` and `%` are field-ability tiles; digits are warps; letters are the objects in `objs` (including `cache` pickups and `sign`s with `lines`).
  - Interiors use a theme with a `room` palette in `THEMES` (see `center` and `mart`).
- **Add an item:** add it to `ITEMS` with a `cat` (pocket). Shops list item keys in `STOCK`.

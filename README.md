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

## What's in the game

- 23 species. Each starter has a three-stage line (evolving at Lv 16 and Lv 34). There are also level-up lines, two Shard evolutions (Wispwire and Golemframe) and a legendary Guardian.
- 8 types: Moon, Sun, Storm and Bloom on the myth side; Code, Virus, Chrome and Pulse on the tech side. Super-effective hits do ×1.6 and resisted hits do ×0.625. Moves that match the user's type get ×1.5.
- 4 status conditions, each with its own cure:

  | Status     | Effect                                             | Immune type | Cure      |
  |------------|----------------------------------------------------|-------------|-----------|
  | Overheated | Loses 1/12 of max HP each turn; ATK ×0.75          | Sun         | Coolant   |
  | Dormant    | Sleeps for 1–3 turns                               | none        | Wake Ping |
  | Jammed     | 25% chance to lose its turn; SPD ×0.5              | Pulse       | Defrag    |
  | Corrupted  | 40% chance to use a different move, for 2–5 turns  | Virus       | Antivirus |

  Sys Restore and Restore Terminals cure any status.
- Items are sorted into Bag pockets:
  - **Cores:** Core, Super Core and Hyper Core.
  - **Medicine:** heals, cures and Reboot (revives a fainted Mythcode).
  - **Battle:** ATK, DEF and SPD Chips, and the Escape Key.
  - **Held:** eight type amplifiers (+20% to one type), Regen Cache, Failsafe and Lucky Bit. Give or take them from the Team menu.
  - **Shards:** evolution items.
  - **Key items:** the EXP Share (toggle it ON/OFF in the Bag) and three Sigils.
- Field abilities. Each needs its Sigil plus a Mythcode of a matching type on the team:
  - **Glide** (`^` chasms): Ember Sigil plus a Sun or Storm Mythcode.
  - **Surf** (`w` data-sea): Tempest Sigil plus a Code or Pulse Mythcode.
  - **Decrypt** (`%` sealed gates): Root Sigil plus a Code or Virus Mythcode.

  The Sigils come from Guardians in later zones. For now you can get them from the dev menu.
- 3 zones: Circuit Grove, Glitch Marsh and Server Shrine. They have static-grass encounters, Restore Terminals, Cloud storage, shops with different stock, and hidden data caches.
- Two trainers who block the path (each gives a Shard when beaten), and the Guardian boss Ouroboot.
- A developer menu (backtick key, or DEV in the start menu). It can edit creatures (level, species, moves, status, held item), give credits, items or all key items, teleport, start battles, set story flags, and toggle the encounter rate, sure catch and one-hit KO.

Saves are stored in the browser under the key `mythcode-save-v2`. Saves from the first slice are not carried over.

## Code map

| File           | What it holds |
|----------------|---------------|
| `js/data.js`   | Types, the type chart, moves, species, items, trainers, ASCII maps and music. |
| `js/art.js`    | The procedural pixel-art engine: creatures, characters and tiles. |
| `js/audio.js`  | WebAudio chiptune music and sound effects. |
| `js/state.js`  | Save data, stat formulas and creature creation. |
| `js/ui.js`     | Input (keyboard and touch), dialog, menus, and the Team, Summary and Codex screens. |
| `js/battle.js` | The battle scene. |
| `js/world.js`  | The overworld, the UI overlay, the title and boot scenes, and game setup. |

## How to extend it

- **Add a creature:** add an entry to `SPECIES` in `js/data.js` and a drawing function to `CREATURES` in `js/art.js`.
- **Add a map:** add an ASCII map to `MAPS`. The legend is `#` for walls or trees, `~` for water, `;` for static grass, `=` for paths, `^`/`w`/`%` for field-ability tiles, digits for warps, and letters for the objects listed in `objs` (including `cache` pickups).
- **Add an item:** add it to `ITEMS` with a `cat` (pocket). Shops list item keys in `STOCK`.

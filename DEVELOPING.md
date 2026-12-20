# Developing Mythcode

Notes for working on the game. **This file contains spoilers.** Players should read the [README](README.md) instead.

Mythcode is built with Phaser 3.80.1, bundled in `vendor/` (MIT licence, see `vendor/PHASER-LICENSE.md`), and all art and sound are generated in code. There is no build step: edit the files in `js/` and reload.

## Hosting

The game is a plain static site served by GitHub Pages from the root of the `main` branch. Every push to `main` updates https://shidub.github.io/mythcode/ within a minute or two. To run it locally, serve the folder with any static server (`python3 -m http.server 8000`).

## Dev menu

Press the backtick key (or pick DEV in the start menu) to open the developer menu. It's only available when the game runs on localhost or when the URL ends in `?dev` (for example `https://shidub.github.io/mythcode/?dev`); players on the public site don't see it. It can edit creatures, give credits and items, teleport to any zone, start any battle, toggle story flags, set the encounter rate, time and weather, unlock achievements, and jump to each act and ending for testing.

## Saves

Saves are stored in the browser's localStorage under the key `mythcode-save-v2`.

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
MYCODE:  { items: { core: 10 }, text: 'A bundle of Cores.' },
MYCODE2: { creature: { id: 'mimicache', lvl: 5 }, reuse: true, text: 'A Mythcode. This one works again and again.' },
```

- The key is the code. Players can type it in any case. Use only A-Z and 0-9, up to 12 characters.
- A code can give `items` (item ids and counts), a `creature` (`id`, `lvl`, optional `gl: true` for Glitched) and a `flag` (unlocks, such as outfits).
- Codes work once per save unless they have `reuse: true`.
- A typo (unknown item or species) shows as a warning in the browser console when the game loads.
- The game is public on GitHub Pages, so anyone can read `js/gifts.js`. Don't add codes there that you want kept secret, and avoid reusable codes that give a lot.

## How to extend it

- **Add a creature:** add an entry to `SPECIES` in `js/data.js` and a drawing function to `CREATURES` in `js/art.js`.
- **Add a map:** add an ASCII map to `MAPS`. The legend:
  - `#` walls, trees or city blocks; `~` water; `;` static grass; `=` paths; `_` a bridge over water.
  - `*` a bush, rock, planter or crate; `+` a fence or railing; `!` a lamp post; `"` small ground detail you can walk over.
  - `@` a building's footprint. List each building in the map's `buildings` (`x`, `y`, `w`, `h`, `style`, `door` column, `open: true` for a door you can enter); put a warp digit at the door to lead inside.
  - `^`, `w` and `%` are field-ability tiles; digits are warps; letters are the objects in `objs` (including `cache` pickups and `sign`s with `lines`).
  - Interiors use a theme with a `room` palette in `THEMES` (see `center` and `mart`).
- **Add an item:** add it to `ITEMS` with a `cat` (pocket). Shops list item keys in `STOCK`.

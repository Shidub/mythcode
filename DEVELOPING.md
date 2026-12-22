# Developing Mythcode

Notes for working on the game. **This file contains spoilers.** Players should read the [README](README.md) instead.

Mythcode is built with Phaser 3.80.1, bundled in `vendor/` (MIT licence, see `vendor/PHASER-LICENSE.md`), and all art and sound are generated in code. There is no build step: edit the files in `js/` and reload.

## Hosting

The game is a plain static site served by GitHub Pages from the root of the `main` branch. Every push to `main` updates https://shidub.github.io/mythcode/ within a minute or two. To run it locally, serve the folder with any static server (`python3 -m http.server 8000`).

## Dev menu

The developer menu is **off by default**, for everyone. To switch it on, enter the secret developer code at any Gift Terminal (GIFT CODE). Enter it again to switch it off. The setting is kept in that browser (localStorage key `mythcode-dev`) and applies to every save there, so it survives reloads. While it's on, press the backtick key (or pick DEV in the start menu) to open the menu.

The code isn't written anywhere in the source: `js/dev.js` only keeps a hash of it (`DEV_CODE_HASH`). To change the code, pick a new one (1-12 letters or digits) and put its hash in `DEV_CODE_HASH`:

```bash
node -e "let x=5381;for(const c of process.argv[1].toUpperCase())x=((x*33)^c.charCodeAt(0))>>>0;console.log(x)" NEWCODE
```

A hash like this only stops casual snooping: someone determined could still find the code by trial and error, so don't treat it as real security.

The last tool, `Scripts: case + all snippets`, gives the Script Case at 10 slots, every snippet and 20000 credits.

## Code Scripts

Snippets are permanent once found; scripts are one-shot. A script is 2-4 snippets: exactly one header (its type, and only a Mythcode of that type can run it), at most one damage snippet, at most one modifier, and effects (at most one status). `compileScript(parts)` turns the parts into a move, or `{ err }`:

- **Damage** sets power and base accuracy. `async` (moves first) cuts power to 3/4.
- **Effects** on a damaging script have a chance to land (status 30%, foe stat drops 50%); on a script with no damage they always land if it hits (status-only scripts are 90% accurate).
- **Compile cost** is the sum of the snippets' `cost`. The case holds 5 scripts; Nyx sells 5 upgrades (`CASE_PRICES`) up to 10.

To add a snippet, add it to `SNIPS` and give it a spot in `SNIP_SPOTS` (map, x, y, id). Pick a dead end that isn't next to an object or warp, so the snippet never blocks a path.

## Saves

Saves are stored in the browser's localStorage under the key `mythcode-save-v2`.

`js/backup.js` turns a save into a backup file (JSON: `{ app, kind, v, date, save }`) and reads it back. `readBackup(text)` refuses anything that would crash the game (unknown map, creature or move) and repairs smaller problems, such as unknown items. If you ever change the save format in a way old versions can't read, raise `v`.

Settings (text speed, battle speed, volume) are kept separately under `mythcode-settings`, so they apply to every save in that browser. Battle speed sets the battle scene's `time.timeScale` and `tweens.timeScale`; the overworld always runs at normal speed.

## Tests

The tests in `tests/` play the real game in Chromium: menus, items, shops, scripts, every story chapter and all three endings.

```bash
npm install && npx playwright install chromium
```

```bash
node tests/run.js
```

Run some of them by name (`node tests/run.js backup settings`), several at once with `-j 3`, or part of the list with `--shard 1/4`. Output and screenshots go to `tests/out/`. GitHub runs all of them after every push to `main`; the site updates either way, so check the Actions tab.

Each test prints what it saw, and `tests/run.js` lists the patterns that output must match. To add a test, write `tests/name.js` and add its patterns there.

## Code map

| File           | What it holds |
|----------------|---------------|
| `js/data.js`   | Types, the type chart, moves, species, items, trainers, ASCII maps and music. |
| `js/gifts.js`  | Gift codes and the code that redeems them. |
| `js/art.js`    | The procedural pixel-art engine: creatures, characters and tiles. |
| `js/settings.js` | Text speed, battle speed and volume, and the settings screen. |
| `js/backup.js` | Save backup: the backup window, and reading and checking backup files. |
| `js/audio.js`  | WebAudio chiptune music and sound effects. |
| `js/state.js`  | Save data, stat formulas and creature creation. |
| `js/ui.js`     | Input (keyboard and touch), dialog, menus, and the Team, Summary and Codex screens. |
| `js/battle.js` | The battle scene. |
| `js/double.js` | Double battles (extends the battle scene). |
| `js/world.js`  | The overworld, the UI overlay, the title and boot scenes, and game setup. |
| `js/story.js`  | Acts 2 and 3 and the finale: factions, quests, the quest log and scripted scenes (`STORY`, `STORY_ENTER`). |
| `js/sidequests.js` | The five hidden side quests (adds to `QUESTS` and `STORY`). |
| `js/eggs.js` | The easter eggs: title code, name reactions, PIP's plush, pedometer, Debug Duck and the 404 score. |
| `js/scripts.js` | Code Scripts: the 28 snippets (`SNIPS`) and where they lie (`SNIP_SPOTS`), the compiler at Cloud terminals, the Script Case and Nyx the coder in Glitch City. Compiled scripts become `scr_N` entries in `ITEMS` and `MOVES` (rebuilt by `syncScripts()`), so battles run them like moves. |
| `js/shops.js` | Move Discs, the tailors' outfits, home decor and treasure maps (adds to `ITEMS`, `OUTFITS` and `ACHIEVEMENTS`). |
| `tests/` | Browser tests, not part of the game. See Tests above. |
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

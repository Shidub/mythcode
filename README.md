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

## What's in the first slice

- 18 species across 3 evolution lines for the starters, plus 3 other evolution lines and a legendary Guardian.
- 8 types: Moon, Sun, Storm and Bloom on the myth side; Code, Virus, Chrome and Pulse on the tech side. Super-effective hits do ×1.6 and resisted hits do ×0.625. Moves that match the user's type get ×1.5.
- 3 zones: Circuit Grove, Glitch Marsh and Server Shrine. Each has static-grass encounters, Restore Terminals and Cloud storage.
- Two trainers who block the path, and the Guardian boss Ouroboot, which leads to the ending.
- Post-game: complete the Codex. The Guardian becomes catchable after you beat it.
- A developer menu (backtick key, or DEV in the start menu) for editing creatures, levels, moves, credits, items, teleporting, starting battles, story flags, encounter rate, sure catch and one-hit KO.
- Catching by weakening a creature and throwing a Core, EXP and levels, move learning with a forget prompt, evolution, a shop, and saves stored in the browser.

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
- **Add a map:** add an ASCII map to `MAPS`. The legend is `#` for walls or trees, `~` for water, `;` for static grass, `=` for paths, digits for warps, and letters for the objects listed in `objs`.

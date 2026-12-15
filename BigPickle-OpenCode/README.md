# The Legend of Aerin — Moon Lantern

An original, asset-free, browser-based top-down action adventure inspired by classic 2D Zelda games. All tiles, sprites, music, and sound effects are generated in code — no images, fonts, or audio files are required.

## Run

Open `index.html` directly in a browser, or use the included dependency-free server:

```bash
npm start
```

Then visit <http://localhost:5173>.

## Objective

The Moon Lantern has been stolen. Talk to **Elder Rowan** in Aerin Village, follow the northern road to **Sunken Keep**, find three keys, defeat the Moss Warden, and bring the lantern home.

## Controls

| Action | Keyboard |
| --- | --- |
| Move | Arrow keys or WASD |
| Sword | Space, J, or Z |
| Use item | F or X |
| Talk / open / use | E or Enter |
| Select bombs | 1 |
| Select boomerang | 2 |
| Pause | Esc |
| Toggle sound | M |

Touch controls appear automatically on touch devices.

## Features

- Scrollable overworld with village, lake, forest, roads, NPCs, signs, and enemies
- Nine-room dungeon with locked doors, keys, chests, a cracked wall, and a boss
- Sword combat, bombs, boomerang, enemy projectiles, knockback, and invulnerability frames
- Hearts, rupees, dungeon minimap, dialogue, quest guidance, and synthesized chiptune audio
- Automatic local save with Continue support
- Responsive pixel-art canvas that runs entirely offline

## Files

- `index.html` — page structure and overlays
- `styles.css` — responsive frame and menu styling
- `core.js` — constants, input, synthesized audio
- `world.js` — deterministic overworld and dungeon generation
- `entities.js` — player, enemies, combat, items, effects
- `render-tiles.js` / `render.js` — procedural art and HUD
- `game.js` — quest state, saving, screens, main loop
- `serve.js` — optional local static server

/* Game state, quest flow, saving, UI, and the main loop. */

'use strict';

const SCREENS = ['title-screen', 'pause-screen', 'gameover-screen', 'ending-screen'];

function createGameState() {
  return {
    mode: 'title',
    area: 'overworld',
    roomX: 1,
    roomY: 0,
    player: {
      x: 32 * TILE + TILE / 2,
      y: 27 * TILE + TILE / 2,
      dir: 'up',
      hp: 6,
      maxHp: 6,
      rupees: 0,
      keys: 0,
      bombs: 0,
      hasBombs: false,
      hasBoomerang: false,
      hasLantern: false,
      selectedItem: null,
      walk: 0,
      attackTime: 0,
      attackCooldown: 0,
      itemCooldown: 0,
      invuln: 0,
      knockX: 0,
      knockY: 0
    },
    camera: { x: 0, y: 0 },
    enemies: [],
    projectiles: [],
    bombs: [],
    drops: [],
    particles: [],
    floaters: [],
    dialogue: null,
    toast: null,
    shake: 0,
    fade: 0,
    time: 0,
    elapsed: 0,
    saveTimer: 0,
    musicAcc: 0,
    musicStep: 0,
    transitionLock: 0,
    quest: 'talk',
    bossDefeated: false,
    visited: new Set(['1,0']),
    overworldReturn: null,
    attackId: 0
  };
}

function init() {
  world = createWorld();
  dungeon = createDungeon();
  game = createGameState();
  setupTouchControls();
  bindUI();
  updateContinueButton();
  spawnAreaEnemies();
  updateCamera(true);
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ */
/* Screens and flow                                                   */
/* ------------------------------------------------------------------ */

function showScreen(id) {
  SCREENS.forEach((name) => {
    document.getElementById(name).classList.toggle('visible', name === id);
  });
}

function hideScreens() {
  SCREENS.forEach((name) => document.getElementById(name).classList.remove('visible'));
}

function bindUI() {
  document.getElementById('btn-new').addEventListener('click', () => {
    Sound.unlock();
    Sound.play('menu');
    startNew();
  });
  document.getElementById('btn-continue').addEventListener('click', () => {
    Sound.unlock();
    Sound.play('menu');
    continueGame();
  });
  document.getElementById('btn-resume').addEventListener('click', resumeGame);
  document.getElementById('btn-restart').addEventListener('click', startNew);
  document.getElementById('btn-retry').addEventListener('click', retryGame);
  document.getElementById('btn-title').addEventListener('click', goTitle);
  document.getElementById('btn-ending-title').addEventListener('click', goTitle);
  document.getElementById('btn-free-roam').addEventListener('click', () => {
    hideScreens();
    game.mode = 'playing';
  });
}

function startNew() {
  world = createWorld();
  dungeon = createDungeon();
  game = createGameState();
  game.mode = 'playing';
  hideScreens();
  spawnAreaEnemies();
  updateCamera(true);
  showToast('Speak with Elder Rowan in the village.', 4);
  saveGame();
  Sound.play('menu');
}

function continueGame() {
  const data = readSave();
  if (!data) {
    showToast('No saved journey found.');
    return;
  }
  applySave(data);
  game.mode = 'playing';
  hideScreens();
  spawnAreaEnemies();
  updateCamera(true);
  showToast(game.quest === 'done' ? 'The valley is peaceful.' : 'Journey restored.');
  Sound.play('menu');
}

function retryGame() {
  if (hasSave()) continueGame();
  else startNew();
}

function goTitle() {
  game.mode = 'title';
  game.dialogue = null;
  showScreen('title-screen');
  updateContinueButton();
}

function resumeGame() {
  game.mode = 'playing';
  hideScreens();
  Sound.play('menu');
}

function togglePause() {
  if (game.mode === 'playing') {
    game.mode = 'paused';
    showScreen('pause-screen');
    Sound.play('menu');
  } else if (game.mode === 'paused') {
    resumeGame();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    e.preventDefault();
    if (!e.repeat) togglePause();
  } else if (e.code === 'KeyM' && !e.repeat) {
    const on = Sound.toggle();
    showToast(on ? 'Sound on' : 'Sound off', 1.4);
  } else if (e.code === 'Enter' && game.mode === 'title') {
    startNew();
  }
});

function gameOver() {
  game.mode = 'gameover';
  game.dialogue = null;
  showScreen('gameover-screen');
  Sound.tone(160, 0.6, 'sawtooth', 0.07, 55);
}

function triggerEnding() {
  game.quest = 'done';
  game.mode = 'ending';
  game.dialogue = null;
  hideScreens();
  document.getElementById('ending-stats').textContent =
    `${formatTime(game.elapsed)}  ·  ${game.player.rupees} RUPEES  ·  ${Math.floor(game.player.maxHp / 2)} HEARTS`;
  showScreen('ending-screen');
  Sound.play('fanfare');
  saveGame();
}

/* ------------------------------------------------------------------ */
/* Dialogue, pickups, and interactions                                */
/* ------------------------------------------------------------------ */

function showToast(text, duration = 2.6) {
  if (!game) return;
  game.toast = { text, time: duration, total: duration };
}

function openDialogue(name, text, options = {}) {
  game.dialogue = {
    name,
    full: text,
    shown: 0,
    timer: 0,
    onClose: options.onClose || null,
    color: options.color || null
  };
}

function updateDialogue(dt) {
  const d = game.dialogue;
  d.timer += dt;
  d.shown = Math.min(d.full.length, Math.floor(d.timer * 55));
  if (keyPressed('KeyE', 'Enter', 'Space')) {
    if (d.shown < d.full.length) {
      d.shown = d.full.length;
      Sound.play('menu');
    } else {
      const cb = d.onClose;
      game.dialogue = null;
      Sound.play('menu');
      if (cb) cb();
    }
  }
}

function giveItem(item) {
  const p = game.player;
  switch (item) {
    case 'key':
      p.keys++;
      showToast('You found a small key.');
      Sound.play('key');
      break;
    case 'bombs':
      p.hasBombs = true;
      p.bombs += 5;
      p.selectedItem = 'bombs';
      showToast('Bombs acquired! Press F to throw.');
      Sound.play('chest');
      break;
    case 'boomerang':
      p.hasBoomerang = true;
      p.selectedItem = 'boomerang';
      showToast('Boomerang acquired! Press F to throw.');
      Sound.play('chest');
      break;
    case 'heart':
      p.maxHp += 2;
      p.hp = p.maxHp;
      showToast('Heart container! Life restored.');
      Sound.play('heart');
      break;
    case 'rupees20':
      p.rupees += 20;
      Sound.play('rupee');
      showToast('+20 rupees');
      break;
    case 'rupees30':
      p.rupees += 30;
      Sound.play('rupee');
      showToast('+30 rupees');
      break;
    case 'lantern':
      p.hasLantern = true;
      game.quest = 'return';
      Sound.play('fanfare');
      break;
    default:
      break;
  }
}

function openChest(chest) {
  if (chest.opened) {
    openDialogue('Chest', 'Only dust and echoes remain.');
    return;
  }
  chest.opened = true;
  addParticles(chest.x, chest.y, '#f5c451', 12, 80);
  Sound.play('chest');
  giveItem(chest.item);
  saveGame();
}

function talkToNpc(npc) {
  const q = game.quest;
  if (npc.id === 'elder') {
    if (q === 'talk') {
      openDialogue('Elder Rowan',
        'Aerin, the Moon Lantern has been stolen. Without it, the valley will never see dawn again. The thief fled into Sunken Keep, north of the village.',
        {
          color: '#d9c68b',
          onClose: () => {
            game.quest = 'find';
            showToast('New goal: find the Moon Lantern.', 3.4);
            saveGame();
          }
        });
    } else if (q === 'find') {
      openDialogue('Elder Rowan',
        'Follow the northern road to the rocky passage. Three old keys guard the Warden. Search every chamber, and trust your sword.',
        { color: '#d9c68b' });
    } else if (q === 'return') {
      openDialogue('Elder Rowan',
        'You brought the light back! Aerin will sing of this night for a hundred years.',
        {
          color: '#d9c68b',
          onClose: triggerEnding
        });
    } else {
      openDialogue('Elder Rowan', 'The lantern burns bright. The valley is yours to explore, hero.', { color: '#d9c68b' });
    }
    return;
  }

  const hints = {
    mira: 'I saw a strange green glow near the lake bridge. Slimes have been bold lately, so keep your blade ready.',
    tarn: 'That old keep uses three keys on its deepest gate. One is hidden in a vault, one in a bone hall, and one past the roots.',
    wanderer: 'A cracked wall is still a wall. Something heavy, like a bomb, might convince it otherwise.'
  };
  openDialogue(npc.name, hints[npc.id] || 'The valley is quiet today. Too quiet.', { color: npc.color });
}

function takeLantern() {
  if (!game.bossDefeated) {
    showToast('The Moss Warden still guards the pedestal.');
    Sound.play('blocked');
    return;
  }
  if (game.player.hasLantern) {
    showToast('The lantern is already yours.');
    return;
  }
  giveItem('lantern');
  openDialogue('Moon Lantern',
    'Warm light floods the shrine. The stolen lantern is yours again — now return it to Elder Rowan.',
    { color: '#f5c451' });
  saveGame();
}

function getInteractTargets() {
  const p = game.player;
  const targets = [];
  const add = (type, data, x, y) => targets.push({ type, data, x, y, dist: dist(p.x, p.y, x, y) });

  if (game.area === 'overworld') {
    world.npcs.forEach((n) => add('npc', n, n.x, n.y));
    world.signs.forEach((s) => add('sign', s, s.x, s.y));
    world.chests.forEach((c) => add('chest', c, c.x, c.y));
    add('entrance', null, world.entrance.x, world.entrance.y);
  } else {
    const room = dungeon.rooms[game.roomY][game.roomX];
    room.objects.forEach((o) => add(o.type, o, o.x, o.y));
    room.chests.forEach((c) => {
      const tx = Math.floor(c.x / TILE);
      const ty = Math.floor(c.y / TILE);
      if (room.tiles[ty * room.w + tx] !== T.CRACK) add('chest', c, c.x, c.y);
    });
    const door = findLockedDoorNear(p.x, p.y);
    if (door) {
      add('lockedDoor', door, door.tx * TILE + TILE / 2, door.ty * TILE + TILE / 2);
    }
  }
  return targets.filter((t) => t.dist < 62).sort((a, b) => a.dist - b.dist);
}

function handleInteract() {
  if (!keyPressed('KeyE', 'Enter')) return;
  const target = getInteractTargets()[0];
  if (!target) return;

  switch (target.type) {
    case 'npc':
      talkToNpc(target.data);
      break;
    case 'sign':
      openDialogue('Sign', target.data.text, { color: '#9fbcb2' });
      break;
    case 'chest':
      openChest(target.data);
      break;
    case 'entrance':
      enterDungeon();
      break;
    case 'exit':
      exitDungeon();
      break;
    case 'pedestal':
      takeLantern();
      break;
    case 'lockedDoor':
      if (game.player.keys >= target.data.need) {
        game.player.keys -= target.data.need;
        unlockDoor(target.data);
      } else {
        showToast(`The gate needs ${target.data.need} keys.`);
        Sound.play('blocked');
      }
      break;
    default:
      break;
  }
}

/* ------------------------------------------------------------------ */
/* Area transitions and camera                                        */
/* ------------------------------------------------------------------ */

function clearTransients() {
  game.drops = [];
  game.projectiles = [];
  game.bombs = [];
}

function enterDungeon() {
  const p = game.player;
  game.overworldReturn = { x: p.x, y: p.y };
  game.area = 'dungeon';
  game.roomX = 1;
  game.roomY = 0;
  p.x = 15 * TILE + TILE / 2;
  p.y = 13 * TILE + TILE / 2;
  p.dir = 'up';
  game.camera.x = 0;
  game.camera.y = 0;
  game.fade = 1;
  game.transitionLock = 0.5;
  game.dialogue = null;
  clearTransients();
  dungeon.rooms[0][1].visited = true;
  spawnAreaEnemies();
  showToast('Sunken Keep', 3);
  Sound.play('door');
  saveGame();
}

function exitDungeon() {
  game.area = 'overworld';
  game.player.x = 47 * TILE + TILE / 2;
  game.player.y = 8 * TILE + TILE / 2;
  game.player.dir = 'down';
  game.fade = 1;
  game.transitionLock = 0.5;
  game.dialogue = null;
  clearTransients();
  spawnAreaEnemies();
  updateCamera(true);
  showToast('Aerin Valley', 2.5);
  Sound.play('door');
  saveGame();
}

function checkDungeonTransition(mv) {
  if (game.area !== 'dungeon' || game.transitionLock > 0) return;
  const p = game.player;
  const room = dungeon.rooms[game.roomY][game.roomX];
  let nx = game.roomX;
  let ny = game.roomY;
  let px = p.x;
  let py = p.y;

  if (mv.y < 0 && p.y < 26 && room.tiles[Math.floor(p.x / TILE)] === T.DOOR) {
    ny--;
    py = VIEW_H - 48;
  } else if (mv.y > 0 && p.y > VIEW_H - 26 &&
             room.tiles[(room.h - 1) * room.w + Math.floor(p.x / TILE)] === T.DOOR) {
    ny++;
    py = 48;
  } else if (mv.x < 0 && p.x < 26 && room.tiles[Math.floor(p.y / TILE) * room.w] === T.DOOR) {
    nx--;
    px = VIEW_W - 48;
  } else if (mv.x > 0 && p.x > VIEW_W - 26 &&
             room.tiles[Math.floor(p.y / TILE) * room.w + room.w - 1] === T.DOOR) {
    nx++;
    px = 48;
  } else {
    return;
  }

  if (nx < 0 || nx >= dungeon.w || ny < 0 || ny >= dungeon.h) return;
  game.roomX = nx;
  game.roomY = ny;
  p.x = px;
  p.y = py;
  game.fade = 0.75;
  game.transitionLock = 0.45;
  clearTransients();
  dungeon.rooms[ny][nx].visited = true;
  spawnAreaEnemies();
  showToast(dungeon.rooms[ny][nx].name, 1.8);
  saveGame();
}

function updateCamera(instant = false, dt = 0) {
  if (game.area === 'dungeon') {
    game.camera.x = 0;
    game.camera.y = 0;
    return;
  }
  const b = { w: world.w * TILE, h: world.h * TILE };
  const tx = clamp(game.player.x - VIEW_W / 2, 0, b.w - VIEW_W);
  const ty = clamp(game.player.y - VIEW_H / 2, 0, b.h - VIEW_H);
  if (instant) {
    game.camera.x = tx;
    game.camera.y = ty;
  } else {
    const t = 1 - Math.exp(-dt * 9);
    game.camera.x = lerp(game.camera.x, tx, t);
    game.camera.y = lerp(game.camera.y, ty, t);
  }
}

/* ------------------------------------------------------------------ */
/* Saving                                                             */
/* ------------------------------------------------------------------ */

function tileDiffs(map, fresh) {
  const diffs = [];
  for (let i = 0; i < map.tiles.length; i++) {
    if (map.tiles[i] !== fresh.tiles[i]) diffs.push([i, map.tiles[i]]);
  }
  return diffs;
}

function applyTileDiffs(map, diffs) {
  if (!Array.isArray(diffs)) return;
  for (const [i, t] of diffs) {
    if (i >= 0 && i < map.tiles.length) map.tiles[i] = t;
  }
}

function serializeState() {
  const p = game.player;
  const freshWorld = createWorld();
  const rooms = [];
  for (let y = 0; y < 3; y++) {
    rooms[y] = [];
    for (let x = 0; x < 3; x++) {
      const room = dungeon.rooms[y][x];
      const freshRoom = makeDungeonRoom(x, y);
      rooms[y][x] = {
        chests: room.chests.map((c) => ({ id: c.id, opened: c.opened })),
        enemies: room.enemies.map((e) => ({ id: e.id, dead: e.dead })),
        rewardGiven: room.rewardGiven,
        rewardClaimed: room.rewardClaimed,
        locks: Object.fromEntries(Object.entries(room.locks)),
        visited: room.visited,
        diffs: tileDiffs(room, freshRoom)
      };
    }
  }

  return {
    version: 1,
    area: game.area,
    roomX: game.roomX,
    roomY: game.roomY,
    player: {
      x: p.x, y: p.y, dir: p.dir,
      hp: p.hp, maxHp: p.maxHp,
      rupees: p.rupees, keys: p.keys, bombs: p.bombs,
      hasBombs: p.hasBombs, hasBoomerang: p.hasBoomerang,
      hasLantern: p.hasLantern, selectedItem: p.selectedItem
    },
    quest: game.quest,
    bossDefeated: game.bossDefeated,
    elapsed: game.elapsed,
    visited: [...game.visited],
    world: {
      chests: world.chests.map((c) => ({ id: c.id, opened: c.opened })),
      enemies: world.enemies.map((e) => ({ id: e.id, dead: e.dead })),
      diffs: tileDiffs(world, freshWorld)
    },
    rooms
  };
}

function hasSave() {
  try {
    return !!localStorage.getItem(SAVE_KEY);
  } catch (_) {
    return false;
  }
}

function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function saveGame() {
  try {
    const data = serializeState();
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    game.saveTimer = 0;
    updateContinueButton();
  } catch (_) {
    /* Storage may be unavailable; the game still works. */
  }
}

function updateContinueButton() {
  const btn = document.getElementById('btn-continue');
  if (btn) btn.disabled = !hasSave();
}

function applySave(data) {
  world = createWorld();
  dungeon = createDungeon();
  game = createGameState();

  game.area = data.area === 'dungeon' ? 'dungeon' : 'overworld';
  game.roomX = clamp(data.roomX || 0, 0, 2);
  game.roomY = clamp(data.roomY || 0, 0, 2);
  Object.assign(game.player, data.player || {});
  game.player.walk = 0;
  game.player.attackTime = 0;
  game.player.attackCooldown = 0;
  game.player.itemCooldown = 0;
  game.player.invuln = 0;
  game.player.knockX = 0;
  game.player.knockY = 0;

  game.quest = data.quest || 'talk';
  game.bossDefeated = !!data.bossDefeated;
  game.elapsed = data.elapsed || 0;
  game.visited = new Set(Array.isArray(data.visited) ? data.visited : ['1,0']);

  if (data.world) {
    applyTileDiffs(world, data.world.diffs);
    (data.world.chests || []).forEach((saved) => {
      const c = world.chests.find((item) => item.id === saved.id);
      if (c) c.opened = !!saved.opened;
    });
    (data.world.enemies || []).forEach((saved) => {
      const e = world.enemies.find((item) => item.id === saved.id);
      if (e) e.dead = !!saved.dead;
    });
  }

  if (Array.isArray(data.rooms)) {
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 3; x++) {
        const savedRoom = data.rooms[y] && data.rooms[y][x];
        if (!savedRoom) continue;
        const room = dungeon.rooms[y][x];
        applyTileDiffs(room, savedRoom.diffs);
        room.visited = !!savedRoom.visited;
        room.rewardGiven = !!savedRoom.rewardGiven;
        room.rewardClaimed = !!savedRoom.rewardClaimed;
        room.locks = {};
        Object.entries(savedRoom.locks || {}).forEach(([i, need]) => {
          const index = Number(i);
          if (room.tiles[index] === T.LOCKED) room.locks[index] = need;
        });
        (savedRoom.chests || []).forEach((saved) => {
          const c = room.chests.find((item) => item.id === saved.id);
          if (c) c.opened = !!saved.opened;
        });
        (savedRoom.enemies || []).forEach((saved) => {
          const e = room.enemies.find((item) => item.id === saved.id);
          if (e) e.dead = !!saved.dead;
        });
      }
    }
  }

  dungeon.rooms[game.roomY][game.roomX].visited = true;
  game.projectiles = [];
  game.bombs = [];
  game.drops = [];
  game.particles = [];
  game.floaters = [];
}

/* ------------------------------------------------------------------ */
/* Update loop                                                        */
/* ------------------------------------------------------------------ */

function updatePlaying(dt) {
  if (game.transitionLock > 0) game.transitionLock = Math.max(0, game.transitionLock - dt);

  if (game.dialogue) {
    updateDialogue(dt);
    updateEffects(dt);
    updateCamera(false, dt);
    return;
  }

  const mv = moveVector();
  updatePlayer(dt);
  if (game.mode !== 'playing') return;
  updateEnemies(dt);
  updateProjectiles(dt);
  updateBombs(dt);
  updateDrops(dt);
  updateEffects(dt);
  checkDungeonTransition(mv);
  handleInteract();
  updateCamera(false, dt);

  game.saveTimer += dt;
  if (game.saveTimer > 12) saveGame();
}

let lastFrame = performance.now();

function loop(now) {
  const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
  lastFrame = now;
  game.time += dt;
  game.shake = Math.max(0, game.shake - dt * 2.6);
  game.fade = Math.max(0, game.fade - dt * 2.2);

  if (game.toast) game.toast.time = Math.max(0, game.toast.time - dt);

  if (game.mode === 'playing') {
    game.elapsed += dt;
    updatePlaying(dt);
    game.musicAcc += dt;
    if (game.musicAcc > 0.31) {
      game.musicAcc -= 0.31;
      Sound.musicTick(game.musicStep++);
    }
  }

  render();
  pressed.clear();
  requestAnimationFrame(loop);
}

init();

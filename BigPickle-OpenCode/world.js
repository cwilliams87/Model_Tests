/* Procedural overworld and dungeon room construction. */

'use strict';

function createWorld() {
  const rng = mulberry32(0xA17E2);
  const w = 64;
  const h = 44;
  const tiles = new Uint8Array(w * h);
  const reserved = new Set();
  const idx = (x, y) => y * w + x;
  const inBounds = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const set = (x, y, t) => {
    if (inBounds(x, y)) tiles[idx(x, y)] = t;
  };
  const get = (x, y) => (inBounds(x, y) ? tiles[idx(x, y)] : T.ROCK);
  const rect = (x, y, rw, rh, t) => {
    for (let yy = y; yy < y + rh; yy++) {
      for (let xx = x; xx < x + rw; xx++) set(xx, yy, t);
    }
  };
  const reserve = (x, y, rw, rh) => {
    for (let yy = y; yy < y + rh; yy++) {
      for (let xx = x; xx < x + rw; xx++) reserved.add(idx(xx, yy));
    }
  };

  tiles.fill(T.GRASS);

  /* Lake and bridge. */
  const lake = { x: 12, y: 12, rx: 6.2, ry: 5.2 };
  for (let y = 5; y <= 19; y++) {
    for (let x = 4; x <= 21; x++) {
      const d = ((x - lake.x) / lake.rx) ** 2 + ((y - lake.y) / lake.ry) ** 2;
      if (d <= 1) set(x, y, T.WATER);
      else if (d <= 1.35) set(x, y, T.SAND);
    }
  }
  rect(8, 12, 9, 1, T.BRIDGE);
  reserve(7, 11, 11, 3);
  reserve(4, 5, 18, 15);

  /* Main roads. */
  rect(31, 5, 2, 35, T.PATH);
  rect(5, 23, 49, 2, T.PATH);
  rect(46, 6, 2, 18, T.PATH);
  rect(12, 17, 2, 7, T.PATH);
  rect(28, 25, 2, 10, T.PATH);
  rect(36, 25, 2, 8, T.PATH);
  reserve(30, 4, 4, 37);
  reserve(4, 22, 51, 4);
  reserve(45, 5, 4, 20);
  reserve(11, 16, 4, 9);
  reserve(27, 24, 4, 12);
  reserve(35, 24, 4, 10);

  /* Village buildings. */
  const building = (x, y, bw, bh) => {
    rect(x, y, bw, bh, T.WALL);
    rect(x + 1, y + 1, bw - 2, bh - 2, T.FLOOR);
    reserve(x, y, bw, bh);
  };
  building(23, 27, 5, 4);
  building(38, 27, 5, 4);
  building(23, 35, 4, 4);
  building(39, 34, 6, 4);

  /* Dungeon entrance. */
  set(47, 6, T.ENTRANCE);
  rect(45, 4, 6, 5, T.ROCK);
  set(47, 6, T.ENTRANCE);
  set(46, 5, T.WALL);
  set(48, 5, T.WALL);
  /* Leave a short approach so the entrance is actually reachable. */
  set(47, 7, T.PATH);
  set(47, 8, T.PATH);
  set(46, 7, T.WALL);
  set(48, 7, T.WALL);
  reserve(44, 3, 8, 7);

  /* Forests, shrubs, flowers, and stones. */
  const clusters = [
    { x: 8, y: 7, r: 10, type: 'tree' },
    { x: 54, y: 10, r: 10, type: 'tree' },
    { x: 9, y: 33, r: 10, type: 'tree' },
    { x: 55, y: 34, r: 10, type: 'tree' },
    { x: 44, y: 39, r: 7, type: 'rock' },
    { x: 18, y: 5, r: 6, type: 'tree' }
  ];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (reserved.has(idx(x, y)) || get(x, y) !== T.GRASS) continue;
      let strength = 0;
      let type = 'tree';
      for (const c of clusters) {
        const d = Math.hypot(x - c.x, y - c.y) / c.r;
        if (d < 1) {
          strength = Math.max(strength, 1 - d);
          type = c.type;
        }
      }
      if (strength > 0 && rng() < strength * 0.52) {
        if (type === 'rock') set(x, y, rng() < 0.72 ? T.ROCK : T.BUSH);
        else set(x, y, rng() < 0.74 ? T.TREE : T.BUSH);
      } else if (rng() < 0.035) {
        set(x, y, rng() < 0.7 ? T.FLOWER : T.BUSH);
      }
    }
  }

  /* A few clearings so every enemy has room to move. */
  [[17, 17], [41, 16], [15, 29], [49, 29], [54, 20], [36, 37], [20, 37], [48, 35], [52, 12], [14, 20]].forEach(([x, y]) => {
    for (let yy = y - 1; yy <= y + 1; yy++) {
      for (let xx = x - 1; xx <= x + 1; xx++) {
        if (get(xx, yy) === T.TREE || get(xx, yy) === T.BUSH) set(xx, yy, T.GRASS);
      }
    }
  });

  const px = (tx) => tx * TILE + TILE / 2;
  const npcs = [
    {
      id: 'elder',
      name: 'Elder Rowan',
      x: px(30),
      y: px(25),
      color: '#d9c68b',
      kind: 'elder'
    },
    {
      id: 'mira',
      name: 'Mira the Gardener',
      x: px(26),
      y: px(24),
      color: '#d17c68',
      kind: 'villager'
    },
    {
      id: 'tarn',
      name: 'Tarn the Smith',
      x: px(40),
      y: px(25),
      color: '#7fa6c9',
      kind: 'villager'
    },
    {
      id: 'wanderer',
      name: 'Wayfarer',
      x: px(33),
      y: px(12),
      color: '#8d7bc2',
      kind: 'villager'
    }
  ];

  const signs = [
    { id: 'sign-town', x: px(29), y: px(28), text: 'AERIN VILLAGE\nPopulation: brave, mostly.' },
    { id: 'sign-cross', x: px(32), y: px(22), text: 'NORTH: Sunken Keep\nSOUTH: Old Orchard' },
    { id: 'sign-lake', x: px(12), y: px(18), text: 'Silver Lake\nPlease do not feed the slimes.' }
  ];

  const chests = [
    { id: 'ow-chest-1', x: px(14), y: px(20), item: 'rupees20', opened: false },
    { id: 'ow-chest-2', x: px(55), y: px(20), item: 'heart', opened: false }
  ];

  const enemies = [
    { id: 'ow-1', type: 'slime', x: px(17), y: px(17) },
    { id: 'ow-2', type: 'slime', x: px(20), y: px(18) },
    { id: 'ow-3', type: 'bat', x: px(41), y: px(16) },
    { id: 'ow-4', type: 'skeleton', x: px(43), y: px(19) },
    { id: 'ow-5', type: 'slime', x: px(15), y: px(29) },
    { id: 'ow-6', type: 'bat', x: px(49), y: px(29) },
    { id: 'ow-7', type: 'knight', x: px(55), y: px(20) },
    { id: 'ow-8', type: 'skeleton', x: px(36), y: px(37) },
    { id: 'ow-9', type: 'slime', x: px(20), y: px(37) },
    { id: 'ow-10', type: 'knight', x: px(48), y: px(35) },
    { id: 'ow-11', type: 'bat', x: px(9), y: px(21) },
    { id: 'ow-12', type: 'slime', x: px(34), y: px(12) },
    { id: 'ow-13', type: 'skeleton', x: px(52), y: px(12) }
  ].map((e) => ({ ...e, dead: false }));

  return {
    w,
    h,
    tiles,
    npcs,
    signs,
    chests,
    enemies,
    entrance: { x: px(47), y: px(7) }
  };
}

function makeDungeonRoom(rx, ry) {
  const rw = 30;
  const rh = 18;
  const tiles = new Uint8Array(rw * rh);
  tiles.fill(T.DUNG_WALL);
  for (let y = 1; y < rh - 1; y++) {
    for (let x = 1; x < rw - 1; x++) tiles[y * rw + x] = T.DUNG_FLOOR;
  }

  const room = {
    x: rx,
    y: ry,
    w: rw,
    h: rh,
    tiles,
    locks: {},
    chests: [],
    enemies: [],
    objects: [],
    rewardKeyOnClear: false,
    rewardGiven: false,
    rewardClaimed: false,
    visited: false,
    name: ROOM_NAMES[`${rx},${ry}`] || 'Dungeon Room'
  };

  const setDoor = (tx, ty, need = 0) => {
    const i = ty * rw + tx;
    if (need > 0) {
      tiles[i] = T.LOCKED;
      room.locks[i] = need;
    } else {
      tiles[i] = T.DOOR;
    }
  };

  if (ry > 0) {
    setDoor(14, 0);
    setDoor(15, 0);
  }
  if (ry < 2) {
    setDoor(14, rh - 1);
    setDoor(15, rh - 1);
  }
  if (rx > 0) {
    setDoor(0, 8);
    setDoor(0, 9);
  }
  if (rx < 2) {
    setDoor(rw - 1, 8);
    setDoor(rw - 1, 9);
  }

  /* The Warden's Gate needs three keys. */
  if (rx === 1 && ry === 2) {
    setDoor(rw - 1, 8, 3);
    setDoor(rw - 1, 9, 3);
  }

  if (!(rx === 2 && ry === 1) && !(rx === 2 && ry === 2)) {
    [[3, 3], [26, 3], [3, 14], [26, 14]].forEach(([x, y]) => {
      tiles[y * rw + x] = T.STATUE;
    });
  }

  const px = (tx) => tx * TILE + TILE / 2;
  const addEnemy = (id, type, tx, ty) => {
    room.enemies.push({ id, type, x: px(tx), y: px(ty), dead: false });
  };
  const addChest = (id, item, tx, ty) => {
    room.chests.push({ id, item, x: px(tx), y: px(ty), opened: false });
  };

  switch (`${rx},${ry}`) {
    case '1,0':
      room.objects.push({ type: 'exit', x: px(15), y: px(15) });
      addEnemy('d-entry-1', 'slime', 10, 9);
      addEnemy('d-entry-2', 'slime', 20, 11);
      break;
    case '0,0':
      addChest('d-vault-key', 'key', 15, 9);
      break;
    case '2,0':
      addChest('d-armory-bombs', 'bombs', 15, 9);
      addEnemy('d-armory-1', 'bat', 9, 12);
      break;
    case '0,1':
      addChest('d-moss-rupees', 'rupees30', 24, 9);
      addEnemy('d-moss-1', 'slime', 8, 9);
      addEnemy('d-moss-2', 'slime', 12, 12);
      break;
    case '1,1':
      room.rewardKeyOnClear = true;
      addEnemy('d-bones-1', 'skeleton', 10, 5);
      addEnemy('d-bones-2', 'skeleton', 20, 5);
      addEnemy('d-bones-3', 'slime', 10, 12);
      addEnemy('d-bones-4', 'bat', 21, 12);
      break;
    case '2,1': {
      /* A cracked wall hides the boomerang. */
      for (let x = 25; x <= 28; x++) tiles[2 * rw + x] = T.DUNG_WALL;
      tiles[2 * rw + 27] = T.CRACK;
      tiles[3 * rw + 27] = T.DUNG_FLOOR;
      addChest('d-hidden-boomerang', 'boomerang', 27, 2);
      addEnemy('d-alcove-1', 'bat', 10, 8);
      addEnemy('d-alcove-2', 'slime', 18, 13);
      break;
    }
    case '0,2':
      addChest('d-root-key', 'key', 25, 13);
      addEnemy('d-root-1', 'knight', 10, 7);
      addEnemy('d-root-2', 'slime', 18, 12);
      addEnemy('d-root-3', 'bat', 23, 5);
      break;
    case '1,2':
      addEnemy('d-gate-1', 'skeleton', 10, 9);
      addEnemy('d-gate-2', 'bat', 21, 6);
      addEnemy('d-gate-3', 'skeleton', 21, 13);
      break;
    case '2,2':
      room.objects.push({ type: 'pedestal', x: px(15), y: px(7) });
      addEnemy('boss-warden', 'boss', 15, 11);
      break;
    default:
      break;
  }

  return room;
}

function createDungeon() {
  const rooms = [];
  for (let y = 0; y < 3; y++) {
    rooms[y] = [];
    for (let x = 0; x < 3; x++) rooms[y][x] = makeDungeonRoom(x, y);
  }
  return { w: 3, h: 3, rooms };
}

function currentMap() {
  if (!game) return null;
  if (game.area === 'overworld') return world;
  const room = dungeon.rooms[game.roomY][game.roomX];
  return room;
}

function mapBounds() {
  if (game.area === 'overworld') return { w: world.w * TILE, h: world.h * TILE };
  return { w: VIEW_W, h: VIEW_H };
}

function getTile(tx, ty) {
  const map = currentMap();
  if (!map) return T.ROCK;
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return T.ROCK;
  return map.tiles[ty * map.w + tx];
}

function setTile(tx, ty, tile) {
  const map = currentMap();
  if (!map || tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return;
  map.tiles[ty * map.w + tx] = tile;
}

function isSolidTile(tile) {
  switch (tile) {
    case T.TREE:
    case T.WATER:
    case T.ROCK:
    case T.BUSH:
    case T.WALL:
    case T.DUNG_WALL:
    case T.LOCKED:
    case T.CRACK:
    case T.STATUE:
      return true;
    default:
      return false;
  }
}

function circleHitsSolid(x, y, r) {
  const b = mapBounds();
  const points = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
    [x, y - r], [x, y + r], [x - r, y], [x + r, y]
  ];
  for (const [px, py] of points) {
    if (px < 0 || py < 0 || px >= b.w || py >= b.h) return true;
    if (isSolidTile(getTile(Math.floor(px / TILE), Math.floor(py / TILE)))) return true;
  }
  return false;
}

function moveEntity(ent, dx, dy, r) {
  if (dx && !circleHitsSolid(ent.x + dx, ent.y, r)) ent.x += dx;
  if (dy && !circleHitsSolid(ent.x, ent.y + dy, r)) ent.y += dy;
}

function tileIndexForRoom(tx, ty) {
  return ty * VIEW_W / TILE + tx;
}

function findLockedDoorNear(x, y) {
  if (game.area !== 'dungeon') return null;
  const room = dungeon.rooms[game.roomY][game.roomX];
  const minX = clamp(Math.floor((x - 72) / TILE), 0, room.w - 1);
  const maxX = clamp(Math.floor((x + 72) / TILE), 0, room.w - 1);
  const minY = clamp(Math.floor((y - 72) / TILE), 0, room.h - 1);
  const maxY = clamp(Math.floor((y + 72) / TILE), 0, room.h - 1);
  let best = null;
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      const i = ty * room.w + tx;
      if (room.tiles[i] !== T.LOCKED) continue;
      const cx = tx * TILE + TILE / 2;
      const cy = ty * TILE + TILE / 2;
      const d = dist(x, y, cx, cy);
      if (d < 62 && (!best || d < best.dist)) {
        best = { tx, ty, index: i, need: room.locks[i] || 1, dist: d };
      }
    }
  }
  return best;
}

function unlockDoor(door) {
  const room = dungeon.rooms[game.roomY][game.roomX];
  room.tiles[door.index] = T.DOOR;
  delete room.locks[door.index];
  Sound.play('door');
  showToast('The lock clicks open.');
  saveGame();
}

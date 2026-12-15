/* Tile and sprite drawing helpers. All art is generated in code. */

'use strict';

function fill(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawShadow(x, y, rx, ry) {
  ctx.fillStyle = 'rgba(8, 18, 14, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTile(tile, px, py, tx, ty, time) {
  const h = hash2(tx, ty);
  switch (tile) {
    case T.GRASS: {
      fill(px, py, TILE, TILE, h > 0.5 ? '#4d9a4f' : '#519e52');
      fill(px + 4 + (h * 17 | 0), py + 7, 3, 2, '#68b765');
      fill(px + 18, py + 21 + (h * 6 | 0), 4, 2, '#3d8443');
      if (h > 0.72) fill(px + 23, py + 5, 2, 4, '#7ac674');
      break;
    }
    case T.PATH: {
      fill(px, py, TILE, TILE, '#b99765');
      fill(px, py, TILE, 2, '#cbaa77');
      fill(px + 4, py + 11, 3, 2, '#9f7f54');
      fill(px + 20, py + 24, 4, 2, '#a38458');
      if (h > 0.5) fill(px + 14, py + 5, 2, 2, '#d8bb87');
      break;
    }
    case T.SAND: {
      fill(px, py, TILE, TILE, '#d7c078');
      fill(px + 6, py + 9, 3, 2, '#e5d18d');
      fill(px + 22, py + 22, 2, 2, '#bda35e');
      break;
    }
    case T.WATER: {
      fill(px, py, TILE, TILE, '#3976a6');
      const wave = Math.sin(time * 2.4 + tx * 0.7 + ty * 1.1);
      const wy = py + 8 + Math.round(wave * 3);
      fill(px + 3, wy, 11, 2, '#68a9ca');
      fill(px + 18, wy + 9, 9, 2, '#5b9ec1');
      if (h > 0.6) fill(px + 12, py + 25, 5, 2, '#84c2d8');
      break;
    }
    case T.BRIDGE: {
      fill(px, py, TILE, TILE, '#3976a6');
      fill(px, py + 2, TILE, 28, '#8a603b');
      for (let i = 0; i < 4; i++) fill(px + 1, py + 4 + i * 7, TILE - 2, 5, i % 2 ? '#a87546' : '#9a6a40');
      fill(px, py + 2, 2, 28, '#68472d');
      fill(px + TILE - 2, py + 2, 2, 28, '#68472d');
      break;
    }
    case T.TREE: {
      drawTile(T.GRASS, px, py, tx, ty, time);
      fill(px + 13, py + 18, 6, 12, '#6b4b2f');
      fill(px + 8, py + 3, 17, 18, '#1f6b3a');
      fill(px + 4, py + 8, 24, 12, '#267d43');
      fill(px + 10, py + 1, 13, 8, '#2f914e');
      fill(px + 8, py + 6, 4, 3, '#48a85f');
      break;
    }
    case T.BUSH: {
      drawTile(T.GRASS, px, py, tx, ty, time);
      fill(px + 5, py + 15, 22, 12, '#1f6e3c');
      fill(px + 8, py + 10, 17, 14, '#2b8a48');
      fill(px + 12, py + 7, 10, 10, '#39a457');
      fill(px + 9, py + 12, 3, 3, '#63c476');
      break;
    }
    case T.FLOWER: {
      drawTile(T.GRASS, px, py, tx, ty, time);
      fill(px + 15, py + 14, 2, 10, '#2d8b45');
      const c = h > 0.5 ? '#e26d78' : '#e8c852';
      fill(px + 13, py + 10, 6, 6, c);
      fill(px + 15, py + 12, 2, 2, '#fff2b6');
      break;
    }
    case T.ROCK: {
      drawTile(T.GRASS, px, py, tx, ty, time);
      fill(px + 5, py + 11, 23, 16, '#6a7277');
      fill(px + 9, py + 7, 16, 8, '#899398');
      fill(px + 8, py + 22, 19, 5, '#4d575d');
      fill(px + 12, py + 10, 4, 3, '#a5afb2');
      break;
    }
    case T.WALL: {
      fill(px, py, TILE, TILE, '#6a6d72');
      for (let row = 0; row < 4; row++) {
        fill(px, py + row * 8, TILE, 2, '#4a4e54');
        const off = row % 2 ? 0 : 8;
        fill(px + off, py + row * 8, 2, 8, '#4a4e54');
        fill(px + off + 16, py + row * 8, 2, 8, '#4a4e54');
      }
      fill(px + 3, py + 4, 4, 2, '#85898d');
      break;
    }
    case T.FLOOR: {
      fill(px, py, TILE, TILE, '#8a6a4c');
      fill(px + 1, py + 2, TILE - 2, 28, '#a07b55');
      fill(px, py + 15, TILE, 2, '#76593f');
      fill(px + 8, py + 3, 2, 11, '#8b6849');
      break;
    }
    case T.ENTRANCE: {
      drawTile(T.ROCK, px, py, tx, ty, time);
      fill(px + 6, py + 18, 20, 12, '#2a3038');
      fill(px + 8, py + 6, 16, 17, '#111820');
      fill(px + 11, py + 10, 10, 14, '#060a0e');
      fill(px + 4, py + 26, 24, 4, '#7b8288');
      fill(px + 9, py + 30, 14, 2, '#575e64');
      break;
    }
    case T.DUNG_WALL: {
      fill(px, py, TILE, TILE, '#3b4750');
      for (let row = 0; row < 4; row++) {
        fill(px, py + row * 8, TILE, 2, '#26313a');
        const off = row % 2 ? 0 : 10;
        fill(px + off, py + row * 8, 2, 8, '#26313a');
        fill(px + off + 20, py + row * 8, 2, 8, '#26313a');
      }
      if (h > 0.55) fill(px + 3, py + 5, 5, 3, '#4d715a');
      break;
    }
    case T.DUNG_FLOOR: {
      fill(px, py, TILE, TILE, '#4a5159');
      fill(px + 1, py + 1, 30, 30, '#565e66');
      fill(px, py + 16, TILE, 1, '#3b434b');
      fill(px + 16, py, 1, TILE, '#3b434b');
      if (h > 0.7) {
        fill(px + 7, py + 9, 5, 1, '#414950');
        fill(px + 12, py + 10, 1, 4, '#414950');
      }
      break;
    }
    case T.DOOR: {
      drawTile(T.DUNG_WALL, px, py, tx, ty, time);
      fill(px + 6, py + 2, 20, 30, '#1a2128');
      fill(px + 9, py + 4, 14, 28, '#5d3b2c');
      fill(px + 12, py + 9, 8, 23, '#7a5035');
      fill(px + 22, py + 17, 3, 3, '#d7b35c');
      break;
    }
    case T.LOCKED: {
      drawTile(T.DOOR, px, py, tx, ty, time);
      fill(px + 11, py + 14, 11, 10, '#c8a94f');
      fill(px + 14, py + 11, 5, 5, '#c8a94f');
      fill(px + 15, py + 17, 3, 4, '#3a2a20');
      break;
    }
    case T.CRACK: {
      drawTile(T.DUNG_WALL, px, py, tx, ty, time);
      fill(px + 15, py + 3, 2, 8, '#1b232b');
      fill(px + 11, py + 10, 5, 2, '#1b232b');
      fill(px + 8, py + 11, 2, 8, '#1b232b');
      fill(px + 10, py + 18, 5, 2, '#1b232b');
      fill(px + 14, py + 19, 2, 7, '#1b232b');
      fill(px + 20, py + 15, 6, 2, '#1b232b');
      break;
    }
    case T.STATUE: {
      drawTile(T.DUNG_FLOOR, px, py, tx, ty, time);
      fill(px + 8, py + 24, 16, 6, '#3c454d');
      fill(px + 11, py + 12, 10, 13, '#737d84');
      fill(px + 9, py + 6, 14, 8, '#8b949a');
      fill(px + 12, py + 9, 3, 3, '#e0c36a');
      fill(px + 18, py + 9, 3, 3, '#e0c36a');
      break;
    }
    case T.EXIT: {
      drawTile(T.DUNG_FLOOR, px, py, tx, ty, time);
      fill(px + 6, py + 5, 20, 23, '#20282f');
      fill(px + 9, py + 8, 14, 18, '#10171d');
      fill(px + 11, py + 22, 10, 5, '#78838b');
      fill(px + 12, py + 17, 8, 4, '#8d98a0');
      fill(px + 13, py + 12, 6, 4, '#a1acb3');
      break;
    }
    case T.PEDESTAL: {
      drawTile(T.DUNG_FLOOR, px, py, tx, ty, time);
      fill(px + 9, py + 20, 14, 9, '#737d84');
      fill(px + 12, py + 14, 8, 7, '#8c969c');
      break;
    }
    default:
      drawTile(T.GRASS, px, py, tx, ty, time);
      break;
  }
}

function drawHero(x, y, dir, walk, attackTime, invuln, time) {
  if (invuln > 0 && Math.floor(time * 20) % 2 === 0) return;
  const step = Math.sin(walk) > 0 ? 1 : -1;
  drawShadow(x, y + 12, 11, 5);

  /* Boots and tunic. */
  fill(x - 7, y + 5 + step, 5, 8, '#4a3b2c');
  fill(x + 2, y + 5 - step, 5, 8, '#4a3b2c');
  fill(x - 9, y - 3, 18, 11, '#236f68');
  fill(x - 7, y - 4, 14, 4, '#3fa394');
  fill(x - 3, y - 2, 6, 9, '#e9d9ad');

  /* Head and hair. */
  if (dir === 'up') {
    fill(x - 6, y - 14, 12, 11, '#d8a56f');
    fill(x - 7, y - 16, 14, 8, '#59402c');
    fill(x - 8, y - 15, 16, 4, '#2f7d6f');
  } else if (dir === 'left' || dir === 'right') {
    const s = dir === 'left' ? -1 : 1;
    fill(x - 5, y - 14, 10, 10, '#d8a56f');
    fill(x - 6, y - 16, 12, 6, '#59402c');
    fill(x + s * 3, y - 10, 2, 2, '#20242a');
    fill(x - 8, y - 16, 7, 4, '#2f7d6f');
  } else {
    fill(x - 6, y - 14, 12, 10, '#d8a56f');
    fill(x - 7, y - 16, 14, 6, '#59402c');
    fill(x - 8, y - 15, 16, 3, '#2f7d6f');
    fill(x - 4, y - 9, 2, 2, '#20242a');
    fill(x + 2, y - 9, 2, 2, '#20242a');
  }

  /* Shield. */
  if (dir !== 'right') {
    fill(x - 11, y - 4, 5, 10, '#c8a24b');
    fill(x - 10, y - 2, 3, 6, '#7d4d38');
  }

  /* Sword and swing arc. */
  if (attackTime > 0) {
    const f = playerFacing();
    const alpha = clamp(attackTime / 0.28, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#e9f7ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (f.x) {
      const cy = y;
      const sx = x + f.x * 14;
      ctx.arc(sx, cy, 24, f.x > 0 ? -1.1 : 2.0, f.x > 0 ? 1.1 : 4.2);
    } else {
      const cx = x;
      const sy = y + f.y * 14;
      ctx.arc(cx, sy, 24, f.y > 0 ? 0.45 : 3.6, f.y > 0 ? 2.7 : 5.8);
    }
    ctx.stroke();
    ctx.restore();

    if (f.x) {
      fill(x + f.x * 12, y - 2, f.x * 18, 4, '#e3f0f4');
      fill(x + f.x * 9, y - 5, 4, 10, '#d1a94f');
    } else {
      fill(x - 2, y + f.y * 12, 4, f.y * 18, '#e3f0f4');
      fill(x - 5, y + f.y * 9, 10, 4, '#d1a94f');
    }
  }
}

function drawEnemy(e, time) {
  const x = e.x;
  const y = e.y;
  if (e.dead) return;
  drawShadow(x, y + e.r * 0.75, e.r * 0.9, e.r * 0.35);

  ctx.save();
  if (e.state === 'telegraph') {
    ctx.globalAlpha = 0.35 + Math.sin(time * 30) * 0.25;
    fill(x - e.r - 5, y - e.r - 5, e.r * 2 + 10, e.r * 2 + 10, '#ff765e');
    ctx.globalAlpha = 1;
  }

  switch (e.type) {
    case 'slime': {
      const bob = Math.sin(e.anim * 8) * 2;
      fill(x - 11, y - 7 + bob, 22, 16, '#3f9b4c');
      fill(x - 8, y - 12 + bob, 16, 9, '#57b75e');
      fill(x - 7, y - 10 + bob, 5, 4, '#8ee18d');
      fill(x - 5, y - 3 + bob, 3, 4, '#14251b');
      fill(x + 3, y - 3 + bob, 3, 4, '#14251b');
      fill(x - 3, y + 4 + bob, 6, 2, '#2c6f39');
      break;
    }
    case 'minion': {
      const bob = Math.sin(e.anim * 9) * 2;
      fill(x - 9, y - 6 + bob, 18, 13, '#7657a8');
      fill(x - 6, y - 10 + bob, 12, 7, '#9375c5');
      fill(x - 4, y - 3 + bob, 3, 3, '#1b1526');
      fill(x + 2, y - 3 + bob, 3, 3, '#1b1526');
      break;
    }
    case 'bat': {
      const flap = Math.sin(e.anim * 14) > 0 ? -5 : 4;
      fill(x - 19, y - 5 + flap, 12, 7, '#7a4fa0');
      fill(x + 7, y - 5 + flap, 12, 7, '#7a4fa0');
      fill(x - 8, y - 9, 16, 16, '#5f3d84');
      fill(x - 5, y - 11, 10, 6, '#8259aa');
      fill(x - 4, y - 4, 3, 3, '#f5d35e');
      fill(x + 2, y - 4, 3, 3, '#f5d35e');
      fill(x - 2, y + 3, 4, 3, '#d8b6e8');
      break;
    }
    case 'skeleton': {
      fill(x - 6, y + 2, 12, 10, '#d7d1b6');
      for (let i = 0; i < 3; i++) fill(x - 6, y + 4 + i * 3, 12, 1, '#8a8774');
      fill(x - 7, y - 10, 14, 12, '#e8e2c6');
      fill(x - 5, y - 6, 3, 4, '#2b3034');
      fill(x + 2, y - 6, 3, 4, '#2b3034');
      fill(x - 3, y + 0, 6, 2, '#2b3034');
      fill(x - 9, y - 3, 3, 9, '#d7d1b6');
      fill(x + 6, y - 3, 3, 9, '#d7d1b6');
      break;
    }
    case 'knight': {
      fill(x - 9, y - 2, 18, 16, '#65717d');
      fill(x - 8, y - 12, 16, 12, '#8b97a2');
      fill(x - 6, y - 9, 12, 4, '#202a33');
      fill(x - 2, y - 16, 4, 6, '#c44d4a');
      fill(x - 12, y - 2, 5, 12, '#c8a24b');
      fill(x + 10, y - 12, 3, 22, '#d7e2e7');
      break;
    }
    case 'boss': {
      const bob = Math.sin(e.anim * 3) * 2;
      fill(x - 18, y - 18 + bob, 36, 34, '#4b6f53');
      fill(x - 22, y - 8 + bob, 44, 24, '#3d5e47');
      fill(x - 15, y - 28 + bob, 30, 15, '#66895d');
      fill(x - 11, y - 23 + bob, 7, 6, '#f0cf6b');
      fill(x + 4, y - 23 + bob, 7, 6, '#f0cf6b');
      fill(x - 9, y - 21 + bob, 3, 3, '#1b261b');
      fill(x + 6, y - 21 + bob, 3, 3, '#1b261b');
      fill(x - 20, y + 2 + bob, 8, 16, '#2f4a38');
      fill(x + 12, y + 2 + bob, 8, 16, '#2f4a38');
      for (let i = 0; i < 5; i++) {
        fill(x - 15 + i * 7, y - 15 + bob, 3, 10, '#86ad67');
      }
      if (e.phase) {
        ctx.globalAlpha = 0.4 + Math.sin(time * 10) * 0.2;
        fill(x - 25, y - 32 + bob, 50, 48, '#ff6b4b');
      }
      break;
    }
    default:
      break;
  }

  if (e.flash > 0) {
    ctx.globalAlpha = clamp(e.flash / 0.13, 0, 1) * 0.75;
    fill(x - e.r, y - e.r - 4, e.r * 2, e.r * 2 + 8, '#ffffff');
  }
  ctx.restore();
}

function drawNPC(npc, time) {
  const x = npc.x;
  const y = npc.y;
  const sway = Math.sin(time * 2 + x) * 1;
  drawShadow(x, y + 11, 10, 4);
  if (npc.kind === 'elder' || npc.kind === 'villager') {
    fill(x - 8, y - 6 + sway, 16, 18, npc.color);
    fill(x - 6, y - 4 + sway, 12, 14, npc.kind === 'elder' ? '#7b5b4a' : '#4a596b');
    fill(x - 6, y - 15 + sway, 12, 10, '#d6a773');
    fill(x - 7, y - 17 + sway, 14, 6, npc.kind === 'elder' ? '#d7d1be' : '#5a4030');
    fill(x - 4, y - 10 + sway, 2, 2, '#20242a');
    fill(x + 2, y - 10 + sway, 2, 2, '#20242a');
    if (npc.kind === 'elder') {
      fill(x - 6, y + 13 + sway, 12, 2, '#e8d89c');
      fill(x + 8, y - 2 + sway, 2, 18, '#9b7652');
      fill(x + 6, y - 7 + sway, 7, 6, '#f5c451');
    }
  }
}

function drawSign(sign) {
  const x = sign.x;
  const y = sign.y;
  drawShadow(x, y + 8, 9, 3);
  fill(x - 2, y - 2, 4, 13, '#6b4b2f');
  fill(x - 11, y - 15, 22, 13, '#9b6c40');
  fill(x - 9, y - 13, 18, 9, '#c39058');
  fill(x - 6, y - 10, 12, 1, '#7b5432');
  fill(x - 6, y - 7, 9, 1, '#7b5432');
}

function drawChest(chest, time) {
  const x = chest.x;
  const y = chest.y;
  drawShadow(x, y + 9, 12, 4);
  fill(x - 11, y - 6, 22, 15, chest.opened ? '#6b4a30' : '#8b5d38');
  fill(x - 11, y - 11 + (chest.opened ? -5 : 0), 22, 7, chest.opened ? '#7d5634' : '#a67443');
  fill(x - 11, y - 4, 22, 2, '#d2a64f');
  fill(x - 2, y - 7 + (chest.opened ? -5 : 0), 4, 11, '#e5c564');
  if (!chest.opened && Math.sin(time * 3 + x) > 0.6) {
    fill(x - 1, y - 14, 3, 3, '#fff0a8');
  }
}

function drawPickup(drop, time) {
  const y = drop.y + Math.sin(drop.bob) * 3;
  const x = drop.x;
  if (drop.kind === 'rupee') {
    fill(x - 4, y - 7, 8, 10, '#43c982');
    fill(x - 2, y - 10, 4, 3, '#7ce6a8');
    fill(x - 1, y - 6, 2, 5, '#c9ffe0');
  } else if (drop.kind === 'heart') {
    drawPixelHeart(x - 8, y - 8, 2, 2);
  } else if (drop.kind === 'key') {
    fill(x - 7, y - 2, 11, 4, '#e6c45b');
    fill(x + 2, y - 6, 5, 5, '#e6c45b');
    fill(x + 3, y - 4, 2, 2, '#403323');
    fill(x - 5, y - 1, 2, 2, '#fff0ae');
  }
}

function drawProjectile(pr, time) {
  if (pr.type === 'boomerang') {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(time * 18);
    fill(-3, -10, 6, 20, '#d9a94d');
    fill(-8, -5, 16, 5, '#f0cd6c');
    fill(-1, -1, 2, 2, '#7b5328');
    ctx.restore();
  } else if (pr.type === 'bone') {
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    fill(-8, -2, 12, 4, '#e4dec3');
    fill(-10, -4, 4, 8, '#f2edd5');
    fill(4, -4, 4, 8, '#f2edd5');
    ctx.restore();
  } else if (pr.type === 'spore') {
    fill(pr.x - 5, pr.y - 5, 10, 10, '#83b86b');
    fill(pr.x - 3, pr.y - 7, 6, 4, '#b5df8e');
    if (Math.sin(time * 12 + pr.x) > 0) fill(pr.x - 1, pr.y - 1, 2, 2, '#e8f3c4');
  }
}

function drawBomb(bomb, time) {
  const pulse = 0.5 + Math.sin(time * 14) * 0.5;
  drawShadow(bomb.x, bomb.y + 7, 8, 3);
  fill(bomb.x - 7, bomb.y - 5, 14, 12, '#252d36');
  fill(bomb.x - 5, bomb.y - 8, 10, 4, '#39434e');
  fill(bomb.x + 3, bomb.y - 12, 2, 5, '#a87640');
  fill(bomb.x + 4 + pulse * 2, bomb.y - 14, 3, 3, '#f5b74e');
}

function drawPixelHeart(x, y, scale, amount) {
  const rows = [
    '0110110',
    '1111111',
    '1111111',
    '0111110',
    '0011100',
    '0001000'
  ];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (rows[r][c] !== '1') continue;
      const px = x + c * scale;
      const py = y + r * scale;
      if (amount === 1 && c >= 4) {
        fill(px, py, scale, scale, '#3a444c');
      } else if (amount === 0) {
        fill(px, py, scale, scale, '#3a444c');
      } else {
        fill(px, py, scale, scale, c < 3 && r < 3 ? '#ff8c82' : '#d9484c');
      }
    }
  }
}

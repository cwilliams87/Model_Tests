/* Frame composition, HUD, dialogue, and minimap. */

'use strict';

function render() {
  ctx.fillStyle = '#0a141b';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  const shakeX = game.shake > 0 ? (Math.random() - 0.5) * 12 * game.shake : 0;
  const shakeY = game.shake > 0 ? (Math.random() - 0.5) * 12 * game.shake : 0;
  ctx.translate(Math.round(shakeX - game.camera.x), Math.round(shakeY - game.camera.y));

  if (game.area === 'overworld') drawOverworld();
  else drawDungeonRoom();

  drawWorldEntities();
  ctx.restore();

  drawHUD();
  if (game.area === 'dungeon') drawBossBar();
  if (game.toast && game.toast.time > 0) drawToast();
  if (game.dialogue) drawDialogue();

  if (game.fade > 0) {
    ctx.fillStyle = `rgba(3, 7, 10, ${clamp(game.fade, 0, 1)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawOverworld() {
  const minTx = Math.max(0, Math.floor(game.camera.x / TILE) - 1);
  const minTy = Math.max(0, Math.floor(game.camera.y / TILE) - 1);
  const maxTx = Math.min(world.w - 1, Math.ceil((game.camera.x + VIEW_W) / TILE) + 1);
  const maxTy = Math.min(world.h - 1, Math.ceil((game.camera.y + VIEW_H) / TILE) + 1);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      drawTile(world.tiles[ty * world.w + tx], tx * TILE, ty * TILE, tx, ty, game.time);
    }
  }
}

function drawDungeonRoom() {
  const room = dungeon.rooms[game.roomY][game.roomX];
  for (let ty = 0; ty < room.h; ty++) {
    for (let tx = 0; tx < room.w; tx++) {
      drawTile(room.tiles[ty * room.w + tx], tx * TILE, ty * TILE, tx, ty, game.time);
    }
  }
}

function drawWorldEntities() {
  if (game.area === 'overworld') {
    world.signs.forEach(drawSign);
    world.npcs.forEach((n) => drawNPC(n, game.time));
    world.chests.forEach((c) => drawChest(c, game.time));
  } else {
    const room = dungeon.rooms[game.roomY][game.roomX];
    for (const obj of room.objects) {
      if (obj.type === 'exit') {
        fill(obj.x - 13, obj.y - 18, 26, 30, '#1a2229');
        fill(obj.x - 9, obj.y - 14, 18, 25, '#0d1319');
        fill(obj.x - 7, obj.y + 4, 14, 6, '#7f8b92');
        fill(obj.x - 5, obj.y - 2, 10, 5, '#99a4ab');
        ctx.fillStyle = '#f5c451';
        ctx.font = '11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('EXIT', obj.x, obj.y - 24);
      } else if (obj.type === 'pedestal') {
        drawTile(T.PEDESTAL, obj.x - 16, obj.y - 16, game.roomX, game.roomY, game.time);
        if (game.bossDefeated) {
          const glow = 0.55 + Math.sin(game.time * 3) * 0.18;
          ctx.save();
          ctx.globalAlpha = glow;
          fill(obj.x - 12, obj.y - 16, 24, 24, '#f5d76b');
          ctx.restore();
          fill(obj.x - 6, obj.y - 13, 12, 15, '#fff0a2');
          fill(obj.x - 3, obj.y - 18, 6, 5, '#f5c451');
          ctx.fillStyle = '#fff4c2';
          ctx.font = '10px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('MOON LANTERN', obj.x, obj.y - 26);
        }
      }
    }
    room.chests.forEach((c) => {
      const tileX = Math.floor(c.x / TILE);
      const tileY = Math.floor(c.y / TILE);
      const tile = room.tiles[tileY * room.w + tileX];
      if (tile !== T.CRACK) drawChest(c, game.time);
    });
  }

  game.drops.forEach((d) => drawPickup(d, game.time));
  game.projectiles.forEach((p) => drawProjectile(p, game.time));
  game.enemies.forEach((e) => drawEnemy(e, game.time));

  if (game.mode !== 'gameover') {
    drawHero(
      game.player.x,
      game.player.y,
      game.player.dir,
      game.player.walk,
      game.player.attackTime,
      game.player.invuln,
      game.time
    );
  }

  game.bombs.forEach((b) => drawBomb(b, game.time));

  for (const pt of game.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    fill(pt.x, pt.y, pt.size, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 13px "Courier New", monospace';
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.fillStyle = '#17202a';
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHUD() {
  ctx.fillStyle = 'rgba(8, 16, 23, 0.88)';
  ctx.fillRect(0, 0, VIEW_W, 66);
  ctx.fillStyle = '#6cc7a8';
  ctx.fillRect(0, 64, VIEW_W, 2);

  const p = game.player;
  for (let i = 0; i < Math.ceil(p.maxHp / 2); i++) {
    const amount = clamp(p.hp - i * 2, 0, 2);
    drawPixelHeart(14 + i * 19, 9, 2, amount);
  }

  drawRupeeIcon(300, 12);
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2ead0';
  ctx.fillText(String(p.rupees).padStart(3, '0'), 324, 27);

  drawKeyIcon(390, 14);
  ctx.fillStyle = '#f2ead0';
  ctx.fillText(String(p.keys).padStart(2, '0'), 414, 27);

  drawBombIcon(470, 24);
  ctx.fillStyle = '#f2ead0';
  ctx.fillText(String(p.bombs).padStart(2, '0'), 492, 27);

  drawItemSlot(546, 7, p.hasBombs ? 'bombs' : null, p.selectedItem === 'bombs');
  drawItemSlot(590, 7, p.hasBoomerang ? 'boomerang' : null, p.selectedItem === 'boomerang');

  drawMinimap(748, 8, 198, 48);

  const quests = {
    talk: 'SPEAK WITH ELDER ROWAN',
    find: 'FIND THE MOON LANTERN IN SUNKEN KEEP',
    return: 'RETURN THE LANTERN TO AERIN VILLAGE',
    done: 'THE VALLEY IS AT PEACE'
  };
  ctx.font = '11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fbcb2';
  ctx.fillText(quests[game.quest] || '', VIEW_W / 2 + 60, 57);
}

function drawRupeeIcon(x, y) {
  fill(x + 5, y, 6, 3, '#7ce6a8');
  fill(x + 2, y + 3, 12, 11, '#35bd78');
  fill(x + 5, y + 14, 6, 3, '#238b5c');
  fill(x + 6, y + 5, 3, 7, '#c2ffe0');
}

function drawKeyIcon(x, y) {
  fill(x + 1, y + 7, 12, 4, '#e6c45b');
  fill(x + 10, y + 2, 5, 5, '#e6c45b');
  fill(x + 11, y + 3, 2, 2, '#3f3322');
  fill(x + 3, y + 8, 2, 2, '#fff0ae');
}

function drawBombIcon(x, y) {
  fill(x - 6, y - 2, 12, 10, '#28313a');
  fill(x - 4, y - 5, 8, 4, '#3c4751');
  fill(x + 3, y - 9, 2, 5, '#a87640');
  fill(x + 4, y - 10, 3, 3, '#f5b74e');
}

function drawItemSlot(x, y, item, selected) {
  ctx.fillStyle = selected ? '#6cc7a8' : '#38535a';
  ctx.fillRect(x, y, 38, 38);
  ctx.fillStyle = '#12232b';
  ctx.fillRect(x + 2, y + 2, 34, 34);
  if (item === 'bombs') drawBombIcon(x + 19, y + 23);
  if (item === 'boomerang') {
    ctx.save();
    ctx.translate(x + 19, y + 19);
    ctx.rotate(-0.6);
    fill(-3, -11, 6, 22, '#d9a94d');
    fill(-8, -5, 16, 5, '#f0cd6c');
    ctx.restore();
  }
  if (!item) {
    ctx.fillStyle = '#2c4148';
    ctx.font = '16px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('·', x + 19, y + 26);
  }
}

function drawMinimap(x, y, w, h) {
  ctx.fillStyle = '#6cc7a8';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#0d1a20';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  if (game.area === 'overworld') {
    const sx = (w - 6) / world.w;
    const sy = (h - 6) / world.h;
    for (let ty = 0; ty < world.h; ty++) {
      for (let tx = 0; tx < world.w; tx++) {
        const t = world.tiles[ty * world.w + tx];
        let color = '#3d7d42';
        if (t === T.PATH) color = '#9c8055';
        else if (t === T.WATER) color = '#3976a6';
        else if (t === T.TREE || t === T.BUSH) color = '#245b34';
        else if (t === T.ROCK || t === T.WALL) color = '#5d666c';
        else if (t === T.ENTRANCE) color = '#f5c451';
        else if (t === T.SAND) color = '#bda45e';
        ctx.fillStyle = color;
        ctx.fillRect(x + 3 + tx * sx, y + 3 + ty * sy, Math.ceil(sx), Math.ceil(sy));
      }
    }
    ctx.fillStyle = '#fff6cf';
    const px = x + 3 + (game.player.x / TILE) * sx;
    const py = y + 3 + (game.player.y / TILE) * sy;
    ctx.fillRect(px - 2, py - 2, 4, 4);
  } else {
    const cellW = (w - 10) / 3;
    const cellH = h - 10;
    for (let ry = 0; ry < 3; ry++) {
      for (let rx = 0; rx < 3; rx++) {
        const room = dungeon.rooms[ry][rx];
        const cx = x + 5 + rx * cellW;
        const cy = y + 5 + ry * cellH;
        ctx.fillStyle = room.visited ? '#526761' : '#1e3036';
        ctx.fillRect(cx, cy, cellW - 4, cellH - 4);
        if (room.chests.some((c) => !c.opened)) {
          ctx.fillStyle = '#f5c451';
          ctx.fillRect(cx + cellW / 2 - 5, cy + cellH / 2 - 4, 5, 5);
        }
        if (rx === game.roomX && ry === game.roomY) {
          ctx.strokeStyle = '#f5c451';
          ctx.lineWidth = 2;
          ctx.strokeRect(cx + 1, cy + 1, cellW - 6, cellH - 6);
        }
      }
    }
  }
}

function drawBossBar() {
  if (game.roomX !== 2 || game.roomY !== 2) return;
  const boss = game.enemies.find((e) => e.type === 'boss' && !e.dead);
  if (!boss) return;
  ctx.fillStyle = 'rgba(8, 16, 23, 0.8)';
  ctx.fillRect(280, 74, 400, 28);
  ctx.strokeStyle = '#d8564c';
  ctx.lineWidth = 2;
  ctx.strokeRect(281, 75, 398, 26);
  ctx.font = '11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2ead0';
  ctx.fillText('MOSS WARDEN', 480, 88);
  ctx.fillStyle = '#2b343a';
  ctx.fillRect(292, 92, 376, 5);
  ctx.fillStyle = '#d8564c';
  ctx.fillRect(292, 92, 376 * clamp(boss.hp / boss.maxHp, 0, 1), 5);
}

function drawToast() {
  const t = game.toast;
  const alpha = clamp(t.time, 0, 1);
  ctx.font = 'bold 14px "Courier New", monospace';
  const width = Math.min(820, ctx.measureText(t.text).width + 44);
  const x = (VIEW_W - width) / 2;
  const y = 76;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(8, 18, 25, 0.94)';
  ctx.fillRect(x, y, width, 34);
  ctx.strokeStyle = '#6cc7a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, 32);
  ctx.fillStyle = '#f2ead0';
  ctx.textAlign = 'center';
  ctx.fillText(t.text, VIEW_W / 2, y + 23);
  ctx.restore();
}

function wrapText(text, maxChars) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(' ');
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > maxChars && line) {
        lines.push(line.trim());
        line = word;
      } else {
        line = `${line} ${word}`.trim();
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawDialogue() {
  const d = game.dialogue;
  const x = 24;
  const y = 396;
  const w = 912;
  const h = 156;
  ctx.fillStyle = 'rgba(8, 18, 26, 0.97)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6cc7a8';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  ctx.strokeStyle = '#244f48';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);

  /* Portrait. */
  ctx.fillStyle = '#1b3137';
  ctx.fillRect(x + 18, y + 22, 84, 108);
  ctx.fillStyle = d.color || '#d9c68b';
  ctx.fillRect(x + 38, y + 48, 44, 58);
  ctx.fillStyle = '#d6a773';
  ctx.fillRect(x + 42, y + 36, 36, 34);
  ctx.fillStyle = d.color || '#d7d1be';
  ctx.fillRect(x + 38, y + 30, 44, 14);
  ctx.fillStyle = '#20242a';
  ctx.fillRect(x + 49, y + 49, 4, 4);
  ctx.fillRect(x + 66, y + 49, 4, 4);
  ctx.fillStyle = '#8d5c48';
  ctx.fillRect(x + 55, y + 61, 10, 2);

  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f5c451';
  ctx.fillText(d.name || '', x + 124, y + 38);

  ctx.font = '15px "Courier New", monospace';
  ctx.fillStyle = '#e8efdc';
  const lines = wrapText(d.full.slice(0, Math.floor(d.shown)), 76);
  lines.slice(0, 5).forEach((line, i) => {
    ctx.fillText(line, x + 124, y + 68 + i * 22);
  });

  const complete = d.shown >= d.full.length;
  ctx.fillStyle = complete ? '#f5c451' : '#6cc7a8';
  ctx.beginPath();
  const bx = x + w - 40;
  const by = y + h - 34;
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + 12, by);
  ctx.lineTo(bx + 6, by + 9);
  ctx.closePath();
  ctx.fill();
  if (complete) {
    ctx.font = '11px "Courier New", monospace';
    ctx.fillStyle = '#9fbcb2';
    ctx.fillText('E / ENTER', x + w - 130, y + h - 28);
  }
}

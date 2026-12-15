/* Player, enemies, combat, items, and effects. */

'use strict';

const ENEMY_STATS = {
  slime: { hp: 3, speed: 46, r: 12, damage: 1 },
  bat: { hp: 2, speed: 92, r: 11, damage: 1 },
  skeleton: { hp: 4, speed: 64, r: 12, damage: 1 },
  knight: { hp: 7, speed: 56, r: 13, damage: 2 },
  boss: { hp: 20, speed: 78, r: 21, damage: 2 },
  minion: { hp: 2, speed: 70, r: 11, damage: 1 }
};

function spawnAreaEnemies() {
  let defs;
  if (game.area === 'overworld') defs = world.enemies;
  else defs = dungeon.rooms[game.roomY][game.roomX].enemies;

  game.enemies = defs
    .filter((def) => !def.dead)
    .map((def) => {
      const s = ENEMY_STATS[def.type] || ENEMY_STATS.slime;
      return {
        id: def.id,
        type: def.type,
        x: def.x,
        y: def.y,
        hp: s.hp,
        maxHp: s.hp,
        speed: s.speed,
        r: s.r,
        damage: s.damage,
        dead: false,
        flash: 0,
        knockX: 0,
        knockY: 0,
        timer: Math.random() * 1.2,
        state: 'idle',
        stateTime: 0,
        attackCooldown: 0,
        dirX: 0,
        dirY: 0,
        anim: Math.random() * 6,
        shootTimer: 1.2 + Math.random(),
        phase: 0
      };
    });

  /* A room-clear key must never be lost by leaving the room too quickly. */
  if (game.area === 'dungeon') {
    const room = dungeon.rooms[game.roomY][game.roomX];
    if (room.rewardGiven && !room.rewardClaimed &&
        !game.drops.some((d) => d.fromRoomReward)) {
      game.drops.push({
        kind: 'key',
        fromRoomReward: true,
        x: VIEW_W / 2,
        y: VIEW_H / 2,
        life: 40,
        bob: 0
      });
    }
  }
}

function enemyDefs() {
  if (game.area === 'overworld') return world.enemies;
  return dungeon.rooms[game.roomY][game.roomX].enemies;
}

function markEnemyDead(id) {
  const def = enemyDefs().find((d) => d.id === id);
  if (def) def.dead = true;
}

function addParticles(x, y, color, count = 8, speed = 80) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.35 + Math.random() * 0.85);
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 20,
      size: 2 + Math.floor(Math.random() * 3),
      color,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
      gravity: 160
    });
  }
}

function addFloater(text, x, y, color = '#f5c451') {
  game.floaters.push({ text, x, y, color, life: 0.9, maxLife: 0.9 });
}

function playerFacing() {
  const p = game.player;
  if (p.dir === 'up') return { x: 0, y: -1 };
  if (p.dir === 'down') return { x: 0, y: 1 };
  if (p.dir === 'left') return { x: -1, y: 0 };
  return { x: 1, y: 0 };
}

function updatePlayer(dt) {
  const p = game.player;

  p.attackTime = Math.max(0, p.attackTime - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.itemCooldown = Math.max(0, p.itemCooldown - dt);

  if (p.knockX || p.knockY) {
    moveEntity(p, p.knockX * dt, p.knockY * dt, 10);
    const decay = Math.max(0, 1 - dt * 8);
    p.knockX *= decay;
    p.knockY *= decay;
    if (Math.abs(p.knockX) < 1) p.knockX = 0;
    if (Math.abs(p.knockY) < 1) p.knockY = 0;
  }

  if (game.dialogue || game.transitionLock > 0) return;

  const mv = moveVector();
  if (mv.x || mv.y) {
    const speed = 122 * (p.attackTime > 0 ? 0.48 : 1);
    moveEntity(p, mv.x * speed * dt, mv.y * speed * dt, 10);
    if (Math.abs(mv.x) > Math.abs(mv.y)) p.dir = mv.x > 0 ? 'right' : 'left';
    else p.dir = mv.y > 0 ? 'down' : 'up';
    p.walk += dt * 9;
  } else {
    p.walk = 0;
  }

  if (keyPressed('Digit1') && p.hasBombs) {
    p.selectedItem = 'bombs';
    Sound.play('menu');
  }
  if (keyPressed('Digit2') && p.hasBoomerang) {
    p.selectedItem = 'boomerang';
    Sound.play('menu');
  }

  if (keyPressed('Space', 'KeyJ', 'KeyZ') && p.attackCooldown <= 0) playerAttack();
  if (keyPressed('KeyF', 'KeyX')) useSelectedItem();
}

function playerAttack() {
  const p = game.player;
  p.attackTime = 0.28;
  p.attackCooldown = 0.38;
  game.attackId++;
  Sound.play('sword');

  const f = playerFacing();
  const cx = p.x + f.x * 20;
  const cy = p.y + f.y * 20;
  const w = f.x ? 28 : 26;
  const h = f.y ? 28 : 26;
  const left = cx - w / 2;
  const top = cy - h / 2;

  for (const e of game.enemies) {
    if (e.dead) continue;
    if (rectHit(e.x, e.y, e.r, left, top, w, h)) {
      damageEnemy(e, 1, f.x, f.y);
    }
  }

  const minTx = Math.floor(left / TILE);
  const maxTx = Math.floor((left + w) / TILE);
  const minTy = Math.floor(top / TILE);
  const maxTy = Math.floor((top + h) / TILE);
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (getTile(tx, ty) === T.BUSH) {
        setTile(tx, ty, T.GRASS);
        addParticles(tx * TILE + 16, ty * TILE + 16, '#3b8b45', 7, 60);
        if (Math.random() < 0.3) {
          game.drops.push({ kind: 'rupee', value: 1, x: tx * TILE + 16, y: ty * TILE + 16, life: 18, bob: 0 });
        }
      }
    }
  }
}

function useSelectedItem() {
  const p = game.player;
  if (p.itemCooldown > 0) return;

  if (!p.selectedItem || (p.selectedItem === 'bombs' && !p.hasBombs) ||
      (p.selectedItem === 'boomerang' && !p.hasBoomerang)) {
    p.selectedItem = p.hasBombs ? 'bombs' : (p.hasBoomerang ? 'boomerang' : null);
  }
  if (!p.selectedItem) {
    showToast('No items yet. Search the keep.');
    Sound.play('blocked');
    return;
  }

  const f = playerFacing();
  if (p.selectedItem === 'bombs') {
    if (p.bombs <= 0) {
      showToast('Out of bombs.');
      Sound.play('blocked');
      return;
    }
    p.bombs--;
    game.bombs.push({
      x: p.x + f.x * 12,
      y: p.y + f.y * 12,
      timer: 1.75,
      r: 7
    });
    p.itemCooldown = 0.35;
    Sound.play('menu');
  } else {
    if (game.projectiles.some((pr) => pr.type === 'boomerang')) return;
    game.projectiles.push({
      type: 'boomerang',
      x: p.x + f.x * 12,
      y: p.y + f.y * 12,
      vx: f.x * 280,
      vy: f.y * 280,
      radius: 9,
      life: 3,
      traveled: 0,
      maxDist: 210,
      returning: false,
      hitTimes: {}
    });
    p.itemCooldown = 0.4;
    Sound.play('boomerang');
  }
}

function damageEnemy(e, amount, dirX, dirY) {
  if (e.dead) return;
  e.hp -= amount;
  e.flash = 0.13;
  const len = Math.hypot(dirX, dirY) || 1;
  const force = e.type === 'boss' ? 45 : 155;
  e.knockX += (dirX / len) * force;
  e.knockY += (dirY / len) * force;
  addParticles(e.x, e.y, e.type === 'slime' ? '#8fe06f' : '#f3d48a', 5, 70);
  Sound.play('hit');

  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  markEnemyDead(e.id);
  addParticles(e.x, e.y, e.type === 'boss' ? '#f5c451' : '#c9e9b5', 14, 120);
  Sound.play('enemyDie');

  if (e.type === 'boss') {
    game.bossDefeated = true;
    game.shake = 0.7;
    showToast('The Moss Warden crumbles.');
    game.drops.push({ kind: 'heart', x: e.x, y: e.y, life: 40, bob: 0 });
    Sound.play('boss');
    saveGame();
    return;
  }

  if (e.type !== 'minion') {
    if (Math.random() < 0.72) {
      game.drops.push({
        kind: 'rupee',
        value: 1 + Math.floor(Math.random() * 3),
        x: e.x,
        y: e.y,
        life: 25,
        bob: Math.random() * 6
      });
    }
    if (game.player.hp <= game.player.maxHp * 0.5 && Math.random() < 0.24) {
      game.drops.push({ kind: 'heart', x: e.x + 8, y: e.y, life: 25, bob: 0 });
    }
  }

  if (game.area === 'dungeon') {
    const room = dungeon.rooms[game.roomY][game.roomX];
    if (room.rewardKeyOnClear && !room.rewardGiven && room.enemies.every((d) => d.dead)) {
      room.rewardGiven = true;
      game.drops.push({
        kind: 'key',
        fromRoomReward: true,
        x: VIEW_W / 2,
        y: VIEW_H / 2,
        life: 40,
        bob: 0
      });
      showToast('A key glimmers in the hall.');
    }
  }
}

function damagePlayer(amount, fromX, fromY) {
  const p = game.player;
  if (p.invuln > 0 || game.mode !== 'playing') return;
  p.hp -= amount;
  p.invuln = 1.15;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  p.knockX = (dx / len) * 150;
  p.knockY = (dy / len) * 150;
  game.shake = 0.28;
  addFloater(`-${amount / 2}`, p.x, p.y - 18, '#ff8d7d');
  Sound.play('damage');

  if (p.hp <= 0) {
    p.hp = 0;
    gameOver();
  }
}

function spawnBossMinion(boss) {
  const angle = Math.random() * Math.PI * 2;
  const e = {
    id: `minion-${Math.floor(game.time * 1000)}`,
    type: 'minion',
    x: boss.x + Math.cos(angle) * 48,
    y: boss.y + Math.sin(angle) * 48,
    hp: ENEMY_STATS.minion.hp,
    maxHp: ENEMY_STATS.minion.hp,
    speed: ENEMY_STATS.minion.speed,
    r: ENEMY_STATS.minion.r,
    damage: 1,
    dead: false,
    flash: 0,
    knockX: 0,
    knockY: 0,
    timer: 0,
    state: 'idle',
    stateTime: 0,
    attackCooldown: 0.4,
    dirX: 0,
    dirY: 0,
    anim: 0,
    shootTimer: 0,
    phase: 0
  };
  game.enemies.push(e);
  addParticles(e.x, e.y, '#8fe06f', 8, 90);
}

function updateEnemies(dt) {
  const p = game.player;

  for (const e of game.enemies) {
    if (e.dead) {
      e.flash = Math.max(0, e.flash - dt);
      continue;
    }

    e.flash = Math.max(0, e.flash - dt);
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    e.timer -= dt;
    e.anim += dt;

    if (e.knockX || e.knockY) {
      moveEntity(e, e.knockX * dt, e.knockY * dt, e.r);
      const decay = Math.max(0, 1 - dt * 7);
      e.knockX *= decay;
      e.knockY *= decay;
    }

    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d;
    const ny = dy / d;

    switch (e.type) {
      case 'slime':
      case 'minion': {
        let mx = nx;
        let my = ny;
        if (d > 155) {
          if (e.timer <= 0) {
            e.timer = 0.9 + Math.random() * 0.8;
            const a = Math.random() * Math.PI * 2;
            e.dirX = Math.cos(a);
            e.dirY = Math.sin(a);
          }
          mx = e.dirX;
          my = e.dirY;
        }
        moveEntity(e, mx * e.speed * dt, my * e.speed * dt, e.r);
        break;
      }
      case 'bat': {
        const wobble = Math.sin(e.anim * 7) * 0.55;
        const mx = nx - ny * wobble;
        const my = ny + nx * wobble;
        moveEntity(e, mx * e.speed * dt, my * e.speed * dt, e.r);
        break;
      }
      case 'skeleton': {
        moveEntity(e, nx * e.speed * dt, ny * e.speed * dt, e.r);
        if (e.shootTimer > 0) e.shootTimer -= dt;
        if (d < 230 && e.shootTimer <= 0) {
          e.shootTimer = 2.2 + Math.random() * 1.2;
          game.projectiles.push({
            type: 'bone',
            x: e.x,
            y: e.y,
            vx: nx * 165,
            vy: ny * 165,
            radius: 5,
            life: 2.4,
            damage: 1
          });
        }
        break;
      }
      case 'knight': {
        if (e.state === 'idle') {
          if (d < 165 && e.timer <= 0) {
            e.state = 'telegraph';
            e.stateTime = 0.55;
            e.dirX = nx;
            e.dirY = ny;
          } else {
            moveEntity(e, nx * e.speed * dt, ny * e.speed * dt, e.r);
          }
        } else if (e.state === 'telegraph') {
          e.stateTime -= dt;
          if (e.stateTime <= 0) {
            e.state = 'charge';
            e.stateTime = 0.55;
            Sound.play('sword');
          }
        } else if (e.state === 'charge') {
          moveEntity(e, e.dirX * 185 * dt, e.dirY * 185 * dt, e.r);
          e.stateTime -= dt;
          if (e.stateTime <= 0) {
            e.state = 'idle';
            e.timer = 1.3;
          }
        }
        break;
      }
      case 'boss': {
        if (!e.phase && e.hp <= e.maxHp / 2) {
          e.phase = 1;
          game.shake = 0.4;
          showToast('The Warden awakens!');
          Sound.play('boss');
          spawnBossMinion(e);
          spawnBossMinion(e);
        }

        if (e.state === 'idle') {
          moveEntity(e, nx * 52 * dt, ny * 52 * dt, e.r);
          if (e.timer <= 0) {
            if (Math.random() < 0.5) {
              e.state = 'charge';
              e.stateTime = 0.7;
              e.dirX = nx;
              e.dirY = ny;
            } else {
              e.state = 'spores';
              e.stateTime = 1.6;
              e.shootTimer = 0;
            }
            e.timer = e.phase ? 1.5 : 2.3;
          }
        } else if (e.state === 'charge') {
          e.stateTime -= dt;
          if (e.stateTime > 0.12) {
            moveEntity(e, e.dirX * 170 * dt, e.dirY * 170 * dt, e.r);
          } else if (e.stateTime <= 0) {
            e.state = 'idle';
          }
        } else if (e.state === 'spores') {
          e.stateTime -= dt;
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = e.phase ? 0.28 : 0.42;
            const count = e.phase ? 8 : 6;
            for (let i = 0; i < count; i++) {
              const a = (i / count) * Math.PI * 2 + game.time * 0.7;
              game.projectiles.push({
                type: 'spore',
                x: e.x + Math.cos(a) * 20,
                y: e.y + Math.sin(a) * 20,
                vx: Math.cos(a) * 105,
                vy: Math.sin(a) * 105,
                radius: 6,
                life: 3.2,
                damage: 1
              });
            }
          }
          if (e.stateTime <= 0) e.state = 'idle';
        }
        break;
      }
      default:
        break;
    }

    if (dist(e.x, e.y, p.x, p.y) < e.r + 10 && e.attackCooldown <= 0) {
      damagePlayer(e.damage, e.x, e.y);
      e.attackCooldown = 0.9;
    }
  }

  game.enemies = game.enemies.filter((e) => !e.dead || e.flash > 0);
}

function updateProjectiles(dt) {
  const p = game.player;
  const survivors = [];

  for (const pr of game.projectiles) {
    pr.life -= dt;
    if (pr.type === 'boomerang') {
      if (pr.returning) {
        const dx = p.x - pr.x;
        const dy = p.y - pr.y;
        const d = Math.hypot(dx, dy) || 1;
        pr.vx = (dx / d) * 320;
        pr.vy = (dy / d) * 320;
        if (d < 18) continue;
      } else {
        pr.traveled += Math.hypot(pr.vx, pr.vy) * dt;
        if (pr.traveled >= pr.maxDist || circleHitsSolid(pr.x, pr.y, pr.radius)) {
          pr.returning = true;
        }
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      for (const e of game.enemies) {
        if (e.dead) continue;
        if (dist(pr.x, pr.y, e.x, e.y) < pr.radius + e.r) {
          const last = pr.hitTimes[e.id] || -1;
          if (game.time - last > 0.3) {
            pr.hitTimes[e.id] = game.time;
            damageEnemy(e, 1, pr.vx, pr.vy);
          }
        }
      }
      for (const drop of game.drops) {
        if (dist(pr.x, pr.y, drop.x, drop.y) < pr.radius + 9) {
          drop.x = p.x;
          drop.y = p.y;
        }
      }
    } else {
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (circleHitsSolid(pr.x, pr.y, pr.radius)) continue;
      if (dist(pr.x, pr.y, p.x, p.y) < pr.radius + 10) {
        damagePlayer(pr.damage || 1, pr.x, pr.y);
        continue;
      }
    }
    if (pr.life > 0) survivors.push(pr);
  }
  game.projectiles = survivors;
}

function explodeBomb(bomb) {
  Sound.play('bomb');
  game.shake = 0.4;
  addParticles(bomb.x, bomb.y, '#f6cf72', 24, 190);
  addParticles(bomb.x, bomb.y, '#9a7b6a', 14, 120);

  for (const e of game.enemies) {
    if (e.dead) continue;
    const d = dist(bomb.x, bomb.y, e.x, e.y);
    if (d < 58) {
      damageEnemy(e, e.type === 'boss' ? 2 : 4, e.x - bomb.x, e.y - bomb.y);
    }
  }
  const pd = dist(bomb.x, bomb.y, game.player.x, game.player.y);
  if (pd < 44) damagePlayer(2, bomb.x, bomb.y);

  const tx = Math.floor(bomb.x / TILE);
  const ty = Math.floor(bomb.y / TILE);
  let brokeWall = false;
  for (let yy = ty - 2; yy <= ty + 2; yy++) {
    for (let xx = tx - 2; xx <= tx + 2; xx++) {
      const t = getTile(xx, yy);
      if (t === T.CRACK) {
        setTile(xx, yy, T.DUNG_FLOOR);
        brokeWall = true;
        addParticles(xx * TILE + 16, yy * TILE + 16, '#8b8578', 12, 100);
      } else if (t === T.BUSH) {
        setTile(xx, yy, T.GRASS);
        addParticles(xx * TILE + 16, yy * TILE + 16, '#3b8b45', 8, 70);
      }
    }
  }
  if (brokeWall) {
    showToast('A hidden passage opens!');
    saveGame();
  }
}

function updateBombs(dt) {
  const remaining = [];
  for (const bomb of game.bombs) {
    bomb.timer -= dt;
    if (bomb.timer <= 0) explodeBomb(bomb);
    else remaining.push(bomb);
  }
  game.bombs = remaining;
}

function updateDrops(dt) {
  const p = game.player;
  const remaining = [];
  for (const drop of game.drops) {
    drop.life -= dt;
    drop.bob += dt * 4;
    if (dist(drop.x, drop.y, p.x, p.y) < 20) {
      if (drop.kind === 'rupee') {
        p.rupees += drop.value || 1;
        addFloater(`+${drop.value || 1}`, drop.x, drop.y - 8, '#7ee0a5');
        Sound.play('rupee');
      } else if (drop.kind === 'heart') {
        p.hp = Math.min(p.maxHp, p.hp + 2);
        addFloater('+1 ♥', drop.x, drop.y - 8, '#ff9a90');
        Sound.play('heart');
      } else if (drop.kind === 'key') {
        p.keys++;
        if (drop.fromRoomReward && game.area === 'dungeon') {
          dungeon.rooms[game.roomY][game.roomX].rewardClaimed = true;
        }
        addFloater('KEY', drop.x, drop.y - 8, '#f5c451');
        Sound.play('key');
        saveGame();
      }
      continue;
    }
    if (drop.life > 0) remaining.push(drop);
  }
  game.drops = remaining;
}

function updateEffects(dt) {
  const particles = [];
  for (const pt of game.particles) {
    pt.life -= dt;
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life > 0) particles.push(pt);
  }
  game.particles = particles;

  const floaters = [];
  for (const f of game.floaters) {
    f.life -= dt;
    f.y -= 22 * dt;
    if (f.life > 0) floaters.push(f);
  }
  game.floaters = floaters;
}

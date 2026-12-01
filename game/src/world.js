// Bloomguard — the simulation. Steps the whole reef once per frame:
// spawning, the wisp's swim / dash / fire, bullets and petals, every
// collision, grazes that pay for risk, pickups, combo decay, wave breaks
// and game over. Drawing is render.js's job; this file never touches the
// canvas.

import { COMBO, PETAL, PICKUPS, PLAYER, VIEW, WAVE } from './config.js';
import { makeEnemy, makeMini, stepEnemy } from './enemies.js';
import { fireBullet, spawnPetalRing, stepBullets, stepPetals } from './bullets.js';
import { moveVector } from './input.js';
import { addScore, beginWave, burst, dropPickup, floater, growCombo } from './state.js';

const KILL_COLOURS = {
  drifter: '#7ef0c9', darter: '#ffb3e2', splitter: '#b7f07e',
  mini: '#d8f07e', bulwark: '#ffc46b', leviathan: '#ff9d6b',
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function registerGraze(world, audio, x, y) {
  world.grazes += 1;
  growCombo(world, COMBO.perGraze);
  world.score += Math.round(15 * world.combo);
  floater(world, x, y - 22, 'GRAZE', '#9be7ff');
  audio.graze();
}

function hurtPlayer(world, audio) {
  const p = world.player;
  if (p.shield > 0 || p.dashTimer > 0 || !p.alive) return false;
  world.lives -= 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.shake = 0.45;
  burst(world, p.x, p.y, '#ff7a6b', 26, 260, 0.6);
  audio.hurt();
  if (world.lives <= 0) {
    p.alive = false;
    world.state = 'gameover';
    world.best = Math.max(world.best, world.score);
    burst(world, p.x, p.y, '#ffd76b', 60, 340, 1.1);
    audio.over();
  } else {
    p.shield = PLAYER.respawnShield;
    p.x = VIEW.width / 2;
    p.y = VIEW.height - 130;
    p.vx = 0;
    p.vy = 0;
  }
  return true;
}

function killEnemy(world, enemy, audio) {
  world.kills += 1;
  growCombo(world, COMBO.perKill);
  addScore(world, enemy.score, enemy.x, enemy.y);
  burst(world, enemy.x, enemy.y, KILL_COLOURS[enemy.kind], enemy.kind === 'leviathan' ? 70 : 14, 240, 0.55);
  audio.kill();

  if (enemy.kind === 'splitter') {
    // Two minis burst out where the splitter died.
    for (let i = 0; i < 2; i++) {
      const angle = world.rng() * Math.PI * 2 + i * 1.7;
      world.enemies.push(makeMini(enemy, world.wave, world.rng, angle));
    }
  }
  if (enemy.kind === 'leviathan') {
    world.shake = 0.7;
    floater(world, enemy.x, enemy.y, 'LEVIATHAN DOWN', '#ffd76b');
  }
  dropPickup(world, enemy);
}

// The full step. `input` is input.js's state object; `audio` is audio.js's.
export function stepWorld(world, input, audio, dt) {
  world.time += dt;
  const p = world.player;
  if (world.shake > 0) world.shake -= dt;

  // Particles and floating labels always drift, whatever the state.
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);

  if (world.state !== 'playing' && world.state !== 'wavebreak') return;

  // --- spawning ---
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const kind = world.spawnQueue.shift();
      world.enemies.push(makeEnemy(kind, world.wave, world.rng));
      if (kind === 'leviathan') audio.boss();
      world.spawnTimer = WAVE.spawnGap;
    }
  }

  // --- the wisp ---
  if (p.alive) {
    const move = moveVector(input);
    p.aim = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.shield > 0) p.shield -= dt;

    if (input.takeDash() && p.dashCooldown <= 0) {
      const dir = move.x !== 0 || move.y !== 0 ? move : { x: Math.cos(p.aim), y: Math.sin(p.aim) };
      p.dashDirX = dir.x;
      p.dashDirY = dir.y;
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      audio.dash();
    }
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDirX * PLAYER.dashSpeed;
      p.vy = p.dashDirY * PLAYER.dashSpeed;
    } else {
      p.vx = move.x * PLAYER.speed;
      p.vy = move.y * PLAYER.speed;
    }
    p.x = clamp(p.x + p.vx * dt, p.radius, VIEW.width - p.radius);
    p.y = clamp(p.y + p.vy * dt, p.radius + 54, VIEW.height - p.radius);
    p.trail.unshift({ x: p.x, y: p.y, life: 0.22 });
    if (p.trail.length > 14) p.trail.pop();
    for (const t of p.trail) t.life -= dt;
    p.trail = p.trail.filter((t) => t.life > 0);

    p.fireTimer -= dt;
    const firing = input.mouseDown || input.keys.has(' ');
    if (firing && p.fireTimer <= 0) {
      p.fireTimer = PLAYER.fireCooldown;
      fireBullet(world);
      audio.shoot();
    }
  }

  // --- projectiles ---
  stepBullets(world, dt);
  stepPetals(world, dt);

  // --- enemies swim; the leviathan sheds petal rings ---
  for (const e of world.enemies) {
    stepEnemy(e, p, dt, world.time);
    if (e.kind === 'leviathan' && e.petalTimer <= 0) {
      e.petalTimer = PETAL.gap;
      spawnPetalRing(world, e);
    }
  }

  // --- bullets vs enemies ---
  const deadBullets = new Set();
  const deadEnemies = new Set();
  for (const b of world.bullets) {
    for (const e of world.enemies) {
      if (deadEnemies.has(e)) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + b.radius) {
        deadBullets.add(b);
        e.hp -= 1;
        e.flash = 0.09;
        audio.hit();
        if (e.hp <= 0) {
          deadEnemies.add(e);
          killEnemy(world, e, audio);
        }
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((b) => !deadBullets.has(b));
  world.enemies = world.enemies.filter((e) => !deadEnemies.has(e));

  // --- enemies and petals vs the wisp; near misses pay (graze) ---
  if (p.alive) {
    for (const e of [...world.enemies]) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < e.radius + p.radius - 2) {
        world.enemies = world.enemies.filter((x) => x !== e);
        burst(world, e.x, e.y, '#ff7a6b', 12, 220, 0.5);
        hurtPlayer(world, audio);
        if (!p.alive) break;
      } else if (!e.grazed && d < PLAYER.grazeRadius + e.radius && p.dashTimer <= 0) {
        e.grazed = true;
        registerGraze(world, audio, e.x, e.y);
      }
    }
  }
  if (p.alive) {
    for (const petal of [...world.petals]) {
      const d = Math.hypot(petal.x - p.x, petal.y - p.y);
      if (d < petal.radius + p.radius - 2) {
        world.petals = world.petals.filter((x) => x !== petal);
        hurtPlayer(world, audio);
        if (!p.alive) break;
      } else if (!petal.grazed && d < PLAYER.grazeRadius) {
        petal.grazed = true;
        registerGraze(world, audio, petal.x, petal.y);
      }
    }
  }

  // --- pickups drift down; the wisp collects them ---
  for (const pk of world.pickups) {
    pk.y += pk.vy * dt;
    pk.life -= dt;
    if (p.alive && Math.hypot(pk.x - p.x, pk.y - p.y) < p.radius + 16) {
      pk.life = 0;
      if (pk.kind === 'spark') {
        addScore(world, PICKUPS.sparkScore, pk.x, pk.y);
        growCombo(world, 0.06);
        audio.spark();
      } else {
        world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
        floater(world, pk.x, pk.y - 14, '+1 LIFE', '#ff9db0');
        audio.heart();
      }
    }
  }
  world.pickups = world.pickups.filter((pk) => pk.life > 0 && pk.y < VIEW.height + 20);

  // --- combo decay ---
  if (world.comboTimer > 0) world.comboTimer -= dt;
  else if (world.combo > 1) world.combo = Math.max(1, world.combo - COMBO.decay * dt);

  // --- wave clear: bonus, a breather card, then the next wave ---
  if (world.state === 'playing' && world.spawnQueue.length === 0 && world.enemies.length === 0) {
    world.state = 'wavebreak';
    world.breakTimer = WAVE.bannerTime;
    const bonus = 100 + world.wave * 25;
    world.score += bonus;
    floater(world, VIEW.width / 2, VIEW.height / 2 - 60, `WAVE BONUS +${bonus}`, '#ffe9a8');
    audio.wave();
  } else if (world.state === 'wavebreak') {
    world.breakTimer -= dt;
    if (world.breakTimer <= 0) {
      world.state = 'playing';
      beginWave(world);
    }
  }
}

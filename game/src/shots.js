// Bloomguard — staged scenes for screenshots. Puts the game into a
// photogenic, honest state for each screenshot the entry hands in (title,
// mid-wave fight, leviathan, game over). These are the game's own entities
// drawn by its own renderer; nothing is painted by hand outside the game.
// Run with `?shot=title|wave|leviathan|gameover&seed=<text>` — main.js
// freezes the simulation in shot mode so the scene holds still.

import { createPlayer } from './enemies.js';
import { KINDS } from './config.js';

// One staged enemy, placed exactly where the photo wants it.
function stagedEnemy(world, kind, x, y, hpScale = 1) {
  const spec = KINDS[kind];
  const e = {
    id: 900 + world.enemies.length,
    kind, x, y, vx: 0, vy: 0,
    hp: Math.max(1, Math.round(spec.hp * hpScale)),
    maxHp: spec.hp,
    radius: spec.radius,
    score: spec.score,
    speed: spec.speed,
    phase: (x * 0.37 + y * 0.11) % 6.28,
    state: 'swim',
    stateTimer: 1,
    petalTimer: 1,
    flash: 0,
    grazed: false,
  };
  world.enemies.push(e);
  return e;
}

// A line of bullets already in flight from the wisp.
function stagedBullets(world, fromX, fromY, angle, count, gap) {
  for (let i = 0; i < count; i++) {
    world.bullets.push({
      x: fromX + Math.cos(angle) * gap * (i + 1),
      y: fromY + Math.sin(angle) * gap * (i + 1),
      vx: Math.cos(angle) * 780,
      vy: Math.sin(angle) * 780,
      radius: 4,
      life: 0.9,
    });
  }
}

function stagedPickups(world, spots) {
  for (const [x, y, kind] of spots) {
    world.pickups.push({ kind, x, y, vy: 0, life: 6, phase: x * 0.05 });
  }
}

export function stageShot(world, name) {
  const p = world.player;
  world.best = 23140;

  if (name === 'wave') {
    world.state = 'playing';
    world.wave = 4;
    world.score = 12450;
    world.kills = 63;
    world.grazes = 9;
    world.lives = 3;
    world.combo = 5.2;
    world.comboTimer = 1.9;
    p.x = 470; p.y = 430;
    p.aim = Math.atan2(300 - p.y, 760 - p.x);
    p.trail = [
      { x: 428, y: 452, life: 0.2 }, { x: 392, y: 470, life: 0.15 }, { x: 358, y: 486, life: 0.1 },
    ];
    stagedEnemy(world, 'drifter', 760, 300);
    stagedEnemy(world, 'drifter', 850, 210);
    stagedEnemy(world, 'darter', 950, 420).state = 'coil';
    stagedEnemy(world, 'splitter', 250, 190);
    stagedEnemy(world, 'bulwark', 1080, 160, 0.55);
    stagedEnemy(world, 'mini', 660, 520);
    stagedEnemy(world, 'drifter', 150, 470);
    stagedBullets(world, p.x, p.y, p.aim, 3, 64);
    stagedPickups(world, [[600, 250, 'spark'], [905, 545, 'spark']]);
    world.particles.push(
      { x: 742, y: 288, vx: 30, vy: -12, life: 0.5, max: 0.6, size: 4, colour: '#7ef0c9' },
      { x: 776, y: 318, vx: -24, vy: 16, life: 0.4, max: 0.6, size: 3, colour: '#7ef0c9' },
    );
    world.floaters.push({ x: 760, y: 262, text: '+208', colour: '#ffe9a8', life: 0.8, max: 0.9 });
    return;
  }

  if (name === 'leviathan') {
    world.state = 'playing';
    world.wave = 5;
    world.score = 18930;
    world.kills = 88;
    world.grazes = 14;
    world.lives = 2;
    world.combo = 6.8;
    world.comboTimer = 2.2;
    p.x = 560; p.y = 470;
    p.aim = Math.atan2(130 - p.y, 660 - p.x);
    const boss = stagedEnemy(world, 'leviathan', 660, 170, 0.62);
    boss.y = 170;
    stagedEnemy(world, 'drifter', 240, 260);
    stagedEnemy(world, 'darter', 1050, 330);
    stagedEnemy(world, 'mini', 830, 300);
    stagedBullets(world, p.x, p.y, p.aim, 4, 58);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.5;
      world.petals.push({
        x: boss.x + Math.cos(a) * 110,
        y: boss.y + Math.sin(a) * 110,
        vx: Math.cos(a) * 148, vy: Math.sin(a) * 148,
        radius: 7, life: 5, grazed: i === 2,
      });
    }
    stagedPickups(world, [[420, 560, 'spark'], [760, 585, 'heart']]);
    world.floaters.push({ x: 612, y: 420, text: 'GRAZE', colour: '#9be7ff', life: 0.8, max: 0.9 });
    return;
  }

  if (name === 'gameover') {
    world.state = 'gameover';
    world.wave = 7;
    world.score = 27480;
    world.best = 27480;
    world.kills = 121;
    world.grazes = 19;
    world.lives = 0;
    world.player = createPlayer();
    world.player.alive = false;
    stagedEnemy(world, 'drifter', 300, 220);
    stagedEnemy(world, 'splitter', 980, 200);
    stagedEnemy(world, 'bulwark', 1080, 430, 0.8);
    stagedEnemy(world, 'darter', 190, 430);
    stagedEnemy(world, 'drifter', 700, 130);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      world.particles.push({
        x: 640 + Math.cos(a) * (30 + (i % 4) * 16),
        y: 520 + Math.sin(a) * (30 + (i % 4) * 16),
        vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
        life: 0.9, max: 1.1, size: 3.5,
        colour: i % 3 ? '#ffd76b' : '#6be7ff',
      });
    }
    return;
  }

  // 'title' and anything unknown: the title card over a reef coming alive.
  // The wisp sits below the panel so it stays visible in front of the bloom.
  world.state = 'title';
  world.wave = 1;
  world.score = 0;
  world.lives = 3;
  p.x = 640; p.y = 560;
  stagedEnemy(world, 'drifter', 240, 150);
  stagedEnemy(world, 'drifter', 1030, 120);
  stagedEnemy(world, 'darter', 1120, 300);
  stagedEnemy(world, 'splitter', 150, 330);
  stagedEnemy(world, 'drifter', 880, 90);
  stagedPickups(world, [[330, 540, 'spark'], [950, 520, 'spark']]);
}

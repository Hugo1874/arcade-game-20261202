// Bloomguard — state. Owns the whole game state object (score, lives,
// wave, combo, every list of things in the reef) and the run lifecycle:
// fresh state, start a run, open a wave. The per-frame simulation lives
// in world.js; this file never steps anything, it only builds and resets.
// The small helpers at the bottom (bursts, floating text, score, combo)
// are shared by world.js and shots.js.

import { COMBO, PICKUPS, PLAYER, WAVE } from './config.js';
import { createPlayer, waveRoster } from './enemies.js';

export function createWorld(rng) {
  return {
    rng,
    state: 'title', // title | playing | wavebreak | gameover
    time: 0,
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 0,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    grazes: 0,
    player: createPlayer(),
    enemies: [],
    bullets: [],
    petals: [],
    pickups: [],
    particles: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    breakTimer: 0,
    shake: 0,
    banner: '',
  };
}

export function startRun(world) {
  world.state = 'playing';
  world.score = 0;
  world.lives = PLAYER.startLives;
  world.wave = 0;
  world.combo = 1;
  world.comboTimer = 0;
  world.kills = 0;
  world.grazes = 0;
  world.player = createPlayer();
  world.enemies = [];
  world.bullets = [];
  world.petals = [];
  world.pickups = [];
  world.particles = [];
  world.floaters = [];
  beginWave(world);
}

export function beginWave(world) {
  world.wave += 1;
  world.spawnQueue = waveRoster(world.wave, world.rng);
  world.spawnTimer = 0.4;
  world.banner = world.wave % WAVE.bossEvery === 0
    ? `WAVE ${world.wave} — THE LEVIATHAN STIRS`
    : `WAVE ${world.wave}`;
}

// A spray of fading motes at (x, y).
export function burst(world, x, y, colour, count, speed, life) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const v = speed * (0.3 + world.rng() * 0.7);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: life * (0.5 + world.rng() * 0.5),
      max: life,
      size: 2 + world.rng() * 3,
      colour,
    });
  }
}

// A score label that drifts up and fades.
export function floater(world, x, y, text, colour) {
  world.floaters.push({ x, y, text, colour, life: 0.9, max: 0.9 });
}

// Add base points times the current combo, and show the gain.
export function addScore(world, base, x, y) {
  const gained = Math.round(base * world.combo);
  world.score += gained;
  if (base >= 40) floater(world, x, y - 18, `+${gained}`, '#ffe9a8');
  return gained;
}

export function growCombo(world, amount) {
  world.combo = Math.min(COMBO.max, world.combo + amount);
  world.comboTimer = COMBO.window;
}

// Drop a pickup where something died: bulwarks may give a heart, the
// rest of the fallen may leave a spark.
export function dropPickup(world, enemy) {
  const roll = world.rng();
  if (enemy.kind === 'bulwark' && roll < PICKUPS.heartFromBulwark && world.lives < PLAYER.maxLives) {
    world.pickups.push({ kind: 'heart', x: enemy.x, y: enemy.y, vy: PICKUPS.fallSpeed, life: PICKUPS.life, phase: world.rng() * 6 });
  } else if (roll < PICKUPS.sparkChance) {
    world.pickups.push({ kind: 'spark', x: enemy.x, y: enemy.y, vy: PICKUPS.fallSpeed, life: PICKUPS.life, phase: world.rng() * 6 });
  }
}

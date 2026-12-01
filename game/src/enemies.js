// Bloomguard — enemies. Builds everything that swims against the player
// (the wisp itself, five kinds of void-spawn plus the leviathan) and steps
// each kind's movement pattern. Collisions and scoring live in world.js;
// this file only decides where things are and how they move.

import { KINDS, PLAYER, VIEW, WAVE } from './config.js';
import { between } from './random.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height - 130,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    aim: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    shield: 0,
    alive: true,
    trail: [],
  };
}

let nextId = 1;

function baseEnemy(kind, x, y, waveNumber, rng) {
  const spec = KINDS[kind];
  // Drifters and splitters toughen up every few waves.
  const hpBonus = (kind === 'drifter' || kind === 'splitter')
    ? Math.floor((waveNumber - 1) / WAVE.hpGrowthEvery)
    : 0;
  return {
    id: nextId++,
    kind,
    x, y,
    vx: 0, vy: 0,
    hp: spec.hp + hpBonus,
    maxHp: spec.hp + hpBonus,
    radius: spec.radius,
    score: spec.score,
    speed: spec.speed * (1 + WAVE.speedGrowth * (waveNumber - 1)) * between(rng, 0.88, 1.12),
    phase: between(rng, 0, Math.PI * 2),
    state: 'swim',
    stateTimer: between(rng, 0.4, 1.1),
    petalTimer: 1.2,
    flash: 0,
    grazed: false,
  };
}

// A spawn point at the rim of the reef: mostly the dark water above,
// sometimes the sides.
export function spawnPoint(rng) {
  const side = rng();
  if (side < 0.62) return { x: between(rng, 40, VIEW.width - 40), y: -30 };
  if (side < 0.81) return { x: -30, y: between(rng, 30, VIEW.height * 0.45) };
  return { x: VIEW.width + 30, y: between(rng, 30, VIEW.height * 0.45) };
}

// A wave's roster: drifters early, the whole menagerie later, and a
// leviathan with a small escort every WAVE.bossEvery waves.
export function waveRoster(waveNumber, rng) {
  if (waveNumber % WAVE.bossEvery === 0) {
    return ['leviathan', 'drifter', 'drifter', 'darter', 'darter'];
  }
  const count = WAVE.baseCount + (waveNumber - 1) * WAVE.countStep;
  const roster = [];
  for (let i = 0; i < count; i++) {
    const roll = rng();
    if (waveNumber >= 2 && roll < 0.18) roster.push('darter');
    else if (waveNumber >= 3 && roll < 0.32) roster.push('splitter');
    else if (waveNumber >= 4 && roll < 0.40) roster.push('bulwark');
    else roster.push('drifter');
  }
  return roster;
}

export function makeEnemy(kind, waveNumber, rng) {
  const at = spawnPoint(rng);
  return baseEnemy(kind, at.x, at.y, waveNumber, rng);
}

// A splitter's children, flung out at the given angle.
export function makeMini(parent, waveNumber, rng, angle) {
  const mini = baseEnemy('mini', parent.x, parent.y, waveNumber, rng);
  mini.vx = Math.cos(angle) * 150;
  mini.vy = Math.sin(angle) * 150;
  return mini;
}

// One movement step per kind. Drifters and their kin weave as they home
// in, darters pause, coil and lunge, bulwarks simply bear down, and the
// leviathan holds the top of the reef (world.js times its petal rings).
export function stepEnemy(e, player, dt, time) {
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  e.stateTimer -= dt;

  if (e.kind === 'drifter' || e.kind === 'splitter' || e.kind === 'mini') {
    const weave = Math.sin(time * 2.1 + e.phase) * 0.55;
    const wx = ux + -uy * weave;
    const wy = uy + ux * weave;
    const wLen = Math.hypot(wx, wy) || 1;
    e.vx += ((wx / wLen) * e.speed - e.vx) * Math.min(1, dt * 3);
    e.vy += ((wy / wLen) * e.speed - e.vy) * Math.min(1, dt * 3);
  } else if (e.kind === 'darter') {
    if (e.state === 'swim') {
      e.vx += (ux * e.speed - e.vx) * Math.min(1, dt * 4);
      e.vy += (uy * e.speed - e.vy) * Math.min(1, dt * 4);
      if (e.stateTimer <= 0 && dist < 430) {
        e.state = 'coil';
        e.stateTimer = 0.38;
      }
    } else if (e.state === 'coil') {
      e.vx *= 0.82;
      e.vy *= 0.82;
      if (e.stateTimer <= 0) {
        e.state = 'lunge';
        e.stateTimer = 0.55;
        e.vx = ux * 430;
        e.vy = uy * 430;
      }
    } else if (e.stateTimer <= 0) {
      e.state = 'swim';
      e.stateTimer = 0.5 + ((e.phase * 7) % 0.7);
    }
  } else if (e.kind === 'bulwark') {
    e.vx += (ux * e.speed - e.vx) * Math.min(1, dt * 2);
    e.vy += (uy * e.speed - e.vy) * Math.min(1, dt * 2);
  } else if (e.kind === 'leviathan') {
    const anchorY = 118;
    e.vx += ((Math.sin(time * 0.5 + e.phase) * 46) - e.vx) * Math.min(1, dt * 2);
    e.vy += ((anchorY - e.y) * 0.6 - e.vy) * Math.min(1, dt * 2);
    e.petalTimer -= dt;
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  if (e.flash > 0) e.flash -= dt;
}

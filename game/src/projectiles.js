// Everything that flies: the wisp's light bolts, the void's petals, and
// the sparks and hearts the fallen drop. Factories here, motion here;
// collisions live in the simulation, which owns the arrays.

import { T } from './tuning.js';

export function makeBolt(x, y, angle) {
  return {
    x,
    y,
    vx: Math.cos(angle) * T.boltSpeed,
    vy: Math.sin(angle) * T.boltSpeed,
    r: T.boltRadius,
    life: T.boltLife,
  };
}

export function makePetal(x, y, angle, speed) {
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: T.petalRadius,
    life: T.petalLife,
    grazed: false, // already paid a graze once; never pays twice.
  };
}

export function makePickup(kind, x, y, rng) {
  return {
    kind, // 'spark' or 'heart'
    x,
    y,
    vx: rng.range(-26, 26),
    vy: T.pickupFall,
    r: kind === 'heart' ? 12 : 8,
    life: 9,
    bob: rng.range(0, Math.PI * 2),
  };
}

// Move every projectile one frame and drop the spent ones. Returns nothing;
// the arrays are edited in place.
export function stepProjectiles(game, dt) {
  const { bolts, petals, pickups } = game;
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > T.width + 20 || b.y < -20 || b.y > T.height + 20) {
      bolts.splice(i, 1);
    }
  }
  for (let i = petals.length - 1; i >= 0; i--) {
    const p = petals[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0 || p.x < -24 || p.x > T.width + 24 || p.y < -24 || p.y > T.height + 24) {
      petals.splice(i, 1);
    }
  }
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.bob += dt * 3;
    p.x += p.vx * dt + Math.sin(p.bob) * 12 * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 0.6 * dt;
    p.life -= dt;
    if (p.life <= 0 || p.y > T.height + 20) pickups.splice(i, 1);
  }
}

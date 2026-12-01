// Bloomguard — projectiles. Everything that flies in a straight line:
// the wisp's light-bullets and the leviathan's petal rings. This file
// builds them, steps them and culls them when they leave the reef; who
// they hit is world.js's job.

import { PETAL, PLAYER, VIEW } from './config.js';

// One shot from the wisp's nose, along its aim.
export function fireBullet(world) {
  const p = world.player;
  world.bullets.push({
    x: p.x + Math.cos(p.aim) * 18,
    y: p.y + Math.sin(p.aim) * 18,
    vx: Math.cos(p.aim) * PLAYER.bulletSpeed,
    vy: Math.sin(p.aim) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    life: 0.9,
  });
}

export function stepBullets(world, dt) {
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < VIEW.width + 20 && b.y > -20 && b.y < VIEW.height + 20,
  );
}

// The leviathan's attack: a ring of petals fanning out from its body,
// slowly rotating so the gaps drift.
export function spawnPetalRing(world, boss) {
  const shots = 6 + Math.floor(world.wave / 5);
  for (let i = 0; i < shots; i++) {
    const a = (i / shots) * Math.PI * 2 + world.time * 0.7;
    world.petals.push({
      x: boss.x, y: boss.y,
      vx: Math.cos(a) * PETAL.speed,
      vy: Math.sin(a) * PETAL.speed,
      radius: PETAL.radius,
      life: 6,
      grazed: false,
    });
  }
}

export function stepPetals(world, dt) {
  for (const petal of world.petals) {
    petal.x += petal.vx * dt;
    petal.y += petal.vy * dt;
    petal.life -= dt;
  }
  world.petals = world.petals.filter(
    (pt) => pt.life > 0 && pt.x > -30 && pt.x < VIEW.width + 30 && pt.y > -30 && pt.y < VIEW.height + 30,
  );
}

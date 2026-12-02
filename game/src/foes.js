// The void-spawn: five kinds, each with its own way of coming at the
// reef, plus the Leviathan that closes every fifth wave. A foe is plain
// data; movement lives in stepFoe, spawning in buildWaveQueue.

import { T, KINDS, waveMix } from './tuning.js';

let nextId = 1;

export function makeFoe(kind, x, y, wave) {
  const k = KINDS[kind];
  const hp = kind === 'leviathan' ? k.hp + (wave - 5) * 18 : k.hp;
  return {
    id: nextId++,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp,
    maxHp: hp,
    radius: k.radius,
    speed: k.speed,
    score: k.score,
    age: 0,
    phase: Math.random() * Math.PI * 2,
    // Darter state: 0 = drifting down, 1 = winding up, 2 = lunging.
    mode: 0,
    modeT: 1 + Math.random() * 1.4,
    lockX: 0,
    lockY: 0,
    // Leviathan ring timer.
    ringT: 2.5,
    flash: 0, // white hit-flash, counts down.
    grazed: false,
  };
}

// One foe, one frame of movement. `game` supplies the player position,
// the petal-ring spawner and the seeded rng; the foe only reads them.
export function stepFoe(foe, dt, game) {
  const k = KINDS[foe.kind];
  foe.age += dt;
  if (foe.flash > 0) foe.flash -= dt;

  switch (foe.kind) {
    case 'drifter': {
      foe.y += foe.speed * dt;
      foe.x += Math.sin(foe.age * k.weaveFreq + foe.phase) * k.weave * dt;
      break;
    }
    case 'mini': {
      foe.y += foe.speed * dt;
      // Splitter-spawned minis carry a sideways kick (vx set at birth);
      // apply it and let it decay, so the burst really scatters.
      foe.x += foe.vx * dt;
      foe.vx *= Math.max(0, 1 - 2.5 * dt);
      foe.x += Math.sin(foe.age * k.weaveFreq + foe.phase) * k.weave * dt;
      break;
    }
    case 'splitter': {
      foe.y += foe.speed * dt;
      foe.x += Math.sin(foe.age * k.weaveFreq + foe.phase) * k.weave * dt;
      break;
    }
    case 'bulwark': {
      foe.y += foe.speed * dt;
      foe.x += Math.sin(foe.age * k.weaveFreq + foe.phase) * k.weave * dt;
      break;
    }
    case 'darter': {
      foe.modeT -= dt;
      if (foe.mode === 0) {
        foe.y += foe.speed * 0.7 * dt;
        if (foe.modeT <= 0) {
          foe.mode = 1;
          foe.modeT = 0.45;
          foe.lockX = game.player.x;
          foe.lockY = game.player.y;
        }
      } else if (foe.mode === 1) {
        // Wind up: shiver in place, telegraphing the lunge.
        foe.x += Math.sin(foe.age * 40) * 14 * dt;
        if (foe.modeT <= 0) {
          foe.mode = 2;
          foe.modeT = 0.9;
          const dx = foe.lockX - foe.x;
          const dy = foe.lockY - foe.y;
          const len = Math.hypot(dx, dy) || 1;
          foe.vx = (dx / len) * 420;
          foe.vy = (dy / len) * 420;
        }
      } else {
        foe.x += foe.vx * dt;
        foe.y += foe.vy * dt;
        if (foe.modeT <= 0) {
          foe.mode = 0;
          foe.modeT = 1.1 + game.rng.next() * 1.2;
          foe.vx = 0;
          foe.vy = 0;
        }
      }
      break;
    }
    case 'leviathan': {
      // It holds the top of the reef, swaying side to side, and sheds
      // rings of petals on a timer that quickens as it is hurt.
      const targetY = 120;
      foe.y += (targetY - foe.y) * Math.min(1, dt * 1.2);
      foe.x = T.width / 2 + Math.sin(foe.age * 0.55) * 260;
      foe.ringT -= dt;
      if (foe.ringT <= 0) {
        const hurt = 1 - foe.hp / foe.maxHp;
        foe.ringT = Math.max(1.1, 2.6 - hurt * 1.3);
        const petals = 10 + Math.floor(hurt * 6);
        game.spawnPetalRing(foe.x, foe.y + 30, petals, T.petalSpeed);
      }
      break;
    }
    default:
      foe.y += foe.speed * dt;
  }

  // Keep drifters inside the reef; lunging darters may leave and return.
  if (foe.kind !== 'darter') {
    foe.x = Math.max(foe.radius, Math.min(T.width - foe.radius, foe.x));
  }
}

// The spawn list for a wave: an ordered queue of {at, kind, x} where `at`
// is seconds after the wave banner. The fifth wave (and every fifth after)
// is a Leviathan with a small escort.
export function buildWaveQueue(wave, rng) {
  const queue = [];
  if (wave % 5 === 0) {
    queue.push({ at: 0.4, kind: 'leviathan', x: T.width / 2 });
    const escort = 4 + Math.floor(wave / 5);
    for (let i = 0; i < escort; i++) {
      queue.push({ at: 1.2 + i * 1.1, kind: 'drifter', x: rng.range(60, T.width - 60) });
    }
    return queue;
  }
  const mix = waveMix(wave, rng);
  const kinds = [];
  for (const [kind, n] of Object.entries(mix)) {
    for (let i = 0; i < n; i++) kinds.push(kind);
  }
  // Shuffle the order so the wave never reads as a fixed pattern.
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  kinds.forEach((kind, i) => {
    queue.push({ at: 0.6 + i * T.spawnGap, kind, x: rng.range(50, T.width - 50) });
  });
  return queue;
}

// Bloomguard tuning: every number the game balances on lives here, so a
// balance pass touches one file and nothing else.

export const T = {
  // Playfield (the canvas is fixed at this logical size and scaled by CSS).
  width: 960,
  height: 640,
  floorY: 596, // the reef floor; the Heartbloom sits on it.

  // The lantern-wisp you steer.
  playerRadius: 13,
  playerSpeed: 345,
  playerAccel: 2600,
  playerFriction: 6.5,
  fireInterval: 0.15,
  boltSpeed: 640,
  boltRadius: 4,
  boltLife: 1.1,

  // Dash: a burst with brief invulnerability, then a cooldown.
  dashSpeed: 920,
  dashTime: 0.16,
  dashCooldown: 1.35,
  dashInvuln: 0.34,

  // Getting hit: a short shield so one mistake is not two.
  hitInvuln: 2.0,
  hitKnockback: 260,

  // Lives and the combo ladder.
  livesStart: 3,
  livesMax: 5,
  comboMax: 8,
  comboWindow: 3.2, // seconds a kill or graze keeps the combo alive.
  grazeRadius: 34, // a petal inside this ring (but not touching) is a graze.
  grazeScore: 15,

  // Pickups.
  sparkScore: 25,
  sparkChance: 0.22,
  heartChance: 0.045,
  pickupFall: 46,

  // Enemy bullets.
  petalSpeed: 105,
  petalRadius: 6,
  petalLife: 9,

  // Waves.
  waveClearPause: 2.4, // breather between waves, in seconds.
  waveBannerTime: 1.8,
  spawnGap: 0.55, // seconds between spawns inside a wave.

  // The Heartbloom the void is trying to reach.
  bloomX: 480,
  bloomY: 596,
  bloomRadius: 34,
};

// One entry per void-spawn kind: hit points, speed, size, score and what
// it does when it dies. The Leviathan's hit points scale with its wave.
export const KINDS = {
  drifter:   { hp: 1, speed: 58,  radius: 16, score: 50,  weave: 46, weaveFreq: 1.6 },
  darter:    { hp: 1, speed: 74,  radius: 14, score: 80,  weave: 0,  weaveFreq: 0 },
  splitter:  { hp: 3, speed: 44,  radius: 22, score: 120, weave: 20, weaveFreq: 1.1 },
  mini:      { hp: 1, speed: 132, radius: 9,  score: 30,  weave: 30, weaveFreq: 2.6 },
  bulwark:   { hp: 7, speed: 27,  radius: 30, score: 200, weave: 8,  weaveFreq: 0.7 },
  leviathan: { hp: 90, speed: 24, radius: 72, score: 2000, weave: 0, weaveFreq: 0 },
};

// How a wave is built: how many of each kind appear, and how fast they
// come. Later waves lean on the tougher kinds; every fifth wave is a boss.
export function waveMix(wave, rng) {
  const total = 6 + wave * 3;
  const mix = { drifter: 0, darter: 0, splitter: 0, bulwark: 0 };
  for (let i = 0; i < total; i++) {
    const roll = rng.next();
    if (wave >= 5 && roll < 0.10) mix.bulwark++;
    else if (wave >= 3 && roll < 0.34) mix.splitter++;
    else if (wave >= 2 && roll < 0.58) mix.darter++;
    else mix.drifter++;
  }
  return mix;
}

// Bloomguard — tuning. Every number that balances the game lives in this
// one file; the other modules only describe what things do, never how
// strong, fast or rewarding they are.

export const VIEW = { width: 1280, height: 663 };

// The lantern-wisp the player steers.
export const PLAYER = {
  radius: 14,
  speed: 335,
  fireCooldown: 0.115,
  bulletSpeed: 780,
  bulletRadius: 4,
  startLives: 3,
  maxLives: 5,
  respawnShield: 2.2, // seconds of mercy after a hit
  dashTime: 0.16,
  dashSpeed: 1150,
  dashCooldown: 1.5,
  grazeRadius: 44, // near-miss ring around the wisp
};

// The combo: kills and grazes feed it, time starves it.
export const COMBO = {
  window: 2.6, // seconds a chain stays fed
  perKill: 0.34,
  perGraze: 0.12,
  max: 8,
  decay: 0.55, // multiplier lost per second after the window lapses
};

// Void-spawn archetypes. hp, speed and score are base values; waves scale
// them up, so the same six shapes keep getting meaner.
export const KINDS = {
  drifter: { hp: 2, speed: 62, radius: 17, score: 40 },
  darter: { hp: 1, speed: 96, radius: 12, score: 60 },
  splitter: { hp: 3, speed: 52, radius: 20, score: 70 },
  mini: { hp: 1, speed: 118, radius: 9, score: 25 },
  bulwark: { hp: 9, speed: 34, radius: 27, score: 160 },
  leviathan: { hp: 65, speed: 26, radius: 58, score: 1500 },
};

export const WAVE = {
  baseCount: 6, // wave 1 roster size; grows by countStep each wave
  countStep: 3,
  spawnGap: 0.85, // seconds between spawns inside a wave
  bannerTime: 1.6, // how long the WAVE N card hangs between waves
  speedGrowth: 0.045, // extra speed per wave, as a fraction
  hpGrowthEvery: 3, // every 3rd wave, drifters and splitters gain +1 hp
  bossEvery: 5, // every 5th wave the leviathan comes instead of a crowd
};

export const PICKUPS = {
  sparkChance: 0.34, // chance a kill drops a spark
  sparkScore: 30,
  heartFromBulwark: 0.3, // bulwarks may drop a life, if room for one
  fallSpeed: 66,
  life: 7, // seconds before a pickup fades out
};

// The leviathan's petal rings.
export const PETAL = { speed: 148, radius: 7, gap: 1.35 };

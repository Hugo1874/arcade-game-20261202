// Bloomguard — seeded randomness. One tiny deterministic generator
// (mulberry32, keyed by an FNV-1a hash of the seed text) so a `?seed=` in
// the URL replays the exact same reef. The screenshot scenes depend on
// that; live play seeds from the clock instead.

export function makeRng(seedText) {
  let hash = 2166136261;
  const text = String(seedText ?? 'bloomguard');
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return function rng() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function between(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

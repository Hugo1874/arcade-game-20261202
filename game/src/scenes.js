// Staged scenes for screenshots: ?shot=start|play|leviathan|over&seed=N.
// Each scene is built by driving the real simulation with scripted input
// for a fixed number of ticks, then freezing it — the picture is a real
// frame of the game, not a posed mock-up.

import { T } from './tuning.js';
import { makeRng } from './rng.js';
import { makeFoe } from './foes.js';

// A stand-in for Controls that swims in a slow circle, aims at the
// nearest foe and holds the trigger down.
function scriptedControls(game, t) {
  let target = null;
  let best = Infinity;
  for (const f of game.foes) {
    const d = (f.x - game.player.x) ** 2 + (f.y - game.player.y) ** 2;
    if (d < best) {
      best = d;
      target = f;
    }
  }
  const aimX = target ? target.x : game.player.x;
  const aimY = target ? target.y : game.player.y - 100;
  return {
    mouse: { x: aimX, y: aimY, down: true, moved: true },
    axis() {
      return { x: Math.cos(t * 0.9) * 0.55, y: Math.sin(t * 0.7) * 0.35 };
    },
    firing() {
      return true;
    },
    dashing() {
      return false;
    },
    wasPressed() {
      return false;
    },
    endFrame() {},
  };
}

function runScripted(game, seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    game.update(dt, scriptedControls(game, i * dt));
    if (game.state !== 'playing') break;
  }
}

function clearBanner(game) {
  game.bannerText = '';
  game.bannerTimer = 0;
  game.betweenWaves = 0;
}

export function stageShot(game, name, seed) {
  game.rng = makeRng(seed);
  if (name === 'start') {
    // Title screen over the ambient reef; nothing to simulate.
    return;
  }
  if (name === 'play') {
    game.startGame();
    game.wave = 4;
    game.score = 12450;
    game.combo = 4;
    game.comboTimer = T.comboWindow;
    game.kills = 58;
    game.grazes = 12;
    game.spawnQueue = [];
    clearBanner(game);
    const rng = game.rng;
    const spots = [
      ['drifter', 180, 120],
      ['drifter', 700, 90],
      ['darter', 420, 150],
      ['splitter', 300, 200],
      ['bulwark', 620, 170],
      ['drifter', 820, 230],
      ['darter', 120, 260],
    ];
    for (const [kind, x, y] of spots) {
      const foe = makeFoe(kind, x, y, 4);
      foe.age = rng.range(0, 2);
      game.foes.push(foe);
    }
    game.player.x = 480;
    game.player.y = 470;
    runScripted(game, 2.2);
    game.frozen = true;
    return;
  }
  if (name === 'leviathan') {
    game.startGame();
    game.wave = 5;
    game.score = 31200;
    game.combo = 6;
    game.comboTimer = T.comboWindow;
    game.kills = 96;
    game.grazes = 27;
    game.spawnQueue = [];
    clearBanner(game);
    const boss = makeFoe('leviathan', T.width / 2, 120, 5);
    boss.ringT = 0.2; // shed a ring almost at once.
    game.foes.push(boss);
    for (const [kind, x, y] of [
      ['drifter', 200, 240],
      ['drifter', 760, 220],
      ['splitter', 480, 300],
    ]) {
      game.foes.push(makeFoe(kind, x, y, 5));
    }
    game.player.x = 480;
    game.player.y = 500;
    runScripted(game, 3.4);
    game.frozen = true;
    return;
  }
  if (name === 'over') {
    game.startGame();
    game.wave = 6;
    game.score = 48200;
    game.kills = 137;
    game.grazes = 21;
    game.best = 52100;
    game.spawnQueue = [];
    clearBanner(game);
    for (const [kind, x, y] of [
      ['drifter', 220, 140],
      ['darter', 700, 180],
      ['splitter', 430, 110],
    ]) {
      game.foes.push(makeFoe(kind, x, y, 6));
    }
    game.player.x = 480;
    game.player.y = 470;
    runScripted(game, 1.2);
    game.lives = 0;
    game.gameOver();
    game.frozen = true;
  }
}

// The shot this page was asked for, from its query string.
export function shotFromUrl() {
  const q = new URLSearchParams(window.location.search);
  const name = q.get('shot');
  if (!name) return null;
  const seed = Number(q.get('seed') ?? '7') || 7;
  return { name, seed };
}

// Bloomguard — Reef of the Last Light. Wiring only: boot the canvas,
// run the loop, hand action keys to the game. Everything else lives in
// its own module.

import { T } from './tuning.js';
import { makeRng } from './rng.js';
import { Controls } from './controls.js';
import { SoundBank } from './sound.js';
import { Game } from './simulation.js';
import { drawWorld } from './drawing.js';
import { stageShot, shotFromUrl } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const urlSeed = Number(new URLSearchParams(window.location.search).get('seed') ?? '0') || 0;
const rng = makeRng(urlSeed || (Date.now() % 2147483647));
const sound = new SoundBank();
const game = new Game(rng, sound);
const controls = new Controls(canvas);
controls.onFirstGesture = () => sound.ensure();

// Debug and play-test hook: the console can inspect and drive the game.
window.__bloomguard = { game, controls, sound };

const shot = shotFromUrl();
if (shot) {
  stageShot(game, shot.name, shot.seed);
  // A staged scene renders frozen; the loop below still paints it.
} else {
  game.resetRun();
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;

  if (controls.wasPressed('Enter')) {
    if (game.state === 'title' || game.state === 'over') {
      sound.ensure();
      game.startGame();
    }
  }
  if (controls.wasPressed('KeyM')) {
    const muted = sound.toggleMute();
    game.popups.push({
      x: T.width / 2,
      y: 120,
      text: muted ? 'MUTED' : 'SOUND ON',
      life: 0.9,
      color: '#8ef6ff',
    });
  }
  if (controls.wasPressed('KeyP') && game.state === 'playing') {
    game.paused = !game.paused;
  }

  game.update(dt, controls);
  controls.endFrame();
  drawWorld(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

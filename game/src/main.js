// Bloomguard — the game's entry point. Wires the pieces together
// (canvas, input, audio, world, renderer), runs the frame loop on a
// clamped timestep, and moves between title, play and game over when the
// player confirms. In `?shot=` mode it stages one scene and holds it
// still for the screenshot instead of simulating.

import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { makeRng } from './random.js';
import { createWorld, startRun } from './state.js';
import { stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = params.get('seed') ?? (shotName ? 'bloomguard-shots' : `bloom-${Date.now()}`);

const input = createInput(canvas);
const audio = createAudio();

const world = createWorld(makeRng(seed));
try {
  world.best = Number(localStorage.getItem('bloomguard-best') ?? 0) || 0;
} catch {
  world.best = 0;
}

if (shotName) {
  stageShot(world, shotName);
  world.time = 1.25; // let the glow pulses sit mid-beat for the photo
} else {
  stageShot(world, 'title-decoration');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;

  audio.setMuted(input.muted);

  if (shotName) {
    // Frozen scene: only the clock behind the glow animations advances.
    world.time += dt;
  } else {
    if ((world.state === 'title' || world.state === 'gameover') && input.takeConfirm()) {
      audio.unlock();
      startRun(world);
      audio.wave();
    } else if (world.state === 'playing' || world.state === 'wavebreak') {
      input.takeConfirm(); // discard clicks that were really shots being fired
    }
    stepWorld(world, input, audio, dt);
    if (world.state === 'gameover') {
      try {
        localStorage.setItem('bloomguard-best', String(world.best));
      } catch {
        // Private modes may refuse storage; the best score is a nicety.
      }
    }
  }

  drawWorld(ctx, world, input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

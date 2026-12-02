// The game itself: state, waves, movement, collisions, scoring and the
// combo. Rendering lives in drawing.js and only reads this object, so a
// staged screenshot can drive the same simulation and freeze it.

import { T, KINDS } from './tuning.js';
import { makeFoe, stepFoe, buildWaveQueue } from './foes.js';
import { makeBolt, makePetal, makePickup, stepProjectiles } from './projectiles.js';

const BEST_KEY = 'bloomguard-best';

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    /* best score is a nicety, never a failure */
  }
}

export class Game {
  constructor(rng, sound) {
    this.rng = rng;
    this.sound = sound;
    this.best = loadBest();
    this.frozen = false; // staged screenshots set this: render, don't update.
    this.resetRun();
  }

  resetRun() {
    this.state = 'title';
    this.paused = false;
    this.time = 0;
    this.score = 0;
    this.lives = T.livesStart;
    this.bloom = 3; // Heartbloom integrity: three hits and the reef goes dark.
    this.endReason = ''; // 'wisp' or 'bloom', for the game over panel.
    this.wave = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.kills = 0;
    this.grazes = 0;
    this.foes = [];
    this.bolts = [];
    this.petals = [];
    this.pickups = [];
    this.particles = [];
    this.popups = [];
    this.spawnQueue = [];
    this.waveTime = 0;
    this.betweenWaves = 0;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.ambient = [];
    for (let i = 0; i < 5; i++) {
      this.ambient.push(
        makeFoe('drifter', this.rng.range(60, T.width - 60), this.rng.range(0, T.height * 0.6), 1),
      );
    }
    this.player = {
      x: T.width / 2,
      y: T.height - 120,
      vx: 0,
      vy: 0,
      aimX: T.width / 2,
      aimY: 0,
      fireTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashX: 0,
      dashY: -1,
      invuln: 0,
    };
  }

  startGame() {
    this.resetRun();
    this.state = 'playing';
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    this.waveTime = 0;
    this.spawnQueue = buildWaveQueue(n, this.rng);
    this.bannerText = n % 5 === 0 ? `WAVE ${n} — LEVIATHAN` : `WAVE ${n}`;
    this.bannerTimer = T.waveBannerTime;
    this.sound.waveHorn();
  }

  // -- scoring -----------------------------------------------------------

  addScore(base, x, y, label) {
    const pts = base * this.combo;
    this.score += pts;
    if (x !== undefined) {
      this.popups.push({ x, y, text: `+${pts}`, life: 0.9, color: '#ffe9a8' });
    }
    if (label) {
      this.popups.push({ x: x ?? T.width / 2, y: (y ?? 200) - 22, text: label, life: 0.9, color: '#8ef6ff' });
    }
  }

  bumpCombo() {
    if (this.combo < T.comboMax) this.combo++;
    this.comboTimer = T.comboWindow;
  }

  // -- combat ------------------------------------------------------------

  fireBolt() {
    const p = this.player;
    const angle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
    const nx = p.x + Math.cos(angle) * (T.playerRadius + 8);
    const ny = p.y + Math.sin(angle) * (T.playerRadius + 8);
    this.bolts.push(makeBolt(nx, ny, angle));
    this.sound.shoot();
  }

  spawnPetalRing(x, y, count, speed) {
    const start = this.rng.range(0, Math.PI * 2);
    for (let i = 0; i < count; i++) {
      const a = start + (i / count) * Math.PI * 2;
      this.petals.push(makePetal(x, y, a, speed));
    }
  }

  dropLoot(x, y) {
    if (this.rng.chance(T.heartChance)) {
      this.pickups.push(makePickup('heart', x, y, this.rng));
      return;
    }
    if (this.rng.chance(T.sparkChance)) {
      this.pickups.push(makePickup('spark', x, y, this.rng));
    }
  }

  killFoe(foe) {
    this.kills++;
    this.bumpCombo();
    this.addScore(foe.score, foe.x, foe.y);
    this.burst(foe.x, foe.y, foe.kind === 'leviathan' ? 46 : 14, foe.kind);
    this.sound.boom(foe.kind === 'leviathan' || foe.kind === 'bulwark');
    if (foe.kind === 'leviathan') {
      this.shake = Math.max(this.shake, 14);
      this.flash = 0.35;
      this.dropLoot(foe.x, foe.y);
      this.dropLoot(foe.x - 40, foe.y);
      this.dropLoot(foe.x + 40, foe.y);
    } else if (foe.kind === 'splitter') {
      // A splitter bursts into two minis that scatter downward.
      for (const dir of [-1, 1]) {
        const mini = makeFoe('mini', foe.x + dir * 14, foe.y + 6, this.wave);
        mini.vx = dir * 60;
        this.foes.push(mini);
      }
    } else {
      this.dropLoot(foe.x, foe.y);
    }
  }

  hurtPlayer(reason) {
    const p = this.player;
    if (p.invuln > 0 || p.dashTimer > 0 || this.state !== 'playing') return;
    this.lives--;
    this.combo = 1;
    this.comboTimer = 0;
    p.invuln = T.hitInvuln;
    p.vx = 0;
    p.vy = -T.hitKnockback * 0.5;
    this.shake = Math.max(this.shake, 10);
    this.flash = 0.25;
    this.burst(p.x, p.y, 22, 'wisp');
    this.sound.hurt();
    this.popups.push({ x: p.x, y: p.y - 30, text: reason, life: 1.1, color: '#ff7d9c' });
    if (this.lives <= 0) this.gameOver('wisp');
  }

  bloomHit(foe) {
    // The void reached the reef floor: the Heartbloom takes the hit.
    // The Bloom has its own integrity — a leak stings, it does not kill
    // the wisp outright — but three leaks end the run.
    this.bloom--;
    this.combo = 1;
    this.comboTimer = 0;
    this.flash = 0.4;
    this.shake = Math.max(this.shake, 12);
    this.burst(T.bloomX, T.bloomY - 20, 26, 'bloom');
    this.sound.hurt();
    this.popups.push({ x: T.bloomX, y: T.bloomY - 70, text: 'THE BLOOM IS HIT', life: 1.2, color: '#ff7d9c' });
    if (this.bloom <= 0) this.gameOver('bloom');
  }

  gameOver(reason) {
    this.state = 'over';
    this.endReason = reason ?? 'wisp';
    if (this.endReason === 'wisp') this.lives = 0;
    if (this.score > this.best) {
      this.best = this.score;
      saveBest(this.score);
    }
    this.sound.gameOver();
  }

  // -- particles -----------------------------------------------------------

  burst(x, y, n, kind) {
    const colors = {
      drifter: ['#c77dff', '#9d4edd'],
      darter: ['#ff5d8f', '#ff8fab'],
      splitter: ['#ffb703', '#fb8500'],
      mini: ['#ffb703', '#ffd166'],
      bulwark: ['#b5179e', '#7209b7'],
      leviathan: ['#f72585', '#b5179e', '#ff8fab'],
      wisp: ['#8ef6ff', '#ffe9a8'],
      bloom: ['#ff6b9d', '#ffd6e8'],
    }[kind] ?? ['#ffffff'];
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(40, 260);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: this.rng.range(0.35, 0.8),
        maxLife: 0.8,
        size: this.rng.range(2, 5),
        color: colors[i % colors.length],
      });
    }
  }

  // -- update --------------------------------------------------------------

  update(dt, controls) {
    if (this.frozen) return;
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 34 * dt;
      p.life -= dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.2 * dt;
      p.vy *= 1 - 2.2 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    if (this.state === 'title') {
      for (const f of this.ambient) {
        f.y += KINDS.drifter.speed * 0.5 * dt;
        f.x += Math.sin(f.age * 1.4 + f.phase) * 24 * dt;
        f.age += dt;
        if (f.y > T.height + 30) {
          f.y = -30;
          f.x = this.rng.range(60, T.width - 60);
        }
      }
      return;
    }
    if (this.state !== 'playing' || this.paused) return;
    this.updatePlaying(dt, controls);
  }

  updatePlaying(dt, controls) {
    const p = this.player;
    this.waveTime += dt;

    // Combo fades when nothing feeds it.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.fireTimer > 0) p.fireTimer -= dt;

    // Aim: the mouse when it has moved, else straight up.
    if (controls.mouse.moved) {
      p.aimX = controls.mouse.x;
      p.aimY = controls.mouse.y;
    } else {
      p.aimX = p.x;
      p.aimY = p.y - 100;
    }

    // Dash: a burst in the swim direction (or the aim, when still).
    if (controls.dashing() && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      const axis = controls.axis();
      let dx = axis.x;
      let dy = axis.y;
      if (dx === 0 && dy === 0) {
        const ax = p.aimX - p.x;
        const ay = p.aimY - p.y;
        const len = Math.hypot(ax, ay) || 1;
        dx = ax / len;
        dy = ay / len;
      }
      p.dashX = dx;
      p.dashY = dy;
      p.dashTimer = T.dashTime;
      p.dashCooldown = T.dashCooldown;
      p.invuln = Math.max(p.invuln, T.dashInvuln);
      this.sound.dash();
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: p.x - dx * i * 6,
          y: p.y - dy * i * 6,
          vx: -dx * 60,
          vy: -dy * 60,
          life: 0.3,
          maxLife: 0.3,
          size: 3,
          color: '#8ef6ff',
        });
      }
    }

    // Swim: accelerate toward the held direction, drag when idle.
    const axis = controls.axis();
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashX * T.dashSpeed;
      p.vy = p.dashY * T.dashSpeed;
    } else {
      p.vx += axis.x * T.playerAccel * dt;
      p.vy += axis.y * T.playerAccel * dt;
      const drag = Math.max(0, 1 - T.playerFriction * dt);
      p.vx *= drag;
      p.vy *= drag;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > T.playerSpeed) {
        p.vx = (p.vx / sp) * T.playerSpeed;
        p.vy = (p.vy / sp) * T.playerSpeed;
      }
    }
    p.x = Math.max(T.playerRadius, Math.min(T.width - T.playerRadius, p.x + p.vx * dt));
    p.y = Math.max(36, Math.min(T.floorY - 22, p.y + p.vy * dt));

    // Fire while the button (or Space) is held.
    if (controls.firing() && p.fireTimer <= 0) {
      this.fireBolt();
      p.fireTimer = T.fireInterval;
    }

    // Spawn the wave on its schedule.
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].at <= this.waveTime) {
      const s = this.spawnQueue.shift();
      this.foes.push(makeFoe(s.kind, s.x, -30, this.wave));
    }

    // Move everything.
    for (const foe of this.foes) stepFoe(foe, dt, this);
    stepProjectiles(this, dt);

    // Bolts against foes.
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      let spent = false;
      for (let j = this.foes.length - 1; j >= 0; j--) {
        const f = this.foes[j];
        const dx = b.x - f.x;
        const dy = b.y - f.y;
        const rr = b.r + f.radius;
        if (dx * dx + dy * dy < rr * rr) {
          f.hp--;
          f.flash = 0.09;
          spent = true;
          if (f.hp <= 0) {
            this.foes.splice(j, 1);
            this.killFoe(f);
          }
          break;
        }
      }
      if (spent) this.bolts.splice(i, 1);
    }

    // Petals: a touch hurts, a near miss is a graze.
    for (let i = this.petals.length - 1; i >= 0; i--) {
      const pt = this.petals[i];
      const dx = pt.x - p.x;
      const dy = pt.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < pt.r + T.playerRadius - 2) {
        this.petals.splice(i, 1);
        this.hurtPlayer('HIT');
        if (this.state !== 'playing') return;
      } else if (!pt.grazed && d < T.grazeRadius) {
        pt.grazed = true;
        this.grazes++;
        this.bumpCombo();
        this.addScore(T.grazeScore, p.x, p.y - 24, 'GRAZE');
        this.sound.graze();
      }
    }

    // Foes: touching the wisp hurts; reaching the floor hits the Bloom.
    for (let i = this.foes.length - 1; i >= 0; i--) {
      const f = this.foes[i];
      if (f.kind !== 'leviathan' && f.y - f.radius > T.floorY) {
        this.foes.splice(i, 1);
        this.bloomHit(f);
        if (this.state !== 'playing') return;
        continue;
      }
      const dx = f.x - p.x;
      const dy = f.y - p.y;
      const rr = f.radius + T.playerRadius - 3;
      if (dx * dx + dy * dy < rr * rr) {
        this.foes.splice(i, 1);
        this.burst(f.x, f.y, 12, f.kind);
        this.hurtPlayer('RAMMED');
        if (this.state !== 'playing') return;
      }
    }

    // Pickups drift down; flying into one collects it.
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      const dx = pk.x - p.x;
      const dy = pk.y - p.y;
      const rr = pk.r + T.playerRadius + 4;
      if (dx * dx + dy * dy < rr * rr) {
        this.pickups.splice(i, 1);
        if (pk.kind === 'heart') {
          this.lives = Math.min(T.livesMax, this.lives + 1);
          this.popups.push({ x: p.x, y: p.y - 26, text: '+1 LIFE', life: 1, color: '#ff8fab' });
        } else {
          this.addScore(T.sparkScore, pk.x, pk.y);
        }
        this.sound.pickup();
      }
    }

    // Wave cleared: every spawn done and every foe gone.
    if (this.spawnQueue.length === 0 && this.foes.length === 0) {
      if (this.betweenWaves <= 0) {
        this.betweenWaves = T.waveClearPause;
        this.bannerText = 'WAVE CLEAR';
        this.bannerTimer = T.waveBannerTime;
        this.addScore(100 * this.wave, T.width / 2, 180);
      } else {
        this.betweenWaves -= dt;
        if (this.betweenWaves <= 0) this.startWave(this.wave + 1);
      }
    }
  }
}

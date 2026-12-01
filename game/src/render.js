// Bloomguard — rendering. Draws the state world.js owns onto the canvas:
// the sea, the Heartbloom, every entity, and the arcade furniture the
// bounty asks for — score across the top, lives in the corner, the wave
// number, and a game over that shows the final score. No logic lives here;
// it only reads the world and paints it.

import { VIEW } from './config.js';

const W = VIEW.width;
const H = VIEW.height;

// Plankton motes for the parallax background, laid out once by index.
const MOTES = [];
for (let i = 0; i < 90; i++) {
  MOTES.push({
    x: (i * 173.3) % W,
    y: (i * 97.7) % H,
    r: 1 + ((i * 7) % 3),
    drift: 6 + ((i * 13) % 14),
    layer: (i % 3) + 1,
  });
}

const FONT = '"Trebuchet MS", Verdana, sans-serif';

export function drawWorld(ctx, world, input) {
  const t = world.time;
  drawSea(ctx, t);

  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 22 : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 22 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawBloom(ctx, t);
  for (const pk of world.pickups) drawPickup(ctx, pk, t);
  for (const petal of world.petals) drawPetal(ctx, petal, t);
  for (const e of world.enemies) drawEnemy(ctx, e, t);
  for (const b of world.bullets) drawBullet(ctx, b);
  if (world.player.alive) drawPlayer(ctx, world.player, t);
  for (const pt of world.particles) drawParticle(ctx, pt);
  for (const f of world.floaters) drawFloater(ctx, f);
  ctx.restore();

  drawHud(ctx, world, input);
  if (world.state === 'title') drawTitle(ctx, world, t);
  if (world.state === 'wavebreak') drawWaveCard(ctx, world);
  if (world.state === 'gameover') drawGameOver(ctx, world);
}

function drawSea(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#04182b');
  grad.addColorStop(0.55, '#062a44');
  grad.addColorStop(1, '#0a3a54');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // God-ray shafts drifting down from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#bfeaff';
  for (let i = 0; i < 4; i++) {
    const x = 150 + i * 320 + Math.sin(t * 0.2 + i) * 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 220, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  for (const m of MOTES) {
    const y = (m.y + t * m.drift) % H;
    ctx.globalAlpha = 0.12 + m.layer * 0.08;
    ctx.fillStyle = '#cfeeff';
    ctx.beginPath();
    ctx.arc(m.x + Math.sin(t * 0.6 + m.y) * 4, y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Reef silhouettes along the floor.
  ctx.fillStyle = '#052238';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) {
    ctx.lineTo(x, H - 26 - Math.abs(Math.sin(x * 0.011)) * 44);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

// The Heartbloom: the great flower at the reef floor the wisp guards.
// Pure scenery with a slow pulse — the signature shape of the game.
function drawBloom(ctx, t) {
  const cx = W / 2;
  const cy = H + 26;
  const pulse = 1 + Math.sin(t * 1.6) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.sin(t * 0.7) * 0.05;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 2 ? 'rgba(255,120,180,0.5)' : 'rgba(255,160,120,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, -64, 17, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  core.addColorStop(0, '#fff3b0');
  core.addColorStop(0.5, '#ffb347');
  core.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, t) {
  // The fading trail left behind while swimming.
  for (const tr of p.trail) {
    ctx.globalAlpha = tr.life * 1.4;
    ctx.fillStyle = '#6be7ff';
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const blink = p.shield > 0 && Math.floor(t * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (blink) ctx.globalAlpha = 0.35;

  // Glow halo.
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  halo.addColorStop(0, 'rgba(140,240,255,0.55)');
  halo.addColorStop(1, 'rgba(140,240,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  // The wisp: a lantern teardrop with a bright core, nose toward the aim.
  ctx.rotate(p.aim + Math.PI / 2);
  ctx.fillStyle = '#dffaff';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(11, 2, 7, 13);
  ctx.quadraticCurveTo(0, 18, -7, 13);
  ctx.quadraticCurveTo(-11, 2, 0, -16);
  ctx.fill();
  ctx.fillStyle = '#38c8ee';
  ctx.beginPath();
  ctx.arc(0, 1, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(140,240,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 9 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

const ENEMY_STYLE = {
  drifter: { body: '#1f9d74', glow: '#7ef0c9', eye: '#eafff5' },
  darter: { body: '#c94f9e', glow: '#ffb3e2', eye: '#fff0fa' },
  splitter: { body: '#6fae2e', glow: '#b7f07e', eye: '#f4ffe0' },
  mini: { body: '#8fbf3a', glow: '#d8f07e', eye: '#fbffe8' },
  bulwark: { body: '#b57a28', glow: '#ffc46b', eye: '#fff3d6' },
  leviathan: { body: '#a03d1e', glow: '#ff9d6b', eye: '#ffe9d6' },
};

function drawEnemy(ctx, e, t) {
  const style = ENEMY_STYLE[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) ctx.globalAlpha = 0.55;

  ctx.shadowColor = style.glow;
  ctx.shadowBlur = 16;
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : style.body;

  if (e.kind === 'drifter' || e.kind === 'splitter' || e.kind === 'mini') {
    // A bell with trailing tendrils — a void jelly.
    const squash = 1 + Math.sin(t * 5 + e.phase) * 0.08;
    ctx.scale(1, squash);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, Math.PI, 0);
    ctx.quadraticCurveTo(e.radius, e.radius * 0.9, e.radius * 0.5, e.radius * 0.9);
    ctx.lineTo(-e.radius * 0.5, e.radius * 0.9);
    ctx.quadraticCurveTo(-e.radius, e.radius * 0.9, -e.radius, 0);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = style.glow;
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * e.radius * 0.45, e.radius * 0.85);
      ctx.quadraticCurveTo(
        i * e.radius * 0.45 + Math.sin(t * 6 + e.phase + i) * 5,
        e.radius * 1.5,
        i * e.radius * 0.4,
        e.radius * 1.9,
      );
      ctx.stroke();
    }
  } else if (e.kind === 'darter') {
    // A slim dart, nose along its velocity; it flares while coiled to lunge.
    const a = Math.atan2(e.vy, e.vx);
    ctx.rotate(a + Math.PI / 2);
    if (e.state === 'coil') {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 24;
    }
    ctx.beginPath();
    ctx.moveTo(0, -e.radius - 5);
    ctx.lineTo(e.radius * 0.8, e.radius);
    ctx.lineTo(0, e.radius * 0.55);
    ctx.lineTo(-e.radius * 0.8, e.radius);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (e.kind === 'bulwark') {
    // A spiked urchin shell.
    ctx.rotate(t * 0.7 + e.phase);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 ? e.radius * 0.78 : e.radius + 8;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#5e3d10';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'leviathan') {
    // The leviathan: a great ray with beating wings and a crown of eyes.
    const flap = Math.sin(t * 2.2 + e.phase) * 0.16;
    ctx.scale(1, 1 + flap * 0.3);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius * 0.7);
    ctx.quadraticCurveTo(e.radius * 1.5, -e.radius * 0.2 + flap * 40, e.radius * 1.15, e.radius * 0.55);
    ctx.quadraticCurveTo(e.radius * 0.4, e.radius * 0.25, 0, e.radius * 0.8);
    ctx.quadraticCurveTo(-e.radius * 0.4, e.radius * 0.25, -e.radius * 1.15, e.radius * 0.55);
    ctx.quadraticCurveTo(-e.radius * 1.5, -e.radius * 0.2 - flap * 40, 0, -e.radius * 0.7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = style.eye;
    for (const [ex, ey] of [[-20, -8], [0, -18], [20, -8]]) {
      ctx.beginPath();
      ctx.arc(ex, ey, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // The watching eye (jellies and minis share the shape).
  if (e.kind === 'drifter' || e.kind === 'splitter' || e.kind === 'mini') {
    ctx.fillStyle = ENEMY_STYLE[e.kind].eye;
    ctx.beginPath();
    ctx.arc(e.x, e.y - 2, e.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#062a44';
    ctx.beginPath();
    ctx.arc(e.x, e.y - 2, e.radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Damage bar for the tough kinds.
  if ((e.kind === 'bulwark' || e.kind === 'leviathan') && e.hp < e.maxHp) {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 16, w, 5);
    ctx.fillStyle = '#ff9d6b';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 16, (w * e.hp) / e.maxHp, 5);
  }
}

function drawBullet(ctx, b) {
  ctx.save();
  ctx.shadowColor = '#aef3ff';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPetal(ctx, petal, t) {
  ctx.save();
  ctx.translate(petal.x, petal.y);
  ctx.rotate(t * 3 + petal.x * 0.05);
  ctx.shadowColor = '#ff8fb5';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ff6b9d';
  ctx.beginPath();
  ctx.ellipse(0, 0, petal.radius + 3, petal.radius - 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, pk, t) {
  const bob = Math.sin(t * 4 + pk.phase) * 3;
  ctx.save();
  ctx.translate(pk.x, pk.y + bob);
  if (pk.life < 1.5 && Math.floor(t * 8) % 2 === 0) ctx.globalAlpha = 0.35;
  if (pk.kind === 'spark') {
    ctx.shadowColor = '#ffe066';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 1.5;
      const r = i % 2 ? 4 : 10;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.shadowColor = '#ff9db0';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff5d7e';
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-13, -2, -7, -11, 0, -5);
    ctx.bezierCurveTo(7, -11, 13, -2, 0, 9);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticle(ctx, pt) {
  ctx.globalAlpha = Math.max(0, pt.life / pt.max);
  ctx.fillStyle = pt.colour;
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawFloater(ctx, f) {
  ctx.globalAlpha = Math.max(0, f.life / f.max);
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = f.colour;
  ctx.fillText(f.text, f.x, f.y);
  ctx.globalAlpha = 1;
}

// The arcade furniture: wave at the left, score across the top, lives as
// lantern wisps in the top-right corner, combo and dash status below.
function drawHud(ctx, world, input) {
  ctx.save();
  ctx.textBaseline = 'top';

  ctx.textAlign = 'left';
  ctx.font = `700 21px ${FONT}`;
  ctx.fillStyle = '#9be7ff';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, 18, 12);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = 'rgba(207,238,255,0.75)';
  ctx.fillText(`DOWNED ${world.kills} · GRAZES ${world.grazes}`, 18, 40);

  ctx.textAlign = 'center';
  ctx.font = `800 34px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#38c8ee';
  ctx.shadowBlur = 12;
  ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 6);
  ctx.shadowBlur = 0;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = 'rgba(207,238,255,0.8)';
  ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, W / 2, 44);
  if (world.combo > 1.05) {
    const label = `COMBO ×${world.combo.toFixed(1)}`;
    ctx.font = `800 19px ${FONT}`;
    ctx.fillStyle = world.combo >= 4 ? '#ffd76b' : '#7ef0c9';
    ctx.fillText(label, W / 2, 62);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(W / 2 - 52, 86, 104, 4);
    ctx.fillStyle = world.combo >= 4 ? '#ffd76b' : '#7ef0c9';
    ctx.fillRect(W / 2 - 52, 86, 104 * Math.max(0, world.comboTimer / 2.6), 4);
  }

  // Lives as lantern wisps in the top-right corner.
  ctx.textAlign = 'right';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#9be7ff';
  ctx.fillText('LIVES', W - 18, 12);
  for (let i = 0; i < world.lives; i++) {
    const x = W - 30 - i * 26;
    const y = 46;
    ctx.save();
    ctx.shadowColor = '#6be7ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#dffaff';
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.quadraticCurveTo(x + 7, y + 1, x + 4, y + 8);
    ctx.quadraticCurveTo(x, y + 11, x - 4, y + 8);
    ctx.quadraticCurveTo(x - 7, y + 1, x, y - 10);
    ctx.fill();
    ctx.restore();
  }

  // Dash readiness, bottom-left; mute hint, bottom-right.
  const p = world.player;
  ctx.textAlign = 'left';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = p.dashCooldown <= 0 ? '#7ef0c9' : 'rgba(207,238,255,0.5)';
  ctx.fillText(p.dashCooldown <= 0 ? 'DASH READY (SHIFT)' : 'DASH …', 18, H - 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(207,238,255,0.55)';
  ctx.fillText(input.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', W - 18, H - 26);
  ctx.restore();
}

function panel(ctx, w, h) {
  ctx.fillStyle = 'rgba(3,20,34,0.78)';
  ctx.strokeStyle = 'rgba(110,231,255,0.65)';
  ctx.lineWidth = 2;
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, world, t) {
  const { y } = panel(ctx, 620, 330);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ff8fb5';
  ctx.shadowBlur = 22;
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText('BLOOMGUARD', W / 2, y + 58);
  ctx.shadowBlur = 0;
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = '#ffd9a8';
  ctx.fillText('Reef of the Last Light', W / 2, y + 128);
  ctx.font = `500 16px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  ctx.fillText('Guard the Heartbloom. The void comes in waves.', W / 2, y + 166);
  ctx.fillText('Move WASD · Aim mouse · Hold click to fire · SHIFT to dash', W / 2, y + 196);
  ctx.fillText('Graze danger to feed your combo — risk pays.', W / 2, y + 222);
  ctx.font = `800 21px ${FONT}`;
  ctx.fillStyle = Math.floor(t * 2) % 2 ? '#7ef0c9' : '#ffffff';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', W / 2, y + 268);
  ctx.restore();
}

function drawWaveCard(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `800 44px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#38c8ee';
  ctx.shadowBlur = 18;
  const next = world.wave + 1;
  ctx.fillText(next % 5 === 0 ? `WAVE ${next} — THE LEVIATHAN STIRS` : `WAVE ${next}`, W / 2, H / 2 - 90);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawGameOver(ctx, world) {
  panel(ctx, 560, 320);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8f7a';
  ctx.shadowColor = '#ff5d3a';
  ctx.shadowBlur = 18;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText('GAME OVER', W / 2, H / 2 - 128);
  ctx.shadowBlur = 0;
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  ctx.fillText(`The reef went dark on wave ${world.wave}.`, W / 2, H / 2 - 58);
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`FINAL SCORE ${world.score}`, W / 2, H / 2 - 12);
  ctx.font = `600 17px ${FONT}`;
  ctx.fillStyle = '#ffd9a8';
  ctx.fillText(`Best ${world.best} · Downed ${world.kills} · Grazes ${world.grazes}`, W / 2, H / 2 + 30);
  ctx.font = `800 20px ${FONT}`;
  ctx.fillStyle = '#7ef0c9';
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', W / 2, H / 2 + 84);
  ctx.restore();
}

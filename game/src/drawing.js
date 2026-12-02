// Everything the eye sees: the reef, the Bloom, the wisp, the void and
// the arcade furniture (score, lives, wave, banners, panels). It only
// reads the game; it never changes it.

import { T } from './tuning.js';
import { mulberry32 } from './rng.js';

// Fixed plankton and rock silhouettes, seeded once so the backdrop never
// jumps between frames.
const backdropRng = mulberry32(20261201);
const motes = Array.from({ length: 70 }, () => ({
  x: backdropRng() * T.width,
  y: backdropRng() * T.height,
  r: 0.6 + backdropRng() * 1.8,
  tw: backdropRng() * Math.PI * 2,
}));
const rays = Array.from({ length: 5 }, (_, i) => ({
  x: 120 + i * 190 + backdropRng() * 60,
  w: 34 + backdropRng() * 40,
  lean: -0.22 + backdropRng() * 0.1,
}));
const rocks = Array.from({ length: 9 }, (_, i) => ({
  x: 30 + i * 108 + backdropRng() * 40,
  w: 70 + backdropRng() * 60,
  h: 26 + backdropRng() * 42,
}));

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, game) {
  ctx.save();
  if (game.shake > 0.3) {
    const s = game.shake;
    ctx.translate(Math.sin(game.time * 91) * s * 0.5, Math.cos(game.time * 113) * s * 0.5);
  }
  drawSea(ctx, game);
  drawReef(ctx, game);
  drawPickups(ctx, game);
  drawFoes(ctx, game);
  drawBolts(ctx, game);
  drawPlayer(ctx, game);
  drawParticles(ctx, game);
  drawPopups(ctx, game);
  ctx.restore();
  drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'over') drawGameOver(ctx, game);
  else if (game.paused) drawPaused(ctx, game);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,240,248,${(game.flash * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, T.width, T.height);
  }
}

function drawSea(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, T.height);
  g.addColorStop(0, '#061527');
  g.addColorStop(0.55, '#0a2e4a');
  g.addColorStop(1, '#0d3b34');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, T.width, T.height);

  // Sun shafts from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#bfe9ff';
  for (const ray of rays) {
    ctx.beginPath();
    ctx.moveTo(ray.x, 0);
    ctx.lineTo(ray.x + ray.w, 0);
    ctx.lineTo(ray.x + ray.w + ray.lean * T.height, T.height);
    ctx.lineTo(ray.x + ray.lean * T.height, T.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Drifting motes.
  for (const m of motes) {
    const a = 0.25 + 0.2 * Math.sin(game.time * 0.7 + m.tw);
    ctx.globalAlpha = Math.max(0.05, a);
    ctx.fillStyle = '#cfeeff';
    circle(ctx, m.x, (m.y + game.time * 6) % T.height, m.r);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawReef(ctx, game) {
  // Rock silhouettes along the floor.
  ctx.fillStyle = '#0a1f2e';
  for (const rock of rocks) {
    ctx.beginPath();
    ctx.moveTo(rock.x - rock.w / 2, T.height);
    ctx.quadraticCurveTo(rock.x, T.floorY + 40 - rock.h, rock.x + rock.w / 2, T.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#081826';
  ctx.fillRect(0, T.floorY + 26, T.width, T.height - T.floorY - 26);

  // The Heartbloom: a coral heart glowing on the floor, pulsing with
  // the light the player is defending.
  const pulse = 1 + 0.08 * Math.sin(game.time * 2.2);
  const bx = T.bloomX;
  const by = T.bloomY;
  // The Bloom's light dims as its integrity falls.
  const bloomHealth = Math.max(0, game.bloom) / 3;
  glow(ctx, bx, by - 18, 120 * pulse, 'rgba(255,107,157,0.35)', 0.25 + 0.55 * bloomHealth);
  // Integrity pips above the Bloom.
  for (let i = 0; i < 3; i++) {
    const hx = bx - 24 + i * 24;
    const hy = by - 58;
    ctx.fillStyle = i < game.bloom ? '#ff5d8f' : 'rgba(255,93,143,0.18)';
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(0.45, 0.45);
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-15, -4, -8, -15, 0, -8);
    ctx.bezierCurveTo(8, -15, 15, -4, 0, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(bx, by - 14);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-26, -8, -14, -30, 0, -16);
  ctx.bezierCurveTo(14, -30, 26, -8, 0, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd6e8';
  circle(ctx, -6, -16, 3);
  ctx.fill();
  ctx.fillStyle = '#ff8fab';
  circle(ctx, 7, -12, 2);
  ctx.fill();
  ctx.restore();
  // Coral arms around it.
  ctx.strokeStyle = '#ff8fab';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const [dx, len, bend] of [[-46, 26, -14], [-30, 34, -8], [34, 30, 10], [50, 22, 16]]) {
    ctx.beginPath();
    ctx.moveTo(bx + dx, T.floorY + 26);
    ctx.quadraticCurveTo(bx + dx + bend, T.floorY + 26 - len * 0.6, bx + dx + bend * 1.4, T.floorY + 26 - len);
    ctx.stroke();
  }
}

function drawPickups(ctx, game) {
  for (const pk of game.pickups) {
    const bob = Math.sin(pk.bob) * 2;
    if (pk.kind === 'heart') {
      glow(ctx, pk.x, pk.y + bob, 30, 'rgba(255,93,143,0.5)', 0.9);
      ctx.fillStyle = '#ff5d8f';
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.scale(0.8, 0.8);
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.bezierCurveTo(-15, -4, -8, -15, 0, -8);
      ctx.bezierCurveTo(8, -15, 15, -4, 0, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      glow(ctx, pk.x, pk.y + bob, 22, 'rgba(255,233,168,0.55)', 0.9);
      ctx.fillStyle = '#ffe9a8';
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.rotate(game.time * 2);
      ctx.fillRect(-2.5, -8, 5, 16);
      ctx.fillRect(-8, -2.5, 16, 5);
      ctx.restore();
    }
  }
}

function drawFoes(ctx, game) {
  for (const foe of game.foes) {
    const flash = foe.flash > 0;
    ctx.save();
    ctx.translate(foe.x, foe.y);
    if (foe.kind === 'drifter') {
      glow(ctx, 0, 0, 44, 'rgba(157,78,221,0.4)', 0.8);
      ctx.fillStyle = flash ? '#ffffff' : '#7b2fbe';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(14, -6, 10, 10);
      ctx.quadraticCurveTo(0, 18, -10, 10);
      ctx.quadraticCurveTo(-14, -6, 0, -16);
      ctx.fill();
      drawEyes(ctx, 0, -4, 5, '#e0aaff');
    } else if (foe.kind === 'darter') {
      const windup = foe.mode === 1;
      glow(ctx, 0, 0, 40, windup ? 'rgba(255,93,143,0.55)' : 'rgba(255,93,143,0.3)', 0.85);
      ctx.rotate(Math.atan2(foe.vy || 1, foe.vx || 0) + Math.PI / 2);
      ctx.fillStyle = flash ? '#ffffff' : '#d81159';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(11, 8);
      ctx.lineTo(0, 14);
      ctx.lineTo(-11, 8);
      ctx.closePath();
      ctx.fill();
      drawEyes(ctx, 0, -2, 4, '#ffd6e8');
    } else if (foe.kind === 'splitter') {
      glow(ctx, 0, 0, 56, 'rgba(255,183,3,0.35)', 0.8);
      ctx.fillStyle = flash ? '#ffffff' : '#e07b00';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + foe.age * 0.4;
        circle(ctx, Math.cos(a) * 14, Math.sin(a) * 14, 7);
        ctx.fill();
      }
      circle(ctx, 0, 0, 13);
      ctx.fill();
      drawEyes(ctx, 0, 0, 5, '#ffe9a8');
    } else if (foe.kind === 'mini') {
      glow(ctx, 0, 0, 26, 'rgba(255,183,3,0.4)', 0.8);
      ctx.fillStyle = flash ? '#ffffff' : '#f48c06';
      circle(ctx, 0, 0, 9);
      ctx.fill();
      drawEyes(ctx, 0, -1, 3, '#fff3d6');
    } else if (foe.kind === 'bulwark') {
      glow(ctx, 0, 0, 70, 'rgba(181,23,158,0.35)', 0.8);
      ctx.fillStyle = flash ? '#ffffff' : '#5e0a75';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 32 : 24;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b5179e';
      circle(ctx, 0, 0, 16);
      ctx.fill();
      drawEyes(ctx, 0, 2, 5, '#ff8fab');
    } else if (foe.kind === 'leviathan') {
      const hurt = 1 - foe.hp / foe.maxHp;
      glow(ctx, 0, 0, 190, 'rgba(247,37,133,0.4)', 0.9);
      ctx.fillStyle = flash ? '#ffffff' : '#3d0a4d';
      ctx.beginPath();
      ctx.ellipse(0, 0, 86, 52, Math.sin(foe.age * 0.8) * 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Crown of spikes.
      ctx.fillStyle = '#f72585';
      for (let i = -3; i <= 3; i++) {
        const x = i * 22;
        ctx.beginPath();
        ctx.moveTo(x - 9, -38);
        ctx.lineTo(x, -62 - (i % 2) * 8);
        ctx.lineTo(x + 9, -38);
        ctx.closePath();
        ctx.fill();
      }
      // A maw that opens as it is hurt.
      ctx.fillStyle = '#ff8fab';
      ctx.beginPath();
      ctx.ellipse(0, 16, 26 + hurt * 14, 8 + hurt * 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b0a33';
      ctx.beginPath();
      ctx.ellipse(0, 16, 18 + hurt * 10, 4 + hurt * 7, 0, 0, Math.PI * 2);
      ctx.fill();
      drawEyes(ctx, -24, -12, 7, '#ffe9a8');
      drawEyes(ctx, 24, -12, 7, '#ffe9a8');
      // Health bar under the boss.
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-70, 66, 140, 8);
      ctx.fillStyle = '#f72585';
      ctx.fillRect(-70, 66, 140 * (foe.hp / foe.maxHp), 8);
    }
    ctx.restore();
  }
  // Enemy petals: soft pink rings.
  for (const pt of game.petals) {
    glow(ctx, pt.x, pt.y, 20, 'rgba(255,143,171,0.5)', 0.9);
    ctx.fillStyle = '#ff8fab';
    circle(ctx, pt.x, pt.y, pt.r);
    ctx.fill();
    ctx.fillStyle = '#ffd6e8';
    circle(ctx, pt.x, pt.y, 2.5);
    ctx.fill();
  }
}

function drawEyes(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  circle(ctx, x - r - 1, y, r);
  ctx.fill();
  circle(ctx, x + r + 1, y, r);
  ctx.fill();
  ctx.fillStyle = '#1b0b26';
  circle(ctx, x - r - 1, y, r * 0.45);
  ctx.fill();
  circle(ctx, x + r + 1, y, r * 0.45);
  ctx.fill();
}

function drawBolts(ctx, game) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const b of game.bolts) {
    const tx = b.x - (b.vx / Math.hypot(b.vx, b.vy)) * 16;
    const ty = b.y - (b.vy / Math.hypot(b.vx, b.vy)) * 16;
    ctx.strokeStyle = 'rgba(142,246,255,0.35)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#eafcff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, game) {
  const p = game.player;
  if (game.state === 'title') return;
  const blink = p.invuln > 0 && Math.floor(game.time * 14) % 2 === 0;
  if (blink) return; // invulnerability flicker.
  ctx.save();
  ctx.translate(p.x, p.y);
  glow(ctx, 0, 0, 46, 'rgba(142,246,255,0.5)', 0.95);
  // Aim tick toward the mouse.
  const aimAngle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
  ctx.rotate(aimAngle);
  ctx.fillStyle = '#8ef6ff';
  ctx.beginPath();
  ctx.moveTo(20, -3);
  ctx.lineTo(28, 0);
  ctx.lineTo(20, 3);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(-aimAngle);
  // The wisp body: a bright core with a trailing flame.
  const flame = 1 + 0.12 * Math.sin(game.time * 9);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(0, -T.playerRadius * flame);
  ctx.quadraticCurveTo(T.playerRadius * 0.9, 0, 0, T.playerRadius);
  ctx.quadraticCurveTo(-T.playerRadius * 0.9, 0, 0, -T.playerRadius * flame);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  circle(ctx, 0, -2, 6);
  ctx.fill();
  // Dash readiness: a small ring when the dash is off cooldown.
  if (p.dashCooldown <= 0) {
    ctx.strokeStyle = 'rgba(142,246,255,0.8)';
    ctx.lineWidth = 2;
    circle(ctx, 0, 0, T.playerRadius + 7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    circle(ctx, pt.x, pt.y, pt.size);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  for (const pop of game.popups) {
    ctx.globalAlpha = Math.min(1, pop.life * 2);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

// -- HUD and panels ---------------------------------------------------------

function drawHud(ctx, game) {
  if (game.state === 'title') return;
  ctx.save();
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), T.width / 2, 38);
  ctx.fillStyle = '#8ef6ff';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SCORE', T.width / 2, 56);
  // Lives as lantern wisps, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8ef6ff';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', 20, 22);
  for (let i = 0; i < game.lives; i++) {
    const x = 26 + i * 26;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(x, 30);
    ctx.quadraticCurveTo(x + 8, 38, x, 48);
    ctx.quadraticCurveTo(x - 8, 38, x, 30);
    ctx.fill();
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff8fab';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, game.wave)}`, T.width - 20, 34);
  ctx.fillStyle = '#cfeeff';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`BEST ${game.best}`, T.width - 20, 54);
  // Combo, under the score.
  if (game.combo > 1) {
    const w = 120;
    const x0 = T.width / 2 - w / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x0, 64, w, 8);
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(x0, 64, w * (game.comboTimer / T.comboWindow), 8);
    ctx.fillStyle = '#ffb703';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO ×${game.combo}`, T.width / 2, 88);
  }
  // Dash cooldown, bottom left.
  const p = game.player;
  const dashReady = p.dashCooldown <= 0;
  ctx.textAlign = 'left';
  ctx.fillStyle = dashReady ? '#8ef6ff' : 'rgba(207,238,255,0.4)';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(dashReady ? 'DASH READY' : 'DASH…', 20, T.height - 16);
  // Wave banner.
  if (game.bannerTimer > 0) {
    const a = Math.min(1, game.bannerTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(game.bannerText, T.width / 2, 240);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(4,18,32,0.82)';
  ctx.strokeStyle = 'rgba(142,246,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,12,24,0.45)';
  ctx.fillRect(0, 0, T.width, T.height);
  // Ambient drifters behind the title.
  for (const f of game.ambient) {
    ctx.fillStyle = 'rgba(123,47,190,0.5)';
    circle(ctx, f.x, f.y, 14);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8ef6ff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('B L O O M G U A R D', T.width / 2, 168);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Reef of the Last Light', T.width / 2, 208);
  ctx.fillStyle = '#cfeeff';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('You are the last lantern-wisp of a drowned reef.', T.width / 2, 252);
  ctx.fillText('The void comes in waves to put the Heartbloom out. Hold the light.', T.width / 2, 276);
  panel(ctx, T.width / 2 - 250, 310, 500, 132);
  ctx.fillStyle = '#eafcff';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS — swim      MOUSE — aim', T.width / 2, 340);
  ctx.fillText('HOLD CLICK or SPACE — fire      SHIFT / RIGHT-CLICK — dash', T.width / 2, 366);
  ctx.fillText('M — mute      P — pause', T.width / 2, 392);
  ctx.fillStyle = game.time % 1.4 < 0.9 ? '#ffe9a8' : 'rgba(255,233,168,0.6)';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('— PRESS ENTER TO BEGIN —', T.width / 2, 482);
  ctx.fillStyle = '#8ef6ff';
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`BEST ${game.best}`, T.width / 2, 516);
  ctx.restore();
}

function drawGameOver(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,10,20,0.55)';
  ctx.fillRect(0, 0, T.width, T.height);
  panel(ctx, T.width / 2 - 260, 150, 520, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7d9c';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(game.endReason === 'bloom' ? 'THE BLOOM WENT DARK' : 'THE LIGHT GOES OUT', T.width / 2, 210);
  ctx.fillStyle = '#cfeeff';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(
    game.endReason === 'bloom'
      ? 'The void reached the Heartbloom three times.'
      : 'The reef falls dark — but a wisp always returns.',
    T.width / 2,
    244,
  );
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`FINAL SCORE  ${game.score}`, T.width / 2, 292);
  ctx.fillStyle = '#eafcff';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`BEST  ${game.best}      WAVE  ${game.wave}`, T.width / 2, 326);
  ctx.fillText(`KILLS  ${game.kills}      GRAZES  ${game.grazes}`, T.width / 2, 354);
  ctx.fillStyle = game.time % 1.4 < 0.9 ? '#ffe9a8' : 'rgba(255,233,168,0.6)';
  ctx.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('— PRESS ENTER TO PLAY AGAIN —', T.width / 2, 420);
  ctx.restore();
}

function drawPaused(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,10,20,0.5)';
  ctx.fillRect(0, 0, T.width, T.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eafcff';
  ctx.font = 'bold 36px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', T.width / 2, T.height / 2);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to keep swimming', T.width / 2, T.height / 2 + 34);
  ctx.restore();
}

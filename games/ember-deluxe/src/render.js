// Rendering — DELUXE edition. Same game, richer paint: layered sunset stage
// with mist and lantern glow, and fighters drawn as shaded, armoured vector
// characters with capes, helms and real swords that swing, thrust and trail.
import { ARENA } from './config.js';
import { STATES } from './fighter.js';
import { drawParticles } from './particles.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

export function drawStage(ctx, time) {
  // Sunset sky with a deep-space top band and early stars.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, '#0d0724');
  sky.addColorStop(0.3, '#33163f');
  sky.addColorStop(0.55, '#7a2d4d');
  sky.addColorStop(0.78, '#e2603a');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.groundY + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 173) % 1280;
    const sy = (i * 89) % 210;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.7));
    ctx.globalAlpha = tw * (1 - sy / 260);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Low sun with halo rings.
  const sunGlow = ctx.createRadialGradient(640, 470, 20, 640, 470, 240);
  sunGlow.addColorStop(0, 'rgba(255,214,140,0.55)');
  sunGlow.addColorStop(0.4, 'rgba(255,160,80,0.18)');
  sunGlow.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(380, 210, 520, 520);
  ctx.fillStyle = '#ffe3a1';
  ctx.beginPath();
  ctx.arc(640, 470, 76, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(640, 470, 66, 0, Math.PI * 2);
  ctx.fill();
  // Far mountain ridge.
  ctx.fillStyle = '#46204a';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  const ridge = [[0, 520], [140, 430], [300, 500], [470, 415], [640, 495], [820, 425], [990, 505], [1130, 440], [1280, 510], [1280, 604], [0, 604]];
  for (const [x, y] of ridge) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
  // Near rooftops and a pagoda tower.
  ctx.fillStyle = '#2a1430';
  const roofs = [[0, 480, 220, 124], [180, 510, 260, 94], [900, 500, 240, 104], [1120, 470, 160, 134]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + w / 2, y - 48);
    ctx.lineTo(x + w + 12, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,190,90,0.85)';
    ctx.fillRect(x + w * 0.22, y + h * 0.35, 12, 16);
    ctx.fillRect(x + w * 0.62, y + h * 0.35, 12, 16);
    ctx.fillStyle = '#2a1430';
  }
  // Pagoda (right of centre, behind the mist).
  ctx.fillStyle = '#24102c';
  for (let tier = 0; tier < 4; tier++) {
    const tw = 120 - tier * 22;
    const tx = 1010 - tw / 2;
    const ty = 470 - tier * 34;
    ctx.fillRect(tx + 14, ty - 24, tw - 28, 26);
    ctx.beginPath();
    ctx.moveTo(tx - 8, ty - 22);
    ctx.lineTo(tx + tw / 2, ty - 44);
    ctx.lineTo(tx + tw + 8, ty - 22);
    ctx.closePath();
    ctx.fill();
  }
  // Mist band drifting over the ground line.
  for (let i = 0; i < 3; i++) {
    const mx = ((time * (14 + i * 6) + i * 430) % 1500) - 110;
    const mist = ctx.createRadialGradient(mx, 585 - i * 12, 10, mx, 585 - i * 12, 190);
    mist.addColorStop(0, 'rgba(255,190,150,0.13)');
    mist.addColorStop(1, 'rgba(255,190,150,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(mx - 200, 480, 400, 130);
  }
  // Paper lanterns strung across the arena, with glow.
  ctx.strokeStyle = 'rgba(20,8,26,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 150);
  ctx.quadraticCurveTo(640, 214, 1220, 150);
  ctx.stroke();
  const lanterns = [[220, 0.18, '#ff5a2a'], [480, 0.4, '#ffd23f'], [760, 0.6, '#3fa9ff'], [1020, 0.82, '#ff5a2a']];
  for (const [x, t, color] of lanterns) {
    const y = 150 + Math.sin(t * Math.PI) * 48 + Math.sin(time * 2 + x) * 3;
    ctx.strokeStyle = '#2a1430';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 30);
    ctx.lineTo(x, y - 16);
    ctx.stroke();
    const halo = ctx.createRadialGradient(x, y, 2, x, y, 44);
    halo.addColorStop(0, 'rgba(255,210,120,0.35)');
    halo.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 46, y - 46, 92, 92);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x - 6, y - 21, 12, 4);
    ctx.fillRect(x - 6, y + 17, 12, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x - 2, y - 17, 4, 34);
  }
  // Polished dojo floor with a sunset sheen.
  const floor = ctx.createLinearGradient(0, ARENA.groundY, 0, ARENA.height);
  floor.addColorStop(0, '#a06a3a');
  floor.addColorStop(0.12, '#8a5a33');
  floor.addColorStop(1, '#4e3018');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
  ctx.fillStyle = 'rgba(255,170,90,0.20)';
  ctx.beginPath();
  ctx.ellipse(640, ARENA.groundY + 8, 330, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.groundY);
    ctx.lineTo(x - 24, ARENA.height);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,220,160,0.10)';
  ctx.lineWidth = 1;
  for (let x = 45; x < ARENA.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.groundY + 2);
    ctx.lineTo(x - 12, ARENA.height);
    ctx.stroke();
  }
  // Torches with halos.
  for (const x of [96, 1184]) {
    const halo = ctx.createRadialGradient(x, ARENA.groundY - 82, 4, x, ARENA.groundY - 82, 90);
    halo.addColorStop(0, 'rgba(255,150,50,0.4)');
    halo.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 92, ARENA.groundY - 174, 184, 184);
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(x - 5, ARENA.groundY - 70, 10, 70);
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(x - 11, ARENA.groundY - 74, 22, 8);
    const flick = Math.sin(time * 9 + x) * 4;
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.ellipse(x, ARENA.groundY - 88 + flick, 12, 21 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(x, ARENA.groundY - 82 + flick, 6, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(x, ARENA.groundY - 78 + flick, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drifting motes — embers on the left, frost sparks on the right.
  for (let i = 0; i < 26; i++) {
    const emberSide = i % 2 === 0;
    const baseX = emberSide ? (i * 97) % 560 : 720 + ((i * 131) % 540);
    const mx = baseX + Math.sin(time * 0.9 + i * 2.3) * 16;
    const my = 590 - ((time * (12 + (i % 5) * 5) + i * 67) % 320);
    ctx.fillStyle = emberSide ? 'rgba(255,150,60,0.75)' : 'rgba(160,215,255,0.75)';
    ctx.beginPath();
    ctx.arc(mx, my, 1.6 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Vignette.
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,2,12,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
}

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

// ---------------------------------------------------------------------------
// DELUXE fighters, HUD, banners, title and how-to.
// Fighters are shaded, armoured vector characters: fluttering capes, helms,
// pauldrons, and real swords that thrust, swing and leave a ghost trail.
// ---------------------------------------------------------------------------

// Pose of a fighter: lean, arm reach, leg spread, crouch, and the sword
// angle (0 = thrust straight ahead, positive = raised). The sprite drawer
// consumes these values each frame.
function poseFor(f, time) {
  const p = { lean: 0, arm: 0.2, leg: 0.3, crouch: 0, armY: 0, jump: 0, sword: 0.55, swordLen: 64 };
  if (f.state === STATES.WALK) {
    p.leg = 0.3 + Math.sin(f.walkPhase) * 0.25;
    p.lean = 0.12 * f.facing;
    p.sword = 0.5 + Math.sin(f.walkPhase) * 0.08;
  } else if (f.state === STATES.JUMP) {
    p.leg = 0.7;
    p.lean = 0.2 * f.facing;
    p.jump = 1;
    p.sword = 0.9;
  } else if (f.state === STATES.BLOCK || f.state === STATES.CROUCH) {
    p.crouch = 1;
    p.arm = 0.9;
    p.lean = -0.08 * f.facing;
    p.sword = 1.5; // sword held vertical as a guard
  } else if (f.state === STATES.ATTACK && f.attack) {
    const a = f.attack;
    const total = (a.move.startup + a.move.active + a.move.recovery) / 60;
    const k = Math.min(1, a.t / total);
    if (a.name === 'jab') {
      p.arm = 0.2 + Math.sin(Math.min(1, a.t / (a.move.startup / 60)) * Math.PI) * 0.9;
      p.lean = 0.25 * f.facing * Math.sin(k * Math.PI);
      p.sword = 0.05; // straight thrust
    } else if (a.name === 'heavy') {
      p.arm = 0.2 + Math.sin(k * Math.PI) * 1.1;
      p.lean = 0.35 * f.facing * Math.sin(k * Math.PI);
      p.leg = 0.55;
      p.sword = -2.4 + k * 3.4; // rising slash, up over the top
    } else {
      p.arm = 0.9;
      p.armY = -0.5;
      p.lean = -0.1 * f.facing;
      p.sword = 1.9; // blade raised high, crackling
    }
  } else if (f.state === STATES.HIT) {
    p.lean = -0.3 * f.facing;
    p.arm = 0.5;
    p.sword = 0.95;
  } else if (f.state === STATES.KO) {
    p.crouch = 1;
    p.lean = -1.2 * f.facing;
  } else if (f.state === STATES.WIN) {
    p.arm = 1;
    p.armY = -1;
    p.lean = -0.1 * f.facing;
    p.sword = 1.9; // victory salute
  } else {
    p.arm = 0.2 + Math.sin(time * 2 + f.x) * 0.06; // idle breathe
    p.lean = 0.06 * f.facing;
    p.sword = 0.55 + Math.sin(time * 2 + f.x) * 0.05;
  }
  return p;
}

function drawProne(ctx, f) {
  // A knocked-out armoured fighter lying flat, cape spread on the floor,
  // helm knocked askew, sword dropped beside the hand.
  const def = f.def;
  const dir = f.facing;
  const gy = ARENA.groundY;
  const headX = -dir * 62;
  // Dropped sword, lying on the floor.
  ctx.strokeStyle = '#c8d2dc';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-dir * 30, gy - 6);
  ctx.lineTo(-dir * 96, gy - 10);
  ctx.stroke();
  ctx.strokeStyle = '#6b4a1f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-dir * 26, gy - 6);
  ctx.lineTo(-dir * 14, gy - 4);
  ctx.stroke();
  // Cape spread out on the floor.
  ctx.fillStyle = def.dark;
  ctx.beginPath();
  ctx.moveTo(dir * 4, gy - 14);
  ctx.quadraticCurveTo(-dir * 30, gy - 30, -dir * 66, gy - 8);
  ctx.quadraticCurveTo(-dir * 30, gy + 2, dir * 4, gy - 6);
  ctx.closePath();
  ctx.fill();
  // Legs (greaves), sprawled.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(dir * 10, gy - 12);
  ctx.lineTo(dir * 62, gy - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(dir * 10, gy - 12);
  ctx.lineTo(dir * 56, gy - 16);
  ctx.stroke();
  // Armoured torso, horizontal.
  const torso = ctx.createLinearGradient(-dir * 60, gy - 34, -dir * 60, gy - 2);
  torso.addColorStop(0, def.color);
  torso.addColorStop(1, def.dark);
  ctx.fillStyle = torso;
  ctx.beginPath();
  ctx.ellipse(-dir * 22, gy - 16, 42, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-dir * 44 - 6, gy - 24, 12, 16);
  // Arm flung out.
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-dir * 50, gy - 18);
  ctx.lineTo(-dir * 78, gy - 34);
  ctx.stroke();
  // Helm.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(headX, gy - 20, 15, 0, Math.PI * 2);
  ctx.fill();
  if (f.id === 'kira') {
    ctx.fillStyle = '#ff3b1f';
    ctx.beginPath();
    ctx.arc(headX, gy - 26, 14, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(headX - 14, gy - 30);
    ctx.lineTo(headX + 14, gy - 30);
    ctx.lineTo(headX, gy - 42);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#dfe9f5';
    ctx.beginPath();
    ctx.arc(headX, gy - 26, 15, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(headX - 12, gy - 34);
    ctx.lineTo(headX + 12, gy - 34);
    ctx.lineTo(headX, gy - 50);
    ctx.closePath();
    ctx.fill();
  }
  // Dizzy stars.
  ctx.fillStyle = '#ffd23f';
  for (let i = 0; i < 3; i++) {
    const a = -0.6 - i * 0.5;
    ctx.beginPath();
    ctx.arc(headX + Math.cos(a) * 26, gy - 44 + Math.sin(a) * 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSword(ctx, hx, hy, dir, angle, len, def, glowAlpha) {
  // One blade: grip, crossguard, tapered steel edge, glowing tip.
  const tx = hx + dir * Math.cos(angle) * len;
  const ty = hy - Math.sin(angle) * len;
  ctx.save();
  ctx.globalAlpha = glowAlpha;
  ctx.strokeStyle = def.glow;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const blade = ctx.createLinearGradient(hx, hy, tx, ty);
  blade.addColorStop(0, '#8fa3b5');
  blade.addColorStop(0.7, '#e8eef4');
  blade.addColorStop(1, '#ffffff');
  ctx.strokeStyle = blade;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  // Fuller line down the blade.
  ctx.strokeStyle = 'rgba(90,110,130,0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hx + dir * Math.cos(angle) * 8, hy - Math.sin(angle) * 8);
  ctx.lineTo(tx - dir * Math.cos(angle) * 6, ty + Math.sin(angle) * 6);
  ctx.stroke();
  // Crossguard and grip.
  const gx = Math.cos(angle + Math.PI / 2);
  const gy = Math.sin(angle + Math.PI / 2);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - gx * 9, hy - gy * 9);
  ctx.lineTo(hx + gx * 9, hy + gy * 9);
  ctx.stroke();
  ctx.restore();
}

function drawFighter(ctx, f, time) {
  const def = f.def;
  const p = poseFor(f, time);
  const dir = f.facing;
  const crouchDrop = p.crouch * 34;
  const hipY = f.y - 78 + crouchDrop;
  const headY = hipY - 52 + p.crouch * 10;
  const leanX = p.lean * 40;
  ctx.save();
  ctx.translate(f.x, 0);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  const shScale = f.onGround ? 1 : Math.max(0.4, 1 - (ARENA.groundY - f.y) / 600);
  ctx.beginPath();
  ctx.ellipse(0, ARENA.groundY + 8, 44 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === STATES.KO) {
    drawProne(ctx, f);
    ctx.restore();
    return;
  }
  ctx.translate(leanX, 0);
  const body = def.color;
  const dark = def.dark;
  // Cape — cloth flaring out behind the fighter, fluttering with time.
  const flutter = Math.sin(time * 3 + f.x * 0.05) * 6;
  const capeGrad = ctx.createLinearGradient(0, headY, -dir * 50, f.y);
  capeGrad.addColorStop(0, dark);
  capeGrad.addColorStop(1, '#1c0a14');
  ctx.fillStyle = capeGrad;
  ctx.beginPath();
  ctx.moveTo(-dir * 12, headY + 8);
  ctx.quadraticCurveTo(-dir * 46, headY + 60 + flutter, -dir * (40 + flutter), f.y - 4);
  ctx.quadraticCurveTo(-dir * 20, f.y - 2, -dir * 6, hipY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.moveTo(-dir * 14, headY + 12);
  ctx.quadraticCurveTo(-dir * 34, headY + 60, -dir * 30, f.y - 8);
  ctx.quadraticCurveTo(-dir * 18, f.y - 6, -dir * 8, hipY + 10);
  ctx.closePath();
  ctx.fill();
  // Back greave.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-dir * 26 - p.leg * 22, f.y);
  ctx.stroke();
  // Front greave.
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(dir * 26 + p.leg * 22, f.y);
  ctx.stroke();
  // Knee plates.
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath();
  ctx.arc(-dir * 18 - p.leg * 14, hipY + 26, 6, 0, Math.PI * 2);
  ctx.arc(dir * 18 + p.leg * 14, hipY + 26, 6, 0, Math.PI * 2);
  ctx.fill();
  // Armoured torso — breastplate with a shaded gradient and centre ridge.
  const plate = ctx.createLinearGradient(-20, headY, 20, hipY);
  plate.addColorStop(0, body);
  plate.addColorStop(0.55, body);
  plate.addColorStop(1, dark);
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.moveTo(-18, hipY);
  ctx.lineTo(-20, headY + 14);
  ctx.quadraticCurveTo(0, headY + 4, 20, headY + 14);
  ctx.lineTo(18, hipY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, headY + 8);
  ctx.lineTo(0, hipY - 6);
  ctx.stroke();
  // Belt sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-19, hipY - 8, 38, 7);
  // Pauldrons.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(-dir * 16, headY + 16, 12, 0, Math.PI * 2);
  ctx.arc(dir * 14, headY + 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(-dir * 18, headY + 12, 4, 0, Math.PI * 2);
  ctx.arc(dir * 12, headY + 12, 4, 0, Math.PI * 2);
  ctx.fill();
  // Back arm (guard).
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-6 * dir, headY + 18);
  ctx.lineTo(-dir * (30 + p.arm * 8), headY + 26 + p.armY * 18);
  ctx.stroke();
  // Front arm — the sword arm, extending with the attack.
  const reach = 34 + p.arm * 58;
  const handX = dir * reach;
  const handY = headY + 14 + p.armY * 26;
  ctx.strokeStyle = body;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(6 * dir, headY + 16);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  // Gauntlet.
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(handX, handY, 8, 0, Math.PI * 2);
  ctx.fill();
  // Sword swing ghost trail, then the blade itself.
  if (f.attack) {
    drawSword(ctx, handX, handY, dir, p.sword - 0.55, p.swordLen, def, 0.22);
  }
  drawSword(ctx, handX, handY, dir, p.sword, p.swordLen, def, 1);
  // Special: the blade crackles with the fighter's element.
  if (f.attack && f.attack.name === 'special') {
    const glow = ctx.createRadialGradient(handX + dir * 30, handY - 20, 4, handX + dir * 30, handY - 20, 42);
    glow.addColorStop(0, def.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5 + Math.sin(time * 14) * 0.2;
    ctx.fillStyle = glow;
    ctx.fillRect(handX + dir * 30 - 44, handY - 62, 88, 88);
    ctx.globalAlpha = 1;
  }
  // Helm and face.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(dir * 4, headY - 8, 17, 0, Math.PI * 2);
  ctx.fill();
  if (f.id === 'kira') {
    // Ember helm: red-gold steel with a flame plume.
    ctx.fillStyle = '#c93a12';
    ctx.beginPath();
    ctx.arc(dir * 2, headY - 14, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(-dir * 12, headY - 24);
    ctx.quadraticCurveTo(dir * 2, headY - 52, dir * 16, headY - 26);
    ctx.quadraticCurveTo(dir * 2, headY - 34, -dir * 12, headY - 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.moveTo(dir * 2, headY - 46);
    ctx.quadraticCurveTo(dir * 10, headY - 60, dir * 4, headY - 38);
    ctx.closePath();
    ctx.fill();
  } else {
    // Frost helm: pale steel with an ice crest.
    ctx.fillStyle = '#b9c9dc';
    ctx.beginPath();
    ctx.arc(dir * 2, headY - 14, 18, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-dir * 14, headY - 26);
    ctx.lineTo(dir * 16, headY - 26);
    ctx.lineTo(dir * 2, headY - 46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7cc7ff';
    ctx.beginPath();
    ctx.moveTo(dir * 2, headY - 44);
    ctx.lineTo(dir * 8, headY - 58);
    ctx.lineTo(dir * 12, headY - 42);
    ctx.closePath();
    ctx.fill();
  }
  // Glowing eye slit.
  ctx.fillStyle = def.glow;
  ctx.beginPath();
  ctx.arc(dir * 10, headY - 10, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function healthBar(ctx, x, y, w, hp, color, dark, flip) {
  // Gilded frame, dark wound, gradient health with a hot shine.
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, x - 4, y - 4, w + 8, 28, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.8)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 4, y - 4, w + 8, 28, 6);
  ctx.stroke();
  ctx.fillStyle = '#2a0605';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, hp / 100);
  const fill = ctx.createLinearGradient(x, y, x, y + 20);
  if (frac > 0.3) {
    fill.addColorStop(0, color);
    fill.addColorStop(1, dark);
  } else {
    fill.addColorStop(0, '#ff2222');
    fill.addColorStop(1, '#7a0d0d');
  }
  ctx.fillStyle = fill;
  const bw = w * frac;
  if (flip) ctx.fillRect(x + w - bw, y, bw, 20);
  else ctx.fillRect(x, y, bw, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 5);
}

function meterBar(ctx, x, y, w, meter, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 2, y - 2, w + 4, 12, 4);
  ctx.fill();
  const frac = Math.max(0, meter / 100);
  const fill = ctx.createLinearGradient(x, y, x, y + 8);
  fill.addColorStop(0, '#ffffff');
  fill.addColorStop(1, color);
  ctx.fillStyle = fill;
  const bw = w * frac;
  if (flip) ctx.fillRect(x + w - bw, y, bw, 8);
  else ctx.fillRect(x, y, bw, 8);
  if (meter >= 50) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', flip ? x + w : x, y + 24);
  }
}

function drawHud(ctx, p1, p2, match, time) {
  ctx.textAlign = 'left';
  // Names + health.
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(p1.def.name, 40, 58);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 58);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
  healthBar(ctx, 40, 66, 480, p1.hp, p1.def.color, p1.def.dark, false);
  healthBar(ctx, 760, 66, 480, p2.hp, p2.def.color, p2.def.dark, true);
  // Round pips — golden coins.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(70 + i * 26, 108, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1210 - i * 26, 108, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer — a dark gem with a gold rim.
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, 590, 48, 100, 56, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.9)';
  ctx.lineWidth = 2;
  roundRect(ctx, 590, 48, 100, 56, 8);
  ctx.stroke();
  ctx.fillStyle = match.timer <= 10 ? '#ff4444' : '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timer)), 640, 90);
  // Meters.
  meterBar(ctx, 40, 122, 200, p1.meter, p1.def.glow, false);
  meterBar(ctx, 1040, 122, 200, p2.meter, p2.def.glow, true);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('METER', 40, 116);
  ctx.textAlign = 'right';
  ctx.fillText('METER', 1240, 116);
  ctx.textAlign = 'left';
}

function drawBanner(ctx, text, sub, time) {
  const pulse = 1 + Math.sin(time * 6) * 0.03;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(pulse, pulse);
  ctx.font = 'bold 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText(text, 0, 0);
  const gold = ctx.createLinearGradient(0, -60, 0, 10);
  gold.addColorStop(0, '#fff3c4');
  gold.addColorStop(0.5, '#ffd23f');
  gold.addColorStop(1, '#d9a441');
  ctx.fillStyle = gold;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 24px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 44);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 44);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawGame(ctx, match, p1, p2, particles, time) {
  ctx.save();
  if (particles.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * particles.shake, (Math.random() - 0.5) * particles.shake);
  }
  drawStage(ctx, time);
  drawFighter(ctx, p1, time);
  drawFighter(ctx, p2, time);
  // Projectiles — glowing ember fireballs and frost shards with trails.
  for (const pr of match.projectiles) {
    const dir = pr.vx >= 0 ? 1 : -1;
    ctx.strokeStyle = pr.color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x - dir * 34, pr.y);
    ctx.lineTo(pr.x, pr.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.r * 2.4);
    glow.addColorStop(0, pr.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  drawParticles(ctx, particles);
  drawHud(ctx, p1, p2, match, time);
  if (particles.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${particles.flash})`;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
  if (match.phase === 'intro' || match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    drawBanner(ctx, match.banner, match.bannerSub, time);
  } else if (match.phase === 'fight' && match.phaseTime < 0.9 && match.banner === 'FIGHT!') {
    drawBanner(ctx, 'FIGHT!', '', time);
  }
  ctx.restore();
}

export function drawTitle(ctx, time, p1, p2) {
  drawStage(ctx, time);
  // Idle fighters facing off.
  drawFighter(ctx, p1, time);
  drawFighter(ctx, p2, time);
  ctx.fillStyle = 'rgba(10,6,20,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  // Deluxe tag above the title.
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('★  DELUXE EDITION  ★', 640, 84);
  ctx.font = 'bold 96px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('EMBER vs FROST', 640, 190);
  const grad = ctx.createLinearGradient(0, 120, 0, 200);
  grad.addColorStop(0, '#ff5a2a');
  grad.addColorStop(1, '#3fa9ff');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER vs FROST', 640, 190);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TWIN BLADE CLASH  ·  a two-player fighting game', 640, 240);
  // Buttons — rects must stay at y 298 / 378 / 458 (main.js hit-tests them).
  const buttons = [
    { label: '2 PLAYERS — local versus', y: 298 },
    { label: '1 PLAYER — vs CPU', y: 378 },
    { label: 'HOW TO PLAY', y: 458 },
  ];
  for (const b of buttons) {
    const btnGrad = ctx.createLinearGradient(390, b.y, 890, b.y + 56);
    btnGrad.addColorStop(0, 'rgba(20,8,20,0.75)');
    btnGrad.addColorStop(1, 'rgba(40,14,26,0.75)');
    ctx.fillStyle = btnGrad;
    roundRect(ctx, 390, b.y, 500, 56, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    roundRect(ctx, 390, b.y, 500, 56, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(b.label, 640, b.y + 36);
  }
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H special', 640, 580);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special', 640, 606);
  ctx.fillText('First to 2 rounds · 60 seconds a round · meter builds on hits', 640, 632);
  ctx.textAlign = 'left';
}

export function drawHowTo(ctx) {
  ctx.fillStyle = 'rgba(10,6,20,0.88)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.fillStyle = 'rgba(217,164,65,0.25)';
  ctx.fillRect(300, 60, 680, 600);
  ctx.strokeStyle = 'rgba(217,164,65,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(300, 60, 680, 600);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  const lines = [
    'Two fighters, one screen. First to 2 rounds wins the match.',
    '',
    'KIRA (red) is fast: quick jabs, long dash, burning fireball.',
    'SENA (blue) hits harder: slow heavy slashes, freezing shard.',
    '',
    'Jab is fast and short. Heavy is slow, long and knocks back.',
    'Special costs 50 meter and throws a projectile. Meter builds on hits.',
    'Hold block to stop damage (1 chip). Jump to dodge. Dash to close in.',
    '',
    'Click 2 PLAYERS for local versus, or 1 PLAYER to fight the CPU.',
    'Press Enter to start, M to mute, Esc for the title screen.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 180 + i * 34));
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('Click anywhere to go back', 640, 620);
  ctx.textAlign = 'left';
}

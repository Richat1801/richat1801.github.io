// Rendering — one clear job: draw the stage, both fighters, the HUD and the
// banners on one canvas. Fighters are procedural vector sprites: distinct
// silhouettes and colours, posed from their state each frame.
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

export function drawStage(ctx, time) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.45, '#7a2d4d');
  sky.addColorStop(0.75, '#e2603a');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.groundY + 4);
  // Low sun.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(640, 470, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 470, 110, 0, Math.PI * 2);
  ctx.fill();
  // Distant rooftops.
  ctx.fillStyle = '#3a1c3d';
  const roofs = [[0, 470, 220, 130], [180, 500, 260, 100], [900, 490, 240, 110], [1120, 460, 160, 140]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + w / 2, y - 46);
    ctx.lineTo(x + w + 10, y);
    ctx.closePath();
    ctx.fill();
  }
  // Paper lanterns strung across the arena.
  ctx.strokeStyle = '#2a1430';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 150);
  ctx.quadraticCurveTo(640, 210, 1220, 150);
  ctx.stroke();
  const lanterns = [[220, 0.18, '#ff5a2a'], [480, 0.4, '#ffd23f'], [760, 0.6, '#3fa9ff'], [1020, 0.82, '#ff5a2a']];
  for (const [x, t, color] of lanterns) {
    const y = 150 + Math.sin(t * Math.PI) * 46 + Math.sin(time * 2 + x) * 3;
    ctx.strokeStyle = '#2a1430';
    ctx.beginPath();
    ctx.moveTo(x, 150 + Math.sin(t * Math.PI) * 46 - 14);
    ctx.lineTo(x, y - 14);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(x - 2, y - 20, 4, 40);
  }
  // Dojo floor.
  const floor = ctx.createLinearGradient(0, ARENA.groundY, 0, ARENA.height);
  floor.addColorStop(0, '#8a5a33');
  floor.addColorStop(1, '#5d3a1e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.groundY);
    ctx.lineTo(x - 24, ARENA.height);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 200, 120, 0.18)';
  ctx.fillRect(0, ARENA.groundY, ARENA.width, 6);
  // Torches at both ends.
  for (const x of [96, 1184]) {
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(x - 5, ARENA.groundY - 70, 10, 70);
    const flick = Math.sin(time * 9 + x) * 4;
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.ellipse(x, ARENA.groundY - 84 + flick, 12, 20 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(x, ARENA.groundY - 78 + flick, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Pose of a fighter: lean, arm reach, leg spread, crouch amount, all from
// state + animation clock. Returns values the sprite drawer consumes.
function poseFor(f, time) {
  const p = { lean: 0, arm: 0.2, leg: 0.3, crouch: 0, armY: 0, jump: 0 };
  const t = f.stateTime;
  if (f.state === STATES.WALK) {
    p.leg = 0.3 + Math.sin(f.walkPhase) * 0.25;
    p.lean = 0.12 * f.facing;
  } else if (f.state === STATES.JUMP) {
    p.leg = 0.7;
    p.lean = 0.2 * f.facing;
    p.jump = 1;
  } else if (f.state === STATES.BLOCK || f.state === STATES.CROUCH) {
    p.crouch = 1;
    p.arm = 0.9;
    p.lean = -0.08 * f.facing;
  } else if (f.state === STATES.ATTACK && f.attack) {
    const a = f.attack;
    const total = (a.move.startup + a.move.active + a.move.recovery) / 60;
    const k = Math.min(1, a.t / total);
    if (a.name === 'jab') {
      p.arm = 0.2 + Math.sin(Math.min(1, a.t / (a.move.startup / 60)) * Math.PI) * 0.9;
      p.lean = 0.25 * f.facing * Math.sin(k * Math.PI);
    } else if (a.name === 'heavy') {
      p.arm = 0.2 + Math.sin(k * Math.PI) * 1.1;
      p.lean = 0.35 * f.facing * Math.sin(k * Math.PI);
      p.leg = 0.55;
    } else {
      p.arm = 0.9;
      p.armY = -0.5;
      p.lean = -0.1 * f.facing;
    }
  } else if (f.state === STATES.HIT) {
    p.lean = -0.3 * f.facing;
    p.arm = 0.5;
  } else if (f.state === STATES.KO) {
    p.crouch = 1;
    p.lean = -1.2 * f.facing;
  } else if (f.state === STATES.WIN) {
    p.arm = 1;
    p.armY = -1;
    p.lean = -0.1 * f.facing;
  } else {
    p.arm = 0.2 + Math.sin(time * 2 + f.x) * 0.06; // idle breathe
    p.lean = 0.06 * f.facing;
  }
  return p;
}

function drawProne(ctx, f) {
  // A knocked-out fighter lying flat on the floor, head away from the winner.
  const def = f.def;
  const dir = f.facing;
  const gy = ARENA.groundY;
  const headX = -dir * 62;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  // Legs, sprawled.
  ctx.beginPath();
  ctx.moveTo(dir * 10, gy - 12);
  ctx.lineTo(dir * 62, gy - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(dir * 10, gy - 12);
  ctx.lineTo(dir * 56, gy - 16);
  ctx.stroke();
  // Torso, horizontal.
  ctx.fillStyle = def.color;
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
  // Head.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(headX, gy - 20, 15, 0, Math.PI * 2);
  ctx.fill();
  if (f.id === 'kira') {
    ctx.fillStyle = '#ff3b1f';
    ctx.beginPath();
    ctx.arc(headX, gy - 26, 14, Math.PI, Math.PI * 2);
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
    ctx.lineTo(headX, gy - 48);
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
    // Lying flat on the floor, head knocked away from the winner.
    drawProne(ctx, f);
    ctx.restore();
    return;
  }
  ctx.translate(leanX, 0);
  const body = def.color;
  const dark = def.dark;
  // Back leg.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-dir * 26 - p.leg * 22, f.y);
  ctx.stroke();
  // Front leg.
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(dir * 26 + p.leg * 22, f.y);
  ctx.stroke();
  // Torso.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-18, hipY);
  ctx.lineTo(-20, headY + 14);
  ctx.quadraticCurveTo(0, headY + 4, 20, headY + 14);
  ctx.lineTo(18, hipY);
  ctx.closePath();
  ctx.fill();
  // Belt sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-19, hipY - 8, 38, 7);
  // Back arm (guard).
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-6 * dir, headY + 18);
  ctx.lineTo(-dir * (30 + p.arm * 8), headY + 26 + p.armY * 18);
  ctx.stroke();
  // Front arm — the striking arm, extends with the attack.
  const reach = 34 + p.arm * 58;
  ctx.strokeStyle = body;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(6 * dir, headY + 16);
  ctx.lineTo(dir * reach, headY + 14 + p.armY * 26);
  ctx.stroke();
  // Fist.
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(dir * reach, headY + 14 + p.armY * 26, 8, 0, Math.PI * 2);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(dir * 4, headY - 8, 17, 0, Math.PI * 2);
  ctx.fill();
  // Hair / helm — the silhouette difference between the two fighters.
  if (f.id === 'kira') {
    ctx.fillStyle = '#ff3b1f';
    ctx.beginPath();
    ctx.arc(dir * 2, headY - 14, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    // Ponytail.
    ctx.strokeStyle = '#ff3b1f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-dir * 14, headY - 18);
    ctx.quadraticCurveTo(-dir * 34, headY - 6, -dir * 26, headY + 16);
    ctx.stroke();
    // Headband.
    ctx.fillStyle = def.accent;
    ctx.fillRect(-17, headY - 16, 34, 5);
  } else {
    ctx.fillStyle = '#dfe9f5';
    ctx.beginPath();
    ctx.arc(dir * 2, headY - 14, 18, Math.PI, Math.PI * 2);
    ctx.fill();
    // Horned helm crest.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-dir * 14, headY - 26);
    ctx.lineTo(dir * 16, headY - 26);
    ctx.lineTo(dir * 2, headY - 44);
    ctx.closePath();
    ctx.fill();
    // Shoulder pauldron.
    ctx.fillStyle = '#8fa8c2';
    ctx.beginPath();
    ctx.arc(-dir * 14, headY + 18, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(dir * 10, headY - 10, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Weapon glint on heavy/special.
  if (f.attack && (f.attack.name === 'heavy' || f.attack.name === 'special')) {
    ctx.strokeStyle = def.glow;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(dir * reach, headY + 14 + p.armY * 26);
    ctx.lineTo(dir * (reach + 46), headY - 6 + p.armY * 26);
    ctx.stroke();
  }
  ctx.restore();
}

function healthBar(ctx, x, y, w, hp, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 5);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, hp / 100);
  ctx.fillStyle = frac > 0.3 ? color : '#ff2222';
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
  ctx.fillStyle = color;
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
  ctx.fillText(p1.def.name, 40, 58);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 58);
  ctx.textAlign = 'left';
  healthBar(ctx, 40, 66, 480, p1.hp, p1.def.color, false);
  healthBar(ctx, 760, 66, 480, p2.hp, p2.def.color, true);
  // Round pips.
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
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, 590, 48, 100, 56, 8);
  ctx.fill();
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
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffd23f';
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
  // Projectiles.
  for (const pr of match.projectiles) {
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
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
  // Buttons.
  const buttons = [
    { label: '2 PLAYERS — local versus', y: 330 },
    { label: '1 PLAYER — vs CPU', y: 410 },
    { label: 'HOW TO PLAY', y: 490 },
  ];
  for (const b of buttons) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, 390, b.y - 32, 500, 56, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    roundRect(ctx, 390, b.y - 32, 500, 56, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(b.label, 640, b.y + 6);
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

// Tumbleworks renderer: paints the world on one canvas — sky, ground,
// bodies with material texture, joints, challenge markers, placement ghost,
// drag spring, particles and floating text. No images, everything drawn.

import { FINISH_X, FLAG_LINE_Y, FLOOR_TOP, GAP_LEFT, GAP_RIGHT, WORLD_HEIGHT, WORLD_WIDTH } from './presets.js';
import { MATERIALS } from './materials.js';

const SKY_TOP = '#7ec8e3';
const SKY_BOTTOM = '#e8f6fd';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  gradient.addColorStop(0, SKY_TOP);
  gradient.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y, s] of [[180, 90, 1], [640, 60, 1.4], [1080, 110, 0.9], [420, 150, 0.7]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 52 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34 * s, y + 6, 36 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36 * s, y + 8, 30 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b7d9a8';
  ctx.beginPath();
  ctx.moveTo(0, 700);
  ctx.quadraticCurveTo(320, 620, 640, 690);
  ctx.quadraticCurveTo(960, 740, 1280, 660);
  ctx.lineTo(1280, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();
}

function drawGroundBody(ctx, body) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  ctx.fillStyle = '#6b5d4f';
  ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
  ctx.fillStyle = '#7fae5a';
  ctx.fillRect(-body.w / 2, -body.h / 2, body.w, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  for (let x = -body.w / 2 + 18; x < body.w / 2 - 10; x += 46) {
    ctx.fillRect(x, -body.h / 2 + 16, 14, 8);
  }
  ctx.restore();
}

function drawBox(ctx, body) {
  const mat = MATERIALS[body.material] ?? MATERIALS.wood;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  ctx.fillStyle = body.color;
  roundRect(ctx, -body.w / 2, -body.h / 2, body.w, body.h, 4);
  ctx.fill();
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1.5;
  if (body.material === 'wood' || body.material === 'steel') {
    ctx.beginPath();
    ctx.moveTo(-body.w / 2 + 8, 0);
    ctx.lineTo(body.w / 2 - 8, 0);
    ctx.stroke();
  }
  if (body.material === 'steel') {
    ctx.fillStyle = mat.edge;
    for (const dx of [-body.w / 2 + 12, body.w / 2 - 12]) {
      ctx.beginPath();
      ctx.arc(dx, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (body.material === 'ice') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-body.w / 2 + 8, -body.h / 2 + 8);
    ctx.lineTo(body.w / 2 - 14, -body.h / 2 + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCircle(ctx, body) {
  const mat = MATERIALS[body.material] ?? MATERIALS.rubber;
  ctx.save();
  ctx.translate(body.x, body.y);
  const gradient = ctx.createRadialGradient(-body.r * 0.35, -body.r * 0.35, body.r * 0.1, 0, 0, body.r);
  gradient.addColorStop(0, '#ffffff88');
  gradient.addColorStop(0.25, body.color);
  gradient.addColorStop(1, mat.edge);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, body.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.rotate(body.angle);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(body.r - 3, 0);
  ctx.stroke();
  if (body.label === 'cart') {
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (body.material === 'balloon') {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(body.x, body.y + body.r);
    ctx.quadraticCurveTo(body.x + 8, body.y + body.r + 22, body.x - 2, body.y + body.r + 40);
    ctx.stroke();
  }
}

function drawJoint(ctx, joint) {
  const ax = joint.a.x + joint.ax * Math.cos(joint.a.angle) - joint.ay * Math.sin(joint.a.angle);
  const ay = joint.a.y + joint.ax * Math.sin(joint.a.angle) + joint.ay * Math.cos(joint.a.angle);
  const bx = joint.b.x + joint.bx * Math.cos(joint.b.angle) - joint.by * Math.sin(joint.b.angle);
  const by = joint.b.y + joint.bx * Math.sin(joint.b.angle) + joint.by * Math.cos(joint.b.angle);
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.fillStyle = '#ffd94c';
  ctx.beginPath();
  ctx.arc((ax + bx) / 2, (ay + by) / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawMarkers(ctx, challenges) {
  const tower = challenges?.find((c) => c.id === 'tower');
  const cart = challenges?.find((c) => c.id === 'cart');
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = tower?.done ? '#37b24d' : '#e8590c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, FLAG_LINE_Y);
  ctx.lineTo(WORLD_WIDTH, FLAG_LINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = tower?.done ? '#37b24d' : '#e8590c';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FLAG LINE — build above here', 16, FLAG_LINE_Y - 10);
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = cart?.done ? '#37b24d' : '#1971c2';
  ctx.beginPath();
  ctx.moveTo(FINISH_X, FLOOR_TOP - 160);
  ctx.lineTo(FINISH_X, FLOOR_TOP);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = cart?.done ? '#37b24d' : '#1971c2';
  ctx.fillText('FINISH', FINISH_X - 52, FLOOR_TOP - 168);
  ctx.fillStyle = '#c92a2a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('GAP — bridge it!', (GAP_LEFT + GAP_RIGHT) / 2 - 52, 745);
  ctx.restore();
}

function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle);
  ctx.fillStyle = ghost.color;
  if (ghost.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, ghost.r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    roundRect(ctx, -ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h, 4);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const alpha = 1 - p.age / p.life;
    if (p.ring) {
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + (p.age / p.life) * 26, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.globalAlpha = 1;
    }
  }
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const t of particles.texts) {
    ctx.globalAlpha = 1 - t.age / t.life;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(view) {
      const { world, particles, ghost, drag, shake, challenges } = view;
      ctx.save();
      if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawSky(ctx);
      drawMarkers(ctx, challenges);
      for (const body of world.bodies) {
        if (body.isStatic) drawGroundBody(ctx, body);
      }
      for (const joint of world.joints) drawJoint(ctx, joint);
      for (const body of world.bodies) {
        if (body.isStatic) continue;
        if (body.kind === 'box') drawBox(ctx, body);
        else drawCircle(ctx, body);
      }
      drawGhost(ctx, ghost);
      if (drag) {
        ctx.strokeStyle = '#1971c2';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(drag.from.x, drag.from.y);
        ctx.lineTo(drag.to.x, drag.to.y);
        ctx.stroke();
        ctx.fillStyle = '#1971c2';
        ctx.beginPath();
        ctx.arc(drag.from.x, drag.from.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      drawParticles(ctx, particles);
      ctx.restore();
    },
  };
}

// Particles and screen shake — one clear job: sparks, dust, embers and the
// little camera kick that makes a hit feel like a hit.
export function createParticles() {
  return { list: [], shake: 0, flash: 0 };
}

export function spawnSparks(p, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    p.list.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.35 + Math.random() * 0.25, age: 0,
      size: 2 + Math.random() * 3, color, gravity: 500,
    });
  }
}

export function spawnDust(p, x, y, count) {
  for (let i = 0; i < count; i++) {
    p.list.push({
      x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
      vx: (Math.random() - 0.5) * 120, vy: -20 - Math.random() * 50,
      life: 0.4 + Math.random() * 0.3, age: 0,
      size: 3 + Math.random() * 4, color: '#c9a06a', gravity: 120,
    });
  }
}

export function spawnEmber(p, x, y, color) {
  p.list.push({
    x, y, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 40,
    life: 0.8 + Math.random() * 0.6, age: 0,
    size: 2 + Math.random() * 2, color, gravity: -60,
  });
}

export function addShake(p, amount) {
  p.shake = Math.min(14, p.shake + amount);
}

export function addFlash(p, amount) {
  p.flash = Math.min(0.5, p.flash + amount);
}

export function stepParticles(p, dt) {
  p.shake = Math.max(0, p.shake - dt * 40);
  p.flash = Math.max(0, p.flash - dt * 1.6);
  for (const pt of p.list) {
    pt.age += dt;
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
  p.list = p.list.filter((pt) => pt.age < pt.life);
}

export function drawParticles(ctx, p) {
  for (const pt of p.list) {
    const a = 1 - pt.age / pt.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

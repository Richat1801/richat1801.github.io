// Tumbleworks particles: dust puffs, wood chips, impact rings and floating
// score text. Cosmetic only — they never touch the simulation.

export function createParticles() {
  return { list: [], texts: [] };
}

export function burst(particles, x, y, options = {}) {
  const count = options.count ?? 10;
  const color = options.color ?? '#d8c9a8';
  const speed = options.speed ?? 160;
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.3 + Math.random() * 0.7);
    particles.list.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 40,
      life: 0.5 + Math.random() * 0.5,
      age: 0,
      size: 2 + Math.random() * 4,
      color,
    });
  }
}

export function ring(particles, x, y) {
  particles.list.push({ x, y, vx: 0, vy: 0, life: 0.35, age: 0, size: 6, color: '#ffffff', ring: true });
}

export function floatText(particles, x, y, text, color = '#ffd94c') {
  particles.texts.push({ x, y, text, color, life: 1.1, age: 0 });
}

export function stepParticles(particles, dt) {
  for (const p of particles.list) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.vx *= 0.98;
  }
  particles.list = particles.list.filter((p) => p.age < p.life);
  for (const t of particles.texts) {
    t.age += dt;
    t.y -= 34 * dt;
  }
  particles.texts = particles.texts.filter((t) => t.age < t.life);
}

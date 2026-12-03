// Tumbleworks physics: a small 2D rigid-body engine written for this game.
// Circles and boxes, gravity, SAT collision, impulse solving with friction
// and restitution, pin joints for building structures, and a mouse spring
// for grabbing and throwing. Fixed-step friendly, no dependencies.

export function vec(x = 0, y = 0) {
  return { x, y };
}

export function add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(a, s) {
  return { x: a.x * s, y: a.y * s };
}

export function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}

export function cross(a, b) {
  return a.x * b.y - a.y * b.x;
}

export function length(a) {
  return Math.hypot(a.x, a.y);
}

export function normalize(a) {
  const len = length(a);
  return len > 0 ? { x: a.x / len, y: a.y / len } : { x: 0, y: 0 };
}

export function rotate(p, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

let nextBodyId = 1;

/** A rigid body: a circle or a box. Static bodies have infinite mass. */
export function createBody(options) {
  const body = {
    id: nextBodyId++,
    kind: options.kind, // 'circle' | 'box'
    x: options.x,
    y: options.y,
    vx: options.vx ?? 0,
    vy: options.vy ?? 0,
    angle: options.angle ?? 0,
    av: options.av ?? 0,
    r: options.r ?? 0,
    w: options.w ?? 0,
    h: options.h ?? 0,
    density: options.density ?? 1,
    restitution: options.restitution ?? 0.2,
    friction: options.friction ?? 0.5,
    material: options.material ?? 'wood',
    isStatic: options.isStatic ?? false,
    color: options.color ?? '#c98f4e',
    label: options.label ?? '',
  };
  const area = body.kind === 'circle' ? Math.PI * body.r * body.r : body.w * body.h;
  body.mass = body.isStatic ? Infinity : Math.max(0.01, area * body.density * 0.001);
  body.invMass = body.isStatic ? 0 : 1 / body.mass;
  const inertia = body.kind === 'circle'
    ? 0.5 * body.mass * body.r * body.r
    : (body.mass * (body.w * body.w + body.h * body.h)) / 12;
  body.inertia = body.isStatic ? Infinity : inertia;
  body.invInertia = body.isStatic ? 0 : 1 / inertia;
  return body;
}

/** A pin joint: holds two anchor points together at a fixed distance. */
export function createJoint(a, b, ax, ay, bx, by) {
  const pa = { x: a.x + ax, y: a.y + ay };
  const pb = { x: b.x + bx, y: b.y + by };
  return { a, b, ax, ay, bx, by, rest: length(sub(pb, pa)) };
}

/** The world: bodies, joints, gravity, and one fixed step. */
export function createWorld(options = {}) {
  return {
    gravity: options.gravity ?? 980,
    bodies: [],
    joints: [],
    time: 0,
    impacts: [], // {x, y, strength} filled each step for effects + sound
  };
}

export function addBody(world, body) {
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  const index = world.bodies.indexOf(body);
  if (index >= 0) world.bodies.splice(index, 1);
  world.joints = world.joints.filter((j) => j.a !== body && j.b !== body);
}

export function addJoint(world, joint) {
  world.joints.push(joint);
  return joint;
}

export function bodyPoint(body, local) {
  return add({ x: body.x, y: body.y }, rotate(local, body.angle));
}

export function bodyVelocityAt(body, point) {
  const r = sub(point, { x: body.x, y: body.y });
  const tangent = { x: -r.y * body.av, y: r.x * body.av };
  return { x: body.vx + tangent.x, y: body.vy + tangent.y };
}

function applyImpulse(body, impulse, point) {
  if (body.invMass === 0) return;
  body.vx += impulse.x * body.invMass;
  body.vy += impulse.y * body.invMass;
  const r = sub(point, { x: body.x, y: body.y });
  body.av += body.invInertia * cross(r, impulse);
}

function boxCorners(body) {
  const hw = body.w / 2;
  const hh = body.h / 2;
  return [
    bodyPoint(body, { x: -hw, y: -hh }),
    bodyPoint(body, { x: hw, y: -hh }),
    bodyPoint(body, { x: hw, y: hh }),
    bodyPoint(body, { x: -hw, y: hh }),
  ];
}

function boxAxes(body) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}

function project(corners, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of corners) {
    const d = dot(p, axis);
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function supportPoint(corners, direction) {
  let best = corners[0];
  let bestDot = dot(best, direction);
  for (const p of corners) {
    const d = dot(p, direction);
    if (d > bestDot) {
      bestDot = d;
      best = p;
    }
  }
  return best;
}

/**
 * Narrow-phase: returns a contact {point, normal, depth} or null.
 * The normal points from `a` toward `b`.
 */
function collide(a, b) {
  if (a.kind === 'circle' && b.kind === 'circle') return collideCircles(a, b);
  if (a.kind === 'circle' && b.kind === 'box') {
    const hit = collideCircleBox(a, b);
    if (!hit) return null;
    return { point: hit.point, normal: scale(hit.normal, -1), depth: hit.depth };
  }
  if (a.kind === 'box' && b.kind === 'circle') return collideCircleBox(b, a);
  return collideBoxes(a, b);
}

function collideCircles(a, b) {
  const delta = sub({ x: b.x, y: b.y }, { x: a.x, y: a.y });
  const dist = length(delta);
  const sum = a.r + b.r;
  if (dist >= sum || dist === 0) return null;
  return {
    point: { x: a.x + (delta.x / dist) * a.r, y: a.y + (delta.y / dist) * a.r },
    normal: { x: delta.x / dist, y: delta.y / dist },
    depth: sum - dist,
  };
}

function collideCircleBox(circle, box) {
  const local = rotate(sub({ x: circle.x, y: circle.y }, { x: box.x, y: box.y }), -box.angle);
  const hw = box.w / 2;
  const hh = box.h / 2;
  const clamped = {
    x: Math.max(-hw, Math.min(hw, local.x)),
    y: Math.max(-hh, Math.min(hh, local.y)),
  };
  const inside = clamped.x === local.x && clamped.y === local.y;
  let depth;
  let normalLocal;
  let pointLocal;
  if (inside) {
    const dx = hw - Math.abs(local.x);
    const dy = hh - Math.abs(local.y);
    if (dx < dy) {
      normalLocal = { x: local.x >= 0 ? 1 : -1, y: 0 };
      depth = dx + circle.r;
      pointLocal = { x: normalLocal.x * hw, y: local.y };
    } else {
      normalLocal = { x: 0, y: local.y >= 0 ? 1 : -1 };
      depth = dy + circle.r;
      pointLocal = { x: local.x, y: normalLocal.y * hh };
    }
  } else {
    const delta = sub(local, clamped);
    const dist = length(delta);
    if (dist >= circle.r) return null;
    normalLocal = scale(delta, 1 / dist);
    depth = circle.r - dist;
    pointLocal = clamped;
  }
  return {
    point: bodyPoint(box, pointLocal),
    normal: rotate(normalLocal, box.angle),
    depth,
  };
}

function collideBoxes(a, b) {
  const cornersA = boxCorners(a);
  const cornersB = boxCorners(b);
  const axes = [...boxAxes(a), ...boxAxes(b)];
  let minOverlap = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const pa = project(cornersA, axis);
    const pb = project(cornersB, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxis = axis;
    }
  }
  const centreDelta = sub({ x: b.x, y: b.y }, { x: a.x, y: a.y });
  let normal = bestAxis;
  if (dot(normal, centreDelta) < 0) normal = scale(normal, -1);
  const pointA = supportPoint(cornersA, normal);
  const pointB = supportPoint(cornersB, scale(normal, -1));
  return {
    point: { x: (pointA.x + pointB.x) / 2, y: (pointA.y + pointB.y) / 2 },
    normal,
    depth: minOverlap,
  };
}

function solveContact(world, a, b, contact) {
  const { point, normal, depth } = contact;
  const ra = sub(point, { x: a.x, y: a.y });
  const rb = sub(point, { x: b.x, y: b.y });
  const va = bodyVelocityAt(a, point);
  const vb = bodyVelocityAt(b, point);
  const rv = sub(vb, va);
  const velAlong = dot(rv, normal);
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum === 0) return;
  // Positional correction: push the bodies apart so they stop sinking.
  const percent = 0.8;
  const slop = 0.5;
  const correction = scale(normal, (Math.max(depth - slop, 0) / invMassSum) * percent);
  a.x -= correction.x * a.invMass;
  a.y -= correction.y * a.invMass;
  b.x += correction.x * b.invMass;
  b.y += correction.y * b.invMass;
  if (velAlong > 0) return;
  const restitution = Math.min(a.restitution, b.restitution);
  let impulseMag = -(1 + restitution) * velAlong / invMassSum;
  // Angular part of the impulse, through the contact point.
  const raCross = cross(ra, normal);
  const rbCross = cross(rb, normal);
  const angular = a.invInertia * raCross * raCross + b.invInertia * rbCross * rbCross;
  impulseMag = -(1 + restitution) * velAlong / (invMassSum + angular);
  const impulse = scale(normal, impulseMag);
  applyImpulse(a, scale(impulse, -1), point);
  applyImpulse(b, impulse, point);
  if (-velAlong > 120) {
    world.impacts.push({ x: point.x, y: point.y, strength: Math.min(1, -velAlong / 900) });
  }
  // Friction: a tangent impulse, capped by Coulomb's law.
  const tangent = normalize({ x: -normal.y, y: normal.x });
  const vt = dot(rv, tangent);
  const mu = Math.sqrt(a.friction * b.friction);
  let frictionMag = -vt / (invMassSum + angular);
  const maxFriction = impulseMag * mu;
  frictionMag = Math.max(-maxFriction, Math.min(maxFriction, frictionMag));
  const frictionImpulse = scale(tangent, frictionMag);
  applyImpulse(a, scale(frictionImpulse, -1), point);
  applyImpulse(b, frictionImpulse, point);
}

function solveJoint(joint) {
  const { a, b } = joint;
  const pa = bodyPoint(a, { x: joint.ax, y: joint.ay });
  const pb = bodyPoint(b, { x: joint.bx, y: joint.by });
  const delta = sub(pb, pa);
  const dist = length(delta);
  if (dist === 0) return;
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum === 0) return;
  const error = (dist - joint.rest) / dist;
  const correction = scale(delta, error * 0.5);
  a.x += correction.x * (a.invMass / invMassSum);
  a.y += correction.y * (a.invMass / invMassSum);
  b.x -= correction.x * (b.invMass / invMassSum);
  b.y -= correction.y * (b.invMass / invMassSum);
}

/** Advance the world by `dt` seconds (call at a fixed 1/60). */
export function stepWorld(world, dt) {
  world.impacts = [];
  for (const body of world.bodies) {
    if (body.isStatic) continue;
    body.vy += world.gravity * dt;
    body.vx *= 0.999;
    body.vy *= 0.999;
    body.av *= 0.995;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.av * dt;
  }
  const bodies = world.bodies;
  const contacts = [];
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const a = bodies[i];
      const b = bodies[j];
      if (a.isStatic && b.isStatic) continue;
      // Cheap broad-phase: skip pairs far apart.
      const reach = (a.kind === 'circle' ? a.r : Math.hypot(a.w, a.h) / 2)
        + (b.kind === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2);
      if (Math.abs(a.x - b.x) > reach || Math.abs(a.y - b.y) > reach) continue;
      const contact = collide(a, b);
      if (contact) contacts.push([a, b, contact]);
    }
  }
  for (let iteration = 0; iteration < 8; iteration += 1) {
    for (const [a, b, contact] of contacts) solveContact(world, a, b, contact);
    for (const joint of world.joints) solveJoint(joint);
  }
}

/** A radial blast: pushes bodies away from (x, y) with the given power. */
export function explode(world, x, y, power, radius) {
  for (const body of world.bodies) {
    if (body.isStatic) continue;
    const delta = sub({ x: body.x, y: body.y }, { x, y });
    const dist = length(delta);
    if (dist > radius || dist === 0) continue;
    const falloff = 1 - dist / radius;
    const push = scale(normalize(delta), power * falloff);
    body.vx += push.x * body.invMass * 60;
    body.vy += push.y * body.invMass * 60 - 180 * falloff;
    body.av += (Math.random() - 0.5) * 6 * falloff;
  }
  world.impacts.push({ x, y, strength: 1 });
}

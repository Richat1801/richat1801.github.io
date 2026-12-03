// Tumbleworks screenshot scenes: each one plays the real rules forward
// from a fresh world for a fixed number of steps, so the frame is what a
// short game really looks like — and the same seed always gives the same
// frame. The game paints the staged world twice, then sets
// window.__shotReady for the screenshot driver.

import { stepWorld, createBody, addBody, explode } from './physics.js';
import { presetBridge, presetCart, presetDomino, presetTower } from './presets.js';
import { MATERIALS } from './materials.js';
import { burst, ring } from './particles.js';
import { createRandom } from './rng.js';

const STEP = 1 / 60;

function clearWorld(world) {
  world.bodies.length = 0;
  world.joints.length = 0;
  world.time = 0;
  world.impacts = [];
}

function runSteps(world, particles, seconds, onStep = null) {
  const count = Math.round(seconds / STEP);
  for (let i = 0; i < count; i += 1) {
    if (onStep) onStep(i, i * STEP);
    stepWorld(world, STEP);
    for (const impact of world.impacts) {
      if (impact.strength > 0.25) {
        burst(particles, impact.x, impact.y, { count: 6, speed: 120 });
        ring(particles, impact.x, impact.y);
      }
    }
  }
}

function dropBall(world, x, y, r, material) {
  const mat = MATERIALS[material];
  const ball = createBody({
    kind: 'circle', x, y, r,
    density: mat.density, restitution: mat.restitution, friction: mat.friction,
    material, color: mat.color, label: 'shot',
  });
  addBody(world, ball);
  return ball;
}

/**
 * Stage the named scene in `world` and return the screen to draw.
 * Names: cover, collapse, cart, build. Any other name stages the cover.
 */
export function stageShot(name, world, particles, seed) {
  const random = createRandom(seed);
  clearWorld(world);
  if (name === 'collapse') {
    presetTower(world);
    const steel = createBody({
      kind: 'circle', x: 220, y: 120, r: 26,
      density: MATERIALS.steel.density, restitution: 0.1, friction: 0.4,
      material: 'steel', color: MATERIALS.steel.color, label: 'shot',
    });
    addBody(world, steel);
    runSteps(world, particles, 2.6);
    return { screen: 'play' };
  }
  if (name === 'cart') {
    presetCart(world);
    const deck = world.bodies.find((b) => b.label === 'cart' && b.kind === 'box');
    if (deck) {
      deck.vx = 320;
      deck.vy = -60;
    }
    runSteps(world, particles, 1.3);
    return { screen: 'play' };
  }
  if (name === 'build') {
    presetDomino(world);
    const first = world.bodies.find((b) => b.label === 'domino' && b.kind === 'box');
    if (first) {
      first.angle = 0.5;
      first.av = 2.2;
    }
    runSteps(world, particles, 1.2, (i) => {
      if (i === 40) explode(world, 120, 430, 500, 220);
    });
    return { screen: 'play' };
  }
  presetBridge(world);
  runSteps(world, particles, 2.0, (i, t) => {
    if (i === 30) dropBall(world, 620 + random() * 40, 300, 22, 'rubber');
    if (i === 70) dropBall(world, 700, 260, 20, 'steel');
  });
  return { screen: 'play' };
}

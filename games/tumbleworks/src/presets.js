// Tumbleworks presets: scripted starting scenes, built from the same
// pieces the player spawns. Each one sets up a world the player can
// finish, break, or rebuild — and the screenshots stage from them.

import { addBody, addJoint, createBody, createJoint } from './physics.js';
import { MATERIALS } from './materials.js';

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 800;
export const FLOOR_TOP = 760;
export const GAP_LEFT = 420;
export const GAP_RIGHT = 860;
export const FLAG_LINE_Y = 240;
export const FINISH_X = 1180;

function staticBox(world, x, y, w, h, angle = 0) {
  const body = createBody({
    kind: 'box', x, y, w, h, angle,
    density: 1, restitution: 0.1, friction: 0.8,
    material: 'stone', color: '#5b5348', isStatic: true, label: 'ground',
  });
  addBody(world, body);
  return body;
}

function piece(world, kind, material, x, y, size, angle = 0, label = '') {
  const mat = MATERIALS[material];
  const body = createBody({
    kind, x, y, angle,
    r: kind === 'circle' ? size : 0,
    w: kind === 'box' ? size.w : 0,
    h: kind === 'box' ? size.h : 0,
    density: mat.density,
    restitution: mat.restitution,
    friction: mat.friction,
    material,
    color: mat.color,
    label,
  });
  addBody(world, body);
  return body;
}

function pin(world, a, b, ax, ay, bx, by) {
  addJoint(world, createJoint(a, b, ax, ay, bx, by));
}

/** The ground every scene stands on: floor, two cliffs with a gap, a ramp. */
export function buildGround(world) {
  staticBox(world, WORLD_WIDTH / 2, FLOOR_TOP + 20, WORLD_WIDTH, 40);
  staticBox(world, GAP_LEFT / 2, 700, GAP_LEFT, 120);
  staticBox(world, (GAP_RIGHT + WORLD_WIDTH) / 2, 700, WORLD_WIDTH - GAP_RIGHT, 120);
  staticBox(world, 1060, 700, 260, 30, -0.42);
  // A shallow pit floor under the gap: pieces that fall in land here,
  // visible and recoverable, instead of falling out of the world.
  staticBox(world, 640, 786, 440, 16);
  staticBox(world, -20, WORLD_HEIGHT / 2, 40, WORLD_HEIGHT);
  staticBox(world, WORLD_WIDTH + 20, WORLD_HEIGHT / 2, 40, WORLD_HEIGHT);
}

/** Bridge the gap: a half-built plank chain and three steel balls to carry. */
export function presetBridge(world) {
  buildGround(world);
  const anchor = staticBox(world, GAP_LEFT - 6, 636, 12, 12);
  let previous = anchor;
  let prevX = GAP_LEFT - 6;
  for (let i = 0; i < 3; i += 1) {
    const plank = piece(world, 'box', 'wood', prevX + 55, 636, { w: 110, h: 16 }, 0, 'bridge');
    pin(world, previous, plank, i === 0 ? 0 : 55, 0, -55, 0);
    previous = plank;
    prevX += 110;
  }
  for (let i = 0; i < 3; i += 1) {
    piece(world, 'circle', 'steel', 120 + i * 52, 600, 20, 0, 'cargo');
  }
  piece(world, 'circle', 'rubber', 300, 560, 22, 0, 'wrecker');
  return { name: 'Bridge the Gap', hint: 'Pin planks across the canyon, then roll the steel balls over.' };
}

/** Tower high: a starter stack and loose pieces, flag line at y=240. */
export function presetTower(world) {
  buildGround(world);
  const baseX = 220;
  for (let row = 0; row < 3; row += 1) {
    const count = 3 - row;
    for (let i = 0; i < count; i += 1) {
      piece(world, 'box', 'wood', baseX + (i - (count - 1) / 2) * 92, 740 - row * 34, { w: 88, h: 30 }, 0, 'tower');
    }
  }
  piece(world, 'box', 'steel', 420, 730, { w: 120, h: 16 }, 0, 'tower');
  piece(world, 'circle', 'rubber', 480, 700, 20, 0, 'tower');
  piece(world, 'box', 'ice', 540, 720, { w: 40, h: 40 }, 0, 'tower');
  piece(world, 'circle', 'balloon', 620, 640, 24, 0, 'tower');
  return { name: 'Tower High', hint: 'Stack pieces until one reaches the flag line.' };
}

/** Cart run: a plank cart with two pinned wheels at the top of the ramp. */
export function presetCart(world) {
  buildGround(world);
  const deck = piece(world, 'box', 'wood', 1000, 620, { w: 150, h: 16 }, -0.42, 'cart');
  const wheelA = piece(world, 'circle', 'rubber', 950, 660, 26, 0, 'cart');
  const wheelB = piece(world, 'circle', 'rubber', 1050, 640, 26, 0, 'cart');
  pin(world, deck, wheelA, -55, 0, 0, 0);
  pin(world, deck, wheelB, 55, 0, 0, 0);
  piece(world, 'circle', 'rubber', 900, 560, 20, 0, 'cart');
  piece(world, 'box', 'wood', 760, 700, { w: 100, h: 16 }, 0.3, 'cart');
  return { name: 'Cart Run', hint: 'Give the cart a push — roll it past the finish flag.' };
}

/** Domino run: a row of standing planks and a ball on a ledge above them. */
export function presetDomino(world) {
  buildGround(world);
  for (let i = 0; i < 9; i += 1) {
    piece(world, 'box', 'wood', 180 + i * 62, 700, { w: 16, h: 90 }, 0, 'domino');
  }
  piece(world, 'box', 'wood', 760, 700, { w: 110, h: 16 }, 0, 'domino');
  piece(world, 'box', 'stone', 830, 700, { w: 44, h: 44 }, 0, 'domino');
  const ledge = staticBox(world, 120, 480, 130, 14);
  piece(world, 'circle', 'rubber', 120, 440, 22, 0, 'domino');
  void ledge;
  return { name: 'Domino Run', hint: 'Tip the first domino — or drop the ball and watch the chain fall.' };
}

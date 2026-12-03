// Tumbleworks challenges: goals beyond free play. Each one watches the
// world every frame and reports progress 0..1 plus when it is done.

import { FINISH_X, FLAG_LINE_Y, GAP_LEFT, GAP_RIGHT } from './presets.js';

function bodyTop(body) {
  if (body.kind === 'circle') return body.y - body.r;
  return body.y - Math.hypot(body.w, body.h) / 2;
}

function bodySpeed(body) {
  return Math.hypot(body.vx, body.vy);
}

export const CHALLENGES = [
  {
    id: 'bridge',
    title: 'Bridge the Gap',
    hint: 'Hold all 3 steel balls over the canyon, still, for 5 seconds.',
    progress(world) {
      const balls = world.bodies.filter((b) => b.label === 'cargo' && !b.isStatic);
      if (balls.length === 0) return 0;
      let held = 0;
      for (const ball of balls) {
        if (ball.x > GAP_LEFT && ball.x < GAP_RIGHT && ball.y < 660 && bodySpeed(ball) < 40) held += 1;
      }
      return held / balls.length;
    },
  },
  {
    id: 'tower',
    title: 'Tower High',
    hint: 'Get any piece above the flag line and keep it there for 2 seconds.',
    progress(world) {
      let best = 0;
      for (const body of world.bodies) {
        if (body.isStatic || body.label === 'ground') continue;
        const above = Math.max(0, (760 - bodyTop(body)) / (760 - FLAG_LINE_Y));
        if (above > best) best = above;
      }
      return Math.min(1, best);
    },
  },
  {
    id: 'cart',
    title: 'Cart Run',
    hint: 'Roll the cart past the finish flag on the right.',
    progress(world) {
      let best = 0;
      for (const body of world.bodies) {
        if (body.label !== 'cart' || body.isStatic) continue;
        best = Math.max(best, Math.min(1, body.x / FINISH_X));
      }
      return best;
    },
  },
];

/** Evaluate every challenge against the world; returns [{id, progress, done}]. */
export function evaluateChallenges(world, state) {
  return CHALLENGES.map((challenge) => {
    const progress = challenge.progress(world);
    const entry = state[challenge.id] ?? { hold: 0, done: false };
    const holdNeeded = challenge.id === 'bridge' ? 5 : challenge.id === 'tower' ? 2 : 0;
    if (!entry.done && progress >= 1) {
      entry.hold += 1 / 60;
      if (entry.hold >= holdNeeded) entry.done = true;
    } else if (progress < 1) {
      entry.hold = 0;
    }
    state[challenge.id] = entry;
    return { id: challenge.id, title: challenge.title, hint: challenge.hint, progress, done: entry.done };
  });
}

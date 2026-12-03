// The screenshot scenes behind ?shot=title|combat|treasure|victory. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (steer toward the nearest enemy, keep the wind abeam, fire when the guns bear, dig when an
// X is close), so the frame is what a short game really looks like and the same seed always
// gives the same frame.

import { STEP, WORLD } from './config.js';
import { EVENT_OVER, EVENT_VICTORY } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY } from './render.js';

const TITLE_SECONDS = 6;
const COMBAT_SECONDS = 16;
const TREASURE_SECONDS = 40;
const VICTORY_SECONDS = 60;
const SAMPLE = 1 / 30;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/**
 * The autopilot's helm: turn toward `targetAngle`, keep the sails full when the wind is
 * abeam, and reef when running before it. Returns { steer, sailTrim }.
 */
function helm(state, targetAngle) {
  const player = state.player;
  const diff = angleDiff(targetAngle, player.angle);
  const steer = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
  const toWind = Math.abs(angleDiff(player.angle, state.wind.angle + Math.PI));
  const sailTrim = toWind > 1.2 && player.sail < 1 ? 1 : toWind < 0.9 && player.sail > 0.5 ? -1 : 0;
  return { steer, sailTrim };
}

/** The nearest enemy that is still afloat, or null when the sea is clear. */
function nearestEnemy(state) {
  let best = null;
  let bestDist = Infinity;
  for (const enemy of state.enemies) {
    if (enemy.sinkTime > 0) continue;
    const d = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = enemy;
    }
  }
  return best;
}

/** One autopilot step for the combat and treasure scenes. */
function combatInput(state) {
  const player = state.player;
  const enemy = nearestEnemy(state);
  const treasure = state.treasures.find((t) => !t.dug);
  let targetAngle = player.angle;
  let aimAngle = player.angle;
  let fire = false;
  let dig = false;
  if (enemy) {
    const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    const toEnemy = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    // Close to cannon range, then hold a broadside: sail across the enemy's bow.
    targetAngle = d > 420 ? toEnemy : toEnemy + Math.PI / 2.6;
    aimAngle = toEnemy;
    fire = d < 460 && player.reload <= 0 && player.powder >= 2;
  } else if (treasure) {
    const toTreasure = Math.atan2(treasure.y - player.y, treasure.x - player.x);
    targetAngle = toTreasure;
    aimAngle = toTreasure;
    const d = Math.hypot(treasure.x - player.x, treasure.y - player.y);
    dig = d < 110;
  }
  const { steer, sailTrim } = helm(state, targetAngle);
  return { steer, sailTrim, aimAngle, fire, dig };
}

/**
 * Set `world` to the named scene (title, combat, treasure or victory) and return the screen
 * to draw over it and the best gold to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'combat' && name !== 'treasure' && name !== 'victory') {
    // Title over a living sea, beached beside Skullcap Isle so palms show at the frame's edge.
    state.player.x = 950;
    state.player.y = 850;
    state.player.angle = Math.atan2(560 - 850, 620 - 950);
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { steer: 0, sailTrim: 0, aimAngle: -Math.PI / 2, fire: false, dig: false }, false);
    }
    return { screen: SCREEN_TITLE, best: 0, aimAngle: -Math.PI / 2 };
  }

  // The combat and treasure scenes sail the real game; the victory scene first digs a chest
  // and sinks a wave, then lets the victory screen stand.
  const limit = name === 'victory' ? VICTORY_SECONDS : name === 'treasure' ? TREASURE_SECONDS : COMBAT_SECONDS;
  let aimAngle = -Math.PI / 2;
  let over = false;
  let dugAt = -1;
  if (name === 'treasure') {
    // Start beached beside the first X, so the dig — not a long sail — is the frame.
    const first = state.treasures[0];
    state.player.x = first.x + 70;
    state.player.y = first.y + 30;
    state.player.angle = Math.atan2(first.y - state.player.y, first.x - state.player.x);
  }
  if (name === 'victory') {
    // A charmed run: no hull damage, and one chest away from the victory haul.
    state.player.invulnerable = 9999;
    state.player.gold = 450;
  }
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = combatInput(state);
    aimAngle = input.aimAngle;
    const events = world.step(STEP, input, true);
    if (events & EVENT_OVER) {
      over = true;
      break;
    }
    if (events & EVENT_VICTORY) break;
    // In the treasure scene, once the first chest is dug, sail on just long enough for the
    // gold sparkles and the open chest to show, then stop — before the raiders sink the ship.
    if (name === 'treasure' && state.treasures[0].dug) {
      if (dugAt < 0) dugAt = i;
      else if (i - dugAt > 150) break;
    }
  }
  if (name === 'victory' && !state.victory && !over) {
    // A hurried captain still wins: grant the haul so the victory screen is the frame.
    state.player.gold = 650;
    state.victory = true;
  }
  const screen = over ? SCREEN_OVER : state.victory ? SCREEN_VICTORY : SCREEN_PLAY;
  return { screen, best: state.player.gold, aimAngle };
}

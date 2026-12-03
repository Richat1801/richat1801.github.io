// Staged screenshot scenes — one clear job: play the real rules forward
// from a fresh match for a fixed number of steps, so each screenshot is what
// a real game looks like — and the same seed always gives the same frame.
import { ARENA } from './config.js';
import { cpuInput, createCpuMemory, createMatch, PHASES, startMatch, stepMatch } from './combat.js';
import { createFighter, STATES } from './fighter.js';
import { createParticles, stepParticles } from './particles.js';

const STEP = 1 / 60;

function freshWorld(seed) {
  const match = createMatch();
  const p1 = createFighter('kira', 1, 420);
  const p2 = createFighter('sena', -1, 860);
  const particles = createParticles();
  startMatch(match, p1, p2, false);
  match.phase = PHASES.FIGHT;
  match.phaseTime = 0;
  return { match, p1, p2, particles, seed };
}

function runSteps(world, seconds, drive) {
  const { match, p1, p2, particles } = world;
  const mem1 = createCpuMemory();
  const mem2 = createCpuMemory();
  const count = Math.round(seconds / STEP);
  for (let i = 0; i < count; i++) {
    const t = i * STEP;
    const in1 = drive ? drive(t, p1, p2, mem1) : cpuInput(p1, p2, STEP, mem1);
    const in2 = drive ? drive(t, p2, p1, mem2) : cpuInput(p2, p1, STEP, mem2);
    stepMatch(match, p1, p2, in1, in2, STEP, particles, { jab() {}, heavy() {}, block() {}, jump() {}, special() {}, ko() {}, bell() {}, round() {} });
    stepParticles(particles, STEP);
    if (match.phase !== PHASES.FIGHT) break;
  }
  return world;
}

// Scripted drives: deterministic inputs per scene.
function driveCover(t, me, foe) {
  // Kira walks in and lands a jab as Sena blocks late.
  const input = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (me.id === 'kira') {
    if (t < 1.1) input.right = true;
    else if (t < 1.2) input.jab = true;
    else if (t < 1.5) input.heavy = true;
  } else {
    if (t > 0.9 && t < 1.8) input.block = true;
    if (t > 1.8) input.left = true;
  }
  return input;
}

function driveClash(t, me, foe) {
  // Both throw specials; projectiles cross mid-screen.
  const input = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (t < 0.4) { if (me.id === 'kira') input.right = true; else input.left = true; }
  if (t >= 0.4 && t < 0.5) input.special = true;
  if (t >= 0.9 && t < 1.0) input.jab = true;
  return input;
}

function driveSpecial(t, me, foe) {
  // Kira fires from range while Sena jumps clean over the fireball.
  const input = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (me.id === 'kira') {
    if (t < 0.2) input.special = true;
  } else {
    if (t < 0.4) input.left = true;
    else if (t >= 0.4 && t < 0.5) input.jump = true;
  }
  return input;
}

function driveKo(t, me, foe) {
  // Kira finishes Sena with a heavy; Sena is already hurt.
  const input = { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (me.id === 'kira') {
    if (t < 1.0) input.right = true;
    else if (t < 1.1) input.heavy = true;
  }
  return input;
}

/**
 * Stage the named scene and return the world to draw.
 * Names: cover, clash, ko, special. Any other name stages the cover.
 */
export function stageShot(name, seed) {
  const world = freshWorld(seed);
  const { match, p1, p2 } = world;
  if (name === 'clash') {
    p1.meter = 100; p2.meter = 100;
    runSteps(world, 0.75, driveClash);
  } else if (name === 'ko') {
    p2.hp = 12;
    p1.roundsWon = 1;
    match.round = 2;
    runSteps(world, 1.4, driveKo);
    // Force the KO frame if the scripted heavy missed: finish it by hand.
    if (match.phase === PHASES.FIGHT && p2.hp > 0) {
      p2.hp = 0;
      p2.state = STATES.KO;
      p2.stateTime = 0;
      match.phase = PHASES.ROUND_END;
      match.phaseTime = 0.4;
      match.banner = 'K.O.!';
      match.bannerSub = 'KIRA takes round 2';
      match.winner = p1;
      p1.roundsWon = 2;
      p1.state = STATES.WIN;
    }
  } else if (name === 'special') {
    p1.meter = 100; p2.meter = 100;
    runSteps(world, 0.8, driveSpecial);
  } else {
    runSteps(world, 1.25, driveCover);
  }
  return world;
}

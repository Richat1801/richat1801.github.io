// Tumbleworks boot and loop: screens, toolbar wiring, the fixed-step
// loop, drag spring, spawning, challenges, score and sound.
// ?seed=N fixes the random seed. ?shot=cover|collapse|cart|build (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { createWorld, stepWorld, createBody, addBody, removeBody, addJoint, createJoint, explode, bodyPoint } from './physics.js';
import { MATERIALS, SPAWN_PIECES } from './materials.js';
import { presetBridge, presetCart, presetDomino, presetTower, WORLD_WIDTH, WORLD_HEIGHT } from './presets.js';
import { CHALLENGES, evaluateChallenges } from './challenges.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createParticles, burst, ring, floatText, stepParticles } from './particles.js';
import { createSound, playThud, playPop, playClick, playChime } from './sound.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_BODIES = 140;
const PRESETS = { bridge: presetBridge, tower: presetTower, cart: presetCart, domino: presetDomino };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const toolbar = document.getElementById('toolbar');
const challengeList = document.getElementById('challenges');
const scoreLine = document.getElementById('score');
const titleScreen = document.getElementById('title');
const pauseScreen = document.getElementById('paused');

const world = createWorld({ gravity: 980 });
const particles = createParticles();
const sound = createSound();
const renderer = createRenderer(canvas);

let screen = 'title';
let paused = false;
let tool = 'drag';
let piecesPlaced = 0;
let challengeState = {};
let challengeResults = [];
let shake = 0;
let lastThudAt = 0;
let currentPreset = 'bridge';

function announce(message) {
  status.textContent = message;
}

function loadPreset(name) {
  world.bodies.length = 0;
  world.joints.length = 0;
  world.time = 0;
  challengeState = {};
  currentPreset = name;
  const preset = PRESETS[name] ?? presetBridge;
  const info = preset(world);
  announce(`${info.name}. ${info.hint}`);
  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.classList.toggle('active', button.dataset.preset === name);
  });
}

function pickBody(x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const body of world.bodies) {
    if (body.isStatic) continue;
    const dx = body.x - x;
    const dy = body.y - y;
    const reach = body.kind === 'circle' ? body.r : Math.hypot(body.w, body.h) / 2;
    const dist = Math.hypot(dx, dy);
    if (dist < reach + 6 && dist < bestDist) {
      best = body;
      bestDist = dist;
    }
  }
  return best;
}

function spawnPiece(pieceId, x, y, angle) {
  const piece = SPAWN_PIECES.find((p) => p.id === pieceId);
  if (!piece) return;
  const mat = MATERIALS[piece.material];
  const dynamic = world.bodies.filter((b) => !b.isStatic);
  if (dynamic.length >= MAX_BODIES) {
    const oldest = dynamic[0];
    removeBody(world, oldest);
  }
  const body = createBody({
    kind: piece.kind, x, y, angle,
    r: piece.kind === 'circle' ? piece.r : 0,
    w: piece.kind === 'box' ? piece.w : 0,
    h: piece.kind === 'box' ? piece.h : 0,
    density: mat.density, restitution: mat.restitution, friction: mat.friction,
    material: piece.material, color: mat.color, label: 'player',
  });
  addBody(world, body);
  piecesPlaced += 1;
  playPop(sound);
  burst(particles, x, y, { count: 5, speed: 80, color: mat.color });
  updateScore();
}

function applyDragSpring(dt) {
  const spring = input.dragSpring;
  if (!spring) return;
  const anchor = bodyPoint(spring.body, spring.local);
  const dx = spring.target.x - anchor.x;
  const dy = spring.target.y - anchor.y;
  const body = spring.body;
  body.vx += (dx * 28 - body.vx * 6) * dt;
  body.vy += (dy * 28 - body.vy * 6) * dt;
}

function updateScore() {
  const done = challengeResults.filter((c) => c.done).length;
  const bestTop = Math.min(...world.bodies.filter((b) => !b.isStatic).map((b) => b.y - (b.kind === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2)), 760);
  const height = Math.max(0, Math.round(760 - bestTop));
  scoreLine.textContent = `Pieces placed: ${piecesPlaced} · Challenges: ${done}/3 · Best height: ${height} px`;
}

function renderChallenges() {
  challengeList.innerHTML = '';
  for (const result of challengeResults) {
    const item = document.createElement('div');
    item.className = `challenge${result.done ? ' done' : ''}`;
    const bar = Math.round(result.progress * 100);
    item.innerHTML = `<strong>${result.done ? '★ ' : ''}${result.title}</strong><span>${result.hint}</span><div class="bar"><i style="width:${bar}%"></i></div>`;
    challengeList.appendChild(item);
  }
}

function setTool(next) {
  tool = next;
  input.resetPin();
  document.querySelectorAll('[data-tool]').forEach((button) => {
    button.classList.toggle('active', button.dataset.tool === next);
  });
  const label = next.startsWith('spawn:') ? SPAWN_PIECES.find((p) => p.id === next.slice(6))?.label : next;
  announce(`Tool: ${label}.`);
  playClick(sound);
}

function togglePause() {
  if (screen !== 'play') return;
  paused = !paused;
  pauseScreen.hidden = !paused;
  announce(paused ? 'Paused.' : 'Playing.');
}

function toggleGravity() {
  world.gravity = world.gravity > 0 ? -980 : 980;
  floatText(particles, WORLD_WIDTH / 2, 200, world.gravity > 0 ? 'Gravity: down' : 'Gravity: UP!', '#1971c2');
  announce(world.gravity > 0 ? 'Gravity pulls down.' : 'Gravity pulls up!');
}

function clearWorld() {
  for (const body of [...world.bodies]) {
    if (!body.isStatic) removeBody(world, body);
  }
  challengeState = {};
  announce('Cleared. The ground stays; build again.');
}

function quake() {
  for (const body of world.bodies) {
    if (body.isStatic) continue;
    body.vx += (Math.random() - 0.5) * 500;
    body.vy -= Math.random() * 260;
    body.av += (Math.random() - 0.5) * 6;
  }
  shake = 14;
  announce('Quake!');
}

const input = createInput(canvas, {
  tool: () => tool,
  pieceId: (index) => SPAWN_PIECES[index]?.id ?? 'plank',
  pickBody,
  spawn: spawnPiece,
  erase: (body) => {
    removeBody(world, body);
    playPop(sound);
    updateScore();
  },
  pin: (a, b, localA, localB) => {
    addJoint(world, createJoint(a, b, localA.x, localA.y, localB.x, localB.y));
    playClick(sound);
    floatText(particles, (a.x + b.x) / 2, (a.y + b.y) / 2, 'Pinned!', '#37b24d');
    announce('Pinned together.');
  },
  explode: (x, y) => {
    explode(world, x, y, 900, 260);
    burst(particles, x, y, { count: 26, speed: 320, color: '#ff922b' });
    ring(particles, x, y);
    shake = 16;
    playThud(sound, 1);
  },
  togglePause,
  toggleGravity,
  clearWorld,
  quake,
  setTool,
  announce,
});

toolbar.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.tool) setTool(button.dataset.tool);
  if (button.dataset.preset) {
    loadPreset(button.dataset.preset);
    playClick(sound);
  }
  if (button.dataset.action === 'pause') togglePause();
  if (button.dataset.action === 'gravity') toggleGravity();
  if (button.dataset.action === 'quake') quake();
  if (button.dataset.action === 'clear') clearWorld();
});

document.getElementById('play').addEventListener('click', () => {
  titleScreen.hidden = true;
  screen = 'play';
  announce('Playing. Drag pieces, build, then break it.');
  playClick(sound);
});

document.querySelectorAll('[data-preset-start]').forEach((button) => {
  button.addEventListener('click', () => {
    loadPreset(button.dataset.presetStart);
    titleScreen.hidden = true;
    screen = 'play';
    playClick(sound);
  });
});

function frame(now) {
  requestAnimationFrame(frame);
  if (screen !== 'play' || paused) {
    renderer.draw({ world, particles, ghost: null, drag: null, shake: 0, challenges: challengeResults });
    return;
  }
  const dt = STEP;
  applyDragSpring(dt);
  stepWorld(world, dt);
  world.time += dt;
  stepParticles(particles, dt);
  shake = Math.max(0, shake - 0.6);
  for (const impact of world.impacts) {
    if (impact.strength > 0.3) {
      burst(particles, impact.x, impact.y, { count: 8, speed: 140 });
      if (impact.strength > 0.6) shake = Math.max(shake, impact.strength * 8);
      if (now - lastThudAt > 90) {
        playThud(sound, impact.strength);
        lastThudAt = now;
      }
    }
  }
  const before = challengeResults.map((c) => c.done);
  challengeResults = evaluateChallenges(world, challengeState);
  challengeResults.forEach((result, i) => {
    if (result.done && !before[i]) {
      playChime(sound);
      floatText(particles, WORLD_WIDTH / 2, 240, `★ ${result.title} complete!`, '#37b24d');
      announce(`${result.title} complete!`);
    }
  });
  renderChallenges();
  updateScore();
  const ghost = tool.startsWith('spawn:')
    ? (() => {
      const piece = SPAWN_PIECES.find((p) => p.id === tool.slice(6));
      return piece ? { kind: piece.kind, x: input.mouse.x, y: input.mouse.y, angle: input.ghostAngle, r: piece.r ?? 0, w: piece.w ?? 0, h: piece.h ?? 0, color: MATERIALS[piece.material].color } : null;
    })()
    : null;
  const spring = input.dragSpring;
  renderer.draw({
    world,
    particles,
    ghost,
    drag: spring ? { from: bodyPoint(spring.body, spring.local), to: spring.target } : null,
    shake,
    challenges: challengeResults,
  });
}

function runShot(name) {
  titleScreen.hidden = true;
  screen = 'play';
  const presetForShot = { cover: 'bridge', collapse: 'tower', cart: 'cart', build: 'domino' }[name] ?? 'bridge';
  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.classList.toggle('active', button.dataset.preset === presetForShot);
  });
  const scene = stageShot(name, world, particles, seed);
  challengeResults = evaluateChallenges(world, challengeState);
  renderChallenges();
  updateScore();
  let painted = 0;
  function paint() {
    renderer.draw({ world, particles, ghost: null, drag: null, shake: 0, challenges: challengeResults });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  void scene;
  requestAnimationFrame(paint);
}

loadPreset('bridge');
challengeResults = evaluateChallenges(world, challengeState);
renderChallenges();
updateScore();
if (shot) runShot(shot);
else requestAnimationFrame(frame);

// Game loop and screens — one clear job: own the canvas, the frame loop,
// the title / how-to / fight / match-end screens, and the ?shot= staging
// mode the screenshot driver uses.
import { ARENA } from './config.js';
import { cpuInput, createCpuMemory, createMatch, PHASES, startMatch, stepMatch } from './combat.js';
import { createFighter, STATES } from './fighter.js';
import { endFrame, installInput, readAnyKey, readPlayer, takeClick } from './input.js';
import { createParticles, spawnEmber, stepParticles } from './particles.js';
import { drawGame, drawHowTo, drawTitle } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, sfx, startMusic, toggleMute } from './audio.js';
import { installTouch } from './touch.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

const match = createMatch();
const p1 = createFighter('kira', 1, 420);
const p2 = createFighter('sena', -1, 860);
const particles = createParticles();
const cpuMem = createCpuMemory();

let screen = 'title'; // title | howto | fight
let time = 0;
let emberAcc = 0;

installInput(canvas);
installTouch();

function titleButtons() {
  return [
    { label: '2p', x: 390, y: 298, w: 500, h: 56 },
    { label: 'cpu', x: 390, y: 378, w: 500, h: 56 },
    { label: 'howto', x: 390, y: 458, w: 500, h: 56 },
  ];
}

function handleTitleInput() {
  const click = takeClick();
  if (click) {
    ensureAudio();
    for (const b of titleButtons()) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        if (b.label === '2p') { startMatch(match, p1, p2, false); screen = 'fight'; sfx.bell(); }
        if (b.label === 'cpu') { startMatch(match, p1, p2, true); screen = 'fight'; sfx.bell(); }
        if (b.label === 'howto') screen = 'howto';
        return;
      }
    }
  }
  // Keyboard: Enter starts 2P, C starts vs CPU, H opens how-to.
  if (readAnyKey()) {
    ensureAudio();
    startMusic();
  }
  // Keyboard: Enter starts 2P, C starts vs CPU, H opens how-to.
  if (window.__keyDown === 'Enter') { startMatch(match, p1, p2, false); screen = 'fight'; sfx.bell(); }
  else if (window.__keyDown === 'KeyC') { startMatch(match, p1, p2, true); screen = 'fight'; sfx.bell(); }
  else if (window.__keyDown === 'KeyH') { screen = 'howto'; }
  window.__keyDown = null;
}

window.addEventListener('keydown', (e) => {
  window.__keyDown = e.code;
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'Escape' && screen !== 'title') {
    screen = 'title';
    match.phase = PHASES.TITLE;
  }
});

function frame(now) {
  const dt = Math.min(0.05, 1 / 60);
  document.body.classList.toggle('in-fight', screen === 'fight');
  time += dt;
  emberAcc += dt;
  if (emberAcc > 0.4) {
    emberAcc = 0;
    spawnEmber(particles, 100 + Math.random() * 1080, ARENA.groundY + 60, Math.random() < 0.5 ? '#ff8c1a' : '#9fd8ff');
  }

  if (screen === 'title') {
    handleTitleInput();
    // Idle fighters spar gently behind the title.
    p1.state = STATES.IDLE; p2.state = STATES.IDLE;
    p1.x = 420; p2.x = 860; p1.y = ARENA.groundY; p2.y = ARENA.groundY;
    p1.facing = 1; p2.facing = -1;
    drawTitle(ctx, time, p1, p2);
  } else if (screen === 'howto') {
    drawHowTo(ctx);
    const click = takeClick();
    if (click || readAnyKey()) screen = 'title';
  } else {
    const in1 = readPlayer('p1');
    const in2 = match.vsCpu ? cpuInput(p2, p1, dt, cpuMem) : readPlayer('p2');
    stepMatch(match, p1, p2, in1, in2, dt, particles, sfx);
    stepParticles(particles, dt);
    drawGame(ctx, match, p1, p2, particles, time);
    if (match.phase === PHASES.MATCH_END && readAnyKey()) {
      startMatch(match, p1, p2, match.vsCpu);
    }
  }
  endFrame();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Staged screenshot mode: render one deterministic frame and stop.
  const world = stageShot(shotName, shotSeed);
  drawGame(ctx, world.match, world.p1, world.p2, world.particles, 1.0);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

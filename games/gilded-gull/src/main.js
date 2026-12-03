// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, play, paused, game over and victory.
//
// ?seed=N fixes the sea. ?shot=title|combat|treasure|victory (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_TREASURE, EVENT_VICTORY } from './world.js';
import { ACTION_CONFIRM, ACTION_MUSIC, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best haul then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, scene.aimAngle);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let aimAngle = -Math.PI / 2;
  // The E key digs while held: tracked here, since the one-shot queue cannot hold a key.
  let digHeld = false;
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyE') digHeld = true;
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'KeyE') digHeld = false;
  });
  window.addEventListener('blur', () => {
    digHeld = false;
  });

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    aimAngle = -Math.PI / 2;
    screen = SCREEN_PLAY;
    announce('Playing. Sail, fight, and dig for treasure.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.player.gold > best) {
      best = world.state.player.gold;
      saveBest(best);
    }
    announce(`Game over. ${world.state.player.gold} gold. Best ${best}.`);
  }

  function winGame() {
    screen = SCREEN_VICTORY;
    if (world.state.player.gold > best) {
      best = world.state.player.gold;
      saveBest(best);
    }
    audio.victory();
    announce(`Victory! ${world.state.player.gold} gold. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUSIC) {
      const on = audio.toggleMusic();
      announce(on ? 'Shanty on.' : 'Shanty off.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_VICTORY)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen sails over a living sea: the world drifts, nobody fires, nobody digs.
      world.step(STEP, { steer: 0, sailTrim: 0, aimAngle: -Math.PI / 2, fire: false, dig: false }, false);
      return;
    }
    // Aim the cannons at the mouse: canvas pixels back to world coordinates. The camera
    // centres on the player, clamped to the chart's edges, as the renderer does.
    const mouse = input.mouse();
    const rect = canvas.getBoundingClientRect();
    const logicalX = (mouse.x / rect.width) * 1280;
    const logicalY = (mouse.y / rect.height) * 800;
    const camX = Math.max(0, Math.min(3600 - 1280, world.state.player.x - 640));
    const camY = Math.max(0, Math.min(2600 - 800, world.state.player.y - 400));
    aimAngle = Math.atan2(logicalY + camY - world.state.player.y, logicalX + camX - world.state.player.x);
    const events = world.step(STEP, {
      steer: input.steer(),
      sailTrim: input.sailTrim(),
      aimAngle,
      fire: input.mouseDown,
      dig: digHeld,
    });
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_VICTORY) winGame();
    else if (events & EVENT_TREASURE) {
      audio.coin();
      announce(`Treasure! ${world.state.player.gold} gold.`);
    } else if (events & EVENT_HIT) {
      audio.hit();
      announce(`Hit! Hull ${world.state.player.hull}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, aimAngle);
  }

  // Leaving the tab pauses a running game rather than letting raiders fire unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('The Gilded Gull. Press Space or click to set sail.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

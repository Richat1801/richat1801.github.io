// Keyboard input — one clear job: turn raw key events into per-player
// held/pressed action sets, plus mouse clicks for the title-screen buttons.
import { CONTROLS } from './config.js';

const held = new Set();
const pressed = new Set();
let clickAt = null;

export function installInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    clickAt = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
}

function mapFor(player) {
  return CONTROLS[player];
}

export function readPlayer(player) {
  const map = mapFor(player);
  const has = (list) => list.some((code) => held.has(code));
  const hit = (list) => list.some((code) => pressed.has(code));
  return {
    left: has(map.left),
    right: has(map.right),
    jump: hit(map.jump),
    block: has(map.block),
    jab: hit(map.jab),
    heavy: hit(map.heavy),
    special: hit(map.special),
    dash: hit(map.dash),
  };
}

export function readAnyKey() {
  return pressed.size > 0;
}

export function takeClick() {
  const c = clickAt;
  clickAt = null;
  return c;
}

export function endFrame() {
  pressed.clear();
}

/** Touch controls feed the same held/pressed sets as the keyboard. */
export function virtualDown(code) {
  if (!held.has(code)) pressed.add(code);
  held.add(code);
}

export function virtualUp(code) {
  held.delete(code);
}

// Touch controls — a virtual analog stick (bottom-left) and arcade buttons
// (bottom-right), shown only on touch devices while a fight is running.
// Everything feeds the keyboard's held/pressed sets via virtualDown/virtualUp,
// so the game itself never knows the difference. Player 1 only: on a phone
// you fight the CPU.
import { virtualDown, virtualUp } from './input.js';

const STICK_KEYS = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS' };

export function installTouch() {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return;
  document.body.classList.add('touch');

  // --- Arcade buttons: hold-to-press, one per P1 action. ---
  document.querySelectorAll('[data-vkey]').forEach((btn) => {
    const code = btn.getAttribute('data-vkey');
    const down = (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch { /* synthetic or already-released pointer */ }
      btn.classList.add('on');
      virtualDown(code);
    };
    const up = () => {
      btn.classList.remove('on');
      virtualUp(code);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // --- Analog stick: drag the knob; horizontal walks, up jumps, down blocks. ---
  const zone = document.getElementById('stick-zone');
  const knob = document.getElementById('knob');
  if (!zone || !knob) return;
  let stickId = null;
  let jumpArmed = true;
  const active = { left: false, right: false, block: false };

  function setKey(name, on) {
    if (active[name] === on) return;
    active[name] = on;
    if (on) virtualDown(STICK_KEYS[name]);
    else virtualUp(STICK_KEYS[name]);
  }

  function releaseAll() {
    setKey('left', false);
    setKey('right', false);
    setKey('block', false);
    knob.style.transform = 'translate(-50%, -50%)';
    stickId = null;
    jumpArmed = true;
  }

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    stickId = e.pointerId;
    try { zone.setPointerCapture(e.pointerId); } catch { /* synthetic or already-released pointer */ }
    moveStick(e);
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId === stickId) moveStick(e);
  });
  zone.addEventListener('pointerup', (e) => {
    if (e.pointerId === stickId) releaseAll();
  });
  zone.addEventListener('pointercancel', releaseAll);

  function moveStick(e) {
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width / 2;
    let dx = (e.clientX - cx) / max;
    let dy = (e.clientY - cy) / max;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    knob.style.transform = `translate(calc(-50% + ${dx * max * 0.55}px), calc(-50% + ${dy * max * 0.55}px))`;
    setKey('right', dx > 0.35);
    setKey('left', dx < -0.35);
    setKey('block', dy > 0.5);
    if (dy < -0.55) {
      if (jumpArmed) {
        virtualDown(STICK_KEYS.jump);
        virtualUp(STICK_KEYS.jump);
        jumpArmed = false;
      }
    } else if (dy > -0.2) {
      jumpArmed = true;
    }
  }
}

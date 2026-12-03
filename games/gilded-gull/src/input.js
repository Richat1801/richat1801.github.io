// Keyboard and pointer input. Held keys steer and trim the sails; one-shot presses (fire,
// dig, start, pause, music) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. The mouse aims the cannons: the
// aim point is read in world coordinates by the game, from the canvas position given here.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FIRE = 4;
export const ACTION_DIG = 8;
export const ACTION_MUSIC = 16;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const SAIL_UP = new Set(['ArrowUp', 'KeyW']);
const SAIL_DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const DIG = new Set(['KeyE']);
const MUSIC = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let sailUp = false;
  let sailDown = false;
  let actions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;

  function keydown(event) {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (SAIL_UP.has(event.code)) sailUp = true;
    else if (SAIL_DOWN.has(event.code)) sailDown = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (DIG.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DIG;
    } else if (MUSIC.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUSIC;
    } else return;
    event.preventDefault();
  }
  function keyup(event) {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (SAIL_UP.has(event.code)) sailUp = false;
    else if (SAIL_DOWN.has(event.code)) sailDown = false;
  }
  function pointer(event) {
    const rect = target.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  }

  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    sailUp = false;
    sailDown = false;
    mouseDown = false;
  });
  target.addEventListener('pointermove', pointer);
  target.addEventListener('pointerdown', (event) => {
    pointer(event);
    mouseDown = true;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointerup', () => {
    mouseDown = false;
  });

  return {
    /** -1 for port, 1 for starboard, 0 for neither or both. */
    steer() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** -1 to reef the sails, 1 to let them out, 0 for neither or both. */
    sailTrim() {
      return (sailUp ? 1 : 0) - (sailDown ? 1 : 0);
    },
    /** Mouse position in canvas pixels. */
    mouse() {
      return { x: mouseX, y: mouseY };
    },
    get mouseDown() {
      return mouseDown;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

// Ember vs Frost — arena and fighter definitions.
// One clear job: every number the combat and render modules share lives here.
export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 600,
  leftWall: 70,
  rightWall: 1210,
  roundTime: 60,
};

export const GRAVITY = 2200;
export const WALK_SPEED = 300;
export const JUMP_SPEED = 950;
export const DASH_SPEED = 720;

export const MOVES = {
  jab:   { damage: 6,  range: 92,  startup: 4,  active: 3,  recovery: 10, hitstop: 4, knockback: 60,  meter: 8 },
  heavy: { damage: 13, range: 128, startup: 10, active: 4,  recovery: 18, hitstop: 7, knockback: 240, meter: 14 },
  special: { damage: 11, range: 0, startup: 12, active: 2,  recovery: 22, hitstop: 5, knockback: 120, meter: 8, cost: 50 },
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Blade',
    color: '#ff5a2a',
    dark: '#a32e10',
    accent: '#ffb347',
    glow: '#ff7a3c',
    speed: 1.12,
    damageMul: 1.0,
    jumpMul: 1.05,
    projectile: 'ember',
    projColor: '#ff8c1a',
    blurb: 'Fast slashes, burning rush.',
  },
  sena: {
    id: 'sena',
    name: 'SENA',
    title: 'the Frost Warden',
    color: '#3fa9ff',
    dark: '#14558f',
    accent: '#bfe8ff',
    glow: '#7cc7ff',
    speed: 0.92,
    damageMul: 1.18,
    jumpMul: 0.96,
    projectile: 'frost',
    projColor: '#9fd8ff',
    blurb: 'Heavy blows, freezing guard.',
  },
};

export const CONTROLS = {
  p1: {
    left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
    jab: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'], dash: ['ShiftLeft'],
  },
  p2: {
    left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
    jab: ['Comma', 'Numpad1'], heavy: ['Period', 'Numpad2'], special: ['Slash', 'Numpad3'], dash: ['ShiftRight'],
  },
};

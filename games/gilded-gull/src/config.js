// Every tuning number and colour in one place. The world is a charted sea 3600x2600; the
// renderer shows a 1280x800 window of it through a camera that follows the player's ship.

export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 3600, height: 2600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  hull: 100,
  maxHull: 100,
  crew: 12,
  powder: 40,
  maxPowder: 60,
  rum: 6,
  gold: 0,
  /** Top speed at a beam reach, full sail, empty hold (px/s). */
  speed: 235,
  turn: 1.9,
  /** Seconds a broadside volley takes to reload. */
  reload: 1.6,
  /** Cannonballs in one volley, and the powder each volley burns. */
  volley: 3,
  volleyPowder: 2,
  range: 460,
  ballSpeed: 620,
  ballDamage: 12,
};

export const ENEMY = {
  /** Per wave: [sloops, brigs, frigates]. */
  waves: [
    [2, 0, 0],
    [2, 1, 0],
    [3, 1, 0],
    [2, 2, 1],
    [3, 2, 1],
  ],
  sloop: { hull: 36, speed: 205, turn: 1.7, reload: 2.6, range: 380, ballDamage: 8, gold: 40 },
  brig: { hull: 60, speed: 185, turn: 1.5, reload: 2.3, range: 400, ballDamage: 10, gold: 70 },
  frigate: { hull: 110, speed: 165, turn: 1.2, reload: 2.0, range: 430, ballDamage: 12, gold: 140 },
};

export const TREASURE = {
  /** Gold each buried chest pays, and the seconds digging takes. */
  gold: 150,
  digSeconds: 2.2,
  /** How close the ship must be to an X to dig. */
  digRange: 110,
};

/** Gold needed for the victory screen (all three chests dug pays 450; plunder tops it up). */
export const VICTORY_GOLD = 600;

export const WIND = {
  /** Wind speed in knots shown on the compass; it drifts slowly and veers now and then. */
  speed: 14,
  minSpeed: 6,
  maxSpeed: 24,
  veerEvery: 26,
};

export const PALETTE = {
  seaDeep: '#0d3b52',
  sea: '#14607c',
  seaLight: '#1d7d9b',
  seaFoam: '#bfe9e0',
  skyDusk: '#2b1d4e',
  horizon: '#e2703a',
  sand: '#e8c98a',
  sandDark: '#c9a45e',
  jungle: '#1e5c33',
  jungleDark: '#14401f',
  rock: '#6b5a49',
  playerHull: '#5a3a22',
  playerSail: '#f4ead2',
  playerTrim: '#c0392b',
  enemySail: '#8e2f2f',
  enemyTrim: '#1a1a1a',
  gold: '#f2c94c',
  panel: '#1d2a38',
  panelEdge: '#c9a45e',
  parchment: '#efe0b8',
  text: '#f5efdd',
  muted: '#9db4c0',
  danger: '#ff5a4e',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

/** Where the best gold haul is kept between visits (this browser only). */
export const BEST_KEY = 'gilded-gull.best-gold';

// Tumbleworks materials: every spawnable material's look and feel.
// Density sets the weight, restitution the bounce, friction the grip.

export const MATERIALS = {
  wood: {
    label: 'Wood plank',
    density: 1.0,
    restitution: 0.15,
    friction: 0.6,
    color: '#c98f4e',
    edge: '#8a5a28',
    description: 'Light and grippy — the backbone of every build.',
  },
  steel: {
    label: 'Steel beam',
    density: 2.6,
    restitution: 0.1,
    friction: 0.4,
    color: '#8d9aa8',
    edge: '#5a6673',
    description: 'Heavy and strong — holds bridges down, and drags towers over.',
  },
  rubber: {
    label: 'Rubber ball',
    density: 0.9,
    restitution: 0.85,
    friction: 0.9,
    color: '#e05252',
    edge: '#8f2b2b',
    description: 'Bounces high, grips hard. Great for wrecking things.',
  },
  ice: {
    label: 'Ice block',
    density: 0.9,
    restitution: 0.25,
    friction: 0.05,
    color: '#a8d8e8',
    edge: '#5f93a8',
    description: 'Slides forever. Stack it and watch everything drift.',
  },
  stone: {
    label: 'Stone block',
    density: 2.0,
    restitution: 0.05,
    friction: 0.8,
    color: '#9a938a',
    edge: '#6b655e',
    description: 'Dead weight. The anchor for anything that must not move.',
  },
  balloon: {
    label: 'Balloon',
    density: 0.08,
    restitution: 0.6,
    friction: 0.3,
    color: '#f2c94c',
    edge: '#b8932a',
    description: 'Feather-light — it floats up and drags light builds with it.',
  },
};

/** The spawnable pieces the toolbar offers, in toolbar order. */
export const SPAWN_PIECES = [
  { id: 'plank', material: 'wood', kind: 'box', w: 110, h: 16, label: 'Plank' },
  { id: 'beam', material: 'steel', kind: 'box', w: 130, h: 14, label: 'Steel beam' },
  { id: 'ball', material: 'rubber', kind: 'circle', r: 20, label: 'Ball' },
  { id: 'block', material: 'stone', kind: 'box', w: 44, h: 44, label: 'Stone block' },
  { id: 'ice', material: 'ice', kind: 'box', w: 40, h: 40, label: 'Ice block' },
  { id: 'wheel', material: 'rubber', kind: 'circle', r: 26, label: 'Wheel' },
  { id: 'balloon', material: 'balloon', kind: 'circle', r: 24, label: 'Balloon' },
];

// Seeded random numbers — one clear job: deterministic randomness so a
// staged screenshot scene always renders the same frame from the same seed.
export function createRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function random() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

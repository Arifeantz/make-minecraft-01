// Deterministic tiny random: the same seed always grows the same pair of islands, and every
// speckle on every block is a hash of its cell, so a screenshot of a seed is repeatable.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 0..1 value for a cell: the grain of a block, its speckles and its cracks. */
export function hashCell(x, y, salt = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth rolling offsets for a ridge line. */
export function ridge(random, count, amplitude) {
  const raw = [];
  for (let i = 0; i < count + 4; i += 1) raw.push((random() * 2 - 1) * amplitude);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i += 1) out[i] = (raw[i] + raw[i + 1] * 2 + raw[i + 2] + raw[i + 3]) / 5;
  return out;
}

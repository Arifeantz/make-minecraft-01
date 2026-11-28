// The block sky: two mirrored islands grown from a seed, six buried prisms, ember pockets, and the
// reading and writing the rest of the game does. `settle` is the genre's falling-sand rule, turned
// around with everything else when gravity flips.
import {
  AIR, BLOCKS, CORE, EMBER, GRIT, LOWER, LOAM, MOSS, PRISM, SLATE, UPPER, WORLD,
} from './config.js';
import { createRandom, ridge } from './random.js';

const LOWER_GEMS = [
  { dx: -13, depth: 8 },
  { dx: 2, depth: 11 },
  { dx: 15, depth: 7 },
];
const UPPER_GEMS = [
  { dx: -10, depth: 7 },
  { dx: 4, depth: 10 },
  { dx: 16, depth: 6 },
];

export function createWorld(seed) {
  const width = WORLD.width;
  const height = WORLD.height;
  const cells = new Uint8Array(width * height);
  const state = {
    cells,
    version: 0,
    fallClock: 0,
    gems: [],
    surface: new Int16Array(width).fill(-1),
    face: new Int16Array(width).fill(-1),
  };

  const index = (x, y) => y * width + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (!inside(x, y)) return;
    cells[index(x, y)] = id;
    state.version += 1;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const isHazard = (x, y) => get(x, y) === EMBER;

  function blob(cx, cy, rx, ry, from, to) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        if (from !== null && !from.includes(get(x, y))) continue;
        set(x, y, to);
      }
    }
  }

  /** Fill one island; direction +1 builds downward from a surface, -1 builds upward from a face. */
  function growIsland(random, spec, direction) {
    const line = ridge(random, width, 1.8);
    const thick = ridge(random, width, 1.9);
    const forLower = direction > 0;
    const skin = forLower ? spec.surface : spec.face;
    const baseAt = new Int16Array(width).fill(-1);
    const reachAt = new Int16Array(width);
    for (let x = spec.left; x <= spec.right; x += 1) {
      const t = Math.max(-1, Math.min(1, (x - spec.center) / spec.halfWidth));
      const edge = Math.max(0, 1 - t * t);
      baseAt[x] = skin + Math.round(line[x] + Math.sin((x - spec.center) / 7.4) * 1.4);
      reachAt[x] = Math.max(3, Math.round(2 + thick[x] + (forLower ? 19 : 15) * Math.pow(edge, 1.1)));
    }
    // A couple of smoothing passes keep the silhouette ragged but walkable, never spiky.
    const smooth = new Int16Array(width);
    for (let pass = 0; pass < 2; pass += 1) {
      for (let x = spec.left; x <= spec.right; x += 1) {
        const prev = reachAt[Math.max(spec.left, x - 1)];
        const next = reachAt[Math.min(spec.right, x + 1)];
        smooth[x] = Math.round((prev + reachAt[x] * 2 + next) / 4);
      }
      reachAt.set(smooth);
    }
    for (let x = spec.left; x <= spec.right; x += 1) {
      const base = baseAt[x];
      const reach = reachAt[x];
      if (forLower) state.surface[x] = base;
      else state.face[x] = base;
      for (let k = 0; k <= reach; k += 1) {
        const y = base + direction * k;
        if (!inside(x, y)) continue;
        let id = k === 0 ? MOSS : k <= 3 ? LOAM : SLATE;
        if (k === reach && reach > 5) id = CORE;
        set(x, y, id);
      }
    }
  }

  function generate() {
    const random = createRandom(seed);
    cells.fill(AIR);
    state.gems.length = 0;
    state.fallClock = 0;
    growIsland(random, LOWER, 1);
    growIsland(random, UPPER, -1);

    // Grit lenses: pale, loose pockets that pour when you open them and fall the other way after a flip.
    const gritPockets = [
      [30, state.surface[30] + 5, 2.6, 1.6],
      [56, state.surface[56] + 6, 2.2, 1.4],
      [68, state.surface[68] + 4, 1.8, 1.2],
      [43, state.surface[43] + 15, 2.4, 1.5],
      [44, state.face[44] - 5, 2.4, 1.3],
      [60, state.face[60] - 4, 2, 1.2],
      [33, state.face[33] - 5, 1.8, 1.1],
    ];
    for (const [x, y, rx, ry] of gritPockets) blob(x, y, rx, ry, [SLATE], GRIT);

    // The prisms. Each is buried in the stone and only glows through once you are close.
    const plant = (dx, depth, direction, side) => {
      const x = (side === 'lower' ? LOWER : UPPER).center + dx;
      const skinY = side === 'lower' ? state.surface[x] : state.face[x];
      let y = skinY + direction * depth;
      for (let i = 0; i < 6 && !solid(x, y); i += 1) y += direction;
      set(x, y, PRISM);
      state.gems.push({ x, y, side, taken: false });
    };
    for (const gem of LOWER_GEMS) plant(gem.dx, gem.depth, 1, 'lower');
    for (const gem of UPPER_GEMS) plant(gem.dx, gem.depth, -1, 'upper');

    // Ember pockets: the one thing in the quarry that ends a run. Kept well clear of the prisms so
    // every one of them can be reached by a careful digger.
    const clearOfPrisms = (x, y) => state.gems.every((g) => Math.hypot(g.x - x, g.y - y) >= 3.5);
    const emberAt = (cx, cy, rx, ry) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
          const nx = (x - cx) / rx;
          const ny = (y - cy) / ry;
          if (nx * nx + ny * ny > 1 || !clearOfPrisms(x, y)) continue;
          const id = get(x, y);
          if (id === SLATE || id === GRIT || id === LOAM) set(x, y, EMBER);
        }
      }
    };
    emberAt(LOWER.center - 6, state.surface[LOWER.center - 6] + 14, 3.2, 1.5);
    emberAt(LOWER.center + 8, state.surface[LOWER.center + 8] + 12, 2.8, 1.4);
    emberAt(UPPER.center + 10, state.face[UPPER.center + 10] - 7, 2.8, 1.3);
  }

  /** Dig one cell; returns the block removed, or AIR when nothing solid could be dug there. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || id === CORE || !BLOCKS[id].solid) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Put one block in an empty cell. Prisms and embers keep their cells. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /** Pick up the prism in a cell, if there is one. */
  function takePrism(x, y) {
    if (get(x, y) !== PRISM) return null;
    const gem = state.gems.find((g) => !g.taken && g.x === x && g.y === y);
    if (!gem) return null;
    gem.taken = true;
    set(x, y, AIR);
    return gem;
  }

  /** The falling-sand rule, in whichever direction is currently down. One tile per tick. */
  function settle(dt, gravity) {
    state.fallClock += dt;
    const every = 0.085;
    let fell = 0;
    while (state.fallClock >= every) {
      state.fallClock -= every;
      const down = gravity < 0 ? -1 : 1;
      const first = down > 0 ? height - 2 : 1;
      const stop = down > 0 ? -1 : height;
      for (let y = first; y !== stop; y -= down) {
        for (let x = 0; x < width; x += 1) {
          if (get(x, y) !== GRIT) continue;
          const ty = y + down;
          if (inside(x, ty) && get(x, ty) === AIR) {
            set(x, ty, GRIT);
            set(x, y, AIR);
            fell += 1;
          }
        }
      }
    }
    return fell;
  }

  /** The nearest prism still buried, with its distance in tiles and whether it lies above or below. */
  function nearestPrism(x, y) {
    let best = null;
    for (const gem of state.gems) {
      if (gem.taken) continue;
      const d = Math.hypot(gem.x + 0.5 - x, gem.y + 0.5 - y);
      if (!best || d < best.distance) best = { ...gem, distance: d };
    }
    return best;
  }

  /** The first solid cell of a column, from the top of the sky down. */
  function topAt(x) {
    for (let y = 0; y < height; y += 1) if (solid(x, y)) return y;
    return height - 1;
  }

  generate();
  return {
    state, width, height, get, set, solid, inside, isHazard, dig, place, takePrism,
    settle, nearestPrism, topAt, generate,
    remainingPrisms: () => state.gems.filter((g) => !g.taken).length,
  };
}

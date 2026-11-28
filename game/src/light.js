// Light in the quarry: open sky is bright, and the further a cell is from sky the darker it is.
// Prisms and embers are small sources of their own. The renderer multiplies its block colours by
// this and then lays the player's lantern over the top, so the depths read as depths.
import { AIR, EMBER, PRISM } from './config.js';

export function createLight(world) {
  const { width, height } = world;
  const values = new Float32Array(width * height);
  const queue = [];

  function seed(x, y, value) {
    const i = y * width + x;
    if (values[i] >= value) return;
    values[i] = value;
    queue.push(i);
  }

  for (let x = 0; x < width; x += 1) {
    seed(x, 0, 1);
    seed(x, height - 1, 1);
  }
  for (let y = 0; y < height; y += 1) {
    seed(0, y, 1);
    seed(width - 1, y, 1);
  }
  // Open sky above the upper island and between the islands is reached through the border; every
  // cell then decays by distance, slowly through air, faster through stone.
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const id = world.get(x, y);
      if (id === AIR && y < height - 1) {
        // A column that has seen sky from above stays at full strength.
        let open = true;
        for (let k = y - 1; k >= 0; k -= 1) {
          const above = world.get(x, k);
          if (above !== AIR && above !== EMBER && above !== PRISM) {
            open = false;
            break;
          }
        }
        if (open) seed(x, y, 1);
      }
      if (id === PRISM) seed(x, y, 0.82);
      if (id === EMBER) seed(x, y, 0.95);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const i = queue[head];
    head += 1;
    const x = i % width;
    const y = (i - x) / width;
    const here = values[i];
    if (here <= 0.02) continue;
    const medium = world.get(x, y) === AIR ? 0.075 : 0.17;
    for (let d = 0; d < 4; d += 1) {
      const nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0);
      const ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const ni = ny * width + nx;
      const next = here - medium;
      if (next > values[ni] + 0.001) {
        values[ni] = next;
        queue.push(ni);
      }
    }
  }

  return { values, at: (x, y) => (x >= 0 && y >= 0 && x < width && y < height ? values[y * width + x] : 1) };
}

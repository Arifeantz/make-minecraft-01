// A development aid: print a seeded world as text so the islands' shape and the prisms' depth can
// be read without opening the game. `node tools/inspect.mjs [seed]`.
import { createWorld } from '../game/src/world.js';
import { AIR, CORE, EMBER, GRIT, LOAM, MOSS, PRISM, SLATE } from '../game/src/config.js';

const seed = Number.parseInt(process.argv[2] ?? '11', 10);
const world = createWorld(seed);
const glyph = { [AIR]: ' ', [MOSS]: '"', [LOAM]: '.', [SLATE]: '#', [GRIT]: ':', [PRISM]: '*', [EMBER]: '~', [CORE]: '@' };
for (let y = 0; y < world.height; y += 1) {
  let line = '';
  for (let x = 0; x < world.width; x += 1) line += glyph[world.get(x, y)];
  console.log(String(y).padStart(2, '0'), line);
}
console.log('gems', world.state.gems);
console.log('surface', Array.from(world.state.surface).join(','));
console.log('face', Array.from(world.state.face).join(','));

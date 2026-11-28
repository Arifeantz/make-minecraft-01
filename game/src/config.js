// FLIPQUARRY: every tuning number of the game in one place. Lengths are tiles, times seconds.
// Two mirrored floating islands, six prisms, one gravity the player can turn over.

/** The fixed simulation step. */
export const STEP = 1 / 60;
/** The drawing surface; the canvas is letterboxed to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One block on screen, in pixels. */
export const TILE = 30;
/** The sky the islands float in, in tiles. */
export const WORLD = { width: 96, height: 64 };
/** Where the two islands sit: the lower one's high ground and the upper one's underside. */
export const LOWER = { left: 21, right: 75, center: 48, surface: 39, halfWidth: 27 };
export const UPPER = { left: 21, right: 75, center: 48, face: 19, halfWidth: 27 };

export const AIR = 0;
export const MOSS = 1;
export const LOAM = 2;
export const SLATE = 3;
export const GRIT = 4;
export const PRISM = 5;
export const EMBER = 6;
export const CORE = 7;

/**
 * The block kinds. `solid` blocks the body, `loose` blocks obey gravity (the falling-sand rule),
 * `wear` is what digging leaves in the pack, and `drop` is the block a dug cell gives back.
 */
export const BLOCKS = [
  { name: 'Sky', solid: false, loose: false, wear: null, color: '#000000' },
  { name: 'Moss', solid: true, loose: false, wear: LOAM, color: '#6faf5d' },
  { name: 'Loam', solid: true, loose: false, wear: LOAM, color: '#8a5b3d' },
  { name: 'Slate', solid: true, loose: false, wear: SLATE, color: '#5d6a80' },
  { name: 'Grit', solid: true, loose: true, wear: GRIT, color: '#d8c48d' },
  { name: 'Prism', solid: false, loose: false, wear: null, color: '#7cf3e2' },
  { name: 'Ember', solid: false, loose: false, wear: null, color: '#ff8a4a' },
  { name: 'Bedrock', solid: true, loose: false, wear: null, color: '#2f3040' },
];

/** The blocks the pack carries, in hotbar order (keys 1 to 3). */
export const HOTBAR = [LOAM, SLATE, GRIT];
/** How many of each block a fresh run starts with. */
export const START_PACK = { [LOAM]: 12, [SLATE]: 8, [GRIT]: 8 };
/** The six prisms: three buried downward in the lower island, three buried upward in the upper one. */
export const PRISM_COUNT = 6;

export const PLAYER = {
  width: 0.78,
  height: 1.72,
  speed: 5.9,
  jump: 11.4,
  gravity: 34,
  reach: 5.6,
};
/** How long the somersault takes when gravity turns over. */
export const FLIP_TIME = 0.82;
/** How long the world takes to stop its little roll after a flip. */
export const ROLL_TIME = 0.9;
/** Digging and placing cooldowns while a mouse button is held. */
export const DIG_EVERY = 0.11;
export const PLACE_EVERY = 0.1;
/** Gravity turns over at most this often. */
export const FLIP_EVERY = 0.45;

export const BEST_KEY = 'flipquarry.best.v1';
export const MUTE_KEY = 'flipquarry.mute.v1';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

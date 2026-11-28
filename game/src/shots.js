// The three screenshot scenes behind ?shot=start|play|end. Each starts from a fresh seeded quarry and
// moves the real game forward with its own rules: prisms are taken through `collectAt`, gravity is
// turned with `flip`, and the shot mode only chooses the camera and the moment. The same seed always
// paints the same frame.
import { STEP, VIEW } from './config.js';
import { MODE_PLAY } from './game.js';

/** Hold a set of controls for `seconds` of real fixed steps. */
function advance(game, seconds, controls = {}) {
  const frames = Math.max(1, Math.round(seconds / STEP));
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
  const held = { move: 0, jump: false, flip: false, slot: -1, dig: false, place: false, mouse, ...controls };
  for (let i = 0; i < frames; i += 1) game.step(STEP, held);
}

/**
 * Put `game` into the named scene (start, play or end; any other name is the title) and return the best
 * time the overlay should show plus the pointer the crosshair should sit at.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    game.startRun();
    game.run.mode = MODE_PLAY;
    game.run.time = 74.2;
    // Three prisms are already in the pack; the other three wait on the island above.
    for (const gem of game.world.state.gems.filter((g) => g.side === 'lower')) game.collectAt(gem.x, gem.y);
    game.run.messageTime = 0;
    game.run.flipCooldown = 0;
    // Step off into the gap between the islands and turn gravity over: the somersault is mid-way,
    // the diver is rising toward the upside-down island and the flip dust is still in the air.
    game.posePlayer(46.6, 27.2, 1);
    game.flip();
    advance(game, 0.36);
    game.snapCamera(48, 28.8, 0.6);
    const mouse = { x: 650, y: 193 };
    game.setAim(48, 18);
    return { best: game.run.best, mouse };
  }

  if (name === 'end') {
    game.startRun();
    game.run.mode = MODE_PLAY;
    game.run.time = 126.4;
    // Three below, then gravity over to reach the three above; the same rules the player's hands use,
    // and the sixth prism ends the run.
    const lower = game.world.state.gems.filter((g) => g.side === 'lower');
    for (const gem of lower) game.collectAt(gem.x, gem.y);
    game.run.flipCooldown = 0;
    game.flip();
    advance(game, 0.9);
    for (const gem of game.world.state.gems.filter((g) => g.side === 'upper')) game.collectAt(gem.x, gem.y);
    advance(game, 0.85);
    game.run.messageTime = 0;
    game.run.titleTime = 0.66;
    game.snapCamera(48, 31, 0.42);
    return { best: game.run.best, mouse: { x: VIEW.width / 2, y: VIEW.height / 2 } };
  }

  game.goTitle();
  game.run.best = 0;
  game.run.titleTime = 3.2;
  game.snapCamera(48, 30.5, 0.395);
  return { best: 0, mouse: { x: VIEW.width / 2 + 58, y: VIEW.height / 2 + 22 } };
}

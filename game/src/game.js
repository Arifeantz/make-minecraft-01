// The rules of a run: two islands, one diver, six prisms and a gravity that can be turned over.
// This module owns the clock, the pack, the fall, the flip and the two ways a run can end.
import {
  BEST_KEY, BLOCKS, DIG_EVERY, FLIP_EVERY, HOTBAR, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE,
  MODE_WON, PLACE_EVERY, PLAYER, PRISM, PRISM_COUNT, START_PACK, TILE, VIEW, WORLD,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createLight } from './light.js';
import { createParticles } from './particles.js';
import { createAudio } from './audio.js';
import { cameraFollow, cameraSet, cameraShake, cameraUpdate, createCamera, screenToWorld } from './camera.js';

export { MODE_TITLE, MODE_PLAY, MODE_PAUSED, MODE_WON, MODE_LOST };

const TITLE_CAM = { x: 48, y: 29, zoom: 0.94 };
const PLAY_ZOOM = 1.07;

function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function createGame(seed) {
  const world = createWorld(seed);
  const player = createPlayer(world);
  const particles = createParticles();
  const audio = createAudio();
  const camera = createCamera();
  let light = createLight(world);
  let lightVersion = world.state.version;

  const run = {
    mode: MODE_TITLE,
    gravity: 1,
    time: 0,
    prisms: 0,
    flips: 0,
    slot: 0,
    pack: { ...START_PACK },
    best: 0,
    newBest: false,
    cause: '',
    message: '',
    messageTime: 0,
    flipCooldown: 0,
    digClock: 0,
    placeClock: 0,
    stepClock: 0,
    aim: { x: 38, y: 34 },
    hover: null,
    titleTime: 0,
    lostTime: 0,
    winPulse: 0,
    seenFlip: false,
    seed,
  };

  function say(text, seconds = 2.2) {
    run.message = text;
    run.messageTime = seconds;
  }

  function refreshLight(force = false) {
    if (force || world.state.version !== lightVersion) {
      light = createLight(world);
      lightVersion = world.state.version;
    }
  }

  function goTitle() {
    world.generate();
    refreshLight(true);
    player.spawn(38);
    player.setAngle(1);
    particles.list.length = 0;
    run.mode = MODE_TITLE;
    run.gravity = 1;
    run.time = 0;
    run.prisms = 0;
    run.flips = 0;
    run.newBest = false;
    run.cause = '';
    run.message = '';
    run.best = readBest();
    run.seenFlip = false;
    run.slot = 0;
    run.pack = { ...START_PACK };
    cameraSet(camera, TITLE_CAM.x, TITLE_CAM.y, TITLE_CAM.zoom);
  }

  /** Start (or restart) a run in the same seeded quarry. */
  function startRun() {
    world.generate();
    refreshLight(true);
    player.spawn(38);
    player.setAngle(1);
    particles.list.length = 0;
    run.mode = MODE_PLAY;
    run.gravity = 1;
    run.time = 0;
    run.prisms = 0;
    run.flips = 0;
    run.newBest = false;
    run.cause = '';
    run.pack = { ...START_PACK };
    run.slot = 0;
    run.flipCooldown = 0.5;
    run.digClock = 0;
    run.placeClock = 0;
    run.aim = { x: 38, y: 34 };
    run.seenFlip = false;
    run.best = readBest();
    const c = player.center();
    cameraSet(camera, c.x, c.y + 1.2, PLAY_ZOOM);
    audio.unlock();
    say('Six prisms sleep in the stone', 3.4);
  }

  function win() {
    run.mode = MODE_WON;
    run.winPulse = 0;
    if (!run.best || run.time < run.best) {
      run.best = run.time;
      run.newBest = true;
      try {
        window.localStorage.setItem(BEST_KEY, String(run.time));
      } catch {
        // Storage can be off: the best time then lasts this visit only.
      }
    }
    const c = player.center();
    particles.win(c.x, c.y);
    audio.win();
  }

  function lose(cause) {
    run.mode = MODE_LOST;
    run.cause = cause;
    run.lostTime = 0;
    run.message = cause === 'ember' ? 'The embers took you' : 'Lost to the open sky';
    run.messageTime = 999;
    cameraShake(camera, 9);
    if (cause === 'ember') audio.sizzle();
    audio.lose();
  }

  /** Turn gravity over: the whole game's twist, one key. */
  function flip() {
    if (run.mode !== MODE_PLAY || run.flipCooldown > 0) return false;
    run.gravity *= -1;
    run.flips += 1;
    run.flipCooldown = FLIP_EVERY;
    run.seenFlip = true;
    player.beginFlip(run.gravity);
    const c = player.center();
    particles.flip(c.x, c.y, run.gravity);
    cameraShake(camera, 4.5);
    camera.rollTarget = run.gravity < 0 ? 0.05 : -0.05;
    audio.flip(run.gravity < 0);
    say(run.gravity < 0 ? 'Gravity turns over — you fall up' : 'Gravity returns — you fall down', 2.6);
    return true;
  }

  function collectAt(x, y) {
    const gem = world.takePrism(x, y);
    if (!gem) return false;
    run.prisms += 1;
    particles.gem(x, y);
    audio.gem(run.prisms - 1);
    refreshLight();
    if (run.prisms >= PRISM_COUNT) {
      win();
    } else if (run.prisms === 3) {
      say('Three below. Press F and fall up for the other three', 4.2);
    } else {
      say(`Prism ${run.prisms} of ${PRISM_COUNT}`, 2.1);
    }
    return true;
  }

  function digAt(cx, cy) {
    if (run.mode !== MODE_PLAY) return false;
    if (!world.inside(cx, cy) || !player.reaches(cx, cy)) return false;
    if (world.get(cx, cy) === PRISM) return collectAt(cx, cy);
    const id = world.dig(cx, cy);
    if (!id) return false;
    const wear = BLOCKS[id].wear;
    if (wear) run.pack[wear] = (run.pack[wear] ?? 0) + 1;
    particles.dig(cx, cy, id);
    audio.dig(id);
    refreshLight();
    return true;
  }

  function placeAt(cx, cy) {
    if (run.mode !== MODE_PLAY) return false;
    const id = HOTBAR[run.slot];
    if ((run.pack[id] ?? 0) <= 0) {
      say('None left — dig more, or pick another block', 1.6);
      return false;
    }
    if (!world.inside(cx, cy) || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.pack[id] -= 1;
    particles.place(cx, cy, id);
    audio.place(id);
    refreshLight();
    return true;
  }

  function cellAtScreen(mx, my) {
    const p = screenToWorld(camera, mx, my);
    return { x: Math.floor(p.x / TILE), y: Math.floor(p.y / TILE) };
  }

  function oneStep(dt, controls) {
    const move = controls.move ?? 0;
    const jump = Boolean(controls.jump);
    const mouse = controls.mouse ?? { x: VIEW.width / 2, y: VIEW.height / 2 };

    if (run.mode === MODE_PLAY) {
      run.time += dt;
      run.flipCooldown = Math.max(0, run.flipCooldown - dt);
      run.digClock = Math.max(0, run.digClock - dt);
      run.placeClock = Math.max(0, run.placeClock - dt);
      run.winPulse = Math.min(1, run.winPulse + dt * 2);
      if (controls.flip) flip();
      if (controls.slot >= 0 && controls.slot < HOTBAR.length && controls.slot !== run.slot) {
        run.slot = controls.slot;
        audio.click();
      }

      world.settle(dt, run.gravity);
      const wasGrounded = player.body.onGround;
      const hazard = player.update(dt, move, jump, run.gravity);
      if (!wasGrounded && player.body.onGround) {
        const c = player.center();
        particles.land(c.x, c.y + run.gravity * 0.8, run.gravity);
        audio.land(Math.min(1, Math.abs(player.body.vy) / 10 + 0.35));
        cameraShake(camera, 2);
      }
      run.stepClock += dt;
      if (player.body.onGround && Math.abs(player.body.vx) > 1 && run.stepClock > 0.32) {
        run.stepClock = 0;
        const c = player.center();
        particles.land(c.x, c.y + run.gravity * 0.85, run.gravity);
      }
      if (hazard) {
        lose('ember');
        return;
      }
      if (player.body.y > WORLD.height - 0.3 || player.body.y + PLAYER.height < 0.3) {
        lose('void');
        return;
      }
      for (const cell of player.touchedPrisms()) {
        collectAt(cell.x, cell.y);
        if (run.mode !== MODE_PLAY) return;
      }

      run.aim = cellAtScreen(mouse.x, mouse.y);
      if (controls.dig && run.digClock <= 0 && digAt(run.aim.x, run.aim.y)) run.digClock = DIG_EVERY;
      if (controls.place && run.placeClock <= 0 && placeAt(run.aim.x, run.aim.y)) run.placeClock = PLACE_EVERY;

      const c = player.center();
      const focus = screenToWorld(camera, mouse.x, mouse.y);
      const leanX = Math.max(-2.4, Math.min(2.4, (focus.x / TILE - c.x) * 0.16));
      const leanY = Math.max(-1.8, Math.min(1.8, (focus.y / TILE - c.y) * 0.14));
      cameraFollow(camera, c.x + leanX, c.y + leanY + run.gravity * 1.5, dt, WORLD.width, WORLD.height);
    } else if (run.mode === MODE_WON) {
      run.winPulse = Math.min(1, run.winPulse + dt * 1.4);
    } else if (run.mode === MODE_LOST) {
      run.lostTime += dt;
    }

    run.messageTime = Math.max(0, run.messageTime - dt);
    run.titleTime += dt;
    if (run.mode === MODE_TITLE) run.best = readBest();
    particles.update(dt, run.gravity);
    cameraUpdate(camera, dt);
    audio.tick(dt, run.mode === MODE_PLAY ? 'play' : 'title');
  }

  function step(dt, controls) {
    oneStep(dt, controls);
  }

  /** A direct pose for the staged screenshots: stand on a chosen surface with a chosen gravity. */
  function posePlayer(tileX, tileY, gravity, angle = null) {
    player.place(tileX, tileY);
    run.gravity = gravity;
    player.setAngle(angle === null ? gravity : angle);
  }

  function snapCamera(tileX, tileY, zoom = PLAY_ZOOM) {
    cameraSet(camera, tileX, tileY, zoom);
  }

  /** Let the staged screenshots set a frame's aim without a real pointer. */
  function setAim(x, y) {
    run.aim = { x, y };
  }

  goTitle();
  return {
    world, player, particles, audio, camera, run,
    get light() {
      return light;
    },
    goTitle, startRun, step, flip, digAt, placeAt, collectAt, cellAtScreen,
    posePlayer, snapCamera, setAim, refreshLight, say,
    seed,
  };
}

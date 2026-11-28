// Boot and the one loop: input is read every frame, the game advances in fixed 1/60 s steps and the
// renderer paints what is there. Title, play, paused, won and lost screens.
//
// ?seed=N fixes the quarry. ?shot=start|play|end (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP, VIEW } from './config.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import {
  ACTION_CONFIRM, ACTION_FLIP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

window.addEventListener('error', (event) => {
  window.__gameError = String(event.message ?? event.error ?? 'unknown error');
});
window.addEventListener('unhandledrejection', (event) => {
  window.__gameError = String(event.reason ?? 'unhandled rejection');
});

const game = createGame(seed);
const renderer = createRenderer(canvas);
// A read-only handle for development and for checking a loaded page in a browser.
window.__flipquarry = game;

function runShot(name) {
  const { best, mouse } = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let accumulator = 0;
  let last = performance.now();

  window.addEventListener('pointerdown', () => game.audio.unlock(), { once: true });
  window.addEventListener('keydown', () => game.audio.unlock(), { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min(Math.max(0, now - last) / 1000, MAX_FRAME);
    last = now;

    const { run } = game;
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) game.audio.toggleMute();
    if (actions & ACTION_RESTART) {
      game.startRun();
      accumulator = 0;
    }
    if (actions & ACTION_PAUSE) {
      if (run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
      else if (run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    }
    if (actions & ACTION_CONFIRM) {
      if (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST) {
        game.startRun();
        accumulator = 0;
      } else if (run.mode === MODE_PAUSED) {
        run.mode = MODE_PLAY;
      }
    }
    if (actions & ACTION_FLIP) game.flip();

    const slot = input.takeSlot();
    const move = input.move();
    const jump = input.jump();
    while (accumulator >= STEP) {
      game.step(STEP, {
        move, jump, flip: false, slot,
        dig: input.mouse.left, place: input.mouse.right, mouse: input.mouse,
      });
      accumulator -= STEP;
    }

    renderer.draw(game, input.mouse, game.run.best);
  }

  window.__gameReady = true;
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

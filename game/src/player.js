// The diver: a small body with gravity on either side of the world. It walks, jumps away from
// whichever surface is now the floor, and turns a full somersault when gravity is turned over.
import { FLIP_TIME, PLAYER, WORLD } from './config.js';

const EPS = 0.0005;

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, walk: 0, falling: 0 };
  const state = { angle: 0, facing: 1, spin: null, landFlash: 0 };

  function spawn(x = 38) {
    const surface = world.state.surface[Math.max(0, Math.min(world.width - 1, x))];
    body.x = x + 0.11;
    body.y = (surface > 0 ? surface : 39) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
    state.angle = 0;
    state.spin = null;
  }

  function place(x, y) {
    body.x = x;
    body.y = y;
    body.vx = 0;
    body.vy = 0;
  }

  function bounds() {
    return { x0: body.x, y0: body.y, x1: body.x + PLAYER.width, y1: body.y + PLAYER.height };
  }

  function moveX(dx) {
    body.x += dx;
    const y0 = Math.floor(body.y + 0.06);
    const y1 = Math.floor(body.y + PLAYER.height - 0.06);
    if (dx > 0) {
      const col = Math.floor(body.x + PLAYER.width - EPS);
      for (let y = y0; y <= y1; y += 1) {
        if (world.solid(col, y)) {
          body.x = col - PLAYER.width - EPS;
          body.vx = 0;
          return;
        }
      }
    } else if (dx < 0) {
      const col = Math.floor(body.x + EPS);
      for (let y = y0; y <= y1; y += 1) {
        if (world.solid(col, y)) {
          body.x = col + 1 + EPS;
          body.vx = 0;
          return;
        }
      }
    }
  }

  function moveY(dy, gravity) {
    body.y += dy;
    const x0 = Math.floor(body.x + 0.06);
    const x1 = Math.floor(body.x + PLAYER.width - 0.06);
    const down = gravity >= 0 ? 1 : -1;
    const row = down > 0 ? Math.floor(body.y + PLAYER.height - EPS) : Math.floor(body.y + EPS);
    for (let x = x0; x <= x1; x += 1) {
      if (!world.solid(x, row)) continue;
      if (down > 0) body.y = row - PLAYER.height - EPS;
      else body.y = row + 1 + EPS;
      if (Math.abs(body.vy) > 8.2) state.landFlash = 1;
      body.vy = 0;
      body.falling = 0;
      body.onGround = true;
      return;
    }
  }

  /** Advance one step. Returns the cell the body overlaps that is dangerous, if any. */
  function update(dt, move, jump, gravity) {
    const down = gravity >= 0 ? 1 : -1;
    if (move !== 0) state.facing = move > 0 ? 1 : -1;
    body.vx += (move * PLAYER.speed - body.vx) * Math.min(1, dt * 16);
    if (Math.abs(body.vx) < 0.02) body.vx = 0;
    if (jump && body.onGround) {
      body.vy = -down * PLAYER.jump;
      body.onGround = false;
      state.landFlash = 0.6;
    }
    body.vy += down * PLAYER.gravity * dt;
    body.vy = Math.max(-42, Math.min(42, body.vy));
    body.onGround = false;
    moveX(body.vx * dt);
    moveY(body.vy * dt, gravity);
    body.x = Math.max(0.05, Math.min(WORLD.width - PLAYER.width - 0.05, body.x));
    body.walk += Math.abs(body.vx) * dt * (body.onGround ? 1 : 0.25);
    body.falling = body.onGround ? 0 : body.falling + dt;
    state.landFlash = Math.max(0, state.landFlash - dt * 3.2);

    if (state.spin) {
      state.spin.t += dt;
      const p = Math.min(1, state.spin.t / state.spin.dur);
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      state.angle = state.spin.from + (state.spin.to - state.spin.from) * eased;
      if (p >= 1) {
        state.angle = state.spin.to;
        state.spin = null;
      }
    }

    const x0 = Math.floor(body.x + 0.1);
    const x1 = Math.floor(body.x + PLAYER.width - 0.1);
    const y0 = Math.floor(body.y + 0.1);
    const y1 = Math.floor(body.y + PLAYER.height - 0.1);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (world.isHazard(x, y)) return { x, y };
      }
    }
    return null;
  }

  function beginFlip(gravity) {
    state.spin = {
      from: state.angle,
      to: gravity < 0 ? Math.PI : 0,
      t: 0,
      dur: FLIP_TIME,
    };
  }

  function setAngle(gravity) {
    state.angle = gravity < 0 ? Math.PI : 0;
    state.spin = null;
  }

  function center() {
    return { x: body.x + PLAYER.width / 2, y: body.y + PLAYER.height / 2 };
  }

  function reaches(cx, cy) {
    const c = center();
    return Math.hypot(cx + 0.5 - c.x, cy + 0.5 - c.y) <= PLAYER.reach;
  }

  function overlaps(cx, cy) {
    const b = bounds();
    return cx + 1 > b.x0 && cx < b.x1 && cy + 1 > b.y0 && cy < b.y1;
  }

  /** The prisms the body is touching right now. */
  function touchedPrisms() {
    const b = bounds();
    const found = [];
    for (let y = Math.floor(b.y0); y <= Math.floor(b.y1); y += 1) {
      for (let x = Math.floor(b.x0); x <= Math.floor(b.x1); x += 1) {
        if (world.get(x, y) === 5) found.push({ x, y });
      }
    }
    return found;
  }

  spawn();
  return { body, state, spawn, place, bounds, update, beginFlip, setAngle, center, reaches, overlaps, touchedPrisms };
}

// The camera: it follows the diver, leans a little toward the pointer, shakes on a hard landing or
// a flip, and rolls a few degrees while gravity is turning over. Screen and world conversions live
// here so aiming stays right whatever the camera is doing.
import { TILE, VIEW } from './config.js';

export function createCamera() {
  return { x: 48 * TILE, y: 29 * TILE, zoom: 1, shake: 0, roll: 0, rollTarget: 0, shakeTime: 0 };
}

export function cameraSet(cam, tileX, tileY, zoom = 1) {
  cam.x = tileX * TILE;
  cam.y = tileY * TILE;
  cam.zoom = zoom;
  cam.shake = 0;
  cam.roll = 0;
  cam.rollTarget = 0;
}

/** Ease toward a focus point (tile coordinates), with the world bounds as limits. */
export function cameraFollow(cam, tileX, tileY, dt, worldWidth, worldHeight) {
  const rate = 1 - Math.pow(0.0008, dt);
  cam.x += (tileX * TILE - cam.x) * rate;
  cam.y += (tileY * TILE - cam.y) * rate;
  const halfW = VIEW.width / (2 * cam.zoom);
  const halfH = VIEW.height / (2 * cam.zoom);
  const margin = 2.5 * TILE;
  cam.x = Math.max(halfW - margin, Math.min(worldWidth * TILE - halfW + margin, cam.x));
  cam.y = Math.max(halfH - margin, Math.min(worldHeight * TILE - halfH + margin, cam.y));
}

export function cameraShake(cam, amount) {
  cam.shake = Math.max(cam.shake, amount);
}

export function cameraUpdate(cam, dt) {
  cam.shake = Math.max(0, cam.shake - dt * 26);
  cam.roll += (cam.rollTarget - cam.roll) * Math.min(1, dt * 5);
  if (Math.abs(cam.rollTarget) < 0.0005) cam.rollTarget *= 0.82;
}

/** Apply the world transform. The HUD is drawn after this is reset. */
export function applyWorldTransform(ctx, cam, time) {
  const shakeX = Math.sin(time * 71.3) * cam.shake;
  const shakeY = Math.cos(time * 59.1) * cam.shake * 0.7;
  ctx.translate(VIEW.width / 2 + shakeX, VIEW.height / 2 + shakeY);
  ctx.rotate(cam.roll);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
}

export function screenToWorld(cam, sx, sy) {
  const cos = Math.cos(-cam.roll);
  const sin = Math.sin(-cam.roll);
  const dx = (sx - VIEW.width / 2) / cam.zoom;
  const dy = (sy - VIEW.height / 2) / cam.zoom;
  return {
    x: cam.x + dx * cos - dy * sin,
    y: cam.y + dx * sin + dy * cos,
  };
}

export function worldToScreen(cam, wx, wy) {
  const cos = Math.cos(cam.roll);
  const sin = Math.sin(cam.roll);
  const dx = (wx - cam.x) * cam.zoom;
  const dy = (wy - cam.y) * cam.zoom;
  return { x: VIEW.width / 2 + dx * cos - dy * sin, y: VIEW.height / 2 + dx * sin + dy * cos };
}

/** The tile range on screen, with a margin, so the block painter only touches what is visible. */
export function visibleTiles(cam) {
  const halfW = VIEW.width / (2 * cam.zoom);
  const halfH = VIEW.height / (2 * cam.zoom);
  return {
    x0: Math.floor((cam.x - halfW) / TILE) - 1,
    x1: Math.ceil((cam.x + halfW) / TILE) + 1,
    y0: Math.floor((cam.y - halfH) / TILE) - 1,
    y1: Math.ceil((cam.y + halfH) / TILE) + 1,
  };
}

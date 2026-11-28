// Debris, dust and sparks. Everything is a few coloured rectangles in world tiles, thrown out when
// a block breaks, when grit pours, when a prism is lifted and when gravity is turned over.
import { BLOCKS, TILE } from './config.js';

const DEBRIS = {
  1: ['#6faf5d', '#8fd07a', '#4d7f47'],
  2: ['#8a5b3d', '#a97651', '#6b4430'],
  3: ['#5d6a80', '#7b8aa3', '#434e63'],
  4: ['#d8c48d', '#efdfa9', '#b59f6c'],
  5: ['#7cf3e2', '#ffffff', '#b7fff5'],
  6: ['#ff8a4a', '#ffb36b', '#ff5a3c'],
  7: ['#2f3040', '#4c4e68'],
};

export function createParticles() {
  const list = [];
  let clock = 0;

  function push(particle) {
    if (list.length > 420) list.shift();
    list.push(particle);
  }

  function spark(x, y, vx, vy, life, color, size, gravity = 1, kind = 'chip') {
    push({ x, y, vx, vy, life, max: life, color, size, gravity, kind, spin: Math.random() * 6.28 });
  }

  const pick = (id) => DEBRIS[id] ?? DEBRIS[3];

  /** Chips of the block that just came out, thrown against gravity. */
  function dig(cx, cy, id) {
    const colors = pick(id);
    for (let i = 0; i < 9; i += 1) {
      const a = Math.random() * 6.283;
      const s = 1.6 + Math.random() * 3.1;
      spark(cx + 0.5, cy + 0.5, Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.5 - 1.2, 0.34 + Math.random() * 0.32,
        colors[i % colors.length], 2 + Math.random() * 3, 1.3, 'chip');
    }
  }

  /** A puff of dust at a placed block, and the little click of it settling. */
  function place(cx, cy, id) {
    const colors = pick(id);
    for (let i = 0; i < 5; i += 1) {
      const a = Math.random() * 6.283;
      spark(cx + 0.5 + Math.cos(a) * 0.3, cy + 0.5 + Math.sin(a) * 0.3, Math.cos(a) * 0.8, Math.sin(a) * 0.6 - 0.5,
        0.22, colors[i % colors.length], 2, 0.4, 'chip');
    }
  }

  /** A burst of prism light, and a ring that widens as it fades. */
  function gem(cx, cy) {
    for (let i = 0; i < 26; i += 1) {
      const a = Math.random() * 6.283;
      const s = 2 + Math.random() * 4.5;
      spark(cx + 0.5, cy + 0.5, Math.cos(a) * s, Math.sin(a) * s, 0.55 + Math.random() * 0.5,
        DEBRIS[5][i % 3], 2 + Math.random() * 2.5, 0.15, 'spark');
    }
    push({ x: cx + 0.5, y: cy + 0.5, vx: 0, vy: 0, life: 0.6, max: 0.6, color: '#b7fff5', size: 4, gravity: 0, kind: 'ring' });
  }

  /** Dust streaming the way gravity just went; a little ring of it, so the flip is felt. */
  function flip(cx, cy, gravity) {
    for (let i = 0; i < 26; i += 1) {
      const a = Math.random() * 6.283;
      const r = 0.2 + Math.random() * 0.5;
      spark(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a) * (0.4 + Math.random()),
        -gravity * (1.4 + Math.random() * 3.6), 0.4 + Math.random() * 0.5, i % 4 === 0 ? '#ffe2b0' : '#c9c3e0',
        1.5 + Math.random() * 2, 0.2, 'dust');
    }
    push({ x: cx, y: cy, vx: 0, vy: 0, life: 0.5, max: 0.5, color: '#ffe2b0', size: 6, gravity: 0, kind: 'ring' });
  }

  function land(cx, cy, gravity) {
    for (let i = 0; i < 8; i += 1) {
      spark(cx + (Math.random() - 0.5) * 0.9, cy, (Math.random() - 0.5) * 2.4, -gravity * Math.random() * 1.2,
        0.28, '#cfc6bb', 1.5 + Math.random() * 2, 0.5, 'dust');
    }
  }

  function win(cx, cy) {
    for (let i = 0; i < 70; i += 1) {
      const a = Math.random() * 6.283;
      const s = 3 + Math.random() * 8;
      spark(cx, cy, Math.cos(a) * s, Math.sin(a) * s, 1 + Math.random() * 1.1,
        DEBRIS[5][i % 3], 2 + Math.random() * 3, 0.35, 'spark');
    }
  }

  function update(dt, gravity) {
    clock += dt;
    const down = gravity >= 0 ? 1 : -1;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      if (p.kind === 'ring') continue;
      p.vy += down * 17 * p.gravity * dt;
      p.vx *= 1 - 1.6 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += dt * 4;
    }
  }

  function draw(ctx, light) {
    for (const p of list) {
      const t = Math.max(0, p.life / p.max);
      ctx.globalAlpha = Math.min(1, t * 1.6);
      if (p.kind === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x * TILE, p.y * TILE, (1 - t) * 42 + 6, 0, 6.283);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        continue;
      }
      const size = p.size * (p.kind === 'spark' ? 1 : Math.min(1, t + 0.25));
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillRect(p.x * TILE - size / 2, p.y * TILE - size / 2, size, size);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.save();
        ctx.translate(p.x * TILE, p.y * TILE);
        ctx.rotate(p.spin);
        ctx.fillRect(-size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  return { list, dig, place, gem, flip, land, win, update, draw };
}

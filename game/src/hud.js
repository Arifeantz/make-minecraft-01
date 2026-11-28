// Everything drawn over the sky: the prism count, the clock, the gravity badge, the hotbar, the
// title card and the two endings. All text, diamonds and block icons are drawn here.
import { HOTBAR, MODE_PLAY, PRISM_COUNT, VIEW } from './config.js';

const DISPLAY = '"Baloo 2", "DejaVu Sans", sans-serif';
const MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';
const INK = '#f7f0ff';
const DIM = 'rgba(238,230,255,0.62)';
const ACCENT = '#7cf3e2';
const WARM = '#ffd39a';

export function formatTime(seconds) {
  const t = Math.max(0, seconds);
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const tenths = Math.floor((t * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, { alpha = 0.5, radius = 14, border = 'rgba(255,255,255,0.12)' } = {}) {
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = `rgba(14,13,28,${alpha})`;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function write(ctx, text, x, y, {
  size = 14, weight = 600, color = INK, align = 'left', family = DISPLAY, baseline = 'alphabetic', spacing = '0px',
} = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function keyCap(ctx, label, x, y, w, h, align = 'center') {
  panel(ctx, x, y, w, h, { alpha: 0.55, radius: 6, border: 'rgba(255,255,255,0.2)' });
  write(ctx, label, align === 'center' ? x + w / 2 : x + 8, y + h / 2 + 1, {
    size: 12, weight: 700, color: INK, align, family: MONO, baseline: 'middle',
  });
}

/** The game's mark: a faceted four-sided prism. */
export function drawPrism(ctx, cx, cy, r, filled, time = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.74, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.74, cy);
  ctx.closePath();
  if (filled) {
    const glow = 0.55 + 0.45 * Math.sin(time * 3);
    ctx.shadowColor = ACCENT;
    ctx.shadowBlur = 10 + glow * 7;
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, '#e8fffb');
    grad.addColorStop(0.45, ACCENT);
    grad.addColorStop(1, '#39b7bd');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx - r * 0.2, cy);
    ctx.lineTo(cx, cy + r * 0.42);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,235,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

const CUBE = {
  [2]: { top: '#a97651', left: '#7c4f34', right: '#5f3a27' },
  [3]: { top: '#7e8ca6', left: '#5b6780', right: '#414b60' },
  [4]: { top: '#efe0b2', left: '#cdb581', right: '#a89264' },
};

function drawCube(ctx, id, cx, cy, size) {
  const colors = CUBE[id] ?? CUBE[3];
  const h = size / 2;
  const top = size * 0.26;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(h, -h + top);
  ctx.lineTo(0, -h + top * 2);
  ctx.lineTo(-h, -h + top);
  ctx.closePath();
  ctx.fillStyle = colors.top;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-h, -h + top);
  ctx.lineTo(0, -h + top * 2);
  ctx.lineTo(0, h);
  ctx.lineTo(-h, h - top);
  ctx.closePath();
  ctx.fillStyle = colors.left;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(h, -h + top);
  ctx.lineTo(0, -h + top * 2);
  ctx.lineTo(0, h);
  ctx.lineTo(h, h - top);
  ctx.closePath();
  ctx.fillStyle = colors.right;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-h * 0.35, -h + top * 1.1, 2, 2);
  ctx.fillRect(h * 0.2, -h * 0.1, 2, 2);
  ctx.restore();
}

function drawGravityBadge(ctx, game) {
  const { run, player } = game;
  const w = 238;
  const x = VIEW.width / 2 - w / 2;
  const y = 24;
  const flipping = Boolean(player.state.spin);
  const up = run.gravity < 0;
  panel(ctx, x, y, w, 44, { alpha: 0.52, radius: 22 });
  if (flipping) {
    const pulse = 0.55 + 0.45 * Math.sin(run.titleTime * 22);
    ctx.strokeStyle = `rgba(124,243,226,${0.35 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, 44, 22);
    ctx.stroke();
  }
  // An arrow that points the way everything now falls.
  const ax = x + 24;
  const ay = y + 22;
  ctx.save();
  ctx.translate(ax, ay + (up ? -1 : 1) * (flipping ? Math.sin(run.titleTime * 24) * 3 : 0));
  ctx.beginPath();
  if (up) {
    ctx.moveTo(0, -9);
    ctx.lineTo(8, 4);
    ctx.lineTo(2, 4);
    ctx.lineTo(2, 9);
    ctx.lineTo(-2, 9);
    ctx.lineTo(-2, 4);
    ctx.lineTo(-8, 4);
  } else {
    ctx.moveTo(0, 9);
    ctx.lineTo(8, -4);
    ctx.lineTo(2, -4);
    ctx.lineTo(2, -9);
    ctx.lineTo(-2, -9);
    ctx.lineTo(-2, -4);
    ctx.lineTo(-8, -4);
  }
  ctx.closePath();
  ctx.fillStyle = flipping ? ACCENT : up ? WARM : 'rgba(236,228,255,0.9)';
  ctx.fill();
  ctx.restore();
  write(ctx, flipping ? 'GRAVITY TURNING' : up ? 'GRAVITY UP' : 'GRAVITY DOWN', x + 44, y + 28, {
    size: 14, weight: 700, color: up || flipping ? WARM : INK, spacing: '1.4px',
  });
  keyCap(ctx, 'F', x + w - 42, y + 11, 26, 22);
}

function drawCompass(ctx, game) {
  const { run, player, world } = game;
  const c = player.center();
  const near = world.nearestPrism(c.x, c.y);
  if (!near) return;
  const dx = near.x + 0.5 - c.x;
  const dy = near.y + 0.5 - c.y;
  const angle = Math.atan2(dy, dx);
  const w = 196;
  const x = VIEW.width / 2 - w / 2;
  const y = 76;
  panel(ctx, x, y, w, 30, { alpha: 0.38, radius: 15, border: 'rgba(255,255,255,0.08)' });
  drawPrism(ctx, x + 18, y + 15, 7, true, run.titleTime);
  write(ctx, `NEAREST  ${near.distance.toFixed(1)}`, x + 34, y + 20, {
    size: 11, weight: 600, color: DIM, spacing: '1px',
  });
  ctx.save();
  ctx.translate(x + w - 22, y + 15);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-4, -5);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fillStyle = ACCENT;
  ctx.fill();
  ctx.restore();
}

function drawPrismPanel(ctx, game) {
  const { run } = game;
  panel(ctx, 24, 24, 240, 78, { alpha: 0.5 });
  write(ctx, 'PRISMS', 44, 50, { size: 11, weight: 700, color: DIM, spacing: '3px' });
  for (let i = 0; i < PRISM_COUNT; i += 1) {
    drawPrism(ctx, 48 + i * 26, 78, 9, i < run.prisms, run.titleTime + i * 0.4);
  }
  write(ctx, `${run.prisms} / ${PRISM_COUNT}`, 246, 87, {
    size: 19, weight: 700, color: run.prisms === PRISM_COUNT ? ACCENT : INK, align: 'right', family: MONO,
  });
}

function drawClockPanel(ctx, game) {
  const { run } = game;
  const x = VIEW.width - 234;
  panel(ctx, x, 24, 210, 78, { alpha: 0.5 });
  write(ctx, 'TIME', x + 190, 50, { size: 11, weight: 700, color: DIM, align: 'right', spacing: '3px' });
  write(ctx, formatTime(run.time), x + 190, 80, { size: 24, weight: 700, color: INK, align: 'right', family: MONO });
  if (run.best > 0) {
    write(ctx, `BEST ${formatTime(run.best)}`, x + 190, 96, { size: 9, weight: 600, color: DIM, align: 'right', family: MONO, spacing: '0.5px' });
  }
}

function drawHotbar(ctx, game) {
  const { run } = game;
  const size = 54;
  const gap = 10;
  const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
  const x0 = VIEW.width / 2 - total / 2;
  const y = VIEW.height - 84;
  for (let i = 0; i < HOTBAR.length; i += 1) {
    const id = HOTBAR[i];
    const selected = i === run.slot;
    const x = x0 + i * (size + gap);
    const yy = y - (selected ? 5 : 0);
    panel(ctx, x, yy, size, size, {
      alpha: selected ? 0.72 : 0.45,
      radius: 12,
      border: selected ? 'rgba(124,243,226,0.85)' : 'rgba(255,255,255,0.12)',
    });
    drawCube(ctx, id, x + size / 2, yy + size / 2 + 1, 30);
    keyCap(ctx, String(i + 1), x + 5, yy + 5, 16, 15);
    write(ctx, `${run.pack[id] ?? 0}`, x + size - 6, yy + size - 6, {
      size: 11, weight: 700, color: run.pack[id] > 0 ? INK : '#ff9a86', align: 'right', family: MONO,
    });
  }
  write(ctx, 'CLICK DIG  ·  RIGHT CLICK PLACE  ·  1 2 3 BLOCKS', VIEW.width / 2, VIEW.height - 18, {
    size: 10, weight: 600, color: 'rgba(238,232,255,0.4)', align: 'center', spacing: '1px',
  });
}

function drawHint(ctx, game) {
  const { run } = game;
  if (run.seenFlip || run.mode !== MODE_PLAY || run.time > 40) return;
  const pulse = 0.55 + 0.45 * Math.sin(run.titleTime * 3.2);
  ctx.globalAlpha = pulse;
  write(ctx, 'F — FLIP GRAVITY AND FALL UP', VIEW.width / 2, 132, {
    size: 12, weight: 700, color: WARM, align: 'center', spacing: '1.6px',
  });
  ctx.globalAlpha = 1;
}

function drawMessage(ctx, game) {
  const { run } = game;
  if (run.messageTime <= 0 || !run.message) return;
  const alpha = Math.min(1, run.messageTime * 2.4);
  const text = run.message;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 15px ${DISPLAY}`;
  const w = Math.min(620, ctx.measureText(text).width + 48);
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height - 128;
  panel(ctx, x, y, w, 36, { alpha: 0.62, radius: 18, border: 'rgba(255,255,255,0.14)' });
  write(ctx, text, VIEW.width / 2, y + 23, { size: 15, weight: 600, color: INK, align: 'center' });
  ctx.restore();
}

export function drawHud(ctx, game) {
  drawPrismPanel(ctx, game);
  drawClockPanel(ctx, game);
  drawGravityBadge(ctx, game);
  drawCompass(ctx, game);
  drawHint(ctx, game);
  drawHotbar(ctx, game);
  drawMessage(ctx, game);
  write(ctx, 'R RESTART   ·   P PAUSE   ·   M SOUND', VIEW.width - 24, VIEW.height - 40, {
    size: 10, weight: 600, color: 'rgba(238,232,255,0.42)', align: 'right', spacing: '0.8px',
  });
  if (game.audio.muted) {
    write(ctx, 'SOUND OFF', VIEW.width - 24, 126, { size: 10, weight: 700, color: DIM, align: 'right', spacing: '2px' });
  }
}

export function drawCrosshair(ctx, mouse, inReach) {
  const color = inReach ? 'rgba(232,255,250,0.92)' : 'rgba(255,150,130,0.9)';
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 3, 0, 6.283);
  ctx.stroke();
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    ctx.beginPath();
    ctx.moveTo(mouse.x + dx * 7, mouse.y + dy * 7);
    ctx.lineTo(mouse.x + dx * 11, mouse.y + dy * 11);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTitle(ctx, game) {
  const { run } = game;
  const cx = VIEW.width / 2;
  const pulse = 0.5 + 0.5 * Math.sin(run.titleTime * 2.4);

  // Scrims so the words sit on the sky rather than fight the islands.
  const top = ctx.createLinearGradient(0, 0, 0, 150);
  top.addColorStop(0, 'rgba(8,7,18,0.55)');
  top.addColorStop(1, 'rgba(8,7,18,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, VIEW.width, 150);
  const bottom = ctx.createLinearGradient(0, VIEW.height - 210, 0, VIEW.height);
  bottom.addColorStop(0, 'rgba(8,7,18,0)');
  bottom.addColorStop(1, 'rgba(8,7,18,0.55)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, VIEW.height - 210, VIEW.width, 210);

  write(ctx, 'A GRAVITY-FLIPPED QUARRY', cx, 168, {
    size: 13, weight: 700, color: 'rgba(255,238,215,0.72)', align: 'center', spacing: '4px',
  });

  // The wordmark: two weights of light, FLIP over QUARRY, split by a prism.
  ctx.save();
  ctx.font = `900 104px ${DISPLAY}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  const flip = 'FLIP';
  const quarry = 'QUARRY';
  const gap = 34;
  const w1 = ctx.measureText(flip).width;
  const w2 = ctx.measureText(quarry).width;
  const total = w1 + gap + w2;
  const left = cx - total / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(10,9,24,0.55)';
  ctx.fillText(flip, left, 297);
  ctx.fillText(quarry, left + w1 + gap, 297);
  const grad = ctx.createLinearGradient(0, 210, 0, 300);
  grad.addColorStop(0, '#fffaf0');
  grad.addColorStop(0.55, '#ffe4b8');
  grad.addColorStop(1, '#ffc98c');
  ctx.fillStyle = grad;
  ctx.fillText(flip, left, 293);
  const grad2 = ctx.createLinearGradient(0, 210, 0, 300);
  grad2.addColorStop(0, '#e9fffc');
  grad2.addColorStop(0.55, '#8ff8e8');
  grad2.addColorStop(1, '#43cfd2');
  ctx.fillStyle = grad2;
  ctx.fillText(quarry, left + w1 + gap, 293);
  ctx.restore();
  drawPrism(ctx, left + w1 + gap / 2, 238, 15, true, run.titleTime);

  write(ctx, 'DIG  DOWN   ·   FALL  UP   ·   SIX  PRISMS', cx, 336, {
    size: 18, weight: 700, color: WARM, align: 'center', spacing: '3px',
  });
  write(ctx, 'Two islands hang back to back, and the prisms are buried away from the sky.', cx, 366, {
    size: 15, weight: 500, color: 'rgba(244,238,255,0.82)', align: 'center',
  });
  write(ctx, 'Three sleep below the moss, three above the far ceiling. Turn gravity over to reach them.', cx, 388, {
    size: 15, weight: 500, color: 'rgba(244,238,255,0.82)', align: 'center',
  });

  panel(ctx, cx - 322, 414, 644, 96, { alpha: 0.4, radius: 16 });
  const rows = [
    ['A / D', 'MOVE'], ['SPACE', 'JUMP'], ['F', 'FLIP GRAVITY'],
    ['CLICK', 'DIG'], ['RIGHT CLICK', 'PLACE'], ['1 / 2 / 3', 'BLOCKS'],
  ];
  rows.forEach(([key, label], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = cx - 286 + col * 208;
    const y = 430 + row * 40;
    write(ctx, key, x, y + 13, { size: 11, weight: 700, color: ACCENT, family: MONO, spacing: '0.5px' });
    write(ctx, label, x + 92, y + 13, { size: 11, weight: 700, color: DIM, spacing: '1.4px' });
  });

  ctx.save();
  ctx.globalAlpha = 0.6 + pulse * 0.4;
  panel(ctx, cx - 176, 548, 352, 46, { alpha: 0.6, radius: 23, border: 'rgba(124,243,226,0.6)' });
  write(ctx, 'PRESS  ENTER  TO  DIG  IN', cx, 577, {
    size: 17, weight: 700, color: '#eafffb', align: 'center', spacing: '2px',
  });
  ctx.restore();

  if (run.best > 0) {
    write(ctx, `BEST RUN  ${formatTime(run.best)}`, cx, 626, {
      size: 12, weight: 600, color: DIM, align: 'center', family: MONO, spacing: '1px',
    });
  }
  write(ctx, 'An original floating-block sandbox', cx, VIEW.height - 20, {
    size: 10, weight: 600, color: 'rgba(244,238,255,0.35)', align: 'center', spacing: '1px',
  });
}

function statRow(ctx, x, y, w, items) {
  const step = w / items.length;
  items.forEach(([label, value, color], i) => {
    const cx = x + step * i + step / 2;
    write(ctx, label, cx, y, { size: 9, weight: 700, color: DIM, align: 'center', spacing: '2px' });
    write(ctx, value, cx, y + 26, { size: 20, weight: 700, color: color ?? INK, align: 'center', family: MONO });
  });
}

export function drawWin(ctx, game, best) {
  const { run } = game;
  const cx = VIEW.width / 2;
  ctx.fillStyle = 'rgba(7,7,18,0.35)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 640;
  const h = 336;
  const x = cx - w / 2;
  const y = 150;
  ctx.save();
  ctx.shadowColor = 'rgba(124,243,226,0.35)';
  ctx.shadowBlur = 42;
  panel(ctx, x, y, w, h, { alpha: 0.72, radius: 20, border: 'rgba(124,243,226,0.45)' });
  ctx.restore();
  write(ctx, 'THE  QUARRY  IS  EMPTIED', cx, y + 48, {
    size: 12, weight: 700, color: ACCENT, align: 'center', spacing: '4px',
  });
  write(ctx, 'ALL SIX PRISMS', cx, y + 114, {
    size: 54, weight: 900, color: '#fff6e6', align: 'center', spacing: '1px',
  });
  write(ctx, formatTime(run.time), cx, y + 186, {
    size: 54, weight: 700, color: ACCENT, align: 'center', family: MONO,
  });
  if (run.newBest) {
    panel(ctx, cx - 52, y + 204, 104, 24, { alpha: 0.5, radius: 12, border: 'rgba(255,211,154,0.6)' });
    write(ctx, 'NEW BEST', cx, y + 221, { size: 10, weight: 700, color: WARM, align: 'center', spacing: '2px' });
  }
  statRow(ctx, x + 80, y + 244, w - 160, [
    ['BEST', formatTime(best), WARM],
    ['FLIPS', `${run.flips}`, INK],
    ['LEFT', '0', DIM],
  ]);
  const pulse = 0.55 + 0.45 * Math.sin(run.titleTime * 2.4);
  ctx.globalAlpha = pulse;
  write(ctx, 'PRESS  ENTER  TO  FLIP  AGAIN', cx, y + h + 48, {
    size: 16, weight: 700, color: INK, align: 'center', spacing: '2px',
  });
  ctx.globalAlpha = 1;
}

export function drawLose(ctx, game) {
  const { run } = game;
  const cx = VIEW.width / 2;
  ctx.fillStyle = run.cause === 'ember' ? 'rgba(38,8,8,0.45)' : 'rgba(7,7,20,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 288;
  const x = cx - w / 2;
  const y = 190;
  panel(ctx, x, y, w, h, {
    alpha: 0.76,
    radius: 20,
    border: run.cause === 'ember' ? 'rgba(255,138,74,0.5)' : 'rgba(160,190,255,0.35)',
  });
  write(ctx, run.cause === 'ember' ? 'THE EMBERS TOOK YOU' : 'LOST TO THE OPEN SKY', cx, y + 68, {
    size: 32, weight: 900, color: run.cause === 'ember' ? '#ffb08a' : '#dbe6ff', align: 'center', spacing: '1px',
  });
  write(ctx, run.cause === 'ember'
    ? 'Ember pockets glow under the stone. Dig around them, never into them.'
    : 'A step off the island is a long fall. Build out with blocks if the far side is worth it.', cx, y + 104, {
    size: 14, weight: 500, color: 'rgba(240,235,255,0.75)', align: 'center',
  });
  statRow(ctx, x + 70, y + 148, w - 140, [
    ['TIME', formatTime(run.time)],
    ['PRISMS', `${run.prisms} / ${PRISM_COUNT}`],
    ['FLIPS', `${run.flips}`],
  ]);
  const pulse = 0.55 + 0.45 * Math.sin(run.titleTime * 2.4);
  ctx.globalAlpha = pulse;
  write(ctx, 'PRESS  ENTER  TO  TRY  AGAIN', cx, y + h + 44, {
    size: 16, weight: 700, color: INK, align: 'center', spacing: '2px',
  });
  ctx.globalAlpha = 1;
}

export function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(8,8,20,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  panel(ctx, cx - 210, 270, 420, 170, { alpha: 0.75, radius: 18 });
  write(ctx, 'PAUSED', cx, 326, { size: 40, weight: 900, color: INK, align: 'center', spacing: '4px' });
  write(ctx, 'P  OR  ENTER  TO  KEEP  DIGGING', cx, 366, {
    size: 12, weight: 700, color: DIM, align: 'center', spacing: '2px',
  });
  write(ctx, `${game.run.prisms} / ${PRISM_COUNT} prisms  ·  ${formatTime(game.run.time)}`, cx, 400, {
    size: 13, weight: 600, color: ACCENT, align: 'center', family: MONO,
  });
}

export function drawVignette(ctx) {
  const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(4,4,12,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}


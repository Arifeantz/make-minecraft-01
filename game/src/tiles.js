// Painting the quarry, block by block: grain, strata, grass teeth and a rim of sky-light on every
// edge that faces open air. Blocks are drawn only where the camera can see them.
import { AIR, CORE, EMBER, GRIT, LOAM, MOSS, PRISM, SLATE, TILE } from './config.js';
import { hashCell } from './random.js';

const BASE = {
  [MOSS]: '#5f9c4f',
  [LOAM]: '#8a5b3d',
  [SLATE]: '#59657c',
  [GRIT]: '#d5bf8a',
  [CORE]: '#252636',
  [PRISM]: '#151827',
  [EMBER]: '#2a1a24',
};

const DETAIL = {
  [LOAM]: ['#6f4630', '#a97651', '#7d5136'],
  [SLATE]: ['#465267', '#75849d', '#3b4559'],
  [GRIT]: ['#b8a171', '#ecdca9', '#c9b37e'],
  [CORE]: ['#3c3f5a', '#565b7e'],
  [MOSS]: ['#4c8042', '#86c96e', '#3f6b39'],
};

/** Fill a whole visible band of the quarry. */
export function drawQuarry(ctx, world, light, area) {
  const x0 = Math.max(0, area.x0);
  const x1 = Math.min(world.width - 1, area.x1);
  const y0 = Math.max(0, area.y0);
  const y1 = Math.min(world.height - 1, area.y1);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const id = world.get(x, y);
      if (id === AIR) continue;
      paintTile(ctx, world, light, x, y, id);
    }
  }
}

function paintTile(ctx, world, light, x, y, id) {
  const px = x * TILE;
  const py = y * TILE;
  const openUp = !world.solid(x, y - 1);
  const openDown = !world.solid(x, y + 1);
  const openLeft = !world.solid(x - 1, y);
  const openRight = !world.solid(x + 1, y);
  const lightHere = light.at(x, y);
  const grain = (salt) => hashCell(x, y, salt);

  ctx.fillStyle = BASE[id];
  ctx.fillRect(px, py, TILE, TILE);

  if (id === MOSS) {
    ctx.fillStyle = '#7cc267';
    if (openUp) {
      ctx.fillRect(px, py, TILE, TILE * 0.4);
      ctx.fillStyle = '#a2de86';
      ctx.fillRect(px, py, TILE, 3);
      // Little teeth of grass hanging off the crown.
      for (let i = 0; i < 4; i += 1) {
        const tx = px + 3 + grain(i + 3) * (TILE - 9);
        ctx.fillStyle = i % 2 ? '#8ed276' : '#6db35c';
        ctx.fillRect(tx, py + TILE * 0.38, 2, 3 + grain(i + 9) * 4);
      }
    } else if (openDown) {
      ctx.fillStyle = '#6fb75d';
      ctx.fillRect(px, py + TILE * 0.58, TILE, TILE * 0.42);
      ctx.fillStyle = '#9ada80';
      ctx.fillRect(px, py + TILE - 3, TILE, 3);
    }
    if (openLeft) {
      ctx.fillStyle = 'rgba(160,224,134,0.35)';
      ctx.fillRect(px, py, 2, TILE);
    }
    if (openRight) {
      ctx.fillStyle = 'rgba(46,84,40,0.4)';
      ctx.fillRect(px + TILE - 2, py, 2, TILE);
    }
    for (let i = 0; i < 4; i += 1) {
      const gx = px + 2 + grain(i + 20) * (TILE - 5);
      const gy = py + TILE * (openDown ? 0.66 : 0.45) + grain(i + 40) * TILE * 0.42;
      ctx.fillStyle = i % 2 ? '#4d8143' : '#96d47c';
      ctx.fillRect(gx, gy, 2 + (i % 2), 2);
    }
  } else if (id === PRISM) {
    // A dark socket; the prism itself is drawn live, so it always glows.
    ctx.fillStyle = '#101322';
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = 'rgba(124,243,226,0.10)';
    ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
  } else if (id === EMBER) {
    ctx.fillStyle = '#241724';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(255,138,74,0.18)';
    ctx.fillRect(px + 3, py + TILE * 0.4, TILE - 6, TILE * 0.55);
  } else if (id === GRIT) {
    ctx.fillStyle = 'rgba(255,244,206,0.22)';
    ctx.fillRect(px, py, TILE, 2);
    const dots = 8;
    for (let i = 0; i < dots; i += 1) {
      const gx = px + 2 + grain(i + 1) * (TILE - 4);
      const gy = py + 2 + grain(i + 31) * (TILE - 4);
      ctx.fillStyle = i % 3 === 0 ? '#b19968' : '#efe0b2';
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  } else if (id === SLATE) {
    for (let i = 0; i < 2; i += 1) {
      const bandY = py + TILE * (0.22 + i * 0.42 + grain(i + 5) * 0.12);
      ctx.fillStyle = 'rgba(31,37,53,0.5)';
      ctx.fillRect(px, bandY, TILE, 2);
      ctx.fillStyle = 'rgba(132,146,171,0.22)';
      ctx.fillRect(px, bandY + 2, TILE, 1);
    }
    for (let i = 0; i < 3; i += 1) {
      const gx = px + 3 + grain(i + 11) * (TILE - 6);
      const gy = py + 3 + grain(i + 23) * (TILE - 6);
      ctx.fillStyle = i === 0 ? '#7c8ba4' : '#454f64';
      ctx.fillRect(gx, gy, 2, 2);
    }
    if (grain(3) > 0.62) {
      ctx.strokeStyle = 'rgba(30,35,49,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + grain(4) * TILE, py);
      ctx.lineTo(px + grain(5) * TILE, py + TILE);
      ctx.stroke();
    }
  } else if (id === LOAM) {
    for (let i = 0; i < 6; i += 1) {
      const gx = px + 2 + grain(i + 2) * (TILE - 5);
      const gy = py + 2 + grain(i + 18) * (TILE - 5);
      ctx.fillStyle = DETAIL[LOAM][i % 3];
      ctx.fillRect(gx, gy, 2 + (i % 2), 2);
    }
    ctx.fillStyle = 'rgba(58,35,23,0.4)';
    ctx.fillRect(px, py + TILE - 2, TILE, 2);
  } else if (id === CORE) {
    for (let i = 0; i < 3; i += 1) {
      const gx = px + 4 + grain(i + 7) * (TILE - 9);
      const gy = py + 4 + grain(i + 27) * (TILE - 9);
      ctx.fillStyle = DETAIL[CORE][i % 2];
      ctx.fillRect(gx, gy, 2, 2);
    }
    ctx.fillStyle = 'rgba(10,10,18,0.45)';
    ctx.fillRect(px, py + TILE - 3, TILE, 3);
  }

  // Ambient occlusion: every seam where two blocks meet sits a little deeper.
  ctx.fillStyle = 'rgba(8,9,18,0.12)';
  if (!openUp) ctx.fillRect(px, py, TILE, 3);
  if (!openDown) ctx.fillRect(px, py + TILE - 3, TILE, 3);
  if (!openLeft) ctx.fillRect(px, py, 3, TILE);
  if (!openRight) ctx.fillRect(px + TILE - 3, py, 3, TILE);

  // Depth: the further from open sky, the darker the face.
  const dark = Math.min(0.82, Math.max(0, 1 - Math.pow(lightHere, 0.6)) * 0.9);
  if (dark > 0.01) {
    ctx.globalAlpha = dark;
    ctx.fillStyle = '#0b0c1c';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.globalAlpha = 1;
  }

  // A warm rim wherever this cell looks into brighter air: the island's own outline.
  const rim = (nx, ny, side) => {
    const other = light.at(nx, ny);
    if (other <= lightHere + 0.22) return;
    const strength = Math.min(0.4, (other - lightHere) * 0.5);
    ctx.globalAlpha = strength;
    ctx.fillStyle = id === MOSS ? '#ffe6b8' : '#e9dcc4';
    if (side === 'up') ctx.fillRect(px, py, TILE, 2);
    else if (side === 'down') ctx.fillRect(px, py + TILE - 2, TILE, 2);
    else if (side === 'left') ctx.fillRect(px, py, 2, TILE);
    else ctx.fillRect(px + TILE - 2, py, 2, TILE);
    ctx.globalAlpha = 1;
  };
  if (openUp) rim(x, y - 1, 'up');
  if (openDown) rim(x, y + 1, 'down');
  if (openLeft) rim(x - 1, y, 'left');
  if (openRight) rim(x + 1, y, 'right');

  // The one-pixel grout that keeps the grid legible when everything is dark.
  ctx.fillStyle = 'rgba(5,6,14,0.16)';
  ctx.fillRect(px + TILE - 1, py, 1, TILE);
  ctx.fillRect(px, py + TILE - 1, TILE, 1);
}

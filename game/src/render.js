// The frame: a dusk sky with a ringed moon and slow clouds, the two islands painted block by
// block, prisms and embers glowing through the stone, the diver's lantern, and the screens on top.
import {
  AIR, EMBER, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON, PRISM, TILE, VIEW,
} from './config.js';
import { applyWorldTransform, visibleTiles } from './camera.js';
import { drawQuarry } from './tiles.js';
import { drawDiver, lanternPoint } from './character.js';
import {
  drawCrosshair, drawHud, drawLose, drawPause, drawTitle, drawVignette, drawWin,
} from './hud.js';
import { hashCell } from './random.js';

const STARS = Array.from({ length: 130 }, (_, i) => ({
  x: hashCell(i, 3, 11) * (VIEW.width + 240) - 120,
  y: hashCell(i, 7, 23) * 470 + 8,
  r: 0.6 + hashCell(i, 11, 5) * 1.8,
  phase: hashCell(i, 13, 9) * 6.283,
  tint: i % 6,
}));

const CLOUDS = [
  { tx: 22, ty: 25, w: 190, h: 44, a: 0.15, phase: 0.4, drift: 5 },
  { tx: 58, ty: 31, w: 250, h: 54, a: 0.13, phase: 1.9, drift: -4 },
  { tx: 76, ty: 23, w: 150, h: 36, a: 0.12, phase: 3.1, drift: 6 },
  { tx: 38, ty: 45, w: 300, h: 60, a: 0.1, phase: 5.2, drift: 3 },
  { tx: 12, ty: 36, w: 170, h: 40, a: 0.1, phase: 2.4, drift: 4 },
  { tx: 64, ty: 48, w: 210, h: 48, a: 0.08, phase: 0.9, drift: -3 },
];

const ISLETS = [
  { tx: 12.5, ty: 30, scale: 1, flip: false },
  { tx: 86, ty: 22, scale: 0.72, flip: true },
  { tx: 80, ty: 49, scale: 0.55, flip: false },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(game) {
    const { camera, run } = game;
    const time = run.titleTime;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#171332');
    grad.addColorStop(0.32, '#332a58');
    grad.addColorStop(0.56, '#5b3f68');
    grad.addColorStop(0.76, '#a2605f');
    grad.addColorStop(0.9, '#d58a63');
    grad.addColorStop(1, '#e8a573');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // A ringed lantern-moon, hung behind the upper island.
    const moonX = 1006 - (camera.x - 48 * TILE) * 0.05;
    const moonY = 136 - (camera.y - 29 * TILE) * 0.04;
    const halo = ctx.createRadialGradient(moonX, moonY, 30, moonX, moonY, 250);
    halo.addColorStop(0, 'rgba(255,236,205,0.30)');
    halo.addColorStop(0.5, 'rgba(255,216,180,0.09)');
    halo.addColorStop(1, 'rgba(255,216,180,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 260, moonY - 260, 520, 520);
    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.rotate(-0.3);
    ctx.strokeStyle = 'rgba(255,228,194,0.22)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 104, 26, 0, 0, 6.283);
    ctx.stroke();
    ctx.restore();
    const disc = ctx.createRadialGradient(moonX - 18, moonY - 20, 6, moonX, moonY, 62);
    disc.addColorStop(0, '#fff7e6');
    disc.addColorStop(0.72, '#f2dcbc');
    disc.addColorStop(1, '#d3b18f');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 60, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,120,104,0.14)';
    for (const [dx, dy, r] of [[-18, -12, 11], [16, 8, 8], [-4, 24, 6], [26, -22, 5]]) {
      ctx.beginPath();
      ctx.arc(moonX + dx, moonY + dy, r, 0, 6.283);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.rotate(-0.3);
    ctx.strokeStyle = 'rgba(255,235,206,0.3)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, 104, 26, 0, 0.12, Math.PI - 0.12);
    ctx.stroke();
    ctx.restore();

    // Stars in the upper half, each on its own small breath.
    for (const star of STARS) {
      const drift = (star.x - camera.x * 0.03) % (VIEW.width + 240);
      const sx = drift < -120 ? drift + VIEW.width + 240 : drift;
      const sy = star.y - (camera.y - 29 * TILE) * 0.02;
      const fade = Math.max(0, 1 - sy / 470);
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.8 + star.phase));
      ctx.globalAlpha = fade * twinkle * 0.85;
      ctx.fillStyle = star.tint === 0 ? '#ffe9c4' : star.tint === 1 ? '#cfe3ff' : '#ffffff';
      ctx.fillRect(sx, sy, star.r, star.r);
    }
    ctx.globalAlpha = 1;

    // Slow clouds lit from below, drifting across the gap.
    for (const cloud of CLOUDS) {
      const sx = VIEW.width / 2 + (cloud.tx * TILE - camera.x) * 0.5 + Math.sin(time * 0.08 + cloud.phase) * 26 + time * cloud.drift * 0.2;
      const sy = VIEW.height / 2 + (cloud.ty * TILE - camera.y) * 0.5;
      if (sx < -320 || sx > VIEW.width + 320) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(cloud.w / 100, cloud.h / 30);
      const cloudGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 100);
      cloudGrad.addColorStop(0, `rgba(255,216,190,${cloud.a})`);
      cloudGrad.addColorStop(0.55, `rgba(240,196,183,${cloud.a * 0.6})`);
      cloudGrad.addColorStop(1, 'rgba(240,196,183,0)');
      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 100, 30, 0, 0, 6.283);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(52, 6, 60, 20, 0, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }

    // Very distant islets, almost the colour of the sky.
    for (const islet of ISLETS) {
      const sx = VIEW.width / 2 + (islet.tx * TILE - camera.x) * 0.32;
      const sy = VIEW.height / 2 + (islet.ty * TILE - camera.y) * 0.32;
      if (sx < -150 || sx > VIEW.width + 150) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(islet.scale * (islet.flip ? 1 : 1), islet.scale * (islet.flip ? -1 : 1));
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = '#2b2745';
      ctx.beginPath();
      ctx.moveTo(-70, 0);
      ctx.quadraticCurveTo(-46, 16, -18, 30);
      ctx.quadraticCurveTo(0, 44, 24, 28);
      ctx.quadraticCurveTo(52, 12, 70, 0);
      ctx.quadraticCurveTo(30, -8, 0, -10);
      ctx.quadraticCurveTo(-34, -8, -70, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(138,180,120,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, -2, 58, 7, 0, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // A breath of warm air at the very bottom of the sky.
    const haze = ctx.createLinearGradient(0, VIEW.height - 180, 0, VIEW.height);
    haze.addColorStop(0, 'rgba(255,170,120,0)');
    haze.addColorStop(1, 'rgba(255,170,120,0.12)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, VIEW.height - 180, VIEW.width, 180);
  }

  function drawPrisms(game) {
    const { world, run } = game;
    const time = run.titleTime;
    for (const gem of world.state.gems) {
      if (gem.taken) continue;
      const wx = (gem.x + 0.5) * TILE;
      const wy = (gem.y + 0.5) * TILE;
      const pulse = 0.7 + 0.3 * Math.sin(time * 2.1 + gem.x * 0.7);
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(wx, wy, 2, wx, wy, TILE * 3.4 * pulse);
      glow.addColorStop(0, 'rgba(150,255,240,0.5)');
      glow.addColorStop(0.45, 'rgba(90,220,220,0.16)');
      glow.addColorStop(1, 'rgba(90,220,220,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(wx - TILE * 3.5, wy - TILE * 3.5, TILE * 7, TILE * 7);
      ctx.globalCompositeOperation = 'source-over';

      const open = !world.solid(gem.x + 1, gem.y) || !world.solid(gem.x - 1, gem.y)
        || !world.solid(gem.x, gem.y + 1) || !world.solid(gem.x, gem.y - 1);
      if (open) {
        ctx.save();
        ctx.translate(wx, wy);
        const s = TILE * 0.46;
        const grad = ctx.createLinearGradient(-s, -s, s, s);
        grad.addColorStop(0, '#eafffb');
        grad.addColorStop(0.45, '#7cf3e2');
        grad.addColorStop(1, '#2f9fae');
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.25);
        ctx.lineTo(s * 0.78, 0);
        ctx.lineTo(0, s * 1.15);
        ctx.lineTo(-s * 0.78, 0);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.shadowColor = '#7cf3e2';
        ctx.shadowBlur = 18;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.25);
        ctx.lineTo(0, s * 1.15);
        ctx.lineTo(-s * 0.78, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fill();
        ctx.restore();
      } else {
        // Buried: only the light leaks through, a small cool star in the stone.
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(180,255,244,${0.35 + 0.3 * pulse})`;
        ctx.fillRect(wx - 1.5, wy - 1.5, 3, 3);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }

  function drawEmbers(game) {
    const { world, run, camera } = game;
    const area = visibleTiles(camera);
    const time = run.titleTime;
    for (let y = Math.max(0, area.y0); y <= Math.min(world.height - 1, area.y1); y += 1) {
      for (let x = Math.max(0, area.x0); x <= Math.min(world.width - 1, area.x1); x += 1) {
        if (world.get(x, y) !== EMBER) continue;
        const wx = (x + 0.5) * TILE;
        const wy = (y + 0.6) * TILE;
        const flicker = 0.75 + 0.25 * Math.sin(time * 3.4 + x * 1.7 + y * 0.8);
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(wx, wy, 2, wx, wy, TILE * 1.9 * flicker);
        glow.addColorStop(0, 'rgba(255,190,120,0.5)');
        glow.addColorStop(0.4, 'rgba(255,110,50,0.2)');
        glow.addColorStop(1, 'rgba(255,90,40,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(wx - TILE * 2, wy - TILE * 2, TILE * 4, TILE * 4);
        ctx.globalCompositeOperation = 'source-over';
        // A bubble of melted stone surfacing now and then.
        const bubble = hashCell(x, y, Math.floor(time * 2.2));
        if (bubble > 0.55) {
          ctx.fillStyle = 'rgba(255,220,160,0.55)';
          ctx.beginPath();
          ctx.arc(wx + (hashCell(x, y, 4) - 0.5) * TILE * 0.6, wy - (time * 2.2 % 1) * 6, 1.6 + bubble * 2, 0, 6.283);
          ctx.fill();
        }
      }
    }
  }

  function drawLantern(game) {
    const { player, run } = game;
    const p = lanternPoint(player);
    const flicker = 0.92 + 0.08 * Math.sin(run.titleTime * 8.3) + 0.04 * Math.sin(run.titleTime * 21.7);
    ctx.globalCompositeOperation = 'lighter';
    const wide = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, TILE * 7.6 * flicker);
    wide.addColorStop(0, 'rgba(255,206,140,0.30)');
    wide.addColorStop(0.35, 'rgba(255,184,110,0.12)');
    wide.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = wide;
    ctx.fillRect(p.x - TILE * 8, p.y - TILE * 8, TILE * 16, TILE * 16);
    const tight = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, TILE * 2.3 * flicker);
    tight.addColorStop(0, 'rgba(255,240,200,0.5)');
    tight.addColorStop(0.5, 'rgba(255,200,130,0.18)');
    tight.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = tight;
    ctx.fillRect(p.x - TILE * 2.5, p.y - TILE * 2.5, TILE * 5, TILE * 5);
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawAim(game, mouse) {
    const { run, world, player } = game;
    if (run.mode !== MODE_PLAY) return;
    const cell = game.cellAtScreen(mouse.x, mouse.y);
    if (!world.inside(cell.x, cell.y)) return;
    const inReach = player.reaches(cell.x, cell.y);
    const block = world.get(cell.x, cell.y);
    const px = cell.x * TILE;
    const py = cell.y * TILE;
    ctx.save();
    if (!inReach) {
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = '#ff927e';
    } else if (block === PRISM) {
      ctx.strokeStyle = '#b8fff6';
    } else if (block === AIR) {
      ctx.strokeStyle = 'rgba(124,243,226,0.9)';
    } else {
      ctx.strokeStyle = 'rgba(255,236,200,0.92)';
    }
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1.5, py + 1.5, TILE - 3, TILE - 3);
    ctx.globalAlpha = inReach ? 0.12 : 0.05;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.restore();
  }

  function drawFlipWash(game) {
    const { player, run } = game;
    const spin = player.state.spin;
    if (!spin) return;
    const p = Math.min(1, spin.t / spin.dur);
    const alpha = Math.sin(Math.PI * p) * 0.24;
    const up = run.gravity < 0;
    const wash = ctx.createLinearGradient(0, up ? 0 : VIEW.height, 0, up ? 230 : VIEW.height - 230);
    wash.addColorStop(0, up ? `rgba(124,243,226,${alpha})` : `rgba(255,170,110,${alpha})`);
    wash.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, up ? 0 : VIEW.height - 230, VIEW.width, 230);
  }

  function draw(game, mouse, best) {
    const { run } = game;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawSky(game);

    ctx.save();
    applyWorldTransform(ctx, game.camera, run.titleTime);
    drawQuarry(ctx, game.world, game.light, visibleTiles(game.camera));
    drawPrisms(game);
    drawEmbers(game);
    drawLantern(game);
    game.particles.draw(ctx);
    drawDiver(ctx, game.player, run.titleTime);
    drawAim(game, mouse);
    ctx.restore();

    drawFlipWash(game);

    if (run.mode === MODE_TITLE) {
      drawTitle(ctx, game);
      return;
    }

    drawVignette(ctx);
    ctx.save();
    applyWorldTransform(ctx, game.camera, run.titleTime);
    game.particles.draw(ctx);
    ctx.restore();

    drawHud(ctx, game);
    if (run.mode === MODE_WON) drawWin(ctx, game, best);
    else if (run.mode === MODE_LOST) drawLose(ctx, game);
    else if (run.mode === MODE_PAUSED) drawPause(ctx, game);
    else {
      const inReach = game.player.reaches(run.aim.x, run.aim.y);
      drawCrosshair(ctx, mouse, inReach);
    }
  }

  return { draw };
}

/** Kept for the test page: the sky is also the background of the loading screen. */
export { STARS as SKY_STARS };

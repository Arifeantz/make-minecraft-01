// The diver, drawn as shapes: a hooded lamplighter with a copper scarf and a lantern that is also
// the game's light. The same drawing is turned a half-circle when gravity is up.
import { PLAYER, TILE } from './config.js';

const SKIN = '#e8b892';
const CLOAK_DARK = '#174a52';
const CLOAK = '#2f7c80';
const CLOAK_LIGHT = '#59a9a4';
const SCARF = '#d98a52';
const BRASS = '#e8b25e';

/** Where the lantern hangs in world pixels, after the body's rotation. */
export function lanternPoint(player) {
  const b = player.body;
  const st = player.state;
  const cx = (b.x + PLAYER.width / 2) * TILE;
  const cy = (b.y + PLAYER.height / 2) * TILE;
  const lx = st.facing * 12;
  const ly = 2;
  const cos = Math.cos(st.angle);
  const sin = Math.sin(st.angle);
  return { x: cx + lx * cos - ly * sin, y: cy + lx * sin + ly * cos };
}

export function drawDiver(ctx, player, time) {
  const b = player.body;
  const st = player.state;
  const cx = (b.x + PLAYER.width / 2) * TILE;
  const cy = (b.y + PLAYER.height / 2) * TILE;
  const moving = Math.abs(b.vx) > 0.6;
  const swing = Math.sin(b.walk * 7.5) * (moving ? 1 : 0.15);
  const airborne = !b.onGround;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(st.angle);

  // A soft shadow of the cloak, then the scarf streaming behind.
  ctx.save();
  ctx.scale(st.facing, 1);
  ctx.beginPath();
  ctx.moveTo(-13, -2);
  ctx.quadraticCurveTo(-30, -6 + Math.sin(time * 5) * 3, -38, 3 + Math.sin(time * 5 + 1) * 4);
  ctx.quadraticCurveTo(-28, 6 + Math.sin(time * 5) * 2, -12, 6);
  ctx.closePath();
  ctx.fillStyle = SCARF;
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(-30, 2, 10, 2);
  ctx.restore();

  // Legs.
  ctx.save();
  ctx.translate(0, 13);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 6, 0);
    ctx.rotate(swing * side * 0.42 * (airborne ? -0.6 : 1));
    ctx.fillStyle = '#35505c';
    ctx.beginPath();
    ctx.roundRect(-4, 0, 8, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#263a44';
    ctx.beginPath();
    ctx.roundRect(-5, 10, 10, 5, 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Cloak.
  const cloakGrad = ctx.createLinearGradient(-14, -12, 14, 18);
  cloakGrad.addColorStop(0, CLOAK_LIGHT);
  cloakGrad.addColorStop(0.5, CLOAK);
  cloakGrad.addColorStop(1, CLOAK_DARK);
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.quadraticCurveTo(-16, 5, -13, 15);
  ctx.quadraticCurveTo(0, 18, 13, 15);
  ctx.quadraticCurveTo(16, 5, 12, -8);
  ctx.quadraticCurveTo(0, -14, -12, -8);
  ctx.closePath();
  ctx.fillStyle = cloakGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,40,44,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.quadraticCurveTo(-12, 4, -10, 12);
  ctx.quadraticCurveTo(-5, 6, -4, -8);
  ctx.closePath();
  ctx.fill();

  // Belt and buckle.
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(-12, 3, 24, 4);
  ctx.fillStyle = BRASS;
  ctx.fillRect(-2, 2, 5, 6);

  // Arms: the far one swings back, the near one holds the lantern out.
  ctx.save();
  ctx.translate(-8, -4);
  ctx.rotate(-swing * 0.5);
  ctx.fillStyle = '#2a666b';
  ctx.beginPath();
  ctx.roundRect(-3, 0, 6, 14, 3);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(9, -4);
  ctx.rotate(0.35 - swing * 0.25);
  ctx.fillStyle = '#367f84';
  ctx.beginPath();
  ctx.roundRect(-3, 0, 6, 15, 3);
  ctx.fill();
  ctx.restore();

  // Head: a hood with a shadowed face and two lamp-like eyes.
  ctx.beginPath();
  ctx.arc(0, -21, 12, Math.PI * 0.96, Math.PI * 2.04);
  ctx.quadraticCurveTo(12, -8, 0, -7);
  ctx.quadraticCurveTo(-12, -8, -12, -20);
  ctx.closePath();
  ctx.fillStyle = '#1f5a60';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -18, 8.5, 0, 6.283);
  ctx.fillStyle = '#20343c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -17, 6.4, Math.PI * 0.1, Math.PI * 0.9);
  ctx.fillStyle = SKIN;
  ctx.fill();
  ctx.fillStyle = '#ffd98f';
  const blink = Math.sin(time * 1.7) > 0.985 ? 0.4 : 1;
  ctx.fillRect(-3.6, -18, 2.4, 2.4 * blink);
  ctx.fillRect(1.2, -18, 2.4, 2.4 * blink);
  ctx.fillStyle = 'rgba(255,240,205,0.5)';
  ctx.fillRect(-10, -26, 7, 2);

  // Lantern: a little brass cage with a warm heart.
  ctx.save();
  ctx.translate(st.facing * 12, 2);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(4, -12);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-6, -12, 12, 15, 3);
  ctx.fillStyle = 'rgba(255,190,110,0.22)';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, 6.283);
  ctx.fillStyle = '#ffe9ad';
  ctx.fill();
  ctx.shadowColor = '#ffb45f';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, -4, 2.6, 0, 6.283);
  ctx.fillStyle = '#fff7d6';
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // A small grounded shadow under the boots, on whichever surface is the floor.
  if (b.onGround) {
    const footY = (PLAYER.height / 2) * TILE;
    const shadowY = cy + footY * Math.cos(st.angle);
    const shadowX = cx - footY * Math.sin(st.angle);
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#080a18';
    ctx.beginPath();
    ctx.ellipse(shadowX, shadowY, 17, 4, 0, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }
}

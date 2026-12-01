// Wick & Wind — everything the player sees, drawn on one canvas.
// The signature look: a dark indigo room, and the only real light is the flame itself.
// The darkness is a separate layer with a hole punched where the flame burns, so the
// light radius on screen IS the flame's health — no health bar is ever drawn.

import { FIELD, FLAME, PALETTE } from './config.js';
import { lightRadius, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const FONT_DISPLAY = '"Trebuchet MS", Verdana, sans-serif';
const FONT_BODY = 'Verdana, sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dark = document.createElement('canvas');
  dark.width = FIELD.width;
  dark.height = FIELD.height;
  const dctx = dark.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;

  function drawRoom(world) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, PALETTE.roomTop);
    g.addColorStop(0.7, PALETTE.roomBottom);
    g.addColorStop(1, '#070912');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // A window, far left, with a cold moon and a few stars.
    ctx.fillStyle = '#0d1230';
    roundRect(ctx, 62, 58, 210, 260, 10);
    ctx.fill();
    ctx.strokeStyle = '#2a3468';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(167, 58);
    ctx.lineTo(167, 318);
    ctx.moveTo(62, 188);
    ctx.lineTo(272, 188);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(226, 106, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d1230';
    ctx.beginPath();
    ctx.arc(214, 100, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cdd8ff';
    for (const [sx, sy, sr] of [[96, 92, 2], [140, 240, 1.6], [238, 250, 2], [110, 280, 1.5], [200, 150, 1.4]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // A window, far right, with rain streaks on the glass.
    ctx.fillStyle = '#0d1230';
    roundRect(ctx, W - 272, 58, 210, 260, 10);
    ctx.fill();
    ctx.strokeStyle = '#2a3468';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110,198,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      const x = W - 250 + i * 28;
      const y = 80 + ((i * 37) % 180);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 34);
      ctx.stroke();
    }

    // The floor and the table the candle stands on.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, H - 64, W, 64);
    ctx.fillStyle = '#232c52';
    ctx.fillRect(0, H - 64, W, 4);
    ctx.fillStyle = '#1a2142';
    ctx.fillRect(W / 2 - 190, H - 150, 380, 86);
    ctx.fillStyle = '#232c52';
    ctx.fillRect(W / 2 - 190, H - 150, 380, 8);
  }

  function drawCandle(world) {
    const x = world.flameX;
    const baseY = H - 64;
    const candleTop = world.flameY + 22;
    ctx.fillStyle = '#e8dfc8';
    roundRect(ctx, x - 11, candleTop, 22, baseY - candleTop, 5);
    ctx.fill();
    ctx.fillStyle = '#c9bd9c';
    ctx.fillRect(x - 11, candleTop, 5, baseY - candleTop);
    ctx.fillStyle = '#3a2f22';
    ctx.fillRect(x - 1.5, candleTop - 8, 3, 10);
    // A little melted wax pooling at the candle's foot.
    ctx.fillStyle = '#e8dfc8';
    ctx.beginPath();
    ctx.ellipse(x, baseY - 2, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFlame(world) {
    const x = world.flameX;
    const y = world.flameY;
    const t = world.flicker;
    const wobble = Math.sin(t * 11) * 2.2 + Math.sin(t * 23) * 1.1;
    const h = 34 + Math.sin(t * 7) * 2.5;
    const w = 15 + Math.sin(t * 13) * 1.4;
    const lean = wobble * 0.5 + (world.gust ? world.gust.direction * 9 : 0);

    // Outer glow.
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 90);
    glow.addColorStop(0, 'rgba(255,179,71,0.5)');
    glow.addColorStop(0.5, 'rgba(255,122,26,0.16)');
    glow.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 90, 0, Math.PI * 2);
    ctx.fill();

    // The teardrop.
    const g = ctx.createLinearGradient(x, y - h, x, y + 10);
    g.addColorStop(0, PALETTE.flameCore);
    g.addColorStop(0.45, PALETTE.flameMid);
    g.addColorStop(1, PALETTE.flameEdge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + lean, y - h);
    ctx.bezierCurveTo(x + w + lean * 0.7, y - h * 0.45, x + w * 0.9, y - 2, x, y + 8);
    ctx.bezierCurveTo(x - w * 0.9, y - 2, x - w - lean * 0.7, y - h * 0.45, x + lean, y - h);
    ctx.fill();

    // Bright heart.
    ctx.fillStyle = 'rgba(255,233,168,0.9)';
    ctx.beginPath();
    ctx.ellipse(x + lean * 0.4, y - 4, 5.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawEmber(e) {
    const pulse = 1 + Math.sin(e.sway * 2) * 0.12;
    const g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, e.radius * 3.2 * pulse);
    g.addColorStop(0, 'rgba(255,209,102,0.9)');
    g.addColorStop(0.4, 'rgba(255,157,46,0.35)');
    g.addColorStop(1, 'rgba(255,157,46,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * 3.2 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(e.x - 2.5, e.y - 2.5, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRain(d) {
    ctx.strokeStyle = PALETTE.rain;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x, d.y - 12);
    ctx.lineTo(d.x + d.drift * 0.04, d.y + 10);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110,198,255,0.35)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y - 12);
    ctx.lineTo(d.x + d.drift * 0.04, d.y + 10);
    ctx.stroke();
  }

  function drawMoth(m) {
    const flap = Math.sin(m.phase * 2.4) * 0.9;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(m.vx >= 0 ? 1 : -1, 1);
    ctx.fillStyle = PALETTE.moth;
    ctx.beginPath();
    ctx.ellipse(-7, -4 * flap, 10, 6, -0.5 - flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, -4 * flap, 10, 6, 0.5 + flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a7a5c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPool(p) {
    const alpha = 0.35 + 0.3 * Math.sin(p.life * 4);
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.radius);
    g.addColorStop(0, `rgba(247,201,72,${alpha})`);
    g.addColorStop(1, 'rgba(247,201,72,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(247,201,72,0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.wax;
    ctx.font = `bold 13px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText('WAX POOL — REST HERE', p.x, p.y + 4);
  }

  function drawLeaves(world) {
    ctx.fillStyle = '#7d9b5a';
    for (const leaf of world.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.angle);
      ctx.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
      ctx.restore();
    }
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(world) {
    ctx.textAlign = 'center';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.font = `bold 20px ${FONT_DISPLAY}`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawDarkness(world) {
    const radius = lightRadius(world);
    dctx.clearRect(0, 0, W, H);
    dctx.fillStyle = 'rgba(3,5,14,0.82)';
    dctx.fillRect(0, 0, W, H);
    dctx.globalCompositeOperation = 'destination-out';
    const g = dctx.createRadialGradient(world.flameX, world.flameY, 10, world.flameX, world.flameY, radius);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g;
    dctx.beginPath();
    dctx.arc(world.flameX, world.flameY, radius, 0, Math.PI * 2);
    dctx.fill();
    // A faint second light where a wax pool glows.
    for (const pool of world.pools) {
      const pg = dctx.createRadialGradient(pool.x, pool.y, 4, pool.x, pool.y, pool.radius * 1.4);
      pg.addColorStop(0, 'rgba(0,0,0,0.55)');
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = pg;
      dctx.beginPath();
      dctx.arc(pool.x, pool.y, pool.radius * 1.4, 0, Math.PI * 2);
      dctx.fill();
    }
    dctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(dark, 0, 0);
    // Vignette: the room's corners stay darker than the middle.
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(3,5,14,0)');
    v.addColorStop(1, 'rgba(3,5,14,0.5)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  function drawWickIcon(x, y, lit) {
    ctx.fillStyle = lit ? '#e8dfc8' : '#3a3f58';
    roundRect(ctx, x - 5, y - 2, 10, 16, 3);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = PALETTE.flameMid;
      ctx.beginPath();
      ctx.ellipse(x, y - 7, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(world) {
    // Score, top centre, the biggest thing on the HUD.
    ctx.textAlign = 'center';
    ctx.font = `bold 44px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 52);
    ctx.font = `bold 13px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.slate;
    ctx.fillText('SCORE', W / 2, 72);

    // Wicks (lives), top left.
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.slate;
    ctx.fillText('WICKS', 28, 34);
    for (let i = 0; i < 3; i += 1) drawWickIcon(44 + i * 30, 52, i < world.lives);

    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.font = `bold 13px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.slate;
    ctx.fillText('WAVE', W - 28, 34);
    ctx.font = `bold 30px ${FONT_DISPLAY}`;
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(String(world.wave), W - 28, 64);

    // Combo, under the score when it is alive.
    if (world.combo >= 2) {
      ctx.textAlign = 'center';
      ctx.font = `bold 22px ${FONT_DISPLAY}`;
      ctx.fillStyle = PALETTE.ember;
      ctx.fillText(`COMBO x${world.multiplier.toFixed(1)}  ·  ${world.combo} embers`, W / 2, 108);
    }

    // Gust warning, telegraphed before the shove lands.
    if (world.gust) {
      const dir = world.gust.direction;
      const strength = 1 - world.gust.time / world.gust.max;
      ctx.textAlign = 'center';
      ctx.font = `bold 24px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#cfe8a8';
      const arrow = dir > 0 ? '▶ ▶ ▶' : '◀ ◀ ◀';
      ctx.globalAlpha = 0.55 + 0.45 * strength;
      ctx.fillText(`GUST!  ${arrow}`, W / 2, 150);
      ctx.globalAlpha = 1;
    }

    // Wave banner.
    if (world.waveAnnounce > 0) {
      ctx.globalAlpha = Math.min(1, world.waveAnnounce);
      ctx.textAlign = 'center';
      ctx.font = `bold 46px ${FONT_DISPLAY}`;
      ctx.fillStyle = PALETTE.cream;
      ctx.fillText(`WAVE ${world.wave}`, W / 2, H / 2 - 60);
      ctx.font = `bold 16px ${FONT_BODY}`;
      ctx.fillStyle = PALETTE.slate;
      ctx.fillText(world.wave >= 3 ? 'the rain comes faster now' : 'the room grows darker', W / 2, H / 2 - 30);
      ctx.globalAlpha = 1;
    }

    // Best score, bottom left, small.
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`BEST ${String(world.best).padStart(6, '0')}`, 28, H - 24);
    ctx.textAlign = 'right';
    ctx.fillText('M mute · R relight', W - 28, H - 24);
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(3,5,14,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.flameMid;
    ctx.font = `bold 15px ${FONT_BODY}`;
    ctx.fillText('A  ONE-FLAME  ARCADE  GAME', W / 2, 168);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 96px ${FONT_DISPLAY}`;
    ctx.fillText('WICK & WIND', W / 2, 268);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `bold 22px ${FONT_DISPLAY}`;
    ctx.fillText('keep the last candle alive', W / 2, 312);
    ctx.fillStyle = PALETTE.slate;
    ctx.font = `18px ${FONT_BODY}`;
    ctx.fillText('Catch the gold embers to feed your light. Dodge the blue rain.', W / 2, 372);
    ctx.fillText('Your light IS your life — when the room goes dark, a wick is spent.', W / 2, 400);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 20px ${FONT_DISPLAY}`;
    ctx.fillText('MOUSE or ARROWS to move  ·  3 wicks  ·  wax pools regrow your flame', W / 2, 452);
    const pulse = 0.65 + 0.35 * Math.sin(world.flicker * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.flameMid;
    ctx.font = `bold 26px ${FONT_DISPLAY}`;
    ctx.fillText('CLICK or press SPACE to light the wick', W / 2, 528);
    ctx.globalAlpha = 1;
    if (world.best > 0) {
      ctx.fillStyle = PALETTE.slate;
      ctx.font = `bold 16px ${FONT_BODY}`;
      ctx.fillText(`BEST  ${world.best}`, W / 2, 576);
    }
  }

  function drawOver(world) {
    ctx.fillStyle = 'rgba(3,5,14,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 20px ${FONT_DISPLAY}`;
    ctx.fillText('THE ROOM WENT DARK', W / 2, 190);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 84px ${FONT_DISPLAY}`;
    ctx.fillText('THE FLAME', W / 2, 288);
    ctx.fillText('WENT OUT', W / 2, 372);
    ctx.fillStyle = PALETTE.slate;
    ctx.font = `18px ${FONT_BODY}`;
    ctx.fillText(`You kept it burning for ${Math.floor(world.time)} seconds through ${world.wave} wave${world.wave === 1 ? '' : 's'}.`, W / 2, 424);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = `bold 15px ${FONT_BODY}`;
    ctx.fillText('FINAL SCORE', W / 2, 478);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = `bold 72px ${FONT_DISPLAY}`;
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 552);
    ctx.fillStyle = PALETTE.slate;
    ctx.font = `bold 16px ${FONT_BODY}`;
    ctx.fillText(`BEST  ${world.best}`, W / 2, 592);
    const pulse = 0.65 + 0.35 * Math.sin(world.flicker * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.flameMid;
    ctx.font = `bold 24px ${FONT_DISPLAY}`;
    ctx.fillText('Press R or CLICK to relight the wick', W / 2, 648);
    ctx.globalAlpha = 1;
  }

  /** Draw one frame of `world` at its current screen. */
  function draw(world) {
    ctx.save();
    if (world.shake > 0) {
      const mag = world.shake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawRoom(world);
    for (const pool of world.pools) drawPool(pool);
    drawLeaves(world);
    for (const ember of world.embers) drawEmber(ember);
    for (const drop of world.drops) drawRain(drop);
    for (const moth of world.moths) drawMoth(moth);
    if (world.screen !== SCREEN_OVER) {
      drawCandle(world);
      drawFlame(world);
    }
    drawParticles(world);
    drawDarkness(world);
    drawFloaters(world);
    if (world.screen === SCREEN_PLAY) drawHud(world);
    if (world.screen === SCREEN_TITLE) drawTitle(world);
    if (world.screen === SCREEN_OVER) drawOver(world);
    ctx.restore();
  }

  return { draw };
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

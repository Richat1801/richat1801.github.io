// Everything the eye sees: a sunset-lit charted sea with animated swell, islands with palms
// and buried X's, ships you can tell apart by silhouette and sail, the cannon arc drawn on
// the water, particles, and the HUD — crew and cargo panel, wind compass, and a parchment
// minimap chart. The camera follows the player's ship; the title, pause, game-over and
// victory screens are drawn over the same living sea.

import { FONT, FONT_DISPLAY, PALETTE, PLAYER, STEP, TREASURE, VICTORY_GOLD, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_VICTORY = 'victory';

const TAU = Math.PI * 2;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** A soft vertical sea gradient, deep teal below to dusk-lit teal above. */
function seaGradient(ctx, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#1a6a86');
  gradient.addColorStop(0.5, PALETTE.sea);
  gradient.addColorStop(1, PALETTE.seaDeep);
  return gradient;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const width = canvas.clientWidth || VIEW.width;
    const height = canvas.clientHeight || VIEW.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    offsetX = (canvas.width - VIEW.width * scale) / 2;
    offsetY = (canvas.height - VIEW.height * scale) / 2;
  }

  function camera(state) {
    const player = state.player;
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    return {
      x: clamp(player.x - VIEW.width / 2 + shakeX, 0, WORLD.width - VIEW.width),
      y: clamp(player.y - VIEW.height / 2 + shakeY, 0, WORLD.height - VIEW.height),
    };
  }

  function drawSea(state, cam) {
    ctx.fillStyle = seaGradient(ctx, VIEW.height);
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Animated swell: long sine wave lines drifting across the water.
    ctx.strokeStyle = 'rgba(191, 233, 224, 0.16)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 9; row += 1) {
      const baseY = ((row * 173 + state.time * 22) % (VIEW.height + 120)) - 60;
      ctx.beginPath();
      for (let x = -20; x <= VIEW.width + 20; x += 40) {
        const wave = Math.sin((x + cam.x * 0.6 + state.time * 60 + row * 90) * 0.012) * 7;
        if (x === -20) ctx.moveTo(x, baseY + wave);
        else ctx.lineTo(x, baseY + wave);
      }
      ctx.stroke();
    }
    // A faint compass rose painted on the chart, at the sea's heart.
    const roseX = WORLD.width / 2 - cam.x;
    const roseY = WORLD.height / 2 - cam.y;
    if (roseX > -120 && roseX < VIEW.width + 120 && roseY > -120 && roseY < VIEW.height + 120) {
      ctx.save();
      ctx.translate(roseX, roseY);
      ctx.strokeStyle = 'rgba(239, 224, 184, 0.13)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 90, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 55, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 55, Math.sin(a) * 55);
        ctx.lineTo(Math.cos(a) * 90, Math.sin(a) * 90);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Wind streaks: faint arrows showing which way the wind blows.
    ctx.strokeStyle = 'rgba(245, 239, 221, 0.10)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const wx = ((i * 397 + state.time * 30) % (VIEW.width + 200)) - 100;
      const wy = (i * 211) % VIEW.height;
      const a = state.wind.angle;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * 26, wy + Math.sin(a) * 26);
      ctx.stroke();
    }
  }

  function drawIsland(state, cam, island) {
    const x = island.x - cam.x;
    const y = island.y - cam.y;
    if (x < -island.radius - 40 || x > VIEW.width + island.radius + 40 || y < -island.radius - 40 || y > VIEW.height + island.radius + 40) return;
    // Beach, then jungle, then rock outcrops and palms.
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath();
    ctx.arc(x, y, island.radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.sandDark;
    ctx.beginPath();
    ctx.arc(x, y, island.radius * 0.94, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.jungle;
    ctx.beginPath();
    ctx.arc(x, y, island.radius * 0.72, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.jungleDark;
    ctx.beginPath();
    ctx.arc(x - island.radius * 0.2, y - island.radius * 0.15, island.radius * 0.4, 0, TAU);
    ctx.fill();
    for (const rock of island.rocks) {
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.arc(rock.x - cam.x, rock.y - cam.y, rock.size, 0, TAU);
      ctx.fill();
    }
    for (const palm of island.palms) {
      const px = palm.x - cam.x;
      const py = palm.y - cam.y;
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + palm.lean * 14, py - 16 * palm.size);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.jungle;
      ctx.lineWidth = 4;
      for (let frond = 0; frond < 5; frond += 1) {
        const a = (frond / 5) * TAU + state.time * 0.2;
        ctx.beginPath();
        ctx.moveTo(px + palm.lean * 14, py - 16 * palm.size);
        ctx.quadraticCurveTo(
          px + palm.lean * 14 + Math.cos(a) * 12,
          py - 16 * palm.size + Math.sin(a) * 12 - 4,
          px + palm.lean * 14 + Math.cos(a) * 18,
          py - 16 * palm.size + Math.sin(a) * 18 + 4,
        );
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(20, 32, 40, 0.85)';
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(island.name, x, y + island.radius + 18);
  }

  function drawTreasureMark(state, cam, treasure) {
    if (treasure.dug) {
      // An open chest: gold glint where the X was.
      const x = treasure.x - cam.x;
      const y = treasure.y - cam.y;
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(x, y, 6 + Math.sin(state.time * 5) * 2, 0, TAU);
      ctx.fill();
      return;
    }
    const x = treasure.x - cam.x;
    const y = treasure.y - cam.y;
    const pulse = 1 + Math.sin(state.time * 3) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#d63c2f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, -13);
    ctx.lineTo(13, 13);
    ctx.moveTo(13, -13);
    ctx.lineTo(-13, 13);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(214, 60, 47, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(20, 32, 40, 0.9)';
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('X MARKS THE SPOT', x, y - 32);
  }

  function drawShip(state, cam, ship, isPlayer) {
    const x = ship.x - cam.x;
    const y = ship.y - cam.y;
    if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
    const sinking = ship.sinkTime !== undefined && ship.sinkTime > 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle + Math.PI / 2);
    if (sinking) {
      ctx.rotate((1.4 - ship.sinkTime) * 0.5);
      ctx.globalAlpha = clamp(ship.sinkTime / 1.4, 0.15, 1);
      ctx.translate(0, (1.4 - ship.sinkTime) * 26);
    }
    // Hull: a long rounded hull with a golden trim for the player, dark for raiders.
    ctx.fillStyle = isPlayer ? PALETTE.playerHull : '#3a2020';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(20, -20, 18, 6);
    ctx.quadraticCurveTo(16, 28, 0, 34);
    ctx.quadraticCurveTo(-16, 28, -18, 6);
    ctx.quadraticCurveTo(-20, -20, 0, -34);
    ctx.fill();
    ctx.strokeStyle = isPlayer ? PALETTE.gold : '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Deck planks.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-13, i * 11);
      ctx.lineTo(13, i * 11);
      ctx.stroke();
    }
    // Stern castle and bow.
    ctx.fillStyle = isPlayer ? '#7a4a28' : '#542626';
    ctx.fillRect(-13, 18, 26, 12);
    // Mast and sails: cream with a red trim for the Gilded Gull, crimson for raiders.
    ctx.strokeStyle = '#4a2c14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(0, 22);
    ctx.stroke();
    const sailColor = isPlayer ? PALETTE.playerSail : PALETTE.enemySail;
    const trimColor = isPlayer ? PALETTE.playerTrim : PALETTE.enemyTrim;
    const billow = Math.sin(state.time * 2.2 + (isPlayer ? 0 : 2)) * 3;
    ctx.fillStyle = sailColor;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(16 + billow, -8, 12, 8);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(-16 - billow, -8, -12, 8);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Skull on the player's mainsail.
    if (isPlayer) {
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.arc(4, -8, 4, 0, TAU);
      ctx.fill();
      ctx.fillRect(2, -4, 4, 3);
    }
    // A waving flag at the masthead.
    const wave = Math.sin(state.time * 6 + (isPlayer ? 0 : 3)) * 3;
    ctx.fillStyle = isPlayer ? PALETTE.playerTrim : '#111111';
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(14, -23 + wave);
    ctx.lineTo(0, -19);
    ctx.closePath();
    ctx.fill();
    // Hit flash.
    if (ship.flash > 0) {
      ctx.globalAlpha = ship.flash * 3;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 36, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawCannonArc(state, cam, aimAngle) {
    const player = state.player;
    const x = player.x - cam.x;
    const y = player.y - cam.y;
    const range = PLAYER.range;
    // The firing cone: a translucent gold sector on the water toward the aim point.
    ctx.save();
    ctx.fillStyle = 'rgba(242, 201, 76, 0.14)';
    ctx.strokeStyle = 'rgba(242, 201, 76, 0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, range, aimAngle - 0.22, aimAngle + 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    // Dotted range ring and the predicted impact mark.
    ctx.strokeStyle = 'rgba(242, 201, 76, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, range, aimAngle - 0.22, aimAngle + 0.22);
    ctx.stroke();
    const ix = x + Math.cos(aimAngle) * range;
    const iy = y + Math.sin(aimAngle) * range;
    ctx.strokeStyle = 'rgba(242, 201, 76, 0.9)';
    ctx.beginPath();
    ctx.arc(ix, iy, 10, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ix - 14, iy);
    ctx.lineTo(ix + 14, iy);
    ctx.moveTo(ix, iy - 14);
    ctx.lineTo(ix, iy + 14);
    ctx.stroke();
    // Reload ring around the ship: gold while loaded, grey while the guns reload.
    const loaded = player.reload <= 0 && player.powder >= PLAYER.volleyPowder;
    ctx.strokeStyle = loaded ? PALETTE.gold : 'rgba(245, 239, 221, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 46, -Math.PI / 2, -Math.PI / 2 + TAU * (loaded ? 1 : 1 - player.reload / PLAYER.reload));
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(state, cam) {
    for (const particle of state.particles) {
      const x = particle.x - cam.x;
      const y = particle.y - cam.y;
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.globalAlpha = alpha * (particle.kind === 'smoke' ? 0.5 : 0.9);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(x, y, particle.size * (particle.kind === 'smoke' ? 1 + (1 - alpha) : 1), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBalls(state, cam) {
    ctx.fillStyle = '#14100c';
    for (const ball of state.balls) {
      const x = ball.x - cam.x;
      const y = ball.y - cam.y;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - ball.vx * 0.03, y - ball.vy * 0.03);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  function drawGulls(state, cam) {
    ctx.strokeStyle = 'rgba(245, 239, 221, 0.85)';
    ctx.lineWidth = 2;
    for (const gull of state.gulls) {
      const x = gull.x - cam.x;
      const y = gull.y - cam.y;
      if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
      const flap = Math.sin(gull.flap) * 6;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - flap);
      ctx.quadraticCurveTo(x, y + 3, x + 9, y - flap);
      ctx.stroke();
    }
  }

  function bar(x, y, width, height, fraction, fill, back = 'rgba(0, 0, 0, 0.45)') {
    ctx.fillStyle = back;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width * clamp(fraction, 0, 1), height);
    ctx.strokeStyle = 'rgba(245, 239, 221, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
  }

  function drawHud(state, best) {
    const player = state.player;
    // Top bar: gold, hull, wave, and the best haul.
    ctx.fillStyle = 'rgba(13, 30, 42, 0.82)';
    ctx.fillRect(0, 0, VIEW.width, 52);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 52, VIEW.width, 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`🪙 ${player.gold} gold`, 18, 34);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText(`Goal ${VICTORY_GOLD}`, 190, 33);
    ctx.fillText(`Wave ${state.wave}`, 300, 33);
    ctx.fillText(`Sunk ${state.sunk}`, 400, 33);
    ctx.fillText(`Best ${Math.max(best, player.gold)}`, 500, 33);
    // Hull bar.
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('HULL', 640, 33);
    bar(700, 20, 180, 16, player.hull / PLAYER.maxHull, player.hull > 40 ? '#57c785' : PALETTE.danger);
    // Wind compass, top right.
    const cx = VIEW.width - 130;
    const cy = 26;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PALETTE.parchment;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy - 24);
    const wa = state.wind.angle;
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(wa) * 12, cy - Math.sin(wa) * 12);
    ctx.lineTo(cx + Math.cos(wa) * 14, cy + Math.sin(wa) * 14);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Wind ${Math.round(state.wind.speed)} kn`, VIEW.width - 96, 30);

    // Crew and cargo panel, left edge.
    ctx.fillStyle = 'rgba(29, 42, 56, 0.88)';
    ctx.fillRect(14, 66, 196, 190);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 66, 196, 190);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('⚓ CREW & CARGO', 26, 90);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`Crew        ${player.crew} sailors`, 26, 116);
    ctx.fillText(`Powder      ${player.powder} kegs`, 26, 140);
    ctx.fillText(`Rum         ${player.rum} barrels`, 26, 164);
    ctx.fillText(`Gold        ${player.gold}`, 26, 188);
    ctx.fillText('Sails', 26, 212);
    bar(70, 202, 84, 10, player.sail, '#7fb7d9');
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${Math.round(player.sail * 100)}%`, 160, 212);
    const kn = Math.round((player.speed / PLAYER.speed) * 18);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`Speed ${kn} kn · W/S trim sails`, 26, 232);
    ctx.fillText('A/D steer · Space fire · E dig', 26, 250);
  }

  function drawMinimap(state) {
    const mw = 230;
    const mh = 168;
    const mx = VIEW.width - mw - 16;
    const my = VIEW.height - mh - 16;
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = 'rgba(239, 224, 184, 0.92)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.strokeRect(mx, my, mw, mh);
    ctx.fillStyle = '#5a4632';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('CHART OF THE SEVEN SEAS', mx + 8, my + 16);
    for (const island of state.islands) {
      ctx.fillStyle = '#2e7d4f';
      ctx.beginPath();
      ctx.arc(mx + island.x * sx, my + 22 + island.y * (sy * 0.8), island.radius * sx + 2, 0, TAU);
      ctx.fill();
    }
    for (const treasure of state.treasures) {
      if (treasure.dug) continue;
      const tx = mx + treasure.x * sx;
      const ty = my + 22 + treasure.y * (sy * 0.8);
      ctx.strokeStyle = '#d63c2f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx - 4, ty - 4);
      ctx.lineTo(tx + 4, ty + 4);
      ctx.moveTo(tx + 4, ty - 4);
      ctx.lineTo(tx - 4, ty + 4);
      ctx.stroke();
    }
    for (const enemy of state.enemies) {
      if (enemy.sinkTime > 0) continue;
      ctx.fillStyle = '#a02020';
      ctx.beginPath();
      ctx.arc(mx + enemy.x * sx, my + 22 + enemy.y * (sy * 0.8), 3.5, 0, TAU);
      ctx.fill();
    }
    const player = state.player;
    ctx.fillStyle = '#b8860b';
    ctx.beginPath();
    ctx.arc(mx + player.x * sx, my + 22 + player.y * (sy * 0.8), 5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#5a4632';
    ctx.stroke();
    // Viewport rectangle.
    const cam = camera(state);
    ctx.strokeStyle = 'rgba(90, 70, 50, 0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + cam.x * sx, my + 22 + cam.y * (sy * 0.8), VIEW.width * sx, VIEW.height * (sy * 0.8));
    ctx.fillStyle = '#5a4632';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('● you    ● foe    ✕ treasure', mx + 8, my + mh - 8);
  }

  function drawBanner(state) {
    if (state.bannerTimer <= 0 || !state.banner) return;
    ctx.save();
    ctx.globalAlpha = clamp(state.bannerTimer, 0, 1);
    ctx.font = `700 26px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(13, 30, 42, 0.8)';
    const width = ctx.measureText(state.banner).width + 48;
    ctx.fillRect((VIEW.width - width) / 2, 66, width, 44);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect((VIEW.width - width) / 2, 66, width, 44);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(state.banner, VIEW.width / 2, 96);
    ctx.restore();
  }

  function drawDigProgress(state, cam) {
    const target = state.digTarget;
    if (!target || target.progress <= 0) return;
    const x = target.x - cam.x;
    const y = target.y - cam.y - 52;
    ctx.fillStyle = 'rgba(13, 30, 42, 0.85)';
    ctx.fillRect(x - 60, y, 120, 20);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x - 58, y + 2, 116 * clamp(target.progress / TREASURE.digSeconds, 0, 1), 16);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('DIGGING…', x, y - 6);
  }

  function overlayPanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(10, 22, 32, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const pw = 640;
    const ph = 120 + lines.length * 30;
    const px = (VIEW.width - pw) / 2;
    const py = (VIEW.height - ph) / 2;
    ctx.fillStyle = 'rgba(29, 42, 56, 0.96)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = accent;
    ctx.font = `700 40px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW.width / 2, py + 62);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 17px ${FONT}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, VIEW.width / 2, py + 104 + i * 30);
    });
  }

  function draw(state, screen, best, aimAngle = 0) {
    resize();
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    const cam = camera(state);
    drawSea(state, cam);
    for (const island of state.islands) drawIsland(state, cam, island);
    for (const treasure of state.treasures) drawTreasureMark(state, cam, treasure);
    drawGulls(state, cam);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawCannonArc(state, cam, aimAngle);
    for (const enemy of state.enemies) drawShip(state, cam, enemy, false);
    if (!state.over) drawShip(state, cam, state.player, true);
    drawBalls(state, cam);
    drawParticles(state, cam);
    drawHud(state, best);
    drawMinimap(state);
    drawBanner(state);
    drawDigProgress(state, cam);

    if (screen === SCREEN_TITLE) {
      overlayPanel('🏴‍☠️ THE GILDED GULL', [
        'A pirate\'s fortune: sail the charted sea, sink the Crimson Corsairs,',
        'and dig up three buried chests before your hull gives out.',
        '',
        'A / D steer · W / S trim sails · Mouse aims the cannons · Space fires',
        'E digs for treasure · P pauses · M toggles the shanty',
        '',
        'Mind the wind: sail into it and you crawl; catch it abeam and you fly.',
        '',
        'Press SPACE or click to set sail',
      ], PALETTE.gold);
    } else if (screen === SCREEN_PAUSED) {
      overlayPanel('BECALMED', [
        'The sea waits. Press P or Space to sail on.',
      ], PALETTE.parchment);
    } else if (screen === SCREEN_OVER) {
      overlayPanel('DAVEY JONES HAS YOU', [
        `Your hull gave out with ${state.player.gold} gold in the hold.`,
        `Waves faced: ${state.wave} · Ships sunk: ${state.sunk}`,
        '',
        'Press SPACE to sail again',
      ], PALETTE.danger);
    } else if (screen === SCREEN_VICTORY) {
      overlayPanel('🏆 THE TREASURE IS YOURS!', [
        `Captain, you hauled ${state.player.gold} gold and the sea is yours.`,
        `Waves faced: ${state.wave} · Ships sunk: ${state.sunk} · Crew: ${state.player.crew}`,
        '',
        'Press SPACE to sail again',
      ], PALETTE.gold);
    }
  }

  return { draw, resize };
}

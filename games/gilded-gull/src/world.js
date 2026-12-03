// The sea itself: one player ship, enemy ships in escalating waves, charted islands with
// buried treasure, wind that changes how you sail, cannonballs, and particles. Everything is
// stepped in fixed 1/60 s steps from a seeded random, so the same seed replays the same sea.

import { ENEMY, PLAYER, STEP, TREASURE, VICTORY_GOLD, VIEW, WIND, WORLD } from './config.js';
import { createRandom, pick, range } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_SUNK = 2;
export const EVENT_TREASURE = 4;
export const EVENT_OVER = 8;
export const EVENT_VICTORY = 16;
export const EVENT_WAVE = 32;

const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Islands of the charted sea: name, centre, radius, and whether it holds a buried chest. */
function chartIslands(random) {
  const spots = [
    { name: 'Skullcap Isle', x: 620, y: 560, radius: 190, treasure: true },
    { name: 'Rum Barrel Cay', x: 2980, y: 480, radius: 150, treasure: true },
    { name: 'Dead Man\'s Reef', x: 3050, y: 2050, radius: 210, treasure: true },
    { name: 'Turtle Rock', x: 700, y: 2080, radius: 130, treasure: false },
    { name: 'Gull\'s Perch', x: 1800, y: 1300, radius: 110, treasure: false },
  ];
  return spots.map((spot) => ({
    ...spot,
    palms: Array.from({ length: Math.floor(spot.radius / 22) }, () => ({
      x: spot.x + range(random, -0.7, 0.7) * spot.radius,
      y: spot.y + range(random, -0.7, 0.7) * spot.radius,
      lean: range(random, -0.3, 0.3),
      size: range(random, 0.8, 1.3),
    })),
    rocks: Array.from({ length: 4 }, () => ({
      x: spot.x + range(random, -0.8, 0.8) * spot.radius,
      y: spot.y + range(random, -0.8, 0.8) * spot.radius,
      size: range(random, 8, 18),
    })),
  }));
}

function makeShip(kind, x, y, angle) {
  const spec = ENEMY[kind];
  return {
    kind,
    x, y, angle,
    speed: 0,
    hull: spec.hull,
    maxHull: spec.hull,
    reload: range(Math.random, 0.5, 1.5),
    spec,
    sinkTime: 0,
    flash: 0,
    sail: 1,
  };
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const islands = chartIslands(random);
  const treasures = islands
    .filter((island) => island.treasure)
    .map((island, index) => ({
      id: index,
      island: island.name,
      x: island.x + (index === 0 ? 60 : index === 1 ? -50 : 40),
      y: island.y + (index === 0 ? 40 : index === 1 ? 55 : -60),
      dug: false,
      progress: 0,
    }));

  const state = {
    time: 0,
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2 + 420,
      angle: -Math.PI / 2,
      speed: 0,
      sail: 1,
      hull: PLAYER.hull,
      crew: PLAYER.crew,
      powder: PLAYER.powder,
      rum: PLAYER.rum,
      gold: PLAYER.gold,
      reload: 0,
      flash: 0,
      invulnerable: 0,
    },
    wind: { angle: range(random, 0, TAU), speed: WIND.speed },
    windTimer: WIND.veerEvery,
    enemies: [],
    balls: [],
    particles: [],
    gulls: Array.from({ length: 7 }, () => ({
      x: range(random, 0, WORLD.width),
      y: range(random, 0, WORLD.height),
      angle: range(random, 0, TAU),
      flap: range(random, 0, TAU),
    })),
    islands,
    treasures,
    wave: 0,
    waveTimer: 2.5,
    betweenWaves: false,
    sunk: 0,
    digTarget: null,
    shake: 0,
    banner: '',
    bannerTimer: 0,
    victory: false,
    over: false,
  };

  function spawnParticle(kind, x, y, options = {}) {
    state.particles.push({
      kind,
      x, y,
      vx: options.vx ?? range(random, -40, 40),
      vy: options.vy ?? range(random, -60, -10),
      life: options.life ?? range(random, 0.5, 1.1),
      maxLife: options.life ?? 1,
      size: options.size ?? range(random, 4, 10),
      color: options.color ?? '#ffffff',
    });
  }

  function burst(kind, x, y, count, options = {}) {
    for (let i = 0; i < count; i += 1) spawnParticle(kind, x, y, options);
  }

  function showBanner(text, seconds = 2.5) {
    state.banner = text;
    state.bannerTimer = seconds;
  }

  function spawnWave(number) {
    const plan = ENEMY.waves[Math.min(number - 1, ENEMY.waves.length - 1)];
    const kinds = [];
    plan.forEach((count, index) => {
      for (let i = 0; i < count; i += 1) kinds.push(['sloop', 'brig', 'frigate'][index]);
    });
    kinds.forEach((kind) => {
      // Enemy sails appear on the horizon, off the player's bow quarter.
      const angle = range(random, 0, TAU);
      const distance = range(random, 900, 1200);
      const x = clamp(state.player.x + Math.cos(angle) * distance, 120, WORLD.width - 120);
      const y = clamp(state.player.y + Math.sin(angle) * distance, 120, WORLD.height - 120);
      state.enemies.push(makeShip(kind, x, y, Math.atan2(state.player.y - y, state.player.x - x)));
    });
    showBanner(`Wave ${number} — ${kinds.length} enemy sail${kinds.length > 1 ? 's' : ''} on the horizon!`);
  }

  function fireVolley(ship, aimAngle, isPlayer) {
    const count = isPlayer ? PLAYER.volley : 2;
    const spread = 0.16;
    for (let i = 0; i < count; i += 1) {
      const offset = (i - (count - 1) / 2) * 14;
      const side = Math.cos(aimAngle) * -Math.sin(ship.angle) + Math.sin(aimAngle) * Math.cos(ship.angle);
      const perp = side >= 0 ? 1 : -1;
      const bx = ship.x + Math.cos(ship.angle + perp * Math.PI / 2) * 16 + Math.cos(aimAngle) * 10;
      const by = ship.y + Math.sin(ship.angle + perp * Math.PI / 2) * 16 + Math.sin(aimAngle) * 10;
      const jitter = (random() - 0.5) * spread;
      state.balls.push({
        x: bx, y: by,
        vx: Math.cos(aimAngle + jitter) * PLAYER.ballSpeed,
        vy: Math.sin(aimAngle + jitter) * PLAYER.ballSpeed,
        fromPlayer: isPlayer,
        damage: isPlayer ? PLAYER.ballDamage : ship.spec.ballDamage,
        life: 1.6,
      });
    }
    burst('smoke', ship.x, ship.y, 6, { life: 1.2, size: 12, color: '#d8d2c0' });
    if (isPlayer) state.player.reload = PLAYER.reload;
    else ship.reload = ship.spec.reload;
  }

  function sinkEnemy(enemy) {
    enemy.sinkTime = 1.4;
    state.sunk += 1;
    const gold = enemy.spec.gold;
    state.player.gold += gold;
    state.player.crew += 1;
    state.player.powder = Math.min(PLAYER.maxPowder, state.player.powder + 6);
    burst('explosion', enemy.x, enemy.y, 26, { life: 1.1, size: 14, color: '#ff9a3c' });
    burst('smoke', enemy.x, enemy.y, 18, { life: 1.6, size: 16, color: '#5a5a5a' });
    burst('splash', enemy.x, enemy.y, 14, { life: 0.8, size: 9, color: '#bfe9e0' });
    showBanner(`Sunk the ${enemy.kind}! +${gold} gold, +1 crew, +6 powder`);
    if (state.player.gold >= VICTORY_GOLD) {
      state.victory = true;
      return EVENT_SUNK | EVENT_VICTORY;
    }
    return EVENT_SUNK;
  }

  function reset() {
    const fresh = createWorld(seed);
    Object.keys(fresh.state).forEach((key) => { state[key] = fresh.state[key]; });
  }

  /** Advance the world one fixed step. `input` carries steer, sailTrim, aimAngle, fire, dig. */
  function step(dt, input, autopilot = false) {
    let events = 0;
    state.time += dt;
    const player = state.player;

    // Wind drifts and veers: sailing is a conversation with the wind, not a straight line.
    state.windTimer -= dt;
    if (state.windTimer <= 0) {
      state.windTimer = WIND.veerEvery;
      state.wind.angle += range(random, -0.7, 0.7);
      state.wind.speed = clamp(state.wind.speed + range(random, -4, 4), WIND.minSpeed, WIND.maxSpeed);
    }

    // --- Player sailing: speed from the wind angle, sail trim, and how heavy the hold is. ---
    if (!state.over && !state.victory) {
      player.angle += input.steer * PLAYER.turn * dt * (0.55 + 0.45 * player.sail);
      if (input.sailTrim !== 0) {
        player.sail = clamp(player.sail + input.sailTrim * dt * 0.7, 0.25, 1);
      }
      const toWind = Math.abs(angleDiff(player.angle, state.wind.angle + Math.PI));
      const pointOfSail = toWind < 0.7 ? 0.18 : toWind < 1.5 ? 0.62 : 1;
      const cargoSlow = 1 - Math.min(0.25, state.player.gold / 4000);
      const targetSpeed = PLAYER.speed * pointOfSail * player.sail * cargoSlow * (state.wind.speed / 14);
      player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 1.4);
      player.x += Math.cos(player.angle) * player.speed * dt;
      player.y += Math.sin(player.angle) * player.speed * dt;
      player.x = clamp(player.x, 40, WORLD.width - 40);
      player.y = clamp(player.y, 40, WORLD.height - 40);
      player.reload = Math.max(0, player.reload - dt);
      player.flash = Math.max(0, player.flash - dt);
      player.invulnerable = Math.max(0, player.invulnerable - dt);

      // Islands are solid ground: bump off the beach, slowly.
      for (const island of state.islands) {
        const d = dist(player.x, player.y, island.x, island.y);
        const min = island.radius - 6;
        if (d < min) {
          const push = (min - d) / min;
          player.x += ((player.x - island.x) / (d || 1)) * push * 60 * dt * 10;
          player.y += ((player.y - island.y) / (d || 1)) * push * 60 * dt * 10;
          player.speed *= 0.94;
        }
      }

      // Firing: a volley toward the aim point, if the guns are loaded and powder remains.
      if (input.fire && player.reload <= 0 && player.powder >= PLAYER.volleyPowder) {
        player.powder -= PLAYER.volleyPowder;
        fireVolley(player, input.aimAngle, true);
        state.shake = Math.max(state.shake, 6);
        events |= 0; // sound is played by the caller from the returned events
      }

      // Digging: stand by an X and hold E; the chest bursts out in gold sparkles.
      const near = state.treasures.find((t) => !t.dug && dist(player.x, player.y, t.x, t.y) < TREASURE.digRange);
      state.digTarget = near ?? null;
      if (near && (input.dig || autopilot)) {
        near.progress += dt;
        if (Math.floor(near.progress * 8) !== Math.floor((near.progress - dt) * 8)) {
          burst('sparkle', near.x + range(random, -20, 20), near.y + range(random, -20, 20), 2, { life: 0.6, size: 7, color: '#f2c94c' });
        }
        if (near.progress >= TREASURE.digSeconds) {
          near.dug = true;
          state.player.gold += TREASURE.gold;
          burst('sparkle', near.x, near.y, 30, { life: 1.2, size: 10, color: '#f2c94c' });
          burst('coin', near.x, near.y, 12, { life: 0.9, size: 8, color: '#ffd94d' });
          showBanner(`Treasure of ${near.island}! +${TREASURE.gold} gold`);
          events |= EVENT_TREASURE;
          if (state.player.gold >= VICTORY_GOLD || state.treasures.every((t) => t.dug)) {
            state.victory = true;
            events |= EVENT_VICTORY;
          }
        }
      } else if (near) {
        near.progress = Math.max(0, near.progress - dt * 2);
      }
    }

    // --- Waves: the next wave sails in once the sea is clear. ---
    if (!state.over && !state.victory) {
      if (state.enemies.length === 0 && !state.betweenWaves) {
        state.betweenWaves = true;
        state.waveTimer = 4;
      }
      if (state.betweenWaves) {
        state.waveTimer -= dt;
        if (state.waveTimer <= 0) {
          state.betweenWaves = false;
          state.wave += 1;
          spawnWave(state.wave);
          events |= EVENT_WAVE;
        }
      }
    }

    // --- Enemy ships: close in, hold a firing range, and shoot back. ---
    for (const enemy of state.enemies) {
      if (enemy.sinkTime > 0) {
        enemy.sinkTime -= dt;
        if (random() < 0.3) spawnParticle('splash', enemy.x + range(random, -20, 20), enemy.y + range(random, -20, 20), { life: 0.7, size: 8, color: '#bfe9e0' });
        continue;
      }
      enemy.flash = Math.max(0, enemy.flash - dt);
      const toPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);
      const distance = dist(enemy.x, enemy.y, player.x, player.y);
      const desired = distance > enemy.spec.range ? toPlayer : toPlayer + Math.PI / 2.4;
      const turn = clamp(angleDiff(desired, enemy.angle), -1, 1);
      enemy.angle += turn * enemy.spec.turn * dt;
      const targetSpeed = distance > enemy.spec.range * 0.8 ? enemy.spec.speed : enemy.spec.speed * 0.45;
      enemy.speed += (targetSpeed - enemy.speed) * Math.min(1, dt);
      enemy.x += Math.cos(enemy.angle) * enemy.speed * dt;
      enemy.y += Math.sin(enemy.angle) * enemy.speed * dt;
      enemy.x = clamp(enemy.x, 40, WORLD.width - 40);
      enemy.y = clamp(enemy.y, 40, WORLD.height - 40);
      enemy.reload -= dt;
      if (enemy.reload <= 0 && distance < enemy.spec.range && !state.over && !state.victory) {
        const aimError = range(random, -0.14, 0.14);
        fireVolley(enemy, toPlayer + aimError, false);
      }
      // Wake foam behind a moving ship.
      if (random() < 0.25) {
        spawnParticle('foam', enemy.x - Math.cos(enemy.angle) * 26, enemy.y - Math.sin(enemy.angle) * 26, { life: 0.9, size: 6, color: '#bfe9e0', vx: 0, vy: 0 });
      }
    }
    state.enemies = state.enemies.filter((enemy) => enemy.sinkTime > -0.6);

    // --- Cannonballs: fly, splash in the sea, or strike a hull. ---
    for (const ball of state.balls) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.life -= dt;
      if (ball.fromPlayer) {
        for (const enemy of state.enemies) {
          if (enemy.sinkTime > 0) continue;
          if (dist(ball.x, ball.y, enemy.x, enemy.y) < 34) {
            enemy.hull -= ball.damage;
            enemy.flash = 0.15;
            ball.life = 0;
            burst('explosion', ball.x, ball.y, 8, { life: 0.5, size: 9, color: '#ff9a3c' });
            burst('smoke', ball.x, ball.y, 4, { life: 0.8, size: 10, color: '#d8d2c0' });
            if (enemy.hull <= 0) events |= sinkEnemy(enemy);
            break;
          }
        }
      } else if (!state.over && player.invulnerable <= 0 && dist(ball.x, ball.y, player.x, player.y) < 36) {
        player.hull -= ball.damage;
        player.flash = 0.2;
        player.crew = Math.max(0, player.crew - (random() < 0.3 ? 1 : 0));
        ball.life = 0;
        state.shake = Math.max(state.shake, 10);
        burst('explosion', ball.x, ball.y, 10, { life: 0.6, size: 10, color: '#ff9a3c' });
        events |= EVENT_HIT;
        if (player.hull <= 0) {
          player.hull = 0;
          state.over = true;
          burst('explosion', player.x, player.y, 40, { life: 1.4, size: 16, color: '#ff9a3c' });
          burst('smoke', player.x, player.y, 24, { life: 2, size: 18, color: '#3a3a3a' });
          events |= EVENT_OVER;
        }
      }
      if (ball.life <= 0 && ball.life > -dt) {
        burst('splash', ball.x, ball.y, 5, { life: 0.6, size: 7, color: '#bfe9e0' });
      }
    }
    state.balls = state.balls.filter((ball) => ball.life > 0 && ball.x > -50 && ball.x < WORLD.width + 50 && ball.y > -50 && ball.y < WORLD.height + 50);

    // --- Particles, gulls, banners, shake. ---
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.kind === 'smoke' ? -12 * dt : 30 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
    for (const gull of state.gulls) {
      gull.x += Math.cos(gull.angle) * 40 * dt;
      gull.y += Math.sin(gull.angle) * 40 * dt;
      gull.flap += dt * 9;
      if (gull.x < 0 || gull.x > WORLD.width || gull.y < 0 || gull.y > WORLD.height) {
        gull.x = clamp(player.x + range(random, -600, 600), 60, WORLD.width - 60);
        gull.y = clamp(player.y + range(random, -400, 400), 60, WORLD.height - 60);
        gull.angle = range(random, 0, TAU);
      }
    }
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    state.shake = Math.max(0, state.shake - dt * 22);

    // Player wake.
    if (player.speed > 40 && random() < 0.35) {
      spawnParticle('foam', player.x - Math.cos(player.angle) * 30, player.y - Math.sin(player.angle) * 30, { life: 0.9, size: 6, color: '#bfe9e0', vx: 0, vy: 0 });
    }
    return events;
  }

  return {
    state,
    reset,
    step,
    spawnWave,
    showBanner,
    /** The nearest undug treasure, for the chart's hint line. */
    nearestTreasure() {
      let best = null;
      let bestDist = Infinity;
      for (const treasure of state.treasures) {
        if (treasure.dug) continue;
        const d = dist(state.player.x, state.player.y, treasure.x, treasure.y);
        if (d < bestDist) {
          bestDist = d;
          best = treasure;
        }
      }
      return best;
    },
  };
}

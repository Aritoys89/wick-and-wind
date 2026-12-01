// Wick & Wind — the whole simulation: the flame, the falling embers and rain, gusts,
// wax pools, moths, waves and scoring. No drawing here; render.js reads this state.
// The flame's radius IS its health: it burns down every second, embers feed it, rain
// shrinks it, and at zero a wick is spent.

import { COMBO, EMBER, FIELD, FLAME, MOTH, PLAYER, RAIN, WAVES, WAX_POOL, EVENT_OVER, EVENT_WAVE } from './config.js';
import { makeRng, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const KIND_EMBER = 'ember';
export const KIND_RAIN = 'rain';
export const KIND_MOTH = 'moth';
export const KIND_POOL = 'pool';

/** A fresh world. `seed` drives every spawn so a replay is deterministic. */
export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    lives: 3,
    wave: 1,
    flame: FLAME.radiusStart,
    flameX: FIELD.width / 2,
    flameY: FIELD.height * 0.62,
    vx: 0,
    vy: 0,
    embers: [],
    drops: [],
    moths: [],
    pools: [],
    particles: [],
    floaters: [],
    leaves: [],
    gust: null,
    gustTimer: WAVES.gustEverySeconds,
    emberTimer: 0.4,
    rainTimer: 1.6,
    mothTimer: 9,
    poolTimer: 16,
    waveAnnounce: 0,
    shake: 0,
    flicker: 0,
    deaths: 0,
  };
  return world;
}

/** Reset a world to a fresh run with the same seed. */
export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  fresh.best = world.best;
  Object.keys(fresh).forEach((key) => {
    world[key] = fresh[key];
  });
  world.screen = SCREEN_PLAY;
}

/** Wave number for a given elapsed time. */
export function waveAt(time) {
  return Math.floor(time / WAVES.secondsPerWave) + 1;
}

function spawnEmber(world) {
  const wave = world.wave;
  const speed = range(world.rng, EMBER.fallMin, EMBER.fallMax) * (1 + (wave - 1) * WAVES.fallSpeedStep);
  world.embers.push({
    kind: KIND_EMBER,
    x: range(world.rng, 30, FIELD.width - 30),
    y: -16,
    speed,
    radius: EMBER.radius,
    sway: range(world.rng, 0, Math.PI * 2),
    swaySpeed: range(world.rng, 0.6, 1.6),
    active: true,
  });
}

function spawnRain(world) {
  const wave = world.wave;
  const speed = range(world.rng, RAIN.fallMin, RAIN.fallMax) * (1 + (wave - 1) * WAVES.fallSpeedStep);
  world.drops.push({
    kind: KIND_RAIN,
    x: range(world.rng, 20, FIELD.width - 20),
    y: -20,
    speed,
    radius: RAIN.radius,
    drift: range(world.rng, -24, 24),
    active: true,
  });
}

function spawnMoth(world) {
  const fromLeft = world.rng() < 0.5;
  world.moths.push({
    kind: KIND_MOTH,
    x: fromLeft ? -20 : FIELD.width + 20,
    y: range(world.rng, 90, FIELD.height * 0.55),
    vx: (fromLeft ? 1 : -1) * MOTH.speed,
    vy: 0,
    radius: MOTH.radius,
    phase: range(world.rng, 0, Math.PI * 2),
    active: true,
  });
}

function spawnPool(world) {
  world.pools.push({
    kind: KIND_POOL,
    x: range(world.rng, 120, FIELD.width - 120),
    y: range(world.rng, FIELD.height * 0.55, FIELD.height - 120),
    radius: WAX_POOL.radius,
    life: WAX_POOL.lifetime,
    active: true,
  });
}

export function startGust(world) {
  const direction = world.rng() < 0.5 ? -1 : 1;
  const strength = WAVES.gustStrengthStart + (world.wave - 1) * WAVES.gustStrengthStep;
  world.gust = { direction, strength, time: 1.6, max: 1.6 };
  for (let i = 0; i < 26; i += 1) {
    world.leaves.push({
      x: range(world.rng, 0, FIELD.width),
      y: range(world.rng, 0, FIELD.height * 0.7),
      vx: direction * range(world.rng, 180, 420),
      vy: range(world.rng, 20, 90),
      size: range(world.rng, 4, 9),
      spin: range(world.rng, -6, 6),
      angle: range(world.rng, 0, Math.PI * 2),
      life: range(world.rng, 0.8, 1.6),
    });
  }
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: range(world.rng, 0.35, 0.8),
      max: 0.8,
      size: range(world.rng, 2, 5),
      color,
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function loseWick(world, cause) {
  world.lives -= 1;
  world.deaths += 1;
  world.combo = 0;
  world.multiplier = 1;
  world.shake = 0.45;
  burst(world, world.flameX, world.flameY, '#ff7a1a', 26, 260);
  burst(world, world.flameX, world.flameY, '#6ec6ff', 14, 180);
  addFloater(world, world.flameX, world.flameY - 52, cause, '#ff5d5d');
  if (world.lives <= 0) {
    world.screen = SCREEN_OVER;
    world.floaters = [];
    return EVENT_OVER;
  }
  world.flame = FLAME.radiusStart;
  world.flameX = FIELD.width / 2;
  world.flameY = FIELD.height * 0.62;
  return 0;
}

/**
 * Advance the world one fixed step. `steer` is {x, y} from keys (-1..1) or a mouse target
 * {mouseX, mouseY, useMouse}. `sound` is the audio object (or null in screenshot mode).
 * Returns a bitmask of EVENT_OVER / EVENT_WAVE.
 */
export function stepWorld(world, dt, steer, sound) {
  if (world.screen !== SCREEN_PLAY) return 0;
  let events = 0;
  world.time += dt;
  world.flicker += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);

  const wave = waveAt(world.time);
  if (wave !== world.wave) {
    world.wave = wave;
    world.waveAnnounce = 2.2;
    events |= EVENT_WAVE;
    if (sound) sound.wave();
  }
  if (world.waveAnnounce > 0) world.waveAnnounce -= dt;

  // --- steering: keys, or ease toward the mouse ---
  let tx = 0;
  let ty = 0;
  if (steer.useMouse) {
    const dx = steer.mouseX - world.flameX;
    const dy = steer.mouseY - world.flameY;
    tx = Math.max(-1, Math.min(1, dx / 24));
    ty = Math.max(-1, Math.min(1, dy / 24));
  } else {
    tx = steer.x;
    ty = steer.y;
  }
  const accel = 3400;
  world.vx += tx * accel * dt;
  world.vy += ty * accel * dt;
  const damp = Math.exp(-6.5 * dt);
  world.vx *= damp;
  world.vy *= damp;
  const speed = Math.sqrt(world.vx * world.vx + world.vy * world.vy);
  const maxSpeed = FLAME.moveSpeed;
  if (speed > maxSpeed) {
    world.vx = (world.vx / speed) * maxSpeed;
    world.vy = (world.vy / speed) * maxSpeed;
  }
  world.flameX += world.vx * dt;
  world.flameY += world.vy * dt;
  if (world.gust) {
    world.flameX += world.gust.direction * world.gust.strength * dt;
    world.gust.time -= dt;
    if (world.gust.time <= 0) world.gust = null;
  }
  world.flameX = Math.max(24, Math.min(FIELD.width - 24, world.flameX));
  world.flameY = Math.max(70, Math.min(FIELD.height - 30, world.flameY));

  // --- the flame always burns down, faster in later waves ---
  world.flame -= (FLAME.drainPerSecond + (world.wave - 1) * FLAME.drainStepPerWave) * dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }

  // --- spawning, paced by wave ---
  const emberInterval = Math.max(
    WAVES.emberIntervalMin,
    WAVES.emberIntervalStart - (world.wave - 1) * WAVES.emberIntervalStep,
  );
  const rainInterval = Math.max(
    WAVES.rainIntervalMin,
    WAVES.rainIntervalStart - (world.wave - 1) * 0.22,
  );
  world.emberTimer -= dt;
  if (world.emberTimer <= 0) {
    spawnEmber(world);
    world.emberTimer = emberInterval * range(world.rng, 0.7, 1.3);
    if (world.wave >= 3 && world.rng() < 0.3) spawnEmber(world);
  }
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    spawnRain(world);
    world.rainTimer = rainInterval * range(world.rng, 0.7, 1.3);
    if (world.wave >= 4 && world.rng() < 0.35) spawnRain(world);
    // From wave 5 the rain comes in bursts: a cluster across the field.
    if (world.wave >= 5 && world.rng() < 0.25) {
      const centre = range(world.rng, 150, FIELD.width - 150);
      for (const offset of [-70, 70]) {
        world.drops.push({
          kind: KIND_RAIN,
          x: Math.max(20, Math.min(FIELD.width - 20, centre + offset)),
          y: -20 - range(world.rng, 0, 60),
          speed: range(world.rng, RAIN.fallMin, RAIN.fallMax) * (1 + (world.wave - 1) * WAVES.fallSpeedStep),
          radius: RAIN.radius,
          drift: range(world.rng, -24, 24),
          active: true,
        });
      }
    }
  }
  world.mothTimer -= dt;
  if (world.mothTimer <= 0) {
    spawnMoth(world);
    world.mothTimer = range(world.rng, 8, 14);
  }
  world.poolTimer -= dt;
  if (world.poolTimer <= 0) {
    spawnPool(world);
    world.poolTimer = range(world.rng, 14, 20);
  }
  world.gustTimer -= dt;
  if (world.gustTimer <= 0) {
    startGust(world);
    if (sound) sound.gust();
    world.gustTimer = Math.max(8, WAVES.gustEverySeconds - (world.wave - 1));
  }

  // --- embers: sway down, catch to feed the flame ---
  for (const ember of world.embers) {
    if (!ember.active) continue;
    ember.y += ember.speed * dt;
    ember.sway += ember.swaySpeed * dt;
    ember.x += Math.sin(ember.sway) * 26 * dt;
    if (ember.y > FIELD.height + 20) {
      ember.active = false;
      continue;
    }
    if (distance(ember.x, ember.y, world.flameX, world.flameY) < ember.radius + 26) {
      ember.active = false;
      world.combo += 1;
      world.comboTimer = COMBO.windowSeconds;
      world.multiplier = 1 + Math.min(world.combo, 20) * 0.1;
      const gained = Math.round(EMBER.score * world.multiplier);
      world.score += gained;
      world.flame = Math.min(FLAME.radiusMax, world.flame + FLAME.emberGrow);
      burst(world, ember.x, ember.y, '#ffd166', 10, 170);
      addFloater(world, ember.x, ember.y - 14, `+${gained}`, '#ffd166');
      if (sound) sound.ember(world.combo);
    }
  }

  // --- rain: a hit shrinks the flame hard and breaks the combo ---
  for (const drop of world.drops) {
    if (!drop.active) continue;
    drop.y += drop.speed * dt;
    drop.x += drop.drift * dt;
    const d = distance(drop.x, drop.y, world.flameX, world.flameY);
    if (d < drop.radius + 24) {
      drop.active = false;
      world.flame -= FLAME.rainShrink;
      world.combo = 0;
      world.multiplier = 1;
      world.shake = 0.3;
      burst(world, drop.x, drop.y, '#6ec6ff', 12, 200);
      addFloater(world, world.flameX, world.flameY - 52, 'SPLASH!', '#6ec6ff');
      if (sound) sound.rainHit();
    } else if (d < drop.radius + 24 + COMBO.nearMissRadius && drop.y > world.flameY - 10 && !drop.counted) {
      // A drop that slips just past the flame pays for the risk.
      drop.counted = true;
      world.score += COMBO.nearMissScore;
      addFloater(world, world.flameX + 30, world.flameY - 40, `CLOSE! +${COMBO.nearMissScore}`, '#f5efe0');
      if (sound) sound.nearMiss();
    }
    if (drop.y > FIELD.height + 20) drop.active = false;
  }

  // --- moths: flutter across, worth a big bonus, and they steal nearby embers ---
  for (const moth of world.moths) {
    if (!moth.active) continue;
    moth.phase += dt * 5;
    moth.x += moth.vx * dt;
    moth.y += Math.sin(moth.phase) * 46 * dt;
    if (moth.x < -40 || moth.x > FIELD.width + 40) {
      moth.active = false;
      continue;
    }
    for (const ember of world.embers) {
      if (ember.active && distance(ember.x, ember.y, moth.x, moth.y) < 34) ember.active = false;
    }
    if (distance(moth.x, moth.y, world.flameX, world.flameY) < moth.radius + 26) {
      moth.active = false;
      const gained = Math.round(MOTH.score * world.multiplier);
      world.score += gained;
      world.flame = Math.min(FLAME.radiusMax, world.flame + 10);
      burst(world, moth.x, moth.y, '#e8dcc8', 16, 220);
      addFloater(world, moth.x, moth.y - 18, `MOTH +${gained}`, '#e8dcc8');
      if (sound) sound.moth();
    }
  }

  // --- wax pools: standing in one regrows the flame fast ---
  for (const pool of world.pools) {
    if (!pool.active) continue;
    pool.life -= dt;
    if (pool.life <= 0) {
      pool.active = false;
      continue;
    }
    if (distance(pool.x, pool.y, world.flameX, world.flameY) < pool.radius) {
      world.flame = Math.min(FLAME.radiusMax, world.flame + WAX_POOL.growPerSecond * dt);
      if (world.rng() < dt * 8) {
        world.particles.push({
          x: world.flameX + range(world.rng, -14, 14),
          y: world.flameY + range(world.rng, -10, 10),
          vx: range(world.rng, -12, 12),
          vy: range(world.rng, -70, -30),
          life: 0.5, max: 0.5, size: 3, color: '#f7c948',
        });
      }
    }
  }

  // --- the flame goes out ---
  if (world.flame <= FLAME.radiusMin * 0.4) {
    events |= loseWick(world, 'SNUFFED OUT');
    if (world.screen === SCREEN_OVER && sound) sound.gameOver();
    return events;
  }

  // --- particles, floaters, leaves ---
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const leaf of world.leaves) {
    leaf.life -= dt;
    leaf.x += leaf.vx * dt;
    leaf.y += leaf.vy * dt;
    leaf.angle += leaf.spin * dt;
  }
  world.leaves = world.leaves.filter((l) => l.life > 0);
  world.embers = world.embers.filter((e) => e.active);
  world.drops = world.drops.filter((d) => d.active);
  world.moths = world.moths.filter((m) => m.active);
  world.pools = world.pools.filter((p) => p.active);

  if (world.score > world.best) world.best = world.score;
  return events;
}

/** The light radius the flame throws right now (the health the player reads). */
export function lightRadius(world) {
  const t = Math.max(0, Math.min(1, (world.flame - FLAME.radiusMin * 0.4) / (FLAME.radiusMax - FLAME.radiusMin * 0.4)));
  return 150 + t * 260 + Math.sin(world.flicker * 9) * 6;
}

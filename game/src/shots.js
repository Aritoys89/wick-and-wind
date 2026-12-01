// Wick & Wind — the screenshot scenes behind ?shot=cover|play|twist|over.
// Each scene plays the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (chase the nearest ember, keep clear of rain, ride gusts),
// so the frame is what a short game really looks like and the same seed always gives
// the same frame. The four shots are a silent trailer: cover, peak action, the twist,
// and the payoff.

import { FIELD, FLAME, STEP } from './config.js';
import { createWorld, resetWorld, startGust, stepWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const COVER_SECONDS = 9;
const PLAY_SECONDS = 38;
const TWIST_SECONDS = 46;
const OVER_LIMIT_SECONDS = 240;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.9;
const HORIZON_TWIST = 0.45;
const HORIZON_OVER = 0.22;
const DIRECTIONS = [0, -1, 1];

/**
 * The ember the flame wants most: the lowest one in the middle band of the room
 * (120–480 px), where the hero reads best in a still; if none is there, the one
 * nearest the flame's height. Chasing the lowest ember would drag the flame to
 * the floor and leave the frame empty.
 */
function targetEmber(world) {
  let best = null;
  for (const ember of world.embers) {
    if (!ember.active) continue;
    if (ember.y < 120 || ember.y > 480) continue;
    if (best === null || ember.y > best.y) best = ember;
  }
  if (best !== null) {
    // Prefer the lowest ember near the middle of the room, so the hero stays
    // in the centre of the frame instead of hugging an edge.
    let central = null;
    for (const ember of world.embers) {
      if (!ember.active) continue;
      if (ember.y < 120 || ember.y > 480) continue;
      if (ember.x < 350 || ember.x > 930) continue;
      if (central === null || ember.y > central.y) central = ember;
    }
    return central !== null ? central : best;
  }
  for (const ember of world.embers) {
    if (!ember.active) continue;
    if (best === null || Math.abs(ember.y - world.flameY) < Math.abs(best.y - world.flameY)) best = ember;
  }
  return best;
}

/** Seconds until moving in `direction` runs the flame into rain; Infinity when it never does. */
function timeToSplash(world, direction, horizon) {
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 24, Math.max(24, world.flameX + direction * FLAME.moveSpeed * t));
    const y = world.flameY;
    for (const drop of world.drops) {
      if (!drop.active) continue;
      const dy = drop.y + drop.speed * t;
      if (Math.abs(dy - y) < drop.radius + 26 && Math.abs(drop.x - x) < drop.radius + 26) return t;
    }
  }
  return Infinity;
}

/**
 * Steer toward the target ember while keeping clear of rain. `horizon` is the look-ahead:
 * a long horizon plays well and keeps its wicks; a short one gets caught out once the
 * rain speeds up, as a hurried player is.
 */
function autopilot(world, horizon) {
  const ember = targetEmber(world);
  const targetX = ember === null ? FIELD.width / 2 : ember.x;
  const centre = world.flameX;
  const wanted = targetX > centre + 10 ? 1 : targetX < centre - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToSplash(world, wanted, horizon);
  for (const direction of DIRECTIONS) {
    if (bestTime === Infinity) break;
    const time = timeToSplash(world, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  // Drift gently toward the ember's height as well, but never chase one to the
  // floor: the flame reads best in the middle band of the room.
  const yTarget = ember === null ? world.flameY : Math.min(ember.y, 500);
  const yWant = yTarget > world.flameY + 30 ? 1 : yTarget < world.flameY - 60 ? -1 : 0;
  return { x: best, y: yWant, useMouse: false };
}

/**
 * The reckless pilot for the game-over scene: it chases the nearest raindrop and
 * ignores embers, so the flame is snuffed out the way a panicked player loses it.
 */
function recklessPilot(world) {
  let drop = null;
  for (const d of world.drops) {
    if (!d.active) continue;
    if (drop === null || d.y > drop.y) drop = d;
  }
  if (drop === null) return { x: 0, y: 0, useMouse: false };
  const x = drop.x > world.flameX + 8 ? 1 : drop.x < world.flameX - 8 ? -1 : 0;
  const y = drop.y > world.flameY + 8 ? 1 : drop.y < world.flameY - 8 ? -1 : 0;
  return { x, y, useMouse: false };
}

/**
 * Set `world` to the named scene (cover, play, twist or over; any other name is cover)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  resetWorld(world, world.seed);
  if (name !== 'play' && name !== 'twist' && name !== 'over') {
    // Cover: a live scene a few seconds in, flame big, embers glowing, title on top.
    for (let i = 0; i < COVER_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, autopilot(world, HORIZON_PLAY), null);
    }
    world.screen = SCREEN_TITLE;
    world.flame = FLAME.radiusMax;
    // The title is a fresh first impression: no score popups from the staged
    // run floating over it, and no best score yet.
    world.floaters = [];
    world.particles = [];
    world.best = 0;
    return { screen: SCREEN_TITLE };
  }
  const seconds = name === 'play' ? PLAY_SECONDS : name === 'twist' ? TWIST_SECONDS : OVER_LIMIT_SECONDS;
  const horizon = name === 'play' ? HORIZON_PLAY : name === 'twist' ? HORIZON_TWIST : HORIZON_OVER;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const pilot = name === 'over' ? recklessPilot(world) : autopilot(world, horizon);
    const events = stepWorld(world, STEP, pilot, null);
    if (events & 1) break;
  }
  if (name === 'over' && world.screen !== SCREEN_OVER) {
    // Fail-safe: a lucky reckless run still ends here, flame nearly out.
    world.flame = 5;
    for (let i = 0; i < 600 / STEP; i += 1) {
      if (stepWorld(world, STEP, recklessPilot(world), null) & 1) break;
    }
  }
  if (name === 'twist') {
    // The twist, frozen at its most readable: the flame is nearly out, so the light
    // circle is small and the room is almost black, rain still falling around it.
    world.flame = 12;
  }
  if (name === 'play' && !world.gust) {
    // Freeze the peak-action frame mid-gust, so the leaves and the warning are in it.
    startGust(world);
  }
  return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}

/** A fresh world for a shot, seeded so the frame never changes. */
export function shotWorld(seed) {
  return createWorld(seed);
}

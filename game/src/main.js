// Wick & Wind — the game loop and the screens.
// ?shot=cover|play|twist|over&seed=N stages one frozen screenshot scene instead of
// playing; anything else plays the game. R restarts instantly, M mutes, Space or a
// click lights the wick from the title and relights it after game over.

import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createWorld, resetWorld, stepWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

const world = createWorld(seed);
window.__wickWorld = world;
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem('wick-and-wind-best') || '0', 10) || 0;
} catch {
  best = 0;
}
world.best = best;

function saveBest() {
  if (world.score > world.best) world.best = world.score;
  try {
    window.localStorage.setItem('wick-and-wind-best', String(world.best));
  } catch {
    // Private mode or a host that blocks storage: the best score just does not persist.
  }
}

function announce() {
  if (!status) return;
  if (world.screen === SCREEN_TITLE) status.textContent = 'Wick and Wind. Press Space to light the wick.';
  else if (world.screen === SCREEN_PLAY) status.textContent = `Score ${world.score}. Wave ${world.wave}. ${world.lives} wicks left.`;
  else status.textContent = `Game over. Final score ${world.score}. Press R to relight the wick.`;
}

if (shotName) {
  // Screenshot mode: stage the scene, draw it once, and stop. The frame is frozen
  // exactly as the autopilot left it, so the capture is deterministic.
  const staged = stageShot(shotName, world);
  world.screen = staged.screen;
  renderer.draw(world);
  window.__wickShotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  let announcedScreen = '';

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;

    const restart = input.takeRestart();
    const start = input.takeStart();
    const mouse = input.mouse();
    const keys = input.steer();

    if (restart && world.screen !== SCREEN_TITLE) {
      saveBest();
      resetWorld(world, world.seed);
      audio.relight();
    } else if (start && world.screen === SCREEN_TITLE) {
      audio.unlock();
      resetWorld(world, world.seed);
      audio.relight();
    } else if (start && world.screen === SCREEN_OVER) {
      audio.unlock();
      saveBest();
      resetWorld(world, world.seed);
      audio.relight();
    }

    if (world.screen === SCREEN_PLAY) {
      const steer = mouse.active && mouse.moved && (keys.x === 0 && keys.y === 0)
        ? { useMouse: true, mouseX: mouse.x, mouseY: mouse.y, x: 0, y: 0 }
        : { useMouse: false, mouseX: mouse.x, mouseY: mouse.y, x: keys.x, y: keys.y };
      while (acc >= STEP) {
        stepWorld(world, STEP, steer, audio);
        acc -= STEP;
      }
      if (world.screen === SCREEN_OVER) saveBest();
    } else {
      // The title screen still flickers: the flame burns behind the title.
      world.flicker += dt;
      acc = 0;
    }

    renderer.draw(world);
    if (world.screen !== announcedScreen) {
      announcedScreen = world.screen;
      announce();
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') audio.toggleMute();
  });
  requestAnimationFrame(frame);
}

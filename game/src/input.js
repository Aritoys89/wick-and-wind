// Wick & Wind — keyboard and mouse input, read once per frame.
// Arrow keys / WASD steer the flame; the mouse steers it too when it moves.
// R restarts instantly; click / Space starts from the title or relights after game over.

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false };
  const mouse = { x: 640, y: 360, active: false, moved: false };
  let restartQueued = false;
  let startQueued = false;

  function onKeyDown(event) {
    const dir = KEYS[event.code];
    if (dir) {
      held[dir] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyR') restartQueued = true;
    if (event.code === 'Space' || event.code === 'Enter') {
      startQueued = true;
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    const dir = KEYS[event.code];
    if (dir) held[dir] = false;
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    mouse.active = true;
    mouse.moved = true;
  }
  function onMouseDown() {
    startQueued = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** Direction from keys this frame: -1, 0 or 1 on each axis. */
    steer() {
      return {
        x: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        y: (held.down ? 1 : 0) - (held.up ? 1 : 0),
      };
    },
    /** Mouse position in field coordinates, and whether it has moved yet. */
    mouse() {
      return mouse;
    },
    /** True once when R is pressed; consumed by the caller. */
    takeRestart() {
      const value = restartQueued;
      restartQueued = false;
      return value;
    },
    /** True once when Space / Enter / click happens; consumed by the caller. */
    takeStart() {
      const value = startQueued;
      startQueued = false;
      return value;
    },
    /** Stop listening (used by the screenshot harness, never in play). */
    detach() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}

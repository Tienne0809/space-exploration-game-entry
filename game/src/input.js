// input.js — keyboard and mouse. WASD / arrows thrust, Space brakes, E scans,
// M (hold) mines, click sets an autopilot waypoint, wheel zooms, R resets,
// H toggles help, U toggles sound.
export function createInput(canvas, camera, toWorld) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    brake: false,
    miningHeld: false,
    waypoint: null,
    scanQueued: false,
    dockQueued: false,
  };

  const KEY_MAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'brake',
    KeyM: 'miningHeld',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const mapped = KEY_MAP[event.code];
    if (mapped) {
      input[mapped] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyE') {
      input.scanQueued = true;
      event.preventDefault();
    }
    if (event.code === 'KeyQ') {
      input.dockQueued = true;
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    const mapped = KEY_MAP[event.code];
    if (mapped) input[mapped] = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;
    input.waypoint = toWorld(screenX, screenY, camera);
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const factor = event.deltaY > 0 ? 0.88 : 1.14;
    camera.zoom = Math.min(2.2, Math.max(0.12, camera.zoom * factor));
  }, { passive: false });

  return input;
}

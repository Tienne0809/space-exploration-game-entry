// input.js — keyboard + mouse + autopilot. Click anywhere to set a nav
// waypoint; the skiff flies there itself. Wheel zooms the camera.
export function makeInput(game) {
  const keys = { up: false, down: false, left: false, right: false };
  const canvas = document.getElementById('scene');

  function screenToWorld(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    const sx = cx - rect.left;
    const sy = cy - rect.top;
    return {
      x: (sx - rect.width / 2) / game.camera.zoom + game.camera.x,
      y: (sy - rect.height / 2) / game.camera.zoom + game.camera.y,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') { keys.up = true; e.preventDefault(); }
    else if (k === 's' || k === 'arrowdown') { keys.down = true; e.preventDefault(); }
    else if (k === 'a' || k === 'arrowleft') { keys.left = true; e.preventDefault(); }
    else if (k === 'd' || k === 'arrowright') { keys.right = true; e.preventDefault(); }
    else if (k === 'q') game.tryDock();
    else if (k === 'r') game.reset();
    else if (k === 'h') game.toggleHelp();
    else if (k === 'u' || k === 'm') game.toggleMute();
    else if (k === ' ') { keys.down = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') keys.up = false;
    else if (k === 's' || k === 'arrowdown') keys.down = false;
    else if (k === 'a' || k === 'arrowleft') keys.left = false;
    else if (k === 'd' || k === 'arrowright') keys.right = false;
    else if (k === ' ') keys.down = false;
  });
  canvas.addEventListener('click', (e) => {
    game.navTarget = screenToWorld(e.clientX, e.clientY);
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    game.camera.zoom = Math.max(0.3, Math.min(1.3, game.camera.zoom * factor));
  }, { passive: false });

  document.getElementById('mute-btn').addEventListener('click', () => game.toggleMute());
  document.getElementById('help-close').addEventListener('click', () => game.toggleHelp());
  return keys;
}

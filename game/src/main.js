// main.js — boots VOIDCHART: wires the world, ship, input, audio, HUD and
// renderer together, runs the game loop, and handles reset / help / sound.
// ?shot=1..4 stages a demo state for screenshots; ?selftest=1 plays the
// game with scripted keys and reports the result into #selftest.
import { createWorld } from './world.js';
import { createShip, updateShip } from './ship.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import {
  updateHud, renderObjectives, renderLog, showToast, showBanner, hideBanner,
  drawMinimap, formatTime,
} from './hud.js';
import {
  nearestScannableSite, nearestMineTarget, fireScanPulse, mineHelium3,
  dockAtStation, checkAsteroidCollision,
} from './scan.js';
import { applyShotPreset } from './staging.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

const camera = { x: 0, y: 0, zoom: 1 };

function toWorld(screenX, screenY) {
  return {
    x: camera.x + (screenX - canvas.width / 2) / camera.zoom,
    y: camera.y + (screenY - canvas.height / 2) / camera.zoom,
  };
}

const input = createInput(canvas, camera, toWorld);

function createGame() {
  const game = {
    world: createWorld(),
    ship: createShip(),
    audio: createAudio(),
    input,
    elapsed: 0,
    data: 0,
    he3: 0,
    credits: 0,
    score: 0,
    surveyedCount: 0,
    log: [],
    scanPulses: [],
    mining: null,
    mineLogMark: 0,
    lastHitAt: -10,
    complete: false,
    cameraOverride: null,
    stagedShot: 0,
    nearestScannable: null,
    nearestMine: null,
    nearestDock: null,
    logDirty: true,
    suppressToast: false,
    onDiscovery(entry) {
      game.logDirty = true;
      if (!game.suppressToast) showToast(entry.text);
      game.audio.discoveryChime();
    },
    onScanFailed() {
      game.audio.failBlip();
      showToast('Nothing in scan range — fly closer to a ◆ site.');
    },
    onScanNoFuel() {
      game.audio.failBlip();
      showToast('Not enough fuel to scan — dock at Wayfarer-9 (Q).');
    },
    onHullHit() {
      showToast('Hull hit! −9 HULL — the belt is not kind.');
    },
    onExpeditionComplete() {
      showBanner(game);
      game.audio.dockChime();
    },
  };
  return game;
}

let game = createGame();

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

camera.x = game.ship.x;
camera.y = game.ship.y;

function resetGame() {
  const keepAudio = game.audio;
  game = createGame();
  game.audio = keepAudio;
  hideBanner();
  camera.x = game.ship.x;
  camera.y = game.ship.y;
  camera.zoom = 1;
  applyShotIfRequested();
  game.logDirty = true;
}

function applyShotIfRequested() {
  const params = new URLSearchParams(location.search);
  const shot = Number(params.get('shot') || 0);
  if (shot >= 1 && shot <= 4) {
    applyShotPreset(game, shot);
    if (game.cameraOverride) {
      camera.x = game.cameraOverride.x;
      camera.y = game.cameraOverride.y;
      camera.zoom = game.cameraOverride.zoom;
    } else {
      camera.x = game.ship.x;
      camera.y = game.ship.y;
    }
    game.logDirty = true;
  }
}
applyShotIfRequested();

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR') resetGame();
  if (event.code === 'KeyH') {
    document.getElementById('help').classList.toggle('show');
  }
  if (event.code === 'KeyU') {
    const muted = game.audio.toggleMute();
    showToast(muted ? 'Sound off.' : 'Sound on.');
  }
});

document.getElementById('help-close').addEventListener('click', () => {
  document.getElementById('help').classList.remove('show');
});
document.getElementById('mute-btn').addEventListener('click', () => {
  const muted = game.audio.toggleMute();
  document.getElementById('mute-btn').textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
});

let lastTime = performance.now();
let hudClock = 0;
let minimapClock = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const t = now / 1000;

  if (!game.complete) game.elapsed += dt;

  // Input actions.
  if (input.scanQueued) {
    input.scanQueued = false;
    fireScanPulse(game);
    game.logDirty = true;
  }
  if (input.dockQueued) {
    input.dockQueued = false;
    if (dockAtStation(game)) game.logDirty = true;
    else {
      game.audio.failBlip();
      showToast('Too far from Wayfarer-9 to dock.');
    }
  }

  updateShip(game.ship, input, dt);
  game.audio.setThrust(game.ship.thrusting ? 1 : 0);

  // Asteroids drift slowly around the star.
  for (const rock of game.world.asteroids) {
    const dist = Math.hypot(rock.x, rock.y) || 1;
    const angle = Math.atan2(rock.y, rock.x) + (rock.drift * dt) / dist;
    rock.x = Math.cos(angle) * dist;
    rock.y = Math.sin(angle) * dist;
    rock.angle += rock.spin * dt;
  }

  // Mining (hold M).
  if (input.miningHeld && mineHelium3(game, dt)) {
    if (game.he3 - game.mineLogMark >= 5) {
      game.mineLogMark = Math.floor(game.he3);
      game.log.unshift({
        time: game.elapsed,
        kind: 'mine',
        text: `Mined He-3 — stockpile now ${Math.floor(game.he3)} units (sell at Wayfarer-9)`,
      });
      game.logDirty = true;
    }
  } else if (game.mining) {
    game.mining.life -= dt;
    if (game.mining.life <= 0) game.mining = null;
  }

  // Scan pulses decay.
  for (let i = game.scanPulses.length - 1; i >= 0; i--) {
    game.scanPulses[i].life -= dt;
    if (game.scanPulses[i].life <= 0) game.scanPulses.splice(i, 1);
  }

  // Staged shots keep their signature effect alive for the screenshot.
  if (game.stagedShot === 2 && game.scanPulses.length === 0) {
    game.scanPulses.push({ x: 2140, y: 1240, r: 192, life: 2.4, maxLife: 2.4 });
  }
  if (game.stagedShot === 3) {
    const rock = game.world.asteroids.find(
      (r) => Math.hypot(r.x - game.ship.x, r.y - game.ship.y) < 200,
    );
    if (rock) game.mining = { x: rock.x, y: rock.y, kind: 'rock', life: 0.5 };
  }

  checkAsteroidCollision(game);

  // Proximity state for the HUD hint.
  game.nearestScannable = nearestScannableSite(game);
  game.nearestMine = nearestMineTarget(game);
  const station = game.world.station;
  game.nearestDock = Math.hypot(station.x - game.ship.x, station.y - game.ship.y) - station.r <= 230;

  // Camera follows the ship unless a shot overrode it.
  if (game.cameraOverride) {
    camera.x = game.cameraOverride.x;
    camera.y = game.cameraOverride.y;
    camera.zoom = game.cameraOverride.zoom;
  } else {
    camera.x += (game.ship.x - camera.x) * Math.min(1, dt * 4);
    camera.y += (game.ship.y - camera.y) * Math.min(1, dt * 4);
  }

  drawScene(ctx, game, camera, t, canvas.width, canvas.height);

  hudClock += dt;
  if (hudClock > 0.1) {
    hudClock = 0;
    updateHud(game);
    if (game.logDirty) {
      game.logDirty = false;
      renderObjectives(game);
      renderLog(game);
    }
  }
  minimapClock += dt;
  if (minimapClock > 0.15) {
    minimapClock = 0;
    drawMinimap(game);
  }

  requestAnimationFrame(frame);
}

updateHud(game);
renderObjectives(game);
renderLog(game);
requestAnimationFrame(frame);

// ---- Self-test (?selftest=1) -------------------------------------------
// Plays the game with scripted keys: thrust, then scan at Kethra, and
// reports whether fuel moved, the ship moved, DATA rose and the log grew.
(function runSelfTest() {
  const params = new URLSearchParams(location.search);
  if (params.get('selftest') !== '1') return;
  window.__errors = [];
  window.addEventListener('error', (event) => window.__errors.push(String(event.message)));
  const out = document.getElementById('selftest');
  setTimeout(() => {
    const kethra = game.world.sites.find((s) => s.id === 'kethra');
    game.ship.x = kethra.x;
    game.ship.y = kethra.y - kethra.r - 100;
    game.ship.vx = 0;
    game.ship.vy = 0;
    // Baseline AFTER the teleport, so the movement check measures real thrust.
    const start = {
      fuel: game.ship.fuel,
      data: game.data,
      log: game.log.length,
      x: game.ship.x,
      y: game.ship.y,
    };
    input.up = true;
    setTimeout(() => {
      input.up = false;
      input.scanQueued = true;
    }, 600);
    setTimeout(() => {
      const result = {
        fuelDecreased: game.ship.fuel < start.fuel,
        shipMoved: Math.hypot(game.ship.x - start.x, game.ship.y - start.y) > 5,
        dataIncreased: game.data > start.data,
        logGrew: game.log.length > start.log,
        kethraSurveyed: kethra.scanned,
        consoleErrors: window.__errors.length,
        fuel: Math.round(game.ship.fuel),
        data: game.data,
        logEntries: game.log.length,
      };
      result.pass = result.fuelDecreased && result.shipMoved && result.dataIncreased
        && result.logGrew && result.kethraSurveyed && result.consoleErrors === 0;
      out.textContent = JSON.stringify(result);
      document.title = `SELFTEST ${result.pass ? 'PASS' : 'FAIL'} ${JSON.stringify(result)}`;
    }, 1600);
  }, 400);
})();

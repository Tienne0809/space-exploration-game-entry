// main.js — NOVA HARVEST game state and loop. Owns the clock (Aurelia
// collapses in 5:00), the camera, the mission-complete banner and the
// per-frame update: fly, salvage, chart, collide, render, HUD.
import { buildStarSystem, nextBeacon } from './world.js';
import { makeShip, steerShip, collideAsteroids, dockAtStation } from './pilot.js';
import { sweepPods } from './salvage.js';
import { sweepBeacons, registerDiscovery } from './beacons.js';
import { drawScene } from './render.js';
import { refreshHud } from './hud.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { applyShotPreset, runSelfTest } from './staging.js';

const MISSION_SECONDS = 300;

function freshState() {
  return {
    world: buildStarSystem(),
    ship: makeShip(),
    camera: { x: 620, y: -900, zoom: 0.55 },
    cameraOverride: null,
    navTarget: null,
    particles: [],
    floaters: [],
    scanPulses: [],
    log: [],
    salvage: 0,
    data: 0,
    credits: 0,
    score: 0,
    combo: 1,
    lastPodAt: -99,
    beaconsCharted: 0,
    elapsed: 0,
    now: 0,
    timeLeft: MISSION_SECONDS,
    shake: 0,
    over: false,
    bannerShown: false,
    stagedShot: 0,
    suppressToast: false,
    nextBeacon: null,
    hudTimer: 0,
  };
}

const game = freshState();
game.audio = makeAudio();
game.sfx = (name) => game.audio.play(name);
game.keys = makeInput(game);

game.addLog = (text) => {
  game.log.unshift({ time: game.elapsed, kind: 'event', text });
  if (game.log.length > 6) game.log.pop();
};

let toastTimer = null;
game.showToast = (text) => {
  if (game.suppressToast) return;
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
};

game.tryDock = () => dockAtStation(game);

game.toggleMute = () => {
  const muted = game.audio.toggleMute();
  document.getElementById('mute-btn').textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
};

game.toggleHelp = () => {
  document.getElementById('help').classList.toggle('show');
};

game.reset = () => {
  const fresh = freshState();
  for (const key of Object.keys(fresh)) game[key] = fresh[key];
  document.getElementById('banner').classList.remove('show');
  registerDiscovery(game, 'Cinderwing launched from Emberhold — salvage the belt before Aurelia dies.');
};

function updateCamera(dt) {
  if (game.cameraOverride) {
    game.camera.x = game.cameraOverride.x;
    game.camera.y = game.cameraOverride.y;
    game.camera.zoom = game.cameraOverride.zoom;
    return;
  }
  const cam = game.camera;
  const k = Math.min(1, dt * 4);
  cam.x += (game.ship.x + game.ship.vx * 0.25 - cam.x) * k;
  cam.y += (game.ship.y + game.ship.vy * 0.25 - cam.y) * k;
}

function endMission(reason) {
  if (game.over) return;
  game.over = true;
  const timeBonus = Math.max(0, Math.floor(game.timeLeft)) * 5;
  game.score += timeBonus;
  const banner = document.getElementById('banner');
  document.getElementById('banner-title').textContent =
    game.beaconsCharted >= 12 ? 'ALL 12 BEACONS CHARTED' : 'AURELIA HAS COLLAPSED';
  document.getElementById('banner-sub').textContent = reason;
  document.getElementById('banner-score').textContent = game.score.toLocaleString('en-US');
  document.getElementById('banner-data').textContent = game.data;
  document.getElementById('banner-time').textContent =
    `${String(Math.floor(game.elapsed / 60)).padStart(2, '0')}:${String(Math.floor(game.elapsed % 60)).padStart(2, '0')}`;
  banner.classList.add('show');
  registerDiscovery(game, `Mission over — ${reason} Final score ${game.score.toLocaleString('en-US')}.`);
  game.sfx('chart');
}

game.tick = (dt) => {
  game.now += dt;
  if (!game.over) {
    game.elapsed += dt;
    game.timeLeft = Math.max(0, MISSION_SECONDS - game.elapsed);
    steerShip(game, dt, game.keys);
    sweepPods(game);
    sweepBeacons(game);
    collideAsteroids(game);
    game.audio.setThrust(game.ship.thrusting);
    game.nextBeacon = nextBeacon(game);
    // Staged demo states never end the mission: a screenshot preset must
    // not be able to show the mission-over banner.
    if (game.stagedShot > 0) {
      game.timeLeft = Math.max(60, game.timeLeft);
    } else if (game.timeLeft <= 0) {
      endMission('The star is gone — but the chart you made survives.');
    } else if (game.beaconsCharted >= 12) {
      endMission('Every beacon charted with time to spare. The chart is yours.');
    }
  }
  // Decay particles, floaters and scan pulses either way.
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  for (const s of game.scanPulses) s.life -= dt;
  game.scanPulses = game.scanPulses.filter((s) => s.life > 0);
  updateCamera(dt);
  game.hudTimer += dt;
  if (game.hudTimer > 0.12) {
    game.hudTimer = 0;
    refreshHud(game);
  }
};

function frame(ts) {
  const dt = Math.min(0.05, (ts - frame.last) / 1000 || 0.016);
  frame.last = ts;
  game.tick(dt);
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  drawScene(ctx, game, w, h);
  if (!window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

function resizeCanvas() {
  const canvas = document.getElementById('scene');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

registerDiscovery(game, 'Cinderwing launched from Emberhold — salvage the belt before Aurelia dies.');
refreshHud(game);

const params = new URLSearchParams(window.location.search);
const shot = parseInt(params.get('shot') || '0', 10);
if (shot >= 1 && shot <= 4) {
  applyShotPreset(game, shot);
  refreshHud(game);
}
if (params.get('selftest') === '1') {
  runSelfTest(game);
  const canvas = document.getElementById('scene');
  drawScene(canvas.getContext('2d'), game, canvas.width, canvas.height);
} else {
  frame.last = performance.now();
  requestAnimationFrame(frame);
}

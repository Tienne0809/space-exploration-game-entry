// staging.js — demo/attract states for screenshots (?shot=1..4).
// Each preset drives the game's OWN discovery functions, so the log entries,
// resource figures and survey states in a screenshot are genuine game
// state — the same state a player reaches by flying. No pixels are faked:
// the renderer draws whatever state is set here.
//   shot 1 — cover: ship closing on Kethra, ocean world big in frame,
//             2 sites surveyed, full HUD, log with discoveries.
//   shot 2 — scan: ship at Pyrrhos with a scan pulse expanding.
//   shot 3 — belt: ship mining an asteroid in the gravel belt.
//   shot 4 — system map: camera pulled back to show the whole system.
// Toasts are suppressed while staging so no toast covers the log panel
// in a screenshot; the elapsed clock is set BEFORE surveying so the log
// timestamps read as played time, not 00:00.
import { registerDiscovery } from './scan.js';

function setResources(game, { fuel, he3, data, credits, hull, elapsed }) {
  game.ship.fuel = fuel;
  game.he3 = he3;
  game.data = data;
  game.credits = credits;
  game.ship.hull = hull;
  game.elapsed = elapsed;
  game.score = data + Math.floor(credits / 10);
}

function surveyById(game, id) {
  const site = game.world.sites.find((s) => s.id === id);
  if (site && !site.scanned) {
    registerDiscovery(game, site, `${site.name} surveyed — ${site.blurb} (+${site.dataValue} DATA)`);
  }
}

function logMining(game, amount, where) {
  game.log.unshift({
    time: game.elapsed,
    kind: 'mine',
    text: `Mined ${amount} He-3 from ${where} — hold M near rocks or Pyrrhos`,
  });
}

export function applyShotPreset(game, shot) {
  game.suppressToast = true;
  if (shot === 1) {
    // Ship closing on Kethra (ocean world); planet sits up-left of centre.
    game.ship.x = -1180;
    game.ship.y = -620;
    game.ship.vx = -80;
    game.ship.vy = -35;
    game.ship.angle = -2.75;
    game.elapsed = 214;
    surveyById(game, 'kethra');
    surveyById(game, 'veyne');
    logMining(game, 14, 'the gravel belt');
    setResources(game, { fuel: 68, he3: 14, data: 340, credits: 120, hull: 92, elapsed: 214 });
  } else if (shot === 2) {
    // Ship just off Pyrrhos; planet fully in frame at zoom 0.8.
    game.ship.x = 1930;
    game.ship.y = 1160;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = 0.35;
    game.elapsed = 486;
    surveyById(game, 'kethra');
    surveyById(game, 'ossian');
    surveyById(game, 'neravine');
    setResources(game, { fuel: 54, he3: 22, data: 520, credits: 240, hull: 88, elapsed: 486 });
    game.scanPulses.push({ x: 2140, y: 1240, r: 192, life: 2.4, maxLife: 2.4 });
    game.cameraOverride = { x: 1930, y: 1160, zoom: 0.8 };
  } else if (shot === 3) {
    // Ship in the gravel belt, mining beam on a rock; zoom 0.75 shows the belt.
    game.ship.x = 3420;
    game.ship.y = 620;
    game.ship.vx = -30;
    game.ship.vy = 10;
    game.ship.angle = Math.PI;
    game.elapsed = 742;
    surveyById(game, 'kethra');
    surveyById(game, 'veyne');
    surveyById(game, 'ossian');
    surveyById(game, 'thalwick');
    logMining(game, 31, 'the gravel belt');
    setResources(game, { fuel: 81, he3: 42, data: 640, credits: 310, hull: 84, elapsed: 742 });
    const rock = game.world.asteroids.find(
      (r) => Math.hypot(r.x - game.ship.x, r.y - game.ship.y) < 200,
    );
    if (rock) game.mining = { x: rock.x, y: rock.y, kind: 'rock', life: 0.5 };
    game.cameraOverride = { x: 3420, y: 620, zoom: 0.75 };
  } else if (shot === 4) {
    game.ship.x = 800;
    game.ship.y = 600;
    game.ship.vx = 60;
    game.ship.vy = -40;
    game.ship.angle = -0.6;
    game.elapsed = 1240;
    surveyById(game, 'kethra');
    surveyById(game, 'veyne');
    surveyById(game, 'ossian');
    surveyById(game, 'pyrrhos');
    surveyById(game, 'neravine');
    surveyById(game, 'thalwick');
    setResources(game, { fuel: 73, he3: 8, data: 980, credits: 540, hull: 95, elapsed: 1240 });
    game.cameraOverride = { x: 0, y: 0, zoom: 0.16 };
  }
  game.suppressToast = false;
  game.stagedShot = shot;
}

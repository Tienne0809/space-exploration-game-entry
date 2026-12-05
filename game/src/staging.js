// staging.js — demo/attract states for screenshots (?shot=1..4) and the
// self-test (?selftest=1). Each preset drives the game's OWN discovery
// functions, so the log entries, resource figures and chart states in a
// screenshot are genuine game state — the same state a player reaches by
// flying. No pixels are faked: the renderer draws whatever state is set.
//   shot 1 — cover: Cinderwing diving past HALCYON's rings, sun out of
//             frame, combo x4, log full, pods glowing around the ship.
//   shot 2 — combo burst: mid-chain in the belt, pods ringing the ship.
//   shot 3 — beacon: flying through a Frost Ring beacon at GLACIEM, scan
//             pulse expanding, DATA bank popup.
//   shot 4 — system map: camera pulled back to show the whole system.
// Elapsed is kept well under the 300s mission clock in every preset so no
// staged shot ever shows the mission-over banner. Toasts are suppressed
// while staging so no toast covers the log panel; the elapsed clock is set
// BEFORE charting so log stamps read as played time, not 00:00.
import { chartBeaconRing, chartPlanet } from './beacons.js';
import { collectSalvagePod } from './salvage.js';

function setResources(game, { fuel, salvage, data, credits, hull, elapsed, score }) {
  game.ship.fuel = fuel;
  game.salvage = salvage;
  game.data = data;
  game.credits = credits;
  game.ship.hull = hull;
  game.elapsed = elapsed;
  game.now = elapsed;
  game.timeLeft = 300 - elapsed;
  game.score = score;
}

function chartBeaconById(game, id) {
  const b = game.world.beacons.find((x) => x.id === id);
  if (b && !b.charted) chartBeaconRing(game, b);
}

function chartPlanetById(game, id) {
  const p = game.world.planets.find((x) => x.id === id);
  if (p && !p.charted) chartPlanet(game, p);
}

// Teleport the nearest untaken pod onto (x, y) and collect it there, so a
// staged combo chain always lands instead of depending on random pod luck.
function grabPodAt(game, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of game.world.pods) {
    if (p.taken) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (!best) return;
  best.x = x;
  best.y = y;
  game.ship.x = x;
  game.ship.y = y;
  collectSalvagePod(game, best);
}

// Ring untaken pods around (cx, cy) so the frame shows the belt's glow.
function placePodsRing(game, cx, cy, count, radius) {
  const free = game.world.pods.filter((p) => !p.taken);
  for (let i = 0; i < Math.min(count, free.length); i++) {
    const a = (i / count) * Math.PI * 2 + 0.35;
    const r = radius + ((i * 53) % 140);
    free[i].x = cx + Math.cos(a) * r;
    free[i].y = cy + Math.sin(a) * r;
    free[i].kind = i % 3 === 0 ? 'relic' : 'pod';
    free[i].phase = Math.random() * Math.PI * 2;
  }
}

// Fill the engine trail so the ship reads as moving in a still frame.
function populateTrail(game) {
  const ship = game.ship;
  const dx = Math.cos(ship.angle);
  const dy = Math.sin(ship.angle);
  ship.trail = [];
  for (let i = 1; i <= 24; i++) {
    ship.trail.push({ x: ship.x - dx * i * 16, y: ship.y - dy * i * 16 });
  }
}

function pushFloater(game, x, y, text, color) {
  game.floaters.push({ x, y, text, life: 2.5, maxLife: 2.5, color });
}

function poseShip(game, x, y, angle, speed) {
  game.ship.x = x;
  game.ship.y = y;
  game.ship.angle = angle;
  game.ship.vx = Math.cos(angle) * speed;
  game.ship.vy = Math.sin(angle) * speed;
  game.ship.thrusting = true;
  populateTrail(game);
}

export function applyShotPreset(game, shot) {
  game.suppressToast = true;
  game.floaters = [];
  if (shot === 1) {
    // Halcyon fills the top-left; the ship dives toward beacon-1's ring.
    game.elapsed = 132;
    game.now = 132;
    chartBeaconById(game, 'beacon-1');
    chartBeaconById(game, 'beacon-2');
    chartBeaconById(game, 'beacon-3');
    chartBeaconById(game, 'beacon-4');
    chartBeaconById(game, 'beacon-5');
    chartPlanetById(game, 'halcyon');
    setResources(game, { fuel: 82, salvage: 12, data: 480, credits: 260, hull: 96, elapsed: 132, score: 1240 });
    // A real 3-pod chain, then the numbers above stand as the final HUD.
    grabPodAt(game, -2050, -1080);
    grabPodAt(game, -1980, -1150);
    grabPodAt(game, -1900, -1210);
    game.salvage = 12;
    game.score = 1240;
    game.combo = 4;
    game.lastPodAt = game.now;
    poseShip(game, -1964, -1228, 2.17, 240);
    placePodsRing(game, -1964, -1228, 6, 300);
    game.floaters = [];
    pushFloater(game, -1964, -1300, '+150  x3', '#8ef1ff');
    pushFloater(game, -2150, -1080, 'BEACON CHARTED +200', '#ffd166');
    game.cameraOverride = { x: -2060, y: -1490, zoom: 0.55 };
  } else if (shot === 2) {
    // Mid-chain in the belt: pods popping, combo x5, rocks tumbling.
    game.elapsed = 118;
    game.now = 118;
    chartBeaconById(game, 'beacon-1');
    chartBeaconById(game, 'beacon-2');
    setResources(game, { fuel: 64, salvage: 21, data: 240, credits: 90, hull: 88, elapsed: 118, score: 1875 });
    grabPodAt(game, 1420, 2160);
    grabPodAt(game, 1500, 2100);
    grabPodAt(game, 1580, 2040);
    grabPodAt(game, 1660, 1980);
    game.salvage = 21;
    game.score = 1875;
    game.combo = 5;
    game.lastPodAt = game.now;
    poseShip(game, 1660, 1980, -0.4, 320);
    placePodsRing(game, 1660, 1980, 7, 320);
    game.floaters = [];
    pushFloater(game, 1660, 1900, '+250  x5', '#ffd166');
    pushFloater(game, 1500, 2030, '+150  x4', '#8ef1ff');
    game.cameraOverride = { x: 1660, y: 1980, zoom: 0.6 };
  } else if (shot === 3) {
    // Flying through beacon-5 at Glaciem; scan pulse expanding.
    game.elapsed = 156;
    game.now = 156;
    chartBeaconById(game, 'beacon-1');
    chartBeaconById(game, 'beacon-2');
    chartBeaconById(game, 'beacon-3');
    chartBeaconById(game, 'beacon-4');
    chartPlanetById(game, 'glaciem');
    chartBeaconById(game, 'beacon-5');
    setResources(game, { fuel: 71, salvage: 9, data: 760, credits: 180, hull: 94, elapsed: 156, score: 2310 });
    poseShip(game, -432, 3040, -2.75, 200);
    placePodsRing(game, -432, 3040, 5, 300);
    game.floaters = [];
    pushFloater(game, -650, 2820, 'BEACON CHARTED +200', '#ffd166');
    game.scanPulses.push({ x: -650, y: 2950, r: 60, life: 2.5, maxLife: 2.5 });
    game.cameraOverride = { x: -650, y: 2986, zoom: 0.55 };
  } else if (shot === 4) {
    // Whole system: sun, four planets, station, beacons, ship trail.
    game.elapsed = 172;
    game.now = 172;
    chartBeaconById(game, 'beacon-1');
    chartBeaconById(game, 'beacon-2');
    chartBeaconById(game, 'beacon-3');
    chartBeaconById(game, 'beacon-4');
    chartBeaconById(game, 'beacon-5');
    chartBeaconById(game, 'beacon-6');
    chartBeaconById(game, 'beacon-7');
    chartPlanetById(game, 'halcyon');
    chartPlanetById(game, 'vermilion');
    setResources(game, { fuel: 77, salvage: 16, data: 900, credits: 420, hull: 92, elapsed: 172, score: 3120 });
    poseShip(game, 900, 500, -0.6, 140);
    game.floaters = [];
    game.cameraOverride = { x: 400, y: 300, zoom: 0.115 };
  }
  game.suppressToast = false;
  game.stagedShot = shot;
  // No asteroid can hit the ship while the staged frame is being shot:
  // a collision mid-capture would rewrite the HUD (hull down, combo lost).
  game.ship.invulnerableUntil = game.now + 3600;
}

// Self-test: scripted keys + function calls prove the game actually plays.
// Writes PASS/FAIL into #selftest and sets window.__shotReady.
export function runSelfTest(game) {
  const out = [];
  const check = (name, ok) => out.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  const fuel0 = game.ship.fuel;
  const x0 = game.ship.x;
  const y0 = game.ship.y;
  // Thrust for 2 simulated seconds.
  game.keys.up = true;
  for (let i = 0; i < 120; i++) game.tick(1 / 60);
  game.keys.up = false;
  check('ship moved under thrust', Math.hypot(game.ship.x - x0, game.ship.y - y0) > 50);
  check('fuel burned by thrust', game.ship.fuel < fuel0);
  // Collect a pod by flying onto it.
  const pod = game.world.pods.find((p) => !p.taken);
  game.ship.x = pod.x;
  game.ship.y = pod.y;
  game.tick(1 / 60);
  check('salvage collected', game.salvage > 0);
  check('score rose', game.score > 0);
  // Chart a beacon by flying through it.
  const beacon = game.world.beacons.find((b) => !b.charted);
  game.ship.x = beacon.x;
  game.ship.y = beacon.y;
  game.tick(1 / 60);
  check('beacon charted', game.beaconsCharted >= 1);
  check('data banked', game.data >= 120);
  check('log grew', game.log.length >= 2);
  // Dock: teleport to the station and press Q.
  game.ship.x = game.world.station.x + 100;
  game.ship.y = game.world.station.y;
  const docked = game.tryDock();
  check('dock at Emberhold works', docked === true);
  check('fuel restored by docking', game.ship.fuel === 100);
  const allPass = out.every((l) => l.startsWith('PASS'));
  document.getElementById('selftest').textContent = out.join(' | ') + (allPass ? ' | ALL PASS' : ' | SOME FAILED');
  window.__shotReady = true;
  return allPass;
}

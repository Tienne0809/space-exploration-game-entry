// world.js — builds the Aurelia star system: the dying red giant, four
// planets, Emberhold Station, the debris belt, 12 chart beacons and the
// salvage pods. Three sectors gate progress: chart beacons to unlock the
// next sector and reveal its hidden salvage caches.
import { makeRng, range } from './rng.js';

export const WORLD_SEED = 20261204;

export const SECTORS = [
  {
    id: 'ember',
    name: 'Ember Belt',
    tagline: 'Debris of the old freight lanes',
    palette: { sky: '#2a0a2e', nebula: '#ff5e3a', accent: '#ffb347' },
    beaconsNeeded: 0,
  },
  {
    id: 'frost',
    name: 'Frost Ring',
    tagline: 'Frozen methane, silent wrecks',
    palette: { sky: '#06182e', nebula: '#37c8e8', accent: '#8ef1ff' },
    beaconsNeeded: 4,
  },
  {
    id: 'crown',
    name: "Crown of Aurelia",
    tagline: 'The star itself is dying — hurry',
    palette: { sky: '#2e0618', nebula: '#ff3a7a', accent: '#ffd166' },
    beaconsNeeded: 8,
  },
];

export const PLANETS = [
  {
    id: 'halcyon', name: 'HALCYON', kind: 'ringed gas giant', sector: 'ember',
    x: -2600, y: -1500, r: 430,
    bands: ['#2ec4b6', '#7fe7d4', '#12836f', '#b8fff1', '#0f766e'],
    blurb: 'Ringed teal giant. Its shepherd moons hide old survey caches.',
    dataValue: 220,
  },
  {
    id: 'vermilion', name: 'VERMILION', kind: 'lava world', sector: 'ember',
    x: 2500, y: 1000, r: 270,
    bands: ['#ff6b35', '#c1121f', '#ffb703', '#7f1d1d', '#ff8c42'],
    blurb: 'Lava world. Rivers of molten rock glow through the cracks.',
    dataValue: 180,
  },
  {
    id: 'glaciem', name: 'GLACIEM', kind: 'ice world', sector: 'frost',
    x: -1100, y: 3400, r: 310,
    bands: ['#caf0f8', '#90e0ef', '#48cae4', '#e0fbfc', '#0096c7'],
    blurb: 'Ice world. Frozen methane lakes, aurorae at the poles.',
    dataValue: 200,
  },
  {
    id: 'threnody', name: 'THRENODY', kind: 'storm world', sector: 'crown',
    x: 3800, y: -2800, r: 250,
    bands: ['#e07a5f', '#f2cc8f', '#b5838d', '#e5989b', '#6d6875'],
    blurb: 'Storm world. A single cyclone has raged for three centuries.',
    dataValue: 260,
  },
];

export function buildStarSystem() {
  const rng = makeRng(WORLD_SEED);
  const world = {
    sun: { x: 0, y: 0, r: 880, name: 'AURELIA', kind: 'dying red giant' },
    planets: PLANETS.map((p) => ({ ...p, charted: false, slingshotUsed: false })),
    station: { x: 620, y: -620, r: 90, name: 'EMBERHOLD', kind: 'waystation' },
    asteroids: [],
    pods: [],
    beacons: [],
    caches: [],
    nebulae: [],
    stars: [],
  };

  // Nebula clouds: big soft colour fields so no frame is ever dead black.
  const nebulaSpots = [
    { x: -2600, y: -1500, r: 2600, c: 'rgba(46,196,182,0.28)' },
    { x: 2500, y: 1000, r: 2200, c: 'rgba(255,94,58,0.30)' },
    { x: -1100, y: 3400, r: 2400, c: 'rgba(55,200,232,0.26)' },
    { x: 3800, y: -2800, r: 2200, c: 'rgba(255,58,122,0.28)' },
    { x: 0, y: 0, r: 3400, c: 'rgba(255,120,40,0.20)' },
    { x: -4200, y: 2200, r: 2000, c: 'rgba(150,80,255,0.24)' },
    { x: 4200, y: 3200, r: 2000, c: 'rgba(255,180,60,0.18)' },
  ];
  for (const n of nebulaSpots) world.nebulae.push(n);

  // Parallax starfield (screen-space, three depths).
  for (let i = 0; i < 560; i++) {
    world.stars.push({
      x: rng(), y: rng(),
      depth: 0.15 + rng() * 0.55,
      size: 0.6 + rng() * 1.9,
      twinkle: rng() * Math.PI * 2,
      warm: rng() < 0.3,
    });
  }

  // Tumbling asteroids: a belt ring around the sun plus clusters by planet.
  for (let i = 0; i < 130; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const d = range(rng, 1500, 3400);
    world.asteroids.push({
      x: Math.cos(a) * d, y: Math.sin(a) * d,
      r: range(rng, 14, 46), rot: rng() * Math.PI * 2,
      spin: range(rng, -0.5, 0.5), vx: 0, vy: 0,
      crags: Math.floor(range(rng, 6, 10)),
    });
  }
  for (const p of world.planets) {
    for (let i = 0; i < 14; i++) {
      const a = range(rng, 0, Math.PI * 2);
      const d = p.r + range(rng, 140, 420);
      world.asteroids.push({
        x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d,
        r: range(rng, 10, 30), rot: rng() * Math.PI * 2,
        spin: range(rng, -0.6, 0.6), vx: 0, vy: 0,
        crags: Math.floor(range(rng, 6, 9)),
      });
    }
  }

  // Salvage pods: glowing gold hexes drifting in the belt.
  for (let i = 0; i < 44; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const d = range(rng, 1300, 3600);
    world.pods.push({
      x: Math.cos(a) * d, y: Math.sin(a) * d,
      kind: i % 7 === 0 ? 'relic' : 'pod',
      value: i % 7 === 0 ? 150 : 50,
      phase: rng() * Math.PI * 2,
      taken: false,
    });
  }

  // 12 chart beacons: 4 per sector, ringed around the sector's planets.
  const beaconSpots = [
    // Ember Belt
    { x: -2150, y: -950, sector: 'ember' }, { x: -3050, y: -2050, sector: 'ember' },
    { x: 2050, y: 550, sector: 'ember' }, { x: 2950, y: 1450, sector: 'ember' },
    // Frost Ring
    { x: -650, y: 2950, sector: 'frost' }, { x: -1550, y: 3850, sector: 'frost' },
    { x: 250, y: 3750, sector: 'frost' }, { x: -1900, y: 2900, sector: 'frost' },
    // Crown of Aurelia
    { x: 3350, y: -2350, sector: 'crown' }, { x: 4250, y: -3250, sector: 'crown' },
    { x: 3100, y: -3300, sector: 'crown' }, { x: 4500, y: -2200, sector: 'crown' },
  ];
  beaconSpots.forEach((b, i) => {
    world.beacons.push({
      id: `beacon-${i + 1}`, x: b.x, y: b.y, r: 110,
      sector: b.sector, charted: false, pulse: rng() * Math.PI * 2,
    });
  });

  // Hidden salvage caches: revealed when their planet is charted.
  world.caches = [
    { planet: 'halcyon', x: -1950, y: -2100, found: false },
    { planet: 'vermilion', x: 3050, y: 600, found: false },
    { planet: 'glaciem', x: -400, y: 2900, found: false },
    { planet: 'threnody', x: 4400, y: -2800, found: false },
  ];

  return world;
}

// The next beacon the player should fly to (nearest uncharted, unlocked).
export function nextBeacon(game) {
  const open = game.world.beacons.filter(
    (b) => !b.charted && sectorUnlocked(game, b.sector),
  );
  if (!open.length) return null;
  open.sort(
    (a, b) =>
      Math.hypot(a.x - game.ship.x, a.y - game.ship.y) -
      Math.hypot(b.x - game.ship.x, b.y - game.ship.y),
  );
  return open[0];
}

export function sectorUnlocked(game, sectorId) {
  const sector = SECTORS.find((s) => s.id === sectorId);
  return game.beaconsCharted >= sector.beaconsNeeded;
}

export function sectorOf(game, sectorId) {
  return SECTORS.find((s) => s.id === sectorId);
}

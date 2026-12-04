// world.js — builds the Kestrel Reach star system: one star, six planets,
// a derelict station, an anomaly, an asteroid belt, nebulae and starfield.
// Planet names, colours and survey blurbs are invented for this game.
import { mulberry32, rangeFrom } from './rng.js';

export const WORLD_SEED = 20261204;
export const SYSTEM_RADIUS = 4200;

function makePlanet(random, def) {
  const craters = [];
  const craterCount = def.kind === 'rock' ? 14 : def.kind === 'desert' ? 9 : 0;
  for (let i = 0; i < craterCount; i++) {
    craters.push({
      angle: random() * Math.PI * 2,
      dist: random() * 0.62,
      r: rangeFrom(random, 0.05, 0.16),
    });
  }
  const bands = [];
  if (def.kind === 'gas') {
    for (let i = 0; i < 9; i++) bands.push({ y: -0.9 + i * 0.225, w: rangeFrom(random, 0.1, 0.22), tone: random() });
  }
  return { ...def, craters, bands, scanned: false };
}

export function createWorld() {
  const random = mulberry32(WORLD_SEED);

  const star = {
    name: 'Solara Prime',
    x: 0,
    y: 0,
    r: 250,
    color: '#ffb347',
    core: '#fff3c4',
  };

  const planets = [
    makePlanet(random, {
      id: 'veyne', name: 'Veyne', kind: 'rock',
      x: 1480, y: -940, r: 92,
      base: '#c65a2e', dark: '#7a2d12', light: '#f0925a',
      dataValue: 120,
      blurb: 'Scorched rock world. Glass deserts, iron-rich ridges, old lava tubes.',
    }),
    makePlanet(random, {
      id: 'kethra', name: 'Kethra', kind: 'ocean',
      x: -1420, y: -720, r: 132,
      base: '#1e6fd9', dark: '#0b3a7a', light: '#7cc4ff',
      dataValue: 180,
      blurb: 'Ocean world. Unbroken blue seas, storm cells, a warm equatorial current.',
    }),
    makePlanet(random, {
      id: 'ossian', name: 'Ossian', kind: 'desert',
      x: -2240, y: 920, r: 112,
      base: '#c98f4e', dark: '#8a5a24', light: '#f2c98a',
      dataValue: 140,
      blurb: 'Desert world. Canyon networks, dune seas, buried riverbeds.',
    }),
    makePlanet(random, {
      id: 'pyrrhos', name: 'Pyrrhos', kind: 'gas',
      x: 2140, y: 1240, r: 192,
      base: '#d9a05b', dark: '#8a5a1e', light: '#f7d9a0',
      dataValue: 220,
      blurb: 'Ringed gas giant. Helium-3 rich cloud decks, a storm the size of a moon.',
    }),
    makePlanet(random, {
      id: 'neravine', name: 'Neravine', kind: 'ice',
      x: 620, y: 2460, r: 102,
      base: '#9fd8e8', dark: '#4a7d92', light: '#eafcff',
      dataValue: 150,
      blurb: 'Ice world. Frozen methane lakes, pressure ridges, aurorae at the poles.',
    }),
    makePlanet(random, {
      id: 'thalwick', name: 'Thalwick', kind: 'jungle',
      x: -940, y: 2240, r: 122,
      base: '#3f9e4d', dark: '#1d5c28', light: '#8fe08a',
      dataValue: 160,
      blurb: 'Jungle world. Chlorophyll seas, canopy continents, bio-luminescent reefs.',
    }),
  ];

  const station = {
    id: 'wayfarer9', name: 'Wayfarer-9', kind: 'station',
    x: 60, y: -1960, r: 46,
    dataValue: 200,
    blurb: 'Derelict waystation. Dock here to refuel, repair and sell helium-3.',
  };

  const anomaly = {
    id: 'shroud', name: 'The Shroud', kind: 'anomaly',
    x: 2960, y: -420, r: 74,
    dataValue: 260,
    blurb: 'Anomaly. A folded pocket of nebula that hums on every band at once.',
  };

  // Survey sites: every planet plus the station and the anomaly.
  const sites = [...planets, station, anomaly];

  // Asteroid belt: a wide ring beyond the outer planets.
  const asteroids = [];
  for (let i = 0; i < 200; i++) {
    const angle = random() * Math.PI * 2;
    const dist = rangeFrom(random, 3350, 3850);
    asteroids.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      r: rangeFrom(random, 12, 36),
      spin: rangeFrom(random, -0.4, 0.4),
      angle: random() * Math.PI * 2,
      drift: rangeFrom(random, 2, 9) * (random() < 0.5 ? -1 : 1),
      shade: rangeFrom(random, 0.45, 0.85),
    });
  }

  // Nebula blobs: fixed world positions, drawn with soft radial gradients.
  const nebulae = [
    { x: -2600, y: -1800, r: 1500, color: '88, 60, 180' },
    { x: 2800, y: 2200, r: 1700, color: '20, 110, 140' },
    { x: 400, y: 3200, r: 1300, color: '160, 50, 90' },
    { x: -3200, y: 1600, r: 1200, color: '40, 90, 170' },
  ];

  // Three parallax star layers, fixed in world space.
  const starLayers = [0.12, 0.3, 0.55].map((parallax, layer) => {
    const stars = [];
    const count = [260, 190, 130][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rangeFrom(random, -5200, 5200),
        y: rangeFrom(random, -5200, 5200),
        r: rangeFrom(random, 0.6, 1.4 + layer * 0.7),
        twinkle: rangeFrom(random, 0, Math.PI * 2),
        warm: random() < 0.25,
      });
    }
    return { parallax, stars };
  });

  return { star, planets, station, anomaly, sites, asteroids, nebulae, starLayers };
}

export function siteById(world, id) {
  return world.sites.find((site) => site.id === id);
}

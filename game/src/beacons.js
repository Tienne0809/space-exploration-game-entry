// beacons.js — charting beacon rings and planets: the discovery economy.
// Flying through a beacon ring charts it, banks DATA, writes a log line
// and reveals a hidden salvage cache. Charting a planet's ring charts the
// planet itself. Discoveries change the next move: each charted beacon
// unlocks the next sector's beacons and caches.
import { sectorUnlocked, nextBeacon } from './world.js';

export function registerDiscovery(game, text) {
  game.log.unshift({ time: game.elapsed, kind: 'discovery', text });
  if (game.log.length > 6) game.log.pop();
}

export function chartBeaconRing(game, beacon) {
  if (beacon.charted) return;
  beacon.charted = true;
  game.beaconsCharted += 1;
  game.data += 120;
  game.score += 200;
  game.scanPulses.push({ x: beacon.x, y: beacon.y, r: 30, life: 1.8, maxLife: 1.8 });
  game.floaters.push({
    x: beacon.x, y: beacon.y - 60, text: 'BEACON CHARTED +200',
    life: 1.8, maxLife: 1.8, color: '#ffd166',
  });
  registerDiscovery(
    game,
    `Beacon ${beacon.id.slice(7)} charted — ${beacon.sector.toUpperCase()} sector mapped. (+120 DATA)`,
  );
  game.sfx('chart');
  // Every 4th beacon unlocks a new sector; say so in the log.
  if (game.beaconsCharted === 4) {
    registerDiscovery(game, 'FROST RING unlocked — new beacons and caches on the far side.');
    game.showToast('SECTOR UNLOCKED — FROST RING');
  } else if (game.beaconsCharted === 8) {
    registerDiscovery(game, "CROWN OF AURELIA unlocked — the star is dying, be quick.");
    game.showToast('SECTOR UNLOCKED — CROWN OF AURELIA');
  }
}

export function chartPlanet(game, planet) {
  if (planet.charted) return;
  planet.charted = true;
  game.data += planet.dataValue;
  game.score += planet.dataValue;
  game.scanPulses.push({ x: planet.x, y: planet.y, r: planet.r, life: 2.2, maxLife: 2.2 });
  registerDiscovery(
    game,
    `${planet.name} charted — ${planet.blurb} (+${planet.dataValue} DATA)`,
  );
  // Charting a planet reveals its hidden salvage cache on the log + map.
  const cache = game.world.caches.find((c) => c.planet === planet.id);
  if (cache && !cache.found) {
    game.addLog(`Hidden cache pinged near ${planet.name} — gold marker on the map. Go get it.`);
  }
  game.sfx('chart');
}

export function sweepBeacons(game) {
  const ship = game.ship;
  for (const beacon of game.world.beacons) {
    if (beacon.charted || !sectorUnlocked(game, beacon.sector)) continue;
    if (Math.hypot(ship.x - beacon.x, ship.y - beacon.y) < beacon.r) {
      chartBeaconRing(game, beacon);
    }
  }
  // Planet charting: skim a planet's ring zone to chart it.
  for (const planet of game.world.planets) {
    if (planet.charted) continue;
    const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
    if (d < planet.r + 90) chartPlanet(game, planet);
  }
  // Hidden caches: fly onto the gold marker to crack it open.
  for (const cache of game.world.caches) {
    if (cache.found) continue;
    const planet = game.world.planets.find((p) => p.id === cache.planet);
    if (!planet || !planet.charted) continue;
    if (Math.hypot(ship.x - cache.x, ship.y - cache.y) < 60) {
      cache.found = true;
      game.salvage += 80;
      game.score += 160;
      game.floaters.push({
        x: cache.x, y: cache.y - 30, text: 'CACHE CRACKED +80 SALVAGE',
        life: 1.8, maxLife: 1.8, color: '#ffd166',
      });
      registerDiscovery(game, `Hidden cache near ${planet.name} cracked open — 80 salvage, old survey gear inside.`);
      game.sfx('combo');
    }
  }
}

export function missionObjective(game) {
  const next = nextBeacon(game);
  if (game.beaconsCharted >= 12) return 'ALL 12 BEACONS CHARTED — MISSION COMPLETE';
  if (!next) return 'CHART ALL 12 BEACONS';
  return `CHART ALL 12 BEACONS — ${game.beaconsCharted}/12 · NEXT: BEACON ${next.id.slice(7)} (${next.sector.toUpperCase()})`;
}

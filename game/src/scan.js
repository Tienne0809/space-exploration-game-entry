// scan.js — the survey economy: scanning sites, mining helium-3, docking.
// Every discovery changes the next move: data is the score, helium-3 sells
// for credits at the station, fuel is the clock that forces the route.
import { refuelShip } from './ship.js';

export const SCAN_RANGE = 360;
export const MINE_RANGE_ASTEROID = 230;
export const MINE_RANGE_GAS = 480;
export const DOCK_RANGE = 230;
export const HE3_SELL_PRICE = 6;

export function nearestUnscannedSite(game) {
  let best = null;
  let bestDist = Infinity;
  for (const site of game.world.sites) {
    if (site.scanned) continue;
    const dist = Math.hypot(site.x - game.ship.x, site.y - game.ship.y) - site.r;
    if (dist < bestDist) {
      bestDist = dist;
      best = site;
    }
  }
  return best ? { site: best, dist: bestDist } : null;
}

export function nearestScannableSite(game) {
  const found = nearestUnscannedSite(game);
  if (found && found.dist <= SCAN_RANGE) return found.site;
  return null;
}

export function registerDiscovery(game, site, headline) {
  site.scanned = true;
  game.data += site.dataValue;
  game.surveyedCount += 1;
  game.score = game.data + Math.floor(game.credits / 10);
  const entry = {
    time: game.elapsed,
    kind: site.kind,
    text: headline,
  };
  game.log.unshift(entry);
  if (game.log.length > 30) game.log.length = 30;
  game.onDiscovery(entry);
  if (game.surveyedCount >= game.world.sites.length) {
    game.complete = true;
    game.onExpeditionComplete();
  }
  return entry;
}

export function fireScanPulse(game) {
  const site = nearestScannableSite(game);
  if (!site) {
    game.onScanFailed();
    return null;
  }
  if (game.ship.fuel < 3) {
    game.onScanNoFuel();
    return null;
  }
  game.ship.fuel = Math.max(0, game.ship.fuel - 3);
  game.scanPulses.push({ x: site.x, y: site.y, r: site.r, life: 1, maxLife: 1 });
  game.audio.scanBlip();
  const headline = `${site.name} surveyed — ${site.blurb} (+${site.dataValue} DATA)`;
  registerDiscovery(game, site, headline);
  return site;
}

export function nearestMineTarget(game) {
  // Gas giant first (rich), then the closest asteroid in range.
  const pyrrhos = game.world.planets.find((p) => p.id === 'pyrrhos');
  const gasDist = Math.hypot(pyrrhos.x - game.ship.x, pyrrhos.y - game.ship.y) - pyrrhos.r;
  if (gasDist <= MINE_RANGE_GAS) return { kind: 'gas', x: pyrrhos.x, y: pyrrhos.y, dist: gasDist };
  let best = null;
  let bestDist = Infinity;
  for (const rock of game.world.asteroids) {
    const dist = Math.hypot(rock.x - game.ship.x, rock.y - game.ship.y) - rock.r;
    if (dist < bestDist) {
      bestDist = dist;
      best = rock;
    }
  }
  if (best && bestDist <= MINE_RANGE_ASTEROID) return { kind: 'rock', x: best.x, y: best.y, dist: bestDist };
  return null;
}

export function mineHelium3(game, dt) {
  const target = nearestMineTarget(game);
  if (!target) return false;
  if (game.ship.fuel <= 0) return false;
  const rate = target.kind === 'gas' ? 9 : 5;
  game.he3 += rate * dt;
  game.he3 = Math.round(game.he3 * 10) / 10;
  game.ship.fuel = Math.max(0, game.ship.fuel - 1.1 * dt);
  game.mining = { x: target.x, y: target.y, kind: target.kind, life: 0.12 };
  if (Math.random() < dt * 2) game.audio.mineTick();
  return true;
}

export function dockAtStation(game) {
  const station = game.world.station;
  const dist = Math.hypot(station.x - game.ship.x, station.y - game.ship.y) - station.r;
  if (dist > DOCK_RANGE) return false;
  const sold = Math.floor(game.he3);
  const earned = sold * HE3_SELL_PRICE;
  game.credits += earned;
  game.he3 = 0;
  refuelShip(game.ship);
  game.score = game.data + Math.floor(game.credits / 10);
  const entry = {
    time: game.elapsed,
    kind: 'station',
    text: `Docked at Wayfarer-9 — refuelled, hull repaired, sold ${sold} He-3 for ${earned} CR`,
  };
  game.log.unshift(entry);
  if (game.log.length > 30) game.log.length = 30;
  game.onDiscovery(entry);
  game.audio.dockChime();
  return true;
}

export function checkAsteroidCollision(game) {
  for (const rock of game.world.asteroids) {
    const dist = Math.hypot(rock.x - game.ship.x, rock.y - game.ship.y);
    if (dist < rock.r + 14) {
      const now = game.elapsed;
      if (now - game.lastHitAt < 0.8) return;
      game.lastHitAt = now;
      const push = 160;
      const dx = (game.ship.x - rock.x) / (dist || 1);
      const dy = (game.ship.y - rock.y) / (dist || 1);
      game.ship.vx += dx * push;
      game.ship.vy += dy * push;
      game.ship.hull = Math.max(0, game.ship.hull - 9);
      game.audio.thunk();
      game.onHullHit();
      if (game.ship.hull <= 0) {
        recoverShip(game);
      }
      return;
    }
  }
}

export function recoverShip(game) {
  const station = game.world.station;
  game.ship.x = station.x + 120;
  game.ship.y = station.y + 120;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.hull = 100;
  game.ship.fuel = 50;
  const lost = Math.floor(game.data * 0.25);
  game.data -= lost;
  game.score = game.data + Math.floor(game.credits / 10);
  const entry = {
    time: game.elapsed,
    kind: 'hazard',
    text: `Hull lost in the belt — Wayfarer-9 recovery tug hauled you back (−${lost} DATA)`,
  };
  game.log.unshift(entry);
  game.onDiscovery(entry);
}

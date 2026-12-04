// rng.js — deterministic seeded random numbers for the star system.
// Every procedural element (starfield, craters, asteroids) comes from one
// seed, so the same game always renders the same sky.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rangeFrom(random, min, max) {
  return min + random() * (max - min);
}

export function pickFrom(random, list) {
  return list[Math.floor(random() * list.length)];
}

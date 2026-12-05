# NOVA HARVEST — Salvage Run at Aurelia's Last Light

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Tienne0809/space-exploration-game-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Tienne0809/space-exploration-game-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An entry for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

**NOVA HARVEST** is a complete 2D space exploration game that runs offline from
static files — no build step, no network. The red giant Aurelia is collapsing
in 5:00. You pilot the salvage skiff *Cinderwing* through its debris belt:
grab glowing salvage pods, chain them into a combo up to x5, slingshot around
planets, and fly through gold beacon rings to chart all 12 beacons across
three sectors — Ember Belt, Frost Ring, and the Crown of Aurelia — before the
star dies.

## How to play

- **Goal:** chart all 12 beacon rings before Aurelia collapses (5:00 on the clock).
- **Thrust:** WASD or arrow keys. The ship drifts — plan your burns.
- **Autopilot:** click anywhere to set a nav waypoint; the ship flies there.
- **Salvage:** fly through glowing pods to collect them. Grab pods within 6 seconds of each other to raise the COMBO (up to x5). A rock strike resets it.
- **Chart:** fly through a gold beacon ring to chart it (+120 DATA). Fly close to a planet to chart the planet — it reveals a hidden gold cache.
- **Slingshot:** skim a planet and gravity flings you onward (+25 score).
- **Dock:** press **Q** near Emberhold Station to refuel, repair and sell salvage for credits.
- **Hazards:** tumbling asteroids hurt. Lose your hull and a rescue tug drags you back to Emberhold — minus a quarter of your salvage.
- **Fuel is the clock too:** thrusting burns it, and the station is the only refuel.

## Run it locally

Serve `game/` with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 — desktop Chrome recommended.

## Layout

- `game/` — the playable game (HTML + CSS + ES modules, no dependencies)
  - `src/world.js` — the Aurelia star system: sun, planets, sectors, beacons
  - `src/pilot.js` — ship physics, thrust trail, slingshots, docking, rescue
  - `src/salvage.js` — pod collection, combo chains, scoring
  - `src/beacons.js` — beacon charting, discoveries, sector unlocks
  - `src/render.js` — canvas scene: nebula, sun corona, planets, ship, particles
  - `src/hud.js` — resource figures, objectives, discovery log, minimap
  - `src/audio.js` — synthesized WebAudio sounds (no audio files)
  - `src/input.js` — keyboard + mouse + autopilot
  - `src/staging.js` — demo states for the screenshots (`?shot=1..4`) + self-test
  - `src/rng.js` — seeded random numbers
- `screenshots/` — real renders of the running game
- `main.ts` — the make.fun entrypoint (Node 22, stdlib only)

All art, sounds, names and fiction are original to this game.

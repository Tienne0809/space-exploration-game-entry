# VOIDCHART — Deep Range Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Tienne0809/space-exploration-game-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Tienne0809/space-exploration-game-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An entry for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

**VOIDCHART** is a complete 2D space exploration game that runs offline from
static files — no build step, no network. You pilot a survey ship across the
Kestrel Reach star system: six planets, a derelict waystation, a humming
anomaly and a gravel asteroid belt, all waiting to be charted.

## How to play

- **Goal:** survey all 8 sites. Each survey banks DATA and raises your score.
- **Thrust:** WASD or arrow keys. The ship drifts — plan your burns.
- **Autopilot:** click anywhere to set a nav waypoint; the ship flies there.
- **Scan:** fly within range of a ◆ site and press **E** (costs 3 fuel).
- **Mine:** hold **M** near asteroids or the gas giant Pyrrhos to collect helium-3.
- **Dock:** press **Q** near Wayfarer-9 to refuel, repair and sell helium-3 for credits.
- **Hazards:** asteroids hurt. Lose your hull and a recovery tug drags you back to the station — minus a quarter of your DATA.
- **Fuel is the clock:** thrusting burns it, and the station is the only refuel.

## Run it locally

Serve `game/` with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 — desktop Chrome recommended.

## Layout

- `game/` — the playable game (HTML + CSS + ES modules, no dependencies)
  - `src/world.js` — the Kestrel Reach star system
  - `src/ship.js` — ship physics, thrust, trail, hull
  - `src/scan.js` — scanning, mining, docking, discovery economy
  - `src/render.js` — canvas scene: nebulae, planets, station, anomaly
  - `src/hud.js` — resource figures, objectives, discovery log, minimap
  - `src/audio.js` — synthesized WebAudio sounds (no audio files)
  - `src/input.js` — keyboard + mouse + autopilot
  - `src/staging.js` — demo states for the screenshots (`?shot=1..4`)
  - `src/rng.js` — seeded random numbers
- `screenshots/` — real renders of the running game
- `main.ts` — the make.fun entrypoint (Node 22, stdlib only)

All art, sounds, names and fiction are original to this game.

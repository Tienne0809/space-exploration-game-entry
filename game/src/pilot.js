// pilot.js — the salvage skiff Cinderwing: thrust, drift, banking, engine
// trail, gravity slingshots past planets, asteroid collisions, docking.
export function makeShip() {
  return {
    x: 620, y: -900, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, hull: 100, radius: 26,
    thrusting: false, trail: [], bank: 0,
    invulnerableUntil: 0, docked: false,
  };
}

const THRUST = 420;      // px/s^2
const MAX_SPEED = 620;   // px/s
const DRAG = 0.12;       // gentle space drag so the ship stays controllable
const TURN = 3.4;        // rad/s

export function steerShip(game, dt, keys) {
  const ship = game.ship;
  ship.thrusting = false;
  if (keys.left) ship.angle -= TURN * dt;
  if (keys.right) ship.angle += TURN * dt;
  if (keys.up && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - 1.6 * dt);
    ship.thrusting = true;
    spawnThrustParticles(game);
  }
  if (keys.down) {
    // Space brake: bleed velocity fast, costs a little fuel.
    ship.vx *= Math.pow(0.12, dt);
    ship.vy *= Math.pow(0.12, dt);
    ship.fuel = Math.max(0, ship.fuel - 0.5 * dt);
  }
  // Autopilot: steer toward the nav waypoint, thrust when aligned.
  if (game.navTarget && !keys.up) {
    const dx = game.navTarget.x - ship.x;
    const dy = game.navTarget.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) {
      game.navTarget = null;
    } else {
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-TURN * dt, Math.min(TURN * dt, diff));
      if (Math.abs(diff) < 0.5 && ship.fuel > 0) {
        ship.vx += Math.cos(ship.angle) * THRUST * dt;
        ship.vy += Math.sin(ship.angle) * THRUST * dt;
        ship.fuel = Math.max(0, ship.fuel - 1.6 * dt);
        ship.thrusting = true;
        spawnThrustParticles(game);
      }
    }
  }
  // Gravity slingshot: skim a planet and get flung onward, once per pass.
  for (const p of game.world.planets) {
    const dx = ship.x - p.x;
    const dy = ship.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < p.r * 2.4 && d > p.r + 40) {
      const pull = 26000 / (d * d);
      ship.vx += (-dx / d) * pull * dt * 60;
      ship.vy += (-dy / d) * pull * dt * 60;
      if (!p.slingshotUsed && d < p.r * 1.5) {
        p.slingshotUsed = true;
        const boost = 260;
        ship.vx += (Math.cos(ship.angle) * boost) / 2;
        ship.vy += (Math.sin(ship.angle) * boost) / 2;
        game.score += 25;
        game.floaters.push({
          x: ship.x, y: ship.y - 40, text: 'SLINGSHOT! +25',
          life: 1.6, maxLife: 1.6, color: '#8ef1ff',
        });
        game.addLog('Slingshot around ' + p.name + ' — gravity did the flying. (+25)');
        game.sfx('slingshot');
      }
    } else if (d > p.r * 3.2) {
      p.slingshotUsed = false;
    }
  }
  // Cap speed, apply drag, integrate.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.vx *= Math.pow(1 - DRAG, dt * 60);
  ship.vy *= Math.pow(1 - DRAG, dt * 60);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Banking: the ship visibly leans into turns.
  const targetBank = keys.left ? -0.35 : keys.right ? 0.35 : 0;
  ship.bank += (targetBank - ship.bank) * Math.min(1, dt * 8);
  // Trail: keep the last engine positions for the glow ribbon.
  ship.trail.unshift({ x: ship.x, y: ship.y });
  if (ship.trail.length > 42) ship.trail.pop();
}

function spawnThrustParticles(game) {
  const ship = game.ship;
  const bx = ship.x - Math.cos(ship.angle) * 30;
  const by = ship.y - Math.sin(ship.angle) * 30;
  for (let i = 0; i < 3; i++) {
    game.particles.push({
      x: bx + (Math.random() - 0.5) * 10,
      y: by + (Math.random() - 0.5) * 10,
      vx: -Math.cos(ship.angle) * 160 + (Math.random() - 0.5) * 60,
      vy: -Math.sin(ship.angle) * 160 + (Math.random() - 0.5) * 60,
      life: 0.45, maxLife: 0.45,
      size: 3 + Math.random() * 4,
      color: Math.random() < 0.5 ? '#ffb347' : '#37c8e8',
    });
  }
}

// Asteroid impacts: damage, knockback, shake, combo reset.
export function collideAsteroids(game) {
  const ship = game.ship;
  if (game.now < ship.invulnerableUntil) return;
  for (const rock of game.world.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const d = Math.hypot(dx, dy);
    if (d < rock.r + ship.radius - 6) {
      ship.hull -= 14;
      ship.vx = (dx / d) * 320;
      ship.vy = (dy / d) * 320;
      ship.invulnerableUntil = game.now + 1.2;
      game.combo = 1;
      game.shake = 14;
      game.sfx('hit');
      game.addLog('Hull strike on a rock — ' + Math.max(0, Math.round(ship.hull)) + ' hull left. Combo lost.');
      burstParticles(game, ship.x, ship.y, '#ff5e3a', 22);
      if (ship.hull <= 0) {
        rescueTow(game);
      }
      return;
    }
  }
}

function burstParticles(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 220;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.7, maxLife: 0.7, size: 2 + Math.random() * 5, color,
    });
  }
}

// Hull zero: a rescue tug drags the skiff back to Emberhold, costing a
// quarter of the banked salvage — the same sting as a lost expedition.
export function rescueTow(game) {
  const ship = game.ship;
  const lost = Math.floor(game.salvage * 0.25);
  game.salvage -= lost;
  ship.x = game.world.station.x + 140;
  ship.y = game.world.station.y + 60;
  ship.vx = 0;
  ship.vy = 0;
  ship.hull = 60;
  ship.fuel = 100;
  game.navTarget = null;
  game.addLog(`Rescue tug hauled Cinderwing back to Emberhold — lost ${lost} salvage.`);
  game.showToast('RESCUE TOW — back at Emberhold. Salvage lost: ' + lost);
  game.sfx('rescue');
}

// Dock at Emberhold: refuel, repair, sell salvage for credits.
export function dockAtStation(game) {
  const ship = game.ship;
  const st = game.world.station;
  if (Math.hypot(ship.x - st.x, ship.y - st.y) > st.r + 130) return false;
  const earned = game.salvage * 10;
  game.credits += earned;
  game.score += Math.floor(earned / 2);
  game.addLog(`Docked at Emberhold — sold ${game.salvage} salvage for ${earned} credits, refuelled, hull patched.`);
  game.showToast(`DOCKED — +${earned} credits · fuel + hull restored`);
  game.salvage = 0;
  ship.fuel = 100;
  ship.hull = 100;
  game.sfx('dock');
  return true;
}

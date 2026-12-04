// ship.js — the survey ship: Newtonian thrust, drag, engine trail, hull.
// Fuel drains while thrusting; the ship drifts when the engines are off,
// so every route is a decision about fuel and time.
export const SHIP_THRUST = 300;
export const SHIP_MAX_SPEED = 430;
export const SHIP_DRAG = 0.45;
export const FUEL_BURN_PER_SECOND = 2.4;
export const FUEL_MAX = 100;
export const HULL_MAX = 100;

export function createShip() {
  return {
    x: 420,
    y: -420,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 4,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    trail: [],
    thrusting: false,
    braking: false,
  };
}

export function updateShip(ship, input, dt) {
  ship.thrusting = false;
  ship.braking = false;

  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;

  // Mouse waypoint autopilot: steer toward the waypoint when no keys held.
  if (ax === 0 && ay === 0 && input.waypoint) {
    const dx = input.waypoint.x - ship.x;
    const dy = input.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 26) {
      ax = dx / dist;
      ay = dy / dist;
    } else {
      input.waypoint = null;
    }
  }

  const mag = Math.hypot(ax, ay);
  if (mag > 0 && ship.fuel > 0) {
    ax /= mag;
    ay /= mag;
    ship.vx += ax * SHIP_THRUST * dt;
    ship.vy += ay * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_SECOND * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(ay, ax);
  }

  if (input.brake) {
    ship.vx *= Math.pow(0.02, dt);
    ship.vy *= Math.pow(0.02, dt);
    ship.braking = true;
  } else {
    const drag = Math.exp(-SHIP_DRAG * dt);
    ship.vx *= drag;
    ship.vy *= drag;
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Engine trail: short-lived particles behind the ship.
  if (ship.thrusting) {
    for (let i = 0; i < 2; i++) {
      ship.trail.push({
        x: ship.x - Math.cos(ship.angle) * 18 + (Math.random() - 0.5) * 8,
        y: ship.y - Math.sin(ship.angle) * 18 + (Math.random() - 0.5) * 8,
        life: 0.55,
        maxLife: 0.55,
        size: 3 + Math.random() * 3,
      });
    }
  }
  for (let i = ship.trail.length - 1; i >= 0; i--) {
    ship.trail[i].life -= dt;
    if (ship.trail[i].life <= 0) ship.trail.splice(i, 1);
  }
  if (ship.trail.length > 90) ship.trail.splice(0, ship.trail.length - 90);
}

export function damageShip(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
}

export function refuelShip(ship) {
  ship.fuel = FUEL_MAX;
  ship.hull = HULL_MAX;
}

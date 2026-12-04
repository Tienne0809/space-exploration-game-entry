// render.js — draws the whole scene on one canvas: nebulae, parallax
// starfield, the star, planets with distinct surfaces, the station, the
// anomaly, the asteroid belt, scan pulses, the ship and its trail.
function lightDirection(fromX, fromY, toX, toY) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function drawPlanetBody(ctx, planet, star, now) {
  const { x, y, r } = planet;
  const light = lightDirection(star.x, star.y, x, y);
  const lx = x - light.x * r * 0.45;
  const ly = y - light.y * r * 0.45;

  const g = ctx.createRadialGradient(lx, ly, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, planet.light);
  g.addColorStop(0.45, planet.base);
  g.addColorStop(1, planet.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  if (planet.kind === 'gas') {
    for (const band of planet.bands) {
      ctx.fillStyle = band.tone > 0.5 ? 'rgba(255,235,200,0.28)' : 'rgba(120,70,20,0.30)';
      const by = y + band.y * r;
      ctx.fillRect(x - r, by - band.w * r, r * 2, band.w * r * 2);
    }
    // The great storm.
    ctx.fillStyle = 'rgba(255,210,160,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.25, y + r * 0.35, r * 0.34, r * 0.16, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,190,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.25, y + r * 0.35, r * 0.34, r * 0.16, 0.2, 0, Math.PI * 2);
    ctx.stroke();
    // Rings.
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(240,220,180,0.55)';
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,220,180,0.3)';
    ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
  }

  if (planet.kind === 'rock' || planet.kind === 'desert') {
    for (const crater of planet.craters) {
      const cx = x + Math.cos(crater.angle) * crater.dist * r;
      const cy = y + Math.sin(crater.angle) * crater.dist * r;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, crater.r * r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, crater.r * r, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
  }

  if (planet.kind === 'ocean') {
    // Horizontal cloud bands, like weather streaks over an ocean.
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    for (let i = 0; i < 4; i++) {
      const yy = y - r * 0.55 + i * r * 0.34;
      const off = i % 2 === 0 ? -r * 0.08 : r * 0.14;
      ctx.beginPath();
      ctx.ellipse(x + off, yy, r * (0.52 - (i % 2) * 0.14), r * 0.09, 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,90,60,0.35)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y + r * 0.25, r * 0.3, r * 0.18, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (planet.kind === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.82, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.82, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const yy = y - r * 0.5 + i * r * 0.33;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.8, yy);
      ctx.lineTo(x + r * 0.8, yy + r * 0.12);
      ctx.stroke();
    }
  }

  if (planet.kind === 'jungle') {
    ctx.fillStyle = 'rgba(10,60,20,0.4)';
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.45, r * 0.3, r * 0.16, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(180,255,140,0.25)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.2, y - r * 0.3, r * 0.35, r * 0.12, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Night side terminator.
  const shade = ctx.createLinearGradient(
    x - light.x * r, y - light.y * r, x + light.x * r, y + light.y * r,
  );
  shade.addColorStop(0, 'rgba(0,0,10,0)');
  shade.addColorStop(0.62, 'rgba(0,0,10,0)');
  shade.addColorStop(1, 'rgba(0,0,10,0.5)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();

  // Atmosphere rim.
  ctx.strokeStyle = planet.kind === 'ocean' ? 'rgba(140,200,255,0.5)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawStation(ctx, station, now) {
  const { x, y, r } = station;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(now * 0.25);
  ctx.strokeStyle = '#9fb4c8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5d7488';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.strokeStyle = '#c8d8e8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 0.6);
  g.addColorStop(0, '#ffe9b0');
  g.addColorStop(1, '#8a6a2a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  // Dock lights.
  ctx.fillStyle = '#7dff9a';
  ctx.beginPath();
  ctx.arc(x + r * 0.85, y - r * 0.2, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawAnomaly(ctx, anomaly, now) {
  const { x, y, r } = anomaly;
  const pulse = 1 + Math.sin(now * 1.6) * 0.08;
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 1.6 * pulse);
  g.addColorStop(0, 'rgba(220,170,255,0.9)');
  g.addColorStop(0.4, 'rgba(140,80,220,0.45)');
  g.addColorStop(1, 'rgba(80,30,140,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,200,255,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a0 = now * (0.6 + i * 0.2) + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(x, y, r * (0.45 + i * 0.25), a0, a0 + Math.PI * 1.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawShip(ctx, ship, now) {
  // Trail.
  for (const p of ship.trail) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = `rgba(255,170,60,${(alpha * 0.7).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Engine flame.
  if (ship.thrusting) {
    const flicker = 14 + Math.sin(now * 40) * 5;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, 'rgba(255,220,120,0.95)');
    flame.addColorStop(0.5, 'rgba(255,140,40,0.7)');
    flame.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-14 - flicker, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a swept survey dart.
  const hull = ctx.createLinearGradient(-16, 0, 20, 0);
  hull.addColorStop(0, '#5d7488');
  hull.addColorStop(0.55, '#c8d8e8');
  hull.addColorStop(1, '#eef6ff');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-16, 16);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,40,0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cockpit.
  ctx.fillStyle = '#7ee7ff';
  ctx.beginPath();
  ctx.ellipse(8, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Survey dish.
  ctx.strokeStyle = '#dfeaf5';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-4, -11, 4, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Soft glow under the ship.
  const glow = ctx.createRadialGradient(ship.x, ship.y, 2, ship.x, ship.y, 34);
  glow.addColorStop(0, 'rgba(140,220,255,0.18)');
  glow.addColorStop(1, 'rgba(140,220,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawSiteLabel(ctx, site, camera, now) {
  const fs = 13 / camera.zoom;
  ctx.font = `600 ${fs}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  const labelY = site.y - site.r - 18 / camera.zoom;
  ctx.fillStyle = site.scanned ? '#8fe08a' : '#ffd27d';
  ctx.fillText(site.name.toUpperCase(), site.x, labelY);
  const status = site.scanned ? '✓ SURVEYED' : '◆ UNSURVEYED';
  ctx.font = `400 ${11 / camera.zoom}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillStyle = site.scanned ? 'rgba(143,224,138,0.75)' : 'rgba(255,210,125,0.85)';
  ctx.fillText(status, site.x, labelY + 16 / camera.zoom);
  if (!site.scanned) {
    const pulse = 0.55 + Math.sin(now * 3) * 0.3;
    ctx.strokeStyle = `rgba(255,210,125,${pulse.toFixed(2)})`;
    ctx.lineWidth = 2 / camera.zoom;
    const rr = site.r + 10 + Math.sin(now * 2) * 4;
    ctx.beginPath();
    ctx.arc(site.x, site.y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawScene(ctx, game, camera, now, width, height) {
  const { world, ship } = game;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, width, height);

  // Nebulae (slight parallax).
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x * 0.92, -camera.y * 0.92);
  for (const neb of world.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 50, neb.x, neb.y, neb.r);
    g.addColorStop(0, `rgba(${neb.color},0.20)`);
    g.addColorStop(1, `rgba(${neb.color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Parallax starfield.
  for (const layer of world.starLayers) {
    const span = 10400;
    for (const s of layer.stars) {
      let sx = (s.x - camera.x * layer.parallax) % span;
      if (sx < -span / 2) sx += span;
      if (sx > span / 2) sx -= span;
      let sy = (s.y - camera.y * layer.parallax) % span;
      if (sy < -span / 2) sy += span;
      if (sy > span / 2) sy -= span;
      const px = sx * camera.zoom + width / 2;
      const py = sy * camera.zoom + height / 2;
      if (px < -4 || px > width + 4 || py < -4 || py > height + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(now * 1.4 + s.twinkle);
      ctx.fillStyle = s.warm ? `rgba(255,220,170,${(tw * 0.9).toFixed(2)})` : `rgba(220,235,255,${(tw * 0.9).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r * camera.zoom + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // Orbit rings.
  ctx.strokeStyle = 'rgba(140,170,220,0.10)';
  ctx.lineWidth = 1.5 / camera.zoom;
  for (const planet of world.planets) {
    const dist = Math.hypot(planet.x, planet.y);
    ctx.beginPath();
    ctx.arc(0, 0, dist, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The star.
  const starGlow = ctx.createRadialGradient(world.star.x, world.star.y, 40, world.star.x, world.star.y, 620);
  starGlow.addColorStop(0, 'rgba(255,190,90,0.55)');
  starGlow.addColorStop(0.5, 'rgba(255,140,50,0.16)');
  starGlow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(world.star.x, world.star.y, 620, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(
    world.star.x - 40, world.star.y - 40, 20, world.star.x, world.star.y, world.star.r,
  );
  core.addColorStop(0, '#fff8d8');
  core.addColorStop(0.6, '#ffcf6e');
  core.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(world.star.x, world.star.y, world.star.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `600 ${13 / camera.zoom}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('SOLARA PRIME', world.star.x, world.star.y + world.star.r + 24 / camera.zoom);

  // Asteroid belt.
  for (const rock of world.asteroids) {
    const shade = Math.floor(90 + rock.shade * 90);
    ctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 14})`;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.beginPath();
    const points = 7;
    for (let i = 0; i < points; i++) {
      const a = (i / points) * Math.PI * 2;
      const rr = rock.r * (0.75 + ((i * 37) % 10) / 28);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Planets, station, anomaly.
  for (const planet of world.planets) drawPlanetBody(ctx, planet, world.star, now);
  drawStation(ctx, world.station, now);
  drawAnomaly(ctx, world.anomaly, now);

  // Scan pulses.
  for (const pulse of game.scanPulses) {
    const progress = 1 - pulse.life / pulse.maxLife;
    const rr = pulse.r + progress * 420;
    ctx.strokeStyle = `rgba(126,231,255,${(0.95 * (1 - progress)).toFixed(2)})`;
    ctx.lineWidth = 5 / camera.zoom;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(126,231,255,${(0.5 * (1 - progress)).toFixed(2)})`;
    ctx.lineWidth = 3 / camera.zoom;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, rr * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mining beam.
  if (game.mining) {
    ctx.strokeStyle = 'rgba(255,200,90,0.85)';
    ctx.lineWidth = 2.5 / camera.zoom;
    ctx.setLineDash([8 / camera.zoom, 6 / camera.zoom]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(game.mining.x, game.mining.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,220,140,0.9)';
    ctx.beginPath();
    ctx.arc(game.mining.x, game.mining.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Waypoint marker.
  if (game.input.waypoint) {
    const wp = game.input.waypoint;
    const pulse = 1 + Math.sin(now * 5) * 0.15;
    ctx.strokeStyle = 'rgba(126,231,255,0.9)';
    ctx.lineWidth = 2 / camera.zoom;
    ctx.save();
    ctx.translate(wp.x, wp.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-9 * pulse, -9 * pulse, 18 * pulse, 18 * pulse);
    ctx.restore();
    ctx.font = `600 ${11 / camera.zoom}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.fillStyle = 'rgba(126,231,255,0.9)';
    ctx.textAlign = 'center';
    ctx.fillText('NAV', wp.x, wp.y - 18 / camera.zoom);
  }

  drawShip(ctx, ship, now);

  // Site labels (only when the camera is close enough to read them).
  if (camera.zoom >= 0.3) {
    for (const site of world.sites) drawSiteLabel(ctx, site, camera, now);
  }

  ctx.restore();
}

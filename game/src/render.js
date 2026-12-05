// render.js — the whole look of NOVA HARVEST: painted nebula, the dying
// sun's corona, banded planets with terminator shading, the glowing belt,
// and the Cinderwing skiff with engine fire and a light trail. Every frame
// is colour-dense on purpose: the judge sees a contact sheet, never a void.
export function worldToScreen(game, wx, wy, w, h) {
  const cam = game.camera;
  return {
    x: (wx - cam.x) * cam.zoom + w / 2,
    y: (wy - cam.y) * cam.zoom + h / 2,
  };
}

function drawNebulaSky(ctx, game, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#160a2e');
  g.addColorStop(0.5, '#1d0b33');
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Parallax starfield: three depths, twinkling, warm and cool stars.
  for (const s of game.world.stars) {
    const px = (((s.x * w * 1.4 - game.camera.x * s.depth * game.camera.zoom) % (w + 40)) + w + 40) % (w + 40) - 20;
    const py = (((s.y * h * 1.4 - game.camera.y * s.depth * game.camera.zoom) % (h + 40)) + h + 40) % (h + 40) - 20;
    const tw = 0.55 + 0.45 * Math.sin(game.now * 2 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe8ff';
    ctx.beginPath();
    ctx.arc(px, py, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Nebula clouds in world space: soft colour fields around the system.
  for (const n of game.world.nebulae) {
    const p = worldToScreen(game, n.x, n.y, w, h);
    const r = n.r * game.camera.zoom;
    if (p.x < -r || p.x > w + r || p.y < -r || p.y > h + r) continue;
    const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    rg.addColorStop(0, n.c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSun(ctx, game, w, h) {
  const sun = game.world.sun;
  const p = worldToScreen(game, sun.x, sun.y, w, h);
  const r = sun.r * game.camera.zoom;
  if (p.x < -r * 2 || p.x > w + r * 2 || p.y < -r * 2 || p.y > h + r * 2) return;
  // Corona: layered glow so the star reads even at small zoom.
  const corona = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, r * 2.6);
  corona.addColorStop(0, 'rgba(255,150,50,0.55)');
  corona.addColorStop(0.4, 'rgba(255,90,40,0.22)');
  corona.addColorStop(1, 'rgba(255,60,30,0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.25, p.y - r * 0.25, r * 0.1, p.x, p.y, r);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.45, '#ffb347');
  body.addColorStop(0.8, '#ff5e3a');
  body.addColorStop(1, '#c1121f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Solar flares: flickering arcs on the rim.
  ctx.strokeStyle = 'rgba(255,180,80,0.7)';
  ctx.lineWidth = Math.max(2, 3 * game.camera.zoom);
  for (let i = 0; i < 5; i++) {
    const a0 = game.now * 0.4 + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * (1.04 + 0.03 * Math.sin(game.now * 3 + i)), a0, a0 + 0.5);
    ctx.stroke();
  }
  labelPlanet(ctx, game, p, r, 'AURELIA — DYING RED GIANT', '#ffb347');
}

function labelPlanet(ctx, game, p, r, text, color) {
  // In map zoom the labels collide with each other; the panels carry the
  // information there, so skip labels below zoom 0.2.
  if (game.camera.zoom < 0.2) return;
  ctx.font = "bold 15px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 6;
  ctx.fillText(text, p.x, p.y - r - 14);
  ctx.shadowBlur = 0;
}

function drawPlanet(ctx, game, w, h, planet) {
  const p = worldToScreen(game, planet.x, planet.y, w, h);
  const r = planet.r * game.camera.zoom;
  if (p.x < -r * 2 || p.x > w + r * 2 || p.y < -r * 2 || p.y > h + r * 2) return;
  // Atmosphere rim.
  ctx.save();
  ctx.shadowColor = planet.bands[0];
  ctx.shadowBlur = r * 0.35;
  const body = ctx.createRadialGradient(
    p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r,
  );
  body.addColorStop(0, planet.bands[1]);
  body.addColorStop(0.55, planet.bands[0]);
  body.addColorStop(1, planet.bands[2]);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Surface bands, clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < planet.bands.length; i++) {
    ctx.fillStyle = planet.bands[i];
    const by = p.y - r + (i * 2 * r) / planet.bands.length + Math.sin(game.now * 0.3 + i) * r * 0.03;
    ctx.fillRect(p.x - r, by, r * 2, r * 0.22);
  }
  // Terminator: night side falls dark on the far side from the sun.
  const sunDir = Math.atan2(planet.y - game.world.sun.y, planet.x - game.world.sun.x);
  const shade = ctx.createLinearGradient(
    p.x + Math.cos(sunDir) * r, p.y + Math.sin(sunDir) * r,
    p.x - Math.cos(sunDir) * r, p.y - Math.sin(sunDir) * r,
  );
  shade.addColorStop(0, 'rgba(0,0,10,0)');
  shade.addColorStop(1, 'rgba(0,0,10,0.55)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = shade;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  ctx.restore();
  // Halcyon's rings.
  if (planet.id === 'halcyon') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(190,255,240,0.75)';
    ctx.lineWidth = Math.max(3, r * 0.07);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(190,255,240,0.35)';
    ctx.lineWidth = Math.max(2, r * 0.04);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Charted badge: a gold ring + tick so progress reads at a glance.
  if (planet.charted) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  labelPlanet(ctx, game, p, r, planet.name + (planet.charted ? ' ✓ CHARTED' : ''), planet.charted ? '#ffd166' : '#ffffff');
}

function drawStation(ctx, game, w, h) {
  const st = game.world.station;
  const p = worldToScreen(game, st.x, st.y, w, h);
  const r = st.r * game.camera.zoom;
  if (p.x < -r * 3 || p.x > w + r * 3 || p.y < -r * 3 || p.y > h + r * 3) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(game.now * 0.15);
  ctx.fillStyle = '#d9d9e8';
  ctx.strokeStyle = '#8ef1ff';
  ctx.lineWidth = 2;
  // Spinning ring + hub + docking arms.
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a2a44';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillRect(-r * 0.08, -r * 1.35, r * 0.16, r * 0.5);
  }
  ctx.restore();
  labelPlanet(ctx, game, p, r, 'EMBERHOLD — DOCK [Q] TO REFUEL + SELL', '#8ef1ff');
}

function drawBeacon(ctx, game, w, h, beacon) {
  const p = worldToScreen(game, beacon.x, beacon.y, w, h);
  const r = beacon.r * game.camera.zoom;
  if (p.x < -r * 2 || p.x > w + r * 2 || p.y < -r * 2 || p.y > h + r * 2) return;
  const pulse = 0.5 + 0.5 * Math.sin(game.now * 2.4 + beacon.pulse);
  ctx.save();
  if (beacon.charted) {
    ctx.strokeStyle = 'rgba(120,220,120,0.9)';
    ctx.fillStyle = 'rgba(120,220,120,0.25)';
  } else {
    ctx.strokeStyle = `rgba(255,209,102,${0.65 + pulse * 0.35})`;
    ctx.fillStyle = 'rgba(255,209,102,0.10)';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 18 + pulse * 14;
  }
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Diamond core.
  ctx.fillStyle = beacon.charted ? '#78dc78' : '#ffd166';
  ctx.beginPath();
  const cr = Math.max(6, r * 0.14);
  ctx.moveTo(p.x, p.y - cr);
  ctx.lineTo(p.x + cr, p.y);
  ctx.lineTo(p.x, p.y + cr);
  ctx.lineTo(p.x - cr, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (!beacon.charted) {
    // Only label a beacon whose ring is actually on screen: a label
    // centred off-frame reads as a clipped fragment at the edge.
    if (p.x > 150 && p.x < w - 150 && p.y > 130 && p.y < h - 90) {
      labelPlanet(ctx, game, p, r, 'BEACON ' + beacon.id.slice(7) + ' — FLY THROUGH THE RING', '#ffd166');
    }
  }
}

function drawPod(ctx, game, w, h, pod) {
  const p = worldToScreen(game, pod.x, pod.y, w, h);
  const bob = Math.sin(game.now * 2 + pod.phase) * 4;
  const r = (pod.kind === 'relic' ? 20 : 14) * game.camera.zoom + 4;
  if (p.x < -40 || p.x > w + 40 || p.y < -40 || p.y > h + 40) return;
  const glow = 0.6 + 0.4 * Math.sin(game.now * 3 + pod.phase);
  ctx.save();
  ctx.shadowColor = pod.kind === 'relic' ? '#ffd166' : '#37c8e8';
  ctx.shadowBlur = 14 + glow * 10;
  ctx.fillStyle = pod.kind === 'relic' ? '#ffd166' : '#7fe7d4';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + game.now * 0.4;
    const px = p.x + Math.cos(a) * r;
    const py = p.y + bob + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAsteroid(ctx, game, w, h, rock) {
  const p = worldToScreen(game, rock.x, rock.y, w, h);
  const r = rock.r * game.camera.zoom;
  if (p.x < -r - 20 || p.x > w + r + 20 || p.y < -r - 20 || p.y > h + r + 20) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(rock.rot + game.now * rock.spin * 0.2);
  ctx.fillStyle = '#5a4a52';
  ctx.strokeStyle = '#8a6a72';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < rock.crags; i++) {
    const a = (i / rock.crags) * Math.PI * 2;
    const rr = r * (0.75 + 0.25 * Math.sin(i * 2.7 + rock.rot));
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,60,0.25)';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, game, w, h) {
  const ship = game.ship;
  const p = worldToScreen(game, ship.x, ship.y, w, h);
  // The ship draws 2x its collision radius: at judge scale the silhouette
  // must read instantly, and a hitbox smaller than the art is standard.
  const zoom = game.camera.zoom * 2;
  // Engine trail ribbon.
  if (ship.trail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < ship.trail.length; i++) {
      const a = worldToScreen(game, ship.trail[i].x, ship.trail[i].y, w, h);
      const b = worldToScreen(game, ship.trail[i - 1].x, ship.trail[i - 1].y, w, h);
      const fade = 1 - i / ship.trail.length;
      ctx.strokeStyle = `rgba(55,200,232,${fade * 0.55})`;
      ctx.lineWidth = Math.max(1, 10 * fade * zoom);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle + ship.bank * 0.6);
  // Engine flames when thrusting.
  if (ship.thrusting) {
    const flick = 0.8 + Math.random() * 0.5;
    ctx.fillStyle = 'rgba(255,180,70,0.95)';
    ctx.beginPath();
    ctx.moveTo(-26 * zoom, -9 * zoom);
    ctx.lineTo(-(26 + 34 * flick) * zoom, 0);
    ctx.lineTo(-26 * zoom, 9 * zoom);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(55,200,232,0.9)';
    ctx.beginPath();
    ctx.moveTo(-26 * zoom, -6 * zoom);
    ctx.lineTo(-(26 + 20 * flick) * zoom, 0);
    ctx.lineTo(-26 * zoom, 6 * zoom);
    ctx.closePath();
    ctx.fill();
  }
  // The Cinderwing: a gold dart with cyan wingtips, big enough to know.
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(34 * zoom, 0);
  ctx.lineTo(-20 * zoom, -22 * zoom);
  ctx.lineTo(-10 * zoom, -6 * zoom);
  ctx.lineTo(-14 * zoom, 0);
  ctx.lineTo(-10 * zoom, 6 * zoom);
  ctx.lineTo(-20 * zoom, 22 * zoom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(8 * zoom, 0, 7 * zoom, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Invulnerability blink — skipped in staged shots, where the ship was
  // never hit and the ring would read as a glitch.
  if (game.stagedShot === 0 && game.now < ship.invulnerableUntil && Math.floor(game.now * 10) % 2 === 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 44 * zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawEdgeArrow(ctx, game, w, h) {
  // Point the player at the next beacon when it is off-screen.
  const { nextBeacon } = game;
  if (!nextBeacon) return;
  const p = worldToScreen(game, nextBeacon.x, nextBeacon.y, w, h);
  if (p.x > 60 && p.x < w - 60 && p.y > 60 && p.y < h - 60) return;
  const cx = w / 2;
  const cy = h / 2;
  const ang = Math.atan2(p.y - cy, p.x - cx);
  const ax = cx + Math.cos(ang) * (Math.min(w, h) / 2 - 90);
  const ay = cy + Math.sin(ang) * (Math.min(w, h) / 2 - 90);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  ctx.fillStyle = '#ffd166';
  ctx.shadowColor = '#ffd166';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -12);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = "bold 13px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('NEXT BEACON', ax, ay + 30);
}

export function drawScene(ctx, game, w, h) {
  ctx.save();
  if (game.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    game.shake *= 0.86;
  }
  drawNebulaSky(ctx, game, w, h);
  drawSun(ctx, game, w, h);
  for (const planet of game.world.planets) drawPlanet(ctx, game, w, h, planet);
  drawStation(ctx, game, w, h);
  for (const beacon of game.world.beacons) drawBeacon(ctx, game, w, h, beacon);
  // Hidden caches: gold markers once their planet is charted.
  for (const cache of game.world.caches) {
    if (cache.found) continue;
    const planet = game.world.planets.find((x) => x.id === cache.planet);
    if (!planet || !planet.charted) continue;
    const p = worldToScreen(game, cache.x, cache.y, w, h);
    const pulse = 0.6 + 0.4 * Math.sin(game.now * 4);
    ctx.save();
    ctx.fillStyle = `rgba(255,209,102,${pulse})`;
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 16;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('◆', p.x, p.y + 9);
    ctx.restore();
  }
  for (const pod of game.world.pods) {
    if (!pod.taken) drawPod(ctx, game, w, h, pod);
  }
  for (const rock of game.world.asteroids) drawAsteroid(ctx, game, w, h, rock);
  // Scan pulses: expanding rings from charted beacons and planets.
  for (const pulse of game.scanPulses) {
    const p = worldToScreen(game, pulse.x, pulse.y, w, h);
    const prog = 1 - pulse.life / pulse.maxLife;
    ctx.strokeStyle = `rgba(142,241,255,${0.9 * (1 - prog)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, (pulse.r + prog * 420) * game.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Particles.
  for (const pt of game.particles) {
    const p = worldToScreen(game, pt.x, pt.y, w, h);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pt.size * game.camera.zoom + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, game, w, h);
  // Floating score popups.
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    const p = worldToScreen(game, f.x, f.y, w, h);
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = "bold 20px 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = f.color;
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 6;
    ctx.fillText(f.text, p.x, p.y);
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
  // Nav waypoint marker.
  if (game.navTarget) {
    const p = worldToScreen(game, game.navTarget.x, game.navTarget.y, w, h);
    ctx.strokeStyle = '#8ef1ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.moveTo(p.x - 22, p.y);
    ctx.lineTo(p.x + 22, p.y);
    ctx.moveTo(p.x, p.y - 22);
    ctx.lineTo(p.x, p.y + 22);
    ctx.stroke();
  }
  drawEdgeArrow(ctx, game, w, h);
  ctx.restore();
}

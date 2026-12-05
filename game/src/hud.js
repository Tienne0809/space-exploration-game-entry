// hud.js — the interface that fits the fiction: big chunky resource
// figures, the sector objectives, the discovery log and the system map.
// DOM text stays crisp when the contact sheet shrinks the cover, so the
// numbers are large and the panels carry a strong gold border.
import { missionObjective } from './beacons.js';
import { SECTORS, sectorUnlocked } from './world.js';

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function refreshHud(game) {
  const $ = (id) => document.getElementById(id);
  $('fuel-val').textContent = Math.max(0, Math.round(game.ship.fuel));
  $('fuel-bar').style.width = Math.max(0, game.ship.fuel) + '%';
  $('hull-val').textContent = Math.max(0, Math.round(game.ship.hull));
  $('hull-bar').style.width = Math.max(0, game.ship.hull) + '%';
  $('salvage-val').textContent = game.salvage;
  $('data-val').textContent = game.data;
  $('credits-val').textContent = game.credits;
  $('time-val').textContent = fmtTime(Math.max(0, game.timeLeft));
  $('score-val').textContent = game.score.toLocaleString('en-US');
  $('combo-val').textContent = 'x' + game.combo;
  $('beacons-val').textContent = game.beaconsCharted + '/12';
  $('objective-line').textContent = missionObjective(game);
  // Combo meter: a draining bar under the combo figure.
  const comboFrac = game.combo > 1
    ? Math.max(0, 1 - (game.now - game.lastPodAt) / 6)
    : 0;
  $('combo-bar').style.width = Math.round(comboFrac * 100) + '%';
  // Objectives: one line per sector with its beacon progress.
  const list = $('objectives-list');
  list.innerHTML = '';
  for (const sector of SECTORS) {
    const done = game.world.beacons.filter(
      (b) => b.sector === sector.id && b.charted,
    ).length;
    const li = document.createElement('li');
    const unlocked = sectorUnlocked(game, sector.id);
    li.className = done === 4 ? 'done' : unlocked ? 'open' : 'locked';
    li.textContent =
      (done === 4 ? '✓ ' : unlocked ? '◆ ' : '🔒 ') +
      sector.name + ' — ' + done + '/4 beacons' +
      (unlocked ? '' : ' (chart 4 beacons to unlock)');
    list.appendChild(li);
  }
  // Discovery log: newest first, with played-time stamps.
  const logList = $('log-list');
  logList.innerHTML = '';
  for (const entry of game.log.slice(0, 4)) {
    const li = document.createElement('li');
    li.innerHTML = `<b>${fmtTime(entry.time)}</b> ${entry.text}`;
    logList.appendChild(li);
  }
  drawMinimap(game);
  // Action hint: the one thing to do right now.
  const hint = $('action-hint');
  if (game.over) {
    hint.textContent = 'MISSION COMPLETE — press R to fly again';
  } else if (game.ship.fuel < 20) {
    hint.textContent = 'LOW FUEL — dock at Emberhold [Q] to refuel + sell salvage';
  } else if (game.nextBeacon) {
    hint.textContent = `Fly to BEACON ${game.nextBeacon.id.slice(7)} — gold ring · WASD thrust · click: autopilot`;
  } else {
    hint.textContent = 'Chart the gold beacon rings — fly through them';
  }
}

export function drawMinimap(game) {
  const cv = document.getElementById('minimap');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const S = 176;
  const scale = S / 11000;
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = 'rgba(10,8,28,0.9)';
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(142,241,255,0.4)';
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 14, 0, Math.PI * 2);
  ctx.stroke();
  const dot = (x, y) => [(x + 5500) * scale, (y + 5500) * scale];
  // Sun.
  const [sx, sy] = dot(game.world.sun.x, game.world.sun.y);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sx, sy, 7, 0, Math.PI * 2);
  ctx.fill();
  // Planets: gold unsurveyed, green charted.
  for (const p of game.world.planets) {
    const [px, py] = dot(p.x, p.y);
    ctx.fillStyle = p.charted ? '#78dc78' : '#ffd166';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Beacons.
  for (const b of game.world.beacons) {
    const [bx, by] = dot(b.x, b.y);
    ctx.fillStyle = b.charted ? '#78dc78' : '#ffd166';
    ctx.fillRect(bx - 2, by - 2, 4, 4);
  }
  // Station.
  const [tx, ty] = dot(game.world.station.x, game.world.station.y);
  ctx.fillStyle = '#8ef1ff';
  ctx.fillRect(tx - 3, ty - 3, 6, 6);
  // Ship: white, always on top.
  const [hx, hy] = dot(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(hx, hy - 6);
  ctx.lineTo(hx + 5, hy + 5);
  ctx.lineTo(hx - 5, hy + 5);
  ctx.closePath();
  ctx.fill();
}

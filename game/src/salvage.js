// salvage.js — collecting pods, the combo chain, scoring. A pod grabbed
// within 6 seconds of the last one raises the multiplier (up to x5); the
// chain is the whole risk/reward of the belt: fly hot to keep it alive.
export const COMBO_WINDOW = 6;

export function collectSalvagePod(game, pod) {
  if (pod.taken) return;
  pod.taken = true;
  const now = game.now;
  if (now - game.lastPodAt < COMBO_WINDOW) {
    game.combo = Math.min(5, game.combo + 1);
  } else {
    game.combo = 1;
  }
  game.lastPodAt = now;
  const gained = pod.value * game.combo;
  game.salvage += pod.value;
  game.score += gained;
  game.floaters.push({
    x: pod.x, y: pod.y - 24, text: `+${gained}${game.combo > 1 ? '  x' + game.combo : ''}`,
    life: 1.4, maxLife: 1.4, color: pod.kind === 'relic' ? '#ffd166' : '#8ef1ff',
  });
  burstPickup(game, pod.x, pod.y, pod.kind === 'relic' ? '#ffd166' : '#37c8e8');
  if (pod.kind === 'relic') {
    game.addLog(`Relic pod recovered — pre-collapse survey gear, worth ${pod.value} salvage. Combo x${game.combo}.`);
  }
  game.sfx(game.combo >= 4 ? 'combo' : 'pickup');
  // A fresh pod drifts in elsewhere so the belt never runs dry.
  respawnPod(game, pod);
}

function burstPickup(game, x, y, color) {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 180;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.6, maxLife: 0.6, size: 2 + Math.random() * 4, color,
    });
  }
}

function respawnPod(game, pod) {
  const a = Math.random() * Math.PI * 2;
  const d = 1300 + Math.random() * 2300;
  pod.x = Math.cos(a) * d;
  pod.y = Math.sin(a) * d;
  pod.taken = false;
  pod.phase = Math.random() * Math.PI * 2;
}

export function sweepPods(game) {
  const ship = game.ship;
  for (const pod of game.world.pods) {
    if (pod.taken) continue;
    if (Math.hypot(ship.x - pod.x, ship.y - pod.y) < ship.radius + 26) {
      collectSalvagePod(game, pod);
    }
  }
  // Combo decay: let the chain cool and it drops back to x1.
  if (game.combo > 1 && game.now - game.lastPodAt > COMBO_WINDOW) {
    game.combo = 1;
  }
}

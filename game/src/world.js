// World: the island, its palm trees, coconut bushes and rocks.
// Generation is seeded, so a shot URL always rebuilds the same island.
import { CFG } from './config.js';
import { mulberry32 } from './state.js';

export function buildWorld(state) {
  const rng = mulberry32(state.seed * 7919 + 13);
  const cx = CFG.worldW / 2, cy = CFG.worldH / 2;
  const rx = CFG.worldW / 2 - 260, ry = CFG.worldH / 2 - 210;
  const nodes = [];
  let id = 0;
  const inside = (x, y) => {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    return dx * dx + dy * dy < 0.92;
  };
  const farFromSpawn = (x, y) =>
    Math.hypot(x - state.player.x, y - state.player.y) > 130;
  // Palm trees ring the island; coconut bushes cluster near the shore;
  // rocks sit inland. Counts are generous so gathering never runs dry.
  const scatter = (kind, n, amount) => {
    let placed = 0, tries = 0;
    while (placed < n && tries < 400) {
      tries++;
      const x = 180 + rng() * (CFG.worldW - 360);
      const y = 160 + rng() * (CFG.worldH - 320);
      if (!inside(x, y) || !farFromSpawn(x, y)) continue;
      nodes.push({ id: id++, kind, x, y, amount, max: amount,
        sway: rng() * Math.PI * 2, wobble: 0 });
      placed++;
    }
  };
  scatter('tree', 26, 3);
  scatter('bush', 18, 2);
  scatter('rock', 16, 2);
  // A few driftwood logs on the beach give free wood at the start.
  scatter('log', 6, 2);
  state.nodes = nodes;
  state.spawnTimer = 0;
}

export function respawnNode(state) {
  // New resources wash up over time so the island never runs out.
  const rng = state.rng;
  const kinds = ['tree', 'bush', 'rock', 'log'];
  const kind = kinds[Math.floor(rng() * kinds.length)];
  const cx = CFG.worldW / 2, cy = CFG.worldH / 2;
  const rx = CFG.worldW / 2 - 260, ry = CFG.worldH / 2 - 210;
  for (let i = 0; i < 60; i++) {
    const x = 180 + rng() * (CFG.worldW - 360);
    const y = 160 + rng() * (CFG.worldH - 320);
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    if (dx * dx + dy * dy >= 0.92) continue;
    if (Math.hypot(x - state.player.x, y - state.player.y) < 220) continue;
    state.nodes.push({ id: 1000 + Math.floor(rng() * 9000), kind, x, y,
      amount: kind === 'tree' ? 3 : 2, max: 3, sway: rng() * 6, wobble: 0 });
    return;
  }
}

// Island edge test: the player stays on sand, never swims out.
export function onIsland(x, y) {
  const cx = CFG.worldW / 2, cy = CFG.worldH / 2;
  const rx = CFG.worldW / 2 - 240, ry = CFG.worldH / 2 - 190;
  const dx = (x - cx) / rx, dy = (y - cy) / ry;
  return dx * dx + dy * dy < 1;
}

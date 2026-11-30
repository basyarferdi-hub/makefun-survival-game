// Gathering: walk up to a resource, hold E (or click it), take the loot.
// An axe doubles the wood from a tree; a torch lets you gather at night.
import { CFG } from './config.js';
import { addMission } from './state.js';

export const GATHER_LABEL = { tree: 'Kayu', bush: 'Kelapa', rock: 'Batu', log: 'Kayu' };
export const GATHER_ICON = { tree: '🌴', bush: '🥥', rock: '🪨', log: '🪵' };

export function nearestNode(state) {
  let best = null, bestD = CFG.gatherRange;
  for (const n of state.nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(n.x - state.player.x, n.y - state.player.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function gatherTick(state, dt, sfx) {
  const p = state.player;
  const node = p.gatherTarget || nearestNode(state);
  if (!node) { p.gatherT = 0; p.gatherTarget = null; return; }
  p.gatherTarget = node;
  p.gatherT += dt;
  node.wobble = 1;
  if (p.gatherT >= CFG.gatherTime) {
    p.gatherT = 0;
    takeFromNode(state, node, sfx);
  }
}

export function takeFromNode(state, node, sfx) {
  const axe = state.crafted.axe;
  let gain = 1;
  let key = 'wood';
  if (node.kind === 'tree' || node.kind === 'log') { key = 'wood'; gain = axe ? 2 : 1; }
  if (node.kind === 'bush') { key = 'coconut'; gain = 1; }
  if (node.kind === 'rock') { key = 'stone'; gain = 1; }
  node.amount -= 1;
  state.inv[key] += gain;
  state.stats.gathered += gain;
  if (key === 'wood') state.stats.woodTotal += gain;
  state.meters.energy = Math.max(0, state.meters.energy - CFG.drain.energyWork * 0.4);
  state.floats.push({ x: node.x, y: node.y - 46, text: `+${gain} ${GATHER_LABEL[node.kind]}`, t: 0, color: '#ffd76a' });
  addMission(state, 'gather10', key === 'wood' ? gain : 0);
  addMission(state, 'chop20', gain);
  if (sfx) sfx('pickup');
  if (node.amount <= 0) {
    // A stripped node fades out; the island regrows elsewhere.
    state.particles.push({ x: node.x, y: node.y, kind: 'poof', t: 0 });
  }
}

export function eatCoconut(state, sfx) {
  if (state.inv.coconut <= 0) {
    state.message = 'Tidak ada kelapa! Kumpulkan dari semak kelapa.';
    state.messageT = 0;
    return false;
  }
  state.inv.coconut -= 1;
  state.meters.hunger = Math.min(100, state.meters.hunger + CFG.eatCoconut);
  state.stats.eaten += 1;
  addMission(state, 'feast', 1);
  state.floats.push({ x: state.player.x, y: state.player.y - 52, text: `+${CFG.eatCoconut} Lapar`, t: 0, color: '#8be28b' });
  if (sfx) sfx('eat');
  return true;
}

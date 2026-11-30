// Player: movement, the camera that follows, and the gather/axe actions
// the input layer triggers. The player is a castaway drawn in code: a
// striped shirt, a hat, and a walk bob that reads at a glance.
import { CFG } from './config.js';
import { onIsland } from './world.js';
import { gatherTick } from './gather.js';
import { axeSwing } from './beasts.js';

export function playerTick(state, input, dt, sfx) {
  const p = state.player;
  if (state.screen !== 'play' || state.over) return;
  let mx = 0, my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my) || 1;
  // Exhaustion slows you down: an empty energy bar halves your speed.
  const tired = state.meters.energy <= 0 ? 0.5 : 1;
  const sp = CFG.playerSpeed * tired;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const nx = p.x + (mx / len) * sp * dt;
    const ny = p.y + (my / len) * sp * dt;
    if (onIsland(nx, p.y)) p.x = nx;
    if (onIsland(p.x, ny)) p.y = ny;
    if (mx !== 0) p.dir = mx > 0 ? 1 : -1;
    p.walkT = (p.walkT || 0) + dt * 10;
  }
  // Gathering: hold E near a resource, or click it.
  if (input.gather) gatherTick(state, dt, sfx);
  else { p.gatherT = 0; p.gatherTarget = null; }
  // Axe swing on Space or click on empty ground near the player.
  if (input.swing) {
    input.swing = false;
    axeSwing(state, sfx);
  }
  if (p.swingT > 0) { p.swingT -= dt; if (p.swingT <= 0) p.swing = 0; }
  if (p.hurtT > 0) p.hurtT -= dt;
  // Camera follows, clamped to the island, with a little shake on hits.
  const tx = p.x - CFG.viewW / 2, ty = p.y - CFG.viewH / 2;
  state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 6);
  state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 6);
  state.cam.x = Math.max(-140, Math.min(CFG.worldW - CFG.viewW + 140, state.cam.x));
  state.cam.y = Math.max(-140, Math.min(CFG.worldH - CFG.viewH + 140, state.cam.y));
}

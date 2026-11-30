// Meters: hunger, warmth, energy and health. They always move, so the
// player always has a reason to act. Hunger and cold kill; energy gates
// how hard you can work; health is the sum of the other three.
import { CFG } from './config.js';

export function metersTick(state, dt) {
  const m = state.meters;
  const night = state.night;
  m.hunger = Math.max(0, m.hunger - CFG.drain.hunger * dt);
  // Warmth: the fire is the only real heater at night.
  const nearFire = nearWarmth(state);
  const warmthDrain = night ? CFG.drain.warmthNight : CFG.drain.warmthDay;
  if (nearFire) {
    m.warmth = Math.min(100, m.warmth + CFG.fireWarmth * dt);
  } else {
    m.warmth = Math.max(0, m.warmth - warmthDrain * dt);
  }
  // Torch gives a little warmth anywhere.
  if (state.crafted.torch && !nearFire) {
    m.warmth = Math.min(100, m.warmth + 0.35 * dt);
  }
  // Energy drains while moving or working, recovers while idle by day.
  if (state.player.moving) {
    m.energy = Math.max(0, m.energy - CFG.drain.energy * dt);
  } else if (!night) {
    m.energy = Math.min(100, m.energy + 0.8 * dt);
  }
  // Health: starving or freezing hurts; full and warm heals.
  if (m.hunger <= 0 || m.warmth <= 0) {
    m.health = Math.max(0, m.health - 3.5 * dt);
  } else if (m.hunger > 40 && m.warmth > 40 && m.energy > 20) {
    m.health = Math.min(100, m.health + CFG.regen.health * dt);
  }
  if (m.health <= 0 && !state.over) {
    state.over = true;
    state.screen = 'over';
    state.overReason = m.hunger <= 0
      ? 'Kamu kelaparan di pulau ini...'
      : 'Kamu kedinginan di malam yang gelap...';
  }
}

export function nearWarmth(state) {
  for (const s of state.structures) {
    if (s.kind !== 'fire') continue;
    if (Math.hypot(s.x - state.player.x, s.y - state.player.y) < 190) return true;
  }
  return false;
}

// Danger level 0..1 for the HUD warning strip and the music.
export function dangerLevel(state) {
  let d = 0;
  if (state.meters.health < 30) d += 0.4;
  if (state.meters.warmth < 30 && state.night) d += 0.35;
  if (state.meters.hunger < 25) d += 0.25;
  if (state.beasts.length > 0) d += 0.35;
  return Math.min(1, d);
}

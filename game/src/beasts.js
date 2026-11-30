// Beasts: the night's threat. Wild boars charge the player; at night they
// spawn at the island edge and hunt. Firelight drives them back, an axe
// swing drives them off for good — and counts toward a mission.
import { CFG } from './config.js';
import { addMission } from './state.js';

const BEAST_KINDS = [
  { kind: 'boar', name: 'Babi Hutan', color: '#5a3d2b', belly: '#8a6a4f', speed: 1.0, hp: 2 },
  { kind: 'wolf', name: 'Serigala', color: '#4a4a58', belly: '#7a7a8a', speed: 1.35, hp: 1 },
];

export function beastsTick(state, dt, sfx) {
  // Spawn only at night, at most a few at once, more on later days.
  if (state.night && !state.over) {
    state.beastTimer -= dt;
    const cap = Math.min(1 + Math.floor(state.day / 2), 4);
    if (state.beastTimer <= 0 && state.beasts.length < cap) {
      spawnBeast(state);
      state.beastTimer = 6 + state.rng() * 5;
    }
  }
  for (const b of state.beasts) {
    b.t += dt;
    const dx = state.player.x - b.x, dy = state.player.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    // Firelight repels: a beast that gets close to a lit campfire flees.
    let fleeing = false;
    for (const s of state.structures) {
      if (s.kind === 'fire' && Math.hypot(s.x - b.x, s.y - b.y) < 200) { fleeing = true; break; }
    }
    const dir = fleeing ? -1 : 1;
    const sp = CFG.beastSpeed * b.speed * (fleeing ? 1.5 : 1);
    b.x += (dx / d) * sp * dir * dt;
    b.y += (dy / d) * sp * dir * dt;
    b.dir = dx >= 0 ? 1 : -1;
    if (fleeing && d > 700) { b.gone = true; continue; }
    // A beast that reaches the player bites, then backs off to charge again.
    if (!fleeing && d < 46 && b.cool <= 0) {
      b.cool = 1.6;
      state.meters.health = Math.max(0, state.meters.health - CFG.beastDamage);
      state.player.hurtT = 0.5;
      state.shake = 8;
      state.floats.push({ x: state.player.x, y: state.player.y - 52, text: `-${CFG.beastDamage} ❤`, t: 0, color: '#ff6b6b' });
      if (sfx) sfx('bite');
      if (state.meters.health <= 0 && !state.over) {
        state.over = true;
        state.screen = 'over';
        state.overReason = 'Binatang buas menyerangmu di kegelapan...';
      }
    }
    b.cool -= dt;
  }
  state.beasts = state.beasts.filter((b) => !b.gone);
}

export function spawnBeast(state) {
  const def = BEAST_KINDS[Math.floor(state.rng() * BEAST_KINDS.length)];
  const ang = state.rng() * Math.PI * 2;
  const cx = CFG.worldW / 2, cy = CFG.worldH / 2;
  const x = cx + Math.cos(ang) * (CFG.worldW / 2 - 320);
  const y = cy + Math.sin(ang) * (CFG.worldH / 2 - 260);
  state.beasts.push({ ...def, x, y, t: 0, cool: 0, dir: 1, gone: false, hp: def.hp });
  state.message = `⚠ ${def.name} mendekat!`;
  state.messageT = 0;
}

// Axe swing: hits every beast in range, knocks it back, counts a repel.
export function axeSwing(state, sfx) {
  const p = state.player;
  if (p.swingT > 0) return;
  p.swingT = CFG.axeCooldown;
  p.swing = 1;
  let hit = false;
  for (const b of state.beasts) {
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < CFG.axeRange + 30) {
      hit = true;
      b.hp -= 1;
      const dx = (b.x - p.x) / (d || 1), dy = (b.y - p.y) / (d || 1);
      b.x += dx * 130; b.y += dy * 130;
      if (b.hp <= 0) {
        b.gone = true;
        state.stats.repelled += 1;
        addMission(state, 'repel3', 1);
        state.floats.push({ x: b.x, y: b.y - 40, text: 'Binatang kabur! ★', t: 0, color: '#ffd76a' });
      }
    }
  }
  if (sfx) sfx(hit ? 'hit' : 'swing');
}

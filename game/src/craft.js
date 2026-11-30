// Crafting: spend resources to buy safety. A recipe only works when the
// player can pay it; a built structure lands beside the player and changes
// how the night plays out.
import { RECIPES } from './config.js';
import { addMission } from './state.js';

export function canAfford(state, recipe) {
  return state.inv.wood >= recipe.wood
    && state.inv.stone >= recipe.stone
    && state.inv.coconut >= recipe.coconut;
}

export function alreadyBuilt(state, id) {
  if (id === 'axe' || id === 'torch') return state.crafted[id];
  return state.structures.some((s) => s.kind === id);
}

export function craft(state, id, sfx) {
  const recipe = RECIPES.find((r) => r.id === id);
  if (!recipe) return false;
  if (alreadyBuilt(state, id)) {
    state.message = `${recipe.name} sudah dibuat.`;
    state.messageT = 0;
    return false;
  }
  if (!canAfford(state, recipe)) {
    state.message = `Kurang bahan untuk ${recipe.name}!`;
    state.messageT = 0;
    if (sfx) sfx('deny');
    return false;
  }
  state.inv.wood -= recipe.wood;
  state.inv.stone -= recipe.stone;
  state.inv.coconut -= recipe.coconut;
  state.stats.craftedCount += 1;
  if (id === 'axe' || id === 'torch') {
    state.crafted[id] = true;
  } else {
    // Structures appear next to the player, facing the camp.
    const px = state.player.x + 70 * state.player.dir;
    const py = state.player.y + 30;
    state.structures.push({ kind: id, x: px, y: py, lit: id === 'fire', t: 0 });
    if (id === 'fire') addMission(state, 'fire1', 1);
    if (id === 'shelter') addMission(state, 'shelter1', 1);
  }
  state.floats.push({ x: state.player.x, y: state.player.y - 52,
    text: `${recipe.icon} ${recipe.name} dibuat!`, t: 0, color: '#ffd76a' });
  state.message = `${recipe.name} dibuat — ${recipe.desc}`;
  state.messageT = 0;
  if (sfx) sfx('craft');
  return true;
}

// Sleeping: only inside a shelter, only at night, restores energy fast
// while the fire keeps the cold out. A real trade: you sleep, the night
// keeps moving, and the beasts keep coming.
export function sleepTick(state, dt) {
  const shelter = state.structures.find((s) => s.kind === 'shelter');
  if (!shelter) return false;
  const d = Math.hypot(shelter.x - state.player.x, shelter.y - state.player.y);
  if (d > 90 || !state.night) return false;
  state.meters.energy = Math.min(100, state.meters.energy + 6 * dt);
  return true;
}

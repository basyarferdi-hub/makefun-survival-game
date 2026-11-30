// Day/night cycle: the clock that changes what is safe.
// Day is warm and calm; night is cold and brings predators. At dawn the
// day counter advances and the day-summary screen shows the stars earned.
import { CFG } from './config.js';
import { addMission } from './state.js';

export function dayNightTick(state, dt, sfx) {
  const wasNight = state.night;
  state.dayTime += dt;
  const frac = (state.dayTime % CFG.dayLength) / CFG.dayLength;
  state.night = frac >= CFG.dayFraction;
  // Dawn: a new day begins, show the progress screen.
  if (state.dayTime >= CFG.dayLength) {
    state.dayTime = 0;
    state.day += 1;
    state.stats.daysSurvived = state.day - 1;
    addMission(state, 'survive3', 1);
    // Day 3 and later: storms roll in, rain cools you faster.
    state.rain = state.day >= 3 ? 0.55 : 0;
    if (state.screen === 'play') state.screen = 'day';
    if (sfx) sfx('dawn');
    return;
  }
  // Dusk warning: the moment the light turns, beasts start to stir.
  if (!wasNight && state.night) {
    state.message = 'Malam tiba — dingin dan binatang datang. Dekati api!';
    state.messageT = 0;
    state.beastTimer = 1.5;
    if (sfx) sfx('night');
  }
}

// 0 = high noon, 1 = deep night. Drives sky, sea and light colours.
export function darkness(state) {
  const frac = (state.dayTime % CFG.dayLength) / CFG.dayLength;
  if (frac < CFG.dayFraction * 0.7) return 0.08;
  if (frac < CFG.dayFraction) {
    const t = (frac - CFG.dayFraction * 0.7) / (CFG.dayFraction * 0.3);
    return 0.08 + t * 0.45;
  }
  const t = (frac - CFG.dayFraction) / (1 - CFG.dayFraction);
  return 0.53 + Math.sin(t * Math.PI) * 0.42;
}

export function sunPosition(state) {
  const frac = (state.dayTime % CFG.dayLength) / CFG.dayLength;
  const t = Math.min(frac / CFG.dayFraction, 1);
  return { x: 120 + t * 1040, y: 150 - Math.sin(t * Math.PI) * 90, up: frac < CFG.dayFraction };
}

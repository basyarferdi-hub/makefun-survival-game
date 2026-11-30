// Game state: one plain object every system reads and writes.
// Nothing here draws or listens; it only holds the truth of the run.
import { CFG, MISSIONS } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGameState(seed) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    screen: 'title', // title | play | day | over
    time: 0,          // seconds since run start
    dayTime: 0,       // seconds into the current day cycle
    day: 1,
    night: false,
    paused: false,
    over: false,
    overReason: '',
    player: {
      x: CFG.worldW / 2, y: CFG.worldH / 2 + 120,
      vx: 0, vy: 0, dir: 1, moving: false,
      swing: 0, swingT: 0, hurtT: 0, gatherT: 0, gatherTarget: null,
    },
    inv: { wood: 0, coconut: 0, stone: 0 },
    crafted: { axe: false, fire: false, shelter: false, torch: false },
    meters: { health: 100, hunger: 82, warmth: 88, energy: 90 },
    nodes: [],      // resource nodes: trees, coconuts, rocks
    beasts: [],     // night predators
    structures: [], // built campfire / shelter
    floats: [],     // floating +1 pickup texts
    particles: [],
    missions: MISSIONS.map((m) => ({ ...m, progress: 0, done: false })),
    stats: { gathered: 0, woodTotal: 0, eaten: 0, repelled: 0, craftedCount: 0, daysSurvived: 0 },
    stars: 0,
    starBanner: null, // { text, t } shown when a mission completes
    beastTimer: 0,
    spawnTimer: 0,
    message: '',
    messageT: 0,
    craftOpen: false,
    muted: false,
    rain: 0, // 0..1 storm intensity, day 3+
    shake: 0,
    cam: { x: CFG.worldW / 2, y: CFG.worldH / 2 },
    titleT: 0,
  };
}

// Mission progress helper: add progress, complete with a star banner.
export function addMission(state, id, amount) {
  const m = state.missions.find((x) => x.id === id);
  if (!m || m.done) return;
  m.progress = Math.min(m.target, m.progress + amount);
  if (m.progress >= m.target) {
    m.done = true;
    m.stars = m.stars;
    state.stars += m.stars;
    state.starBanner = { text: `★ ${m.stars}  ${m.name.toUpperCase()} SELESAI!`, t: 0 };
  }
}

export function dayFraction(state) {
  return (state.dayTime % CFG.dayLength) / CFG.dayLength;
}

export function isNightNow(state) {
  return dayFraction(state) >= CFG.dayFraction;
}

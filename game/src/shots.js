// Shots: deterministic staging for screenshots, driven only by the URL
// query (?shot=day&seed=7). Staging never changes the real game rules —
// it only pre-plays them: resources gathered, structures built, time set.
import { CFG } from './config.js';
import { buildWorld } from './world.js';
import { addMission } from './state.js';

export function applyShot(state, params) {
  const shot = params.get('shot') || 'day';
  const seed = Number(params.get('seed') || 7);
  state.seed = seed;
  buildWorld(state);
  state.screen = 'play';
  state.craftOpen = false;
  const cx = CFG.worldW / 2, cy = CFG.worldH / 2;
  // A home base near the middle of the island: campfire + shelter.
  const fire = { kind: 'fire', x: cx + 90, y: cy + 60, lit: true, t: 0 };
  const shelter = { kind: 'shelter', x: cx - 90, y: cy + 40, lit: false, t: 0 };
  if (shot === 'day') {
    state.day = 1;
    state.dayTime = 14; // mid-morning, warm light
    state.inv = { wood: 12, coconut: 6, stone: 5 };
    state.crafted = { axe: true, fire: true, shelter: true, torch: false };
    state.structures = [fire, shelter];
    state.player.x = cx + 10; state.player.y = cy + 130;
    state.meters = { health: 96, hunger: 78, warmth: 92, energy: 84 };
    addMission(state, 'gather10', 10);
    addMission(state, 'fire1', 1);
    addMission(state, 'chop20', 14);
    state.starBanner = null;
    state.cam.x = state.player.x - CFG.viewW / 2;
    state.cam.y = state.player.y - CFG.viewH / 2;
  } else if (shot === 'night') {
    state.day = 1;
    state.dayTime = CFG.dayLength * 0.8; // deep night
    state.night = true;
    state.inv = { wood: 4, coconut: 2, stone: 1 };
    state.crafted = { axe: true, fire: true, shelter: true, torch: true };
    state.structures = [fire, shelter];
    state.player.x = cx + 30; state.player.y = cy + 130;
    state.meters = { health: 62, hunger: 44, warmth: 31, energy: 48 };
    addMission(state, 'gather10', 10);
    addMission(state, 'fire1', 1);
    state.beasts = [
      { kind: 'boar', name: 'Babi Hutan', color: '#5a3d2b', belly: '#8a6a4f', speed: 1.0, hp: 2, x: cx + 320, y: cy + 180, t: 0, cool: 0, dir: -1, gone: false },
      { kind: 'wolf', name: 'Serigala', color: '#4a4a58', belly: '#7a7a8a', speed: 1.35, hp: 1, x: cx + 430, y: cy - 40, t: 0, cool: 0, dir: -1, gone: false },
    ];
    state.cam.x = state.player.x - CFG.viewW / 2;
    state.cam.y = state.player.y - CFG.viewH / 2;
  } else if (shot === 'craft') {
    state.day = 1;
    state.dayTime = 30; // late afternoon, golden light
    state.inv = { wood: 14, coconut: 8, stone: 7 };
    state.crafted = { axe: true, fire: true, shelter: false, torch: false };
    state.structures = [fire];
    state.player.x = cx + 10; state.player.y = cy + 130;
    state.meters = { health: 92, hunger: 70, warmth: 86, energy: 78 };
    addMission(state, 'gather10', 10);
    addMission(state, 'fire1', 1);
    addMission(state, 'chop20', 16);
    state.starBanner = { text: '★ 2  NYALAKAN API UNGGUN SELESAI!', t: 1.2 };
    state.craftOpen = true;
    state.cam.x = state.player.x - CFG.viewW / 2;
    state.cam.y = state.player.y - CFG.viewH / 2;
  } else if (shot === 'progress') {
    state.day = 3;
    state.dayTime = 2; // dawn of day 3, after a storm night
    state.rain = 0.55;
    state.inv = { wood: 9, coconut: 5, stone: 4 };
    state.crafted = { axe: true, fire: true, shelter: true, torch: true };
    state.structures = [fire, shelter];
    state.player.x = cx + 10; state.player.y = cy + 130;
    state.meters = { health: 84, hunger: 66, warmth: 74, energy: 62 };
    addMission(state, 'gather10', 10);
    addMission(state, 'fire1', 1);
    addMission(state, 'shelter1', 1);
    addMission(state, 'feast', 5);
    addMission(state, 'chop20', 20);
    addMission(state, 'repel3', 2);
    addMission(state, 'survive3', 2);
    state.screen = 'day';
    state.cam.x = state.player.x - CFG.viewW / 2;
    state.cam.y = state.player.y - CFG.viewH / 2;
  }
}

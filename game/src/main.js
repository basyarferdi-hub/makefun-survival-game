// Main: the game loop, the screens, and the wiring between input,
// systems and render. One frame: read input, tick the world, draw it.
import { CFG } from './config.js';
import { newGameState, isNightNow } from './state.js';
import { buildWorld, respawnNode } from './world.js';
import { playerTick } from './player.js';
import { metersTick } from './meters.js';
import { dayNightTick } from './daynight.js';
import { beastsTick } from './beasts.js';
import { sleepTick, craft } from './craft.js';
import { eatCoconut, nearestNode } from './gather.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { drawCraftPanel, craftHit } from './hud.js';
import { playSfx, startMusic, setMusicMood } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

let state = newGameState(seed);
buildWorld(state);
const input = createInput(canvas);
let last = performance.now();
let musicStarted = false;

if (params.get('shot')) {
  applyShot(state, params);
} else {
  state.screen = 'title';
}

function sfx(name) {
  if (!state.muted) playSfx(name);
}

function startRun() {
  state = newGameState(seed + Math.floor(Math.random() * 1000));
  buildWorld(state);
  state.screen = 'play';
  if (!musicStarted) { startMusic('day'); musicStarted = true; }
  sfx('click');
}

function restart() {
  startRun();
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (state.messageT < 10) state.messageT += dt;
  if (state.starBanner) {
    state.starBanner.t += dt;
    if (state.starBanner.t > 3) state.starBanner = null;
  }
  // Clicks: craft panel first, then world (gather / swing).
  if (input.clicked) {
    const c = input.clicked;
    input.clicked = null;
    handleClick(c.x, c.y);
  }
  if (state.screen === 'play' && !state.paused) {
    dayNightTick(state, dt, sfx);
    playerTick(state, input, dt, sfx);
    metersTick(state, dt);
    beastsTick(state, dt, sfx);
    if (input.gather) { /* gather handled inside playerTick */ }
    // Sleeping in the shelter restores energy at night.
    if (sleepTick(state, dt)) {
      state.message = '💤 Tidur di shelter — energi pulih...';
      state.messageT = 0;
    }
    // New resources wash up every ~25 seconds.
    state.spawnTimer += dt;
    if (state.spawnTimer > 25) { state.spawnTimer = 0; respawnNode(state); }
    // Music follows the mood: warm by day, tense minor by night.
    setMusicMood(state.night ? 'night' : 'day');
  }
  render(ctx, state);
  if (state.screen === 'title') drawTitle(ctx);
  if (state.screen === 'day') drawDayScreen(ctx);
  if (state.screen === 'over') drawGameOver(ctx);
  requestAnimationFrame(tick);
}

function handleClick(x, y) {
  if (state.screen === 'title') { startRun(); return; }
  if (state.screen === 'over') { restart(); return; }
  if (state.screen === 'day') {
    // Any click continues to the next day.
    state.screen = 'play';
    sfx('dawn');
    return;
  }
  if (state.craftOpen) {
    const id = craftHit(state, x, y);
    if (id) { craft(state, id, sfx); return; }
    // Click outside the panel closes it.
    const pw = 620, ph = 430;
    const px = (CFG.viewW - pw) / 2, py = (CFG.viewH - ph) / 2;
    if (x < px || x > px + pw || y < py || y > py + ph) state.craftOpen = false;
    return;
  }
  // World click: a resource node starts gathering; empty ground swings.
  const wx = x + state.cam.x, wy = y + state.cam.y;
  const node = state.nodes.find((n) => n.amount > 0 && Math.hypot(n.x - wx, n.y - wy) < 60);
  if (node) {
    state.player.gatherTarget = node;
    state.player.gatherT = 0;
    input.gather = true;
    setTimeout(() => { input.gather = false; }, 700);
    return;
  }
  input.swing = true;
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && state.screen === 'title') { startRun(); return; }
  if (e.code === 'Enter' && state.screen === 'over') { restart(); return; }
  if (e.code === 'Enter' && state.screen === 'day') { state.screen = 'play'; return; }
  if (e.code === 'KeyC' || e.code === 'Escape') {
    if (state.screen === 'play') {
      state.craftOpen = !state.craftOpen;
      sfx('click');
    }
  }
  if (e.code === 'Digit1' && state.screen === 'play') eatCoconut(state, sfx);
  if (e.code === 'KeyM') state.muted = !state.muted;
  if (e.code === 'KeyP' && state.screen === 'play') state.paused = !state.paused;
});

// ---- Screens ----

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,12,26,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.stroke();
}

function drawTitle(ctx) {
  const W = CFG.viewW, H = CFG.viewH;
  ctx.fillStyle = 'rgba(20,10,30,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 380, 120, 760, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('🏝️ CASTAWAY', W / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Stranded Isle Survival', W / 2, 258);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Terdampar di pulau tropis. Kumpulkan, craft, dan bertahanlah', W / 2, 300);
  ctx.fillText('sampai Hari 3 — sebelum malam dan binatang buas datang.', W / 2, 326);
  ctx.fillStyle = '#fff';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / Panah — bergerak      E — kumpulkan      C — craft', W / 2, 380);
  ctx.fillText('Spasi / Klik — ayunkan kapak      1 — makan kelapa', W / 2, 406);
  ctx.fillText('Api unggun menghangatkanmu. Shelter memulihkan energi. Kapak mengusir binatang.', W / 2, 432);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(state.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('▶  KLIK / TEKAN ENTER UNTUK MULAI', W / 2, 500);
  ctx.globalAlpha = 1;
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#c9b8e8';
  ctx.fillText('Game orisinal — seni, suara & musik dibuat dengan kode. Tanpa aset luar.', W / 2, 524);
}

function drawDayScreen(ctx) {
  const W = CFG.viewW, H = CFG.viewH;
  ctx.fillStyle = 'rgba(20,10,30,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 130, 660, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`☀️  HARI ${state.day}`, W / 2, 200);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Kamu selamat dari malam itu. Fajar baru, pulau yang sama.', W / 2, 238);
  // Mission progress board.
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'left';
  state.missions.forEach((m, i) => {
    const y = 278 + i * 26;
    ctx.fillStyle = m.done ? '#8be28b' : '#fff';
    ctx.fillText(`${m.done ? '★'.repeat(m.stars) + ' ✓' : '○'}  ${m.name} — ${m.progress}/${m.target}`,
      W / 2 - 290, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`Total bintang: ★ ${state.stars} / 12`, W / 2, 470);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  if (state.day >= 3) ctx.fillText('⚠ Badai datang mulai Hari 3 — hujan membuatmu lebih cepat dingin.', W / 2, 494);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('▶  KLIK / ENTER — LANJUT HARI BERIKUTNYA', W / 2, 518);
}

function drawGameOver(ctx) {
  const W = CFG.viewW, H = CFG.viewH;
  ctx.fillStyle = 'rgba(10,4,16,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 150, 660, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('☠  GAME OVER', W / 2, 230);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(state.overReason, W / 2, 280);
  ctx.font = '18px sans-serif';
  ctx.fillText(`Kamu bertahan ${state.day - 1} hari, mengumpulkan ${state.stats.gathered} resource,`, W / 2, 330);
  ctx.fillText(`mengusir ${state.stats.repelled} binatang, dan meraih ★ ${state.stars} bintang.`, W / 2, 356);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  KLIK / ENTER — COBA LAGI', W / 2, 430);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#c9b8e8';
  ctx.fillText('Tips: nyalakan api sebelum malam pertama, makan kelapa sebelum lapar habis.', W / 2, 470);
}

requestAnimationFrame(tick);

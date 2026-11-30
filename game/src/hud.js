// HUD: everything the player reads — meters, inventory, missions, clock,
// crafting panel, banners and the title / day / game-over screens.
// Drawn in the same warm sunset style as the world, so it reads as one game.
import { CFG, RECIPES } from './config.js';
import { canAfford, alreadyBuilt } from './craft.js';
import { dayFraction } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function meterBar(ctx, x, y, w, label, value, color, icon) {
  ctx.fillStyle = 'rgba(20,14,28,0.72)';
  roundRect(ctx, x, y, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, (w - 8) * (value / 100));
  roundRect(ctx, x + 4, y + 4, fw, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label} ${Math.round(value)}`, x + 10, y + 14);
}

export function drawHUD(ctx, state) {
  const W = CFG.viewW;
  // Top-left: meters.
  meterBar(ctx, 16, 14, 250, 'Sehat', state.meters.health, '#e05252', '❤');
  meterBar(ctx, 16, 46, 250, 'Lapar', state.meters.hunger, '#f2a541', '🍖');
  meterBar(ctx, 16, 78, 250, 'Hangat', state.meters.warmth, '#e2725b', '🔥');
  meterBar(ctx, 16, 110, 250, 'Energi', state.meters.energy, '#7fb069', '⚡');
  // Top-right: day clock + stars.
  ctx.fillStyle = 'rgba(20,14,28,0.72)';
  roundRect(ctx, W - 268, 14, 252, 62, 10);
  ctx.fill();
  const frac = dayFraction(state);
  const hour = Math.floor(6 + frac * 18);
  const mins = Math.floor((frac * 18 * 60) % 60);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Hari ${state.day}  •  ${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')}`, W - 142, 34);
  ctx.fillStyle = state.night ? '#b9a7ff' : '#ffe9a8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(state.night ? '🌙 MALAM — dingin & binatang!' : '☀️ SIANG — kumpulkan bahan', W - 142, 60);
  // Day/night arc under the clock.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(W - 142, 78, 0, Math.PI, 0);
  ctx.stroke();
  // Stars earned.
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`★ ${state.stars} / 12`, W - 16, 100);
  // Bottom-left: inventory.
  ctx.fillStyle = 'rgba(20,14,28,0.72)';
  roundRect(ctx, 16, CFG.viewH - 66, 330, 50, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🪵 ${state.inv.wood}   🥥 ${state.inv.coconut}   🪨 ${state.inv.stone}`, 30, CFG.viewH - 44);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '13px sans-serif';
  ctx.fillText('1 = makan kelapa   •   C = craft   •   E = kumpul', 30, CFG.viewH - 24);
  // Bottom-right: mission list (top 3 active).
  const active = state.missions.filter((m) => !m.done).slice(0, 3);
  const done = state.missions.filter((m) => m.done);
  ctx.fillStyle = 'rgba(20,14,28,0.66)';
  roundRect(ctx, W - 316, CFG.viewH - 130, 300, 114, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★ MISI', W - 300, CFG.viewH - 110);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  active.forEach((m, i) => {
    ctx.fillText(`• ${m.name}  ${m.progress}/${m.target}`, W - 300, CFG.viewH - 88 + i * 20);
  });
  if (done.length) {
    ctx.fillStyle = '#8be28b';
    ctx.fillText(`✓ ${done.length} misi selesai — ${state.stars} bintang`, W - 300, CFG.viewH - 88 + active.length * 20);
  }
  // Message toast.
  if (state.messageT < 3.5) {
    ctx.fillStyle = 'rgba(20,14,28,0.8)';
    const tw = ctx.measureText(state.message).width + 28;
    roundRect(ctx, W / 2 - tw / 2, 120, tw, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, W / 2, 138);
  }
  // Star banner when a mission completes.
  if (state.starBanner) {
    const b = state.starBanner;
    const a = b.t < 0.4 ? b.t / 0.4 : b.t > 2.6 ? Math.max(0, (3 - b.t) / 0.4) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#2a1a08';
    roundRect(ctx, W / 2 - 300, 190, 600, 64, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    roundRect(ctx, W / 2 - 300, 190, 600, 64, 14);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.text, W / 2, 230);
    ctx.restore();
  }
  // Danger warning strip.
  if (state.night && state.beasts.length > 0) {
    ctx.fillStyle = 'rgba(180,30,30,0.85)';
    roundRect(ctx, W / 2 - 170, 60, 340, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚠ BINATANG MENDEKAT — ke api / ayunkan kapak!`, W / 2, 79);
  }
  if (state.craftOpen) drawCraftPanel(ctx, state);
}

export function drawCraftPanel(ctx, state) {
  const W = CFG.viewW, H = CFG.viewH;
  ctx.fillStyle = 'rgba(10,6,16,0.55)';
  ctx.fillRect(0, 0, W, H);
  const pw = 620, ph = 430, px = (W - pw) / 2, py = (H - ph) / 2;
  ctx.fillStyle = '#fff3d6';
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.stroke();
  ctx.fillStyle = '#5a3418';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔨 CRAFTING — Buat Alat Bertahan', W / 2, py + 44);
  ctx.font = '15px sans-serif';
  ctx.fillText('Bahanmu:  🪵 ' + state.inv.wood + '    🥥 ' + state.inv.coconut + '    🪨 ' + state.inv.stone, W / 2, py + 70);
  RECIPES.forEach((r, i) => {
    const y = py + 96 + i * 78;
    const ok = canAfford(state, r) && !alreadyBuilt(state, r.id);
    const built = alreadyBuilt(state, r.id);
    ctx.fillStyle = built ? '#d8e8c8' : ok ? '#ffe9a8' : '#e8dcc8';
    roundRect(ctx, px + 20, y, pw - 40, 66, 10);
    ctx.fill();
    ctx.fillStyle = '#5a3418';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${r.icon} ${r.name}${built ? '  ✓ SUDAH DIBUAT' : ''}`, px + 36, y + 26);
    ctx.font = '14px sans-serif';
    ctx.fillText(r.desc, px + 36, y + 50);
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = ok ? '#2e7d32' : '#a33';
    ctx.fillText(`🪵${r.wood}  🪨${r.stone}  🥥${r.coconut}`, px + pw - 36, y + 26);
    ctx.fillStyle = ok ? '#2e7d32' : '#999';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(ok ? '[KLIK UNTUK BUAT]' : built ? '' : '[KURANG BAHAN]', px + pw - 36, y + 50);
  });
  ctx.fillStyle = '#5a3418';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tekan C atau Esc untuk menutup', W / 2, py + ph - 16);
}

export function craftHit(state, x, y) {
  const W = CFG.viewW, H = CFG.viewH;
  const pw = 620, ph = 430, px = (W - pw) / 2, py = (H - ph) / 2;
  for (let i = 0; i < RECIPES.length; i++) {
    const ry = py + 96 + i * 78;
    if (x >= px + 20 && x <= px + pw - 20 && y >= ry && y <= ry + 66) return RECIPES[i].id;
  }
  return null;
}

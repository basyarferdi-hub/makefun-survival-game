// Render: the whole island, drawn in code. Sunset palette by day, deep
// purple night with firelight by night. Everything is shapes + gradients:
// no image files, so the game loads nothing over the network.
import { CFG } from './config.js';
import { darkness, sunPosition } from './daynight.js';
import { drawHUD } from './hud.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function hexLerp(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

export function render(ctx, state) {
  const W = CFG.viewW, H = CFG.viewH;
  const dark = darkness(state);
  const pal = CFG.palette;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    state.shake *= 0.85;
    if (state.shake < 0.3) state.shake = 0;
  }
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, hexLerp(pal.skyDayTop, pal.skyNightTop, dark));
  sky.addColorStop(1, hexLerp(pal.skyDayBot, pal.skyNightBot, dark));
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  // Sun / moon.
  const sun = sunPosition(state);
  ctx.fillStyle = state.night ? '#f4ead2' : '#fff3b0';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, state.night ? 30 : 44, 0, Math.PI * 2);
  ctx.fill();
  if (state.night) {
    ctx.fillStyle = 'rgba(190,180,200,0.5)';
    ctx.beginPath(); ctx.arc(sun.x - 10, sun.y - 6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sun.x + 8, sun.y + 10, 5, 0, Math.PI * 2); ctx.fill();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 211) % W, sy = (i * 137) % 260;
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7 + state.time));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sea with slow waves.
  ctx.fillStyle = hexLerp(pal.seaDay, pal.seaNight, dark);
  ctx.fillRect(-20, H - 120, W + 40, 140);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const wy = H - 100 + i * 22;
    for (let x = 0; x <= W; x += 16) {
      const y = wy + Math.sin(x / 90 + state.time * 1.4 + i * 2) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Camera transform for the world.
  ctx.translate(-state.cam.x, -state.cam.y);
  drawIsland(ctx, state, dark);
  drawNodes(ctx, state, dark);
  drawStructures(ctx, state, dark);
  drawBeasts(ctx, state, dark);
  drawPlayer(ctx, state, dark);
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  ctx.restore();
  // Night darkness + firelight glow over everything.
  if (dark > 0.25) {
    ctx.fillStyle = `rgba(8,8,30,${(dark - 0.25) * 0.55})`;
    ctx.fillRect(0, 0, W, H);
    for (const s of state.structures) {
      if (s.kind !== 'fire') continue;
      const fx = s.x - state.cam.x, fy = s.y - state.cam.y;
      const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 260);
      g.addColorStop(0, 'rgba(255,170,60,0.5)');
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(fx - 260, fy - 260, 520, 520);
    }
    if (state.crafted.torch) {
      const px = state.player.x - state.cam.x, py = state.player.y - state.cam.y;
      const g = ctx.createRadialGradient(px, py, 8, px, py, 140);
      g.addColorStop(0, 'rgba(255,200,90,0.4)');
      g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 140, py - 140, 280, 280);
    }
  }
  // Rain streaks on storm days.
  if (state.rain > 0) {
    ctx.strokeStyle = `rgba(200,220,255,${0.35 * state.rain})`;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) {
      const rx = (i * 173 + state.time * 300) % (W + 40) - 20;
      const ry = (i * 97 + state.time * 500) % (H + 40) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 18);
      ctx.stroke();
    }
  }
  drawHUD(ctx, state);
}

function drawIsland(ctx, state, dark) {
  const pal = CFG.palette;
  const cx = CFG.worldW / 2, cy = CFG.worldH / 2;
  // Sand ellipse, then a grassy inner ellipse.
  ctx.fillStyle = hexLerp(pal.sandDay, pal.sandNight, dark);
  ctx.beginPath();
  ctx.ellipse(cx, cy, CFG.worldW / 2 - 170, CFG.worldH / 2 - 130, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hexLerp(pal.grassDay, pal.grassNight, dark);
  ctx.beginPath();
  ctx.ellipse(cx, cy, CFG.worldW / 2 - 330, CFG.worldH / 2 - 260, 0, 0, Math.PI * 2);
  ctx.fill();
  // Sand speckles + grass tufts for texture.
  const rng = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 220; i++) {
    const a = rng(i) * Math.PI * 2;
    const r = 0.35 + rng(i + 500) * 0.6;
    const x = cx + Math.cos(a) * (CFG.worldW / 2 - 200) * r;
    const y = cy + Math.sin(a) * (CFG.worldH / 2 - 160) * r;
    ctx.beginPath(); ctx.arc(x, y, 2 + rng(i + 9) * 3, 0, Math.PI * 2); ctx.fill();
  }
  // A little pond in the middle of the island.
  ctx.fillStyle = hexLerp('#7fd4e8', '#1c3a5e', dark);
  ctx.beginPath();
  ctx.ellipse(cx - 260, cy - 180, 110, 62, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawNodes(ctx, state, dark) {
  const pal = CFG.palette;
  for (const n of state.nodes) {
    if (n.amount <= 0) continue;
    const wob = Math.sin(state.time * 1.6 + n.sway) * 3 * n.wobble;
    n.wobble *= 0.9;
    if (n.kind === 'tree') {
      ctx.strokeStyle = pal.palmTrunk;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.quadraticCurveTo(n.x + 6 + wob, n.y - 40, n.x + 14 + wob, n.y - 78);
      ctx.stroke();
      ctx.fillStyle = hexLerp(pal.palmLeaf, pal.palmLeafNight, dark);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.ellipse(n.x + 14 + wob + Math.cos(a) * 26, n.y - 82 + Math.sin(a) * 12, 26, 9, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath(); ctx.arc(n.x + 4, n.y - 66, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(n.x + 20, n.y - 62, 6, 0, Math.PI * 2); ctx.fill();
    } else if (n.kind === 'bush') {
      ctx.fillStyle = hexLerp('#4a7d3a', '#2c4a28', dark);
      ctx.beginPath(); ctx.arc(n.x, n.y - 8, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(n.x - 18, n.y + 2, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(n.x + 18, n.y + 2, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b4a2f';
      for (let k = 0; k < n.amount; k++) {
        ctx.beginPath(); ctx.arc(n.x - 12 + k * 12, n.y - 14, 7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (n.kind === 'rock') {
      ctx.fillStyle = hexLerp('#9a9aa2', '#565660', dark);
      ctx.beginPath();
      ctx.ellipse(n.x, n.y, 30, 20, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hexLerp('#c9c9cf', '#767680', dark);
      ctx.beginPath(); ctx.ellipse(n.x - 6, n.y - 6, 16, 10, 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (n.kind === 'log') {
      ctx.fillStyle = '#8a5a2b';
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(0.5);
      ctx.fillRect(-34, -8, 68, 16);
      ctx.fillStyle = '#c89a5e';
      ctx.beginPath(); ctx.arc(34, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Amount pips.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('×' + n.amount, n.x, n.y + 30);
  }
}

function drawStructures(ctx, state, dark) {
  for (const s of state.structures) {
    if (s.kind === 'fire') {
      // Stone ring.
      ctx.fillStyle = '#8d8d94';
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * 26, s.y + Math.sin(a) * 18, 7, 0, Math.PI * 2); ctx.fill();
      }
      // Logs.
      ctx.strokeStyle = '#6b3f1d';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(s.x - 16, s.y + 8); ctx.lineTo(s.x + 16, s.y - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x + 16, s.y + 8); ctx.lineTo(s.x - 16, s.y - 8); ctx.stroke();
      // Flames, flickering.
      const f = 1 + Math.sin(state.time * 9 + s.x) * 0.15;
      ctx.fillStyle = '#ff7a2a';
      ctx.beginPath();
      ctx.moveTo(s.x - 14, s.y);
      ctx.quadraticCurveTo(s.x - 10, s.y - 34 * f, s.x, s.y - 44 * f);
      ctx.quadraticCurveTo(s.x + 10, s.y - 34 * f, s.x + 14, s.y);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(s.x - 7, s.y);
      ctx.quadraticCurveTo(s.x - 5, s.y - 18 * f, s.x, s.y - 26 * f);
      ctx.quadraticCurveTo(s.x + 5, s.y - 18 * f, s.x + 7, s.y);
      ctx.fill();
    } else if (s.kind === 'shelter') {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.moveTo(s.x - 52, s.y + 22);
      ctx.lineTo(s.x, s.y - 44);
      ctx.lineTo(s.x + 52, s.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a8763e';
      ctx.beginPath();
      ctx.moveTo(s.x - 40, s.y + 22);
      ctx.lineTo(s.x, s.y - 32);
      ctx.lineTo(s.x + 40, s.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3f7d44';
      ctx.beginPath();
      ctx.moveTo(s.x - 52, s.y + 22);
      ctx.lineTo(s.x, s.y - 44);
      ctx.lineTo(s.x - 30, s.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2a1a08';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 20, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBeasts(ctx, state, dark) {
  for (const b of state.beasts) {
    const bob = Math.sin(b.t * 10) * 2;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.scale(b.dir, 1);
    // Body.
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.ellipse(0, -12, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
    // Head.
    ctx.beginPath(); ctx.arc(30, -18, 16, 0, Math.PI * 2); ctx.fill();
    // Snout / ears.
    if (b.kind === 'boar') {
      ctx.fillStyle = b.belly;
      ctx.beginPath(); ctx.ellipse(44, -14, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8e0d0';
      ctx.beginPath(); ctx.moveTo(26, -32); ctx.lineTo(30, -42); ctx.lineTo(34, -32); ctx.fill();
      ctx.beginPath(); ctx.moveTo(18, -32); ctx.lineTo(20, -42); ctx.lineTo(26, -32); ctx.fill();
      // Tusks.
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, -8); ctx.quadraticCurveTo(46, -2, 44, 4); ctx.stroke();
    } else {
      ctx.fillStyle = b.belly;
      ctx.beginPath(); ctx.ellipse(42, -16, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.moveTo(24, -30); ctx.lineTo(28, -44); ctx.lineTo(34, -30); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -30); ctx.lineTo(16, -44); ctx.lineTo(24, -30); ctx.fill();
    }
    // Legs.
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 6;
    const legSwing = Math.sin(b.t * 12) * 6;
    ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(-18 + legSwing, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 4); ctx.lineTo(16 - legSwing, 16); ctx.stroke();
    // Tail.
    ctx.beginPath(); ctx.moveTo(-32, -16); ctx.quadraticCurveTo(-44, -22, -42, -8); ctx.stroke();
    // Glowing eyes — the night threat you can see coming.
    ctx.fillStyle = state.night ? '#ff4444' : '#222';
    ctx.beginPath(); ctx.arc(32, -22, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Name tag + health pips.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.name, b.x, b.y - 52);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('♥'.repeat(b.hp), b.x, b.y - 38);
  }
}

function drawPlayer(ctx, state, dark) {
  const p = state.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkT || 0)) * 4 : Math.sin(state.time * 2) * 1.5;
  const hurt = p.hurtT > 0;
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  if (hurt) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 30);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 20 + bob, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3a5a8a';
  ctx.lineWidth = 8;
  const leg = p.moving ? Math.sin(p.walkT || 0) * 8 : 0;
  ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-5 + leg, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(5 - leg, 18); ctx.stroke();
  // Body: striped castaway shirt.
  ctx.fillStyle = '#e2574c';
  ctx.beginPath(); ctx.ellipse(0, -16, 18, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-17, -22, 34, 5);
  ctx.fillRect(-18, -12, 36, 5);
  // Arms; one holds the axe when crafted, swinging on attack.
  const swingA = p.swing ? -1.4 * Math.sin((1 - p.swingT / 0.45) * Math.PI) : 0;
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-14, -22); ctx.lineTo(-24, -8 + (p.moving ? leg * 0.5 : 0)); ctx.stroke();
  ctx.save();
  ctx.translate(16, -22);
  ctx.rotate(swingA);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, 8); ctx.stroke();
  if (state.crafted.axe) {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(26, -8); ctx.stroke();
    ctx.fillStyle = '#c9c9cf';
    ctx.beginPath(); ctx.moveTo(26, -8); ctx.lineTo(38, -14); ctx.lineTo(36, -2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(0, -44, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.ellipse(0, -52, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -56, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes look toward movement.
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(4 * p.dir - 4, -44, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4 * p.dir + 4, -44, 2, 0, Math.PI * 2); ctx.fill();
  // Torch glow in hand at night.
  if (state.crafted.torch) {
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.arc(24, -6, 5 + Math.sin(state.time * 8) * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Gather progress ring.
  if (p.gatherT > 0 && p.gatherTarget) {
    const t = p.gatherT / CFG.gatherTime;
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.gatherTarget.x, p.gatherTarget.y - 40, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(p.gatherTarget.x, p.gatherTarget.y - 40, 26, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2); ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    pt.t += 0.016;
    if (pt.kind === 'poof') {
      ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.7 - pt.t)})`;
      ctx.beginPath(); ctx.arc(pt.x, pt.y - pt.t * 30, 10 + pt.t * 20, 0, Math.PI * 2); ctx.fill();
    }
  }
  state.particles = state.particles.filter((p) => p.t < 0.8);
}

function drawFloats(ctx, state) {
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    f.t += 0.016;
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.t * 40);
  }
  ctx.globalAlpha = 1;
  state.floats = state.floats.filter((f) => f.t < 1.2);
}

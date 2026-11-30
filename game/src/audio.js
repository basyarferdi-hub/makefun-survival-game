// Audio: everything is synthesised with WebAudio — no audio files, no
// network. Day music is a warm major-key pad with a gentle plucked line;
// night music drops to a tense minor drone. Effects are short blips.
let ctx = null;
let musicNodes = null;
let musicTimer = null;
let currentMood = '';

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function playSfx(name) {
  if (!ensureCtx()) return;
  switch (name) {
    case 'pickup': tone(660, 0.12, 'sine', 0.12); tone(880, 0.16, 'sine', 0.1, 0.07); break;
    case 'eat': tone(520, 0.1, 'triangle', 0.14); tone(390, 0.14, 'triangle', 0.12, 0.09); break;
    case 'craft': tone(440, 0.1, 'square', 0.07); tone(554, 0.1, 'square', 0.07, 0.08); tone(659, 0.18, 'square', 0.07, 0.16); break;
    case 'deny': tone(180, 0.2, 'sawtooth', 0.08, 0, 120); break;
    case 'swing': tone(300, 0.12, 'sine', 0.08, 0, 140); break;
    case 'hit': tone(220, 0.1, 'square', 0.12); tone(110, 0.16, 'square', 0.12, 0.05); break;
    case 'bite': tone(140, 0.25, 'sawtooth', 0.16, 0, 70); break;
    case 'night': tone(196, 0.5, 'sine', 0.1); tone(147, 0.7, 'sine', 0.1, 0.2); break;
    case 'dawn': tone(523, 0.2, 'sine', 0.1); tone(659, 0.2, 'sine', 0.1, 0.12); tone(784, 0.35, 'sine', 0.1, 0.24); break;
    case 'star': tone(880, 0.15, 'sine', 0.12); tone(1174, 0.3, 'sine', 0.12, 0.1); break;
    case 'click': tone(700, 0.06, 'sine', 0.08); break;
    default: break;
  }
}

// Music: a slow loop, re-voiced per mood. Day = warm major pad + pluck;
// night = low minor drone + sparse low notes. Started on first input.
export function startMusic(mood) {
  const ac = ensureCtx();
  if (!ac) return;
  if (musicTimer) { currentMood = mood; return; }
  currentMood = mood;
  const step = () => {
    if (!ctx) return;
    const night = currentMood === 'night';
    const roots = night ? [110, 103.8, 98, 116.5] : [261.6, 329.6, 392, 329.6];
    const bar = Math.floor(performance.now() / 2400) % roots.length;
    const root = roots[bar];
    // Pad: two detuned sines, quiet.
    tone(root, 2.2, 'sine', night ? 0.035 : 0.045);
    tone(root * 1.5, 2.2, 'sine', 0.025);
    if (!night) tone(root * 2, 0.5, 'triangle', 0.05, 0.4);
    else if (bar % 2 === 0) tone(root / 2, 1.2, 'sawtooth', 0.02, 0.6);
    musicTimer = setTimeout(step, 2400);
  };
  step();
}

export function setMusicMood(mood) {
  currentMood = mood;
}

export function stopMusic() {
  if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  musicNodes = null;
}

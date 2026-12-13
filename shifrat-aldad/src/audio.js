let ctx = null, master = null, musicGain = null, muted = false, musicOn = false, mt = null;
function ensure() {
  if (ctx) return ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
  return ctx;
}
export function resume() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); }
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05); }
export function isMuted() { return muted; }
function tone(f, t0, dur, type = 'sine', vol = 0.2, dest = master, slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
}
export function sfx(name) {
  const c = ensure(); if (!c || muted) return; if (c.state === 'suspended') c.resume(); const t = c.currentTime;
  switch (name) {
    case 'click': tone(660, t, 0.08, 'triangle', 0.12); break;
    case 'pick': tone(784, t, 0.1, 'triangle', 0.18); tone(1175, t + 0.08, 0.16, 'triangle', 0.16); break;
    case 'ok': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.28, 'triangle', 0.18)); break;
    case 'bad': tone(220, t, 0.22, 'sawtooth', 0.09, master, -60); tone(165, t + 0.18, 0.3, 'sawtooth', 0.09, master, -50); break;
    case 'key': [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, t + i * 0.09, 0.5, 'sine', 0.17)); tone(392, t, 0.9, 'triangle', 0.1); break;
    case 'door': tone(110, t, 0.9, 'sawtooth', 0.07, master, 60); tone(220, t + 0.2, 0.7, 'triangle', 0.08, master, 220); break;
    case 'fan': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.12, 0.4, 'triangle', 0.2)); tone(262, t, 1.2, 'sine', 0.12); break;
    case 'step': tone(180 + Math.random() * 40, t, 0.05, 'sine', 0.03); break;
    case 'whoosh': tone(300, t, 0.3, 'sine', 0.06, master, 500); break;
  }
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
export function startMusic() {
  const c = ensure(); if (!c || musicOn) return; musicOn = true; let step = 0;
  const base = 261.63; const chords = [[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [-7, -3, 0]];
  mt = setInterval(() => {
    if (!ctx || muted || ctx.state !== 'running') return; const t = ctx.currentTime + 0.05; const bar = Math.floor(step / 8) % 4;
    if (step % 8 === 0) chords[bar].forEach((s, i) => tone(base * Math.pow(2, (s - 12) / 12), t, 3.8, 'sine', 0.1, musicGain));
    if (Math.random() < 0.75) { const n = SCALE[Math.floor(Math.random() * SCALE.length)] + [0, -3, -5, -7][bar] * 0; tone(base * Math.pow(2, n / 12), t, 0.9, 'triangle', 0.09, musicGain); }
    step++;
  }, 480);
}

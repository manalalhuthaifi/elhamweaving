'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';

/** مؤثرات صوتية قصيرة مولَّدة برمجيًا (بدون موسيقى وبدون ملفات). اختيارية ومعطّلة افتراضيًا. */
const KEY = 'ezz.sound.v1';
let ctx: AudioContext | null = null;
let on = false;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    on = false; // الصوت معطّل نهائيًا
  } catch {
    on = false;
  }
}
export function setSound(_v: boolean) {
  load();
  on = false;
  try {
    window.localStorage.setItem(KEY, '0');
  } catch {
    /* تجاهل */
  }
  subs.forEach((s) => s());
}
function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  if (!AC) return null;
  ctx ||= new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
export function useSoundEnabled(): boolean {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => {
      load();
      return on;
    },
    () => false
  );
}

function tone(freq: number, start: number, dur: number, vol = 0.07, type: OscillatorType = 'sine') {
  const c = ensure();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  /** رنين فضي ناعم */
  chime() {
    load();
    if (!on) return;
    tone(1318, 0, 1.1, 0.05);
    tone(1976, 0.04, 0.9, 0.025);
  },
  /** تلميح لطيف للإجابة الخاطئة */
  soft() {
    load();
    if (!on) return;
    tone(330, 0, 0.35, 0.05, 'triangle');
    tone(262, 0.12, 0.4, 0.04, 'triangle');
  },
  tick() {
    load();
    if (!on) return;
    tone(900, 0, 0.08, 0.03);
  },
  whoosh() {
    load();
    if (!on) return;
    const c = ensure();
    if (!c) return;
    const len = c.sampleRate * 1.4;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(300, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(2600, c.currentTime + 1.2);
    const g = c.createGain();
    g.gain.value = 0.12;
    s.connect(f).connect(g).connect(c.destination);
    s.start();
  },
  fanfare() {
    load();
    if (!on) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 1.2, 0.05));
    tone(1568, 0.6, 1.4, 0.03);
  },
};

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

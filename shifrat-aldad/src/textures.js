import * as THREE from 'three';

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rep = true, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function paversTex() {
  const [c, g] = cv(512, 512); const r = rnd(7);
  g.fillStyle = '#d9bfb6'; g.fillRect(0, 0, 512, 512);
  const cols = ['#ecd5c8', '#e4cabd', '#f0dccf', '#dfc3ba', '#e8cfd3', '#e2d0dc'];
  const rows = 8, h = 512 / rows;
  for (let j = 0; j < rows; j++) {
    const n = j % 2 ? 4 : 4; const w = 512 / n; const off = j % 2 ? w / 2 : 0;
    for (let i = -1; i <= n; i++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(i * w + off + 2, j * h + 2, w - 4, h - 4);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(i * w + off + 2, j * h + 2, w - 4, 5);
      g.fillStyle = 'rgba(120,80,90,0.10)'; g.fillRect(i * w + off + 2, j * h + h - 8, w - 4, 6);
    }
  }
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(110,80,90,${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  return tex(c);
}
export function grassTex() {
  const [c, g] = cv(512, 512); const r = rnd(11);
  g.fillStyle = '#86bf5e'; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 2600; k++) {
    const l = 45 + r() * 22; g.fillStyle = `hsla(${88 + r() * 22},${48 + r() * 18}%,${l}%,0.35)`;
    g.beginPath(); g.arc(r() * 512, r() * 512, 3 + r() * 9, 0, 7); g.fill();
  }
  for (let k = 0; k < 90; k++) {
    g.fillStyle = ['#fff6e8', '#d9b8f0', '#fbd0e4', '#fff0a8'][Math.floor(r() * 4)];
    g.beginPath(); g.arc(r() * 512, r() * 512, 1.6 + r() * 1.4, 0, 7); g.fill();
  }
  return tex(c);
}
export function marbleTex() {
  const [c, g] = cv(256, 256); const r = rnd(5);
  g.fillStyle = '#f4e6d6'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(190,150,130,${r() * 0.07})`; g.fillRect(r() * 256, r() * 256, 4 + r() * 30, 2 + r() * 6); }
  for (let k = 0; k < 16; k++) {
    g.strokeStyle = `rgba(185,150,170,${0.12 + r() * 0.1})`; g.lineWidth = 1; g.beginPath();
    let x = r() * 256, y = r() * 256; g.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 40; g.lineTo(x, y); } g.stroke();
  }
  g.strokeStyle = 'rgba(160,120,110,0.22)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
  return tex(c);
}
export function roofTex() {
  const [c, g] = cv(256, 256);
  g.fillStyle = '#7b43a6'; g.fillRect(0, 0, 256, 256);
  const rows = 8, h = 256 / rows;
  for (let j = 0; j < rows; j++) for (let i = -1; i < 9; i++) {
    const x = i * 32 + (j % 2 ? 16 : 0), y = j * h;
    const grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, '#9560bd'); grd.addColorStop(1, '#6a3693');
    g.fillStyle = grd; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 31, y); g.lineTo(x + 31, y + h * 0.6);
    g.quadraticCurveTo(x + 16, y + h * 1.25, x + 1, y + h * 0.6); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,10,60,0.35)'; g.lineWidth = 1; g.stroke();
  }
  return tex(c);
}
export function woodTex(dark = false) {
  const [c, g] = cv(256, 256); const r = rnd(dark ? 3 : 9);
  g.fillStyle = dark ? '#6a4128' : '#b27a4a'; g.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 8; j++) {
    g.fillStyle = `rgba(${dark ? '30,15,5' : '90,50,20'},${0.10 + r() * 0.12})`; g.fillRect(0, j * 32, 256, 31);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, j * 32, 256, 2);
  }
  for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(60,30,10,${r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 20 + r() * 60, 1); }
  return tex(c);
}
export function bookshelfTex() {
  const [c, g] = cv(512, 512); const r = rnd(21);
  g.fillStyle = '#4a2c18'; g.fillRect(0, 0, 512, 512);
  const cols = ['#7a3fa0', '#a5448a', '#2f8f95', '#c9962f', '#5d3a8e', '#8f2f48', '#3a6ea5', '#d9b25a', '#6f4a2a', '#9b6fd0'];
  for (let row = 0; row < 4; row++) {
    const y0 = row * 128 + 8; let x = 8;
    g.fillStyle = '#2e1a0c'; g.fillRect(0, row * 128 + 120, 512, 8);
    while (x < 500) {
      const w = 12 + r() * 20, h = 82 + r() * 30; g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(x, y0 + 112 - h, w, h);
      g.fillStyle = 'rgba(255,230,160,0.85)'; g.fillRect(x + 2, y0 + 112 - h + 10, w - 4, 3); g.fillRect(x + 2, y0 + 112 - 16, w - 4, 3);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + w - 3, y0 + 112 - h, 3, h);
      x += w + 1;
    }
  }
  return tex(c);
}
export function latticeTex(open = false) {
  const [c, g] = cv(256, 384);
  const grd = g.createLinearGradient(0, 0, 0, 384);
  grd.addColorStop(0, '#8a4fb0'); grd.addColorStop(1, '#5e2e86'); g.fillStyle = grd; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#f0bd45'; g.lineWidth = 5;
  for (let i = -6; i < 12; i++) { g.beginPath(); g.moveTo(i * 44, 0); g.lineTo(i * 44 + 384, 384); g.stroke(); g.beginPath(); g.moveTo(i * 44 + 384, 0); g.lineTo(i * 44, 384); g.stroke(); }
  g.lineWidth = 8; g.strokeRect(4, 4, 248, 376);
  for (let i = 1; i < 5; i++) for (let j = 1; j < 8; j++) { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(i * 51, j * 48, 4, 0, 7); g.fill(); }
  return tex(c, false);
}
export function glowTex(color = '255,230,150') {
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(0.35, `rgba(${color},0.45)`); gr.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c, false);
}
export function skyTex() {
  const [c, g] = cv(8, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#6aa7e8'); gr.addColorStop(0.45, '#a9cdf2'); gr.addColorStop(0.75, '#f3dfee'); gr.addColorStop(1, '#fbe9dc');
  g.fillStyle = gr; g.fillRect(0, 0, 8, 512);
  const t = tex(c, false); return t;
}
export function cloudTex() {
  const [c, g] = cv(256, 128); const r = rnd(2);
  for (let k = 0; k < 14; k++) {
    const x = 50 + r() * 156, y = 70 + (r() - 0.5) * 30, rad = 22 + r() * 24;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  }
  return tex(c, false);
}
export function letterTex(ch, bg = '#ffd45e') {
  const [c, g] = cv(256, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffe58a'); gr.addColorStop(1, '#f0b43a');
  g.fillStyle = gr; g.beginPath(); g.roundRect(14, 14, 228, 228, 44); g.fill();
  g.strokeStyle = '#fff3c4'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#6a3693'; g.font = 'bold 150px "Amiri","Noto Naskh Arabic","Segoe UI",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ch, 128, 140);
  return tex(c, false);
}
export function emblemTex(kind) {
  const [c, g] = cv(256, 256); g.translate(128, 128);
  g.strokeStyle = '#f0bd45'; g.fillStyle = '#f0bd45'; g.lineWidth = 10; g.lineCap = 'round';
  if (kind === 'scale') {
    g.beginPath(); g.moveTo(0, -80); g.lineTo(0, 80); g.stroke(); g.beginPath(); g.moveTo(-70, -55); g.lineTo(70, -55); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 70, -55); g.lineTo(s * 95, 15); g.moveTo(s * 70, -55); g.lineTo(s * 45, 15); g.stroke(); g.beginPath(); g.arc(s * 70, 15, 26, 0, Math.PI); g.fill(); }
    g.beginPath(); g.moveTo(-45, 88); g.lineTo(45, 88); g.stroke(); g.beginPath(); g.arc(0, -88, 12, 0, 7); g.fill();
  } else if (kind === 'book') {
    g.lineWidth = 8; g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(-45, -60, -90, -40); g.lineTo(-90, 50); g.quadraticCurveTo(-45, 30, 0, 50); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(45, -60, 90, -40); g.lineTo(90, 50); g.quadraticCurveTo(45, 30, 0, 50); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(0, -40); g.lineTo(0, 50); g.stroke();
  } else if (kind === 'leaf') {
    g.beginPath(); g.moveTo(-70, 70); g.quadraticCurveTo(-90, -70, 70, -80); g.quadraticCurveTo(80, 60, -70, 70); g.fill();
    g.strokeStyle = '#5e2e86'; g.lineWidth = 6; g.beginPath(); g.moveTo(-60, 60); g.lineTo(50, -55); g.stroke();
  } else {
    g.fillRect(-60, 10, 120, 70); g.fillRect(-90, -10, 36, 90); g.fillRect(54, -10, 36, 90); g.fillRect(-20, -50, 40, 70);
    g.beginPath(); g.moveTo(-26, -50); g.lineTo(0, -90); g.lineTo(26, -50); g.fill();
  }
  return tex(c, false);
}
export function bannerTex(kind) {
  const [c, g] = cv(128, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#8a4fb0'); gr.addColorStop(1, '#5e2e86');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 220); g.lineTo(64, 256); g.lineTo(0, 220); g.closePath(); g.fill();
  g.strokeStyle = '#f0bd45'; g.lineWidth = 6; g.stroke();
  g.save(); g.translate(64, 100); g.scale(0.5, 0.5); g.translate(-128, -128);
  const e = emblemTex(kind).image; g.drawImage(e, 0, 0); g.restore();
  return tex(c, false);
}
export function rippleTex() {
  const [c, g] = cv(256, 256);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, '#9fe9ee'); gr.addColorStop(1, '#46bcc9'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(128, 128, i * 22, 0, 7); g.stroke(); }
  for (let k = 0; k < 30; k++) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect((k * 83) % 256, (k * 47) % 256, 14, 2); }
  return tex(c, false);
}

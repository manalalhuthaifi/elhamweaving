import * as THREE from 'three';
import { C, tx, M, goldM, glowM, marbleM, mapM, add, box, cyl, sph, sprite, column, lantern, bookStack, openBook, mergeStatic, rng, banner, archGeo } from './gfx.js';
import { letterTex } from './textures.js';

export const ZONES = { library: 300, court: 600, garden: 900, palace: 1200 };

function marker(parent, x, z, y = 3.0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09; g.add(ring);
  const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial({ color: 0xffd45e, toneMapped: false })); dia.scale.y = 1.5; dia.position.y = y; g.add(dia);
  const gl = sprite(tx.glow, 3.2, 0, y, 0, 0.7); g.add(gl);
  g.userData = { ring, dia, gl, y, done: false, locked: false, dyn: true };
  return g;
}
export function setMarker(g, state) { // 'todo' | 'done' | 'locked'
  const col = state === 'done' ? 0x6fe0a8 : state === 'locked' ? 0x9a8aa8 : 0xffd45e;
  g.userData.ring.material.color.setHex(col); g.userData.dia.material.color.setHex(col); g.userData.gl.material.color.setHex(col); g.userData.gl.material.opacity = state === 'locked' ? 0.15 : 0.7; g.userData.state = state;
}
function lectern(parent, x, z, ry = 0, glowCol = 0xfff1b0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const wood = M(0x7a4a28, { roughness: 0.6 }); cyl(g, 0.5, 0.7, 0.3, wood, 0, 0.15, 0); cyl(g, 0.15, 0.15, 1.0, wood, 0, 0.8, 0); box(g, 1.9, 0.12, 1.2, wood, 0, 1.4, 0).rotation.x = -0.35;
  const ob = openBook(g, 0, 1.52, 0.02, 0.72); ob.rotation.x = -0.35;
  const gl = sprite(tx.glow, 3.0, 0, 1.9, 0.3, 0.55); g.add(gl); return g;
}
function wallFace(parent, w, h, x, y, z, mat, ry = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; parent.add(m); return m; }
function chandelier(parent, x, y, z, r = 1.2) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  add(g, new THREE.TorusGeometry(r, 0.07, 6, 24), goldM(), 0, 0, 0, { rot: [Math.PI / 2, 0, 0] }); cyl(g, 0.03, 0.03, 2, goldM(), 0, 1, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; sph(g, 0.12, glowM(0xffe3a0, 2), Math.cos(a) * r, 0.14, Math.sin(a) * r, { w: 8, h: 6, cast: false }); }
  g.add(sprite(tx.glow, 5, 0, 0.2, 0, 0.6)); return g;
}
function chest() {
  const g = new THREE.Group(); const pur = M(0x6e3a95, { roughness: 0.45 }), gold = goldM();
  box(g, 2.8, 1.2, 1.8, pur, 0, 0.7, 0); box(g, 2.9, 0.15, 1.9, gold, 0, 0.18, 0); box(g, 2.9, 0.15, 1.9, gold, 0, 1.25, 0);
  for (const x of [-1.3, 1.3]) box(g, 0.2, 1.3, 1.95, gold, x, 0.7, 0);
  const lid = new THREE.Group(); lid.position.set(0, 1.3, -0.9); g.add(lid);
  const half = add(lid, new THREE.CylinderGeometry(0.95, 0.95, 2.8, 20, 1, false, 0, Math.PI), pur, 0, 0, 0.9, { rot: [0, 0, Math.PI / 2] }); half.rotation.set(0, 0, Math.PI / 2); half.rotation.y = Math.PI / 2;
  for (const x of [-1.3, 1.3]) { const b = add(lid, new THREE.CylinderGeometry(0.98, 0.98, 0.2, 20, 1, false, 0, Math.PI), gold, x, 0, 0.9); b.rotation.set(0, 0, Math.PI / 2); b.rotation.y = Math.PI / 2; }
  const lock = box(g, 0.4, 0.5, 0.15, gold, 0, 1.1, 0.95); sph(g, 0.1, M(0x2a1a3a), 0, 1.1, 1.04);
  const glow = sprite(tx.glow, 7, 0, 1.4, 0, 0); g.add(glow);
  g.userData = { lid, glow, open: 0 }; return g;
}
function cardFace(tex) { return new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }); }

function finishZone(z, cx) {
  // convert local colliders to world
  const c = { circles: z.circles.map(a => ({ x: a.x + cx, z: a.z, r: a.r })), boxes: z.boxes.map(b => ({ minx: b.minx + cx, maxx: b.maxx + cx, minz: b.minz, maxz: b.maxz })) };
  const b = z.bounds; const B = { minx: b.minx + cx, maxx: b.maxx + cx, minz: b.minz, maxz: b.maxz };
  c.boxes.push({ minx: B.minx - 6, maxx: B.minx, minz: B.minz - 6, maxz: B.maxz + 6 }, { minx: B.maxx, maxx: B.maxx + 6, minz: B.minz - 6, maxz: B.maxz + 6 }, { minx: B.minx - 6, maxx: B.maxx + 6, minz: B.minz - 6, maxz: B.minz }, { minx: B.minx - 6, maxx: B.maxx + 6, minz: B.maxz, maxz: B.maxz + 6 });
  z.world = { colliders: c, bounds: B, spawn: [z.spawn[0] + cx, z.spawn[1]], exit: [z.exit[0] + cx, z.exit[1]] };
  z.interactables.forEach(i => { i.x += cx; });
  (z.pickups || []).forEach(i => { i.x += cx; });
  z.group.position.set(cx, 0, 0);
  return z;
}
function exitMark(g, x, z) {
  const m = marker(g, x, z, 2.2); setMarker(m, 'done'); m.userData.ring.scale.setScalar(1.15);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshStandardMaterial({ color: 0x7a3fa0, roughness: 0.9 })); mat.rotation.x = -Math.PI / 2; mat.position.set(x, 0.05, z); g.add(mat);
  return m;
}

// ================= LIBRARY INTERIOR =================
export function buildLibraryInterior() {
  const g = new THREE.Group(); const rg = rng(31);
  const z = { group: g, circles: [], boxes: [], interactables: [], pickups: [], anim: [], bounds: { minx: -11, maxx: 11, minz: -7.8, maxz: 7.6 }, spawn: [0, 3.6], exit: [0, 6.6] };
  const woodF = mapM(tx.woodD, [9, 6], { roughness: 0.65 }); wallFace(g, 28, 20, 0, 0, 0, woodF).rotation.x = -Math.PI / 2;
  g.children[0].position.set(0, 0.02, 0);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshStandardMaterial({ color: 0x7a3fa0, roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.04, -0.5); rug.receiveShadow = true; g.add(rug);
  const rug2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.9 })); rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, 0.045, -0.5); g.add(rug2);
  const rug3 = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 7.4), new THREE.MeshStandardMaterial({ color: 0x8a52b3, roughness: 0.95 })); rug3.rotation.x = -Math.PI / 2; rug3.position.set(0, 0.05, -0.5); g.add(rug3);
  const shelfM = mapM(tx.shelf, [4, 1.6], { roughness: 0.85 }); const woodT = M(0x4a2c18, { roughness: 0.7 });
  // back wall
  box(g, 25, 9, 0.8, M(0xead2bc), 0, 4.5, -9.0); wallFace(g, 23.6, 7.2, 0, 4.1, -8.55, shelfM);
  box(g, 25, 0.5, 1.2, woodT, 0, 8.4, -8.6); box(g, 25, 0.5, 1.2, goldM(), 0, 0.4, -8.5).scale.y = 0.3;
  // side walls
  for (const s of [-1, 1]) { box(g, 0.8, 9, 18.5, M(0xead2bc), s * 12.4, 4.5, 0); wallFace(g, 17, 7.2, s * 11.98, 4.1, 0, mapM(tx.shelf, [3, 1.6], { roughness: 0.85 }), -s * Math.PI / 2); box(g, 1.2, 0.5, 18.5, woodT, s * 12.0, 8.4, 0); }
  // columns + arches decor
  for (const s of [-1, 1]) for (const zz of [-6, 0, 6]) column(g, s * 10.2, zz, 6.0, 0.38);
  // chandeliers
  [[-6, 7, -2], [6, 7, -2], [0, 7, -5]].forEach(([x, y, zz]) => z.anim.push(chandelier(g, x, y, zz)));
  // arched window glow back
  for (const x of [-6.5, 6.5]) { const w = add(g, archGeo(2.4, 4.2, 0.1), new THREE.MeshStandardMaterial({ color: 0xffe6ae, emissive: 0xffe6ae, emissiveIntensity: 0.9 }), x, 2.6, -8.45); add(g, archGeo(3.0, 4.6, 0.14), goldM(), x, 2.5, -8.5); }
  // reading tables
  const table = (x, zz, ry) => { const t = new THREE.Group(); t.position.set(x, 0, zz); t.rotation.y = ry; g.add(t); box(t, 3.2, 0.2, 1.6, M(0x7a4a28, { roughness: 0.55 }), 0, 1.0, 0); for (const sx of [-1.4, 1.4]) for (const sz of [-0.6, 0.6]) box(t, 0.2, 1.0, 0.2, woodT, sx, 0.5, sz); openBook(t, -0.6, 1.12, 0, 0.5); bookStack(t, 0.9, 1.1, 0.1, 3, 0.3); };
  table(-8.2, 2.8, 0.2); z.boxes.push({ minx: -9.9, maxx: -6.5, minz: 1.8, maxz: 3.8 });
  table(8.2, 2.8, -0.2); z.boxes.push({ minx: 6.5, maxx: 9.9, minz: 1.8, maxz: 3.8 });
  bookStack(g, -10, 0, -6.6, 4, 0.2); bookStack(g, 10, 0, -6.6, 3, -0.3);
  // interactables: 5 manuscripts
  const spots = [[0, -1.5], [-7, -5.2], [7, -5.2], [-4.2, 1.2], [4.2, 1.2]];
  spots.forEach(([x, zz], i) => { lectern(g, x, zz); z.circles.push({ x, z: zz, r: 0.95 }); const m = marker(g, x, zz, 3.3); z.interactables.push({ id: 'lib' + (i + 1), kind: 'challenge', idx: i, x, z: zz, label: 'مخطوطة ' + 'اثنتان'.slice(0, 0) + ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'][i], marker: m }); });
  // letter pickups
  const letters = ['ب', 'ي', 'ا', 'ن']; const lp = [[-9, -3], [-2.5, 4.8], [4.5, -6.5], [9, 4.5]];
  letters.forEach((ch, i) => {
    const t = new THREE.Group(); t.position.set(lp[i][0], 1.6, lp[i][1]); t.userData.dyn = true; g.add(t);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: letterTex(ch), transparent: true, side: THREE.DoubleSide, toneMapped: false })); t.add(m);
    t.add(sprite(tx.glow, 3.2, 0, 0, 0, 0.75)); const r = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.9, 24), new THREE.MeshBasicMaterial({ color: 0xffd45e, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); r.rotation.x = -Math.PI / 2; r.position.y = -1.5; t.add(r);
    z.pickups.push({ id: ch, x: lp[i][0], z: lp[i][1], mesh: t, got: false });
  });
  z.exitMarker = exitMark(g, 0, 6.6);
  z.interactables.push({ id: 'exit', kind: 'exit', x: 0, z: 6.6, label: 'الخروج إلى المدينة', marker: z.exitMarker });
  mergeStatic(g);
  return finishZone(z, ZONES.library);
}

// ================= COURT INTERIOR =================
export function buildCourtInterior() {
  const g = new THREE.Group(); const rg = rng(41);
  const z = { group: g, circles: [], boxes: [], interactables: [], anim: [], bounds: { minx: -11.5, maxx: 11.5, minz: -7.6, maxz: 7.6 }, spawn: [0, 3.4], exit: [0, 6.6] };
  const tileA = new THREE.MeshStandardMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#f3e4d4' : '#d9c3e8'; x.fillRect(i * 32, j * 32, 32, 32); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2.2); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.4 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(28, 20), tileA); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.02; fl.receiveShadow = true; g.add(fl);
  const car = new THREE.Mesh(new THREE.PlaneGeometry(4, 15), new THREE.MeshStandardMaterial({ color: 0x7a3fa0, roughness: 0.95 })); car.rotation.x = -Math.PI / 2; car.position.set(0, 0.05, -0.6); g.add(car);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 15), new THREE.MeshStandardMaterial({ color: 0xf0bd45, roughness: 0.5, metalness: 0.5 })); b.rotation.x = -Math.PI / 2; b.position.set(s * 2.1, 0.055, -0.6); g.add(b); }
  const mm = marbleM([4, 2]);
  box(g, 25, 10, 0.8, M(0xefdcc8), 0, 5, -9.0); box(g, 25, 0.6, 1.2, goldM(), 0, 9.3, -8.6);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), new THREE.MeshStandardMaterial({ map: tx.lattice, roughness: 0.6 })); panel.position.set(0, 4.5, -8.55); panel.material.map.repeat.set(2, 1); g.add(panel);
  const em = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshStandardMaterial({ map: tx.emScale, transparent: true, emissive: 0xf0bd45, emissiveIntensity: 0.4 })); em.position.set(0, 5.4, -8.5); g.add(em);
  for (const s of [-1, 1]) { box(g, 0.8, 10, 19, M(0xefdcc8), s * 12.4, 5, 0); box(g, 1.2, 0.6, 19, goldM(), s * 12.0, 9.3, 0); for (const zz of [-5.5, -1.5, 2.5, 6.0]) { column(g, s * 11.2, zz, 7.6, 0.5); z.circles.push({ x: s * 11.2, z: zz, r: 0.7 }); } banner(g, tx.bnScale, s * 11.75, 7.2, -3.4, 1.4, 3.2, -s * Math.PI / 2).userData.keep = true; }
  // podium + big scale
  box(g, 7, 0.4, 3.4, M(0xd9bca8), 0, 0.2, -6.0); box(g, 5.6, 0.4, 2.6, M(0xe9d2c2), 0, 0.6, -6.0);
  box(g, 5, 1.4, 1.0, M(0x6b3f27, { map: tx.woodD }), 0, 1.5, -6.6); box(g, 5.2, 0.15, 1.2, goldM(), 0, 2.25, -6.6);
  const throne = box(g, 1.6, 1.8, 0.5, M(0x8a3a5c, { roughness: 0.7 }), 0, 2.3, -7.3); box(g, 1.9, 0.12, 0.7, goldM(), 0, 3.2, -7.3);
  z.boxes.push({ minx: -3.6, maxx: 3.6, minz: -8, maxz: -4.4 });
  const sc = new THREE.Group(); sc.position.set(0, 0.8, -3.2); g.add(sc); sc.userData.dyn = true;
  cyl(sc, 0.4, 0.6, 0.6, goldM(), 0, 0.3, 0); cyl(sc, 0.12, 0.12, 3.0, goldM(), 0, 2.0, 0);
  const beam = new THREE.Group(); beam.position.y = 3.4; sc.add(beam); beam.userData.dyn = true; box(beam, 4.0, 0.14, 0.14, goldM(), 0, 0, 0);
  for (const s of [-1, 1]) { const pan = new THREE.Group(); pan.position.set(s * 2.0, 0, 0); beam.add(pan); pan.userData.dyn = true; cyl(pan, 0.02, 0.02, 1.2, goldM(), s * 0.3, -0.6, 0).rotation.z = s * 0.4; cyl(pan, 0.02, 0.02, 1.2, goldM(), -s * 0.3, -0.6, 0).rotation.z = -s * 0.4; cyl(pan, 0.7, 0.2, 0.18, goldM(), 0, -1.3, 0); pan.userData.s = s; }
  z.circles.push({ x: 0, z: -3.2, r: 0.8 }); z.scale = { beam, pans: beam.children.filter(c => c.userData.s) };
  z.anim.push({ update: (t) => { beam.rotation.z = Math.sin(t * 0.8) * 0.12; beam.children.forEach(p => { if (p.userData.s) p.rotation.z = -beam.rotation.z; }); } });
  [[-5, 7.5, 0], [5, 7.5, 0], [0, 7.5, 2]].forEach(([x, y, zz]) => chandelier(g, x, y, zz, 1.0));
  // evidence stands
  const spots = [[-7.4, -2.6], [-8, 2.6], [7.4, -2.6], [8, 2.6], [0, 1.6]];
  spots.forEach(([x, zz], i) => {
    const st = new THREE.Group(); st.position.set(x, 0, zz); g.add(st);
    cyl(st, 0.55, 0.75, 0.3, M(0x5b2a80, { roughness: 0.6 }), 0, 0.15, 0); cyl(st, 0.3, 0.3, 1.3, M(0x6e3a95, { roughness: 0.5 }), 0, 0.9, 0); cyl(st, 0.55, 0.4, 0.15, goldM(), 0, 1.6, 0);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe6a0, emissiveIntensity: 0.5, side: THREE.DoubleSide })); card.position.y = 2.7; card.userData.keep = true; st.add(card);
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: tx.emScale, transparent: true, toneMapped: false })); cm.position.set(0, 0.2, 0.01); cm.userData.keep = true; card.add(cm);
    for (let k = 0; k < 3; k++) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(1.0 - k * 0.15, 0.06), new THREE.MeshBasicMaterial({ color: 0x6a3693 })); ln.position.set(0, -0.45 - k * 0.2, 0.01); ln.userData.keep = true; card.add(ln); }
    z.anim.push({ update: (t) => { card.position.y = 2.7 + Math.sin(t * 1.8 + i) * 0.12; card.rotation.y = Math.sin(t * 0.9 + i) * 0.35; } });
    z.circles.push({ x, z: zz, r: 0.8 }); const m = marker(g, x, zz, 4.2);
    z.interactables.push({ id: 'crt' + (i + 1), kind: 'challenge', idx: i, x, z: zz, label: 'بطاقة الخطأ ' + ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'][i], marker: m });
  });
  z.exitMarker = exitMark(g, 0, 6.6);
  z.interactables.push({ id: 'exit', kind: 'exit', x: 0, z: 6.6, label: 'الخروج إلى المدينة', marker: z.exitMarker });
  mergeStatic(g);
  return finishZone(z, ZONES.court);
}

// ================= GARDEN INTERIOR =================
export function buildGardenInterior() {
  const g = new THREE.Group(); const rg = rng(51);
  const z = { group: g, circles: [], boxes: [], interactables: [], anim: [], bounds: { minx: -13.5, maxx: 13.5, minz: -9.5, maxz: 8.3 }, spawn: [0, 4.2], exit: [0, 7.0], butterflies: [], sway: [] };
  const gt = tx.grass.clone(); gt.needsUpdate = true; gt.repeat.set(7, 5);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), new THREE.MeshStandardMaterial({ map: gt, roughness: 1, color: 0xf2fff0 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const pv = tx.pavers.clone(); pv.needsUpdate = true; pv.repeat.set(3, 3);
  const pl = new THREE.Mesh(new THREE.CircleGeometry(8.2, 48), new THREE.MeshStandardMaterial({ map: pv, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 })); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.03; pl.scale.set(1.5, 1, 1); pl.receiveShadow = true; g.add(pl);
  // hedge walls
  const hm = M(0x4f9a3a, { roughness: 0.95 }); const hm2 = M(0x5fae45, { roughness: 0.95 });
  const hedge = (x, zz, w, d) => { box(g, w, 3.2, d, hm, x, 1.6, zz); for (let i = 0; i < w / 1.4; i++) sph(g, 1.0, i % 2 ? hm : hm2, x - w / 2 + i * 1.4 + 0.5, 3.3, zz + (rg() - 0.5) * 0.3, { w: 8, h: 6 }); for (let i = 0; i < w / 3; i++) sph(g, 0.22, M(i % 2 ? 0xc58be8 : 0xf5b6d8), x - w / 2 + i * 3 + 1, 3.5, zz + d / 2 + 0.2, { w: 6, h: 5, cast: false }); };
  hedge(0, -10.2, 30, 1.6);
  for (const s of [-1, 1]) { const w = 20; box(g, 1.6, 3.2, w, hm, s * 14.6, 1.6, -0.5); for (let i = 0; i < w / 1.4; i++) sph(g, 1.0, i % 2 ? hm : hm2, s * 14.6, 3.3, -0.5 - w / 2 + i * 1.4, { w: 8, h: 6 }); }
  // pergola arches along back
  const wm = [M(0xa86ad8), M(0xc59be8), M(0x8a54be), M(0xd8b9f3)];
  for (const x of [-9, 0, 9]) {
    const arch = new THREE.Group(); arch.position.set(x, 0, -8.2); g.add(arch);
    for (const s of [-1, 1]) column(arch, s * 2.4, 0, 4.4, 0.32);
    add(arch, new THREE.TorusGeometry(2.4, 0.2, 8, 24, Math.PI), M(0xe8d0f5), 0, 4.4, 0); add(arch, new THREE.TorusGeometry(2.4, 0.08, 6, 24, Math.PI), goldM(), 0, 4.4, 0.18);
    const wg = new THREE.Group(); wg.userData.dyn = true; wg.userData.sway = { amp: 0.05, seed: rg() * 6 }; wg.position.y = 4.4; arch.add(wg);
    for (let k = 0; k < 18; k++) { const th = Math.PI * (k + 0.5) / 18; const xx = Math.cos(th) * 2.4, yy = Math.sin(th) * 2.4; const len = 1.2 + rg() * 1.3; for (let j = 0; j < 5; j++) sph(wg, 0.28 - j * 0.04, wm[(k + j) % 4], xx + (rg() - 0.5) * 0.15, yy - 0.3 - j * (len / 5), (rg() - 0.5) * 0.3, { w: 7, h: 5, cast: false }); }
    mergeStatic(wg); z.sway.push(wg); z.circles.push({ x: x - 2.4, z: -8.2, r: 0.6 }, { x: x + 2.4, z: -8.2, r: 0.6 });
  }
  // central small fountain
  const stone = M(0xe9d6c8, { roughness: 0.7 }); const fg = new THREE.Group(); fg.position.set(0, 0, -1); g.add(fg);
  add(fg, new THREE.LatheGeometry([[0, 0.1], [2.5, 0.1], [2.7, 0.2], [2.75, 0.8], [2.45, 0.85], [2.3, 0.7], [0, 0.6]].map(p => new THREE.Vector2(p[0], p[1])), 32), stone, 0, 0, 0);
  const rt = tx.ripple.clone(); rt.needsUpdate = true; const w1 = new THREE.Mesh(new THREE.CircleGeometry(2.3, 32), new THREE.MeshStandardMaterial({ map: rt, color: 0xbdf3f7, roughness: 0.15, emissive: 0x3ab7c7, emissiveIntensity: 0.2, transparent: true, opacity: 0.9 })); w1.rotation.x = -Math.PI / 2; w1.position.y = 0.66; w1.userData.keep = true; fg.add(w1);
  cyl(fg, 0.3, 0.45, 1.3, stone, 0, 0.8, 0); add(fg, new THREE.LatheGeometry([[0, 0], [0.8, 0.05], [1.2, 0.4], [1.0, 0.45], [0.7, 0.2], [0, 0.2]].map(p => new THREE.Vector2(p[0], p[1])), 24), stone, 0, 1.5, 0); sph(fg, 0.18, goldM(), 0, 2.2, 0);
  const NP = 70; const pg = new THREE.BufferGeometry(); const pp = new Float32Array(NP * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const inf = []; for (let i = 0; i < NP; i++) inf.push({ a: rg() * 6.28, u: rg() });
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: tx.glowW, color: 0xd8fbff, size: 0.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; fg.add(pts);
  z.anim.push({ update: (t, dt) => { rt.offset.x = (t * 0.03) % 1; for (let i = 0; i < NP; i++) { const p = inf[i]; p.u += dt * 0.7; if (p.u > 1) { p.u -= 1; p.a = Math.random() * 6.28; } const u = p.u, r = 0.2 + 1.2 * u; pp[i * 3] = Math.cos(p.a) * r; pp[i * 3 + 1] = 2.2 + 1.0 * 4 * u * (1 - u) - 1.2 * u; pp[i * 3 + 2] = Math.sin(p.a) * r; } pg.attributes.position.needsUpdate = true; } });
  z.circles.push({ x: 0, z: -1, r: 2.9 });
  // flower beds
  const fcols = [0xc58be8, 0xe9a3d1, 0xfff0f6, 0xb39ae8, 0xf5b6d8, 0xffe08a];
  const bedG = new THREE.Group(); g.add(bedG);
  const bed = (cx, cz, rx, rz) => { box(bedG, rx * 2, 0.35, rz * 2, M(0xd9bca8), cx, 0.18, cz); box(bedG, rx * 2 - 0.4, 0.4, rz * 2 - 0.4, M(0x6a4a32, { roughness: 1 }), cx, 0.2, cz); for (let i = 0; i < 26; i++) sph(bedG, 0.22 + rg() * 0.12, M(fcols[Math.floor(rg() * 6)], { roughness: 0.6 }), cx + (rg() - 0.5) * (rx * 2 - 0.8), 0.55 + rg() * 0.15, cz + (rg() - 0.5) * (rz * 2 - 0.8), { w: 6, h: 5, cast: false }); for (let i = 0; i < 4; i++) sph(bedG, 0.5, M(0x5ea63f, { roughness: 0.9 }), cx + (rg() - 0.5) * (rx * 2 - 1), 0.5, cz + (rg() - 0.5) * (rz * 2 - 1), { w: 7, h: 5 }); z.boxes.push({ minx: cx - rx, maxx: cx + rx, minz: cz - rz, maxz: cz + rz }); };
  bed(-10.5, -5.6, 2.2, 1.2); bed(10.5, -5.6, 2.2, 1.2); bed(-11, 5.2, 1.6, 2.2); bed(11, 5.2, 1.6, 2.2);
  // trees in corners
  const tree = (x, zz, col) => { cyl(g, 0.3, 0.45, 3, M(0x7a5236), x, 1.5, zz); for (const [dx, dy, dz, r] of [[0, 4, 0, 1.9], [1.3, 3.4, 0.4, 1.4], [-1.2, 3.5, -0.3, 1.5], [0.3, 5, 0.2, 1.3]]) sph(g, r, M(col, { roughness: 0.85 }), x + dx, dy, zz + dz, { w: 12, h: 9 }); z.circles.push({ x, z: zz, r: 0.9 }); };
  tree(-12, -8, 0xf2a5c8); tree(12, -8, 0xc9a2ee); tree(-12.3, 1.8, 0x6fae45); tree(12.3, 1.8, 0x6fae45);
  // benches
  const bench = (x, zz, ry) => { const b = new THREE.Group(); b.position.set(x, 0, zz); b.rotation.y = ry; g.add(b); const w = M(0xb8803f, { roughness: 0.6 }), dk = M(0x3a2a2a, { metalness: 0.6, roughness: 0.4 }); box(b, 2.6, 0.12, 0.5, w, 0, 0.55, 0); box(b, 2.6, 0.7, 0.1, w, 0, 1.0, -0.3).rotation.x = -0.15; for (const s of [-1, 1]) { box(b, 0.1, 0.55, 0.6, dk, s * 1.2, 0.3, 0); box(b, 0.1, 1.1, 0.1, dk, s * 1.2, 0.8, -0.32); } };
  bench(-5.5, 5.3, 0.15); bench(5.5, 5.3, -0.15); z.boxes.push({ minx: -6.9, maxx: -4.1, minz: 4.8, maxz: 5.9 }, { minx: 4.1, maxx: 6.9, minz: 4.8, maxz: 5.9 });
  // interactable props
  // 1: glowing butterfly (big)
  const bf = new THREE.Group(); bf.position.set(-8.5, 2.0, -2.5); g.add(bf); const wingG = new THREE.PlaneGeometry(1.1, 0.8); wingG.translate(0.55, 0, 0); const bm = new THREE.MeshBasicMaterial({ color: 0xff9ad2, side: THREE.DoubleSide, transparent: true, opacity: 0.95, toneMapped: false });
  const hl = new THREE.Group(), hr = new THREE.Group(); const wl = new THREE.Mesh(wingG, bm), wr = new THREE.Mesh(wingG, bm); wr.scale.x = -1; wl.rotation.x = wr.rotation.x = -Math.PI / 2; hl.add(wl); hr.add(wr); bf.add(hl, hr, sprite(tx.glowP, 4, 0, 0, 0, 0.8)); bf.userData.keep = true;
  z.anim.push({ update: (t) => { const f = Math.sin(t * 9) * 0.8; hl.rotation.z = f; hr.rotation.z = -f; bf.position.y = 2.0 + Math.sin(t * 1.7) * 0.3; bf.position.x = -8.5 + Math.sin(t * 0.6) * 0.6; } });
  z.circles.push({ x: -8.5, z: -2.5, r: 0.7 }); const m1 = marker(g, -8.5, -2.5, 3.6);
  // 2: wishing well stone
  const well = new THREE.Group(); well.position.set(8.8, 0, -2.6); g.add(well); cyl(well, 0.9, 1.0, 0.9, stone, 0, 0.45, 0); add(well, new THREE.TorusGeometry(0.9, 0.12, 8, 24), goldM(), 0, 0.95, 0, { rot: [Math.PI / 2, 0, 0] }); sph(well, 0.5, glowM(0x7fe8e8, 0.8), 0, 1.7, 0, { cast: false }); well.add(sprite(tx.glowT, 3.4, 0, 1.7, 0, 0.7)); z.circles.push({ x: 8.8, z: -2.6, r: 1.1 }); const m2 = marker(g, 8.8, -2.6, 3.0);
  // 3: armillary sphere
  const ar = new THREE.Group(); ar.position.set(0, 0, 3.4); g.add(ar); cyl(ar, 0.35, 0.55, 1.0, stone, 0, 0.5, 0); const rg3 = new THREE.Group(); rg3.position.y = 2.0; rg3.userData.dyn = true; ar.add(rg3); for (let k = 0; k < 3; k++) add(rg3, new THREE.TorusGeometry(0.9, 0.05, 6, 28), goldM(), 0, 0, 0, { rot: [k * 1.05, k * 0.8, 0] }); sph(rg3, 0.26, glowM(0xffd45e, 1.0), 0, 0, 0);
  z.anim.push({ update: (t, dt) => { rg3.rotation.y += dt * 0.6; } }); z.circles.push({ x: 0, z: 3.4, r: 0.7 }); const m3 = marker(g, 0, 3.4, 3.6);
  // 4: bench book
  const lec = lectern(g, -9.4, 2.2, 0.4); z.circles.push({ x: -9.4, z: 2.2, r: 0.9 }); const m4 = marker(g, -9.4, 2.2, 3.3);
  // 5: blossom bush with lantern
  const bl = new THREE.Group(); bl.position.set(9.4, 0, 2.6); g.add(bl); for (const [dx, dy, dz, r] of [[0, 1.0, 0, 1.2], [0.8, 0.8, 0.4, 0.9], [-0.7, 0.8, -0.3, 0.9]]) sph(bl, r, M(0xf2a5c8, { roughness: 0.85 }), dx, dy, dz, { w: 10, h: 8 }); bl.add(sprite(tx.glowP, 3.6, 0, 1.4, 0, 0.55)); z.circles.push({ x: 9.4, z: 2.6, r: 1.2 }); const m5 = marker(g, 9.4, 2.6, 3.4);
  const ms = [m1, m2, m3, m4, m5]; const pos = [[-8.5, -2.5], [8.8, -2.6], [0, 3.4], [-9.4, 2.2], [9.4, 2.6]]; const names = ['الفراشة المتوهجة', 'بئر الأمنيات', 'الكرة الفلكية', 'كتاب الحديقة', 'شجيرة الأزهار'];
  ms.forEach((m, i) => z.interactables.push({ id: 'gar' + (i + 1), kind: 'challenge', idx: i, x: pos[i][0], z: pos[i][1], label: names[i], marker: m }));
  z.exitMarker = exitMark(g, 0, 7.0);
  z.interactables.push({ id: 'exit', kind: 'exit', x: 0, z: 7.0, label: 'الخروج إلى المدينة', marker: z.exitMarker });
  // roaming butterflies
  const bcols = [0xff9ac8, 0xffe27a, 0xb9a2ff, 0xffffff, 0x8be0ee]; const wg2 = new THREE.PlaneGeometry(0.42, 0.3); wg2.translate(0.21, 0, 0);
  for (let i = 0; i < 14; i++) { const b = new THREE.Group(); b.userData.dyn = true; const mt = new THREE.MeshBasicMaterial({ color: bcols[i % 5], side: THREE.DoubleSide, toneMapped: false }); const l = new THREE.Mesh(wg2, mt), r = new THREE.Mesh(wg2, mt); r.scale.x = -1; l.rotation.x = r.rotation.x = -Math.PI / 2; const a = new THREE.Group(), c = new THREE.Group(); a.add(l); c.add(r); b.add(a, c); g.add(b); const inf = { ph: rg() * 6, cx: (rg() - 0.5) * 18, cz: (rg() - 0.5) * 12, ra: 2 + rg() * 5, sp: 0.3 + rg() * 0.3, h: 1.5 + rg() * 2 }; z.anim.push({ update: (t) => { const q = t * inf.sp + inf.ph; b.position.set(inf.cx + Math.cos(q) * inf.ra, inf.h + Math.sin(q * 2.7) * 0.5, inf.cz + Math.sin(q * 1.3) * inf.ra * 0.7); b.rotation.y = Math.atan2(-Math.sin(q), Math.cos(q * 1.3)); const f = Math.sin(t * 14 + inf.ph) * 0.9; a.rotation.z = f; c.rotation.z = -f; } }); }
  mergeStatic(g);
  return finishZone(z, ZONES.garden);
}

// ================= PALACE INTERIOR =================
export function buildPalaceInterior() {
  const g = new THREE.Group(); const rg = rng(61);
  const z = { group: g, circles: [], boxes: [], interactables: [], anim: [], bounds: { minx: -11.5, maxx: 11.5, minz: -8.4, maxz: 7.6 }, spawn: [0, 3.6], exit: [0, 6.6] };
  const tile = new THREE.MeshStandardMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f1e2d2'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#ead7c4' : '#f6e9dc'; x.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); x.strokeStyle = '#d9b9a0'; x.strokeRect(i * 64 + 3, j * 64 + 3, 58, 58); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 5); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.35 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), tile); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.02; fl.receiveShadow = true; g.add(fl);
  const car = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 16), new THREE.MeshStandardMaterial({ color: 0x7a3fa0, roughness: 0.95 })); car.rotation.x = -Math.PI / 2; car.position.set(0, 0.05, -0.6); g.add(car);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 16), new THREE.MeshStandardMaterial({ color: 0xf0bd45, roughness: 0.4, metalness: 0.6 })); b.rotation.x = -Math.PI / 2; b.position.set(s * 2.3, 0.055, -0.6); g.add(b); }
  const wall = M(0xf0dfce, { roughness: 0.8 });
  box(g, 25, 11, 0.8, wall, 0, 5.5, -9.6); box(g, 25, 0.6, 1.3, goldM(), 0, 10.2, -9.1);
  // grand arched window with light
  const win = add(g, archGeo(7, 8.5, 0.2), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffe9a8, emissiveIntensity: 1.2 }), 0, 1.0, -9.1); add(g, archGeo(8, 9.2, 0.25), goldM(), 0, 0.9, -9.15);
  const beam = sprite(tx.glow, 22, 0, 5.5, -8.4, 0.5); g.add(beam);
  for (const s of [-1, 1]) { box(g, 0.8, 11, 20, wall, s * 12.4, 5.5, 0); box(g, 1.3, 0.6, 20, goldM(), s * 12.0, 10.2, 0); for (const zz of [-6, -2, 2, 6]) { column(g, s * 10.8, zz, 8.4, 0.5); z.circles.push({ x: s * 10.8, z: zz, r: 0.7 }); } banner(g, tx.bnCastle, s * 11.6, 9.5, -4, 1.5, 3.8, -s * Math.PI / 2).userData.keep = true; }
  // dais + chest
  box(g, 8, 0.4, 4, M(0xd9bca8), 0, 0.2, -7.0); box(g, 6.4, 0.4, 3.2, M(0xe9d2c2), 0, 0.6, -7.0); box(g, 4.8, 0.4, 2.4, M(0xf1e1d3), 0, 1.0, -7.0);
  const ch = chest(); ch.position.set(0, 1.2, -7.0); g.add(ch); ch.userData.dyn = true; z.chest = ch;
  z.boxes.push({ minx: -4.3, maxx: 4.3, minz: -9, maxz: -5.0 });
  const cm = marker(g, 0, -4.6, 4.2);
  z.interactables.push({ id: 'chest', kind: 'chest', x: 0, z: -4.6, label: 'صندوق الكنز', marker: cm });
  [[-5, 8, -1], [5, 8, -1], [0, 8, 3]].forEach(([x, y, zz]) => chandelier(g, x, y, zz, 1.2));
  // tech terminals
  const spots = [[-7.2, -3.4], [-7.6, 2.4], [7.2, -3.4], [7.6, 2.4], [0, 2.8]];
  const crystalCols = [0x7fe8e8, 0xc59be8, 0xffd45e, 0xff9ad2, 0x9bf0b0];
  spots.forEach(([x, zz], i) => {
    const st = new THREE.Group(); st.position.set(x, 0, zz); g.add(st);
    cyl(st, 0.6, 0.8, 0.3, M(0x5b2a80, { roughness: 0.5 }), 0, 0.15, 0); cyl(st, 0.3, 0.38, 1.3, M(0x6e3a95, { roughness: 0.4 }), 0, 0.95, 0); cyl(st, 0.55, 0.4, 0.15, goldM(), 0, 1.65, 0);
    const cr = new THREE.Group(); cr.position.y = 2.7; cr.userData.keep = true; st.add(cr); const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshStandardMaterial({ color: crystalCols[i], emissive: crystalCols[i], emissiveIntensity: 1.1, roughness: 0.15, transparent: true, opacity: 0.92 })); oct.scale.y = 1.4; oct.userData.keep = true; cr.add(oct); cr.add(sprite(tx.glow, 3.4, 0, 0, 0, 0.6));
    z.anim.push({ update: (t) => { cr.rotation.y = t * 0.9 + i; cr.position.y = 2.7 + Math.sin(t * 1.6 + i) * 0.14; } });
    z.circles.push({ x, z: zz, r: 0.85 }); const m = marker(g, x, zz, 4.2);
    z.interactables.push({ id: 'pal' + (i + 1), kind: 'challenge', idx: i, x, z: zz, label: 'بلّورة المستقبل ' + ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة'][i], marker: m });
  });
  z.exitMarker = exitMark(g, 0, 6.6);
  z.interactables.push({ id: 'exit', kind: 'exit', x: 0, z: 6.6, label: 'الخروج إلى المدينة', marker: z.exitMarker });
  mergeStatic(g);
  z.chestUpdate = (t, dt) => { const d = ch.userData; if (d.opening) { d.open = Math.min(1, d.open + dt * 0.8); d.lid.rotation.x = -d.open * 1.9; d.glow.material.opacity = d.open * 0.95; } };
  return finishZone(z, ZONES.palace);
}

import * as THREE from 'three';
import { C, tx, M, goldM, glowM, marbleM, roofM, mapM, add, box, cyl, sph, sprite, column, archGeo, wallWithArch, gableRoof, gableFront, dome, banner, lantern, bookStack, openBook, mergeStatic, rng } from './gfx.js';

const PURPLE = () => M(C.purple, { roughness: 0.6 });
const stoneM = () => M(C.stone, { roughness: 0.85 });
const stoneD = () => M(0xd9bca8, { roughness: 0.9 });

function steps(g, w, n, z0, h = 0.2, dz = 0.55, m = stoneM()) {
  for (let i = 0; i < n; i++) box(g, w - i * 0.3, h, dz, m, 0, h * (n - i) - h / 2 + 0.0, z0 + i * dz);
}
function archWindow(g, x, y, z, w, h, glow = 0xffd9a0, ry = 0) {
  const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; g.add(gr);
  const fr = add(gr, archGeo(w + 0.5, h + 0.25, 0.15), goldM(), 0, 0, 0); fr.position.x = 0; fr.geometry.translate(0, 0, 0);
  const gl = add(gr, archGeo(w, h, 0.12), new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 0.9, roughness: 0.4 }), 0, 0, 0.05);
  box(gr, 0.06, h * 0.78, 0.06, goldM(), 0, 0.05, 0.12); box(gr, w * 0.8, 0.06, 0.06, goldM(), 0, h * 0.5, 0.12);
  return gr;
}

// ============================ LIBRARY ============================
export function buildLibrary() {
  const g = new THREE.Group(); const mmBox = marbleM([3, 1]), mmExt = marbleM([0.22, 0.22]); const gold = goldM();
  const H = 5.4, Y0 = 0.5;
  box(g, 18.4, 0.5, 12.4, stoneD(), 0, 0.25, 0.6); box(g, 17.4, 0.2, 11.4, stoneM(), 0, 0.6, 0.6);
  steps(g, 7, 3, 6.2, 0.2, 0.55);
  // walls
  box(g, 16, H, 0.6, mmBox, 0, Y0 + H / 2, -4.7); box(g, 0.6, H, 9.4, mmBox, -7.7, Y0 + H / 2, 0); box(g, 0.6, H, 9.4, mmBox, 7.7, Y0 + H / 2, 0);
  wallWithArch(g, 16, H, 0.6, 5.2, 4.4, mmExt, 0, Y0, 4.7);
  box(g, 15, 0.1, 9.2, M(0x6b3f27, { map: tx.wood }), 0, Y0 + 0.05, 0);
  // interior books + warm light
  const shelfM = mapM(tx.shelf, [3, 1], { roughness: 0.8, emissive: 0x3a1f08, emissiveIntensity: 0.45 });
  box(g, 14.4, 4.6, 0.3, shelfM, 0, Y0 + 2.4, -4.2); box(g, 0.3, 4.6, 8.4, mapM(tx.shelf, [2, 1], { roughness: 0.8, emissive: 0x3a1f08, emissiveIntensity: 0.4 }), -7.2, Y0 + 2.4, 0); box(g, 0.3, 4.6, 8.4, mapM(tx.shelf, [2, 1], { roughness: 0.8, emissive: 0x3a1f08, emissiveIntensity: 0.4 }), 7.2, Y0 + 2.4, 0);
  box(g, 15.6, 0.3, 9.4, M(0xe9d3bd), 0, Y0 + H + 0.1, 0);
  box(g, 5.4, 0.04, 6, M(0x7a3fa0, { roughness: 0.9 }), 0, Y0 + 0.13, 0.5);
  const glow = sprite(tx.glow, 12, 0, Y0 + 2.6, 3.5, 0.55); glow.userData.keep = true; g.add(glow);
  // arch frame (gold outline)
  const af = add(g, archGeo(5.9, 4.8, 0.3), gold, 0, Y0 - 0.02, 5.0); af.scale.set(1, 1, 1);
  // side windows
  for (const s of [-1, 1]) { archWindow(g, s * 5.9, Y0 + 0.9, 5.05, 1.8, 3.2); archWindow(g, s * 5.9 + s * 0.0, Y0 + 0.9, -5.05, 1.8, 3.2, 0xffd9a0, Math.PI); }
  // columns + entablature
  for (const x of [-7.4, -3.7, 3.7, 7.4]) column(g, x, 6.0, H - 0.3, 0.38, { y: Y0 });
  box(g, 17.4, 0.7, 1.7, marbleM([4, 1]), 0, Y0 + H - 0.0, 5.8); box(g, 17.6, 0.18, 1.8, gold, 0, Y0 + H - 0.35, 5.8);
  gableFront(g, 17.4, 2.7, 1.2, marbleM([0.2, 0.2]), 0, Y0 + H + 0.35, 5.8);
  gableFront(g, 15.2, 2.2, 0.4, PURPLE(), 0, Y0 + H + 0.55, 6.45);
  const em = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshStandardMaterial({ map: tx.emBook, transparent: true, emissive: 0xf0bd45, emissiveIntensity: 0.25 }));
  em.position.set(0, Y0 + H + 1.25, 6.68); g.add(em);
  gableRoof(g, 16, 11.6, 3.2, 0.9, roofM([6, 4]), 0, Y0 + H + 0.45, 0.2);
  gableFront(g, 16, 3.0, 0.5, marbleM([0.2, 0.2]), 0, Y0 + H + 0.35, -5.2);
  // chimney-like gold finial on ridge
  sph(g, 0.3, gold, 0, Y0 + H + 3.9, 5.5);
  // banners
  const bn = []; for (const x of [-5.55, 5.55]) bn.push(banner(g, tx.bnBook, x, Y0 + H - 0.55, 6.25, 1.5, 3.3));
  // lanterns
  for (const x of [-9.0, 9.0]) lantern(g, x, 6.9, 2.6);
  // props: lectern + big open book (left), stack + quill (right)
  const lec = new THREE.Group(); lec.position.set(-6.5, 0, 9.0); g.add(lec);
  const wood = M(0x7a4a28, { roughness: 0.6 }); cyl(lec, 0.5, 0.7, 0.3, wood, 0, 0.15, 0); cyl(lec, 0.14, 0.14, 1.1, wood, 0, 0.8, 0); box(lec, 2.2, 0.12, 1.3, wood, 0, 1.5, 0).rotation.x = -0.35;
  const ob = openBook(lec, 0, 1.62, 0.02, 0.85); ob.rotation.x = -0.35;
  bookStack(g, 5.3, 0.0, 8.8, 3, 0.4); bookStack(g, 6.4, 0.0, 9.4, 2, -0.3).position.y = 0;
  cyl(g, 0.22, 0.28, 0.4, M(0x4a2a6a, { roughness: 0.3 }), 4.2, 0.2, 9.5);
  const q = add(g, new THREE.ConeGeometry(0.1, 1.5, 6), M(0xfff5e6), 4.3, 0.95, 9.5, { rot: [0.2, 0, -0.4] });
  // bushes & flowers at base
  g.userData.bn = bn;
  return { group: g, collider: { minx: -8.6, maxx: 8.6, minz: -5.8, maxz: 5.9 }, doorLocal: [0, 8.5], height: 10.5, extentLocal: { x: 9.5, z: 6.5 } };
}

// ============================ COURTHOUSE ============================
export function buildCourt() {
  const g = new THREE.Group(); const gold = goldM(); const mmBox = marbleM([3, 1]), mmExt = marbleM([0.22, 0.22]);
  const H = 5.0, Y0 = 0.5;
  box(g, 15.4, 0.5, 11.6, stoneD(), 0, 0.25, 0.8); box(g, 14.6, 0.2, 10.8, stoneM(), 0, 0.6, 0.8);
  steps(g, 7.5, 3, 6.0, 0.2, 0.55);
  box(g, 13, H, 0.6, mmBox, 0, Y0 + H / 2, -4.4); box(g, 0.6, H, 8.8, mmBox, -6.5, Y0 + H / 2, 0); box(g, 0.6, H, 8.8, mmBox, 6.5, Y0 + H / 2, 0);
  wallWithArch(g, 13, H, 0.6, 4.2, 4.0, mmExt, 0, Y0, 4.4);
  box(g, 12.5, 0.1, 8.8, marbleM([3, 3]), 0, Y0 + 0.05, 0);
  box(g, 12.8, 0.3, 8.8, M(0xe9d3bd), 0, Y0 + H + 0.1, 0);
  // interior: purple doors recessed with gold lattice
  const door = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 3.9), new THREE.MeshStandardMaterial({ map: tx.lattice, roughness: 0.5, metalness: 0.2 })); door.position.set(0, Y0 + 1.95, 3.9); g.add(door);
  const dt = new THREE.Mesh(new THREE.CircleGeometry(2.0, 24, 0, Math.PI), new THREE.MeshStandardMaterial({ map: tx.lattice, roughness: 0.5, metalness: 0.2 })); dt.position.set(0, Y0 + 3.9, 3.9); g.add(dt);
  const glow = sprite(tx.glow, 8, 0, Y0 + 2.2, 4.6, 0.35); glow.userData.keep = true; g.add(glow);
  add(g, archGeo(4.8, 4.2, 0.3), gold, 0, Y0 - 0.02, 4.7);
  // columns
  for (const x of [-6.0, -3.6, 3.6, 6.0]) column(g, x, 5.6, H - 0.3, 0.38, { y: Y0 });
  box(g, 14.4, 0.7, 1.7, marbleM([4, 1]), 0, Y0 + H, 5.4); box(g, 14.6, 0.18, 1.8, gold, 0, Y0 + H - 0.35, 5.4);
  gableFront(g, 14.4, 2.5, 1.2, marbleM([0.2, 0.2]), 0, Y0 + H + 0.35, 5.4);
  gableFront(g, 12.4, 2.0, 0.4, PURPLE(), 0, Y0 + H + 0.55, 6.05);
  const em = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshStandardMaterial({ map: tx.emScale, transparent: true, emissive: 0xf0bd45, emissiveIntensity: 0.3 }));
  em.position.set(0, Y0 + H + 1.1, 6.28); g.add(em);
  gableRoof(g, 13.2, 10.8, 2.9, 0.9, roofM([6, 4]), 0, Y0 + H + 0.45, 0.2);
  gableFront(g, 13.2, 2.7, 0.5, marbleM([0.2, 0.2]), 0, Y0 + H + 0.35, -4.9);
  sph(g, 0.3, gold, 0, Y0 + H + 3.55, 5.2);
  // windows on facade
  for (const s of [-1, 1]) { archWindow(g, s * 4.8, Y0 + 0.9, 4.75, 1.5, 3.0, 0xe6c9ff); }
  const bn = []; for (const x of [-4.8, 4.8]) bn.push(banner(g, tx.bnScale, x, Y0 + H - 0.55, 6.0, 1.4, 3.0));
  for (const x of [-8.2, 8.2]) lantern(g, x, 6.6, 2.6);
  // gold scale statue in front (left of steps)
  const sc = new THREE.Group(); sc.position.set(-5.2, 0, 8.4); g.add(sc);
  cyl(sc, 0.5, 0.7, 0.5, stoneM(), 0, 0.25, 0); cyl(sc, 0.1, 0.1, 1.9, gold, 0, 1.4, 0); box(sc, 1.9, 0.08, 0.08, gold, 0, 2.3, 0);
  for (const s of [-1, 1]) { cyl(sc, 0.02, 0.02, 0.6, gold, s * 0.95, 2.0, 0); cyl(sc, 0.36, 0.1, 0.12, gold, s * 0.95, 1.68, 0); }
  // inkwell stand right
  const pod = new THREE.Group(); pod.position.set(5.3, 0, 8.6); g.add(pod);
  box(pod, 1.4, 1.0, 1.0, M(0x6b3f27, { map: tx.woodD }), 0, 0.5, 0); box(pod, 1.6, 0.1, 1.2, gold, 0, 1.05, 0);
  cyl(pod, 0.2, 0.26, 0.4, M(0x4a2a6a, { roughness: 0.3 }), 0.3, 1.3, 0); add(pod, new THREE.ConeGeometry(0.08, 1.2, 6), M(0xfff5e6), 0.4, 1.85, 0, { rot: [0.2, 0, -0.4] });
  return { group: g, collider: { minx: -7.1, maxx: 7.1, minz: -5.0, maxz: 5.0 }, doorLocal: [0, 8.0], height: 9.5, bn };
}

// ============================ GARDEN PERGOLA ============================
export function buildGarden(rg) {
  const g = new THREE.Group(); const gold = goldM(); const R = 6.2;
  cyl(g, 9.6, 9.8, 0.3, stoneD(), 0, 0.15, 0, { seg: 40 }); cyl(g, 8.6, 8.8, 0.35, stoneM(), 0, 0.42, 0, { seg: 40 }); cyl(g, 7.8, 7.9, 0.25, mapM(tx.pavers, [3, 3]), 0, 0.72, 0, { seg: 40 });
  // star mosaic
  const mos = new THREE.Mesh(new THREE.CircleGeometry(3.2, 8), new THREE.MeshStandardMaterial({ color: 0x9a6cc4, roughness: 0.7 })); mos.rotation.x = -Math.PI / 2; mos.position.y = 0.86; mos.receiveShadow = true; g.add(mos);
  const mos2 = new THREE.Mesh(new THREE.CircleGeometry(2.4, 8), new THREE.MeshStandardMaterial({ color: 0xf0d9a0, roughness: 0.7 })); mos2.rotation.set(-Math.PI / 2, 0, Math.PI / 8); mos2.position.y = 0.87; g.add(mos2);
  const N = 6; const cols = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; const x = Math.cos(a) * R, z = Math.sin(a) * R; column(g, x, z, 4.6, 0.38, { y: 0.85 }); cols.push([x, z]); }
  const wisM = [M(0xa86ad8, { roughness: 0.7 }), M(0xc59be8, { roughness: 0.7 }), M(0x8a54be, { roughness: 0.7 }), M(0xd8b9f3, { roughness: 0.7 })];
  const sway = [];
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2; const am = (a0 + a1) / 2;
    const cx = Math.cos(am) * R * Math.cos(Math.PI / N), cz = Math.sin(am) * R * Math.cos(Math.PI / N); const rad = R * Math.sin(Math.PI / N);
    const arch = new THREE.Group(); arch.position.set(cx, 5.4, cz); arch.rotation.y = -am + Math.PI / 2; g.add(arch);
    add(arch, new THREE.TorusGeometry(rad, 0.2, 8, 24, Math.PI), M(0xe8d0f5, { roughness: 0.6 }), 0, 0, 0);
    add(arch, new THREE.TorusGeometry(rad, 0.08, 6, 24, Math.PI), gold, 0, 0, 0.18);
    // wisteria
    const wg = new THREE.Group(); wg.userData.dyn = true; wg.userData.sway = { amp: 0.05 + rg() * 0.03, seed: rg() * 6 }; arch.add(wg);
    for (let k = 0; k < 16; k++) {
      const th = Math.PI * (k + 0.5) / 16; const x = Math.cos(th) * rad, y = Math.sin(th) * rad; const len = 1.2 + rg() * 1.6;
      for (let j = 0; j < 5; j++) sph(wg, 0.3 - j * 0.04, wisM[(k + j) % 4], x + (rg() - 0.5) * 0.15, y - 0.3 - j * (len / 5), (rg() - 0.5) * 0.3, { w: 7, h: 5, cast: false });
    }
    mergeStatic(wg); sway.push(wg);
  }
  for (let i = 0; i < N; i++) { // leaves on columns
    const [x, z] = cols[i]; for (let j = 0; j < 5; j++) sph(g, 0.3, M(0x5ea23c, { roughness: 0.85 }), x + (rg() - 0.5) * 0.5, 1.4 + j * 0.7, z + (rg() - 0.5) * 0.5, { w: 7, h: 5, cast: false });
  }
  // lectern with giant open book
  const lec = new THREE.Group(); lec.position.set(0, 0.85, 0); g.add(lec);
  const wood = M(0x7a4a28, { roughness: 0.6 }); cyl(lec, 0.6, 0.85, 0.35, wood, 0, 0.17, 0); cyl(lec, 0.2, 0.2, 1.3, wood, 0, 0.95, 0); box(lec, 3.2, 0.14, 1.9, wood, 0, 1.7, 0).rotation.x = -0.4;
  const ob = openBook(lec, 0, 1.86, 0.02, 1.15); ob.rotation.x = -0.4;
  const bk = sprite(tx.glow, 5, 0, 2.4, 0.3, 0.4); bk.userData.keep = true; lec.add(bk);
  // small benches by the platform
  // gold sphere (armillary) accent
  const ar = new THREE.Group(); ar.position.set(4.2, 0.85, 3.6); g.add(ar); cyl(ar, 0.3, 0.45, 0.8, stoneM(), 0, 0.4, 0);
  const ringsG = new THREE.Group(); ringsG.position.y = 1.7; ringsG.userData.dyn = true; ringsG.userData.spin = 0.4; ar.add(ringsG);
  for (let k = 0; k < 3; k++) add(ringsG, new THREE.TorusGeometry(0.75, 0.04, 6, 26), gold, 0, 0, 0, { rot: [k * 1.05, k * 0.8, 0] });
  sph(ringsG, 0.22, glowM(0x7fe8e8, 0.8), 0, 0, 0);
  return { group: g, circles: cols.map(([x, z]) => ({ x, z, r: 0.6 })).concat([{ x: 4.2, z: 3.6, r: 0.6 }, { x: 0, z: 0, r: 1.5 }]), sway, spin: ringsG, height: 8, radius: 9.8 };
}

// ============================ CASTLE ============================
export function buildCastle() {
  const g = new THREE.Group(); const gold = goldM(); const mmBox = marbleM([4, 2]), mmExt = marbleM([0.2, 0.2]);
  const purple = M(C.purple, { roughness: 0.45, metalness: 0.1 });
  box(g, 34, 1.0, 12, stoneD(), 0, 0.5, 0);
  // keep
  const KH = 9;
  box(g, 13, KH, 6, mmBox, 0, 1 + KH / 2, -1); wallWithArch(g, 13, KH, 1.2, 6.0, 7.2, mmExt, 0, 1, 2.4);
  box(g, 13.6, 0.5, 6.8, gold, 0, 1 + KH * 0.55, -0.4).scale.set(1, 0.3, 1);
  box(g, 13.6, 0.9, 6.8, marbleM([4, 1]), 0, 1 + KH + 0.2, -0.6);
  // merlons on keep roof
  for (let i = -6; i <= 6; i++) box(g, 0.7, 0.8, 0.7, mmBox, i * 1.0, 1 + KH + 1.0, 2.6);
  dome(g, 4.3, purple, 0, 1 + KH + 0.6, -1);
  // towers
  const tower = (x, z, r, h, dr) => {
    cyl(g, r, r * 1.05, h, mmBox, x, 1 + h / 2, z, { seg: 24 }); cyl(g, r * 1.25, r * 1.25, 0.5, gold, x, 1 + h - 0.8, z, { seg: 24 });
    cyl(g, r * 1.2, r * 1.0, 0.8, marbleM([6, 1]), x, 1 + h + 0.25, z, { seg: 24 });
    dome(g, dr, purple, x, 1 + h + 0.6, z);
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.3; add(g, archGeo(0.7, 1.5, 0.12), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffd9a0, emissiveIntensity: 0.7 }), x + Math.cos(a) * r, 1 + h * 0.5, z + Math.sin(a) * r, { rot: [0, -a + Math.PI / 2, 0] }); }
  };
  tower(-8.2, 2.0, 1.9, 12, 2.3); tower(8.2, 2.0, 1.9, 12, 2.3); tower(-5.4, -3.0, 1.6, 12.8, 2.0); tower(5.4, -3.0, 1.6, 12.8, 2.0);
  tower(-13.2, 0, 1.5, 8, 1.8); tower(13.2, 0, 1.5, 8, 1.8);
  // wings
  for (const s of [-1, 1]) { box(g, 7, 6, 2.2, mmBox, s * 10.5, 4, 0.3); for (let i = 0; i < 7; i++) box(g, 0.7, 0.7, 2.4, mmBox, s * (7.4 + i * 1.0), 7.35, 0.3); }
  // gate: glowing interior + two doors (pivots)
  const glowM_ = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.0 }); const gl = new THREE.Mesh(new THREE.CircleGeometry(3.0, 24, 0, Math.PI), glowM_); gl.position.set(0, 1 + 4.2, 2.5); gl.userData.keep = true; g.add(gl);
  const gl2 = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 4.2), glowM_); gl2.position.set(0, 1 + 2.1, 2.5); g.add(gl2); gl2.userData.keep = true;
  const dmat = new THREE.MeshStandardMaterial({ map: tx.lattice, roughness: 0.45, metalness: 0.3 });
  const doors = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 3.0, 1, 2.9); piv.userData.dyn = true; g.add(piv);
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.2), dmat); dm.position.set(-s * 1.5, 2.1, 0); piv.add(dm);
    const dt = new THREE.Mesh(new THREE.CircleGeometry(1.5, 14, s > 0 ? 0 : Math.PI / 2, Math.PI / 2), dmat); dt.position.set(-s * 1.5 + s * 1.5, 4.2, 0); dt.position.x = 0; piv.add(dt);
    doors.push({ piv, s });
  }
  add(g, archGeo(6.6, 7.6, 0.35), gold, 0, 0.98, 3.05);
  const gateGlow = sprite(tx.glow, 11, 0, 1 + 3.8, 3.6, 0.0); gateGlow.userData.keep = true; g.add(gateGlow);
  // banners
  const bn = []; for (const x of [-5.5, 5.5, -10.5, 10.5]) bn.push(banner(g, tx.bnCastle, x, 8.4, 3.55, 1.4, 3.2));
  // lantern steps etc
  for (const x of [-6, 6]) lantern(g, x, 5.2, 3);
  // gold seal above gate
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshStandardMaterial({ map: tx.emCastle, transparent: true, emissive: 0xf0bd45, emissiveIntensity: 0.3 })); seal.position.set(0, 1 + 8.6, 2.55); g.add(seal);
  return { group: g, collider: { minx: -15.2, maxx: 15.2, minz: -6.2, maxz: 3.2 }, doors, glow: [gl, gl2], gateGlow, bn, height: 17 };
}

export function wisteriaCurtain(width, hang, rg) {
  const g = new THREE.Group(); const wm = [M(0xa86ad8, { roughness: 0.7 }), M(0xc59be8, { roughness: 0.7 }), M(0x8a54be, { roughness: 0.7 })];
  const n = Math.floor(width / 0.5);
  for (let k = 0; k < n; k++) { const x = -width / 2 + k * 0.5 + rg() * 0.2, len = hang * (0.5 + rg() * 0.6); for (let j = 0; j < 5; j++) sph(g, 0.26 - j * 0.03, wm[(k + j) % 3], x, -0.2 - j * (len / 5), (rg() - 0.5) * 0.3, { w: 7, h: 5, cast: false }); }
  mergeStatic(g); return g;
}

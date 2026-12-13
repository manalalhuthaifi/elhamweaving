import * as THREE from 'three';
import * as T from './textures.js';

export const C = {
  cream: 0xf3e4d2, stone: 0xe9d2c2, stoneD: 0xc9a995, purple: 0x7a3fa0, purpleD: 0x5b2a80, lav: 0xb79ae0, lavL: 0xe0cff2,
  gold: 0xf0bd45, teal: 0x52cbc7, wood: 0x8a5a35, woodD: 0x5e3b22, leaf: 0x6fb04a, leafD: 0x4c8f3a, white: 0xffffff,
};
export const tx = {};
export function initTex() {
  tx.pavers = T.paversTex(); tx.grass = T.grassTex(); tx.marble = T.marbleTex(); tx.roof = T.roofTex();
  tx.wood = T.woodTex(); tx.woodD = T.woodTex(true); tx.shelf = T.bookshelfTex(); tx.lattice = T.latticeTex();
  tx.glow = T.glowTex(); tx.glowW = T.glowTex('255,255,255'); tx.glowT = T.glowTex('150,240,255'); tx.glowP = T.glowTex('230,170,255');
  tx.cloud = T.cloudTex(); tx.ripple = T.rippleTex(); tx.sky = T.skyTex();
  tx.emScale = T.emblemTex('scale'); tx.emBook = T.emblemTex('book'); tx.emLeaf = T.emblemTex('leaf'); tx.emCastle = T.emblemTex('castle');
  tx.bnBook = T.bannerTex('book'); tx.bnScale = T.bannerTex('scale'); tx.bnLeaf = T.bannerTex('leaf'); tx.bnCastle = T.bannerTex('castle');
  tx.pavers.repeat.set(1, 1);
}
const mats = new Map();
export function M(color, o = {}) {
  const k = color + JSON.stringify(o, (kk, v) => (v && v.isTexture ? v.uuid : v));
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...o }));
  return mats.get(k);
}
export const goldM = () => M(C.gold, { roughness: 0.32, metalness: 0.7 });
export const glowM = (color = 0xffd36a, i = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.5 });
const mm_ = new Map();
export const marbleM = (rep = [1, 1]) => {
  const k = rep.join(',');
  if (!mm_.has(k)) { const t = tx.marble.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); mm_.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); }
  return mm_.get(k);
};
export const roofM = (rep = [1, 1]) => {
  const k = 'r' + rep.join(',');
  if (!mm_.has(k)) { const t = tx.roof.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); mm_.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.05 })); }
  return mm_.get(k);
};
export const mapM = (tex, rep = [1, 1], o = {}) => {
  const k = 'm' + tex.uuid + rep.join(',') + JSON.stringify(o);
  if (!mm_.has(k)) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); mm_.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, ...o })); }
  return mm_.get(k);
};

// merge static meshes by material to cut draw calls. Meshes under a group flagged userData.dyn or with userData.keep are skipped.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export function mergeStatic(root, cloneMats = false) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(); const remove = []; const cmap = new Map();
  const skip = (o) => { for (let p = o; p && p !== root; p = p.parent) if (p.userData.dyn || p.userData.keep) return true; return false; };
  root.traverse((o) => {
    if (!o.isMesh || skip(o)) return;
    let mat = o.material; if (Array.isArray(mat)) return;
    if (cloneMats) { if (!cmap.has(mat)) cmap.set(mat, mat.clone()); mat = cmap.get(mat); }
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = mat.uuid; if (!buckets.has(key)) buckets.set(key, { mat, geos: [], cast: false, recv: false });
    const b = buckets.get(key); b.geos.push(geo); b.cast = b.cast || o.castShadow; b.recv = b.recv || o.receiveShadow; remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  const out = [];
  for (const b of buckets.values()) {
    const geo = mergeGeometries(b.geos, false); if (!geo) continue;
    const m = new THREE.Mesh(geo, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; root.add(m); out.push(m);
  }
  return out;
}

export function add(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
  if (o.rot) m.rotation.set(...o.rot);
  if (o.scale) m.scale.set(...o.scale);
  parent.add(m); return m;
}
export const box = (p, w, h, d, mat, x, y, z, o) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
export const cyl = (p, rt, rb, h, mat, x, y, z, o = {}) => add(p, new THREE.CylinderGeometry(rt, rb, h, o.seg || 20), mat, x, y, z, o);
export const sph = (p, r, mat, x, y, z, o = {}) => add(p, new THREE.SphereGeometry(r, o.w || 16, o.h || 12), mat, x, y, z, o);

export function sprite(texture, size, x, y, z, opacity = 1, blend = THREE.AdditiveBlending) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, opacity, blending: blend, depthWrite: false }));
  s.scale.set(size, size, 1); s.position.set(x, y, z); return s;
}
export function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// columns with gold capital & base
export function column(p, x, z, h = 5, r = 0.42, o = {}) {
  const g = new THREE.Group(); g.position.set(x, o.y || 0, z);
  const mm = marbleM();
  cyl(g, r * 1.35, r * 1.4, 0.3, mm, 0, 0.15, 0);
  cyl(g, r, r * 1.05, h - 0.9, mm, 0, 0.3 + (h - 0.9) / 2, 0, { seg: 18 });
  cyl(g, r * 1.4, r * 1.0, 0.45, goldM(), 0, h - 0.3, 0);
  box(g, r * 3, 0.22, r * 3, mm, 0, h - 0.04, 0);
  p.add(g); return g;
}
// pointed arch shape (extruded)
export function archGeo(w, h, depth, hole = true) {
  const s = new THREE.Shape(); const r = w / 2;
  s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.lineTo(-r, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 });
}
// a facade wall with an arched opening, in local XY plane (front = +z)
export function wallWithArch(p, w, h, d, aw, ah, mat, x, y, z) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  const r = aw / 2; const hole = new THREE.Path();
  hole.moveTo(-r, 0); hole.lineTo(r, 0); hole.lineTo(r, ah - r); hole.absarc(0, ah - r, r, 0, Math.PI, false); hole.lineTo(-r, 0);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -d / 2);
  // fix uvs to world-like scale for marble
  const m = add(p, geo, mat, x, y, z);
  return m;
}
export function gableRoof(p, w, d, rise, over, mat, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const half = w / 2 + over; const slope = Math.hypot(half, rise); const ang = Math.atan2(rise, half);
  for (const s of [-1, 1]) {
    const geo = new THREE.BoxGeometry(slope, 0.35, d + over * 2);
    const m = add(g, geo, mat, s * half / 2, rise / 2, 0); m.rotation.z = -s * ang;
  }
  box(g, 0.5, 0.35, d + over * 2 + 0.2, goldM(), 0, rise + 0.05, 0);
  p.add(g); return g;
}
export function gableFront(p, w, rise, thick, mat, x, y, z) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rise); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  geo.translate(0, 0, -thick / 2);
  return add(p, geo, mat, x, y, z);
}
export function dome(p, r, mat, x, y, z, finial = true) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  add(g, new THREE.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 0, 0);
  cyl(g, r * 1.02, r * 1.02, 0.25, goldM(), 0, 0.05, 0);
  if (finial) { sph(g, r * 0.14, goldM(), 0, r + r * 0.05, 0); cyl(g, 0.03, 0.08, r * 0.5, goldM(), 0, r + r * 0.3, 0); sph(g, r * 0.07, goldM(), 0, r + r * 0.58, 0); }
  p.add(g); return g;
}
export function banner(p, tex, x, y, z, w = 1.5, h = 3, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 4, 8), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }));
  m.position.y = -h / 2; m.castShadow = true; m.userData.keep = true; m.userData.wave = { amp: 0.08, seed: Math.random() * 6 };
  g.add(m); cyl(g, 0.05, 0.05, w + 0.5, goldM(), 0, 0, 0, { rot: [0, 0, Math.PI / 2] }).rotation.z = Math.PI / 2;
  sph(g, 0.1, goldM(), -(w + 0.5) / 2, 0, 0); sph(g, 0.1, goldM(), (w + 0.5) / 2, 0, 0);
  p.add(g); return m;
}
export function lantern(p, x, z, h = 3.2, onPoint = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const dark = M(0x3d2a1a, { roughness: 0.5, metalness: 0.5 });
  cyl(g, 0.18, 0.26, 0.3, dark, 0, 0.15, 0); cyl(g, 0.07, 0.09, h, dark, 0, h / 2, 0);
  box(g, 0.5, 0.5, 0.5, glowM(0xffe3a0, 1.8), 0, h + 0.3, 0, { cast: false });
  cyl(g, 0.02, 0.4, 0.3, dark, 0, h + 0.7, 0); sph(g, 0.06, goldM(), 0, h + 0.9, 0);
  const s = sprite(tx.glow, 3.2, 0, h + 0.3, 0, 0.7); s.userData.flick = Math.random() * 10; g.add(s);
  p.add(g); return g;
}
export function bush(p, x, z, r = 1, col = 0x5fa63f, flowers = null, rg = Math.random) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const m = M(col, { roughness: 0.85 });
  for (let i = 0; i < 4; i++) sph(g, r * (0.55 + rg() * 0.25), m, (rg() - 0.5) * r, r * 0.45 + rg() * 0.2, (rg() - 0.5) * r, { w: 10, h: 8 });
  if (flowers) for (let i = 0; i < 14; i++) {
    const a = rg() * 6.28, b = rg() * 1.2; sph(g, 0.14 * r + 0.06, M(flowers[Math.floor(rg() * flowers.length)], { roughness: 0.6 }), Math.cos(a) * r * 0.7, r * 0.55 + Math.sin(b) * r * 0.4, Math.sin(a) * r * 0.7, { w: 6, h: 5, cast: false });
  }
  p.add(g); return g;
}
export function bookStack(p, x, y, z, n = 3, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  const cols = [0x7a3fa0, 0xa5448a, 0x2f8f95, 0xc9962f];
  let yy = 0;
  for (let i = 0; i < n; i++) { const h = 0.22 + (i % 2) * 0.05; box(g, 1.1 - i * 0.08, h, 0.8, M(cols[i % 4], { roughness: 0.6 }), (i % 2 - 0.5) * 0.08, yy + h / 2, 0); box(g, 1.0 - i * 0.08, h * 0.7, 0.04, M(0xfff1c8), (i % 2 - 0.5) * 0.08, yy + h / 2, 0.4); yy += h; }
  p.add(g); return g;
}
export function openBook(p, x, y, z, s = 1, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  const pg = M(0xfff4d8, { roughness: 0.8 }); const cov = M(0x7a3fa0, { roughness: 0.6 });
  box(g, 2.5, 0.12, 1.7, cov, 0, 0, 0);
  for (const sd of [-1, 1]) { const m = box(g, 1.15, 0.08, 1.5, pg, sd * 0.6, 0.12, 0); m.rotation.z = sd * -0.12; box(g, 0.85, 0.01, 0.06, M(0x7a5a46), sd * 0.62, 0.2 + (sd === 1 ? -0.0 : 0), -0.3 + 0.2).rotation.z = sd * -0.12; }
  p.add(g); return g;
}
export function key3D(color = 0xb06de0, s = 1) {
  const g = new THREE.Group(); const gm = goldM();
  const ring = add(g, new THREE.TorusGeometry(0.28, 0.07, 8, 20), gm, 0, 0.5, 0);
  add(g, new THREE.OctahedronGeometry(0.17), glowM(color, 1.0), 0, 0.5, 0);
  box(g, 0.1, 0.8, 0.1, gm, 0, -0.1, 0); box(g, 0.28, 0.1, 0.1, gm, 0.15, -0.38, 0); box(g, 0.2, 0.1, 0.1, gm, 0.12, -0.2, 0);
  g.scale.setScalar(s); return g;
}

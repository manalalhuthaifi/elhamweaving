import * as THREE from 'three';
import { C, tx, M, goldM, glowM, marbleM, mapM, add, box, cyl, sph, sprite, lantern, mergeStatic, rng, banner } from './gfx.js';
import { buildLibrary, buildCourt, buildGarden, buildCastle } from './buildings.js';

export const WORLD = { minx: -43, maxx: 43, minz: -41, maxz: 30.3 };
const FOUNT = { x: 0, z: 2 };
export const SPAWN = { x: 0, z: 10.5 };
export function groundY(x, z) {
  if (Math.abs(x) < 5.5 && z < -16) {
    if (z < -22) return 2.4;
    const t = (-16 - z) / 0.75; const i = Math.floor(t); const f = t - i; const s = Math.min(1, f / 0.3); const e = s * s * (3 - 2 * s);
    return 0.3 * (i + e);
  }
  return 0;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildWorld(scene, opts = {}) {
  const rg = rng(20251218); const R = rg;
  const world = { colliders: { circles: [], boxes: [] }, stations: {}, anim: [], waves: [], occluders: [], butterflies: [], sway: [], gate: null };
  const root = new THREE.Group(); scene.add(root); world.root = root;
  const circle = (x, z, r) => world.colliders.circles.push({ x, z, r });
  const aabb = (minx, maxx, minz, maxz) => world.colliders.boxes.push({ minx, maxx, minz, maxz });

  // ---------------- sky, fog, lights ----------------
  scene.background = tx.sky; scene.fog = new THREE.Fog(0xf2dfe9, 90, 380);
  const hemi = new THREE.HemisphereLight(0xdfe9ff, 0xf2d3c4, 1.05); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.7); sun.position.set(-26, 42, 20); sun.castShadow = true;
  const sh = sun.shadow; sh.mapSize.set(opts.shadowSize || 2048, opts.shadowSize || 2048); const sc = sh.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 5; sc.far = 120;
  sh.bias = -0.0004; sh.normalBias = 0.06; scene.add(sun, sun.target); world.sun = sun; world.sunOffset = new THREE.Vector3(-26, 42, 20);
  const fill = new THREE.DirectionalLight(0xffd9ec, 0.5); fill.position.set(30, 18, -14); scene.add(fill);

  // ---------------- ground ----------------
  const gt = tx.grass.clone(); gt.needsUpdate = true; gt.repeat.set(90, 90);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ map: gt, roughness: 1, color: 0xf2fff0 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  const paveMat = (rx, rz) => { const t = tx.pavers.clone(); t.needsUpdate = true; t.repeat.set(rx * 2 / 6, rz * 2 / 6); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
  const paved = [];
  const pave = (cx, cz, rx, rz, y = 0.03) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 64), paveMat(rx, rz)); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.set(cx, y, cz); m.receiveShadow = true; root.add(m); paved.push({ cx, cz, rx, rz }); return m; };
  pave(0, 2, 17.5, 15.5, 0.03); pave(0, 22, 16, 9.5, 0.035); pave(26, -4, 10.5, 11.5, 0.035); pave(-26, -4, 11.5, 11.5, 0.035); pave(0, -17, 12, 6.5, 0.04);
  // ring border
  const ring = new THREE.Mesh(new THREE.RingGeometry(16.9, 17.6, 80), M(0xd9bca8, { roughness: 0.9 })); ring.rotation.x = -Math.PI / 2; ring.scale.set(1, 15.5 / 17.5, 1); ring.position.set(0, 0.045, 2); ring.receiveShadow = true; root.add(ring);
  const inPaved = (x, z, m = 0) => paved.some(p => ((x - p.cx) / (p.rx + m)) ** 2 + ((z - p.cz) / (p.rz + m)) ** 2 < 1);

  // ---------------- station buildings ----------------
  const lib = buildLibrary(); lib.group.position.set(0, 0, 20); root.add(lib.group);
  const crt = buildCourt(); crt.group.position.set(26, 0, -4); crt.group.rotation.y = -Math.PI / 2; root.add(crt.group);
  const gar = buildGarden(rg); gar.group.position.set(-26, 0, -4); gar.group.rotation.y = Math.PI / 2; root.add(gar.group);
  const cas = buildCastle(); cas.group.position.set(0, 1.4, -30); root.add(cas.group);
  for (const b of [lib, crt, cas]) b.mats = new Set();
  const finish = (b, fade) => { const meshes = mergeStatic(b.group, true); b.group.traverse(o => { if (o.isMesh) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m.isMeshBasicMaterial || fade) b.mats && b.mats.add(m); }); } }); };
  finish(lib); finish(crt); finish(cas); mergeStatic(gar.group);
  gar.sway.forEach(s => world.sway.push(s)); world.armillary = gar.spin;
  world.library = lib; world.court = crt; world.castle = cas; world.garden = gar;
  lib.group.updateMatrixWorld(true); crt.group.updateMatrixWorld(true);
  const libBox = new THREE.Box3().setFromObject(lib.group), crtBox = new THREE.Box3().setFromObject(crt.group);
  world.occluders.push({ box: libBox.expandByScalar(-1.2), mats: [...lib.mats].filter(m => !m.isMeshBasicMaterial), cur: 1 }, { box: crtBox.expandByScalar(-1.5), mats: [...crt.mats].filter(m => !m.isMeshBasicMaterial), cur: 1 });
  [lib, crt, cas].forEach(b => b.group.traverse(o => { if (o.isMesh && o.userData.keep) { /* keep */ } }));
  // door-glow & banners waves
  for (const b of [lib, crt, cas]) (b.bn || b.group.userData.bn || []).forEach(m => world.waves.push(m));
  // collision & stations
  aabb(-8.6, 8.6, 20 - 5.8, 20 + 5.9);
  aabb(21, 31.1, -11.1, 3.1);
  gar.circles.forEach(c => { const a = Math.PI / 2; /* rotate by +90deg about y */ const x = c.x * Math.cos(a) + c.z * Math.sin(a), z = -c.x * Math.sin(a) + c.z * Math.cos(a); circle(-26 + x, -4 + z, c.r); });
  aabb(-15.3, 15.3, -36.3, -26.9);
  const L = (x1, x2, z1, z2) => ({ minx: x1, maxx: x2, minz: z1, maxz: z2 });
  world.stations.library = { id: 'library', box: L(-8.6, 8.6, 14.2, 25.9), anchor: [0, 11.5, 22], door: [0, 28.4], approach: [0, 28.2] };
  world.stations.court = { id: 'court', box: L(21, 31.1, -11.1, 3.1), anchor: [26, 10.5, -4], door: [17.8, -4], approach: [17.5, -4] };
  world.stations.garden = { id: 'garden', circle: { x: -26, z: -4, r: 9.8 }, anchor: [-26, 9.5, -4], door: [-17, -4], approach: [-17, -4] };
  world.stations.palace = { id: 'palace', box: L(-15.3, 15.3, -36.3, -26.9), anchor: [0, 20, -30], door: [0, -26], approach: [0, -25.5] };

  // terrace for castle
  const terrace = new THREE.Group(); root.add(terrace);
  const tG = tx.grass.clone(); tG.needsUpdate = true; tG.repeat.set(7, 3);
  box(terrace, 34, 2.4, 17, M(0xe6cdb9, { roughness: 0.9 }), 0, 1.2, -29.5);
  const topGrass = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), new THREE.MeshStandardMaterial({ map: tG, roughness: 1 })); topGrass.rotation.x = -Math.PI / 2; topGrass.position.set(0, 2.41, -29.5); topGrass.receiveShadow = true; terrace.add(topGrass);
  const pm = paveMat(6, 6); const topPave = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), pm); topPave.rotation.x = -Math.PI / 2; topPave.position.set(0, 2.43, -25.1); topPave.receiveShadow = true; terrace.add(topPave); pm.map.repeat.set(2, 1.2);
  for (let i = 0; i < 8; i++) box(terrace, 11, 0.3 * (i + 1), 0.75, M(i % 2 ? 0xe9d2c2 : 0xe2c8b6, { roughness: 0.85 }), 0, 0.15 * (i + 1), -16.375 - i * 0.75);
  for (const s of [-1, 1]) { box(terrace, 0.8, 1.2, 6.4, marbleM([1, 1]), s * 5.75, 0.6 + 0.0, -19.1).rotation.x = 0; for (let i = 0; i < 4; i++) box(terrace, 0.9, 0.5, 0.9, marbleM([1, 1]), s * 5.75, 1.45, -16.4 - i * 1.7); }
  mergeStatic(terrace);
  aabb(-17.3, -5.9, -38, -16.0); aabb(5.9, 17.3, -38, -16.0);
  // castle-front lanterns on plateau
  for (const x of [-4.2, 4.2]) { lantern(root, x, -23.2, 3).position.y = 2.4; }

  // ---------------- fountain ----------------
  const fg = new THREE.Group(); fg.position.set(FOUNT.x, 0, FOUNT.z); root.add(fg);
  const stone = M(0xe9d6c8, { roughness: 0.7 });
  const basin = new THREE.LatheGeometry([[0, 0.1], [4.7, 0.1], [5.0, 0.2], [5.15, 0.95], [4.8, 1.02], [4.6, 0.95], [4.45, 0.7], [0, 0.7]].map(p => new THREE.Vector2(p[0], p[1])), 48);
  add(fg, basin, stone, 0, 0, 0);
  add(fg, new THREE.TorusGeometry(4.98, 0.14, 8, 48), goldM(), 0, 1.02, 0, { rot: [Math.PI / 2, 0, 0] });
  const rt = tx.ripple.clone(); rt.needsUpdate = true; rt.repeat.set(1, 1);
  const water1 = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), new THREE.MeshStandardMaterial({ map: rt, color: 0xbdf3f7, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, emissive: 0x3ab7c7, emissiveIntensity: 0.18 }));
  water1.rotation.x = -Math.PI / 2; water1.position.y = 0.85; fg.add(water1); world.water1 = water1;
  cyl(fg, 0.8, 1.1, 1.9, stone, 0, 1.0, 0, { seg: 24 });
  const bowl = (r, y, h) => { add(fg, new THREE.LatheGeometry([[0, 0], [r * 0.5, 0.05], [r, h], [r + 0.15, h + 0.06], [r * 0.95, h + 0.06], [r * 0.4, 0.2], [0, 0.2]].map(p => new THREE.Vector2(p[0], p[1])), 36), stone, 0, y, 0); add(fg, new THREE.TorusGeometry(r + 0.05, 0.08, 6, 36), goldM(), 0, y + h + 0.05, 0, { rot: [Math.PI / 2, 0, 0] }); };
  bowl(2.4, 1.85, 0.55);
  const water2 = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshStandardMaterial({ map: rt, color: 0xbdf3f7, roughness: 0.15, transparent: true, opacity: 0.9, emissive: 0x3ab7c7, emissiveIntensity: 0.2 })); water2.rotation.x = -Math.PI / 2; water2.position.y = 2.28; fg.add(water2);
  cyl(fg, 0.3, 0.45, 1.5, stone, 0, 2.8, 0, { seg: 16 });
  bowl(1.25, 3.5, 0.4);
  const water3 = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), water2.material); water3.rotation.x = -Math.PI / 2; water3.position.y = 3.84; fg.add(water3);
  cyl(fg, 0.12, 0.2, 0.8, goldM(), 0, 4.1, 0, { seg: 10 }); sph(fg, 0.22, goldM(), 0, 4.55, 0);
  const fglow = sprite(tx.glowT, 9, 0, 2.6, 0, 0.35); fg.add(fglow);
  // spray particles
  const NP = 260; const pg = new THREE.BufferGeometry(); const ppos = new Float32Array(NP * 3); pg.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const pinfo = []; for (let i = 0; i < NP; i++) pinfo.push({ g: i % 3, a: R() * 6.28, u: R(), sp: 0.5 + R() * 0.3 });
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: tx.glowW, color: 0xd8fbff, size: 0.36, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  pts.frustumCulled = false; fg.add(pts); world.fountain = { pts, pinfo, ppos, pg };
  // flower bed ring around fountain
  const bedMat = M(0x5a9a3a, { roughness: 1 }); const bed = new THREE.Mesh(new THREE.RingGeometry(5.6, 7.4, 48), bedMat); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.06, 2); bed.receiveShadow = true; root.add(bed);
  const bedEdge = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.25, 6, 56), stone); bedEdge.rotation.x = Math.PI / 2; bedEdge.position.set(0, 0.2, 2); bedEdge.castShadow = true; root.add(bedEdge);
  circle(0, 2, 7.6);

  // ---------------- paths (glowing dashes) ----------------
  const pathDefs = {
    ring: { pts: [], closed: true },
    library: { pts: [[6, 10.4], [11.5, 13.5], [13.8, 20], [11, 26.2], [5, 28.3], [0, 28.6]] },
    court: { pts: [[10.4, 2], [13.8, -0.6], [16.5, -3], [17.6, -4]] },
    garden: { pts: [[-10.4, 2], [-13.8, -0.6], [-16.5, -3], [-17.6, -4]] },
    palace: { pts: [[0, -7.0], [0, -12], [0, -16], [0, -22], [0, -25.6]] },
  };
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; pathDefs.ring.pts.push([Math.cos(a) * 11.2, 2 + Math.sin(a) * 9.6]); }
  const dashGeo = new THREE.BoxGeometry(0.95, 0.05, 0.38); const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const glowGeo = new THREE.PlaneGeometry(3.4, 1.9); glowGeo.rotateX(-Math.PI / 2);
  const glowMat = new THREE.MeshBasicMaterial({ map: tx.glow, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  world.paths = {};
  for (const [k, d] of Object.entries(pathDefs)) {
    const curve = new THREE.CatmullRomCurve3(d.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), !!d.closed, 'catmullrom', 0.5);
    const len = curve.getLength(); const n = Math.floor(len / 1.55);
    const dash = new THREE.InstancedMesh(dashGeo, dashMat, n); const gl = new THREE.InstancedMesh(glowGeo, glowMat, n);
    const dm = new THREE.Object3D(); const pos = [];
    for (let i = 0; i < n; i++) {
      const u = i / n; const p = curve.getPointAt(u); const tg = curve.getTangentAt(u); const y = groundY(p.x, p.z) + 0.085;
      dm.position.set(p.x, y, p.z); dm.rotation.set(0, Math.atan2(-tg.z, tg.x), 0); dm.updateMatrix(); dash.setMatrixAt(i, dm.matrix); gl.setMatrixAt(i, dm.matrix); dash.setColorAt(i, new THREE.Color(1, 0.85, 0.4)); gl.setColorAt(i, new THREE.Color(1, 0.8, 0.3)); pos.push(u);
    }
    dash.instanceColor.needsUpdate = true; root.add(dash, gl); dash.frustumCulled = false; gl.frustumCulled = false;
    world.paths[k] = { dash, glow: gl, n, len, mode: 'dim', pos };
  }
  // ---------------- walls ----------------
  const walls = new THREE.Group(); root.add(walls); const wm = marbleM([4, 1]); const wmM = M(0xe9d2c2, { roughness: 0.85 });
  const wall = (x1, z1, x2, z2, h, t = 1.2) => {
    const len = Math.hypot(x2 - x1, z2 - z1); const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2; const rot = Math.atan2(-(z2 - z1), x2 - x1);
    const gg = new THREE.Group(); gg.position.set(cx, 0, cz); gg.rotation.y = rot; walls.add(gg);
    box(gg, len, h, t, wmM, 0, h / 2, 0); box(gg, len, 0.3, t + 0.3, wm, 0, h + 0.1, 0); box(gg, len, 0.18, t + 0.34, M(0xd9bca8), 0, 0.09, 0);
    const n = Math.floor(len / 1.8); for (let i = 0; i < n; i++) box(gg, 0.95, 0.75, t * 0.8, wm, -len / 2 + (i + 0.5) * (len / n), h + 0.6, 0);
    for (let i = 0; i <= Math.floor(len / 9); i++) { const px = -len / 2 + (i * len) / Math.floor(len / 9); box(gg, 1.5, h + 1.2, 1.5, wm, px, (h + 1.2) / 2, 0); box(gg, 1.7, 0.22, 1.7, goldM(), px, h + 1.2, 0); box(gg, 1.2, 0.4, 1.2, wm, px, h + 1.5, 0); }
  };
  const W = WORLD; wall(W.minx - 1, W.minz - 1, W.maxx + 1, W.minz - 1, 4.2); wall(W.minx - 1, W.minz - 1, W.minx - 1, W.maxz + 1, 3.4); wall(W.maxx + 1, W.minz - 1, W.maxx + 1, W.maxz + 1, 3.4); wall(W.minx - 1, W.maxz + 1, W.maxx + 1, W.maxz + 1, 1.5);
  aabb(W.minx - 4, W.minx, W.minz - 4, W.maxz + 4); aabb(W.maxx, W.maxx + 4, W.minz - 4, W.maxz + 4); aabb(W.minx - 4, W.maxx + 4, W.minz - 4, W.minz); aabb(W.minx - 4, W.maxx + 4, W.maxz, W.maxz + 4);
  // corner towers
  const towerAt = (x, z) => { const t = new THREE.Group(); t.position.set(x, 0, z); walls.add(t); cyl(t, 2.4, 2.6, 7, wm, 0, 3.5, 0, { seg: 20 }); cyl(t, 2.9, 2.9, 0.5, goldM(), 0, 6.8, 0, { seg: 20 }); cyl(t, 2.7, 2.4, 0.9, wm, 0, 7.4, 0, { seg: 20 }); const d = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 12, 0, 6.283, 0, 1.57), M(C.purple, { roughness: 0.45 })); d.position.y = 7.8; d.castShadow = true; t.add(d); sph(t, 0.35, goldM(), 0, 10.6, 0); cyl(t, 0.05, 0.08, 1.2, goldM(), 0, 10.2, 0); };
  towerAt(W.minx - 1, W.minz - 1); towerAt(W.maxx + 1, W.minz - 1); towerAt(W.minx - 1, W.maxz + 1); towerAt(W.maxx + 1, W.maxz + 1);
  // banners on walls
  for (let i = -3; i <= 3; i++) { const m = banner(walls, tx.bnBook, i * 11, 5.2, W.minz - 0.3, 1.5, 3.2); world.waves.push(m); }
  for (let i = -3; i <= 2; i++) { world.waves.push(banner(walls, tx.bnLeaf, W.minx - 0.3, 4.6, i * 11 - 5, 1.5, 3.0, Math.PI / 2)); world.waves.push(banner(walls, tx.bnScale, W.maxx + 0.3, 4.6, i * 11 - 5, 1.5, 3.0, -Math.PI / 2)); }
  mergeStatic(walls);
  // ---------------- lamps ----------------
  const lampSpots = [[-7, 12], [7, 12], [-7, -8], [7, -8], [-14, 6], [14, 6], [-13, 17], [13, 17], [-6, 28], [6, 28], [-4.2, -17], [4.2, -17], [19, -9.5], [19, 1.5], [-19, -9.5], [-19, 1.5], [-12, -14], [12, -14]];
  const lampG = new THREE.Group(); root.add(lampG);
  lampSpots.forEach(([x, z]) => { lantern(lampG, x, z, 3.3, true).position.y = groundY(x, z); circle(x, z, 0.35); });
  mergeStatic(lampG);
  world.lampGlow = []; lampG.traverse(o => { if (o.isSprite) world.lampGlow.push(o); });
  // lantern groups were merged inside but sprites stay (not meshes)
  // ---------------- trees ----------------
  const treeRecs = []; const placed = [];
  const allBoxes = [{ minx: -12, maxx: 12, minz: 11, maxz: 31 }, { minx: 14, maxx: 36, minz: -16, maxz: 8 }, { minx: -37, maxx: -14, minz: -16, maxz: 8 }, { minx: -18, maxx: 18, minz: -40, maxz: -14 }];
  const nearPath = (x, z, m) => { for (const k in pathDefs) { const pts = pathDefs[k].pts; for (let i = 0; i < pts.length; i++) { if (Math.hypot(pts[i][0] - x, pts[i][1] - z) < m) return true; } } return false; };
  const okTree = (x, z, m = 0) => !inPaved(x, z, m) && !allBoxes.some(b => x > b.minx - m && x < b.maxx + m && z > b.minz - m && z < b.maxz + m) && !nearPath(x, z, 3.5) && placed.every(p => Math.hypot(p[0] - x, p[1] - z) > 4.4);
  const addTree = (x, z, type, s, coll) => { placed.push([x, z]); treeRecs.push({ x, z, type, s, ph: R() * 6.28, coll }); if (coll) circle(x, z, 0.8 * s); };
  // curated: framing the plaza like the reference
  [[-22, 14, 'round'], [24, 15, 'blossom'], [-36, 12, 'blossom'], [38, 10, 'round'], [-38, -12, 'round'], [38, -12, 'blossom'], [-33, 26, 'round'], [34, 25, 'round'], [-18, 28, 'blossom'], [18, 27, 'round'], [-23, -23, 'blossom'], [23, -23, 'round'], [-34, -28, 'round'], [34, -29, 'blossom'], [-38, -37, 'cypress'], [38, -37, 'cypress'], [-9, -20, 'cypress'], [9, -20, 'cypress'], [-14, -24, 'blossom'], [14, -24, 'blossom']].forEach(([x, z, t]) => addTree(x, z, t, 0.95 + R() * 0.25, true));
  let tries = 0; while (treeRecs.length < 70 && tries++ < 3000) { const x = W.minx + 2 + R() * (W.maxx - W.minx - 4), z = W.minz + 2 + R() * (W.maxz - W.minz - 4); if (okTree(x, z, 0.5)) addTree(x, z, ['round', 'blossom', 'round', 'cypress', 'blossom'][Math.floor(R() * 5)], 0.8 + R() * 0.45, true); }
  // outer trees (no collision)
  for (let i = 0; i < 70; i++) { const a = R() * 6.28, rr = 55 + R() * 40; const x = Math.cos(a) * rr * 1.1, z = -5 + Math.sin(a) * rr; if (Math.abs(x) < 47 && z > -45 && z < 34) continue; treeRecs.push({ x, z, type: ['round', 'round', 'cypress', 'blossom'][Math.floor(R() * 4)], s: 1.1 + R() * 0.8, ph: R() * 6.28, coll: false }); }
  const T = { round: { trunk: 2.6, blobs: [[0, 4.2, 0, 2.2], [1.4, 3.6, 0.5, 1.6], [-1.3, 3.7, -0.4, 1.7], [0.3, 5.3, 0.3, 1.5], [0.6, 3.5, -1.3, 1.4]], cols: [0x6fae45, 0x5c9c3b, 0x7fbd52, 0x66a53f] }, blossom: { trunk: 2.3, blobs: [[0, 4.0, 0, 1.9], [1.5, 3.4, 0.4, 1.4], [-1.4, 3.6, -0.3, 1.5], [0.2, 5.0, 0.2, 1.3], [0.8, 3.4, -1.3, 1.3], [-0.9, 4.6, 1.0, 1.1]], cols: [0xf2a5c8, 0xc9a2ee, 0xf7c4dd, 0xdcb8f5, 0xe98fbd] }, cypress: { trunk: 0.8, blobs: [[0, 2.4, 0, 1.2, 2.6], [0, 4.6, 0, 0.95, 2.0], [0, 6.4, 0, 0.6, 1.4]], cols: [0x3f7d3a, 0x4a8c40] } };
  let nb = 0; treeRecs.forEach(t => { nb += T[t.type].blobs.length; });
  const foliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), nb); foliage.castShadow = true; foliage.receiveShadow = true; foliage.frustumCulled = false;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.34, 1, 8), M(0x7a5236, { roughness: 0.9 }), treeRecs.length); trunks.castShadow = true;
  const dm = new THREE.Object3D(); let bi = 0;
  treeRecs.forEach((t, i) => { const cf = T[t.type]; dm.position.set(t.x, groundY(t.x, t.z) + cf.trunk * t.s / 2, t.z); dm.rotation.set(0, 0, 0); dm.scale.set(t.s * 1.0, cf.trunk * t.s, t.s); dm.updateMatrix(); trunks.setMatrixAt(i, dm.matrix); t.bi = bi; t.blobCols = []; cf.blobs.forEach((b, j) => { const col = new THREE.Color(cf.cols[(j + i) % cf.cols.length]); foliage.setColorAt(bi, col); bi++; }); });
  trunks.instanceMatrix.needsUpdate = true; foliage.instanceColor.needsUpdate = true; root.add(foliage, trunks);
  world.trees = { recs: treeRecs, T, foliage, dm: new THREE.Object3D() };
  // ---------------- flowers & bushes ----------------
  const fcols = [0xc58be8, 0xe9a3d1, 0xfff0f6, 0xb39ae8, 0xf5b6d8, 0xffe08a, 0x9ee0e0];
  const flowers = []; const bushes = [];
  const patch = (cx, cz, rx, rz, n, bn = 3) => { for (let i = 0; i < bn; i++) { const a = R() * 6.28, r = Math.sqrt(R()); bushes.push([cx + Math.cos(a) * rx * r * 0.7, cz + Math.sin(a) * rz * r * 0.7, 0.55 + R() * 0.45]); } for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()); flowers.push([cx + Math.cos(a) * rx * r, cz + Math.sin(a) * rz * r, 0.16 + R() * 0.14, fcols[Math.floor(R() * fcols.length)]]); } };
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; patch(Math.cos(a) * 6.5, 2 + Math.sin(a) * 6.5, 1.0, 1.0, 14, 2); }
  [[-12, 14, 3, 2], [12, 14, 3, 2], [-14, 26, 4, 2], [14, 27, 4, 2], [-7, 29, 3, 1.2], [7, 29, 3, 1.2], [-17.5, 7, 3, 3], [17.5, 8, 3, 3], [-10, -10, 3, 2], [10, -10, 3, 2], [-8, -18, 2.5, 3], [8, -18, 2.5, 3], [-21, -14, 4, 3], [21, -14, 4, 3], [-34, 8, 4, 3], [34, 8, 4, 3], [-36, -6, 3, 3], [36, -6, 3, 3], [-29, 17, 4, 3], [29, 17, 4, 3]].forEach(([x, z, rx, rz]) => patch(x, z, rx, rz, 30, 5));
  for (let i = 0; i < 18; i++) { const x = W.minx + 3 + R() * (W.maxx - W.minx - 6), z = W.minz + 2.5 + R() * 3; patch(x, z, 2, 1, 18, 3); }
  const fi = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), flowers.length); fi.castShadow = false; fi.receiveShadow = true;
  flowers.forEach((f, i) => { dm.position.set(f[0], groundY(f[0], f[1]) + f[2] + 0.25, f[1]); dm.rotation.set(0, 0, 0); dm.scale.setScalar(f[2]); dm.updateMatrix(); fi.setMatrixAt(i, dm.matrix); fi.setColorAt(i, new THREE.Color(f[3])); });
  const bi_ = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0x5ea63f, roughness: 0.9 }), bushes.length); bi_.castShadow = true; bi_.receiveShadow = true;
  bushes.forEach((b, i) => { dm.position.set(b[0], groundY(b[0], b[1]) + b[2] * 0.55, b[1]); dm.scale.set(b[2] * 1.2, b[2] * 0.8, b[2] * 1.2); dm.rotation.set(0, R() * 6, 0); dm.updateMatrix(); bi_.setMatrixAt(i, dm.matrix); bi_.setColorAt(i, new THREE.Color().setHSL(0.26 + R() * 0.05, 0.5, 0.42 + R() * 0.1)); });
  fi.instanceColor.needsUpdate = true; bi_.instanceColor.needsUpdate = true; root.add(fi, bi_);
  // benches
  const bench = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const w = M(0xb8803f, { roughness: 0.6 }), dk = M(0x3a2a2a, { metalness: 0.6, roughness: 0.4 }); box(g, 2.6, 0.12, 0.5, w, 0, 0.55, 0); box(g, 2.6, 0.7, 0.1, w, 0, 1.0, -0.3).rotation.x = -0.15; for (const s of [-1, 1]) { box(g, 0.1, 0.55, 0.6, dk, s * 1.2, 0.3, 0); box(g, 0.1, 1.1, 0.1, dk, s * 1.2, 0.8, -0.32); } root.add(g); mergeStatic(g); const c = Math.cos(ry), s = Math.sin(ry); const hw = 1.4 * Math.abs(c) + 0.4 * Math.abs(s), hd = 1.4 * Math.abs(s) + 0.4 * Math.abs(c); aabb(x - hw, x + hw, z - hd, z + hd); };
  bench(-9, 9.5, Math.PI * 0.12); bench(9, 9.5, -Math.PI * 0.12); bench(-9.5, -7, Math.PI * 0.82); bench(9.5, -7, -Math.PI * 0.82);
  // rocks near stairs
  const rockM = M(0xc9bfc2, { roughness: 0.95 }); const rocks = new THREE.Group(); root.add(rocks);
  [[-8, -17.5, 1.5], [-9.6, -19.5, 1.0], [8, -17.5, 1.4], [9.8, -20, 1.1], [-7.2, -15.2, 0.8], [7.4, -15, 0.8]].forEach(([x, z, s]) => { add(rocks, new THREE.DodecahedronGeometry(s, 0), rockM, x, s * 0.5, z, { rot: [R(), R(), R()], scale: [1, 0.7, 1] }); circle(x, z, s * 0.9); });
  mergeStatic(rocks);
  // ---------------- distant scenery ----------------
  const far = new THREE.Group(); root.add(far);
  const mcols = [0x9b86b8, 0x8f7aa8, 0xa88fb4, 0x7f6f9c, 0xb09cc2];
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + R() * 0.2; const rr = 190 + R() * 60; const h = 38 + R() * 46; const m = new THREE.Mesh(new THREE.ConeGeometry(30 + R() * 30, h, 7 + Math.floor(R() * 3)), new THREE.MeshLambertMaterial({ color: mcols[i % 5], flatShading: true })); m.position.set(Math.cos(a) * rr, h / 2 - 2, -5 + Math.sin(a) * rr * 0.9); m.rotation.y = R() * 6; far.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(11 + R() * 5, h * 0.3, 7), new THREE.MeshLambertMaterial({ color: 0xf2e9f4, flatShading: true })); cap.position.set(m.position.x, h * 0.88 - 2, m.position.z); far.add(cap); }
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2 + R() * 0.2; const rr = 110 + R() * 40; const h = 8 + R() * 10; const m = new THREE.Mesh(new THREE.SphereGeometry(22 + R() * 14, 14, 8, 0, 6.28, 0, 1.4), new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(0.27 + R() * 0.05, 0.38, 0.55) })); m.position.set(Math.cos(a) * rr * 1.1, -4, -5 + Math.sin(a) * rr); m.scale.y = 0.5; far.add(m); }
  const fcast = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); const bm = M(0xeedcc4, { roughness: 0.9 }), pm = M(0x8a5aab, { roughness: 0.6 }); box(g, 14, 8, 8, bm, 0, 4, 0); for (const sx of [-6, 6]) { cyl(g, 1.8, 2, 13, bm, sx, 6.5, 2); add(g, new THREE.ConeGeometry(2.3, 3.5, 10), pm, sx, 14.8, 2); } add(g, new THREE.SphereGeometry(3.4, 14, 8, 0, 6.28, 0, 1.57), pm, 0, 8, 0); for (let i = -3; i <= 3; i++) box(g, 1.2, 1, 1.2, bm, i * 2, 8.5, 3.6); far.add(g); return g; };
  [[-80, -55, 1.2], [75, -60, 1.1], [0, -100, 1.6], [-110, 5, 1.2], [112, 0, 1.2], [-70, 70, 1.0], [80, 72, 1.0], [-45, -80, 1.0], [48, -85, 1.0]].forEach(([x, z, s]) => { const g = fcast(x, z, s); g.rotation.y = Math.atan2(-x, -z) * 0.3; });
  far.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  // clouds
  world.clouds = [];
  for (let i = 0; i < 12; i++) { const s = sprite(tx.cloud, 70 + R() * 60, (R() - 0.5) * 420, 70 + R() * 40, -60 - R() * 140, 0.85, THREE.NormalBlending); s.scale.y = s.scale.x * 0.5; s.material.fog = false; root.add(s); world.clouds.push(s); }
  // butterflies
  const bcols = [0xff9ac8, 0xffe27a, 0xb9a2ff, 0xffffff, 0x8be0ee];
  const wingG = new THREE.PlaneGeometry(0.42, 0.3); wingG.translate(0.21, 0, 0);
  for (let i = 0; i < 20; i++) {
    const g = new THREE.Group(); const col = bcols[i % 5];
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
    const wl = new THREE.Mesh(wingG, mat), wr = new THREE.Mesh(wingG, mat); wr.scale.x = -1; wl.rotation.x = wr.rotation.x = -Math.PI / 2;
    const hl = new THREE.Group(), hr = new THREE.Group(); hl.add(wl); hr.add(wr); g.add(hl, hr); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2, 2, 4), new THREE.MeshBasicMaterial({ color: 0x4a2a5a })); body.rotation.x = Math.PI / 2; g.add(body);
    const c = i < 8 ? [-26, -4] : i < 14 ? [0, 2] : [R() * 50 - 25, R() * 40 - 15]; const ra = 4 + R() * 7;
    root.add(g); world.butterflies.push({ g, hl, hr, c, ra, sp: 0.25 + R() * 0.3, ph: R() * 6.28, fl: 14 + R() * 6, h: 2 + R() * 2.4 });
  }
  world.paved = paved; world.inPaved = inPaved; world.pathDefs = pathDefs;
  world.fountainPos = FOUNT;
  return world;
}

// ---------------------------------------------------------------
const tmpc = new THREE.Color();
export function updateWorld(world, t, dt, cam, player, pathState) {
  // fountain
  const f = world.fountain;
  for (let i = 0; i < f.pinfo.length; i++) {
    const p = f.pinfo[i]; p.u += dt * p.sp * (p.g === 0 ? 1.0 : 0.8); if (p.u > 1) { p.u -= 1; p.a = Math.random() * 6.28; }
    const u = p.u; let r, y;
    if (p.g === 0) { r = 0.25 * Math.sin(u * 3.14) * 3; y = 4.6 + 1.5 * 4 * u * (1 - u) * 1.3; r = 0.1 + 1.0 * u * 0.4; }
    else if (p.g === 1) { r = 0.5 + 1.8 * u; y = 4.0 + 0.7 * 4 * u * (1 - u) - 1.7 * u; }
    else { r = 1.8 + 2.0 * u; y = 2.4 + 0.9 * 4 * u * (1 - u) - 1.6 * u; }
    f.ppos[i * 3] = Math.cos(p.a) * r; f.ppos[i * 3 + 1] = y; f.ppos[i * 3 + 2] = Math.sin(p.a) * r;
  }
  f.pg.attributes.position.needsUpdate = true;
  const rm = world.water1.material.map; rm.offset.x = (t * 0.02) % 1; rm.offset.y = (t * 0.015) % 1;
  world.water1.material.emissiveIntensity = 0.15 + Math.sin(t * 2) * 0.05;
  // trees sway (instances)
  const { recs, T, foliage, dm } = world.trees; let bi = 0;
  for (const tr of recs) {
    const cf = T[tr.type]; const sw = Math.sin(t * 0.9 + tr.ph) * 0.07, sw2 = Math.cos(t * 0.7 + tr.ph * 1.3) * 0.05;
    const gy = groundY(tr.x, tr.z);
    for (const b of cf.blobs) {
      const h = b[1] / 6; dm.position.set(tr.x + (b[0] + sw * b[1] * 0.9) * tr.s, gy + b[1] * tr.s, tr.z + (b[2] + sw2 * b[1] * 0.9) * tr.s);
      dm.scale.set(b[3] * tr.s * (1 + Math.sin(t * 1.4 + bi) * 0.012), (b[4] || b[3]) * tr.s * (1 + Math.cos(t * 1.1 + bi) * 0.012), b[3] * tr.s); dm.rotation.set(0, 0, 0); dm.updateMatrix(); foliage.setMatrixAt(bi++, dm.matrix);
    }
  }
  foliage.instanceMatrix.needsUpdate = true;
  // waves + sway groups + lamps + clouds + armillary
  for (const m of world.waves) { const w = m.userData.wave; if (!w) continue; const pos = m.geometry.attributes.position; if (!m.userData.base) m.userData.base = pos.array.slice(); const b = m.userData.base; for (let i = 0; i < pos.count; i++) { const y = b[i * 3 + 1]; const k = Math.max(0, (-y) / 3); pos.array[i * 3 + 2] = Math.sin(t * 2.2 + w.seed + y * 1.6) * w.amp * (0.3 + k); } pos.needsUpdate = true; }
  for (const s of world.sway) { const d = s.userData.sway; s.rotation.z = Math.sin(t * 1.1 + d.seed) * d.amp; s.rotation.x = Math.cos(t * 0.9 + d.seed) * d.amp * 0.6; }
  for (const l of world.lampGlow) l.material.opacity = 0.62 + Math.sin(t * 3 + l.position.x) * 0.08;
  for (const c of world.clouds) { c.position.x += dt * 0.8; if (c.position.x > 230) c.position.x = -230; }
  if (world.armillary) world.armillary.rotation.y += dt * 0.5;
  // butterflies
  for (const b of world.butterflies) {
    const a = t * b.sp + b.ph; const x = b.c[0] + Math.cos(a) * b.ra + Math.sin(a * 2.3) * 1.5, z = b.c[1] + Math.sin(a * 1.3) * b.ra * 0.8; const y = b.h + Math.sin(a * 3) * 0.6;
    const dx = -Math.sin(a) * b.ra; const dz = Math.cos(a * 1.3) * b.ra * 1.04;
    b.g.position.set(x, y, z); b.g.rotation.y = Math.atan2(dx, dz);
    const fl = Math.sin(t * b.fl + b.ph) * 0.9; b.hl.rotation.z = fl; b.hr.rotation.z = -fl;
  }
  // glowing paths
  for (const [k, p] of Object.entries(world.paths)) {
    const st = pathState[k] || 'dim'; const col = p.dash.instanceColor; const gcol = p.glow.instanceColor;
    for (let i = 0; i < p.n; i++) {
      const u = p.pos[i]; let r, g, b, a;
      if (st === 'active') { const w = 0.55 + 0.45 * Math.sin(t * 4 - u * p.len * 0.9); r = 1; g = 0.82 * (0.6 + w * 0.4); b = 0.35 * (0.5 + w * 0.5); a = 0.6 + w * 0.8; }
      else if (st === 'done') { const w = 0.7 + 0.3 * Math.sin(t * 1.5 - u * 12); r = 0.45 * w; g = 0.95 * w; b = 0.85 * w; a = 0.55; }
      else if (st === 'ring') { const w = 0.6 + 0.4 * Math.sin(t * 2 - u * 30); r = 1; g = 0.85; b = 0.5; a = 0.35 + w * 0.5; }
      else { r = 0.8; g = 0.68; b = 0.95; a = 0.5; }
      tmpc.setRGB(r * a, g * a, b * a); col.setXYZ(i, tmpc.r, tmpc.g, tmpc.b); gcol.setXYZ(i, tmpc.r * 0.9, tmpc.g * 0.8, tmpc.b * 0.6);
    }
    col.needsUpdate = true; gcol.needsUpdate = true;
  }
  // gate animation
  const gt = world.gate; if (gt) { gt.t = Math.min(1, gt.t + dt * 0.55); const e = gt.t * gt.t * (3 - 2 * gt.t); for (const d of world.castle.doors) d.piv.rotation.y = -d.s * e * 1.75; for (const gl of world.castle.glow) gl.material.opacity = e * 0.85; world.castle.gateGlow.material.opacity = e * 0.9; }
  // occluders fade
  if (cam && player) {
    const dir = new THREE.Vector3().subVectors(player, cam.position); const dist = dir.length(); dir.normalize(); const ray = new THREE.Ray(cam.position, dir); const hit = new THREE.Vector3();
    for (const o of world.occluders) {
      const h = ray.intersectBox(o.box, hit); const blocked = h && cam.position.distanceTo(hit) < dist - 0.8; const target = blocked ? 0.22 : 1; o.cur += (target - o.cur) * (1 - Math.exp(-8 * dt));
      for (const m of o.mats) { const tr = o.cur < 0.995; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = o.cur; m.depthWrite = o.cur > 0.6; }
    }
  }
}
export function openGate(world) { if (!world.gate) world.gate = { t: 0 }; }

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { add, sph, cyl, box, M, goldM, glowM, key3D } from './gfx.js';

const SKIN = 0xf6c9a6, HAIR = 0x5a3322, HAIRL = 0x6b4430, WHITE = 0xfffaf2, LAV = 0x9b84b8, LAVD = 0x85709f, CREAM = 0xf5ead0, BEIGE = 0xe3cfa8, SHOE = 0xffffff;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function damp(a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }

export class Girl {
  constructor() {
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body);
    this.phase = 0; this.t = 0; this.blinkT = 2; this.act = null; this.actT = 0; this.facing = 0;
    this.pose = { lean: 0, armR: 0, armL: 0, elbR: 0, elbL: 0, armRz: 0, armLz: 0, headTilt: 0, headNod: 0, jump: 0, crouch: 0 };
    this.build();
    // blob shadow
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), new THREE.MeshBasicMaterial({ color: 0x3a2050, transparent: true, opacity: 0.22, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; this.root.add(sh); this.blob = sh;
  }
  build() {
    const b = this.body;
    const skin = M(SKIN, { roughness: 0.55 }), hair = M(HAIR, { roughness: 0.5 }), hairL = M(HAIRL, { roughness: 0.5 });
    const white = M(WHITE, { roughness: 0.8 }), lav = M(LAV, { roughness: 0.85 }), lavD = M(LAVD, { roughness: 0.85 });
    // --- skirt (long pleated) ---
    this.hips = new THREE.Group(); this.hips.position.y = 0.98; b.add(this.hips);
    const sg = new THREE.CylinderGeometry(0.3, 0.56, 0.86, 36, 6, true);
    const pos = sg.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i); const a = Math.atan2(z, x); const f = 1 + Math.sin(a * 18) * 0.045 * (0.5 - y / 0.8 + 0.5) * 0.6; pos.setX(i, x * f); pos.setZ(i, z * f); }
    sg.computeVertexNormals();
    this.skirt = add(this.hips, sg, new THREE.MeshStandardMaterial({ color: LAV, roughness: 0.9, side: THREE.DoubleSide }), 0, -0.43, 0);
    add(this.hips, new THREE.CylinderGeometry(0.302, 0.302, 0.07, 24), lavD, 0, -0.02, 0);
    // --- shoes ---
    this.shoeL = new THREE.Group(); this.shoeR = new THREE.Group(); b.add(this.shoeL, this.shoeR);
    for (const [g, x] of [[this.shoeL, -0.17], [this.shoeR, 0.17]]) {
      g.position.set(x, 0.1, 0.04);
      add(g, new THREE.SphereGeometry(0.17, 14, 10), M(SHOE, { roughness: 0.5 }), 0, 0, 0.05, { scale: [0.95, 0.62, 1.55] });
      add(g, new THREE.SphereGeometry(0.1, 10, 8), M(0xe6e0f0), 0, 0.02, 0.2, { scale: [1.2, 0.5, 0.7] });
    }
    // --- torso ---
    this.torso = new THREE.Group(); this.torso.position.y = 0.98; b.add(this.torso);
    const blouse = add(this.torso, new THREE.CapsuleGeometry(0.27, 0.22, 6, 16), white, 0, 0.38, 0, { scale: [1, 1, 0.82] });
    const vest = add(this.torso, new THREE.CylinderGeometry(0.28, 0.29, 0.52, 20, 1, true), new THREE.MeshStandardMaterial({ color: LAV, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.27, 0, { scale: [1, 1, 0.84] });
    add(this.torso, new THREE.TorusGeometry(0.29, 0.025, 6, 24), lavD, 0, 0.03, 0, { rot: [Math.PI / 2, 0, 0], scale: [1, 0.84, 1] });
    // collar
    add(this.torso, new THREE.TorusGeometry(0.15, 0.05, 6, 18), white, 0, 0.7, 0, { rot: [Math.PI / 2, 0, 0], scale: [1, 0.85, 1] });
    const vneck = add(this.torso, new THREE.ConeGeometry(0.12, 0.2, 3), white, 0, 0.56, 0.2, { rot: [Math.PI, 0, 0], scale: [1, 0.3, 0.3] }); vneck.visible = false;
    // backpack
    const bp = add(this.torso, new RoundedBoxGeometry(0.48, 0.54, 0.24, 3, 0.08), M(BEIGE, { roughness: 0.8 }), 0, 0.36, -0.33);
    add(this.torso, new RoundedBoxGeometry(0.3, 0.2, 0.1, 3, 0.04), M(0xd5bf93, { roughness: 0.8 }), 0, 0.26, -0.47);
    add(this.torso, new THREE.BoxGeometry(0.34, 0.03, 0.04), M(0xc9a96a), 0, 0.58, -0.46);
    for (const s of [-1, 1]) add(this.torso, new THREE.BoxGeometry(0.07, 0.55, 0.05), M(0xd5bf93), s * 0.15, 0.36, 0.0, { scale: [1, 1, 1] }).position.z = -0.2;
    // neck
    cyl(this.torso, 0.09, 0.1, 0.18, skin, 0, 0.76, 0);
    // --- arms ---
    this.armL = this.mkArm(-1, white, skin); this.armR = this.mkArm(1, white, skin);
    // --- head ---
    this.head = new THREE.Group(); this.head.position.set(0, 0.8, 0); this.torso.add(this.head);
    const hd = add(this.head, new THREE.SphereGeometry(0.4, 28, 22), skin, 0, 0.36, 0.0, { scale: [1.0, 1.0, 0.95] });
    // cheeks blush
    for (const s of [-1, 1]) add(this.head, new THREE.CircleGeometry(0.07, 14), new THREE.MeshBasicMaterial({ color: 0xff9a9a, transparent: true, opacity: 0.5 }), s * 0.2, 0.25, 0.355, { cast: false }).lookAt(s * 0.4, 0.25, 1);
    // eyes
    this.eyes = [];
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.15, 0.33, 0.33); this.head.add(e);
      const white_ = add(e, new THREE.SphereGeometry(0.095, 14, 12), M(0xffffff, { roughness: 0.3 }), 0, 0, 0, { scale: [0.9, 1.05, 0.5], cast: false });
      add(e, new THREE.SphereGeometry(0.07, 14, 12), M(0x3a2214, { roughness: 0.25 }), 0, 0, 0.03, { scale: [1, 1.1, 0.55], cast: false });
      add(e, new THREE.SphereGeometry(0.036, 10, 8), M(0x120804, { roughness: 0.2 }), 0, 0, 0.055, { scale: [1, 1.1, 0.5], cast: false });
      add(e, new THREE.SphereGeometry(0.022, 8, 6), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), s * -0.02 + 0.015, 0.03, 0.072, { cast: false });
      // brow
      add(this.head, new THREE.CapsuleGeometry(0.012, 0.1, 3, 6), hair, s * 0.15, 0.46, 0.35, { rot: [0, 0, Math.PI / 2 - s * 0.1], cast: false });
      // lashes
      add(e, new THREE.CapsuleGeometry(0.01, 0.1, 3, 6), M(0x1a0d06), 0, 0.085, 0.045, { rot: [0, 0, Math.PI / 2], cast: false });
      this.eyes.push(e);
    }
    // nose + mouth
    sph(this.head, 0.022, M(0xeaa88a), 0, 0.24, 0.385, { w: 8, h: 6, cast: false });
    this.mouth = add(this.head, new THREE.TorusGeometry(0.06, 0.011, 6, 14, Math.PI), M(0xb8504a), 0, 0.17, 0.375, { rot: [0, 0, Math.PI], cast: false });
    // hair: cap
    const cap = add(this.head, new THREE.SphereGeometry(0.43, 28, 20, 0, Math.PI * 2, 0, 1.28), hair, 0, 0.38, -0.03, { scale: [1.02, 1.0, 1.02], rot: [-0.18, 0, 0] });
    // side parting bangs (sweep)
    for (const [x, y, z, sx, sy, rz] of [[-0.2, 0.62, 0.28, 0.3, 0.14, 0.5], [0.12, 0.65, 0.27, 0.3, 0.15, -0.4], [0.3, 0.52, 0.2, 0.13, 0.28, -0.2], [-0.33, 0.5, 0.15, 0.12, 0.3, 0.2]])
      add(this.head, new THREE.SphereGeometry(0.5, 12, 10), hair, x, y, z, { scale: [sx, sy, 0.3], rot: [0.3, 0, rz] });
    // long back hair
    add(this.head, new THREE.SphereGeometry(0.46, 20, 16), hair, 0, 0.22, -0.2, { scale: [1.04, 1.25, 0.72] });
    this.hairTail = new THREE.Group(); this.hairTail.position.set(0, 0.0, -0.22); this.head.add(this.hairTail);
    add(this.hairTail, new THREE.CylinderGeometry(0.4, 0.46, 0.7, 18, 1, true), new THREE.MeshStandardMaterial({ color: HAIR, roughness: 0.55, side: THREE.DoubleSide }), 0, -0.25, 0, { scale: [1, 1, 0.62] });
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; sph(this.hairTail, 0.15, i % 2 ? hair : hairL, Math.sin(a) * 0.42, -0.62 - (i % 2) * 0.05, -0.02 - Math.cos(a) * 0.06, { w: 8, h: 6 }); }
    // side locks
    for (const s of [-1, 1]) { add(this.head, new THREE.CapsuleGeometry(0.1, 0.5, 4, 10), hairL, s * 0.38, 0.0, 0.0, { scale: [0.8, 1, 0.8] }); for (let i = 0; i < 3; i++) sph(this.head, 0.1, i % 2 ? hair : hairL, s * (0.37 + i * 0.01), -0.33 - i * 0.05, -0.02, { w: 8, h: 6 }); }
    // cream bow (right side)
    const bow = new THREE.Group(); bow.position.set(0.27, 0.68, 0.1); bow.rotation.z = -0.5; bow.scale.setScalar(1.35); this.head.add(bow);
    const bm = M(CREAM, { roughness: 0.6 });
    for (const s of [-1, 1]) add(bow, new THREE.ConeGeometry(0.13, 0.2, 10), bm, s * 0.12, 0, 0, { rot: [0, 0, -s * Math.PI / 2], scale: [1, 1, 0.5] });
    sph(bow, 0.06, bm, 0, 0, 0.01, { w: 8, h: 6 });
    // ears
    for (const s of [-1, 1]) sph(this.head, 0.07, skin, s * 0.38, 0.3, 0.02, { w: 8, h: 6, cast: false });
    this.root.traverse(o => { if (o.isMesh && o.material && !o.material.isMeshBasicMaterial) { o.castShadow = true; } });
    // golden key prop above head
    this.keyProp = key3D(0xb06de0, 1.1); this.keyProp.visible = false; this.keyProp.position.set(0, 3.3, 0); this.root.add(this.keyProp);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.glow.scale.set(3, 3, 1); this.glow.position.set(0, 3.3, 0); this.root.add(this.glow);
  }
  mkArm(side, white, skin) {
    const sh = new THREE.Group(); sh.position.set(side * 0.33, 0.62, 0); this.torso.add(sh);
    sph(sh, 0.15, white, 0, 0, 0, { w: 12, h: 10 });
    const up = new THREE.Group(); sh.add(up);
    cyl(up, 0.115, 0.13, 0.32, white, 0, -0.17, 0, { seg: 12 });
    const el = new THREE.Group(); el.position.y = -0.33; up.add(el);
    sph(el, 0.12, white, 0, 0, 0, { w: 10, h: 8 });
    cyl(el, 0.1, 0.075, 0.26, white, 0, -0.14, 0, { seg: 12 });
    cyl(el, 0.085, 0.085, 0.04, M(0xffffff), 0, -0.27, 0, { seg: 12 });
    sph(el, 0.085, skin, 0, -0.33, 0, { w: 10, h: 8 });
    return { sh, el };
  }
  // act: 'celebrate' | 'interact' | 'think' | 'key'
  play(name, dur = 1.5, keyColor) {
    this.act = name; this.actT = 0; this.actDur = dur;
    if (name === 'celebrate') { this.keyProp.visible = !!keyColor; if (keyColor) { this.keyProp.children[1].material.color.setHex(keyColor); this.keyProp.children[1].material.emissive.setHex(keyColor); } }
  }
  stop() { this.act = null; this.keyProp.visible = false; }
  update(dt, speed, running) {
    this.t += dt; const t = this.t;
    const p = this.pose;
    const moving = speed > 0.15;
    const k = running ? 13 : 9.5;
    if (moving) this.phase += dt * k * clamp(speed / (running ? 8 : 5), 0.4, 1.4);
    const sw = Math.sin(this.phase), cw = Math.cos(this.phase);
    const amp = moving ? (running ? 1 : 0.62) : 0;
    let tl = { lean: moving ? (running ? 0.2 : 0.06) : 0, armR: 0, armL: 0, elbR: 0, elbL: 0, armRz: 0, armLz: 0, headTilt: 0, headNod: 0, jump: 0, crouch: 0 };
    // walking arms
    tl.armR = -sw * amp * 0.9; tl.armL = sw * amp * 0.9;
    tl.elbR = running ? -1.1 : -0.15 - Math.max(0, -sw) * 0.2 * amp; tl.elbL = running ? -1.1 : -0.15 - Math.max(0, sw) * 0.2 * amp;
    // idle breathing
    const breathe = Math.sin(t * 2.2) * 0.012;
    // actions
    if (this.act) {
      this.actT += dt; const u = this.actT / this.actDur;
      if (u >= 1) { this.stop(); }
      else if (this.act === 'celebrate') {
        tl.jump = Math.abs(Math.sin(this.actT * 6.5)) * 0.55 * (1 - u * 0.4); tl.armR = -2.9; tl.armL = -2.9; tl.armRz = 0.25; tl.armLz = -0.25; tl.elbR = -0.2; tl.elbL = -0.2; tl.headTilt = Math.sin(t * 8) * 0.1; tl.lean = -0.05;
        this.body.rotation.y = damp(this.body.rotation.y, Math.sin(this.actT * 3) * 0.5, 12, dt);
      } else if (this.act === 'interact') {
        const e = Math.sin(u * Math.PI); tl.armR = -1.35 * e; tl.elbR = -0.5 * e; tl.lean = 0.12 * e;
      } else if (this.act === 'think') {
        const e = Math.min(1, this.actT * 3); tl.armR = -2.0 * e; tl.elbR = -2.3 * e; tl.armRz = 0.25 * e; tl.headTilt = 0.18 * e; tl.headNod = -0.05 * e; tl.armL = 0; tl.elbL = -0.3;
      }
    }
    if (this.act !== 'celebrate') this.body.rotation.y = damp(this.body.rotation.y, 0, 10, dt);
    for (const key in tl) p[key] = damp(p[key], tl[key], key === 'jump' ? 30 : 14, dt);
    // apply
    const bob = moving ? Math.abs(sw) * (running ? 0.12 : 0.07) : breathe;
    this.body.position.y = bob + p.jump;
    this.torso.rotation.x = p.lean; this.hips.rotation.x = p.lean * 0.4;
    this.armR.sh.rotation.x = p.armR; this.armR.sh.rotation.z = -p.armRz - 0.08; this.armR.el.rotation.x = p.elbR;
    this.armL.sh.rotation.x = p.armL; this.armL.sh.rotation.z = p.armLz + 0.08; this.armL.el.rotation.x = p.elbL;
    // shoes
    const stride = running ? 0.52 : 0.34;
    const lift = (v) => Math.max(0, v) * (running ? 0.22 : 0.12);
    this.shoeL.position.z = 0.04 + sw * stride * (moving ? 1 : 0); this.shoeL.position.y = 0.1 + (moving ? lift(cw * Math.sign(sw || 1) * 0 + Math.cos(this.phase + 1.57)) : 0);
    this.shoeR.position.z = 0.04 - sw * stride * (moving ? 1 : 0); this.shoeR.position.y = 0.1 + (moving ? lift(Math.cos(this.phase - 1.57)) : 0);
    this.shoeL.rotation.x = moving ? -Math.cos(this.phase) * 0.3 : 0; this.shoeR.rotation.x = moving ? Math.cos(this.phase) * 0.3 : 0;
    // skirt sway
    this.skirt.rotation.x = moving ? sw * 0.06 : 0; this.skirt.scale.x = 1 + (moving ? Math.abs(cw) * 0.05 : 0);
    this.skirt.scale.z = 1 + (moving ? Math.abs(sw) * 0.04 : 0);
    // head
    this.head.rotation.z = p.headTilt; this.head.rotation.x = p.headNod + (moving ? Math.sin(this.phase * 2) * 0.02 : Math.sin(t * 1.3) * 0.012);
    if (!this.act) this.head.rotation.y = Math.sin(t * 0.6) * 0.06;
    this.hairTail.rotation.x = moving ? -0.12 - Math.abs(sw) * 0.1 - (running ? 0.18 : 0) : Math.sin(t * 1.7) * 0.02; this.hairTail.rotation.z = Math.sin(this.phase * 0.5 + 1) * (moving ? 0.07 : 0.01);
    // blink
    this.blinkT -= dt; let bl = 1; if (this.blinkT < 0) { bl = 0.1; if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 3; }
    for (const e of this.eyes) e.scale.y = damp(e.scale.y, bl, 40, dt);
    // mouth by act
    const happy = this.act === 'celebrate';
    this.mouth.scale.set(happy ? 1.4 : 1, happy ? 1.5 : 1, 1);
    // key prop
    if (this.keyProp.visible) { this.keyProp.rotation.y += dt * 3; this.keyProp.position.y = 3.3 + Math.sin(t * 5) * 0.12; this.glow.position.y = this.keyProp.position.y + 0.4; }
    this.blob.scale.setScalar(1 - Math.min(0.3, p.jump * 0.5));
  }
  setFacing(a, dt) {
    let d = a - this.facing; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    this.facing += d * (1 - Math.exp(-14 * dt)); this.root.rotation.y = this.facing;
  }
}

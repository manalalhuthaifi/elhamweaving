import * as THREE from 'three';
import { initTex, tx } from './gfx.js';
import { buildWorld, updateWorld, groundY, SPAWN, openGate } from './world.js';
import { buildLibraryInterior, buildCourtInterior, buildGardenInterior, buildPalaceInterior, setMarker, ZONES } from './interiors.js';
import { Girl } from './character.js';
import { STATIONS, TOTAL_CHALLENGES } from './data.js';
import { UI, arNum } from './ui.js';
import { Input } from './input.js';
import * as AU from './audio.js';
import { loadSave, writeSave, clearSave, defaultSave } from './save.js';

const $ = (id) => document.getElementById(id);
const ENTER_DIST = 7, PICK_DIST = 3.0, PR = 0.7;
const params = new URLSearchParams(location.search); const MANUAL = params.has('manual');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

async function boot() {
  const canvas = $('c'); const lowPower = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('shot') });
  let pr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.6 : 2); renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 700);
  try { await Promise.race([document.fonts.load('700 100px Amiri'), new Promise(r => setTimeout(r, 1800))]); } catch (e) { }
  initTex();
  const world = buildWorld(scene, { shadowSize: lowPower ? 1024 : 2048 });
  const zones = { library: buildLibraryInterior(), court: buildCourtInterior(), garden: buildGardenInterior(), palace: buildPalaceInterior() };
  Object.values(zones).forEach(z => { z.group.visible = false; scene.add(z.group); });
  const girl = new Girl(); girl.glow.material.map = tx.glow; girl.root.scale.setScalar(1.3); scene.add(girl.root);
  const ui = new UI(); const input = new Input($('joy'), $('knob'));
  // bursts
  const NB = 500; const bg = new THREE.BufferGeometry(); const bpos = new Float32Array(NB * 3), bcol = new Float32Array(NB * 3), bvel = new Float32Array(NB * 3), blife = new Float32Array(NB);
  bg.setAttribute('position', new THREE.BufferAttribute(bpos, 3)); bg.setAttribute('color', new THREE.BufferAttribute(bcol, 3));
  const bpts = new THREE.Points(bg, new THREE.PointsMaterial({ map: tx.glowW, vertexColors: true, size: 0.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); bpts.frustumCulled = false; scene.add(bpts);
  let bi = 0; const burst = (x, y, z, color, n = 40, sp = 5) => { const c = new THREE.Color(color); for (let i = 0; i < n; i++) { const k = bi++ % NB; bpos.set([x, y, z], k * 3); const a = Math.random() * 6.28, e = Math.random() * 1.2; bvel.set([Math.cos(a) * sp * Math.random(), 2 + Math.random() * sp, Math.sin(a) * sp * Math.random()], k * 3); bcol.set([c.r, c.g, c.b], k * 3); blife[k] = 1 + Math.random() * 0.8; } };
  const updBurst = (dt) => { let any = false; for (let k = 0; k < NB; k++) { if (blife[k] <= 0) { bpos[k * 3 + 1] = -999; continue; } any = true; blife[k] -= dt; bvel[k * 3 + 1] -= 9 * dt; bpos[k * 3] += bvel[k * 3] * dt; bpos[k * 3 + 1] += bvel[k * 3 + 1] * dt; bpos[k * 3 + 2] += bvel[k * 3 + 2] * dt; } if (any) { bg.attributes.position.needsUpdate = true; } };

  // ---------------- state ----------------
  const G = { mode: 'title', loc: 'city', zone: null, save: loadSave(), busy: false, t: 0, near: null, lastSaveT: 0, titleA: 0, idle: 0, finishedShown: false };
  const P = { x: SPAWN.x, z: SPAWN.z, y: 0, vx: 0, vz: 0, face: Math.PI, speed: 0, running: false };
  const camPos = new THREE.Vector3(0, 20, 40), camLook = new THREE.Vector3();
  const doneSet = () => new Set(G.save.done);
  const stationDone = (i) => { const d = doneSet(); return STATIONS[i].challenges.every(c => d.has(c.id)); };
  const stState = (i) => stationDone(i) ? 'done' : (i === 0 || stationDone(i - 1)) ? 'open' : 'locked';
  const persist = () => writeSave(G.save);
  AU.setMuted(!!G.save.muted); ui.setMutedUI(!!G.save.muted);

  // ---------------- helpers ----------------
  function resolve(cols) {
    for (let it = 0; it < 3; it++) {
      for (const c of cols.circles) { let dx = P.x - c.x, dz = P.z - c.z; let d = Math.hypot(dx, dz); const m = c.r + PR; if (d < m) { if (d < 1e-4) { dx = 1; dz = 0; d = 1; } P.x = c.x + dx / d * m; P.z = c.z + dz / d * m; } }
      for (const b of cols.boxes) {
        const cx = clamp(P.x, b.minx, b.maxx), cz = clamp(P.z, b.minz, b.maxz); const dx = P.x - cx, dz = P.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 < PR * PR) {
          if (d2 > 1e-8) { const d = Math.sqrt(d2); P.x = cx + dx / d * PR; P.z = cz + dz / d * PR; }
          else { const l = P.x - b.minx, r = b.maxx - P.x, t = P.z - b.minz, bt = b.maxz - P.z; const m = Math.min(l, r, t, bt); if (m === l) P.x = b.minx - PR; else if (m === r) P.x = b.maxx + PR; else if (m === t) P.z = b.minz - PR; else P.z = b.maxz + PR; }
        }
      }
    }
  }
  const curCols = () => G.loc === 'city' ? world.colliders : zones[G.zone].world.colliders;
  function placePlayer(x, z, face) { P.x = x; P.z = z; P.vx = P.vz = 0; P.y = G.loc === 'city' ? groundY(x, z) : 0; if (face !== undefined) { P.face = face; girl.facing = face; } girl.root.position.set(P.x, P.y, P.z); girl.root.rotation.y = P.face; }
  function snapCamera() { const t = new THREE.Vector3(P.x, P.y + 1.2, P.z); const o = camOffset(); camPos.copy(t).add(o); camera.position.copy(camPos); camLook.set(P.x, P.y + 1, P.z - 1.5); camera.lookAt(camLook); }
  function camOffset() { const asp = camera.aspect; const f = clamp(Math.max(1, 1.18 / asp), 1, 2.3); const v = new THREE.Vector3(0, 21 * f, 12.5 * f); return v; }

  function distToStation(st) {
    if (st.circle) return Math.max(0, Math.hypot(P.x - st.circle.x, P.z - st.circle.z) - st.circle.r);
    const b = st.box; const cx = clamp(P.x, b.minx, b.maxx), cz = clamp(P.z, b.minz, b.maxz); return Math.hypot(P.x - cx, P.z - cz);
  }
  function pathStates() { const s = { ring: 'ring' }; ['library', 'court', 'garden', 'palace'].forEach((id, i) => { const st = stState(i); s[id] = st === 'done' ? 'done' : st === 'open' ? 'active' : 'dim'; }); return s; }
  function objective() {
    if (G.loc !== 'city') {
      const st = STATIONS.find(s => s.id === G.zone), d = doneSet(); const n = st.challenges.filter(c => d.has(c.id)).length;
      if (n < 5) { if (G.zone === 'library' && !G.save.letters.includes('ب') && G.save.letters.length < 4 && !d.has('lib1')) return `اجمعي أجزاء الكلمة (${arNum(G.save.letters.length)}/٤) ثم افتحي المخطوطات`; return `أنجزي التحديات: ${arNum(n)} من ٥`; }
      if (G.zone === 'palace') return G.save.finished ? 'أحسنتِ! الكنز لكِ' : 'افتحي صندوق الكنز!'; return 'اخرجي إلى المدينة';
    }
    for (let i = 0; i < 4; i++) { if (!stationDone(i)) return stState(i) === 'locked' ? 'أكملي المحطة السابقة' : `اتجهي إلى ${STATIONS[i].name} (المحطة ${arNum(i + 1)})`; }
    return G.save.finished ? 'أنتِ صانعة البيان! تجوّلي كما تشائين' : 'ارجعي إلى قصر الأسرار وافتحي الكنز';
  }
  function refresh() { ui.refresh(G.save, doneSet()); ui.setObjective(objective()); updateMarkers(); }
  function updateMarkers() {
    if (G.loc === 'city') return; const z = zones[G.zone]; const d = doneSet(); const st = STATIONS.find(s => s.id === G.zone); const all = st.challenges.every(c => d.has(c.id));
    z.interactables.forEach(it => {
      if (it.kind === 'challenge') { const ch = st.challenges[it.idx]; let s = d.has(ch.id) ? 'done' : 'todo'; if (G.zone === 'library' && it.idx === 0 && !d.has('lib1') && G.save.letters.length < 4) s = 'locked'; setMarker(it.marker, s); }
      else if (it.kind === 'chest') setMarker(it.marker, G.save.finished ? 'done' : all ? 'todo' : 'locked');
    });
    if (G.zone === 'library') { z.pickups.forEach(p => { p.got = G.save.letters.includes(p.id); p.mesh.visible = !p.got; }); ui.setLetters(['ب', 'ي', 'ا', 'ن'], G.save.letters); } else ui.setLetters(null);
    if (G.zone === 'palace' && G.save.finished && z.chest) { z.chest.userData.opening = true; z.chest.userData.open = 1; z.chest.userData.lid.rotation.x = -1.9; z.chest.userData.glow.material.opacity = 0.9; }
  }

  // ---------------- flow ----------------
  async function startGame(name) {
    AU.resume(); AU.startMusic(); G.save.name = name; G.save.started = true; persist();
    await ui.fade(true); ui.hide('title'); ui.show('hud'); G.mode = 'play'; G.loc = 'city'; world.root.visible = true; placePlayer(SPAWN.x, SPAWN.z, Math.PI); snapCamera(); refresh(); await ui.fade(false);
    if (!G.save.seenIntro) {
      G.busy = true; G.save.seenIntro = true; persist();
      await ui.dialog({ text: `أهلًا يا ${name}! أمامكِ أربع محطات تحمل أسرار اللغة العربية. اجتازي التحديات واجمعي المفاتيح لتصلي إلى الكنز الأخير.`, face: 'face_happy', name });
      G.busy = false;
    }
  }
  async function continueGame() {
    AU.resume(); AU.startMusic(); await ui.fade(true); ui.hide('title'); ui.show('hud'); G.mode = 'play'; G.loc = 'city'; world.root.visible = true;
    const p = G.save.pos; if (p && Math.hypot(p[0] - 0, p[1] - 0) < 80 && !(G.save.zone && G.save.zone !== 'city')) placePlayer(p[0], p[1], Math.PI); else { const st = world.stations[G.save.zone && G.save.zone !== 'city' ? G.save.zone : 'library']; placePlayer(st.approach[0], st.approach[1], Math.PI); }
    G.save.zone = 'city'; snapCamera(); refresh(); await ui.fade(false);
  }
  async function enterZone(id) {
    G.busy = true; await ui.fade(true);
    G.loc = 'zone'; G.zone = id; world.root.visible = false; Object.entries(zones).forEach(([k, z]) => z.group.visible = k === id);
    const z = zones[id]; placePlayer(z.world.spawn[0], z.world.spawn[1], Math.PI); snapCamera(); G.save.zone = id; refresh(); persist(); ui.setLetters(null); updateMarkers(); AU.sfx('whoosh');
    await ui.fade(false);
    const st = STATIONS.find(s => s.id === id); G.save.seen = G.save.seen || []; 
    if (!G.save.seen.includes(id)) { G.save.seen.push(id); persist(); await ui.dialog({ text: st.intro, face: 'face_wow', name: st.name }); }
    G.busy = false;
  }
  async function exitZone() {
    G.busy = true; const id = G.zone; await ui.fade(true);
    zones[id].group.visible = false; G.loc = 'city'; G.zone = null; world.root.visible = true; const st = world.stations[id]; placePlayer(st.approach[0], st.approach[1], Math.PI); snapCamera(); G.save.zone = 'city'; ui.setLetters(null); refresh(); persist(); AU.sfx('whoosh');
    await ui.fade(false); G.busy = false;
  }
  async function tryEnterStation(i) {
    const st = STATIONS[i], s = stState(i);
    if (s === 'locked') { ui.toast('هذه المحطة مغلقة. أكملي المحطة السابقة أولًا.'); AU.sfx('bad'); return; }
    G.busy = true; girl.play('interact', 0.6); AU.sfx('click');
    if (st.id === 'palace') {
      if (!world.gate) { openGate(world); AU.sfx('door'); burst(0, 5, -27, 0xffe08a, 60, 6); await new Promise(r => setTimeout(r, 1700)); }
    }
    G.busy = false; await enterZone(st.id);
  }
  async function doChallenge(it) {
    const st = STATIONS.find(s => s.id === G.zone), ch = st.challenges[it.idx], d = doneSet();
    if (d.has(ch.id)) { ui.toast('أنجزتِ هذا التحدي من قبل ✓'); return; }
    if (G.zone === 'library' && it.idx === 0 && G.save.letters.length < 4) { ui.toast(`اجمعي أجزاء الكلمة أولًا (${arNum(G.save.letters.length)}/٤)`); AU.sfx('bad'); return; }
    G.busy = true; girl.play('think', 30);
    const ok = await ui.openChallenge({ station: st, index: it.idx, total: st.challenges.length, ch, doneIds: st.challenges.map(c => d.has(c.id)) });
    girl.stop();
    if (!ok) { G.busy = false; return; }
    G.save.done.push(ch.id); persist(); refresh();
    burst(it.x, 3, it.z, 0x6fe0a8, 50, 4); girl.play('celebrate', 1.4);
    const all = st.challenges.every(c => doneSet().has(c.id));
    if (all) {
      await new Promise(r => setTimeout(r, 900)); AU.sfx('key'); girl.play('celebrate', 3.4, st.keyColor); burst(P.x, 3.3, P.z, st.keyColor, 120, 7); ui.confetti();
      const last = st.id === 'palace';
      await ui.keyReward(st, last ? 'اكتملت مفاتيحكِ الأربعة! افتحي صندوق الكنز لتحصلي على لقب «صانعة البيان».' : `أنجزتِ ${st.name}! ${nextHint(st.id)}`);
      girl.stop(); refresh(); G.busy = false;
      if (!last) await exitZone(); else { ui.toast('اتجهي إلى صندوق الكنز عند المنصّة'); }
      return;
    }
    G.busy = false;
  }
  const nextHint = (id) => { const i = STATIONS.findIndex(s => s.id === id); const n = STATIONS[i + 1]; return n ? `المحطة التالية: ${n.name}.` : ''; };
  async function openChest() {
    const st = STATIONS[3]; const z = zones.palace;
    if (!st.challenges.every(c => doneSet().has(c.id))) { ui.toast('أنجزي تحديات القصر الخمسة أولًا'); AU.sfx('bad'); return; }
    if (G.save.finished) { if (!ui.el.cert.classList.contains('hidden')) return; ui.toast('الكنز لكِ يا صانعة البيان ✨'); showCert(); return; }
    G.busy = true; girl.play('interact', 0.8); z.chest.userData.opening = true; AU.sfx('door');
    await new Promise(r => setTimeout(r, 900)); AU.sfx('fan'); girl.play('celebrate', 5); ui.confetti();
    for (let i = 0; i < 6; i++) setTimeout(() => burst(P.x + (Math.random() - 0.5) * 4, 2.5 + Math.random(), -7 + Math.random() * 2, [0xffd45e, 0xff9ad2, 0x7fe8e8, 0xc59be8][i % 4], 70, 8), i * 250);
    await new Promise(r => setTimeout(r, 2600)); G.save.finished = true; persist(); refresh();
    await showCert(); G.busy = false;
  }
  async function showCert() { const url = await ui.makeCertificate(G.save.name || 'صديقتي'); ui.showCertificate(url); }

  function interact() {
    if (G.mode !== 'play') return; if (ui.dialogOpen()) { ui.closeDialog(); return; } if (G.busy) return; AU.resume();
    if (G.loc === 'city') { if (G.near && G.near.kind === 'station') tryEnterStation(G.near.index); }
    else if (G.near) {
      girl.play('interact', 0.6); const it = G.near.item;
      if (it.kind === 'exit') exitZone(); else if (it.kind === 'challenge') doChallenge(it); else if (it.kind === 'chest') openChest();
    }
  }
  input.onInteract = interact; $('actBtn').addEventListener('click', interact); $('stBtn').addEventListener('click', interact);
  input.onMenu = () => { if (G.mode === 'play') toggleMenu(); };
  function toggleMenu(force) { const o = $('menuOverlay'); const open = force !== undefined ? force : o.classList.contains('hidden'); o.classList.toggle('hidden', !open); G.busy = open || G.busy; if (!open) G.busy = false; input.enabled = !open; }
  $('btnMenu').addEventListener('click', () => toggleMenu(true)); $('mResume').addEventListener('click', () => toggleMenu(false));
  const toggleSound = () => { G.save.muted = !G.save.muted; AU.setMuted(G.save.muted); ui.setMutedUI(G.save.muted); persist(); };
  $('btnSound').addEventListener('click', toggleSound); $('mSound').addEventListener('click', toggleSound);
  const fsEl = document.documentElement; const canFS = !!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen);
  const toggleFS = () => { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else if (canFS) { const p = (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl); if (p && p.catch) p.catch(() => { }); } else ui.toast('للحصول على ملء الشاشة أضيفي الصفحة إلى الشاشة الرئيسية'); };
  $('btnFull').addEventListener('click', toggleFS); $('mFull').addEventListener('click', toggleFS);
  $('mHome').addEventListener('click', async () => { toggleMenu(false); await ui.fade(true); goTitle(); await ui.fade(false); });
  $('mReset').addEventListener('click', async () => { if (!confirm('سيتم مسح تقدمكِ والبدء من جديد. هل أنتِ متأكدة؟')) return; clearSave(); G.save = defaultSave(); toggleMenu(false); await ui.fade(true); goTitle(); await ui.fade(false); });
  $('certClose').addEventListener('click', () => ui.hide('certOverlay'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });

  function goTitle() {
    G.mode = 'title'; G.busy = false; G.loc = 'city'; G.zone = null; world.root.visible = true; Object.values(zones).forEach(z => z.group.visible = false);
    ui.hide('hud'); ui.hide('dialog'); ui.hide('chOverlay'); ui.hide('certOverlay'); ui.show('title'); placePlayer(SPAWN.x, SPAWN.z - 2, 0);
    const s = G.save; $('nameIn').value = s.name || ''; const has = s.started && (s.done.length > 0 || s.seenIntro);
    $('contBtn').classList.toggle('hidden', !has); $('newBtn').classList.toggle('hidden', !has); $('startBtn').textContent = has ? 'بدء رحلة جديدة' : 'ابدئي المغامرة'; $('startBtn').classList.toggle('big', !has);
    if (document.body.classList.contains('touch')) $('ctrlHint').textContent = 'حرّكي العصا للمشي · أبعديها للركض · زر التفاعل عند الاقتراب';
  }
  $('startBtn').addEventListener('click', () => {
    const n = $('nameIn').value.trim(); if (!n) { $('nameIn').focus(); ui.toast('اكتبي اسمكِ أولًا ✏️'); return; }
    if (G.save.started && (G.save.done.length || G.save.seenIntro)) { const keep = G.save.muted; G.save = defaultSave(); G.save.muted = keep; }
    startGame(n);
  });
  $('contBtn').addEventListener('click', () => { const n = $('nameIn').value.trim() || G.save.name; if (n) G.save.name = n; continueGame(); });
  $('newBtn').addEventListener('click', () => { if (!confirm('سيتم مسح التقدم السابق. متابعة؟')) return; const keep = G.save.muted; clearSave(); G.save = defaultSave(); G.save.muted = keep; goTitle(); });
  $('nameIn').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') $('startBtn').click(); });
  $('nameIn').addEventListener('keyup', (e) => e.stopPropagation());

  // ---------------- resize ----------------
  function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); $('rotateTip').classList.toggle('hidden', !(h > w && G.mode === 'play' && document.body.classList.contains('touch'))); }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); resize();

  // ---------------- update ----------------
  const tmpV = new THREE.Vector3();
  let stepAcc = 0, lastStepIdx = 0, frames = 0, tAcc = 0;
  function update(dt) {
    G.t += dt;
    const playing = G.mode === 'play';
    // movement
    let mv = { x: 0, z: 0, mag: 0, run: false }; if (playing && !G.busy) mv = input.get();
    const maxSp = mv.run ? 8.8 : 4.9; const tgt = mv.mag > 0 ? maxSp * (mv.run ? 1 : Math.max(0.55, mv.mag)) : 0;
    const tvx = mv.x * tgt, tvz = mv.z * tgt; const k = mv.mag > 0 ? 9 : 12;
    P.vx += (tvx - P.vx) * (1 - Math.exp(-k * dt)); P.vz += (tvz - P.vz) * (1 - Math.exp(-k * dt));
    const ox = P.x, oz = P.z; if (playing || G.mode === 'title') {
      const steps = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vz) * dt / 0.25)); for (let i = 0; i < steps; i++) { P.x += P.vx * dt / steps; P.z += P.vz * dt / steps; if (playing) resolve(curCols()); }
    }
    const moved = Math.hypot(P.x - ox, P.z - oz); P.speed += (moved / Math.max(dt, 1e-4) - P.speed) * (1 - Math.exp(-14 * dt)); P.running = mv.run || P.speed > 6.2;
    const gy = G.loc === 'city' ? groundY(P.x, P.z) : 0; P.y += (gy - P.y) * (1 - Math.exp(-18 * dt));
    if (mv.mag > 0 && P.speed > 0.3) { const a = Math.atan2(P.vx, P.vz); girl.setFacing(a, dt); P.face = girl.facing; } else girl.setFacing(P.face, dt);
    girl.root.position.set(P.x, P.y, P.z); girl.update(dt, P.speed, P.running);
    const si = Math.floor(girl.phase / Math.PI); if (P.speed > 0.6 && si !== lastStepIdx) { lastStepIdx = si; AU.sfx('step'); } else if (P.speed <= 0.6) lastStepIdx = si;
    // idle think
    if (playing && !G.busy) { if (P.speed < 0.2 && input.idleSeconds() > 8 && !girl.act) girl.play('think', 2.6); if (mv.mag > 0 && girl.act === 'think') girl.stop(); }
    // pickups, near detection
    G.near = null; let label = null; let hint = null, act = null;
    if (playing && !G.busy) {
      if (G.loc === 'city') {
        let best = null, bd = 1e9; STATIONS.forEach((s, i) => { const d = distToStation(world.stations[s.id]); if (d < ENTER_DIST && d < bd) { bd = d; best = i; } });
        if (best !== null) { const s = STATIONS[best], state = stState(best); G.near = { kind: 'station', index: best }; label = { no: `المحطة ${arNum(best + 1)} من ٤`, name: s.name, locked: state === 'locked', btn: state === 'locked' ? 'مغلقة' : state === 'done' ? 'زيارة مجددًا' : (s.id === 'palace' ? 'افتحي البوابة' : 'ادخلي') }; act = state === 'locked' ? null : 'ادخلي'; if (state === 'locked') hint = 'أكملي المحطة السابقة لفتحها'; }
      } else {
        const z = zones[G.zone]; let best = null, bd = 2.9;
        z.interactables.forEach(it => { const d = Math.hypot(P.x - it.x, P.z - it.z); if (d < bd) { bd = d; best = it; } });
        if (z.pickups) z.pickups.forEach(p => { if (!p.got && Math.hypot(P.x - p.x, P.z - p.z) < 1.5) { p.got = true; p.mesh.visible = false; G.save.letters.push(p.id); persist(); AU.sfx('pick'); burst(p.x, 1.6, p.z, 0xffd45e, 30, 4); ui.toast(`حصلتِ على الحرف «${p.id}» (${arNum(G.save.letters.length)}/٤)`, 1800); ui.setLetters(['ب', 'ي', 'ا', 'ن'], G.save.letters); updateMarkers(); ui.setObjective(objective()); if (G.save.letters.length === 4) { girl.play('celebrate', 1.2); AU.sfx('ok'); ui.toast('اكتملت الحروف! افتحي المخطوطة الأولى في وسط الدار', 3200); } } });
        if (best) { G.near = { kind: 'item', item: best }; const done = best.kind === 'challenge' && doneSet().has(STATIONS.find(s => s.id === G.zone).challenges[best.idx].id); hint = best.label + (done ? ' ✓' : ''); act = best.kind === 'exit' ? 'خروج' : best.kind === 'chest' ? 'افتحي' : done ? null : 'افتحي'; }
      }
    }
    ui.setHint(hint); ui.setAct(act);
    // markers anim
    if (G.loc === 'zone') { const z = zones[G.zone]; z.interactables.forEach(it => { const u = it.marker.userData; u.dia.position.y = u.y + Math.sin(G.t * 2.4 + it.x) * 0.22; u.dia.rotation.y = G.t * 2; u.ring.scale.setScalar(1 + Math.sin(G.t * 3 + it.x) * 0.08 + (G.near && G.near.item === it ? 0.15 : 0)); u.dia.visible = u.state !== 'done' || it.kind === 'exit'; });
      if (z.pickups) z.pickups.forEach(p => { if (p.mesh.visible) { p.mesh.rotation.y = Math.sin(G.t * 1.4 + p.x) * 0.5; p.mesh.position.y = 1.7 + Math.sin(G.t * 2 + p.x) * 0.25; } });
      z.anim.forEach(a => a.update ? a.update(G.t, dt) : null); if (z.chestUpdate) z.chestUpdate(G.t, dt);
      z.sway && z.sway.forEach(s => { const d = s.userData.sway; s.rotation.z = Math.sin(G.t * 1.1 + d.seed) * d.amp; });
    }
    // camera
    let target;
    if (G.mode === 'title') {
      G.titleA += dt * 0.12; const a = Math.sin(G.titleA) * 0.6; target = new THREE.Vector3(Math.sin(a) * 40, 27 + Math.sin(G.titleA * 0.7) * 2, 4 + Math.cos(a) * 42); camPos.lerp(target, 1 - Math.exp(-2 * dt)); camera.position.copy(camPos); camLook.set(0, 3, -2); camera.lookAt(camLook);
      sunFollow(0, 0, 4);
    } else {
      const t = tmpV.set(P.x, P.y + 1.2, P.z); const off = camOffset(); const want = t.clone().add(off);
      if (G.loc === 'zone') { const b = zones[G.zone].world.bounds; want.x = clamp(want.x, b.minx + 6, b.maxx - 6); }
      camPos.lerp(want, 1 - Math.exp(-6 * dt)); camera.position.copy(camPos); camLook.lerp(tmpV.set(camPos.x, P.y + 1.0, P.z - 1.5), 1 - Math.exp(-8 * dt)); camera.lookAt(camLook);
      sunFollow(P.x, P.y, P.z);
    }
    // world
    if (world.root.visible) updateWorld(world, G.t, dt, G.mode === 'title' ? null : camera, new THREE.Vector3(P.x, P.y + 1.5, P.z), pathStates());
    updBurst(dt);
    // label & minimap
    if (playing && label) { tmpV.set(...world.stations[STATIONS[G.near.index].id].anchor).project(camera); ui.placeLabel(label, (tmpV.x * 0.5 + 0.5) * innerWidth, (-tmpV.y * 0.5 + 0.5) * innerHeight); } else ui.placeLabel(null);
    if (playing && frames % 3 === 0) drawMini();
    if (playing && G.t - G.lastSaveT > 3) { G.lastSaveT = G.t; if (G.loc === 'city') G.save.pos = [P.x, P.z]; persist(); }
    frames++;
  }
  function sunFollow(x, y, z) { world.sun.position.set(x + world.sunOffset.x, y + world.sunOffset.y, z + world.sunOffset.z); world.sun.target.position.set(x, y, z); }
  function drawMini() {
    const d = { mode: G.loc === 'city' ? 'city' : 'zone', player: { x: P.x, z: P.z, rot: P.face }, points: [], paths: [], bounds: null }; const cur = STATIONS.findIndex((s, i) => stState(i) === 'open');
    if (G.loc === 'city') {
      d.bounds = { minx: -43, maxx: 43, minz: -41, maxz: 30 }; const colors = ['#8b5fbf', '#d9a21f', '#3fbfbf', '#e0559a'];
      STATIONS.forEach((s, i) => { const st = world.stations[s.id]; const c = st.circle ? [st.circle.x, st.circle.z] : [(st.box.minx + st.box.maxx) / 2, (st.box.minz + st.box.maxz) / 2]; d.points.push({ x: c[0], z: c[1], label: arNum(i + 1), color: colors[i], state: stState(i) === 'locked' ? 'locked' : stState(i) === 'done' ? 'done' : 'open', target: i === cur }); });
      d.paths = [world.pathDefs.library.pts, world.pathDefs.court.pts, world.pathDefs.garden.pts, world.pathDefs.palace.pts];
    } else { const z = zones[G.zone]; d.bounds = z.world.bounds; z.interactables.forEach(it => d.points.push({ x: it.x, z: it.z, small: true, state: it.marker.userData.state === 'done' ? 'done' : it.marker.userData.state === 'locked' ? 'locked' : 'open', color: it.kind === 'exit' ? '#ffffff' : '#d9a21f' })); }
    ui.drawMini(d);
  }
  function render() { renderer.render(scene, camera); }
  // adaptive quality
  let slow = 0; function adapt(dt) { if (dt > 0.034) slow++; else slow = Math.max(0, slow - 0.5); if (slow > 40 && pr > 1) { pr = Math.max(1, pr * 0.8); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); slow = 0; } }
  let last = performance.now();
  function loop(now) { requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; adapt(dt); update(dt); render(); }
  // ---------------- boot ----------------
  goTitle(); snapCamera(); camPos.set(0, 27, 46);
  $('loading').classList.add('done'); setTimeout(() => $('loading').remove(), 800);
  if (!MANUAL) requestAnimationFrame(loop);
  // debug hooks
  window.__game = { G, P, world, zones, girl, camera, scene, renderer, ui, input, doneSet, stState,
    advance(n = 1, dt = 1 / 30, r = true) { for (let i = 0; i < n; i++) update(dt); if (r) render(); }, render, teleport(x, z) { placePlayer(x, z); snapCamera(); }, enterZone, exitZone, interact, startGame, doChallenge, openChest, burst, refresh, persist,
    press(vx, vz, run = false) { input.get = () => ({ x: vx, z: vz, mag: (vx || vz) ? 1 : 0, run }); }, release() { delete input.get; } };
}
boot().catch(e => { console.error(e); const l = document.getElementById('loading'); if (l) l.querySelector('.ld-txt').textContent = 'تعذّر تشغيل اللعبة: ' + e.message; });

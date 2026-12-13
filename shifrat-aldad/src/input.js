export class Input {
  constructor(joy, knob) {
    this.keys = new Set(); this.touch = { x: 0, z: 0, mag: 0 }; this.joy = joy; this.knob = knob; this.onInteract = null; this.onMenu = null; this.enabled = true; this.last = performance.now();
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0; if (isTouch) document.body.classList.add('touch');
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase(); this.last = performance.now();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (e.repeat) { this.keys.add(k); return; }
      this.keys.add(k);
      if (this.enabled && (k === 'e' || k === 'enter' || k === ' ' || k === 'ق' || k === 'f')) this.onInteract && this.onInteract();
      if (k === 'escape' || k === 'p') this.onMenu && this.onMenu();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    let id = null; const R = 46;
    const move = (e) => {
      const r = joy.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy); const k = d > R ? R / d : 1; dx *= k; dy *= k;
      knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / R);
      if (m < 0.12) { this.touch = { x: 0, z: 0, mag: 0 }; return; }
      this.touch = { x: dx / Math.max(1, Math.hypot(dx, dy)), z: dy / Math.max(1, Math.hypot(dx, dy)), mag: m }; this.last = performance.now();
    };
    joy.addEventListener('pointerdown', (e) => { id = e.pointerId; joy.setPointerCapture(id); move(e); e.preventDefault(); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.touch = { x: 0, z: 0, mag: 0 }; knob.style.transform = ''; };
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  }
  // returns {x,z,speedMul,run}
  get() {
    if (!this.enabled) return { x: 0, z: 0, mag: 0, run: false };
    const k = this.keys; let x = 0, z = 0;
    if (k.has('arrowleft') || k.has('a') || k.has('ش')) x -= 1; if (k.has('arrowright') || k.has('d') || k.has('س')) x += 1;
    if (k.has('arrowup') || k.has('w') || k.has('ص')) z -= 1; if (k.has('arrowdown') || k.has('s') || k.has('ي')) z += 1;
    if (x || z) { const l = Math.hypot(x, z); return { x: x / l, z: z / l, mag: 1, run: k.has('shift') }; }
    if (this.touch.mag > 0) return { x: this.touch.x, z: this.touch.z, mag: this.touch.mag, run: this.touch.mag > 0.9 };
    return { x: 0, z: 0, mag: 0, run: false };
  }
  idleSeconds() { return (performance.now() - this.last) / 1000; }
}

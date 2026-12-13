import { sfx } from './audio.js';
import { STATIONS, OK_MSGS, BAD_MSGS, TOTAL_CHALLENGES } from './data.js';

const $ = (id) => document.getElementById(id);
const BASE = import.meta.env.BASE_URL || '/';
export const img = (n) => BASE + 'img/' + n + '.png';
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const AR = ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'];
export const arNum = (n) => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.8-6.3 3.8 1.7-7L2 9.2l7.1-.6z"/></svg>';

export class UI {
  constructor() {
    this.el = { title: $('title'), hud: $('hud'), dialog: $('dialog'), ch: $('chOverlay'), card: $('chCard'), kr: $('keyReward'), cert: $('certOverlay'), menu: $('menuOverlay'), toast: $('toast'), fade: $('fade'), stLabel: $('stLabel'), hint: $('hint'), act: $('actBtn') };
    this.mini = $('mini').getContext('2d'); this.toastT = 0;
    $('keysBox').innerHTML = STATIONS.map(s => `<div class="k" data-k="${s.id}"><img src="${img(s.keyImg)}" alt="${s.keyName}" /></div>`).join('');
    $('pstars').innerHTML = [0, 1, 2, 3].map(() => STAR).join('');
    document.querySelectorAll('button').forEach(b => b.addEventListener('click', () => sfx('click')));
    this.lettersTrayEl = $('lettersTray');
  }
  show(el) { (typeof el === 'string' ? $(el) : el).classList.remove('hidden'); }
  hide(el) { (typeof el === 'string' ? $(el) : el).classList.add('hidden'); }
  toast(msg, ms = 2400) { const t = this.el.toast; t.textContent = msg; t.classList.remove('hidden'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.add('hidden'), ms); }
  fade(on) { return new Promise(r => { this.el.fade.classList.toggle('on', on); setTimeout(r, 480); }); }
  setObjective(t) { $('objTxt').textContent = t; }
  setHint(t) { if (!t) { this.el.hint.classList.add('hidden'); return; } this.el.hint.textContent = t; this.el.hint.classList.remove('hidden'); }
  setAct(label) { if (!label) { this.el.act.classList.add('hidden'); return; } $('actTxt').textContent = label; this.el.act.classList.remove('hidden'); }
  setMutedUI(m) { $('hud').classList.toggle('muted', m); $('mSound').textContent = m ? 'تشغيل الصوت' : 'كتم الصوت'; }
  refresh(save, doneSet) {
    const keys = STATIONS.map(s => s.challenges.every(c => doneSet.has(c.id)));
    document.querySelectorAll('#keysBox .k').forEach((k, i) => k.classList.toggle('got', keys[i]));
    const n = keys.filter(Boolean).length; const done = STATIONS.reduce((a, s) => a + s.challenges.filter(c => doneSet.has(c.id)).length, 0);
    $('pfill').style.width = (done / TOTAL_CHALLENGES * 100) + '%'; $('ptxt').textContent = `التحديات ${arNum(done)} من ${arNum(TOTAL_CHALLENGES)}`;
    document.querySelectorAll('#pstars svg').forEach((s, i) => s.classList.toggle('on', i < n));
  }
  setLetters(list, got) {
    const t = this.lettersTrayEl; if (!list) { t.classList.add('hidden'); return; } t.classList.remove('hidden');
    t.innerHTML = list.map(ch => `<div class="lt ${got.includes(ch) ? 'got' : ''}">${got.includes(ch) ? ch : '؟'}</div>`).join('');
  }
  placeLabel(info, x, y) {
    const L = this.el.stLabel; if (!info) { L.classList.add('hidden'); return; }
    L.classList.remove('hidden'); L.classList.toggle('locked', info.locked); $('stNo').textContent = info.no; $('stName').textContent = info.name; const b = $('stBtn'); b.textContent = info.btn;
    const w = L.offsetWidth || 160, h = L.offsetHeight || 100; const cx = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, x)); const cy = Math.max(h + 70, Math.min(innerHeight - 30, y));
    L.style.left = cx + 'px'; L.style.top = cy + 'px';
  }
  // ---------- dialog ----------
  dialog({ text, face = 'face_happy', name = '', btn = 'حسنًا' }) {
    return new Promise(res => {
      $('dgFace').src = img(face); $('dgName').textContent = name; $('dgText').textContent = text; $('dgBtn').textContent = btn; this.show(this.el.dialog);
      const b = $('dgBtn'); const done = () => { b.removeEventListener('click', done); this.hide(this.el.dialog); res(); }; b.addEventListener('click', done);
      this._dlgClose = done;
    });
  }
  closeDialog() { if (this._dlgClose && !this.el.dialog.classList.contains('hidden')) this._dlgClose(); }
  dialogOpen() { return !this.el.dialog.classList.contains('hidden'); }
  // ---------- challenge ----------
  openChallenge({ station, index, total, ch, doneIds }) {
    return new Promise(res => {
      const card = this.el.card; this.show(this.el.ch);
      const dots = Array.from({ length: total }, (_, i) => `<i class="${doneIds[i] ? 'on' : ''} ${i === index ? 'cur' : ''}"></i>`).join('');
      card.innerHTML = `<button class="ch-x" aria-label="إغلاق">×</button>
        <div class="ch-head"><img id="chFace" src="${img('face_think')}" alt=""/><div><div class="ch-st">${station.name} · التحدي ${arNum(index + 1)} من ${arNum(total)}</div><div class="ch-title">${ch.title}</div></div></div>
        <div class="ch-dots">${dots}</div><div id="chBody"></div><div id="chFb"></div>`;
      const body = card.querySelector('#chBody'), fb = card.querySelector('#chFb'), face = card.querySelector('#chFace');
      const close = (ok) => { this.hide(this.el.ch); res(ok); };
      card.querySelector('.ch-x').onclick = () => close(false);
      const ok = () => {
        sfx('ok'); face.src = img('face_thumb');
        fb.innerHTML = `<div class="fb ok"><b>${OK_MSGS[Math.floor(Math.random() * OK_MSGS.length)]}</b>${ch.explain}</div><div class="fb-actions"><button class="btn-gold" id="chNext">متابعة</button></div>`;
        card.querySelector('#chNext').onclick = () => close(true); card.querySelector('#chNext').focus && card.querySelector('#chNext').focus();
      };
      const bad = (retry) => {
        sfx('bad'); face.src = img('face_worry');
        fb.innerHTML = `<div class="fb bad"><b>${BAD_MSGS[Math.floor(Math.random() * BAD_MSGS.length)]}</b>الإجابة الصحيحة: «${ch.answer}»<br/>${ch.explain}</div><div class="fb-actions"><button class="btn-gold" id="chRetry">حاولي مرة أخرى</button></div>`;
        card.querySelector('#chRetry').onclick = () => { fb.innerHTML = ''; face.src = img('face_think'); retry(); };
      };
      const render = () => {
        if (ch.type === 'arrange') {
          let order = shuffle(ch.letters); while (order.join('') === ch.answer && ch.letters.length > 1) order = shuffle(ch.letters);
          const picked = [];
          body.innerHTML = `<div class="ch-q">${ch.prompt}</div><div class="arr-word" id="arrWord"></div><div class="arr-slots" id="slots"></div><div class="tiles" id="tiles"></div><div class="fb-actions"><button class="btn-purple" id="arrClear">مسح</button><button class="btn-gold" id="arrCheck" disabled>تحقق</button></div>`;
          const slots = body.querySelector('#slots'), tiles = body.querySelector('#tiles'), word = body.querySelector('#arrWord'), check = body.querySelector('#arrCheck');
          const draw = () => {
            slots.innerHTML = ch.letters.map((_, i) => `<div class="slot ${picked[i] ? 'f' : ''}" data-i="${i}">${picked[i] ? picked[i].ch : ''}</div>`).join('');
            tiles.innerHTML = order.map((c, i) => `<button class="tile ${picked.some(p => p.i === i) ? 'used' : ''}" data-i="${i}">${c}</button>`).join('');
            word.textContent = picked.map(p => p.ch).join(''); check.disabled = picked.length < ch.letters.length;
            slots.querySelectorAll('.slot.f').forEach(s => s.onclick = () => { picked.splice(+s.dataset.i, 1); sfx('click'); draw(); });
            tiles.querySelectorAll('.tile').forEach(t => t.onclick = () => { if (picked.length >= ch.letters.length) return; picked.push({ ch: order[+t.dataset.i], i: +t.dataset.i }); sfx('click'); draw(); });
          };
          draw();
          body.querySelector('#arrClear').onclick = () => { picked.length = 0; draw(); };
          check.onclick = () => { if (picked.map(p => p.ch).join('') === ch.answer) { check.disabled = true; tiles.querySelectorAll('button').forEach(b => b.disabled = true); ok(); } else bad(() => { picked.length = 0; draw(); }); };
        } else {
          const opts = shuffle(ch.options);
          body.innerHTML = `<div class="ch-q">${ch.prompt}</div><div class="ch-big ${ch.ltr ? 'ltr' : ''} ${ch.style === 'card' ? 'card' : ''}">${ch.big}</div><div class="opts">${opts.map(o => `<button class="opt">${o}</button>`).join('')}</div>`;
          const btns = [...body.querySelectorAll('.opt')];
          btns.forEach(b => b.onclick = () => {
            btns.forEach(x => x.disabled = true);
            if (b.textContent === ch.answer) { b.classList.add('right'); ok(); }
            else { b.classList.add('wrong'); bad(() => { btns.forEach(x => { x.disabled = false; x.classList.remove('wrong'); }); }); }
          });
        }
      };
      render();
      this._chClose = () => close(false);
    });
  }
  challengeOpen() { return !this.el.ch.classList.contains('hidden'); }
  // ---------- key reward ----------
  keyReward(station, extra) {
    return new Promise(res => {
      $('krImg').src = img(station.keyImg); $('krTitle').textContent = 'حصلتِ على ' + station.keyName + '!'; $('krTxt').textContent = extra || '';
      this.show(this.el.kr); const b = $('krBtn'); const done = () => { b.removeEventListener('click', done); this.hide(this.el.kr); res(); }; b.addEventListener('click', done);
    });
  }
  confetti() {
    const c = $('confetti'); const cols = ['#f0bd45', '#8b5fbf', '#3fbfbf', '#ff9ad2', '#fff0b0', '#b79ae0'];
    for (let i = 0; i < 90; i++) { const e = document.createElement('i'); e.style.left = Math.random() * 100 + '%'; e.style.background = cols[i % cols.length]; e.style.animationDuration = (2.4 + Math.random() * 2.4) + 's'; e.style.animationDelay = Math.random() * 1.2 + 's'; e.style.transform = `rotate(${Math.random() * 360}deg)`; c.appendChild(e); setTimeout(() => e.remove(), 7000); }
  }
  // ---------- certificate ----------
  async makeCertificate(name) {
    const W = 1800, H = 1250; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const load = (src) => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
    const [medal, ...keys] = await Promise.all([load(img('medal')), ...STATIONS.map(s => load(img(s.keyImg)))]);
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#fff8ea'); grd.addColorStop(1, '#f3e1c8'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    // pattern
    g.globalAlpha = 0.08; g.strokeStyle = '#8b5fbf'; g.lineWidth = 2;
    for (let x = 0; x < W; x += 90) for (let y = 0; y < H; y += 90) { g.beginPath(); g.arc(x, y, 38, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 45, y + 45, 38, 0, 7); g.stroke(); }
    g.globalAlpha = 1;
    g.lineWidth = 22; g.strokeStyle = '#5b2a80'; g.strokeRect(30, 30, W - 60, H - 60); g.lineWidth = 8; g.strokeStyle = '#f0bd45'; g.strokeRect(62, 62, W - 124, H - 124); g.lineWidth = 3; g.strokeStyle = '#b79ae0'; g.strokeRect(80, 80, W - 160, H - 160);
    for (const [x, y] of [[80, 80], [W - 80, 80], [80, H - 80], [W - 80, H - 80]]) { g.fillStyle = '#f0bd45'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillStyle = '#5b2a80'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.direction = 'rtl'; g.textBaseline = 'alphabetic';
    const serif = '"Amiri","Noto Naskh Arabic","Traditional Arabic",serif'; const sans = '"Tajawal","Cairo","Segoe UI",sans-serif';
    if (medal) g.drawImage(medal, W / 2 - 100, 110, 200, 195);
    g.fillStyle = '#5b2a80'; g.font = `700 118px ${serif}`; g.fillText('شهادة إنجاز', W / 2, 400);
    g.fillStyle = '#8b5fbf'; g.font = `700 40px ${sans}`; g.fillText('اليوم العالمي للغة العربية', W / 2, 462);
    g.fillStyle = '#3b2352'; g.font = `500 48px ${sans}`; g.fillText('تُمنح الطالبة', W / 2, 560);
    g.fillStyle = '#5b2a80'; let fs = 150; g.font = `700 ${fs}px ${serif}`; while (g.measureText(name).width > W - 420 && fs > 60) { fs -= 6; g.font = `700 ${fs}px ${serif}`; }
    g.fillText(name, W / 2, 705);
    g.strokeStyle = '#f0bd45'; g.lineWidth = 5; g.beginPath(); g.moveTo(W / 2 - 420, 740); g.lineTo(W / 2 + 420, 740); g.stroke();
    g.fillStyle = '#3b2352'; g.font = `500 44px ${sans}`; g.fillText('لقب', W / 2, 810);
    const bw = 620, bh = 120; const bg = g.createLinearGradient(0, 830, 0, 830 + bh); bg.addColorStop(0, '#9b6fd0'); bg.addColorStop(1, '#5b2a80');
    g.fillStyle = bg; g.beginPath(); g.roundRect(W / 2 - bw / 2, 830, bw, bh, 60); g.fill(); g.lineWidth = 6; g.strokeStyle = '#f0bd45'; g.stroke();
    g.fillStyle = '#ffe9a0'; g.font = `700 82px ${serif}`; g.fillText('صانعة البيان', W / 2, 920);
    g.fillStyle = '#3b2352'; g.font = `500 38px ${sans}`;
    const txt = 'لاجتيازها رحلة «شفرة الضاد» بنجاح وجمعها مفاتيح المعرفة والفصاحة والبلاغة والإبداع في مدينة اللغة العربية.';
    const words = txt.split(' '); let line = '', y = 1030; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 520) { g.fillText(line, W / 2, y); y += 56; line = w; } else line = t; } g.fillText(line, W / 2, y);
    keys.forEach((k, i) => { if (k) g.drawImage(k, W / 2 + (i - 1.5) * 90 - 26, 1105, 52, 105); });
    let d = ''; try { d = new Date().toLocaleDateString('ar-SA-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { }
    g.fillStyle = '#8b5fbf'; g.font = `700 34px ${sans}`; g.textAlign = 'right'; g.fillText('إعداد الطالبة: ديم الحذيفي', W - 150, H - 150); g.fillText('إشراف: أ. ورده الزهراني', W - 150, H - 100); g.textAlign = 'left'; g.fillText(d, 150, H - 150); g.fillText('رحلة شفرة الضاد', 150, H - 100);
    return c.toDataURL('image/png');
  }
  showCertificate(url) { $('certImg').src = url; $('certDl').href = url; this.show(this.el.cert); }
  // ---------- minimap ----------
  drawMini(d) {
    const g = this.mini, S = 320; g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 3, 0, 7); g.clip();
    const bg = g.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S / 2); bg.addColorStop(0, '#d9efc8'); bg.addColorStop(1, '#a9d58f'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
    const b = d.bounds; const sc = (S * 0.9) / Math.max(b.maxx - b.minx, b.maxz - b.minz); const cx = (b.maxx + b.minx) / 2, cz = (b.maxz + b.minz) / 2;
    const X = (x) => S / 2 + (x - cx) * sc, Z = (z) => S / 2 + (z - cz) * sc;
    if (d.mode === 'city') {
      g.fillStyle = '#ecd5c8'; g.beginPath(); g.ellipse(X(0), Z(2), 17.5 * sc, 15.5 * sc, 0, 0, 7); g.fill();
      g.strokeStyle = '#f0bd45'; g.lineWidth = 5; g.setLineDash([10, 8]); g.beginPath(); g.ellipse(X(0), Z(2), 11.2 * sc, 9.6 * sc, 0, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#7fd6e0'; g.beginPath(); g.arc(X(0), Z(2), 6 * sc, 0, 7); g.fill();
      g.strokeStyle = 'rgba(240,189,69,.7)'; g.lineWidth = 5; for (const p of d.paths) { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1]))); g.stroke(); }
    } else { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(X(b.minx), Z(b.minz), (b.maxx - b.minx) * sc, (b.maxz - b.minz) * sc); }
    const t = performance.now() / 1000;
    for (const s of d.points) {
      const col = s.state === 'done' ? '#3bb37a' : s.state === 'locked' ? '#9a8aa8' : (s.color || '#8b5fbf'); const x = X(s.x), z = Z(s.z);
      if (s.target) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, z, 18 + Math.sin(t * 4) * 4, 0, 7); g.stroke(); }
      g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, z, s.small ? 8 : 15, 0, 7); g.fill(); g.stroke();
      if (s.label) { g.fillStyle = '#fff'; g.font = '800 17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.label, x, z + 1); }
    }
    g.translate(X(d.player.x), Z(d.player.z)); g.rotate(-d.player.rot + Math.PI); g.fillStyle = '#5b2a80'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 12); g.lineTo(0, 6); g.lineTo(-12, 12); g.closePath(); g.stroke(); g.fill();
    g.restore();
  }
}

import { KSA_H, KSA_POLYS, KSA_W } from './ksa-data';

/**
 * توليد قطع الفسيفساء داخل حدود المملكة الجغرافية الدقيقة.
 * العملية حتمية تمامًا (نفس العدد ⇒ نفس القطع على جميع الأجهزة) لأن ترقيم القطع محفوظ في قاعدة البيانات.
 */
export interface Tile {
  idx: number;
  x: number;
  y: number;
  s: number;
  cx: number;
  cy: number;
}
export interface TileLayout {
  tiles: Tile[];
  size: number;
  bounds: { x: number; y: number; w: number; h: number };
}

let mask: Uint8Array | null = null;
let bbox: { x0: number; y0: number; x1: number; y1: number } | null = null;

function buildMask() {
  if (mask) return;
  const W = KSA_W;
  const H = KSA_H;
  const m = new Uint8Array(W * H);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) {
    const yc = y + 0.5;
    const xs: number[] = [];
    for (const poly of KSA_POLYS)
      for (const ring of poly)
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [ax, ay] = ring[j];
          const [bx, by] = ring[i];
          if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
        }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil(xs[k] - 0.5));
      const b = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
      for (let x = a; x <= b; x++) m[y * W + x] = 1;
      if (b >= a) {
        x0 = Math.min(x0, a); x1 = Math.max(x1, b);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  }
  mask = m;
  bbox = { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

function cells(s: number) {
  buildMask();
  const m = mask!;
  const b = bbox!;
  const out: { cx: number; cy: number; x: number; y: number; cov: number }[] = [];
  const cols = Math.ceil((b.x1 - b.x0) / s) + 1;
  const rows = Math.ceil((b.y1 - b.y0) / s) + 1;
  // توسيط الشبكة على صندوق الحدود
  const ox = b.x0 - (cols * s - (b.x1 - b.x0)) / 2;
  const oy = b.y0 - (rows * s - (b.y1 - b.y0)) / 2;
  const K = 5;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = ox + c * s;
      const y = oy + r * s;
      let hit = 0;
      for (let i = 0; i < K; i++)
        for (let j = 0; j < K; j++) {
          const px = Math.floor(x + ((i + 0.5) / K) * s);
          const py = Math.floor(y + ((j + 0.5) / K) * s);
          if (px >= 0 && py >= 0 && px < KSA_W && py < KSA_H && m[py * KSA_W + px]) hit++;
        }
      const cov = hit / (K * K);
      if (cov >= 0.3) out.push({ x, y, cx: x + s / 2, cy: y + s / 2, cov });
    }
  return out;
}

const cache = new Map<number, TileLayout>();

export function buildTiles(n: number): TileLayout {
  const hit = cache.get(n);
  if (hit) return hit;
  buildMask();
  let s = 90;
  let list = cells(s);
  while (list.length < n && s > 6) {
    s -= 0.5;
    list = cells(s);
  }
  if (list.length > n) {
    // نُبقي القطع الأعلى تغطية، وعند التساوي نُبقي الأقرب إلى مركز الخريطة
    const mx = list.reduce((a, c) => a + c.cx, 0) / list.length;
    const my = list.reduce((a, c) => a + c.cy, 0) / list.length;
    list = list
      .map((c) => ({ c, d: (c.cx - mx) ** 2 + (c.cy - my) ** 2 }))
      .sort((a, b) => b.c.cov - a.c.cov || a.d - b.d)
      .slice(0, n)
      .map((o) => o.c);
  }
  list.sort((a, b) => a.y - b.y || a.x - b.x);
  const tiles: Tile[] = list.map((c, idx) => ({ idx, x: c.x, y: c.y, s, cx: c.cx, cy: c.cy }));
  const b = bbox!;
  const pad = 14;
  const layout = { tiles, size: s, bounds: { x: b.x0 - pad, y: b.y0 - pad, w: b.x1 - b.x0 + pad * 2, h: b.y1 - b.y0 + pad * 2 + 12 } };
  cache.set(n, layout);
  return layout;
}

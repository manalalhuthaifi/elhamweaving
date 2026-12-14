'use client';
import { buildTiles } from './tiles';
import { KSA_PATH } from './ksa-data';
import { ensureFonts, loadImg } from './certificate';
import { toArabicDigits } from './client';

const W = 1240; // A4 عند ~150dpi
const H = 1754;
const FONT = '"IBM Plex Sans Arabic", system-ui, sans-serif';
const ROLE: Record<string, string> = { student: 'طالبات', family: 'أسر', staff: 'منسوبات' };

interface Data { overview: any; state: any; letters: any[]; drawingsCount: number; galleryCount: number }
export interface ReportMeta { school: string; campaign: string; program: string; supervisors: string }

async function page(data: Data, m: ReportMeta, pageNo: 1 | 2): Promise<HTMLCanvasElement> {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  c.direction = 'rtl';
  c.fillStyle = '#F5F7F4'; c.fillRect(0, 0, W, H);
  // ترويسة
  c.fillStyle = '#0D5055'; c.fillRect(0, 0, W, 230);
  c.fillStyle = '#B9C5C2'; c.fillRect(0, 230, W, 6);
  const [ezz, etz, moe] = await Promise.all([loadImg('/assets/logos/ya-mal-al-ezz.png'), loadImg('/assets/logos/etizaz.png'), loadImg('/assets/logos/moe.png')]);
  const put = (img: HTMLImageElement, x: number, y: number, h: number, right = false) => { const w = (img.width / img.height) * h; c.drawImage(img, right ? x - w : x, y, w, h); return w; };
  put(ezz, W - 60, 40, 150, true);
  const w1 = put(moe, 60, 40, 90);
  put(etz, 60 + w1 + 30, 60, 50);
  c.textAlign = 'center'; c.fillStyle = '#F5F7F4'; c.font = `700 40px ${FONT}`;
  c.fillText('تقرير توثيق الحملة', W / 2, 105);
  c.font = `400 26px ${FONT}`; c.fillStyle = '#B9C5C2';
  c.fillText(`${m.campaign} · ${m.program}`, W / 2, 150);
  c.fillText(m.school, W / 2, 190);

  const ov = data.overview;
  const tileTotal = data.state.tile_total;
  const target = Math.max(1, data.state.settings.target);
  const pct = Math.min(100, Math.floor((ov.counted / target) * 100));
  const today = new Intl.DateTimeFormat('ar-SA-u-nu-arab', { timeZone: 'Asia/Riyadh', dateStyle: 'long' }).format(new Date());

  c.textAlign = 'right';
  let y = 300;
  const h2 = (t: string) => { c.fillStyle = '#0D5055'; c.font = `700 34px ${FONT}`; c.fillText(t, W - 70, y); c.fillStyle = '#B9C5C2'; c.fillRect(70, y + 14, W - 140, 3); y += 60; };
  const row = (a: string, b: string) => { c.fillStyle = '#173B3D'; c.font = `500 26px ${FONT}`; c.fillText(a, W - 70, y); c.textAlign = 'left'; c.font = `700 26px ${FONT}`; c.fillText(b, 70, y); c.textAlign = 'right'; c.strokeStyle = 'rgba(65,111,105,.18)'; c.beginPath(); c.moveTo(70, y + 14); c.lineTo(W - 70, y + 14); c.stroke(); y += 50; };

  if (pageNo === 1) {
    c.fillStyle = '#416F69'; c.font = `400 24px ${FONT}`; c.fillText(`تاريخ التقرير: ${today}`, W - 70, 280);
    y = 340;
    h2('ملخص المشاركة');
    row('إجمالي المسجلات', toArabicDigits(ov.participants));
    row('المشاركات المعتمدة المحتسبة', toArabicDigits(ov.counted));
    row('الهدف', toArabicDigits(target));
    row('نسبة اكتمال لوحة العز', `${toArabicDigits(pct)}٪`);
    row('عدد قطع الخريطة', toArabicDigits(tileTotal));
    row('رسائل الوفاء المعتمدة', toArabicDigits(ov.letters?.approved ?? 0));
    row('لوحات ريشة وفاء المعتمدة', toArabicDigits(ov.drawings?.approved ?? 0));
    row('محتويات معرض الاعتزاز', toArabicDigits(data.galleryCount));
    row('شهادات صادرة', toArabicDigits(ov.certificates));
    y += 10;
    h2('تحدي الاعتزاز');
    row('عدد المحاولات', toArabicDigits(ov.challenge.attempts));
    row('عدد المشاركات في التحدي', toArabicDigits(ov.challenge.completers));
    row('متوسط النتيجة', ov.challenge.avg_pct == null ? '—' : `${toArabicDigits(ov.challenge.avg_pct)}٪`);
    // الخريطة
    y += 10;
    h2('خريطة العز');
    const lay = buildTiles(tileTotal);
    const lit = new Set<number>(data.state.tiles.map((t: any) => t.i));
    const boxW = 520, boxH = 450, bx = (W - boxW) / 2, by = y;
    const k = Math.min(boxW / lay.bounds.w, boxH / lay.bounds.h);
    c.save();
    c.translate(bx + (boxW - lay.bounds.w * k) / 2 - lay.bounds.x * k, by + (boxH - lay.bounds.h * k) / 2 - lay.bounds.y * k);
    c.scale(k, k);
    c.clip(new Path2D(KSA_PATH));
    for (const t of lay.tiles) {
      c.fillStyle = lit.has(t.idx) ? '#DCE5E3' : '#0D5055';
      c.fillRect(t.x + 1, t.y + 1, t.s - 2, t.s - 2);
    }
    c.restore();
    c.textAlign = 'center'; c.fillStyle = '#416F69'; c.font = `400 22px ${FONT}`;
    c.fillText(`${toArabicDigits(lit.size)} قطعة مضاءة من ${toArabicDigits(tileTotal)}`, W / 2, by + boxH + 40);
  } else {
    y = 300;
    h2('المشاركة حسب الصفة والمرحلة والفصل');
    const groups: any[] = ov.by_group.slice(0, 22);
    c.fillStyle = '#416F69'; c.font = `500 22px ${FONT}`;
    c.fillText('المجموعة', W - 70, y); c.textAlign = 'center'; c.fillText('المسجلات', 330, y); c.fillText('المحتسب', 190, y); c.textAlign = 'right'; y += 40;
    for (const g of groups) {
      const label = g.role === 'student' ? `${g.stage ?? '—'}${g.class ? ` · ${toArabicDigits(g.class)}` : ''}` : ROLE[g.role] ?? g.role;
      c.fillStyle = '#173B3D'; c.font = `500 24px ${FONT}`; c.fillText(label, W - 70, y);
      c.textAlign = 'center'; c.fillText(toArabicDigits(g.participants), 330, y); c.fillText(toArabicDigits(g.counted), 190, y); c.textAlign = 'right';
      c.strokeStyle = 'rgba(65,111,105,.15)'; c.beginPath(); c.moveTo(70, y + 12); c.lineTo(W - 70, y + 12); c.stroke();
      y += 44;
    }
    y += 20;
    h2('أكثر الأسئلة تعثرًا');
    const qs = [...ov.challenge.by_question].filter((q: any) => q.attempts > 0).sort((a: any, b: any) => (a.correct / a.attempts) - (b.correct / b.attempts)).slice(0, 5);
    if (!qs.length) { c.fillStyle = '#416F69'; c.font = `400 24px ${FONT}`; c.fillText('لا توجد محاولات بعد.', W - 70, y); y += 50; }
    for (const q of qs) {
      c.fillStyle = '#173B3D'; c.font = `500 23px ${FONT}`;
      const t = q.prompt.length > 70 ? q.prompt.slice(0, 68) + '…' : q.prompt;
      c.fillText(t, W - 70, y);
      c.textAlign = 'left'; c.font = `700 23px ${FONT}`; c.fillText(`${toArabicDigits(Math.round((q.correct / q.attempts) * 100))}٪`, 70, y); c.textAlign = 'right';
      y += 46;
    }
    y += 20;
    h2('نماذج من رسائل الوفاء المعتمدة');
    if (!data.letters.length) { c.fillStyle = '#416F69'; c.font = `400 24px ${FONT}`; c.fillText('لا توجد رسائل معتمدة بعد.', W - 70, y); }
    for (const l of data.letters.slice(0, 3)) {
      c.fillStyle = '#173B3D'; c.font = `400 23px ${FONT}`;
      const words = String(l.body).split(/\s+/); let line = ''; let n = 0;
      for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > W - 160) { c.fillText(line, W - 70, y); y += 36; line = w; if (++n >= 2) break; } else line = t; }
      if (n < 2 && line) { c.fillText(line, W - 70, y); y += 36; }
      c.fillStyle = '#416F69'; c.font = `500 20px ${FONT}`; c.fillText(`— ${l.public_name ?? 'مشاركة وفاء'}`, W - 70, y); y += 56;
    }
  }
  c.textAlign = 'center'; c.fillStyle = '#416F69'; c.font = `400 22px ${FONT}`;
  c.fillText(`إعداد النشاط الطلابي: ${m.supervisors}`, W / 2, H - 70);
  c.fillText(toArabicDigits(pageNo), W / 2, H - 36);
  return cv;
}

export async function buildReportPdf(data: Data, meta: ReportMeta) {
  await ensureFonts();
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  for (const n of [1, 2] as const) {
    const cv = await page(data, meta, n);
    if (n > 1) pdf.addPage('a4', 'portrait');
    pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  }
  pdf.save('yamal-alezz-report.pdf');
}

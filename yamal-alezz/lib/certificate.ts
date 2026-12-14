'use client';
import { ROLE_LABEL, type Role } from './types';
import { toArabicDigits as _ar } from './client';
const toArabicDigits = (s: string) => _ar(s);

export interface CertData {
  name: string;
  role: Role;
  stage: string | null;
  class_name: string | null;
  serial: string;
  date: string; // ISO
  school: string;
  campaign: string;
  program: string;
  supervisors: string;
}

const W = 2480;
const H = 1754;
const FONT = '"IBM Plex Sans Arabic", system-ui, sans-serif';

const imgCache = new Map<string, Promise<HTMLImageElement>>();
export function loadImg(src: string): Promise<HTMLImageElement> {
  let p = imgCache.get(src);
  if (!p) {
    p = new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('img ' + src));
      i.src = src;
    });
    imgCache.set(src, p);
  }
  return p;
}

export async function ensureFonts() {
  await Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 60px "IBM Plex Sans Arabic"`)));
  await document.fonts.ready;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function fmtBoth(iso: string) {
  const d = new Date(iso);
  const g = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-arab', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  const h = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  return { g: toArabicDigits(g), h: toArabicDigits(h) };
}

/** يرسم الشهادة على Canvas (الكتابة العربية تُشكَّل بواسطة المتصفح فتكون سليمة تمامًا داخل ملف PDF) */
export async function drawCertificate(c: CertData): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const [bg, ezz, etz, moe, medal, skyline] = await Promise.all([
    loadImg('/assets/bg/soldier.webp'),
    loadImg('/assets/logos/ya-mal-al-ezz.png'),
    loadImg('/assets/logos/etizaz.png'),
    loadImg('/assets/logos/moe.png'),
    loadImg('/assets/cutouts/medal.png'),
    loadImg('/assets/cutouts/skyline.png'),
  ]);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  // الورقة
  ctx.fillStyle = '#F5F7F4';
  ctx.fillRect(0, 0, W, H);

  // الشريط العلوي: صورة الجندي بتعتيم بترولي
  const HB = 470;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, HB);
  ctx.clip();
  const r = Math.max(W / bg.width, HB / bg.height) * 1.0;
  const bw = bg.width * r;
  const bh = bg.height * r;
  ctx.drawImage(bg, W - bw + 120, -bh * 0.18, bw, bh);
  const gr = ctx.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, 'rgba(13,80,85,.30)');
  gr.addColorStop(0.55, 'rgba(23,59,61,.86)');
  gr.addColorStop(1, 'rgba(13,80,85,.97)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, HB);
  ctx.restore();
  // خط فضي أسفل الشريط
  const sl = ctx.createLinearGradient(0, 0, W, 0);
  sl.addColorStop(0, '#B9C5C2');
  sl.addColorStop(0.5, '#F5F7F4');
  sl.addColorStop(1, '#B9C5C2');
  ctx.fillStyle = sl;
  ctx.fillRect(0, HB, W, 10);

  // الشعارات الأصلية (دون تغيير نسبها)
  const place = (img: HTMLImageElement, x: number, y: number, h: number, align: 'l' | 'r' | 'c' = 'l') => {
    const w = (img.width / img.height) * h;
    const px = align === 'r' ? x - w : align === 'c' ? x - w / 2 : x;
    ctx.drawImage(img, px, y, w, h);
    return w;
  };
  place(ezz, W - 150, 95, 280, 'r');
  const w1 = place(moe, 150, 100, 160, 'l');
  ctx.fillStyle = 'rgba(185,197,194,.55)';
  ctx.fillRect(150 + w1 + 40, 110, 3, 140);
  place(etz, 150 + w1 + 83, 140, 78, 'l');

  // عنوان الحملة وسط الشريط
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5F7F4';
  ctx.font = `700 78px ${FONT}`;
  ctx.fillText(c.campaign, W / 2 - 30, 200);
  ctx.font = `500 46px ${FONT}`;
  ctx.fillStyle = '#B9C5C2';
  ctx.fillText(`${c.program}  ·  ${c.school}`, W / 2 - 30, 280);

  // أفق الرياض كعلامة مائية
  ctx.save();
  ctx.globalAlpha = 0.1;
  const sh = 560;
  const sw = (skyline.width / skyline.height) * sh;
  ctx.drawImage(skyline, W / 2 - sw / 2, H - sh - 40, sw, sh);
  ctx.restore();

  // إطار رفيع
  ctx.strokeStyle = '#B9C5C2';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, W - 92, H - 92);
  ctx.strokeStyle = 'rgba(13,80,85,.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 62, W - 124, H - 124);

  // العنوان الرئيسي
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0D5055';
  ctx.font = `700 150px ${FONT}`;
  ctx.fillText('شهادة شكر وتقدير', W / 2, 700);
  // فاصل زخرفي
  const g2 = ctx.createLinearGradient(W / 2 - 420, 0, W / 2 + 420, 0);
  g2.addColorStop(0, 'rgba(185,197,194,0)');
  g2.addColorStop(0.5, '#206164');
  g2.addColorStop(1, 'rgba(185,197,194,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(W / 2 - 420, 740, 840, 5);

  ctx.fillStyle = '#173B3D';
  ctx.font = `500 56px ${FONT}`;
  ctx.fillText(`تتقدّم إدارة ${c.school} بخالص الشكر والتقدير للمشاركة الكريمة`, W / 2, 850);

  // الاسم
  ctx.font = `700 120px ${FONT}`;
  ctx.fillStyle = '#0D5055';
  let fs = 120;
  while (ctx.measureText(c.name).width > W - 700 && fs > 60) {
    fs -= 4;
    ctx.font = `700 ${fs}px ${FONT}`;
  }
  ctx.fillText(c.name, W / 2, 1000);
  const nw = Math.min(ctx.measureText(c.name).width + 160, W - 500);
  ctx.fillStyle = '#B9C5C2';
  ctx.fillRect(W / 2 - nw / 2, 1030, nw, 4);

  // الصفة
  const sub = c.role === 'student' ? `${c.stage ?? ''}${c.class_name ? ` — الفصل ${toArabicDigits(c.class_name)}` : ''}` : ROLE_LABEL[c.role];
  ctx.fillStyle = '#416F69';
  ctx.font = `500 50px ${FONT}`;
  ctx.fillText(c.role === 'student' ? `الطالبة في ${sub}` : sub, W / 2, 1105);

  // نص التقدير
  ctx.fillStyle = '#173B3D';
  ctx.font = `400 50px ${FONT}`;
  const body = `تقديرًا لمشاركتها الفاعلة في حملة «${c.campaign}» ضمن ${c.program}، وفاءً وعرفانًا لجنود الوطن المرابطين على الجبهات حماةً لهذه البلاد، سائلين الله أن يحفظ الوطن وجنوده ويديم عزّه وأمنه.`;
  const lines = wrap(ctx, body, W - 760);
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 1200 + i * 78));

  // التذييل: التاريخ (يمين) — الوسام (وسط) — اعتماد الإدارة (يسار)
  const { g, h } = fmtBoth(c.date);
  const fy = 1440;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#416F69';
  ctx.font = `500 40px ${FONT}`;
  ctx.fillText('تاريخ المشاركة', W - 190, fy);
  ctx.fillStyle = '#173B3D';
  ctx.font = `600 46px ${FONT}`;
  ctx.fillText(`${g}م`, W - 190, fy + 66);
  ctx.font = `400 40px ${FONT}`;
  ctx.fillStyle = '#416F69';
  ctx.fillText(`الموافق ${h}هـ`, W - 190, fy + 122);

  place(medal, W / 2, fy - 110, 220, 'c');
  ctx.textAlign = 'center';
  ctx.font = `500 32px ${FONT}`;
  ctx.fillStyle = '#416F69';
  ctx.fillText(`رقم الشهادة: ${c.serial}`, W / 2, fy + 150);

  // مكان الاعتماد
  ctx.textAlign = 'center';
  const bx = 190;
  const bwid = 620;
  ctx.fillStyle = '#416F69';
  ctx.font = `500 40px ${FONT}`;
  ctx.fillText('اعتماد إدارة المدرسة', bx + bwid / 2, fy);
  ctx.setLineDash([14, 12]);
  ctx.strokeStyle = '#8fa39f';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, fy + 22, bwid, 150);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(65,111,105,.6)';
  ctx.font = `400 30px ${FONT}`;
  ctx.fillText('الختم والتوقيع', bx + bwid / 2, fy + 105);

  ctx.fillStyle = 'rgba(65,111,105,.8)';
  ctx.font = `400 30px ${FONT}`;
  ctx.fillText(`إعداد النشاط الطلابي: ${c.supervisors}`, W / 2, H - 100);
  return cv;
}

export async function certificatesToPdf(list: CertData[], filename: string) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  for (let i = 0; i < list.length; i++) {
    const cv = await drawCertificate(list[i]);
    if (i > 0) pdf.addPage('a4', 'landscape');
    pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 297, 210, undefined, 'FAST');
    cv.width = cv.height = 0;
  }
  pdf.save(filename);
}

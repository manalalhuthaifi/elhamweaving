import * as XLSX from 'xlsx';
import { handler, json, fail, body, requireAdmin, clean, cleanMultiline, isUuid, HttpError } from '@/lib/server/util';
import type { Db } from '@/lib/server/db';
export const dynamic = 'force-dynamic';

const ROLE_AR: Record<string, string> = { student: 'طالبة', family: 'من الأسرة', staff: 'من منسوبات المدرسة' };
const STATUS_AR: Record<string, string> = { pending: 'قيد المراجعة', approved: 'معتمدة', rejected: 'مرفوضة' };
const IMAGES = ['helmet', 'shield', 'envelope', 'medal', 'ribbon', 'palette', 'skyline', 'map'];
const CATEGORIES = ['ksa', 'history', 'etizaz', 'soldiers', 'responsibility', 'security', 'general'];

/* ---------- إعدادات ---------- */
const NUM_SETTINGS: Record<string, [number, number]> = { target: [1, 5000], per_kind_limit: [1, 10], challenge_count: [3, 30], live_letter_seconds: [4, 60] };
const STR_SETTINGS: Record<string, number> = { campaign_name: 80, program_name: 60, school_name: 80, supervisors: 120, site_url: 200 };
const BOOL_SETTINGS = ['auto_count_challenge', 'certificates_self', 'letters_open', 'drawings_open'];

async function saveSettings(db: Db, patch: Record<string, unknown>) {
  const touched: string[] = [];
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'tile_count') {
      const n = Math.round(Number(v));
      if (!(n >= 20 && n <= 600)) throw new HttpError('tile_count_range');
      try {
        await db.rpc('set_tile_count', { p_n: n });
      } catch (e: any) {
        throw new HttpError(String(e.message).includes('المضاءة') ? 'tiles_lit_more_than_new' : 'tile_count_failed', 409);
      }
      touched.push(k);
    } else if (k in NUM_SETTINGS) {
      const [lo, hi] = NUM_SETTINGS[k];
      const n = Math.round(Number(v));
      if (!(n >= lo && n <= hi)) throw new HttpError(`${k}_range`);
      await db.upsert('settings', { key: k, value: n, updated_at: new Date().toISOString() }, 'key');
      touched.push(k);
    } else if (k in STR_SETTINGS) {
      const s = clean(v, STR_SETTINGS[k]);
      if (k === 'site_url' && s && !/^https?:\/\//i.test(s)) throw new HttpError('site_url_invalid');
      if (k !== 'site_url' && !s) throw new HttpError(`${k}_required`);
      await db.upsert('settings', { key: k, value: s, updated_at: new Date().toISOString() }, 'key');
      touched.push(k);
    } else if (BOOL_SETTINGS.includes(k)) {
      await db.upsert('settings', { key: k, value: v === true, updated_at: new Date().toISOString() }, 'key');
      touched.push(k);
    }
  }
  return touched;
}

/* ---------- أسئلة ---------- */
function uniq(a: string[]) {
  return new Set(a).size === a.length;
}
function validateQuestion(b: any) {
  const type = String(b.type);
  const prompt = clean(b.prompt, 300);
  if (prompt.length < 4) throw new HttpError('prompt_required');
  const category = CATEGORIES.includes(b.category) ? b.category : 'general';
  let payload: any;
  if (type === 'mcq') {
    const options = (Array.isArray(b.options) ? b.options : []).map((x: unknown) => clean(x, 120)).filter(Boolean);
    const answer = clean(b.answer, 120);
    if (options.length < 2 || options.length > 6 || !uniq(options)) throw new HttpError('options_invalid');
    if (!options.includes(answer)) throw new HttpError('answer_not_in_options');
    payload = { options, answer };
  } else if (type === 'tf') {
    if (typeof b.answer !== 'boolean') throw new HttpError('answer_required');
    payload = { answer: b.answer };
  } else if (type === 'match') {
    const pairs = (Array.isArray(b.pairs) ? b.pairs : []).map((x: any) => ({ img: String(x?.img), label: clean(x?.label, 60) }));
    if (pairs.length < 2 || pairs.length > 6) throw new HttpError('pairs_invalid');
    if (pairs.some((x: any) => !IMAGES.includes(x.img) || !x.label) || !uniq(pairs.map((x: any) => x.img)) || !uniq(pairs.map((x: any) => x.label))) throw new HttpError('pairs_invalid');
    payload = { pairs };
  } else if (type === 'order') {
    const items = (Array.isArray(b.items) ? b.items : []).map((x: unknown) => clean(x, 120)).filter(Boolean);
    if (items.length < 3 || items.length > 8 || !uniq(items)) throw new HttpError('items_invalid');
    payload = { items };
  } else throw new HttpError('type_invalid');
  const source = clean(b.source, 200);
  const verified = b.verified === true;
  const active = b.active === true;
  if (active && !(verified && source)) throw new HttpError('verify_before_activate', 409);
  return { type, category, prompt, payload, explanation: cleanMultiline(b.explanation, 400), source, verified, active, sort_order: Math.round(Number(b.sort_order) || 0) };
}

/* ---------- تصدير ---------- */
const safe = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};
const dt = (v: unknown) => (v ? new Date(String(v)).toLocaleString('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', dateStyle: 'short', timeStyle: 'short' }) : '');

async function buildExport(db: Db, format: string) {
  const [parts, letters, drawings, results] = await Promise.all([
    db.rpc<any[]>('admin_participants'),
    db.select('letters', { order: ['created_at', false] }),
    db.select('drawings', { order: ['created_at', false] }),
    db.select('challenge_results', { order: ['created_at', false] }),
  ]);
  const byId = new Map(parts.map((p) => [p.id, p]));
  const participants = parts.map((p) => ({
    'الاسم': safe(p.name), 'الصفة': ROLE_AR[p.role] ?? p.role, 'المرحلة': safe(p.stage), 'الفصل': safe(p.class_name),
    'موافقة عرض الاسم': p.consent_show ? 'نعم' : 'لا', 'المشاركات المحتسبة': p.counted, 'أفضل نتيجة في التحدي': p.best_score ?? '', 'من': p.best_total ?? '',
    'رقم الشهادة': p.certificate ?? '', 'تاريخ التسجيل': dt(p.created_at),
  }));
  if (format === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(participants));
    return { buf: Buffer.from('﻿' + csv, 'utf8'), type: 'text/csv; charset=utf-8', name: 'participants.csv' };
  }
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] } as any;
  const add = (name: string, rows: object[]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ '': '' }]), name);
  add('المشاركون', participants);
  add('رسائل الوفاء', letters.map((l: any) => ({ 'الاسم': safe(l.author_name), 'الرسالة': safe(l.body), 'الحالة': STATUS_AR[l.status], 'يوافق على عرض الاسم': l.show_name ? 'نعم' : 'لا', 'التاريخ': dt(l.created_at) })));
  add('الرسومات', drawings.filter((d: any) => d.uploaded).map((d: any) => ({ 'الاسم': safe(d.author_name), 'الفصل': safe(d.class_label), 'العنوان': safe(d.title), 'الوصف': safe(d.description), 'الحالة': STATUS_AR[d.status], 'التاريخ': dt(d.created_at) })));
  add('نتائج التحدي', results.map((r: any) => ({ 'الاسم': safe(byId.get(r.participant_id)?.name), 'المرحلة': safe(byId.get(r.participant_id)?.stage), 'الفصل': safe(byId.get(r.participant_id)?.class_name), 'النتيجة': r.score, 'من': r.total, 'التاريخ': dt(r.created_at) })));
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  return { buf, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', name: 'yamal-alezz.xlsx' };
}

/* ---------- المعالج ---------- */
async function run(req: Request, db: Db, action: string) {
  const method = req.method;
  const email = await requireAdmin(req, db);
  const url = new URL(req.url);

  if (action === 'me') return json({ email });

  if (action === 'overview' && method === 'GET') {
    const [ov, settings, qs] = await Promise.all([db.rpc<any>('admin_overview'), db.rpc<any>('public_state'), db.select('questions', { columns: 'id,prompt' })]);
    const names = new Map(qs.map((q: any) => [q.id, q.prompt]));
    ov.challenge.by_question = (ov.challenge.by_question as any[]).map((x) => ({ ...x, prompt: names.get(x.q) ?? '—' }));
    return json({ overview: ov, state: settings });
  }

  if (action === 'participants' && method === 'GET') return json({ participants: await db.rpc('admin_participants') });

  if (action === 'participant-delete' && method === 'POST') {
    const b = await body(req);
    if (!isUuid(b.id)) return fail('bad_id');
    const r = await db.rpc<any>('delete_participant', { p_id: b.id });
    await db.storage.remove('submissions', r.paths ?? []);
    await db.storage.remove('published', (r.ids ?? []).flatMap((i: string) => ['jpg', 'png', 'webp'].map((e) => `drawings/${i}.${e}`)));
    return json({ ok: true });
  }

  if (action === 'name-approve' && method === 'POST') {
    const b = await body(req);
    if (!isUuid(b.participation)) return fail('bad_id');
    return json(await db.rpc('set_name_approval', { p_participation: b.participation, p_ok: b.ok === true }));
  }

  if (action === 'letters' && method === 'GET') {
    const status = url.searchParams.get('status');
    const rows = await db.select('letters', { eq: status && STATUS_AR[status] ? { status } : undefined, order: ['created_at', false], limit: 500 });
    const ids = [...new Set(rows.map((r: any) => r.participant_id))] as string[];
    const ps = ids.length ? await db.select('participants', { inList: { col: 'id', vals: ids }, columns: 'id,role,stage,class_name' }) : [];
    const m = new Map(ps.map((p: any) => [p.id, p]));
    return json({ letters: rows.map((r: any) => ({ ...r, participant: m.get(r.participant_id) ?? null })) });
  }
  if (action === 'letter-review' && method === 'POST') {
    const b = await body(req);
    if (!isUuid(b.id) || !['approve', 'reject', 'pending'].includes(b.decision)) return fail('bad_request');
    if (typeof b.body === 'string') {
      const t = cleanMultiline(b.body, 600);
      if (t.length < 5) return fail('too_short');
      await db.update('letters', { body: t }, { id: b.id });
    }
    if (typeof b.show_name === 'boolean') await db.update('letters', { show_name: b.show_name }, { id: b.id });
    return json(await db.rpc('review_letter', { p_id: b.id, p_decision: b.decision }));
  }

  if (action === 'drawings' && method === 'GET') {
    const status = url.searchParams.get('status');
    const rows = (await db.select('drawings', { eq: status && STATUS_AR[status] ? { status } : undefined, order: ['created_at', false], limit: 300 })).filter((d: any) => d.uploaded);
    const out = [];
    for (const d of rows as any[]) out.push({ ...d, url: await db.storage.signedUrl('submissions', d.storage_path, 3600) });
    return json({ drawings: out });
  }
  if (action === 'drawing-review' && method === 'POST') {
    const b = await body(req);
    if (!isUuid(b.id) || !['approve', 'reject', 'pending'].includes(b.decision)) return fail('bad_request');
    const [d] = await db.select('drawings', { eq: { id: b.id } });
    if (!d) return fail('not_found', 404);
    const ext = d.storage_path.split('.').pop();
    const pub = `drawings/${d.id}.${ext}`;
    if (b.decision === 'approve') {
      const f = await db.storage.get('submissions', d.storage_path);
      if (!f) return fail('file_missing', 409);
      await db.storage.put('published', pub, f.body, d.mime);
    } else {
      await db.storage.remove('published', [pub]);
    }
    return json(await db.rpc('review_drawing', { p_id: d.id, p_decision: b.decision, p_public_path: pub }));
  }

  if (action === 'questions' && method === 'GET') return json({ questions: await db.select('questions', { order: ['sort_order', true] }) });
  if (action === 'question-save' && method === 'POST') {
    const b = await body(req);
    const row = validateQuestion(b);
    if (isUuid(b.id)) {
      const r = await db.update('questions', row, { id: b.id });
      return json({ question: r[0] });
    }
    const r = await db.insert('questions', row);
    return json({ question: r[0] });
  }
  if (action === 'question-delete' && method === 'POST') {
    const b = await body(req);
    if (!isUuid(b.id)) return fail('bad_id');
    await db.remove('questions', { id: b.id });
    return json({ ok: true });
  }

  if (action === 'gallery' && method === 'GET') {
    const rows = await db.select('gallery_items', { order: ['sort_order', true], limit: 500 });
    return json({ items: rows.map((i: any) => ({ ...i, url: i.media_path ? db.storage.publicUrl('published', i.media_path) : i.external_url })) });
  }
  if (action === 'gallery-init' && method === 'POST') {
    const b = await body(req);
    const ext = String(b.ext || '').toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'webp', 'mp4', 'webm', 'mov'].includes(ext)) return fail('bad_type');
    const p = `gallery/${crypto.randomUUID()}.${ext}`;
    return json({ path: p, ticket: await db.storage.createUpload('published', p) });
  }
  if (action === 'gallery-save' && method === 'POST') {
    const b = await body(req);
    const kind = String(b.kind);
    if (!['image', 'video', 'initiative'].includes(kind)) return fail('kind_invalid');
    const title = clean(b.title, 120);
    if (title.length < 2) return fail('title_required');
    const ext = clean(b.external_url, 300);
    if (ext && !/^https:\/\//i.test(ext)) return fail('url_invalid');
    const mp = clean(b.media_path, 200);
    if (mp && !/^gallery\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|mp4|webm|mov)$/i.test(mp)) return fail('path_invalid');
    if (!mp && !ext && kind !== 'initiative') return fail('media_required');
    const row = { kind, title, caption: cleanMultiline(b.caption, 400) || null, media_path: mp || null, external_url: ext || null, sort_order: Math.round(Number(b.sort_order) || 0), published: b.published !== false };
    if (isUuid(b.id)) return json({ item: (await db.update('gallery_items', row, { id: b.id }))[0] });
    return json({ item: (await db.insert('gallery_items', row))[0] });
  }
  if (action === 'gallery-delete' && method === 'POST') {
    const b = await body(req);
    if (!isUuid(b.id)) return fail('bad_id');
    const [it] = await db.select('gallery_items', { eq: { id: b.id } });
    if (it?.media_path) await db.storage.remove('published', [it.media_path]);
    await db.remove('gallery_items', { id: b.id });
    return json({ ok: true });
  }

  if (action === 'settings-save' && method === 'POST') {
    const b = await body(req);
    const touched = await saveSettings(db, b.patch ?? {});
    return json({ ok: true, touched, state: await db.rpc('public_state') });
  }

  if (action === 'certificate-issue' && method === 'POST') {
    const b = await body(req);
    const ids: string[] = (Array.isArray(b.ids) ? b.ids : []).filter(isUuid).slice(0, 400);
    const out = [];
    for (const id of ids) {
      const [p] = await db.select('participants', { eq: { id } });
      if (!p) continue;
      const serial = await db.rpc<string>('issue_certificate', { p_participant: id, p_by: email });
      out.push({ id, serial, name: p.name, role: p.role, stage: p.stage, class_name: p.class_name, date: new Date().toISOString() });
    }
    return json({ certificates: out });
  }

  if (action === 'export' && method === 'GET') {
    const f = url.searchParams.get('format') === 'csv' ? 'csv' : 'xlsx';
    const r = await buildExport(db, f);
    return new Response(new Uint8Array(r.buf), { headers: { 'Content-Type': r.type, 'Content-Disposition': `attachment; filename="${r.name}"`, 'Cache-Control': 'no-store' } });
  }

  if (action === 'report-data' && method === 'GET') {
    const [ov, state, letters, drawings, gallery] = await Promise.all([
      db.rpc<any>('admin_overview'), db.rpc<any>('public_state'), db.select('wall_letters', { order: ['created_at', false], limit: 6 }),
      db.select('wall_drawings', { columns: 'id' }), db.select('gallery_items', { columns: 'id,kind' }),
    ]);
    const qs = await db.select('questions', { columns: 'id,prompt' });
    const names = new Map(qs.map((q: any) => [q.id, q.prompt]));
    ov.challenge.by_question = (ov.challenge.by_question as any[]).map((x) => ({ ...x, prompt: names.get(x.q) ?? '—' }));
    return json({ overview: ov, state, letters, drawingsCount: drawings.length, galleryCount: gallery.length });
  }

  return fail('unknown_action', 404);
}

export const GET = handler(async (req, db, ctx) => run(req, db, ctx.params.action));
export const POST = handler(async (req, db, ctx) => run(req, db, ctx.params.action));

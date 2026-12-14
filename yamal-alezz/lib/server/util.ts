import 'server-only';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb, NotConfiguredError, type Db } from './db';

export const dynamic = 'force-dynamic';

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}
export function fail(message: string, status = 400) {
  return json({ error: message }, status);
}

/** يغلّف المعالج: يلتقط أخطاء عدم التهيئة والأخطاء العامة دون تسريب تفاصيل داخلية */
export function handler(fn: (req: Request, db: Db, ctx: any) => Promise<Response>) {
  return async (req: Request, ctx: any) => {
    try {
      const db = getDb();
      return await fn(req, db, ctx);
    } catch (e: any) {
      if (e instanceof NotConfiguredError) return fail('not_configured', 503);
      if (e?.name === 'HttpError') return fail(e.message, e.status);
      console.error('[api]', e?.message ?? e);
      return fail('server_error', 500);
    }
  };
}
export class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(req: Request, key: string, max: number, windowMs: number) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const k = `${key}:${ip}`;
  const now = Date.now();
  const b = buckets.get(k);
  if (!b || b.reset < now) buckets.set(k, { n: 1, reset: now + windowMs });
  else if (++b.n > max) throw new HttpError('rate_limited', 429);
  if (buckets.size > 5000) for (const [kk, v] of buckets) if (v.reset < now) buckets.delete(kk);
}

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const newToken = () => crypto.randomBytes(24).toString('base64url');

export function clean(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‎‏‪-‮]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
export function cleanMultiline(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‎‏‪-‮]/g, '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}
export const isUuid = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export async function body<T = any>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError('bad_json');
  }
}

/** التحقق من هوية المشاركة (المعرّف + الرمز السري المخزّن على جهازها) */
export async function authParticipant(db: Db, id: unknown, token: unknown) {
  if (!isUuid(id) || typeof token !== 'string' || token.length < 10) throw new HttpError('unauthorized', 401);
  const rows = await db.select('participants', { eq: { id } });
  const p = rows[0];
  if (!p) throw new HttpError('unauthorized', 401);
  const a = Buffer.from(p.token_hash);
  const b = Buffer.from(sha256(token));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError('unauthorized', 401);
  return p as { id: string; name: string; role: string; stage: string | null; class_name: string | null; consent_show: boolean };
}

export async function requireAdmin(req: Request, db: Db): Promise<string> {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) throw new HttpError('unauthorized', 401);
  const email = await db.verifyAdmin(token);
  if (!email) throw new HttpError('unauthorized', 401);
  return email;
}

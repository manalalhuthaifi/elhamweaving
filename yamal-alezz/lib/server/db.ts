import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export type Filter = Record<string, string | number | boolean | null>;
export type UploadTicket =
  | { mode: 'supabase'; bucket: string; path: string; token: string }
  | { mode: 'dev'; bucket: string; path: string; url: string };

export interface Db {
  kind: 'supabase' | 'dev';
  rpc<T = any>(fn: string, args?: Record<string, unknown>): Promise<T>;
  select<T = any>(
    table: string,
    o?: { columns?: string; eq?: Filter; inList?: { col: string; vals: string[] }; order?: [string, boolean]; limit?: number }
  ): Promise<T[]>;
  insert<T = any>(table: string, rows: object | object[]): Promise<T[]>;
  update<T = any>(table: string, patch: object, eq: Filter): Promise<T[]>;
  remove(table: string, eq: Filter): Promise<void>;
  upsert<T = any>(table: string, row: object, conflict: string): Promise<T[]>;
  storage: {
    createUpload(bucket: string, path: string): Promise<UploadTicket>;
    put(bucket: string, path: string, body: Buffer, contentType: string): Promise<void>;
    get(bucket: string, path: string): Promise<{ body: Buffer; contentType: string } | null>;
    signedUrl(bucket: string, path: string, seconds?: number): Promise<string | null>;
    publicUrl(bucket: string, path: string): string;
    remove(bucket: string, paths: string[]): Promise<void>;
  };
  verifyAdmin(token: string): Promise<string | null>;
  adminLogin(email: string, password: string): Promise<string | null>;
}

export class NotConfiguredError extends Error {
  constructor() {
    super('not_configured');
  }
}

let cached: Db | null = null;

export function getDb(): Db {
  if (cached) return cached;
  if (process.env.DEV_LOCAL_BACKEND === '1') {
    if (process.env.VERCEL) throw new NotConfiguredError(); // لا يُسمح بالوضع المحلي على Vercel
    cached = devDb();
    return cached;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !service || !anon) throw new NotConfiguredError();
  cached = supabaseDb(url, service, anon);
  return cached;
}

/* ------------------------------------------------------------------ */
/*  Supabase (الإنتاج)                                                  */
/* ------------------------------------------------------------------ */
function supabaseDb(url: string, service: string, anon: string): Db {
  const sb: SupabaseClient = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const check = <T,>(r: { data: T | null; error: { message: string } | null }): T => {
    if (r.error) throw new Error(r.error.message);
    return r.data as T;
  };
  const applyEq = (q: any, eq?: Filter) => {
    if (!eq) return q;
    for (const [k, v] of Object.entries(eq)) q = v === null ? q.is(k, null) : q.eq(k, v);
    return q;
  };
  return {
    kind: 'supabase',
    async rpc(fn, args = {}) {
      return check(await sb.rpc(fn, args)) as any;
    },
    async select(table, o = {}) {
      let q: any = sb.from(table).select(o.columns ?? '*');
      q = applyEq(q, o.eq);
      if (o.inList) q = q.in(o.inList.col, o.inList.vals);
      if (o.order) q = q.order(o.order[0], { ascending: o.order[1] });
      if (o.limit) q = q.limit(o.limit);
      return (check(await q) ?? []) as any[];
    },
    async insert(table, rows) {
      return (check(await sb.from(table).insert(rows as any).select()) ?? []) as any[];
    },
    async update(table, patch, eq) {
      return (check(await applyEq(sb.from(table).update(patch as any), eq).select()) ?? []) as any[];
    },
    async upsert(table, row, conflict) {
      return (check(await sb.from(table).upsert(row as any, { onConflict: conflict }).select()) ?? []) as any[];
    },
    async remove(table, eq) {
      check(await applyEq(sb.from(table).delete(), eq));
    },
    storage: {
      async createUpload(bucket, p) {
        const r = await sb.storage.from(bucket).createSignedUploadUrl(p, { upsert: true });
        if (r.error || !r.data) throw new Error(r.error?.message ?? 'upload ticket failed');
        return { mode: 'supabase', bucket, path: p, token: r.data.token };
      },
      async put(bucket, p, body, contentType) {
        const r = await sb.storage.from(bucket).upload(p, body, { contentType, upsert: true });
        if (r.error) throw new Error(r.error.message);
      },
      async get(bucket, p) {
        const r = await sb.storage.from(bucket).download(p);
        if (r.error || !r.data) return null;
        return { body: Buffer.from(await r.data.arrayBuffer()), contentType: r.data.type || 'application/octet-stream' };
      },
      async signedUrl(bucket, p, seconds = 3600) {
        const r = await sb.storage.from(bucket).createSignedUrl(p, seconds);
        return r.data?.signedUrl ?? null;
      },
      publicUrl(bucket, p) {
        return `${url}/storage/v1/object/public/${bucket}/${p}`;
      },
      async remove(bucket, paths) {
        if (paths.length) await sb.storage.from(bucket).remove(paths);
      },
    },
    async verifyAdmin(token) {
      const u = await sb.auth.getUser(token);
      const email = u.data.user?.email?.toLowerCase();
      if (!email) return null;
      const rows = await this.select('admins', { eq: { email } });
      return rows.length ? email : null;
    },
    async adminLogin(email, password) {
      const anonClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
      const r = await anonClient.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (r.error || !r.data.session) return null;
      const ok = await this.verifyAdmin(r.data.session.access_token);
      return ok ? r.data.session.access_token : null;
    },
  };
}

/* ------------------------------------------------------------------ */
/*  وضع التطوير المحلي (Postgres محلي + ملفات) — لا يُستخدم في الإنتاج   */
/* ------------------------------------------------------------------ */
function devDb(): Db {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Pool } = require('pg') as typeof import('pg');
  const pool = new Pool({ connectionString: process.env.DEV_DATABASE_URL });
  const secret = process.env.DEV_SECRET || 'dev-secret';
  const root = path.resolve(process.cwd(), '.devdata');
  const JSON_COLS = new Set(['value', 'payload', 'answers']);
  const ser = (v: unknown, col?: string) => (col && JSON_COLS.has(col) ? JSON.stringify(v) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v);
  const ident = (s: string) => {
    if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new Error('bad identifier');
    return `"${s}"`;
  };
  const where = (eq: Filter | undefined, vals: unknown[], inList?: { col: string; vals: string[] }) => {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(eq ?? {})) {
      if (v === null) parts.push(`${ident(k)} is null`);
      else {
        vals.push(v);
        parts.push(`${ident(k)} = $${vals.length}`);
      }
    }
    if (inList) {
      vals.push(inList.vals);
      parts.push(`${ident(inList.col)} = any($${vals.length}::uuid[])`);
    }
    return parts.length ? ' where ' + parts.join(' and ') : '';
  };
  const sign = (s: string) => crypto.createHmac('sha256', secret).update(s).digest('hex');
  const base = (process.env.DEV_PUBLIC_BASE || '').replace(/\/$/, '');
  return {
    kind: 'dev',
    async rpc(fn, args = {}) {
      const keys = Object.keys(args);
      const vals = keys.map((k) => ser(args[k]));
      const call = keys.map((k, i) => `${ident(k)} := $${i + 1}`).join(', ');
      const r = await pool.query(`select public.${ident(fn)}(${call}) as r`, vals);
      return r.rows[0]?.r ?? null;
    },
    async select(table, o = {}) {
      const vals: unknown[] = [];
      const w = where(o.eq, vals, o.inList);
      const ord = o.order ? ` order by ${ident(o.order[0])} ${o.order[1] ? 'asc' : 'desc'}` : '';
      const lim = o.limit ? ` limit ${Number(o.limit)}` : '';
      const cols = o.columns && o.columns !== '*' ? o.columns.split(',').map((c) => ident(c.trim())).join(',') : '*';
      return (await pool.query(`select ${cols} from public.${ident(table)}${w}${ord}${lim}`, vals)).rows;
    },
    async insert(table, rows) {
      const list = Array.isArray(rows) ? rows : [rows];
      const out: any[] = [];
      for (const row of list) {
        const keys = Object.keys(row);
        const r = await pool.query(
          `insert into public.${ident(table)} (${keys.map(ident).join(',')}) values (${keys.map((_, i) => `$${i + 1}`).join(',')}) returning *`,
          keys.map((k) => ser((row as any)[k], k))
        );
        out.push(...r.rows);
      }
      return out;
    },
    async update(table, patch, eq) {
      const keys = Object.keys(patch);
      const vals: unknown[] = keys.map((k) => ser((patch as any)[k], k));
      const sets = keys.map((k, i) => `${ident(k)} = $${i + 1}`).join(', ');
      const w = where(eq, vals);
      return (await pool.query(`update public.${ident(table)} set ${sets}${w} returning *`, vals)).rows;
    },
    async upsert(table, row, conflict) {
      const keys = Object.keys(row);
      const upd = keys.filter((k) => k !== conflict).map((k) => `${ident(k)} = excluded.${ident(k)}`).join(', ');
      const r = await pool.query(
        `insert into public.${ident(table)} (${keys.map(ident).join(',')}) values (${keys.map((_, i) => `$${i + 1}`).join(',')}) on conflict (${ident(conflict)}) do update set ${upd} returning *`,
        keys.map((k) => ser((row as any)[k], k))
      );
      return r.rows;
    },
    async remove(table, eq) {
      const vals: unknown[] = [];
      await pool.query(`delete from public.${ident(table)}${where(eq, vals)}`, vals);
    },
    storage: {
      async createUpload(bucket, p) {
        const exp = Date.now() + 15 * 60_000;
        const sig = sign(`up:${bucket}:${p}:${exp}`);
        return { mode: 'dev', bucket, path: p, url: `${base}/api/dev-storage/${bucket}/${p}?op=up&exp=${exp}&sig=${sig}` };
      },
      async put(bucket, p, body) {
        const f = path.join(root, bucket, p);
        await fs.mkdir(path.dirname(f), { recursive: true });
        await fs.writeFile(f, body);
      },
      async get(bucket, p) {
        try {
          const body = await fs.readFile(path.join(root, bucket, p));
          return { body, contentType: mimeOf(p) };
        } catch {
          return null;
        }
      },
      async signedUrl(bucket, p, seconds = 3600) {
        const exp = Date.now() + seconds * 1000;
        return `${base}/api/dev-storage/${bucket}/${p}?op=get&exp=${exp}&sig=${sign(`get:${bucket}:${p}:${exp}`)}`;
      },
      publicUrl(bucket, p) {
        return `${base}/api/dev-storage/${bucket}/${p}?op=pub`;
      },
      async remove(bucket, paths) {
        for (const p of paths) await fs.rm(path.join(root, bucket, p), { force: true });
      },
    },
    async verifyAdmin(token) {
      const [email, exp, sig] = Buffer.from(token, 'base64url').toString().split('|');
      if (!email || !exp || Number(exp) < Date.now()) return null;
      return sig === sign(`adm:${email}:${exp}`) ? email : null;
    },
    async adminLogin(email, password) {
      if (email.trim().toLowerCase() !== (process.env.DEV_ADMIN_EMAIL || '').toLowerCase() || password !== process.env.DEV_ADMIN_PASSWORD) return null;
      const exp = Date.now() + 8 * 3600_000;
      return Buffer.from(`${email.trim().toLowerCase()}|${exp}|${sign(`adm:${email.trim().toLowerCase()}:${exp}`)}`).toString('base64url');
    },
  };
}

export function devVerifySig(op: string, bucket: string, p: string, exp: string, sig: string): boolean {
  const secret = process.env.DEV_SECRET || 'dev-secret';
  if (Number(exp) < Date.now()) return false;
  const good = crypto.createHmac('sha256', secret).update(`${op}:${bucket}:${p}:${exp}`).digest('hex');
  return good.length === sig.length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig));
}
export function devRoot() {
  return path.resolve(process.cwd(), '.devdata');
}
export function mimeOf(p: string): string {
  const e = p.split('.').pop()?.toLowerCase();
  return (
    { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', gif: 'image/gif' } as Record<string, string>
  )[e ?? ''] ?? 'application/octet-stream';
}

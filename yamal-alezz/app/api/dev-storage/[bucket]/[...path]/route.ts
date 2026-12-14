import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { devRoot, devVerifySig, mimeOf } from '@/lib/server/db';
export const dynamic = 'force-dynamic';

// مسار تخزين للتطوير المحلي فقط (DEV_LOCAL_BACKEND=1). معطّل تمامًا في الإنتاج.
const enabled = () => process.env.DEV_LOCAL_BACKEND === '1' && !process.env.VERCEL;

function target(bucket: string, parts: string[]) {
  const p = parts.join('/');
  if (p.includes('..') || !/^(submissions|published)$/.test(bucket)) return null;
  return { rel: p, file: path.join(devRoot(), bucket, p) };
}

export async function GET(req: Request, { params }: { params: { bucket: string; path: string[] } }) {
  if (!enabled()) return new NextResponse('not found', { status: 404 });
  const t = target(params.bucket, params.path);
  if (!t) return new NextResponse('bad', { status: 400 });
  const u = new URL(req.url);
  if (params.bucket === 'submissions' && !devVerifySig('get', params.bucket, t.rel, u.searchParams.get('exp') || '0', u.searchParams.get('sig') || '')) return new NextResponse('forbidden', { status: 403 });
  try {
    const buf = await fs.readFile(t.file);
    return new NextResponse(new Uint8Array(buf), { headers: { 'Content-Type': mimeOf(t.rel), 'Cache-Control': 'no-store' } });
  } catch {
    return new NextResponse('missing', { status: 404 });
  }
}

export async function PUT(req: Request, { params }: { params: { bucket: string; path: string[] } }) {
  if (!enabled()) return new NextResponse('not found', { status: 404 });
  const t = target(params.bucket, params.path);
  if (!t) return new NextResponse('bad', { status: 400 });
  const u = new URL(req.url);
  if (!devVerifySig('up', params.bucket, t.rel, u.searchParams.get('exp') || '0', u.searchParams.get('sig') || '')) return new NextResponse('forbidden', { status: 403 });
  const buf = Buffer.from(await req.arrayBuffer());
  await fs.mkdir(path.dirname(t.file), { recursive: true });
  await fs.writeFile(t.file, buf);
  return NextResponse.json({ ok: true });
}

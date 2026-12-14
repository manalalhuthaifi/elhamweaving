import { handler, json } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

function shuffle<T>(a: T[]): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

/** يقدّم أسئلة التحدي المعتمدة فقط، وبدون الإجابات الصحيحة */
export const GET = handler(async (_req, db) => {
  const [rows, settings] = await Promise.all([db.select('questions', { eq: { active: true, verified: true } }), db.select('settings', { eq: { key: 'challenge_count' } })]);
  const n = Math.max(3, Math.min(30, Number(settings[0]?.value ?? 10)));
  const picked = shuffle(rows).slice(0, n);
  const out = picked.map((q: any) => {
    const base = { id: q.id, type: q.type, category: q.category, prompt: q.prompt };
    const p = q.payload;
    if (q.type === 'mcq') return { ...base, options: shuffle<string>(p.options) };
    if (q.type === 'tf') return base;
    if (q.type === 'match') return { ...base, images: shuffle<string>(p.pairs.map((x: any) => x.img)), labels: shuffle<string>(p.pairs.map((x: any) => x.label)) };
    let items = shuffle<string>(p.items);
    for (let t = 0; t < 5 && items.every((v, i) => v === p.items[i]); t++) items = shuffle(items);
    return { ...base, items };
  });
  return json({ questions: out });
});

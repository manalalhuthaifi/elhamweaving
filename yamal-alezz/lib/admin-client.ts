'use client';
import { ApiError } from './client';

const KEY = 'ezz.admin.v1';
export const getAdminToken = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
export const setAdminToken = (t: string | null) => { try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* */ } };

export async function adm<T = any>(action: string, opts: { method?: 'GET' | 'POST'; body?: unknown; qs?: Record<string, string> } = {}): Promise<T> {
  const q = opts.qs ? '?' + new URLSearchParams(opts.qs).toString() : '';
  const res = await fetch(`/api/admin/${action}${q}`, {
    method: opts.method ?? (opts.body ? 'POST' : 'GET'),
    headers: { Authorization: `Bearer ${getAdminToken() ?? ''}`, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  let data: any = null;
  try { data = await res.json(); } catch { /* */ }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) setAdminToken(null);
    throw new ApiError(data?.error ?? 'request_failed', res.status);
  }
  return data as T;
}

export async function admDownload(action: string, qs: Record<string, string>, filename: string) {
  const res = await fetch(`/api/admin/${action}?${new URLSearchParams(qs)}`, { headers: { Authorization: `Bearer ${getAdminToken() ?? ''}` } });
  if (!res.ok) throw new ApiError('download_failed', res.status);
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export const ERR_AR: Record<string, string> = {
  invalid_credentials: 'البريد أو كلمة المرور غير صحيحة.',
  unauthorized: 'انتهت الجلسة، سجّلي الدخول من جديد.',
  forbidden: 'هذا الحساب غير مصرّح له بالإدارة.',
  verify_before_activate: 'لا يمكن تفعيل السؤال قبل توثيقه وكتابة مصدر التحقق.',
  prompt_required: 'اكتبي نص السؤال.',
  options_invalid: 'الخيارات غير صالحة (من ٢ إلى ٦ خيارات مختلفة).',
  answer_not_in_options: 'الإجابة الصحيحة يجب أن تكون ضمن الخيارات.',
  pairs_invalid: 'أزواج المطابقة غير صالحة (٢–٦، دون تكرار).',
  items_invalid: 'عناصر الترتيب غير صالحة (٣–٨ عناصر مختلفة).',
  tile_count_range: 'عدد القطع يجب أن يكون بين ٢٠ و٦٠٠.',
  tiles_lit_more_than_new: 'عدد القطع المضاءة حاليًا أكبر من العدد الجديد.',
  title_required: 'اكتبي العنوان.',
  media_required: 'أضيفي ملفًا أو رابطًا.',
  url_invalid: 'الرابط يجب أن يبدأ بـ https://',
  site_url_invalid: 'رابط المنصة يجب أن يبدأ بـ http:// أو https://',
  too_short: 'النص قصير جدًا.',
};
export const errText = (e: any) => ERR_AR[e?.message] ?? 'تعذّر تنفيذ العملية، حاولي مرة أخرى.';

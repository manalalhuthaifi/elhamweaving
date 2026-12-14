'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Participant, PublicState } from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = any>(path: string, init?: { method?: string; body?: unknown; token?: string }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? (init?.body ? 'POST' : 'GET'),
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...(init?.token ? { Authorization: `Bearer ${init.token}` } : {}) },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* تجاهل */
  }
  if (!res.ok) throw new ApiError(data?.error ?? 'request_failed', res.status);
  return data as T;
}

/* ------------------------- المشاركة المحفوظة على الجهاز ------------------------- */
const KEY = 'ezz.participant.v1';
const listeners = new Set<() => void>();
let snapshot: string | null = null;
let loaded = false;

function read(): string | null {
  if (!loaded && typeof window !== 'undefined') {
    try {
      snapshot = window.localStorage.getItem(KEY);
    } catch {
      snapshot = null;
    }
    loaded = true;
  }
  return snapshot;
}
export function saveParticipant(p: Participant | null) {
  snapshot = p ? JSON.stringify(p) : null;
  loaded = true;
  try {
    if (p) window.localStorage.setItem(KEY, snapshot!);
    else window.localStorage.removeItem(KEY);
  } catch {
    /* وضع التصفح الخاص: تبقى في الذاكرة */
  }
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}
export function useParticipant(): { participant: Participant | null; ready: boolean } {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  let participant: Participant | null = null;
  try {
    participant = raw ? (JSON.parse(raw) as Participant) : null;
  } catch {
    participant = null;
  }
  return { participant, ready };
}

/* ------------------------- الحالة العامة المباشرة ------------------------- */
export interface LiveState {
  state: PublicState | null;
  error: string | null;
  /** يتغير مفتاحه عند إضافة قطع جديدة لتشغيل الموجة الضوئية */
  pulse: { idx: number; key: number; fresh: number[] } | null;
  refresh: () => Promise<void>;
}

export function usePlatformState(opts: { pollMs?: number } = {}): LiveState {
  const [state, setState] = useState<PublicState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pulse, setPulse] = useState<LiveState['pulse']>(null);
  const prev = useRef<Set<number> | null>(null);
  const busy = useRef(false);
  const again = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    try {
      const s = await api<PublicState>('/api/state');
      setState(s);
      setError(null);
      const now = new Set(s.tiles.map((t) => t.i));
      if (prev.current) {
        const fresh = [...now].filter((i) => !prev.current!.has(i));
        if (fresh.length) setPulse({ idx: fresh[fresh.length - 1], key: Date.now(), fresh });
      }
      prev.current = now;
    } catch (e: any) {
      setError(e?.message ?? 'error');
    } finally {
      busy.current = false;
      if (again.current) {
        again.current = false;
        void refresh();
      }
    }
  }, []);

  useEffect(() => {
    void refresh();
    const poll = setInterval(() => void refresh(), opts.pollMs ?? 15000);
    const onVis = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVis);
    let off = () => {};
    let timer: ReturnType<typeof setTimeout> | undefined;
    import('./realtime').then(({ subscribeTables }) => {
      off = subscribeTables(['tiles', 'settings', 'wall_letters', 'wall_drawings'], () => {
        clearTimeout(timer);
        timer = setTimeout(() => void refresh(), 350);
      });
    });
    return () => {
      clearInterval(poll);
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
      off();
    };
  }, [refresh, opts.pollMs]);

  return { state, error, pulse, refresh };
}

export function toArabicDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}
export function fmtDate(iso?: string | null, withTime = false): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ar-SA-u-nu-latn', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'long', day: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(new Date(iso));
  } catch {
    return '';
  }
}

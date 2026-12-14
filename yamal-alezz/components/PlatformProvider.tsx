'use client';
import { createContext, useContext } from 'react';
import { usePlatformState, type LiveState } from '@/lib/client';
import { DEFAULT_SETTINGS, type Settings } from '@/lib/types';

const Ctx = createContext<LiveState | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const live = usePlatformState();
  return <Ctx.Provider value={live}>{children}</Ctx.Provider>;
}

export function usePlatform(): LiveState & { settings: Settings } {
  const v = useContext(Ctx);
  if (!v) throw new Error('PlatformProvider missing');
  return { ...v, settings: { ...DEFAULT_SETTINGS, ...(v.state?.settings ?? {}) } };
}

'use client';
import { useParticipant } from '@/lib/client';
import type { Participant } from '@/lib/types';
import { RegisterCard } from './RegisterCard';
import { Spinner } from './ui';

/** يعرض بطاقة التسجيل إن لم تكن المشاركة مسجّلة على هذا الجهاز، ثم يعرض المحتوى */
export function RequireParticipant({ children }: { children: (p: Participant) => React.ReactNode }) {
  const { participant, ready } = useParticipant();
  if (!ready) return <div className="grid min-h-[40vh] place-items-center"><Spinner className="h-8 w-8" /></div>;
  if (!participant)
    return (
      <div className="glass mx-auto max-w-lg p-6 sm:p-8">
        <RegisterCard onDone={() => {}} />
      </div>
    );
  return <>{children(participant)}</>;
}

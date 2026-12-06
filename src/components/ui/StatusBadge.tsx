import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'neutral' | 'indigo' | 'cyan' | 'emerald' | 'amber';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-white/70 border-[#E2E8F0] text-[#64748B]',
  indigo: 'bg-[#EEECFF] border-[#4E3FE0]/20 text-[#4E3FE0]',
  cyan: 'bg-[#E5F8FF] border-[#0CB8F2]/30 text-[#0F172A]',
  emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700',
  amber: 'bg-amber-500/10 border-amber-500/20 text-amber-800',
};

export function StatusBadge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium leading-none',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

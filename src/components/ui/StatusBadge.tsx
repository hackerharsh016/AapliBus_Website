import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'neutral' | 'indigo' | 'cyan' | 'emerald' | 'amber';

const toneClasses: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--color-surface-subtle)] border-[var(--color-border)] text-[var(--color-text-muted)]',
  indigo:
    'bg-[var(--color-indigo-soft)] border-[#4E3FE0]/25 text-[var(--color-primary-text)]',
  cyan:
    'bg-[var(--color-cyan-soft)] border-[#0CB8F2]/30 text-[var(--color-text-main)]',
  emerald:
    'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300',
  amber:
    'bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300',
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

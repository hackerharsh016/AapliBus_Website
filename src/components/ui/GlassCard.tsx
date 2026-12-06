import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const glassCardVariants = cva('transition-all duration-200', {
  variants: {
    variant: {
      default: 'glass-card',
      elevated: 'glass-card-elevated',
      interactive:
        'glass-card hover:bg-[var(--color-surface-hover)] hover:shadow-[0_14px_36px_rgba(78,63,224,0.12)] active:scale-[0.99]',
      muted:
        'bg-[var(--color-surface-subtle)] border border-[var(--color-border)] rounded-[20px]',
    },
    padding: {
      none: 'p-0',
      sm: 'p-3.5',
      md: 'p-5',
      lg: 'p-6',
    },
  },
  defaultVariants: {
    variant: 'default',
    padding: 'md',
  },
});

export interface GlassCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof glassCardVariants> {}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, variant, padding, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(glassCardVariants({ variant, padding }), className)}
      {...props}
    />
  ),
);
GlassCard.displayName = 'GlassCard';

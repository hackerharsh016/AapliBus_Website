import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const glassButtonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-medium rounded-2xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E3FE0]/45 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[#4E3FE0] text-white shadow-[0_8px_20px_rgba(78,63,224,0.26)] hover:bg-[#3B2BB5] active:bg-[#2F2196] active:scale-[0.98]',
        secondary: 'glass-button-secondary',
        ghost:
          'bg-transparent text-[var(--color-text-main)] hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-surface-hover)]',
        pill:
          'bg-[var(--color-indigo-soft)] text-[var(--color-primary-text)] hover:brightness-95 dark:hover:brightness-110',
      },
      size: {
        sm: 'min-h-9 px-3.5 text-xs',
        md: 'min-h-11 px-4.5 text-sm',
        lg: 'min-h-12 px-6 text-base',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'secondary',
      size: 'md',
    },
  },
);

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(glassButtonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
GlassButton.displayName = 'GlassButton';

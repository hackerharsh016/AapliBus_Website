import * as React from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AutocompleteOption {
  id: string;
  labelPrimary: string;
  labelSecondary?: string;
  badge?: string;
  meta?: string;
  searchText: string;
}

interface GlassAutocompleteProps {
  id?: string;
  label?: string;
  placeholder: string;
  value: string;
  selectedId?: string;
  options: AutocompleteOption[];
  onInputChange: (val: string) => void;
  onSelect: (option: AutocompleteOption) => void;
  onClear?: () => void;
  icon?: React.ReactNode;
  emptyText?: string;
  className?: string;
}

interface DropdownLayout {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function GlassAutocomplete({
  id,
  label,
  placeholder,
  value,
  selectedId,
  options,
  onInputChange,
  onSelect,
  onClear,
  icon,
  emptyText = 'No matches',
  className,
}: GlassAutocompleteProps) {
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [layout, setLayout] = React.useState<DropdownLayout | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputBoxRef = React.useRef<HTMLDivElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const filtered = React.useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return options.slice(0, 40);
    return options
      .filter((opt) => opt.searchText.toLowerCase().includes(q))
      .slice(0, 40);
  }, [options, value]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [value, open]);

  const updatePosition = React.useCallback(() => {
    const el = inputBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 8;
    const viewportMargin = 12;
    const spaceBelow = window.innerHeight - rect.bottom - gap - viewportMargin;
    const spaceAbove = rect.top - gap - viewportMargin;
    const preferredMax = 288;

    const openAbove = spaceBelow < 160 && spaceAbove > spaceBelow;
    const availableHeight = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(preferredMax, availableHeight));
    const top = openAbove
      ? Math.max(viewportMargin, rect.top - gap - maxHeight)
      : rect.bottom + gap;

    setLayout({
      top,
      left: rect.left,
      width: rect.width,
      maxHeight,
    });
  }, []);

  React.useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, updatePosition]);

  React.useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target) ?? false;
      const inDropdown = dropdownRef.current?.contains(target) ?? false;
      if (!inContainer && !inDropdown) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        Math.min(prev + 1, Math.max(filtered.length - 1, 0)),
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      onSelect(filtered[activeIndex]);
      setOpen(false);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const dropdownNode =
    open && layout ? (
      <div
        ref={dropdownRef}
        role="listbox"
        style={{
          position: 'fixed',
          top: `${layout.top}px`,
          left: `${layout.left}px`,
          width: `${layout.width}px`,
          maxHeight: `${layout.maxHeight}px`,
        }}
        className="glass-dropdown z-[70] overflow-y-auto overscroll-contain rounded-2xl p-1.5"
      >
        {filtered.length === 0 ? (
          <div className="px-3.5 py-4 text-center text-sm text-[var(--color-text-muted)]">
            {emptyText}
          </div>
        ) : (
          filtered.map((opt, index) => {
            const isSelected = selectedId === opt.id;
            const isHighlighted = index === activeIndex;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onSelect(opt);
                  setOpen(false);
                }}
                className={cn(
                  'w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer',
                  isHighlighted
                    ? 'bg-[var(--color-indigo-soft)]'
                    : 'hover:bg-[var(--color-surface-subtle)]',
                  isSelected && 'ring-1 ring-[#4E3FE0]/40',
                )}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--color-text-main)] truncate">
                    {opt.labelPrimary}
                  </div>
                  {opt.labelSecondary && (
                    <div className="text-xs text-[var(--color-text-muted)] marathi-text truncate">
                      {opt.labelSecondary}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {opt.badge && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--color-cyan-soft)] border border-[#0CB8F2]/25 text-[var(--color-text-main)]">
                      {opt.badge}
                    </span>
                  )}
                  {opt.meta && (
                    <span className="text-[11px] font-medium text-[var(--color-primary-text)]">
                      {opt.meta}
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    ) : null;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5"
        >
          {label}
        </label>
      )}
      <div
        ref={inputBoxRef}
        className="glass-input flex items-center gap-2.5 rounded-2xl px-3.5 min-h-12"
      >
        <span className="text-[var(--color-text-muted)] shrink-0">
          {icon ?? <Search className="h-4 w-4" />}
        </span>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onInputChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent text-sm sm:text-[15px] text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)]/80 focus:outline-none py-2.5"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => {
              onInputChange('');
              onClear?.();
              setOpen(true);
            }}
            className="h-7 w-7 inline-flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {typeof document !== 'undefined' && dropdownNode
        ? createPortal(dropdownNode, document.body)
        : null}
    </div>
  );
}

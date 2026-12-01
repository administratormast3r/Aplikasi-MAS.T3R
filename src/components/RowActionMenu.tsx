import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, MoreVertical } from 'lucide-react';

export interface RowActionItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  tone?: 'default' | 'primary' | 'amber' | 'teal' | 'indigo' | 'danger';
  dividerBefore?: boolean;
}

interface RowActionMenuProps {
  items: RowActionItem[];
  triggerLabel?: string;
  ariaLabel?: string;
  accent?: 'indigo' | 'amber' | 'slate';
  fullWidth?: boolean;
}

const TONE_CLASSES: Record<NonNullable<RowActionItem['tone']>, string> = {
  default:
    'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800',
  primary:
    'text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/60',
  indigo:
    'text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60',
  amber:
    'text-amber-800 dark:text-amber-300 font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/60',
  teal:
    'text-teal-800 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60',
  danger:
    'text-rose-700 dark:text-rose-400 font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/60',
};

const TRIGGER_ACCENT: Record<NonNullable<RowActionMenuProps['accent']>, string> = {
  indigo:
    'border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60',
  amber:
    'border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60',
  slate:
    'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700',
};

export const RowActionMenu: React.FC<RowActionMenuProps> = ({
  items,
  triggerLabel = 'Action',
  ariaLabel = 'Menu aksi',
  accent = 'slate',
  fullWidth = false,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  const updatePosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 216;
    const estimatedHeight = Math.min(items.length * 44 + 16, window.innerHeight * 0.7);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight + 12 && rect.top > spaceBelow;
    const top = openUp
      ? Math.max(8, rect.top - 6)
      : Math.min(window.innerHeight - 16, rect.bottom + 6);
    const rawLeft = rect.right - menuWidth;
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rawLeft));
    setCoords({ top, left, openUp });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, items.length]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = () => {
      setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={ariaLabel}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`inline-flex ${
          fullWidth ? 'min-h-[44px] w-full' : 'min-h-[42px] sm:min-h-[36px]'
        } items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
          TRIGGER_ACCENT[accent]
        }`}
      >
        <MoreVertical className="h-3.5 w-3.5 shrink-0 opacity-80" />
        <span>{triggerLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 216,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
            }}
            className="z-[90] max-h-[70dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-2xl ring-1 ring-slate-900/5"
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((item) => {
              const Icon = item.icon;
              const toneClass = TONE_CLASSES[item.tone ?? 'default'];
              return (
                <React.Fragment key={item.id}>
                  {item.dividerBefore && (
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      item.onClick();
                    }}
                    className={`flex min-h-[44px] sm:min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-colors ${toneClass}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};

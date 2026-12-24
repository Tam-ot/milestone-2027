import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, LayoutGrid } from 'lucide-react';
import { CATEGORY_META, type Category } from '../types';
import { CategoryIcon } from './CategoryBadge';

export type CategoryFilterValue = Category | 'ALL';

interface CategoryDropdownProps {
  value: CategoryFilterValue;
  onChange: (next: CategoryFilterValue) => void;
}

const ITEMS: {
  value: CategoryFilterValue;
  label: string;
  desc: string;
  iconBg: string;
}[] = [
  {
    value: 'ALL',
    label: 'Mọi lĩnh vực',
    desc: 'Xem trọn 5 mảng trong năm 2027',
    iconBg:
      'bg-slate-900/8 text-slate-700 dark:bg-white/12 dark:text-slate-200',
  },
  {
    value: 'career',
    label: CATEGORY_META.career.label,
    desc: 'Công việc, dự án & bứt phá chuyên môn',
    iconBg:
      'bg-teal-500/14 text-teal-700 dark:bg-[#E05A6D]/18 dark:text-[#F3A6B1]',
  },
  {
    value: 'finance',
    label: CATEGORY_META.finance.label,
    desc: 'Quỹ dự phòng, ngân sách & đầu tư',
    iconBg:
      'bg-amber-500/16 text-amber-700 dark:bg-amber-400/16 dark:text-amber-300',
  },
  {
    value: 'health',
    label: CATEGORY_META.health.label,
    desc: 'Thể lực, giấc ngủ & năng lượng bền bỉ',
    iconBg:
      'bg-emerald-500/14 text-emerald-700 dark:bg-emerald-400/16 dark:text-emerald-300',
  },
  {
    value: 'learning',
    label: CATEGORY_META.learning.label,
    desc: 'Đọc sách, kỹ năng mới & phát triển',
    iconBg:
      'bg-indigo-500/14 text-indigo-700 dark:bg-indigo-400/16 dark:text-indigo-300',
  },
  {
    value: 'personal',
    label: CATEGORY_META.personal.label,
    desc: 'Gia đình, trải nghiệm & cân bằng sống',
    iconBg:
      'bg-rose-500/14 text-rose-700 dark:bg-rose-400/16 dark:text-rose-300',
  },
];

export function CategoryDropdown({ value, onChange }: CategoryDropdownProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const hoverOpenedAtRef = useRef(0);

  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [hlY, setHlY] = useState(6);

  const selectedItem = ITEMS.find((it) => it.value === value) ?? ITEMS[0];

  const clearTimers = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const setOpenState = (next: boolean, focusBack = false) => {
    clearTimers();
    setOpen(next);
    if (!next) {
      setActiveIdx(-1);
      if (focusBack) triggerRef.current?.focus({ preventScroll: true });
    }
  };

  const markItem = (idx: number, focus = false) => {
    setActiveIdx(idx);
    if (idx >= 0) {
      const el = itemRefs.current[idx];
      if (el) {
        setHlY(el.offsetTop + 6);
        if (focus) el.focus({ preventScroll: true });
      }
    }
  };

  const handleMouseEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (!open) {
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
      openTimerRef.current = window.setTimeout(() => {
        hoverOpenedAtRef.current = Date.now();
        setOpen(true);
      }, 120);
    }
  };

  const handleMouseLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (open) {
      closeTimerRef.current = window.setTimeout(() => {
        setOpenState(false);
      }, 240);
    }
  };

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (open && rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenState(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      clearTimers();
    };
  }, [open]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpenState(true);
      const nextIdx = e.key === 'ArrowDown' ? 0 : ITEMS.length - 1;
      window.requestAnimationFrame(() => markItem(nextIdx, true));
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpenState(false, true);
    }
  };

  const handlePanelKeyDown = (e: React.KeyboardEvent) => {
    const n = ITEMS.length;
    const current =
      activeIdx >= 0
        ? activeIdx
        : itemRefs.current.findIndex((el) => el === document.activeElement);

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpenState(false, true);
      return;
    }

    let next: number | null = null;
    if (e.key === 'ArrowDown') next = (current + 1 + n) % n;
    else if (e.key === 'ArrowUp') next = (current - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;

    if (next !== null) {
      e.preventDefault();
      markItem(next, true);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`cat-nav ${open ? 'is-open' : ''}`}
      onBlur={(e) => {
        if (open && e.relatedTarget && !rootRef.current?.contains(e.relatedTarget as Node)) {
          setOpenState(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onPointerEnter={handleMouseEnter}
        onPointerLeave={handleMouseLeave}
        onClick={() => {
          if (open && Date.now() - hoverOpenedAtRef.current < 450) return;
          setOpenState(!open);
        }}
        onKeyDown={handleTriggerKeyDown}
        className="cat-nav-tr cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          {value === 'ALL' ? (
            <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent-text)]" />
          ) : (
            <CategoryIcon category={value} className="h-3.5 w-3.5 text-[var(--accent-text)]" />
          )}
          <span>{selectedItem.label}</span>
        </span>
        <ChevronDown className="cat-nav-chev" aria-hidden="true" />
      </button>

      <div
        id={panelId}
        role="region"
        aria-label="Chọn lĩnh vực"
        aria-hidden={!open}
        onPointerEnter={handleMouseEnter}
        onPointerLeave={(e) => {
          handleMouseLeave(e);
          setActiveIdx(-1);
        }}
        onKeyDown={handlePanelKeyDown}
        className={`cat-nav-pn ${activeIdx >= 0 ? 'is-hl' : ''}`}
      >
        <span
          className="cat-nav-hl"
          aria-hidden="true"
          style={{ '--hy': `${hlY}px` } as React.CSSProperties}
        />
        <ul className="relative m-0 list-none p-0">
          {ITEMS.map((item, idx) => {
            const isSelected = item.value === value;
            return (
              <li key={item.value}>
                <button
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  tabIndex={open ? 0 : -1}
                  style={{ '--i': idx } as React.CSSProperties}
                  onPointerEnter={() => markItem(idx)}
                  onClick={() => {
                    onChange(item.value);
                    setOpenState(false, true);
                  }}
                  className={`cat-nav-it ${activeIdx === idx ? 'is-on' : ''}`}
                >
                  <span className={`cat-nav-ic ${item.iconBg}`} aria-hidden="true">
                    {item.value === 'ALL' ? (
                      <LayoutGrid className="h-[17px] w-[17px]" />
                    ) : (
                      <CategoryIcon category={item.value} className="h-[17px] w-[17px]" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[13px] leading-tight font-bold tracking-[-0.015em]">
                      {item.label}
                    </b>
                    <small className="mt-0.5 block truncate text-[11px] text-[var(--muted)]">
                      {item.desc}
                    </small>
                  </span>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

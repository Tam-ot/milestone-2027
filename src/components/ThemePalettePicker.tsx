import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import type { ColorPaletteId } from '../types';
import { COLOR_PALETTE_LIST } from '../lib/themes';

interface ThemePalettePickerProps {
  value: ColorPaletteId;
  onChange: (palette: ColorPaletteId) => void;
}

export function ThemePalettePicker({ value, onChange }: ThemePalettePickerProps) {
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

  const activeMeta =
    COLOR_PALETTE_LIST.find((item) => item.id === value) ?? COLOR_PALETTE_LIST[0];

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
      const nextIdx = e.key === 'ArrowDown' ? 0 : COLOR_PALETTE_LIST.length - 1;
      window.requestAnimationFrame(() => markItem(nextIdx, true));
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpenState(false, true);
    }
  };

  const handlePanelKeyDown = (e: React.KeyboardEvent) => {
    const n = COLOR_PALETTE_LIST.length;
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
      className={`cat-nav vision-reveal col-span-2 !flex h-full w-full md:col-span-1 ${
        open ? 'is-open' : ''
      }`}
      onBlur={(e) => {
        if (open && e.relatedTarget && !rootRef.current?.contains(e.relatedTarget as Node)) {
          setOpenState(false);
        }
      }}
    >
      {/* KPI-matched Liquid Glass trigger card (contain: layout paint stays on trigger, never on panel) */}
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
        className="liquid-glass touch-press relative h-full w-full cursor-pointer overflow-hidden rounded-2xl p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <span
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(150px circle at 95% 5%, var(--mesh-2), transparent 72%)',
          }}
          className="pointer-events-none absolute inset-0"
        />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 text-[var(--accent-text)]">
            <span
              style={{ background: activeMeta.previewGradient }}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-900/80 shadow-xs ring-1 ring-inset ring-black/10 dark:ring-white/25"
            >
              <Palette className="h-4 w-4 drop-shadow-[0_1px_1px_rgba(255,255,255,0.75)]" />
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center -space-x-1">
                {activeMeta.stops.map((stop, idx) => (
                  <span
                    key={`${activeMeta.id}-dot-${idx}`}
                    aria-hidden="true"
                    style={{ backgroundColor: stop }}
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-white/90 dark:ring-slate-900/80"
                  />
                ))}
              </span>
              <ChevronDown className="cat-nav-chev h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
            </span>
          </div>

          <p className="font-display mt-3 truncate text-base font-bold sm:text-lg">
            {activeMeta.name}
          </p>
          <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
            Chủ đề · {activeMeta.vibe}
          </p>
        </div>
      </button>

      {/* Spring-animated Panel Navigation for 5 Color Themes */}
      <div
        id={panelId}
        role="region"
        aria-label="Chọn bảng màu chủ đề"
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
        <ul role="radiogroup" aria-label="5 chủ đề màu Planner 2027" className="relative m-0 list-none p-0">
          {COLOR_PALETTE_LIST.map((palette, idx) => {
            const isSelected = palette.id === value;
            return (
              <li key={palette.id}>
                <button
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={open ? 0 : -1}
                  style={{ '--i': idx } as React.CSSProperties}
                  onPointerEnter={() => markItem(idx)}
                  onClick={() => {
                    onChange(palette.id);
                    setOpenState(false, true);
                  }}
                  className={`cat-nav-it ${activeIdx === idx ? 'is-on' : ''}`}
                >
                  {/* Mesh swatch orb that springs & tilts on hover */}
                  <span
                    className="cat-nav-ic relative overflow-hidden ring-1 ring-inset ring-black/10 dark:ring-white/20"
                    style={{ background: palette.previewGradient }}
                    aria-hidden="true"
                  >
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/35 via-transparent to-black/10" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <b
                      className={`block truncate text-[13px] leading-tight font-bold tracking-[-0.015em] ${
                        isSelected ? 'text-[var(--accent-text)]' : ''
                      }`}
                    >
                      {palette.name}
                    </b>
                    <small className="mt-0.5 block truncate text-[11px] text-[var(--muted)]">
                      {palette.vibe}
                    </small>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex items-center -space-x-1" aria-hidden="true">
                      {palette.stops.map((stop, sIdx) => (
                        <span
                          key={`${palette.id}-p-${sIdx}`}
                          style={{ backgroundColor: stop }}
                          className="h-2.5 w-2.5 rounded-full ring-1 ring-white/85 dark:ring-slate-900/75"
                        />
                      ))}
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 text-[var(--accent-text)]" />
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

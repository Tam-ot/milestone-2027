import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_META,
  type CalendarEvent,
  type CalendarGlassMode,
  type Category,
  type PlannerState,
} from '../types';
import {
  MONTHS_VI,
  WEEKDAYS_VI,
  formatDateVi,
  getMonthGrid2027,
} from '../lib/date2027';
import { uid } from '../lib/storage';

gsap.registerPlugin(useGSAP);

interface CalendarViewProps {
  state: PlannerState;
  onUpdate: (updater: (prev: PlannerState) => PlannerState) => void;
}

const GLASS_MODES: { id: CalendarGlassMode; label: string; hint: string }[] = [
  { id: 'clear', label: 'Clear', hint: 'iOS' },
  { id: 'frosted', label: 'Frosted', hint: 'Concept' },
  { id: 'blur', label: 'Blur', hint: 'One UI' },
];

const SEASONAL_BACKDROPS = [
  { src: '/calendar/mua_xuan.jpg', alt: 'Mùa xuân hoa nở (Tháng 1 – 3)' },
  { src: '/calendar/mua_he.jpg', alt: 'Mùa hè rực rỡ (Tháng 4 – 6)' },
  { src: '/calendar/calendar.jpg', alt: 'Biển xanh lấp lánh (Tháng 7 – 9)' },
  { src: '/calendar/mua_dong.jpg', alt: 'Mùa đông Giáng sinh (Tháng 10 – 12)' },
] as const;

function getSeasonIndex(monthIndex: number): 0 | 1 | 2 | 3 {
  if (monthIndex <= 2) return 0;
  if (monthIndex <= 5) return 1;
  if (monthIndex <= 8) return 2;
  return 3;
}

export function CalendarView({ state, onUpdate }: CalendarViewProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState(0); // 0 = Jan 2027
  const [selectedDate, setSelectedDate] = useState('2027-01-01');
  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newCategory, setNewCategory] = useState<Category>('personal');

  const glassMode: CalendarGlassMode = state.calendarGlass ?? 'clear';
  const glassClass =
    glassMode === 'frosted'
      ? 'cal-glass-frosted'
      : glassMode === 'blur'
        ? 'cal-glass-blur'
        : 'cal-glass-clear';

  const activeSeason = getSeasonIndex(month);

  const grid = useMemo(() => getMonthGrid2027(month), [month]);

  const itemsByDate = useMemo(() => {
    const map = new Map<
      string,
      { events: CalendarEvent[]; taskCount: number; goalCount: number; dots: string[] }
    >();

    const ensure = (d: string) => {
      let entry = map.get(d);
      if (!entry) {
        entry = { events: [], taskCount: 0, goalCount: 0, dots: [] };
        map.set(d, entry);
      }
      return entry;
    };

    for (const ev of state.events) {
      const e = ensure(ev.date);
      e.events.push(ev);
      e.dots.push(CATEGORY_META[ev.category].dot);
    }
    for (const t of state.tasks) {
      if (!t.dueDate) continue;
      const e = ensure(t.dueDate);
      e.taskCount++;
      e.dots.push('bg-sky-300');
    }
    for (const g of state.goals) {
      if (!g.targetDate) continue;
      const e = ensure(g.targetDate);
      e.goalCount++;
      e.dots.push('bg-amber-300');
    }
    return map;
  }, [state.events, state.tasks, state.goals]);

  const dayEvents = state.events.filter((e) => e.date === selectedDate);
  const dayTasks = state.tasks.filter((t) => t.dueDate === selectedDate);
  const dayGoals = state.goals.filter((g) => g.targetDate === selectedDate);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.cal-grid-anim', {
        y: 8,
        opacity: 0,
        duration: 0.28,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: scopeRef, dependencies: [month] },
  );

  const changeMonth = (next: number) => {
    const clamped = Math.max(0, Math.min(11, next));
    setMonth(clamped);
    const mStr = String(clamped + 1).padStart(2, '0');
    setSelectedDate(`2027-${mStr}-01`);
  };

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const ev: CalendarEvent = {
      id: uid('evt'),
      title: newTitle.trim(),
      date: selectedDate,
      category: newCategory,
      note: newNote.trim(),
    };
    onUpdate((prev) => ({
      ...prev,
      events: [...prev.events, ev].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setNewTitle('');
    setNewNote('');
  };

  const deleteEvent = (id: string) => {
    onUpdate((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
  };

  return (
    <div ref={scopeRef} className="space-y-5 pb-8">
      {/* Subtle inline SVG liquid-glass refraction filter for Chromium Clear (iOS) mode */}
      <svg aria-hidden="true" className="pointer-events-none fixed h-0 w-0">
        <defs>
          <filter id="cal-ios-refract" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.018"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="3" result="softNoise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="softNoise"
              scale="10"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Header + Glass Style Switcher + Month Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Lịch năm 2027</h1>
          <p className="text-xs text-[var(--muted)] sm:text-sm">
            Gộp trực tiếp sự kiện, hạn Kanban và cột mốc mục tiêu trên bề mặt kính 2027
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Mode Glass Switcher: Clear (iOS) / Frosted (Concept) / Blur (One UI) */}
          <div
            role="radiogroup"
            aria-label="Chọn hiệu ứng kính cho Lịch 2027"
            className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-1"
          >
            {GLASS_MODES.map((m) => {
              const active = glassMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdate((prev) => ({ ...prev, calendarGlass: m.id }))}
                  className={`touch-press cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-teal-700 text-white shadow-xs dark:bg-[#E05A6D] dark:text-[#FFF5F6]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {m.label}
                  <span className="ml-1 hidden text-[10px] opacity-75 sm:inline">{m.hint}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-1">
            <button
              type="button"
              disabled={month === 0}
              onClick={() => changeMonth(month - 1)}
              aria-label="Tháng trước"
              className="touch-press cursor-pointer rounded-lg p-1.5 text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-display min-w-[100px] text-center text-xs font-bold sm:text-sm">
              {MONTHS_VI[month]} 2027
            </span>
            <button
              type="button"
              disabled={month === 11}
              onClick={() => changeMonth(month + 1)}
              aria-label="Tháng sau"
              className="touch-press cursor-pointer rounded-lg p-1.5 text-[var(--ink)] hover:bg-[var(--surface-subtle)] disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Scenic Glass Stage with 4 seasonal backdrops cross-fading by quarter */}
      <div className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-[#121A26] p-4 text-white shadow-2xl sm:p-6">
        {SEASONAL_BACKDROPS.map((bg, idx) => (
          <img
            key={bg.src}
            src={bg.src}
            alt=""
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-center transition-opacity duration-700 ease-out ${
              idx === activeSeason ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
            glassMode === 'clear'
              ? 'bg-gradient-to-br from-[#0A121D]/40 via-[#0E1826]/26 to-[#141A29]/42'
              : 'bg-gradient-to-br from-[#0A121D]/30 via-transparent to-[#141A29]/36'
          }`}
        />

        <div className="relative z-10 space-y-4">
          {/* Horizontal 12-month Glass Pill Strip */}
          <div className="scroll-strip -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {MONTHS_VI.map((label, idx) => {
              const active = idx === month;
              const mPrefix = `2027-${String(idx + 1).padStart(2, '0')}`;
              const count =
                state.events.filter((e) => e.date.startsWith(mPrefix)).length +
                state.tasks.filter((t) => t.dueDate?.startsWith(mPrefix)).length +
                state.goals.filter((g) => g.targetDate.startsWith(mPrefix)).length;

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => changeMonth(idx)}
                  className={`touch-press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border border-white/70 bg-white/90 text-slate-950 shadow-md dark:border-[#E05A6D] dark:bg-[#E05A6D] dark:text-[#FFF5F6]'
                      : 'crystal-glass-handle text-white/90 hover:text-white'
                  }`}
                >
                  <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">Thg {idx + 1}</span>
                  {count > 0 && (
                    <span
                      className={`font-mono-num rounded-full px-1.5 text-[10px] ${
                        active
                          ? 'bg-teal-600 text-white dark:bg-white/25 dark:text-white'
                          : 'bg-black/35 text-white'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            {/* Glass Month Grid */}
            <section className={`cal-grid-anim ${glassClass} relative overflow-hidden rounded-3xl p-4 sm:p-5`}>
              {/* Top specular sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-px left-1/5 h-[1.5px] w-3/5 bg-gradient-to-r from-transparent via-white/85 to-transparent"
              />

              <div className="mb-2 grid grid-cols-7 text-center">
                {WEEKDAYS_VI.map((wd, i) => (
                  <div
                    key={wd}
                    className={`py-1.5 text-[11px] font-bold tracking-wider uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] ${
                      i >= 5 ? 'text-rose-200' : 'text-white/85'
                    }`}
                  >
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {grid.map((cell) => {
                  const info = itemsByDate.get(cell.dateStr);
                  const isSelected = cell.dateStr === selectedDate;
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => {
                        setSelectedDate(cell.dateStr);
                        if (!cell.inMonth && cell.dateStr.startsWith('2027-')) {
                          const nextM = Number(cell.dateStr.slice(5, 7)) - 1;
                          if (nextM >= 0 && nextM <= 11) setMonth(nextM);
                        }
                      }}
                      className={`touch-press flex min-h-[54px] cursor-pointer flex-col items-center justify-between rounded-2xl border p-1.5 text-center transition sm:min-h-[68px] sm:p-2 ${
                        isSelected
                          ? 'border-white/85 bg-white/25 shadow-[inset_0_1px_2px_rgba(255,255,255,0.75),0_8px_20px_-8px_rgba(0,0,0,0.45)] ring-2 ring-teal-300/60 dark:ring-[#E05A6D]/75'
                          : 'border-white/10 bg-black/22 hover:border-white/35 hover:bg-white/14'
                      } ${!cell.inMonth ? 'opacity-35' : ''}`}
                    >
                      <span
                        className={`font-mono-num text-xs font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] sm:text-sm ${
                          isSelected
                            ? 'text-white'
                            : cell.isWeekend
                              ? 'text-rose-200'
                              : 'text-white/95'
                        }`}
                      >
                        {cell.day}
                      </span>

                      <div className="flex flex-wrap justify-center gap-1">
                        {(info?.dots ?? []).slice(0, 4).map((dotClass, idx) => (
                          <span
                            key={idx}
                            className={`h-1.5 w-1.5 rounded-full shadow-[0_0_6px_rgba(0,0,0,0.6)] ${dotClass}`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Glass Selected Day Details */}
            <aside className={`${glassClass} relative flex flex-col overflow-hidden rounded-3xl p-5`}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-px left-1/4 h-[1.5px] w-1/2 bg-gradient-to-r from-transparent via-white/85 to-transparent"
              />

              <div className="flex items-center justify-between border-b border-white/20 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/30 bg-white/15">
                    <CalendarIcon className="h-4 w-4 text-white" />
                  </span>
                  <div className="drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                    <p className="text-[11px] font-medium text-white/75">Ngày đã chọn</p>
                    <h2 className="font-mono-num text-base font-bold text-white">
                      {formatDateVi(selectedDate)}
                    </h2>
                  </div>
                </div>
                <span className="rounded-full border border-white/25 bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-white/90">
                  {dayEvents.length + dayTasks.length + dayGoals.length} mục
                </span>
              </div>

              <div className="mt-4 flex-1 space-y-2.5">
                {dayEvents.length === 0 && dayTasks.length === 0 && dayGoals.length === 0 ? (
                  <div className="rounded-2xl border border-white/15 bg-black/28 p-6 text-center backdrop-blur-sm">
                    <Sparkles className="mx-auto h-6 w-6 text-amber-200/85" />
                    <p className="mt-2 text-xs font-semibold text-white">Ngày này đang trống</p>
                    <p className="mt-0.5 text-[11px] text-white/70">
                      Thêm cột mốc quan trọng hoặc lịch cá nhân cho ngày này ở bên dưới.
                    </p>
                  </div>
                ) : (
                  <>
                    {dayEvents.map((ev) => {
                      const cat = CATEGORY_META[ev.category];
                      return (
                        <div
                          key={ev.id}
                          className="flex items-start justify-between gap-2 rounded-2xl border border-white/20 bg-black/32 p-3 backdrop-blur-sm"
                        >
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-white/90">
                              <span className={`h-1.5 w-1.5 rounded-full ${cat.dot}`} />
                              Sự kiện · {cat.label}
                            </span>
                            <p className="text-sm font-semibold text-white">{ev.title}</p>
                            {ev.note && <p className="text-xs text-white/75">{ev.note}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteEvent(ev.id)}
                            aria-label="Xóa sự kiện"
                            className="cursor-pointer rounded-lg p-1.5 text-white/65 hover:bg-rose-500/25 hover:text-rose-200"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}

                    {dayGoals.map((g) => (
                      <div
                        key={g.id}
                        className="rounded-2xl border border-amber-300/35 bg-black/32 p-3 backdrop-blur-sm"
                      >
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                          <Target className="h-3.5 w-3.5" />
                          Hạn mục tiêu {g.quarter}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-white">{g.title}</p>
                      </div>
                    ))}

                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-2xl border border-sky-300/35 bg-black/32 p-3 backdrop-blur-sm"
                      >
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
                          <CheckSquare className="h-3.5 w-3.5" />
                          Thẻ Kanban ({t.status})
                        </p>
                        <p className="mt-1 text-sm font-semibold text-white">{t.title}</p>
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* Quick Add Event for Selected Day */}
              <form
                onSubmit={addEvent}
                className="mt-4 space-y-2 border-t border-white/20 pt-4"
              >
                <p className="text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                  Thêm mốc mới ngày {formatDateVi(selectedDate)}
                </p>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Tên sự kiện / cột mốc..."
                  className="w-full rounded-xl border border-white/25 bg-black/32 px-3 py-2 text-xs text-white placeholder:text-white/60 backdrop-blur-sm focus:border-white/60 focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Ghi chú ngắn..."
                    className="flex-1 rounded-xl border border-white/25 bg-black/32 px-3 py-2 text-xs text-white placeholder:text-white/60 backdrop-blur-sm focus:border-white/60 focus:outline-none"
                  />
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as Category)}
                    aria-label="Lĩnh vực sự kiện"
                    className="rounded-xl border border-white/25 bg-slate-900/75 px-2.5 py-2 text-xs text-white"
                  >
                    {(Object.keys(CATEGORY_META) as Category[]).map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_META[c].label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="touch-press inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-teal-500 dark:bg-[#E05A6D] dark:text-[#FFF5F6] dark:hover:bg-[#EA6D7E]"
                >
                  <Plus className="h-4 w-4" />
                  Lưu vào lịch 2027
                </button>
              </form>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

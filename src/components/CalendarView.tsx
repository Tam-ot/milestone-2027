import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Bell,
  BellRing,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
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
  type EventReminderLeadMinutes,
  type PlannerState,
} from '../types';
import {
  MONTHS_VI,
  VIETNAM_HOLIDAYS_2027,
  WEEKDAYS_VI,
  formatDateVi,
  getMonthGrid2027,
  getVietnamHolidaysByDate,
} from '../lib/date2027';
import {
  EVENT_REMINDER_OPTIONS,
  formatReminderLeadLabel,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
  type BrowserNotifPermission,
} from '../lib/reminders';
import { uid } from '../lib/storage';
import { CategoryIcon } from './CategoryBadge';

gsap.registerPlugin(useGSAP);

interface CalendarViewProps {
  state: PlannerState;
  onUpdate: (updater: (prev: PlannerState) => PlannerState) => void;
  onNotify?: (msg: string) => void;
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

const SWIPE_COMPLETE_THRESHOLD = 46;
const SWIPE_MAX_OFFSET = 84;

interface SwipeableCalendarEventCardProps {
  ev: CalendarEvent;
  onToggleDone: (id: string) => void;
  onDelete: (id: string) => void;
}

function SwipeableCalendarEventCard({
  ev,
  onToggleDone,
  onDelete,
}: SwipeableCalendarEventCardProps) {
  const cat = CATEGORY_META[ev.category];
  const isDone = Boolean(ev.done);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastDx: number;
    locked: 'none' | 'horizontal' | 'vertical';
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastDx: 0,
      locked: 'none',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.locked === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (dx > 0 && dx > Math.abs(dy) * 1.15) {
        g.locked = 'horizontal';
        setDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore capture error
        }
      } else {
        g.locked = 'vertical';
        return;
      }
    }

    if (g.locked === 'horizontal') {
      const clamped = Math.max(0, Math.min(SWIPE_MAX_OFFSET, dx));
      g.lastDx = clamped;
      setDragX(clamped);
    }
  };

  const finishGesture = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const shouldToggle =
      !cancelled && g.locked === 'horizontal' && g.lastDx >= SWIPE_COMPLETE_THRESHOLD;
    gestureRef.current = null;
    setDragging(false);
    setDragX(0);
    if (shouldToggle) {
      onToggleDone(ev.id);
    }
  };

  const swipeReady = dragX >= SWIPE_COMPLETE_THRESHOLD;

  return (
    <div className="relative overflow-hidden rounded-xl sm:rounded-2xl">
      {/* Neon green swipe-right reveal track */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center gap-1.5 px-3 transition-opacity duration-150 ${
          dragX > 4 ? 'opacity-100' : 'opacity-0'
        } ${
          swipeReady
            ? 'bg-[#39FF14]/35 text-[#C8FFB8]'
            : 'bg-[#39FF14]/16 text-[#8CFF73]'
        }`}
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded-full border transition-transform duration-150 sm:h-6 sm:w-6 ${
            swipeReady
              ? 'scale-110 border-[#39FF14] bg-[#39FF14] text-[#042407] shadow-[0_0_12px_rgba(57,255,20,0.95)]'
              : 'scale-90 border-[#39FF14]/70 bg-[#39FF14]/20 text-[#39FF14]'
          }`}
        >
          <Check className="h-3 w-3 stroke-[3] sm:h-3.5 sm:w-3.5" />
        </span>
        <span className="text-[9px] font-bold tracking-wide sm:text-xs">
          {isDone ? 'Bỏ hoàn thành' : 'Hoàn thành'}
        </span>
      </div>

      {/* Foreground swipeable card */}
      <div
        title="Tick hoặc kéo nhẹ sang phải để đánh dấu hoàn thành"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishGesture(e, false)}
        onPointerCancel={(e) => finishGesture(e, true)}
        style={{
          transform: dragX > 0 ? `translate3d(${dragX}px, 0, 0)` : undefined,
        }}
        className={`relative flex touch-pan-y select-none items-start justify-between gap-1.5 rounded-xl border p-1.5 sm:gap-2.5 sm:rounded-2xl sm:p-3 ${
          dragging ? '' : 'transition-[transform,background-color,border-color,box-shadow] duration-250 ease-out'
        } ${
          isDone
            ? 'border-[#39FF14]/90 bg-[#0D2E12]/80 shadow-[0_0_18px_-4px_rgba(57,255,20,0.65),inset_0_0_14px_rgba(57,255,20,0.2)]'
            : 'border-white/20 bg-black/38 hover:border-white/35'
        }`}
      >
        {/* Left Tick Button */}
        <button
          type="button"
          onClick={() => onToggleDone(ev.id)}
          aria-pressed={isDone}
          aria-label={isDone ? 'Bỏ đánh dấu hoàn thành sự kiện' : 'Đánh dấu hoàn thành sự kiện'}
          className={`touch-press mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full border transition sm:h-5 sm:w-5 ${
            isDone
              ? 'border-[#39FF14] bg-[#39FF14] text-[#042407] shadow-[0_0_12px_rgba(57,255,20,0.9)]'
              : 'border-white/40 bg-white/10 text-transparent hover:border-[#39FF14]/85 hover:bg-[#39FF14]/15 hover:text-[#39FF14]/70'
          }`}
        >
          <Check className="h-2.5 w-2.5 stroke-[3] sm:h-3 sm:w-3" />
        </button>

        <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
          <div className="flex flex-wrap items-center gap-1">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8px] font-semibold sm:gap-1.5 sm:px-2 sm:text-[10px] ${
                isDone
                  ? 'border-[#39FF14]/55 bg-[#39FF14]/18 text-[#C8FFB8]'
                  : 'border-white/20 bg-white/12 text-white/90'
              }`}
            >
              <CategoryIcon category={ev.category} className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              {cat.label}
            </span>
            {ev.time && (
              <span
                className={`font-mono-num inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[8px] font-semibold sm:text-[10px] ${
                  isDone ? 'bg-[#39FF14]/18 text-[#B5FFA1]' : 'bg-white/12 text-white/85'
                }`}
              >
                <Clock className="h-2.5 w-2.5" />
                {ev.time}
              </span>
            )}
            {isDone && (
              <span className="inline-flex items-center rounded-full bg-[#39FF14] px-1.5 py-0.5 text-[8px] font-extrabold text-[#042407] shadow-[0_0_10px_rgba(57,255,20,0.75)] sm:px-2 sm:text-[9.5px]">
                Đã xong
              </span>
            )}
          </div>
          <p
            className={`text-[10px] leading-snug font-semibold sm:text-sm ${
              isDone
                ? 'text-[#C8FFB8] line-through decoration-[#39FF14] decoration-2'
                : 'text-white'
            }`}
          >
            {ev.title}
          </p>
          {ev.reminderMinutes && ev.reminderMinutes.length > 0 && (
            <p
              className={`flex flex-wrap items-center gap-1 text-[8px] font-medium sm:text-[10.5px] ${
                isDone ? 'text-[#8CFF73]/75 line-through' : 'text-amber-200/95'
              }`}
            >
              <Bell className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" />
              <span>Nhắc: {ev.reminderMinutes.map(formatReminderLeadLabel).join(' · ')}</span>
            </p>
          )}
          {ev.note && (
            <p
              className={`hidden text-xs sm:block ${
                isDone ? 'text-[#B5FFA1]/75' : 'text-white/75'
              }`}
            >
              {ev.note}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDelete(ev.id)}
          aria-label="Xóa sự kiện"
          className="shrink-0 cursor-pointer rounded-lg p-1 text-white/65 hover:bg-rose-500/25 hover:text-rose-200 sm:p-1.5"
        >
          <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
        </button>
      </div>
    </div>
  );
}

export function CalendarView({ state, onUpdate, onNotify }: CalendarViewProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const testTimerRef = useRef<number | null>(null);
  const [month, setMonth] = useState(0); // 0 = Jan 2027
  const [selectedDate, setSelectedDate] = useState('2027-01-01');
  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [newCategory, setNewCategory] = useState<Category>('personal');
  const [newReminders, setNewReminders] = useState<EventReminderLeadMinutes[]>([0, 15]);
  const [notifPerm, setNotifPerm] = useState<BrowserNotifPermission>(() =>
    getBrowserNotificationPermission(),
  );
  const [testCountdown, setTestCountdown] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (testTimerRef.current) window.clearInterval(testTimerRef.current);
    };
  }, []);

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
      e.dots.push(
        ev.done
          ? 'bg-[#39FF14] shadow-[0_0_8px_rgba(57,255,20,0.95)]'
          : CATEGORY_META[ev.category].dot,
      );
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

  const monthCounts = useMemo(() => {
    const counts = new Array<number>(12).fill(0);
    const bump = (date?: string) => {
      if (!date || !date.startsWith('2027-')) return;
      const m = Number(date.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) counts[m]++;
    };
    for (const ev of state.events) bump(ev.date);
    for (const t of state.tasks) bump(t.dueDate);
    for (const g of state.goals) bump(g.targetDate);
    return counts;
  }, [state.events, state.tasks, state.goals]);

  const dayHolidays = getVietnamHolidaysByDate(selectedDate);
  const dayEvents = state.events.filter((e) => e.date === selectedDate);
  const dayTasks = state.tasks.filter((t) => t.dueDate === selectedDate);
  const dayGoals = state.goals.filter((g) => g.targetDate === selectedDate);

  const monthHolidays = useMemo(() => {
    const prefix = `2027-${String(month + 1).padStart(2, '0')}-`;
    return VIETNAM_HOLIDAYS_2027.filter((h) => h.date.startsWith(prefix));
  }, [month]);

  const monthsWithPublicHoliday = useMemo(() => {
    const set = new Set<number>();
    for (const h of VIETNAM_HOLIDAYS_2027) {
      if (h.kind === 'public') set.add(Number(h.date.slice(5, 7)) - 1);
    }
    return set;
  }, []);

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

  const toggleReminderLead = (mins: EventReminderLeadMinutes) => {
    setNewReminders((prev) =>
      prev.includes(mins)
        ? prev.filter((m) => m !== mins)
        : [...prev, mins].sort((a, b) => a - b),
    );
  };

  const handleTestLockScreenNotification = async () => {
    let perm = getBrowserNotificationPermission();
    if (perm === 'default') {
      perm = await requestBrowserNotificationPermission();
    }
    setNotifPerm(perm);

    if (perm !== 'granted') {
      onNotify?.(
        perm === 'denied'
          ? 'Trình duyệt đang chặn thông báo — hãy bật lại quyền Thông báo cho trang web trong Cài đặt trình duyệt'
          : 'Thiết bị chưa hỗ trợ thông báo màn hình chờ của trình duyệt',
      );
      return;
    }

    if (testTimerRef.current) window.clearInterval(testTimerRef.current);
    setTestCountdown(5);
    onNotify?.('Đếm ngược 5 giây — hãy khóa màn hình điện thoại hoặc thu nhỏ cửa sổ để kiểm tra!');

    let left = 5;
    testTimerRef.current = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (testTimerRef.current) window.clearInterval(testTimerRef.current);
        testTimerRef.current = null;
        setTestCountdown(null);
        void sendBrowserNotification(
          'Lịch 2027 · Thông báo thử thành công!',
          `Thông báo màn hình chờ đã hoạt động trên thiết bị của bạn (ngày ${formatDateVi(selectedDate)} · ${newTime}).`,
          `milestone-lockscreen-test-${Date.now()}`,
        );
      } else {
        setTestCountdown(left);
      }
    }, 1000);
  };

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const ev: CalendarEvent = {
      id: uid('evt'),
      title: newTitle.trim(),
      date: selectedDate,
      time: newTime || '09:00',
      reminderMinutes: newReminders.length > 0 ? [...newReminders] : undefined,
      category: newCategory,
      note: newNote.trim(),
    };
    onUpdate((prev) => ({
      ...prev,
      events: [...prev.events, ev].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setNewTitle('');
    setNewNote('');

    if (ev.reminderMinutes && ev.reminderMinutes.length > 0) {
      let perm = getBrowserNotificationPermission();
      if (perm === 'default') {
        perm = await requestBrowserNotificationPermission();
        setNotifPerm(perm);
      }
      onNotify?.(
        perm === 'granted'
          ? `Đã lưu lịch kèm ${ev.reminderMinutes.length} mốc nhắc lên màn hình chờ`
          : `Đã lưu lịch (${ev.reminderMinutes.length} mốc nhắc trong ứng dụng)`,
      );
    }
  };

  const toggleEventDone = (id: string) => {
    const target = state.events.find((e) => e.id === id);
    const nextDone = !target?.done;
    onUpdate((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === id ? { ...e, done: nextDone } : e)),
    }));
    if (target) {
      onNotify?.(
        nextDone
          ? `Đã hoàn thành "${target.title}"`
          : `Đã bỏ đánh dấu hoàn thành "${target.title}"`,
      );
    }
  };

  const deleteEvent = (id: string) => {
    onUpdate((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
  };

  return (
    <div ref={scopeRef} className="space-y-5 pb-8">
      {/* Header + Glass Style Switcher + Month Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Lịch năm 2027</h1>
          <p className="text-xs text-[var(--muted)] sm:text-sm">
            Gộp trực tiếp sự kiện, hạn Kanban và cột mốc mục tiêu trên bề mặt kính 2027
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Lock-screen / Desktop 5-second Notification Verification Button */}
          <button
            type="button"
            disabled={testCountdown !== null}
            onClick={() => void handleTestLockScreenNotification()}
            className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105 disabled:cursor-wait disabled:opacity-80"
          >
            <BellRing className={`h-3.5 w-3.5 ${testCountdown !== null ? 'animate-bounce' : ''}`} />
            {testCountdown !== null
              ? `Gửi sau ${testCountdown}s (khóa màn hình đi!)`
              : notifPerm === 'granted'
                ? 'Thử thông báo màn hình chờ (5s)'
                : 'Bật & thử thông báo màn hình chờ'}
          </button>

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
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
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

      {/* Scenic Glass Stage with 4 seasonal backdrops (scaled side-by-side landscape fit on mobile & desktop) */}
      <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-[#121A26] p-2 text-white shadow-xl sm:rounded-[2rem] sm:p-6">
        {SEASONAL_BACKDROPS.map((bg, idx) => (
          <img
            key={bg.src}
            src={bg.src}
            alt=""
            aria-hidden="true"
            decoding="async"
            loading={idx === activeSeason ? 'eager' : 'lazy'}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-400 ease-out ${
              idx === activeSeason ? 'visible opacity-100' : 'invisible opacity-0'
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

        <div className="relative z-10 space-y-2 sm:space-y-4">
          {/* Horizontal 12-month Glass Pill Strip */}
          <div className="scroll-strip -mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 sm:gap-1.5 sm:pb-1">
            {MONTHS_VI.map((label, idx) => {
              const active = idx === month;
              const count = monthCounts[idx];
              const hasPublicHoliday = monthsWithPublicHoliday.has(idx);

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => changeMonth(idx)}
                  className={`touch-press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold transition-colors sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                    active
                      ? 'border border-white/45 bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_6px_18px_-6px_var(--accent-shadow)]'
                      : 'cal-pill-glass text-white/90 hover:text-white'
                  }`}
                >
                  {hasPublicHoliday && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.9)]"
                    />
                  )}
                  <span className={active ? '' : 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'}>
                    Thg {idx + 1}
                  </span>
                  {count > 0 && (
                    <span
                      style={
                        active
                          ? {
                              backgroundColor:
                                'color-mix(in srgb, var(--accent-ink) 18%, transparent)',
                            }
                          : undefined
                      }
                      className={`font-mono-num rounded-full px-1.5 text-[10px] ${
                        active ? 'text-[var(--accent-ink)]' : 'bg-black/35 text-white'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)] items-stretch gap-1.5 sm:gap-4 lg:grid-cols-[1.35fr_1fr]">
            {/* Glass Month Grid */}
            <section className={`cal-grid-anim ${glassClass} relative min-w-0 overflow-hidden rounded-xl p-1.5 sm:rounded-3xl sm:p-5`}>
              {/* Top specular sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-px left-1/5 h-[1.5px] w-3/5 bg-gradient-to-r from-transparent via-white/85 to-transparent"
              />

              <div className="mb-1 grid grid-cols-7 text-center sm:mb-2">
                {WEEKDAYS_VI.map((wd, i) => (
                  <div
                    key={wd}
                    className={`py-0.5 text-[8.5px] font-bold tracking-wider uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] sm:py-1.5 sm:text-[11px] ${
                      i >= 5 ? 'text-rose-200' : 'text-white/85'
                    }`}
                  >
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-[2px] sm:gap-1.5">
                {grid.map((cell) => {
                  const info = itemsByDate.get(cell.dateStr);
                  const holidays = getVietnamHolidaysByDate(cell.dateStr);
                  const primaryHoliday = holidays[0];
                  const isPublicHoliday = holidays.some((h) => h.kind === 'public');
                  const isSpecialHoliday = holidays.length > 0;
                  const isSelected = cell.dateStr === selectedDate;

                  const cellDots = [
                    ...(isSpecialHoliday ? ['bg-red-500 ring-1 ring-red-200/80'] : []),
                    ...(info?.dots ?? []),
                  ];

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      title={
                        holidays.length > 0
                          ? holidays.map((h) => h.name).join(' · ')
                          : undefined
                      }
                      onClick={() => {
                        setSelectedDate(cell.dateStr);
                        if (!cell.inMonth && cell.dateStr.startsWith('2027-')) {
                          const nextM = Number(cell.dateStr.slice(5, 7)) - 1;
                          if (nextM >= 0 && nextM <= 11) setMonth(nextM);
                        }
                      }}
                      className={`touch-press flex min-h-[26px] cursor-pointer flex-col items-center justify-between rounded-lg border p-0.5 text-center transition sm:min-h-[72px] sm:rounded-2xl sm:p-2 ${
                        isSelected
                          ? isSpecialHoliday
                            ? 'border-red-400 bg-red-500/32 shadow-[inset_0_1px_2px_rgba(255,255,255,0.75),0_8px_20px_-8px_rgba(239,68,68,0.65)] ring-1 ring-red-400/90 sm:ring-2'
                            : 'border-[var(--accent)] bg-white/25 shadow-[inset_0_1px_2px_rgba(255,255,255,0.75),0_8px_20px_-8px_var(--accent-shadow)] ring-1 ring-[var(--accent)]/80 sm:ring-2'
                          : isPublicHoliday
                            ? 'border-red-400/70 bg-red-500/24 hover:border-red-300 hover:bg-red-500/32'
                            : isSpecialHoliday
                              ? 'border-red-400/45 bg-red-500/14 hover:border-red-300/80 hover:bg-red-500/22'
                              : 'border-white/10 bg-black/22 hover:border-white/35 hover:bg-white/14'
                      } ${!cell.inMonth ? 'opacity-35' : ''}`}
                    >
                      <span
                        className={`font-mono-num text-[9.5px] leading-tight font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] sm:text-sm ${
                          isSpecialHoliday
                            ? 'text-red-200'
                            : isSelected
                              ? 'text-white'
                              : cell.isWeekend
                                ? 'text-rose-200'
                                : 'text-white/95'
                        }`}
                      >
                        {cell.day}
                      </span>

                      {primaryHoliday && (
                        <span className="hidden max-w-full truncate rounded-full bg-red-600/85 px-1.5 py-[1px] text-[9px] leading-tight font-bold text-white shadow-xs sm:inline-block">
                          {primaryHoliday.shortName}
                        </span>
                      )}

                      <div className="flex flex-wrap justify-center gap-[2px] sm:gap-1">
                        {cellDots.slice(0, 3).map((dotClass, idx) => (
                          <span
                            key={idx}
                            className={`h-1 w-1 rounded-full shadow-[0_0_6px_rgba(0,0,0,0.6)] sm:h-1.5 sm:w-1.5 ${dotClass}`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Vietnam Holidays & Special Events Quick Strip for current month */}
              {monthHolidays.length > 0 && (
                <div className="mt-2 border-t border-white/15 pt-1.5 sm:mt-4 sm:pt-3">
                  <div className="mb-1 flex items-center gap-1 text-[8.5px] font-bold text-red-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)] sm:mb-2 sm:gap-1.5 sm:text-[11px]">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.9)] sm:h-2 sm:w-2" />
                    <span className="truncate">Ngày lễ VN · {MONTHS_VI[month]}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 sm:gap-1.5">
                    {monthHolidays.map((h) => {
                      const active = selectedDate === h.date;
                      return (
                        <button
                          key={`${h.date}-${h.name}`}
                          type="button"
                          onClick={() => setSelectedDate(h.date)}
                          className={`touch-press inline-flex cursor-pointer items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8.5px] font-semibold transition sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px] ${
                            active
                              ? 'border-red-300 bg-red-600 text-white shadow-sm'
                              : h.kind === 'public'
                                ? 'border-red-400/70 bg-red-500/28 text-red-50 hover:bg-red-500/40'
                                : 'border-red-400/45 bg-red-500/18 text-red-100 hover:bg-red-500/30'
                          }`}
                        >
                          <span className="font-mono-num text-[8px] font-bold text-red-200 sm:text-[10px]">
                            {h.date.slice(8, 10)}/{h.date.slice(5, 7)}
                          </span>
                          <span>{h.shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Glass Selected Day Details */}
            <aside className={`${glassClass} relative flex min-w-0 flex-col overflow-hidden rounded-xl p-2 sm:rounded-3xl sm:p-5`}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-px left-1/4 h-[1.5px] w-1/2 bg-gradient-to-r from-transparent via-white/85 to-transparent"
              />

              <div className="flex items-center justify-between gap-1 border-b border-white/20 pb-1.5 sm:pb-3">
                <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                  <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/35 bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_6px_16px_-6px_var(--accent-shadow)] sm:flex">
                    <CalendarIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                    <p className="text-[8.5px] font-medium text-white/75 sm:text-[11px]">Ngày chọn</p>
                    <h2 className="font-mono-num truncate text-[11px] font-bold text-white sm:text-base">
                      {formatDateVi(selectedDate)}
                    </h2>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--accent)]/60 bg-black/35 px-1.5 py-0.5 text-[8.5px] font-semibold text-white/95 sm:px-2.5 sm:py-1 sm:text-[11px]">
                  {dayHolidays.length + dayEvents.length + dayTasks.length + dayGoals.length} mục
                </span>
              </div>

              <div className="mt-2 max-h-[128px] flex-1 space-y-1.5 overflow-y-auto sm:mt-4 sm:max-h-none sm:space-y-2.5">
                {dayHolidays.length === 0 &&
                dayEvents.length === 0 &&
                dayTasks.length === 0 &&
                dayGoals.length === 0 ? (
                  <div className="rounded-xl border border-white/15 bg-black/32 p-2.5 text-center sm:rounded-2xl sm:p-6">
                    <Sparkles className="mx-auto h-4 w-4 text-amber-200/85 sm:h-6 sm:w-6" />
                    <p className="mt-1 text-[10px] font-semibold text-white sm:mt-2 sm:text-xs">Ngày này trống</p>
                    <p className="mt-0.5 hidden text-[11px] text-white/70 sm:block">
                      Thêm cột mốc quan trọng hoặc lịch cá nhân cho ngày này ở bên dưới.
                    </p>
                  </div>
                ) : (
                  <>
                    {dayHolidays.map((h) => (
                      <div
                        key={`${h.date}-${h.name}`}
                        className="rounded-xl border border-red-400/65 bg-red-600/28 p-1.5 shadow-[0_8px_22px_-12px_rgba(239,68,68,0.65)] sm:rounded-2xl sm:p-3"
                      >
                        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[8px] font-bold text-white sm:px-2 sm:text-[10px]">
                            {h.kind === 'public' ? 'Lễ VN' : 'Đặc biệt VN'}
                          </span>
                          {h.lunarLabel && (
                            <span className="font-mono-num rounded-full border border-red-300/45 bg-black/30 px-1.5 py-0.5 text-[8px] font-semibold text-red-100 sm:px-2 sm:text-[10px]">
                              {h.lunarLabel}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[10px] leading-snug font-bold text-red-50 sm:mt-1.5 sm:text-sm">
                          {h.name}
                        </p>
                      </div>
                    ))}

                    {dayEvents.map((ev) => (
                      <SwipeableCalendarEventCard
                        key={ev.id}
                        ev={ev}
                        onToggleDone={toggleEventDone}
                        onDelete={deleteEvent}
                      />
                    ))}

                    {dayGoals.map((g) => (
                      <div
                        key={g.id}
                        className="rounded-xl border border-amber-300/35 bg-black/36 p-1.5 sm:rounded-2xl sm:p-3"
                      >
                        <p className="flex items-center gap-1 text-[8.5px] font-semibold text-amber-200 sm:gap-1.5 sm:text-[11px]">
                          <Target className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />
                          Mục tiêu {g.quarter}
                        </p>
                        <p className="mt-0.5 text-[10px] leading-snug font-semibold text-white sm:mt-1 sm:text-sm">
                          {g.title}
                        </p>
                      </div>
                    ))}

                    {dayTasks.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-sky-300/35 bg-black/36 p-1.5 sm:rounded-2xl sm:p-3"
                      >
                        <p className="flex items-center gap-1 text-[8.5px] font-semibold text-sky-200 sm:gap-1.5 sm:text-[11px]">
                          <CheckSquare className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />
                          Kanban ({t.status})
                        </p>
                        <p className="mt-0.5 text-[10px] leading-snug font-semibold text-white sm:mt-1 sm:text-sm">
                          {t.title}
                        </p>
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* Quick Add Event for Selected Day */}
              <form
                onSubmit={(e) => void addEvent(e)}
                className="mt-2 space-y-1.5 border-t border-white/20 pt-2 sm:mt-4 sm:space-y-2 sm:pt-4"
              >
                <p className="truncate text-[9px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] sm:text-xs">
                  + Thêm mốc {formatDateVi(selectedDate).slice(0, 5)}
                </p>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Tên sự kiện..."
                  className="w-full rounded-lg border border-white/25 bg-black/36 px-2 py-1 text-[10px] text-white placeholder:text-white/60 focus:border-[var(--accent)] focus:outline-none sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs"
                />
                <div className="flex flex-col gap-1 sm:flex-row sm:gap-2">
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    aria-label="Giờ diễn ra sự kiện"
                    className="font-mono-num rounded-lg border border-white/25 bg-black/36 px-2 py-1 text-[10px] text-white focus:border-[var(--accent)] focus:outline-none sm:w-28 sm:rounded-xl sm:px-2.5 sm:py-2 sm:text-xs"
                  />
                  <input
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Ghi chú..."
                    className="min-w-0 flex-1 rounded-lg border border-white/25 bg-black/36 px-2 py-1 text-[10px] text-white placeholder:text-white/60 focus:border-[var(--accent)] focus:outline-none sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs"
                  />
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as Category)}
                    aria-label="Lĩnh vực sự kiện"
                    className="rounded-lg border border-white/25 bg-slate-900/75 px-1.5 py-1 text-[10px] text-white sm:rounded-xl sm:px-2.5 sm:py-2 sm:text-xs"
                  >
                    {(Object.keys(CATEGORY_META) as Category[]).map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_META[c].label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Event Reminder Lead-Time Selector: On time, 5m, 15m, 30m, 1d, 2d, 5d */}
                <div className="space-y-1">
                  <p className="flex items-center gap-1 text-[8.5px] font-semibold text-white/80 sm:text-[11px]">
                    <Bell className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    Thông báo trước:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {EVENT_REMINDER_OPTIONS.map((opt) => {
                      const active = newReminders.includes(opt.minutes);
                      return (
                        <button
                          key={opt.minutes}
                          type="button"
                          onClick={() => toggleReminderLead(opt.minutes)}
                          title={opt.label}
                          aria-pressed={active}
                          className={`touch-press cursor-pointer rounded-full border px-1.5 py-0.5 text-[8.5px] font-semibold transition sm:px-2 sm:py-0.5 sm:text-[10.5px] ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                              : 'border-white/20 bg-black/30 text-white/75 hover:border-white/45 hover:text-white'
                          }`}
                        >
                          {opt.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="touch-press inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-[var(--accent)] px-2 py-1.5 text-[10px] font-semibold text-[var(--accent-ink)] shadow-[0_8px_20px_-8px_var(--accent-shadow)] hover:bg-[var(--accent-hover)] sm:gap-1.5 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-xs"
                >
                  <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                  Lưu lịch &amp; hẹn nhắc
                </button>
              </form>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

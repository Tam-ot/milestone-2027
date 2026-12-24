import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { CATEGORY_META, type Category, type Habit, type PlannerState } from '../types';
import { computeStreak, getRecentDates } from '../lib/date2027';
import { uid } from '../lib/storage';
import { CategoryIconOrb } from './CategoryBadge';

gsap.registerPlugin(useGSAP);

interface HabitsViewProps {
  state: PlannerState;
  onUpdate: (updater: (prev: PlannerState) => PlannerState) => void;
}

const DAY_SHORT_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function HabitsView({ state, onUpdate }: HabitsViewProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('health');
  const [targetPerWeek, setTargetPerWeek] = useState(5);

  const days = useMemo(() => getRecentDates(10), []);
  const last7 = days.slice(-7);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.habit-card', {
        y: 14,
        opacity: 0,
        duration: 0.34,
        stagger: 0.045,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: scopeRef },
  );

  const toggleDay = (habitId: string, dateStr: string, el?: HTMLElement | null) => {
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(
        el,
        { scale: 0.82 },
        { scale: 1, duration: 0.26, ease: 'back.out(2.4)', clearProps: 'transform' },
      );
    }

    onUpdate((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const nextLogs = { ...h.logs };
        if (nextLogs[dateStr]) {
          delete nextLogs[dateStr];
        } else {
          nextLogs[dateStr] = true;
        }
        return { ...h, logs: nextLogs };
      }),
    }));
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const habit: Habit = {
      id: uid('hab'),
      title: title.trim(),
      category,
      targetPerWeek,
      logs: {},
    };
    onUpdate((prev) => ({ ...prev, habits: [habit, ...prev.habits] }));
    setTitle('');
  };

  const deleteHabit = (id: string) => {
    onUpdate((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
  };

  const totalCheckedToday = state.habits.filter((h) => h.logs[days[days.length - 1]]).length;

  return (
    <div ref={scopeRef} className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Thói quen & Nhịp độ</h1>
          <p className="text-xs text-[var(--muted)] sm:text-sm">
            Xây đà trước thềm 2027 — một chạm để tích hoàn thành từng ngày
          </p>
        </div>
        <div className="bento-card flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
          <span>
            Hôm nay:{' '}
            <strong className="font-mono-num">
              {totalCheckedToday}/{state.habits.length}
            </strong>{' '}
            thói quen
          </span>
        </div>
      </div>

      {/* Add Habit Bar */}
      <form
        onSubmit={addHabit}
        className="bento-card flex flex-col gap-2.5 rounded-2xl p-4 sm:flex-row sm:items-center"
      >
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Thêm thói quen mới cho năm 2027 (VD: Uống đủ 2L nước, Học ngoại ngữ 20p)..."
          className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            aria-label="Lĩnh vực thói quen"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs font-semibold"
          >
            {(Object.keys(CATEGORY_META) as Category[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </select>
          <select
            value={targetPerWeek}
            onChange={(e) => setTargetPerWeek(Number(e.target.value))}
            aria-label="Mục tiêu số buổi mỗi tuần"
            className="font-mono-num rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs font-semibold"
          >
            {[3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n} ngày/tuần
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-ink)] shadow-[0_6px_18px_-8px_var(--accent-shadow)] hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            Thêm
          </button>
        </div>
      </form>

      {/* Habit List */}
      <div className="grid gap-4">
        {state.habits.map((habit) => {
          const cat = CATEGORY_META[habit.category];
          const streak = computeStreak(habit.logs);
          const weekDone = last7.filter((d) => habit.logs[d]).length;
          const pct = Math.min(100, Math.round((weekDone / habit.targetPerWeek) * 100));

          return (
            <article key={habit.id} className="habit-card bento-card min-w-0 overflow-hidden rounded-2xl p-3.5 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryIconOrb category={habit.category} />
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.badge}`}
                    >
                      {cat.label}
                    </span>
                    <span className="font-mono-num inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                      <Flame className="h-3.5 w-3.5" />
                      {streak} ngày liên tiếp
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold sm:text-lg">{habit.title}</h2>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-mono-num text-sm font-bold text-[var(--accent-text)]">
                      {weekDone}/{habit.targetPerWeek}
                    </p>
                    <p className="text-[10px] text-[var(--muted)]">7 ngày qua ({pct}%)</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteHabit(habit.id)}
                    aria-label="Xóa thói quen"
                    className="cursor-pointer rounded-lg p-1.5 text-[var(--muted)] hover:bg-rose-500/15 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Mobile: compact 7-day grid fitting 100% viewport width (zero horizontal overflow) */}
              <div className="mt-3.5 grid grid-cols-7 gap-1 sm:hidden">
                {last7.map((dateStr, idx) => {
                  const done = Boolean(habit.logs[dateStr]);
                  const isToday = idx === last7.length - 1;
                  const [y, m, d] = dateStr.split('-').map(Number);
                  const wd = DAY_SHORT_VI[new Date(y, m - 1, d).getDay()];

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={(e) => toggleDay(habit.id, dateStr, e.currentTarget)}
                      aria-pressed={done}
                      className={`touch-press flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl border py-2 transition ${
                        done
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_4px_12px_-4px_var(--accent-shadow)]'
                          : isToday
                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70'
                      }`}
                    >
                      <span
                        className={`text-[9.5px] font-semibold ${
                          done ? 'opacity-90' : 'text-[var(--muted)]'
                        }`}
                      >
                        {isToday ? 'Nay' : wd}
                      </span>
                      <span className="font-mono-num text-[11px] font-bold">
                        {String(d).padStart(2, '0')}
                      </span>
                      <span
                        style={
                          done
                            ? {
                                backgroundColor:
                                  'color-mix(in srgb, var(--accent-ink) 20%, transparent)',
                              }
                            : undefined
                        }
                        className={`flex h-4 w-4 items-center justify-center rounded-full ${
                          done ? '' : 'bg-[var(--surface)]'
                        }`}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Tablet & Desktop: full 10-day strip */}
              <div className="scroll-strip mt-4 hidden gap-2 overflow-x-auto pb-1 sm:flex">
                {days.map((dateStr, idx) => {
                  const done = Boolean(habit.logs[dateStr]);
                  const isToday = idx === days.length - 1;
                  const [y, m, d] = dateStr.split('-').map(Number);
                  const wd = DAY_SHORT_VI[new Date(y, m - 1, d).getDay()];

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={(e) => toggleDay(habit.id, dateStr, e.currentTarget)}
                      aria-pressed={done}
                      className={`touch-press flex min-w-[52px] flex-1 cursor-pointer flex-col items-center gap-1 rounded-xl border py-2.5 transition ${
                        done
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_6px_16px_-6px_var(--accent-shadow)]'
                          : isToday
                            ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] hover:border-[var(--accent)]'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 hover:border-[var(--accent-border)]'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-semibold ${
                          done ? 'opacity-90' : 'text-[var(--muted)]'
                        }`}
                      >
                        {isToday ? 'Hôm nay' : wd}
                      </span>
                      <span className="font-mono-num text-xs font-bold">{String(d).padStart(2, '0')}</span>
                      <span
                        style={
                          done
                            ? {
                                backgroundColor:
                                  'color-mix(in srgb, var(--accent-ink) 20%, transparent)',
                              }
                            : undefined
                        }
                        className={`flex h-5 w-5 items-center justify-center rounded-full ${
                          done ? '' : 'bg-[var(--surface)]'
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

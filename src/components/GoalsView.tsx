import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Calendar, Check, Plus, Target, Trash2, X } from 'lucide-react';
import {
  CATEGORY_META,
  QUARTER_META,
  type Category,
  type Goal,
  type PlannerState,
  type Quarter,
} from '../types';
import { formatDateVi } from '../lib/date2027';
import { getGoalProgress, uid } from '../lib/storage';

gsap.registerPlugin(useGSAP);

interface GoalsViewProps {
  state: PlannerState;
  initialQuarter: Quarter | 'ALL';
  onQuarterChange: (q: Quarter | 'ALL') => void;
  onUpdate: (updater: (prev: PlannerState) => PlannerState) => void;
}

const QUARTERS: (Quarter | 'ALL')[] = ['ALL', 'Q1', 'Q2', 'Q3', 'Q4'];

export function GoalsView({
  state,
  initialQuarter,
  onQuarterChange,
  onUpdate,
}: GoalsViewProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [categoryFilter, setCategoryFilter] = useState<Category | 'ALL'>('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [newKrMap, setNewKrMap] = useState<Record<string, string>>({});

  const [draft, setDraft] = useState<{
    title: string;
    quarter: Quarter;
    category: Category;
    targetDate: string;
    firstKr: string;
  }>({
    title: '',
    quarter: initialQuarter === 'ALL' ? 'Q1' : initialQuarter,
    category: 'career',
    targetDate: '2027-03-31',
    firstKr: '',
  });

  const filtered = state.goals.filter((g) => {
    if (initialQuarter !== 'ALL' && g.quarter !== initialQuarter) return false;
    if (categoryFilter !== 'ALL' && g.category !== categoryFilter) return false;
    return true;
  });

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.goal-card', {
        y: 14,
        opacity: 0,
        duration: 0.34,
        stagger: 0.04,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: scopeRef, dependencies: [initialQuarter, categoryFilter] },
  );

  const toggleKr = (goalId: string, krId: string, el?: HTMLElement | null) => {
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(
        el,
        { scale: 0.86 },
        { scale: 1, duration: 0.24, ease: 'back.out(2.2)', clearProps: 'transform' },
      );
    }
    onUpdate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id !== goalId
          ? g
          : {
              ...g,
              keyResults: g.keyResults.map((kr) =>
                kr.id === krId ? { ...kr, done: !kr.done } : kr,
              ),
            },
      ),
    }));
  };

  const addKr = (goalId: string) => {
    const text = (newKrMap[goalId] ?? '').trim();
    if (!text) return;
    onUpdate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id !== goalId
          ? g
          : { ...g, keyResults: [...g.keyResults, { id: uid('kr'), text, done: false }] },
      ),
    }));
    setNewKrMap((m) => ({ ...m, [goalId]: '' }));
  };

  const deleteKr = (goalId: string, krId: string) => {
    onUpdate((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id !== goalId
          ? g
          : { ...g, keyResults: g.keyResults.filter((kr) => kr.id !== krId) },
      ),
    }));
  };

  const createGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    const goal: Goal = {
      id: uid('goal'),
      title: draft.title.trim(),
      quarter: draft.quarter,
      category: draft.category,
      targetDate: draft.targetDate || '2027-12-31',
      keyResults: draft.firstKr.trim()
        ? [{ id: uid('kr'), text: draft.firstKr.trim(), done: false }]
        : [],
    };
    onUpdate((prev) => ({ ...prev, goals: [goal, ...prev.goals] }));
    setDraft((d) => ({ ...d, title: '', firstKr: '' }));
    setShowAdd(false);
  };

  const deleteGoal = (goalId: string) => {
    onUpdate((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }));
  };

  return (
    <div ref={scopeRef} className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Mục tiêu & Quý 2027</h1>
          <p className="text-xs text-[var(--muted)] sm:text-sm">
            Chia mục tiêu lớn thành các kết quả then chốt (Key Results) đo đếm được
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-600 dark:bg-[#E05A6D] dark:text-[#FFF5F6] dark:hover:bg-[#EA6D7E]"
        >
          {showAdd ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showAdd ? 'Đóng' : 'Mục tiêu mới'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="scroll-strip flex gap-1.5 overflow-x-auto pb-1">
          {QUARTERS.map((q) => {
            const active = initialQuarter === q;
            return (
              <button
                key={q}
                type="button"
                onClick={() => onQuarterChange(q)}
                className={`touch-press shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--canvas)]'
                    : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border-hairline)] hover:text-[var(--ink)]'
                }`}
              >
                {q === 'ALL' ? 'Cả năm 2027' : `${q} · ${QUARTER_META[q].range}`}
              </button>
            );
          })}
        </div>

        <div className="scroll-strip flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`touch-press shrink-0 cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium ${
              categoryFilter === 'ALL'
                ? 'bg-teal-700 text-white dark:bg-[#E05A6D] dark:text-[#FFF5F6]'
                : 'bg-[var(--surface-subtle)] text-[var(--muted)]'
            }`}
          >
            Mọi lĩnh vực
          </button>
          {(Object.keys(CATEGORY_META) as Category[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`touch-press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium ${
                categoryFilter === cat
                  ? 'bg-teal-700 text-white dark:bg-[#E05A6D] dark:text-[#FFF5F6]'
                  : 'bg-[var(--surface-subtle)] text-[var(--muted)]'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${CATEGORY_META[cat].dot}`} />
              {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>
      </div>

      {/* Add Goal Drawer */}
      {showAdd && (
        <form onSubmit={createGoal} className="bento-card space-y-3 rounded-2xl p-4 sm:p-5">
          <input
            required
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            placeholder="Tên mục tiêu năm 2027..."
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm font-medium focus:border-teal-600 focus:outline-none"
          />
          <input
            value={draft.firstKr}
            onChange={(e) => setDraft((d) => ({ ...d, firstKr: e.target.value }))}
            placeholder="Kết quả then chốt đầu tiên (tùy chọn)..."
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <select
                value={draft.quarter}
                onChange={(e) => setDraft((d) => ({ ...d, quarter: e.target.value as Quarter }))}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold"
              >
                {(['Q1', 'Q2', 'Q3', 'Q4'] as Quarter[]).map((q) => (
                  <option key={q} value={q}>
                    {q}/2027
                  </option>
                ))}
              </select>
              <select
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value as Category }))}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold"
              >
                {(Object.keys(CATEGORY_META) as Category[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_META[c].label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                min="2027-01-01"
                max="2027-12-31"
                value={draft.targetDate}
                onChange={(e) => setDraft((d) => ({ ...d, targetDate: e.target.value }))}
                className="font-mono-num rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="touch-press cursor-pointer rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-600 dark:bg-[#E05A6D] dark:text-[#FFF5F6] dark:hover:bg-[#EA6D7E]"
            >
              Tạo mục tiêu
            </button>
          </div>
        </form>
      )}

      {/* Goal Cards */}
      {filtered.length === 0 ? (
        <div className="bento-card flex flex-col items-center justify-center rounded-2xl p-10 text-center">
          <Target className="h-9 w-9 text-[var(--muted)] opacity-50" />
          <p className="mt-3 text-sm font-semibold">Chưa có mục tiêu nào trong bộ lọc này</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Bấm &ldquo;Mục tiêu mới&rdquo; để bắt đầu định hình quý này của năm 2027.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((goal) => {
            const pct = getGoalProgress(goal);
            const cat = CATEGORY_META[goal.category];
            const qMeta = QUARTER_META[goal.quarter];
            return (
              <article key={goal.id} className="goal-card bento-card flex flex-col rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${qMeta.accent}`}>
                      {goal.quarter}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${cat.dot}`} />
                      {cat.label}
                    </span>
                    <span className="font-mono-num inline-flex items-center gap-1 text-[11px] text-[var(--muted)]">
                      <Calendar className="h-3 w-3" />
                      {formatDateVi(goal.targetDate)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteGoal(goal.id)}
                    aria-label="Xóa mục tiêu"
                    className="cursor-pointer rounded-lg p-1.5 text-[var(--muted)] hover:bg-rose-500/15 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="font-display mt-3 text-base font-bold sm:text-lg">{goal.title}</h3>

                {/* Progress bar */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[var(--muted)]">
                      Hoàn thành {goal.keyResults.filter((k) => k.done).length}/{goal.keyResults.length} mốc
                    </span>
                    <span className="font-mono-num font-bold text-teal-700 dark:text-[#F3A6B1]">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-[width] duration-500 ease-out dark:from-[#E05A6D] dark:to-[#B96B8C]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Key Results list */}
                <ul className="mt-4 flex-1 space-y-2">
                  {goal.keyResults.map((kr) => (
                    <li
                      key={kr.id}
                      className="group flex items-start gap-2.5 rounded-xl bg-[var(--surface-subtle)]/70 px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={(e) => toggleKr(goal.id, kr.id, e.currentTarget)}
                        aria-label={kr.done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition ${
                          kr.done
                            ? 'border-teal-600 bg-teal-600 text-white dark:border-[#E05A6D] dark:bg-[#E05A6D] dark:text-[#FFF5F6]'
                            : 'border-stone-400/60 bg-[var(--surface)] hover:border-teal-600 dark:hover:border-[#E05A6D]'
                        }`}
                      >
                        {kr.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>
                      <span
                        className={`flex-1 text-xs leading-relaxed sm:text-sm ${
                          kr.done ? 'text-[var(--muted)] line-through' : ''
                        }`}
                      >
                        {kr.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteKr(goal.id, kr.id)}
                        aria-label="Xóa kết quả then chốt"
                        className="cursor-pointer p-0.5 text-[var(--muted)] opacity-60 hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>

                {/* Inline add KR */}
                <div className="mt-3 flex gap-2">
                  <input
                    value={newKrMap[goal.id] ?? ''}
                    onChange={(e) => setNewKrMap((m) => ({ ...m, [goal.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addKr(goal.id);
                      }
                    }}
                    placeholder="+ Thêm kết quả then chốt..."
                    className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addKr(goal.id)}
                    className="touch-press cursor-pointer rounded-xl bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold hover:bg-teal-600 hover:text-white"
                  >
                    Thêm
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

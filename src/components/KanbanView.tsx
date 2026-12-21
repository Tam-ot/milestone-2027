import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  KANBAN_COLUMNS,
  PRIORITY_META,
  type Category,
  type KanbanStatus,
  type KanbanTask,
  type PlannerState,
  type Priority,
  type Quarter,
} from '../types';
import { formatDateVi } from '../lib/date2027';
import { uid } from '../lib/storage';

gsap.registerPlugin(useGSAP);

interface KanbanViewProps {
  state: PlannerState;
  onUpdate: (updater: (prev: PlannerState) => PlannerState) => void;
}

const STATUS_ORDER: KanbanStatus[] = ['backlog', 'planned', 'doing', 'done'];

export function KanbanView({ state, onUpdate }: KanbanViewProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [quarterFilter, setQuarterFilter] = useState<Quarter | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<KanbanStatus | null>(null);

  const [quickAddCol, setQuickAddCol] = useState<KanbanStatus | null>(null);
  const [quickTitle, setQuickTitle] = useState('');

  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [newCheckText, setNewCheckText] = useState('');

  const activeTask = state.tasks.find((t) => t.id === activeTaskId) ?? null;

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.kanban-col', {
        y: 14,
        opacity: 0,
        duration: 0.34,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: scopeRef },
  );

  const visibleTasks = state.tasks.filter((t) => {
    if (quarterFilter !== 'ALL' && t.quarter !== quarterFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const moveTask = (taskId: string, nextStatus: KanbanStatus) => {
    onUpdate((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
    }));
  };

  const stepTask = (task: KanbanTask, delta: -1 | 1) => {
    const idx = STATUS_ORDER.indexOf(task.status);
    const next = STATUS_ORDER[idx + delta];
    if (next) moveTask(task.id, next);
  };

  const addQuickTask = (status: KanbanStatus) => {
    if (!quickTitle.trim()) return;
    const task: KanbanTask = {
      id: uid('task'),
      title: quickTitle.trim(),
      description: '',
      status,
      quarter: quarterFilter === 'ALL' ? 'Q1' : quarterFilter,
      priority: 'medium',
      category: 'career',
      dueDate: '2027-02-01',
      checklist: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onUpdate((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    setQuickTitle('');
    setQuickAddCol(null);
  };

  const patchActiveTask = (patch: Partial<KanbanTask>) => {
    if (!activeTask) return;
    onUpdate((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === activeTask.id ? { ...t, ...patch } : t)),
    }));
  };

  const deleteTask = (id: string) => {
    onUpdate((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    if (activeTaskId === id) setActiveTaskId(null);
  };

  const addChecklistItem = () => {
    if (!activeTask || !newCheckText.trim()) return;
    patchActiveTask({
      checklist: [...activeTask.checklist, { id: uid('chk'), text: newCheckText.trim(), done: false }],
    });
    setNewCheckText('');
  };

  return (
    <div ref={scopeRef} className="space-y-5 pb-8">
      {/* Header + Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Kanban 2027</h1>
          <p className="text-xs text-[var(--muted)] sm:text-sm">
            Kéo thả trên máy tính hoặc chạm nút mũi tên / vuốt ngang trên di động
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-52 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm thẻ công việc..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] py-2 pr-3 pl-9 text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>
          <select
            value={quarterFilter}
            onChange={(e) => setQuarterFilter(e.target.value as Quarter | 'ALL')}
            aria-label="Lọc theo quý"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold"
          >
            <option value="ALL">Cả 4 quý</option>
            <option value="Q1">Q1/2027</option>
            <option value="Q2">Q2/2027</option>
            <option value="Q3">Q3/2027</option>
            <option value="Q4">Q4/2027</option>
          </select>
        </div>
      </div>

      {/* Horizontal snap board on mobile, 4-col grid on xl */}
      <div className="scroll-strip -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 xl:mx-0 xl:grid xl:grid-cols-4 xl:overflow-visible xl:px-0">
        {KANBAN_COLUMNS.map((col) => {
          const colTasks = visibleTasks.filter((t) => t.status === col.status);
          const isOver = dragOverCol === col.status;

          return (
            <section
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.status);
              }}
              onDragLeave={() => setDragOverCol((cur) => (cur === col.status ? null : cur))}
              onDrop={(e) => {
                e.preventDefault();
                if (draggedId) moveTask(draggedId, col.status);
                setDraggedId(null);
                setDragOverCol(null);
              }}
              className={`kanban-col flex w-[84vw] shrink-0 snap-center flex-col rounded-2xl border p-3.5 transition-colors sm:w-[320px] xl:w-auto ${
                isOver
                  ? 'border-teal-500 bg-teal-500/8 dark:border-[#E05A6D] dark:bg-[#E05A6D]/12'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/75'
              }`}
            >
              {/* Column Header */}
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                  <h2 className="font-display text-sm font-bold">{col.title}</h2>
                  <span className="font-mono-num rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                    {colTasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuickAddCol(col.status);
                    setQuickTitle('');
                  }}
                  aria-label={`Thêm thẻ vào cột ${col.title}`}
                  className="touch-press cursor-pointer rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Cards */}
              <div className="flex flex-1 flex-col gap-2.5">
                {colTasks.map((task) => {
                  const cat = CATEGORY_META[task.category];
                  const pri = PRIORITY_META[task.priority];
                  const doneChecks = task.checklist.filter((c) => c.done).length;
                  const colIdx = STATUS_ORDER.indexOf(task.status);

                  return (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={() => setDraggedId(task.id)}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverCol(null);
                      }}
                      className={`bento-card group relative cursor-grab rounded-xl p-3.5 active:cursor-grabbing ${
                        draggedId === task.id ? 'opacity-50' : ''
                      }`}
                    >
                      {/* Planka-inspired top accent bar */}
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className={`h-1.5 w-7 rounded-full ${cat.dot}`} title={cat.label} />
                          <span className="font-mono-num rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                            {task.quarter}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${pri.badge}`}>
                            {pri.label}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTaskId(task.id)}
                        className="w-full cursor-pointer text-left"
                      >
                        <h3 className="text-sm leading-snug font-semibold text-[var(--ink)] group-hover:text-teal-700 dark:group-hover:text-[#F3A6B1]">
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">
                            {task.description}
                          </p>
                        )}
                      </button>

                      {/* Card footer metadata + touch-friendly quick move */}
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
                        <div className="flex items-center gap-2.5 text-[11px] text-[var(--muted)]">
                          {task.dueDate && (
                            <span className="font-mono-num inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDateVi(task.dueDate).slice(0, 5)}
                            </span>
                          )}
                          {task.checklist.length > 0 && (
                            <span
                              className={`font-mono-num inline-flex items-center gap-1 ${
                                doneChecks === task.checklist.length
                                  ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                                  : ''
                              }`}
                            >
                              <CheckSquare className="h-3 w-3" />
                              {doneChecks}/{task.checklist.length}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {colIdx > 0 && (
                            <button
                              type="button"
                              onClick={() => stepTask(task, -1)}
                              aria-label="Chuyển sang cột trước"
                              className="touch-press cursor-pointer rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {colIdx < STATUS_ORDER.length - 1 && (
                            <button
                              type="button"
                              onClick={() => stepTask(task, 1)}
                              aria-label="Chuyển sang cột tiếp theo"
                              className="touch-press cursor-pointer rounded-lg p-1.5 text-[var(--muted)] hover:bg-teal-500/15 hover:text-teal-700 dark:hover:bg-[#E05A6D]/18 dark:hover:text-[#F3A6B1]"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}

                {/* Quick-add composer */}
                {quickAddCol === col.status ? (
                  <div className="bento-card space-y-2 rounded-xl p-3">
                    <textarea
                      autoFocus
                      rows={2}
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          addQuickTask(col.status);
                        }
                      }}
                      placeholder="Nhập tiêu đề công việc..."
                      className="w-full resize-none rounded-lg bg-[var(--surface-subtle)] p-2 text-xs focus:outline-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => addQuickTask(col.status)}
                        className="touch-press cursor-pointer rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#E05A6D] dark:text-[#FFF5F6]"
                      >
                        Thêm thẻ
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickAddCol(null)}
                        className="cursor-pointer rounded-lg px-2 py-1.5 text-xs text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddCol(col.status);
                      setQuickTitle('');
                    }}
                    className="touch-press mt-1 flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm thẻ mới
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Card Detail Modal */}
      {activeTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết thẻ công việc"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setActiveTaskId(null)}
        >
          <div
            className="bento-card max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-[#F3A6B1]">
                Chi tiết công việc 2027
              </span>
              <button
                type="button"
                onClick={() => setActiveTaskId(null)}
                aria-label="Đóng hộp thoại"
                className="cursor-pointer rounded-xl p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              value={activeTask.title}
              onChange={(e) => patchActiveTask({ title: e.target.value })}
              className="font-display mt-2 w-full rounded-xl bg-transparent text-lg font-bold focus:bg-[var(--surface-subtle)] focus:px-2.5 focus:py-1 focus:outline-none"
            />

            <textarea
              rows={3}
              value={activeTask.description}
              onChange={(e) => patchActiveTask({ description: e.target.value })}
              placeholder="Thêm mô tả, ghi chú thực hiện..."
              className="mt-3 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed focus:border-teal-600 focus:outline-none sm:text-sm"
            />

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-[11px] font-medium text-[var(--muted)]">
                Trạng thái
                <select
                  value={activeTask.status}
                  onChange={(e) => patchActiveTask({ status: e.target.value as KanbanStatus })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                >
                  {KANBAN_COLUMNS.map((c) => (
                    <option key={c.status} value={c.status}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-medium text-[var(--muted)]">
                Quý / 2027
                <select
                  value={activeTask.quarter}
                  onChange={(e) => patchActiveTask({ quarter: e.target.value as Quarter })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                >
                  {(['Q1', 'Q2', 'Q3', 'Q4'] as Quarter[]).map((q) => (
                    <option key={q} value={q}>
                      {q}/2027
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-medium text-[var(--muted)]">
                Mức ưu tiên
                <select
                  value={activeTask.priority}
                  onChange={(e) => patchActiveTask({ priority: e.target.value as Priority })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                >
                  {(Object.keys(PRIORITY_META) as Priority[]).map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_META[p].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-medium text-[var(--muted)]">
                Lĩnh vực
                <select
                  value={activeTask.category}
                  onChange={(e) => patchActiveTask({ category: e.target.value as Category })}
                  className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                >
                  {(Object.keys(CATEGORY_META) as Category[]).map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_META[c].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="mt-3 block space-y-1 text-[11px] font-medium text-[var(--muted)]">
              Hạn hoàn thành (2027)
              <input
                type="date"
                min="2027-01-01"
                max="2027-12-31"
                value={activeTask.dueDate ?? ''}
                onChange={(e) => patchActiveTask({ dueDate: e.target.value })}
                className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--ink)]"
              />
            </label>

            {/* Checklist */}
            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold">Checklist thực hiện</p>
              {activeTask.checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl bg-[var(--surface-subtle)] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      patchActiveTask({
                        checklist: activeTask.checklist.map((c) =>
                          c.id === item.id ? { ...c, done: !c.done } : c,
                        ),
                      })
                    }
                    className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border ${
                      item.done
                        ? 'border-teal-600 bg-teal-600 text-white dark:border-[#E05A6D] dark:bg-[#E05A6D] dark:text-[#FFF5F6]'
                        : 'border-stone-400/60 bg-[var(--surface)]'
                    }`}
                  >
                    {item.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>
                  <span className={`flex-1 text-xs ${item.done ? 'text-[var(--muted)] line-through' : ''}`}>
                    {item.text}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchActiveTask({
                        checklist: activeTask.checklist.filter((c) => c.id !== item.id),
                      })
                    }
                    className="cursor-pointer p-1 text-[var(--muted)] hover:text-rose-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              <div className="flex gap-2">
                <input
                  value={newCheckText}
                  onChange={(e) => setNewCheckText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addChecklistItem();
                    }
                  }}
                  placeholder="+ Thêm bước nhỏ..."
                  className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addChecklistItem}
                  className="touch-press cursor-pointer rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white dark:bg-[#E05A6D] dark:text-[#FFF5F6]"
                >
                  Thêm
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
              <button
                type="button"
                onClick={() => deleteTask(activeTask.id)}
                className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-500/12 dark:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
                Xóa thẻ
              </button>
              <button
                type="button"
                onClick={() => setActiveTaskId(null)}
                className="touch-press cursor-pointer rounded-xl bg-[var(--ink)] px-5 py-2 text-xs font-semibold text-[var(--canvas)]"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

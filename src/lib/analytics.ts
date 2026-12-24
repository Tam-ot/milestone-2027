import type { Category, PlannerState } from '../types';
import { computeStreak } from './date2027';
import { getGoalProgress } from './storage';

export const ANALYTICS_CATEGORIES: Category[] = [
  'career',
  'finance',
  'health',
  'learning',
  'personal',
];

export interface CategoryBalancePoint {
  category: Category;
  score: number; // 0..100
  goalCount: number;
  doneTasks: number;
  totalTasks: number;
  habitLogs: number;
}

export interface Monthly2027Point {
  monthIndex: number; // 0..11
  label: string; // T1..T12
  byCategory: Record<Category, number>;
  totalActivity: number;
  habitChecks: number;
  doneTasks: number;
  totalTasks: number;
  goalsCount: number;
  eventsCount: number;
  /** 0..100 persistence/completion trend line for the selected scope */
  trendPct: number;
}

export function computeLongestStreak(logs: Record<string, boolean>): number {
  const dates = Object.keys(logs)
    .filter((d) => logs[d])
    .sort();
  if (dates.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < dates.length; i++) {
    const [py, pm, pd] = dates[i - 1].split('-').map(Number);
    const [cy, cm, cd] = dates[i].split('-').map(Number);
    const prev = Date.UTC(py, pm - 1, pd);
    const curr = Date.UTC(cy, cm - 1, cd);
    const diffDays = Math.round((curr - prev) / 86_400_000);
    if (diffDays === 1) {
      current++;
      if (current > longest) longest = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return longest;
}

/**
 * Builds the 12-month (T1..T12) 2027 combo bar + line dataset,
 * either across all 5 categories (stacked bars) or filtered to a single category.
 */
export function buildMonthly2027Series(
  state: PlannerState,
  filter: Category | 'ALL' = 'ALL',
): Monthly2027Point[] {
  const activeCategories = filter === 'ALL' ? ANALYTICS_CATEGORIES : [filter];
  const rawMonths = Array.from({ length: 12 }, (_, monthIndex) => {
    const prefix = `2027-${String(monthIndex + 1).padStart(2, '0')}`;
    const byCategory: Record<Category, number> = {
      career: 0,
      finance: 0,
      health: 0,
      learning: 0,
      personal: 0,
    };

    let habitChecks = 0;
    let doneTasks = 0;
    let totalTasks = 0;
    let goalsCount = 0;
    let eventsCount = 0;
    let weightedCompleted = 0;
    let weightedPlanned = 0;

    for (const h of state.habits) {
      if (!activeCategories.includes(h.category)) continue;
      let countInMonth = 0;
      for (const [d, ok] of Object.entries(h.logs)) {
        if (ok && d.startsWith(prefix)) countInMonth++;
      }
      if (countInMonth > 0) {
        habitChecks += countInMonth;
        byCategory[h.category] += countInMonth;
        weightedCompleted += countInMonth;
        weightedPlanned += Math.max(countInMonth, h.targetPerWeek * 4);
      }
    }

    for (const t of state.tasks) {
      if (!activeCategories.includes(t.category)) continue;
      if (!t.dueDate?.startsWith(prefix)) continue;
      totalTasks++;
      const isDone = t.status === 'done';
      if (isDone) doneTasks++;
      const earned = isDone ? 2 : t.status === 'doing' ? 1 : 0;
      byCategory[t.category] += earned;
      weightedPlanned += 2;
      weightedCompleted += earned;
    }

    for (const g of state.goals) {
      if (!activeCategories.includes(g.category)) continue;
      if (!g.targetDate.startsWith(prefix)) continue;
      goalsCount++;
      const pct = getGoalProgress(g);
      const earned = Math.round((pct / 100) * 4);
      byCategory[g.category] += earned;
      weightedPlanned += 4;
      weightedCompleted += (pct / 100) * 4;
    }

    // Calendar events are reminders (shown in hover details), not completed progress
    for (const ev of state.events) {
      if (!activeCategories.includes(ev.category)) continue;
      if (!ev.date.startsWith(prefix)) continue;
      eventsCount++;
    }

    const totalActivity = activeCategories.reduce((sum, c) => sum + byCategory[c], 0);
    const trendPct =
      weightedPlanned > 0
        ? Math.min(100, Math.round((weightedCompleted / weightedPlanned) * 100))
        : 0;

    return {
      monthIndex,
      label: `T${monthIndex + 1}`,
      byCategory,
      totalActivity,
      habitChecks,
      doneTasks,
      totalTasks,
      goalsCount,
      eventsCount,
      trendPct,
    };
  });

  return rawMonths;
}

export function computeYearAnalytics(state: PlannerState, anchor: Date = new Date()) {
  const totalHabitChecks = state.habits.reduce(
    (sum, h) => sum + Object.values(h.logs).filter(Boolean).length,
    0,
  );

  const habitStats = state.habits.map((h) => {
    const totalLogs = Object.values(h.logs).filter(Boolean).length;
    const currentStreak = computeStreak(h.logs, anchor);
    const longestStreak = computeLongestStreak(h.logs);
    const targetBaseline = Math.max(7, h.targetPerWeek * 2);
    const consistencyPct = Math.min(100, Math.round((totalLogs / targetBaseline) * 100));
    return { totalLogs, currentStreak, longestStreak, consistencyPct };
  });

  const allTimeBestStreak = habitStats.reduce((max, h) => Math.max(max, h.longestStreak), 0);

  const avgGoalProgress =
    state.goals.length > 0
      ? Math.round(
          state.goals.reduce((sum, g) => sum + getGoalProgress(g), 0) / state.goals.length,
        )
      : 0;

  const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
  const taskCompletionPct =
    state.tasks.length > 0 ? Math.round((doneTasks / state.tasks.length) * 100) : 0;

  const avgHabitConsistency =
    habitStats.length > 0
      ? Math.round(habitStats.reduce((sum, h) => sum + h.consistencyPct, 0) / habitStats.length)
      : 0;

  // Weighted persistence score (45% habits, 35% goals, 20% Kanban execution)
  const persistenceScore = Math.min(
    100,
    Math.round(avgHabitConsistency * 0.45 + avgGoalProgress * 0.35 + taskCompletionPct * 0.2),
  );

  const rankLabel =
    persistenceScore >= 80
      ? 'Chiến binh bền bỉ 2027'
      : persistenceScore >= 55
        ? 'Nhịp độ vững vàng'
        : persistenceScore >= 30
          ? 'Đang tạo đà tích cực'
          : 'Khởi động hành trình 2027';

  const categoryBalance: CategoryBalancePoint[] = ANALYTICS_CATEGORIES.map((category) => {
    const goals = state.goals.filter((g) => g.category === category);
    const tasks = state.tasks.filter((t) => t.category === category);
    const habits = state.habits.filter((h) => h.category === category);

    const goalPct =
      goals.length > 0
        ? goals.reduce((s, g) => s + getGoalProgress(g), 0) / goals.length
        : null;
    const doneT = tasks.filter((t) => t.status === 'done').length;
    const taskPct = tasks.length > 0 ? (doneT / tasks.length) * 100 : null;
    const habitLogs = habits.reduce(
      (s, h) => s + Object.values(h.logs).filter(Boolean).length,
      0,
    );
    const habitPct =
      habits.length > 0 ? Math.min(100, (habitLogs / (habits.length * 10)) * 100) : null;

    const signals = [goalPct, taskPct, habitPct].filter((v): v is number => v !== null);
    const score =
      signals.length > 0
        ? Math.round(signals.reduce((s, v) => s + v, 0) / signals.length)
        : 0;

    return {
      category,
      score,
      goalCount: goals.length,
      doneTasks: doneT,
      totalTasks: tasks.length,
      habitLogs,
    };
  });

  const activeDaysSet = new Set<string>();
  for (const h of state.habits) {
    for (const [d, ok] of Object.entries(h.logs)) {
      if (ok) activeDaysSet.add(d);
    }
  }

  return {
    persistenceScore,
    rankLabel,
    totalHabitChecks,
    activeDayCount: activeDaysSet.size,
    allTimeBestStreak,
    avgGoalProgress,
    doneTasks,
    totalTasks: state.tasks.length,
    taskCompletionPct,
    categoryBalance,
  };
}

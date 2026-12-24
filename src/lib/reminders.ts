import type {
  CalendarEvent,
  Goal,
  Habit,
  KanbanTask,
  PlannerState,
  ReminderSettings,
} from '../types';
import { toIsoDate } from './date2027';
import { getGoalProgress } from './storage';

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  time: '08:30',
};

export const REMINDER_TIME_PRESETS = ['07:30', '08:30', '20:00'] as const;

export function isValidReminderTime(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

export function formatTimeHHMM(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export interface DailyReminderSummary {
  todayIso: string;
  /** True only when the user has created at least one habit, goal, Kanban task, or calendar event */
  hasPlans: boolean;
  uncheckedHabits: Habit[];
  activeGoals: Goal[];
  openTasks: KanbanTask[];
  todayEvents: CalendarEvent[];
  pendingCount: number;
  title: string;
  body: string;
}

export function buildDailyReminderSummary(
  state: PlannerState,
  now: Date = new Date(),
): DailyReminderSummary {
  const todayIso = toIsoDate(now);
  const hasPlans =
    state.habits.length > 0 ||
    state.goals.length > 0 ||
    state.tasks.length > 0 ||
    state.events.length > 0;

  const uncheckedHabits = state.habits.filter((h) => !h.logs[todayIso]);
  const activeGoals = state.goals.filter((g) => getGoalProgress(g) < 100);
  const openTasks = [...state.tasks]
    .filter((t) => t.status !== 'done')
    .sort((a, b) => {
      if (a.status === 'doing' && b.status !== 'doing') return -1;
      if (b.status === 'doing' && a.status !== 'doing') return 1;
      return 0;
    });
  const todayEvents = state.events.filter((e) => e.date === todayIso);

  const pendingCount =
    uncheckedHabits.length + activeGoals.length + openTasks.length + todayEvents.length;

  const parts: string[] = [];
  if (uncheckedHabits.length > 0) {
    parts.push(`${uncheckedHabits.length} thói quen chưa tick hôm nay`);
  }
  if (todayEvents.length > 0) {
    parts.push(`${todayEvents.length} sự kiện lịch hôm nay`);
  }
  if (openTasks.length > 0) {
    const doing = openTasks.filter((t) => t.status === 'doing').length;
    parts.push(
      doing > 0
        ? `${doing} việc đang làm (${openTasks.length} việc mở)`
        : `${openTasks.length} việc Kanban đang chờ`,
    );
  }
  if (activeGoals.length > 0) {
    parts.push(`${activeGoals.length} mục tiêu 2027 đang theo đuổi`);
  }

  const displayName =
    state.account.signedIn && state.account.name.trim() ? state.account.name.trim() : 'bạn';

  const title = `Nhắc nhở hôm nay · Milestone 2027`;
  const body = !hasPlans
    ? `Chào ${displayName}! Hãy tạo thói quen, mục tiêu hoặc kế hoạch đầu tiên để nhận nhắc nhở mỗi ngày.`
    : parts.length > 0
      ? `${displayName} ơi: ${parts.join(' · ')}.`
      : `Tuyệt vời ${displayName}! Bạn đã hoàn thành trọn vẹn thói quen và kế hoạch hôm nay rồi!`;

  return {
    todayIso,
    hasPlans,
    uncheckedHabits,
    activeGoals,
    openTasks,
    todayEvents,
    pendingCount,
    title,
    body,
  };
}

/**
 * Returns true when daily reminder is enabled, has not been sent today yet,
 * and current local time has reached or passed the configured reminder HH:MM.
 */
export function isReminderDueToday(
  settings: ReminderSettings,
  now: Date = new Date(),
): boolean {
  if (!settings.enabled || !isValidReminderTime(settings.time)) return false;
  const todayIso = toIsoDate(now);
  if (settings.lastNotifiedDate === todayIso) return false;
  return formatTimeHHMM(now) >= settings.time;
}

export type BrowserNotifPermission = NotificationPermission | 'unsupported';

export function getBrowserNotificationPermission(): BrowserNotifPermission {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotifPermission> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendBrowserNotification(title: string, body: string): boolean {
  if (getBrowserNotificationPermission() !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      icon: '/milestone-logo.png',
      tag: 'milestone-2027-daily-reminder',
    });
    return true;
  } catch {
    return false;
  }
}

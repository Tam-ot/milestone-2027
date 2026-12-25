import type {
  CalendarEvent,
  EventReminderLeadMinutes,
  Goal,
  Habit,
  KanbanTask,
  PlannerState,
  ReminderSettings,
} from '../types';
import { formatDateVi, toIsoDate } from './date2027';
import { getGoalProgress } from './storage';

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  time: '08:30',
};

export const REMINDER_TIME_PRESETS = ['07:30', '08:30', '20:00'] as const;

export const EVENT_REMINDER_OPTIONS: readonly {
  minutes: EventReminderLeadMinutes;
  label: string;
  shortLabel: string;
}[] = [
  { minutes: 0, label: 'Đúng giờ sự kiện', shortLabel: 'Đúng giờ' },
  { minutes: 5, label: 'Trước 5 phút', shortLabel: '5p' },
  { minutes: 15, label: 'Trước 15 phút', shortLabel: '15p' },
  { minutes: 30, label: 'Trước 30 phút', shortLabel: '30p' },
  { minutes: 1440, label: 'Trước 1 ngày', shortLabel: '1 ngày' },
  { minutes: 2880, label: 'Trước 2 ngày', shortLabel: '2 ngày' },
  { minutes: 7200, label: 'Trước 5 ngày', shortLabel: '5 ngày' },
];

export function formatReminderLeadLabel(minutes: EventReminderLeadMinutes): string {
  return EVENT_REMINDER_OPTIONS.find((o) => o.minutes === minutes)?.shortLabel ?? `${minutes}p`;
}

export function getEventTriggerTimestamp(
  event: Pick<CalendarEvent, 'date' | 'time'>,
  leadMinutes: EventReminderLeadMinutes,
): number | null {
  const dateParts = event.date.split('-').map(Number);
  if (dateParts.length !== 3 || dateParts.some((n) => !Number.isFinite(n))) return null;
  const [y, m, d] = dateParts;

  const timeStr = event.time && isValidReminderTime(event.time) ? event.time : '09:00';
  const [hh, mm] = timeStr.split(':').map(Number);
  const eventMs = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
  if (!Number.isFinite(eventMs)) return null;

  return eventMs - leadMinutes * 60_000;
}

export interface DueEventReminder {
  key: string;
  event: CalendarEvent;
  leadMinutes: EventReminderLeadMinutes;
  title: string;
  body: string;
}

/**
 * Finds calendar event reminders that are due right now (within a 15-minute catch-up window)
 * and haven't been delivered yet.
 */
export function getDueCalendarEventReminders(
  events: CalendarEvent[],
  deliveredKeys: ReadonlySet<string>,
  now: Date = new Date(),
  catchUpWindowMs = 15 * 60_000,
): DueEventReminder[] {
  const nowMs = now.getTime();
  const due: DueEventReminder[] = [];

  for (const ev of events) {
    if (ev.done) continue;
    const leads = ev.reminderMinutes;
    if (!leads || leads.length === 0) continue;

    const timeLabel = ev.time && isValidReminderTime(ev.time) ? ev.time : '09:00';
    for (const lead of leads) {
      const triggerMs = getEventTriggerTimestamp(ev, lead);
      if (triggerMs === null) continue;
      if (nowMs < triggerMs || nowMs - triggerMs > catchUpWindowMs) continue;

      const key = `${ev.id}:${ev.date}:${timeLabel}:${lead}`;
      if (deliveredKeys.has(key)) continue;

      const leadText =
        lead === 0
          ? 'Đã đến giờ diễn ra'
          : `Còn ${formatReminderLeadLabel(lead)} nữa sẽ diễn ra`;

      due.push({
        key,
        event: ev,
        leadMinutes: lead,
        title: `Lịch 2027 · ${ev.title}`,
        body: `${leadText} (${timeLabel} ngày ${formatDateVi(ev.date)})${ev.note ? ` — ${ev.note}` : ''}`,
      });
    }
  }
  return due;
}

const FIRED_REMINDERS_KEY = 'planner-2027-fired-event-reminders-v1';

export function loadFiredEventReminderKeys(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FIRED_REMINDERS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((x): x is string => typeof x === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

export function saveFiredEventReminderKeys(keys: Set<string>): void {
  try {
    const trimmed = [...keys].slice(-300);
    window.localStorage.setItem(FIRED_REMINDERS_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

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
  const todayEvents = state.events.filter((e) => e.date === todayIso && !e.done);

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

let swRegPromise: Promise<ServiceWorkerRegistration | null> | null = null;

/**
 * Registers /sw.js so Android Chrome & Desktop browsers can display real OS / lock-screen notifications
 * via ServiceWorkerRegistration.showNotification().
 */
export function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }
  if (!swRegPromise) {
    swRegPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => reg)
      .catch(() => null);
  }
  return swRegPromise;
}

export async function sendBrowserNotification(
  title: string,
  body: string,
  tag = 'milestone-2027-daily-reminder',
): Promise<boolean> {
  if (getBrowserNotificationPermission() !== 'granted') return false;

  // Prefer ServiceWorkerRegistration.showNotification (mandatory on Android Chrome for lock-screen alerts)
  try {
    if ('serviceWorker' in navigator) {
      const reg =
        (await registerNotificationServiceWorker()) ??
        (await navigator.serviceWorker.getRegistration('/'));
      if (reg && typeof reg.showNotification === 'function') {
        const opts: NotificationOptions & { vibrate?: number[] } = {
          body,
          icon: '/milestone-logo.png',
          badge: '/milestone-logo.png',
          tag,
          requireInteraction: true,
          vibrate: [180, 80, 180],
          data: { url: '/' },
        };
        await reg.showNotification(title, opts);
        return true;
      }
    }
  } catch {
    // fall through to window.Notification
  }

  try {
    new Notification(title, {
      body,
      icon: '/milestone-logo.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

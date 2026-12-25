import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  KanbanSquare,
  Send,
  Target,
  X,
} from 'lucide-react';
import type { NavTab, PlannerState, ReminderSettings } from '../types';
import {
  DEFAULT_REMINDER_SETTINGS,
  REMINDER_TIME_PRESETS,
  buildDailyReminderSummary,
  formatTimeHHMM,
  getBrowserNotificationPermission,
  getDueCalendarEventReminders,
  isReminderDueToday,
  loadFiredEventReminderKeys,
  registerNotificationServiceWorker,
  requestBrowserNotificationPermission,
  saveFiredEventReminderKeys,
  sendBrowserNotification,
  type BrowserNotifPermission,
  type DueEventReminder,
} from '../lib/reminders';
import { getGoalProgress } from '../lib/storage';

interface ReminderBellProps {
  state: PlannerState;
  onUpdateReminders: (next: ReminderSettings) => void;
  onNavigate: (tab: NavTab) => void;
  onNotify: (msg: string) => void;
}

export function ReminderBell({
  state,
  onUpdateReminders,
  onNavigate,
  onNotify,
}: ReminderBellProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(false);
  const [eventAlert, setEventAlert] = useState<DueEventReminder | null>(null);
  const [permission, setPermission] = useState<BrowserNotifPermission>(() =>
    getBrowserNotificationPermission(),
  );

  // Pre-register Service Worker so Android & Desktop lock-screen notifications are ready
  useEffect(() => {
    void registerNotificationServiceWorker();
  }, []);

  const settings = state.reminders ?? DEFAULT_REMINDER_SETTINGS;
  const summary = useMemo(() => buildDailyReminderSummary(state), [state]);

  // Outside click + Escape key handling for dropdown
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const stateRef = useRef(state);
  const updateRemindersRef = useRef(onUpdateReminders);
  stateRef.current = state;
  updateRemindersRef.current = onUpdateReminders;

  // Daily reminder scheduler: checks immediately on open/change & every 30 seconds
  useEffect(() => {
    if (!settings.enabled || !summary.hasPlans) return;

    const checkAndTrigger = () => {
      const now = new Date();
      const curState = stateRef.current;
      const curSettings = curState.reminders ?? DEFAULT_REMINDER_SETTINGS;
      if (!isReminderDueToday(curSettings, now)) return;

      const latest = buildDailyReminderSummary(curState, now);
      if (!latest.hasPlans) return;

      void sendBrowserNotification(latest.title, latest.body);
      setBannerOpen(true);
      updateRemindersRef.current({ ...curSettings, lastNotifiedDate: latest.todayIso });
    };

    checkAndTrigger();
    const id = window.setInterval(checkAndTrigger, 30_000);
    return () => window.clearInterval(id);
  }, [settings.enabled, settings.time, settings.lastNotifiedDate, summary.hasPlans]);

  // Calendar event reminder scheduler (on-time, 5m, 15m, 30m, 1d, 2d, 5d before event)
  useEffect(() => {
    const checkEvents = () => {
      const fired = loadFiredEventReminderKeys();
      const dueList = getDueCalendarEventReminders(stateRef.current.events, fired, new Date());
      if (dueList.length === 0) return;

      for (const item of dueList) {
        fired.add(item.key);
        void sendBrowserNotification(item.title, item.body, item.key);
      }
      saveFiredEventReminderKeys(fired);
      setEventAlert(dueList[dueList.length - 1]);
    };

    checkEvents();
    const id = window.setInterval(checkEvents, 15_000);
    return () => window.clearInterval(id);
  }, [state.events]);

  const handleToggleEnabled = () => {
    const nextEnabled = !settings.enabled;
    onUpdateReminders({
      ...settings,
      enabled: nextEnabled,
      lastNotifiedDate: nextEnabled ? undefined : settings.lastNotifiedDate,
    });
    if (!nextEnabled) setBannerOpen(false);
    onNotify(
      nextEnabled
        ? `Đã bật nhắc nhở mỗi ngày lúc ${settings.time}`
        : 'Đã tạm tắt nhắc nhở hằng ngày',
    );
  };

  const handleTimeChange = (nextTime: string) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nextTime)) return;
    const nowHHMM = formatTimeHHMM(new Date());
    // If user picks a future time today, allow today's reminder to fire at that new time
    const resetNotified = nextTime > nowHHMM ? undefined : settings.lastNotifiedDate;
    onUpdateReminders({
      ...settings,
      time: nextTime,
      lastNotifiedDate: resetNotified,
    });
  };

  const handleRequestPermission = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      await sendBrowserNotification(summary.title, summary.body);
      onNotify('Đã bật thông báo màn hình chờ & máy tính — bạn sẽ nhận nhắc nhở đúng giờ!');
    } else if (result === 'denied') {
      onNotify('Trình duyệt đang chặn thông báo — ứng dụng vẫn nhắc ngay trên web');
    }
  };

  const handleSendTest = async () => {
    const sentNative = await sendBrowserNotification(
      summary.title,
      summary.body,
      `milestone-test-${Date.now()}`,
    );
    setBannerOpen(true);
    setOpen(false);
    onNotify(
      sentNative
        ? 'Đã gửi thông báo lên màn hình chờ & thanh thông báo của thiết bị'
        : 'Đã hiển thị thông báo nhắc nhở trong ứng dụng (bật quyền trình duyệt để hiện màn hình chờ)',
    );
  };

  const jumpTo = (tab: NavTab) => {
    setOpen(false);
    setBannerOpen(false);
    onNavigate(tab);
  };

  const hasPendingBadge = settings.enabled && summary.hasPlans && summary.pendingCount > 0;

  return (
    <>
      <div ref={rootRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Nhắc nhở mỗi ngày"
          aria-expanded={open}
          title="Nhắc nhở mỗi ngày"
          className="touch-press relative inline-flex cursor-pointer items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-[var(--muted)] transition hover:border-[var(--accent-border)] hover:text-[var(--ink)]"
        >
          {settings.enabled ? (
            <Bell className="h-4 w-4" />
          ) : (
            <BellOff className="h-4 w-4 opacity-65" />
          )}
          {hasPendingBadge && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 font-mono-num text-[9.5px] font-bold text-white shadow-xs"
            >
              {summary.pendingCount > 9 ? '9+' : summary.pendingCount}
            </span>
          )}
        </button>

        {/* Reminder Dropdown Panel */}
        {open && (
          <div
            role="dialog"
            aria-label="Cài đặt và danh sách nhắc nhở mỗi ngày"
            className="fixed inset-x-3 top-14 z-50 mx-auto w-auto max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-white/97 p-4 shadow-[0_24px_48px_-16px_rgba(15,23,42,0.28)] sm:absolute sm:inset-x-auto sm:top-[calc(100%+10px)] sm:right-0 sm:w-[340px] dark:border-white/14 dark:bg-[#1B263B]/98 dark:shadow-[0_26px_52px_-16px_rgba(0,0,0,0.72)]"
          >
            {/* Header + Toggle */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)]">
                  <BellRing className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold text-[var(--ink)]">
                    Nhắc nhở mỗi ngày
                  </h2>
                  <p className="text-[11px] text-[var(--muted)]">
                    {settings.enabled ? `Hẹn giờ lúc ${settings.time} hằng ngày` : 'Đang tạm tắt'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.enabled}
                aria-label="Bật hoặc tắt nhắc nhở mỗi ngày"
                onClick={handleToggleEnabled}
                style={settings.enabled ? { backgroundColor: 'var(--accent)' } : undefined}
                className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                  settings.enabled ? '' : 'bg-stone-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    settings.enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Daily Time Picker + Quick Presets */}
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="daily-reminder-time"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]"
                >
                  <Clock className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  Giờ nhắc mỗi ngày
                </label>
                <input
                  id="daily-reminder-time"
                  type="time"
                  disabled={!settings.enabled}
                  value={settings.time}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="font-mono-num rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {REMINDER_TIME_PRESETS.map((preset) => {
                  const active = settings.time === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={!settings.enabled}
                      onClick={() => handleTimeChange(preset)}
                      className={`font-mono-num flex-1 cursor-pointer rounded-lg border py-1 text-[11px] font-semibold transition disabled:opacity-45 ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Browser Notification Permission + Test */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-subtle)] px-3 py-2">
              {permission === 'granted' ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Đã bật thông báo trình duyệt
                </span>
              ) : permission === 'default' ? (
                <button
                  type="button"
                  onClick={handleRequestPermission}
                  className="cursor-pointer text-left text-[11px] font-semibold text-[var(--accent-text)] hover:underline"
                >
                  + Bật thông báo hệ thống (Windows / Chrome)
                </button>
              ) : (
                <span className="text-[11px] text-[var(--muted)]">
                  Nhắc trực tiếp ngay trong ứng dụng
                </span>
              )}

              <button
                type="button"
                onClick={handleSendTest}
                className="touch-press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent-border)]"
              >
                <Send className="h-3 w-3" />
                Nhắc thử
              </button>
            </div>

            {/* Today's Pending Items from Habits / Goals / Kanban / Calendar */}
            <div className="mt-3.5 space-y-2 border-t border-[var(--border-hairline)] pt-3">
              <p className="text-[11px] font-bold tracking-wider text-[var(--muted)] uppercase">
                Tóm tắt nhắc nhở hôm nay
              </p>

              {!summary.hasPlans ? (
                <div className="rounded-xl bg-[var(--surface-subtle)] p-3 text-center text-xs text-[var(--muted)]">
                  Bạn chưa tạo thói quen, mục tiêu hay kế hoạch nào. Hãy thêm mục đầu tiên để hệ
                  thống tự động nhắc nhở mỗi ngày!
                </div>
              ) : summary.pendingCount === 0 ? (
                <div className="rounded-xl bg-emerald-500/12 p-3 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Xuất sắc! Bạn đã hoàn thành toàn bộ thói quen và kế hoạch hiện tại.
                </div>
              ) : (
                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                  {summary.uncheckedHabits.length > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpTo('habits')}
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl bg-[var(--surface-subtle)] p-2.5 text-left transition hover:bg-[var(--accent-soft)]"
                    >
                      <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[var(--ink)]">
                          {summary.uncheckedHabits.length} thói quen chưa tick hôm nay
                        </p>
                        <p className="truncate text-[11px] text-[var(--muted)]">
                          {summary.uncheckedHabits
                            .slice(0, 2)
                            .map((h) => h.title)
                            .join(' · ')}
                        </p>
                      </div>
                    </button>
                  )}

                  {summary.activeGoals.length > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpTo('goals')}
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl bg-[var(--surface-subtle)] p-2.5 text-left transition hover:bg-[var(--accent-soft)]"
                    >
                      <Target className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[var(--ink)]">
                          {summary.activeGoals.length} mục tiêu 2027 đang triển khai
                        </p>
                        <p className="truncate text-[11px] text-[var(--muted)]">
                          {summary.activeGoals[0].title} ({getGoalProgress(summary.activeGoals[0])}
                          %)
                        </p>
                      </div>
                    </button>
                  )}

                  {summary.openTasks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpTo('kanban')}
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl bg-[var(--surface-subtle)] p-2.5 text-left transition hover:bg-[var(--accent-soft)]"
                    >
                      <KanbanSquare className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[var(--ink)]">
                          {summary.openTasks.length} thẻ kế hoạch Kanban chưa xong
                        </p>
                        <p className="truncate text-[11px] text-[var(--muted)]">
                          Ưu tiên: {summary.openTasks[0].title}
                        </p>
                      </div>
                    </button>
                  )}

                  {summary.todayEvents.length > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpTo('calendar')}
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl bg-[var(--surface-subtle)] p-2.5 text-left transition hover:bg-[var(--accent-soft)]"
                    >
                      <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[var(--ink)]">
                          {summary.todayEvents.length} sự kiện lịch hôm nay
                        </p>
                        <p className="truncate text-[11px] text-[var(--muted)]">
                          {summary.todayEvents[0].title}
                        </p>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Calendar Event Reminder Alert */}
      {eventAlert && (
        <aside
          role="alert"
          className="fixed top-16 right-3 left-3 z-[55] mx-auto max-w-md rounded-2xl border border-red-400/55 bg-white/97 p-4 shadow-[0_22px_48px_-14px_rgba(239,68,68,0.28)] sm:right-5 sm:left-auto sm:mx-0 dark:bg-[#1B263B]/98 dark:shadow-[0_24px_52px_-14px_rgba(0,0,0,0.75)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white shadow-sm">
              <BellRing className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-sm font-extrabold text-[var(--ink)]">
                  {eventAlert.title}
                </p>
                <button
                  type="button"
                  onClick={() => setEventAlert(null)}
                  aria-label="Đóng thông báo lịch"
                  className="cursor-pointer rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{eventAlert.body}</p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEventAlert(null);
                    jumpTo('calendar');
                  }}
                  className="touch-press cursor-pointer rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                >
                  Mở Lịch 2027
                </button>
                <button
                  type="button"
                  onClick={() => setEventAlert(null)}
                  className="cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  Đã biết
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Floating Daily Reminder Card (always visible in-app when due, even without browser push) */}
      {bannerOpen && !eventAlert && (
        <aside
          role="alert"
          className="fixed top-16 right-3 left-3 z-50 mx-auto max-w-md rounded-2xl border border-[var(--accent-border)] bg-white/96 p-4 shadow-[0_22px_48px_-14px_rgba(15,23,42,0.28)] sm:right-5 sm:left-auto sm:mx-0 dark:bg-[#1B263B]/97 dark:shadow-[0_24px_52px_-14px_rgba(0,0,0,0.7)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm">
              <BellRing className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-sm font-extrabold text-[var(--ink)]">
                  {summary.title}
                </p>
                <button
                  type="button"
                  onClick={() => setBannerOpen(false)}
                  aria-label="Đóng thông báo nhắc nhở"
                  className="cursor-pointer rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{summary.body}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {summary.uncheckedHabits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => jumpTo('habits')}
                    className="touch-press cursor-pointer rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                  >
                    Tick thói quen
                  </button>
                )}
                {summary.activeGoals.length > 0 && (
                  <button
                    type="button"
                    onClick={() => jumpTo('goals')}
                    className="touch-press cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent-border)]"
                  >
                    Xem mục tiêu
                  </button>
                )}
                {summary.openTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => jumpTo('kanban')}
                    className="touch-press cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent-border)]"
                  >
                    Mở Kanban
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBannerOpen(false)}
                  className="cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  Đã hiểu
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}

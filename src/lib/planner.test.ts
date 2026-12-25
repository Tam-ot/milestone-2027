import { describe, expect, it } from 'vitest';
import {
  VIETNAM_HOLIDAYS_2027,
  computeStreak,
  getMonthGrid2027,
  getQuarterFromDate,
  getVietnamHolidaysByDate,
  getYear2027Progress,
} from './date2027';
import {
  GUEST_STORAGE_KEY,
  STORAGE_KEY,
  createFreshAccountState,
  createSeedState,
  deleteLocalAccountBucket,
  getAccountStorageKey,
  getGoalProgress,
  loadGoogleAccountState,
  parseImportedState,
  savePlannerState,
  splitAffirmationLines,
} from './storage';
import {
  buildMonthly2027Series,
  computeLongestStreak,
  computeYearAnalytics,
} from './analytics';
import { DEFAULT_PALETTE } from './themes';
import { isValidGoogleClientId } from './googleAuth';
import {
  FOCUS_PRESET_MINUTES,
  FOCUS_TRACKS,
  formatTimerMmSs,
  getNextFocusTrackIndex,
} from './focusAudio';
import { getMascotWelcomeGreeting } from '../components/GoatMascot';
import {
  EVENT_REMINDER_OPTIONS,
  buildDailyReminderSummary,
  getDueCalendarEventReminders,
  getEventTriggerTimestamp,
  isReminderDueToday,
} from './reminders';
import { isValidSupabaseConfig } from './supabaseSync';

describe('2027 calendar & progress logic', () => {
  it('places Jan 1, 2027 on Friday (column index 4 in Mon-Sun grid)', () => {
    const jan = getMonthGrid2027(0);
    const jan1Idx = jan.findIndex((c) => c.dateStr === '2027-01-01');
    expect(jan1Idx).toBe(4);
    expect(jan[jan1Idx].inMonth).toBe(true);
  });

  it('has 28 days in Feb 2027 (non-leap year)', () => {
    const feb = getMonthGrid2027(1);
    const inMonthDays = feb.filter((c) => c.inMonth);
    expect(inMonthDays).toHaveLength(28);
    expect(inMonthDays[27].dateStr).toBe('2027-02-28');
  });

  it('computes countdown before 2027 and active progress inside 2027', () => {
    const pre = getYear2027Progress(new Date(2026, 11, 21, 12, 0, 0));
    expect(pre.phase).toBe('countdown');
    expect(pre.daysRemainingToStart).toBe(10);

    const mid = getYear2027Progress(new Date(2027, 6, 2, 12, 0, 0));
    expect(mid.phase).toBe('active');
    expect(mid.percent).toBeGreaterThan(49);
    expect(mid.percent).toBeLessThan(51);
  });

  it('maps dates to quarters and computes habit streaks accurately', () => {
    expect(getQuarterFromDate('2027-03-31')).toBe('Q1');
    expect(getQuarterFromDate('2027-04-01')).toBe('Q2');
    expect(getQuarterFromDate('2027-10-15')).toBe('Q4');

    const anchor = new Date(2027, 0, 10);
    expect(
      computeStreak(
        { '2027-01-10': true, '2027-01-09': true, '2027-01-08': true },
        anchor,
      ),
    ).toBe(3);
  });

  it('validates imported JSON and calculates goal progress', () => {
    const seed = createSeedState();
    const roundTrip = parseImportedState(JSON.stringify(seed));
    expect(roundTrip?.northStar).toBe(seed.northStar);
    expect(parseImportedState('{"bad": true}')).toBeNull();
    expect(parseImportedState('not-json')).toBeNull();

    expect(getGoalProgress(seed.goals[0])).toBe(67);

    const withSafeImg = parseImportedState(
      JSON.stringify({ ...seed, visionBoardImage: 'data:image/jpeg;base64,abc' }),
    );
    expect(withSafeImg?.visionBoardImage).toBe('data:image/jpeg;base64,abc');

    const withUnsafeImg = parseImportedState(
      JSON.stringify({
        ...seed,
        visionBoardImage: 'javascript:alert(1)',
        affirmationFont: 'charm',
      }),
    );
    expect(withUnsafeImg?.visionBoardImage).toBeUndefined();
    expect(withUnsafeImg?.affirmations.length).toBeGreaterThan(0);
    expect(withUnsafeImg?.affirmationFont).toBe('charm');
  });

  it('computes year-end persistence analytics and 12-month 2027 combo series', () => {
    const seed = createSeedState(new Date(2027, 0, 15));
    const analytics = computeYearAnalytics(seed, new Date(2027, 0, 15));

    expect(analytics.persistenceScore).toBeGreaterThanOrEqual(0);
    expect(analytics.persistenceScore).toBeLessThanOrEqual(100);
    expect(analytics.categoryBalance).toHaveLength(5);
    expect(computeLongestStreak({ '2027-01-01': true, '2027-01-02': true, '2027-01-03': true, '2027-01-10': true })).toBe(3);

    const allMonths = buildMonthly2027Series(seed, 'ALL');
    expect(allMonths).toHaveLength(12);
    expect(allMonths[0].label).toBe('T1');
    expect(allMonths[11].label).toBe('T12');
    expect(allMonths[0].totalActivity).toBeGreaterThan(0);

    const careerOnly = buildMonthly2027Series(seed, 'career');
    expect(careerOnly[0].byCategory.health).toBe(0);

    // Deleting all goals, tasks, and habits must zero out chart bars & trend even if calendar events remain
    const cleared = { ...seed, goals: [], tasks: [], habits: [] };
    const clearedMonths = buildMonthly2027Series(cleared, 'ALL');
    expect(clearedMonths.every((m) => m.totalActivity === 0 && m.trendPct === 0)).toBe(true);
    expect(clearedMonths[0].eventsCount).toBeGreaterThan(0);

    expect(
      splitAffirmationLines(
        'Kỷ luật bản thân ngay cả khi không ai nhìn thấy. Thành quả sẽ lên tiếng thay bạn.',
      ),
    ).toEqual([
      'Kỷ luật bản thân ngay cả khi không ai nhìn thấy.',
      'Thành quả sẽ lên tiếng thay bạn.',
    ]);
  });

  it('preserves valid color palette and falls back to DEFAULT_PALETTE when invalid', () => {
    const seed = createSeedState();
    expect(seed.palette).toBe(DEFAULT_PALETTE);

    const withValidPalette = parseImportedState(
      JSON.stringify({ ...seed, palette: 'frost-iris' }),
    );
    expect(withValidPalette?.palette).toBe('frost-iris');

    const withInvalidPalette = parseImportedState(
      JSON.stringify({ ...seed, palette: 'neon-garbage' }),
    );
    expect(withInvalidPalette?.palette).toBe(DEFAULT_PALETTE);

    const withMissingPalette = parseImportedState(
      JSON.stringify({ ...seed, palette: undefined }),
    );
    expect(withMissingPalette?.palette).toBe(DEFAULT_PALETTE);
  });

  it('sanitizes user account fields and strips unsafe avatar URLs on import', () => {
    const seed = createSeedState();
    expect(seed.account.signedIn).toBe(false);
    expect(seed.account.name).toBe('Chế độ khách');
    const valid = parseImportedState(
      JSON.stringify({
        ...seed,
        account: {
          name: '  Minh Tâm  ',
          email: 'minhtam@2027.vn',
          bio: 'Mục tiêu 2027',
          avatar: 'data:image/jpeg;base64,xyz',
          signedIn: false,
        },
      }),
    );
    expect(valid?.account.name).toBe('Minh Tâm');
    expect(valid?.account.avatar).toBe('data:image/jpeg;base64,xyz');
    expect(valid?.account.signedIn).toBe(false);

    const unsafe = parseImportedState(
      JSON.stringify({
        ...seed,
        account: {
          name: '',
          email: 'x@y.z',
          bio: '',
          avatar: 'javascript:alert(1)',
          signedIn: true,
        },
      }),
    );
    expect(unsafe?.account.name).toBe(seed.account.name);
    expect(unsafe?.account.avatar).toBeUndefined();

    const googleAvatar = parseImportedState(
      JSON.stringify({
        ...seed,
        account: {
          name: 'Tam',
          email: 'tam@gmail.com',
          bio: '',
          avatar: 'https://lh3.googleusercontent.com/a/test-photo=s96-c',
          signedIn: true,
          provider: 'google',
          googleSub: '1088123456',
        },
      }),
    );
    expect(googleAvatar?.account.avatar).toBe(
      'https://lh3.googleusercontent.com/a/test-photo=s96-c',
    );
    expect(googleAvatar?.account.provider).toBe('google');

    expect(isValidGoogleClientId('123456-abc.apps.googleusercontent.com')).toBe(true);
    expect(isValidGoogleClientId('not-a-client-id')).toBe(false);
  });

  it('isolates storage buckets per Google account and creates blank state for new users', () => {
    const accA = {
      name: 'Account A',
      email: 'a@gmail.com',
      bio: '',
      signedIn: true,
      provider: 'google' as const,
      googleSub: 'sub-aaa',
    };
    const accB = {
      name: 'Account B',
      email: 'b@gmail.com',
      bio: '',
      signedIn: true,
      provider: 'google' as const,
      googleSub: 'sub-bbb',
    };
    const guest = { ...accA, signedIn: false };
    const local = { name: 'Local', email: 'l@app', bio: '', signedIn: true, provider: 'local' as const };

    expect(getAccountStorageKey(accA)).toBe(`${STORAGE_KEY}:google:sub-aaa`);
    expect(getAccountStorageKey(accB)).toBe(`${STORAGE_KEY}:google:sub-bbb`);
    expect(getAccountStorageKey(accA)).not.toBe(getAccountStorageKey(accB));
    expect(getAccountStorageKey(guest)).toBe(GUEST_STORAGE_KEY);
    expect(getAccountStorageKey(local)).toBe(STORAGE_KEY);

    const freshB = createFreshAccountState(accB, 'dark', 'azure-dream');
    expect(freshB.goals).toEqual([]);
    expect(freshB.tasks).toEqual([]);
    expect(freshB.events).toEqual([]);
    expect(freshB.habits).toEqual([]);
    expect(freshB.palette).toBe('azure-dream');
    expect(freshB.northStar).toContain('Account B');

    const freshGuest = createFreshAccountState(
      { name: 'Chế độ khách', email: '', bio: '', signedIn: false, provider: 'local' },
      'light',
      'velvet-nebula',
    );
    expect(freshGuest.northStar).toBe('Hành trình bứt phá 2027');

    // End-to-end localStorage roundtrip: deleting everything in Acc B must NEVER affect Acc A
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    const origWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: mockStorage },
      configurable: true,
    });
    try {
      const stateA = { ...createSeedState(), account: accA };
      expect(savePlannerState(stateA)).toBe(true);

      const stateBEmpty = { ...freshB, goals: [], tasks: [], habits: [], events: [] };
      expect(savePlannerState(stateBEmpty)).toBe(true);

      const reloadedA = loadGoogleAccountState('sub-aaa', 'a@gmail.com');
      const reloadedB = loadGoogleAccountState('sub-bbb', 'b@gmail.com');
      expect(reloadedA?.goals.length).toBe(stateA.goals.length);
      expect(reloadedA?.tasks.length).toBe(stateA.tasks.length);
      expect(reloadedB?.goals.length).toBe(0);

      // Legacy migration: Acc C saved only under legacy STORAGE_KEY is auto-recovered
      const accC = { ...accA, googleSub: 'sub-ccc', email: 'c@gmail.com' };
      store.set(STORAGE_KEY, JSON.stringify({ ...createSeedState(), account: accC }));
      const recoveredC = loadGoogleAccountState('sub-ccc', 'c@gmail.com');
      expect(recoveredC?.goals.length).toBe(stateA.goals.length);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: origWindow,
        configurable: true,
      });
    }
  });

  it('provides 5/15/30/45/60m focus presets, 10 focus tracks (5 MP3 + 5 frequency) and MM:SS formatter', () => {
    expect([...FOCUS_PRESET_MINUTES]).toEqual([5, 15, 30, 45, 60]);
    expect(FOCUS_TRACKS).toHaveLength(10);
    const mp3Tracks = FOCUS_TRACKS.filter((t) => Boolean(t.audioSrc));
    const synthTracks = FOCUS_TRACKS.filter((t) => !t.audioSrc);
    expect(mp3Tracks).toHaveLength(5);
    expect(synthTracks).toHaveLength(5);
    expect(mp3Tracks.every((t) => t.audioSrc?.startsWith('/audio/') && t.audioSrc.endsWith('.mp3'))).toBe(true);
    expect(new Set(FOCUS_TRACKS.map((t) => t.id)).size).toBe(10);
    expect(getNextFocusTrackIndex(0)).toBe(1);
    expect(getNextFocusTrackIndex(FOCUS_TRACKS.length - 1)).toBe(0);
    expect(formatTimerMmSs(60 * 60)).toBe('60:00');
    expect(formatTimerMmSs(5 * 60 + 9)).toBe('05:09');
    expect(formatTimerMmSs(-3)).toBe('00:00');
  });

  it('builds time-of-day personalized welcome greetings for the 2027 goat mascot', () => {
    const morning = getMascotWelcomeGreeting('Tâm', true, new Date(2026, 11, 24, 8, 0));
    expect(morning.text).toContain('Chào buổi sáng Tâm');
    expect(morning.mood).toBe('wave');

    const eveningGuest = getMascotWelcomeGreeting('Tâm', false, new Date(2026, 11, 24, 21, 0));
    expect(eveningGuest.text).toContain('Chào buổi tối bạn');
    expect(eveningGuest.mood).toBe('happy');
  });

  it('includes accurate 2027 Vietnam public & lunar holidays', () => {
    expect(VIETNAM_HOLIDAYS_2027.length).toBeGreaterThanOrEqual(25);
    expect(VIETNAM_HOLIDAYS_2027.every((h) => /^2027-\d{2}-\d{2}$/.test(h.date))).toBe(true);
    expect(getVietnamHolidaysByDate('2027-02-06')[0]?.name).toContain('Mùng 1 Tết');
    expect(getVietnamHolidaysByDate('2027-04-16')[0]?.name).toContain('Giỗ Tổ Hùng Vương');
    expect(getVietnamHolidaysByDate('2027-09-02')[0]?.kind).toBe('public');
    expect(getVietnamHolidaysByDate('2027-09-15')[0]?.name).toContain('Trung Thu');
    expect(getVietnamHolidaysByDate('2027-11-24')[0]?.name).toBe('Ngày Văn hóa Việt Nam');
  });

  it('triggers daily reminders only when plans exist and scheduled time is reached once per day', () => {
    const seed = createSeedState(new Date(2027, 0, 10));
    const morningBefore = new Date(2027, 0, 10, 7, 45);
    const morningAfter = new Date(2027, 0, 10, 8, 35);

    expect(isReminderDueToday({ enabled: true, time: '08:30' }, morningBefore)).toBe(false);
    expect(isReminderDueToday({ enabled: true, time: '08:30' }, morningAfter)).toBe(true);
    expect(
      isReminderDueToday(
        { enabled: true, time: '08:30', lastNotifiedDate: '2027-01-10' },
        morningAfter,
      ),
    ).toBe(false);
    expect(isReminderDueToday({ enabled: false, time: '08:30' }, morningAfter)).toBe(false);

    const summary = buildDailyReminderSummary(seed, morningAfter);
    expect(summary.hasPlans).toBe(true);
    expect(summary.pendingCount).toBeGreaterThan(0);
    expect(summary.body).toContain('mục tiêu');

    const empty = { ...seed, habits: [], goals: [], tasks: [], events: [] };
    expect(buildDailyReminderSummary(empty, morningAfter).hasPlans).toBe(false);
  });

  it('schedules calendar event reminders for on-time, 5m, 15m, 30m, 1d, 2d, and 5d leads without duplicates', () => {
    expect(EVENT_REMINDER_OPTIONS.map((o) => o.minutes)).toEqual([0, 5, 15, 30, 1440, 2880, 7200]);

    const ev = {
      id: 'evt-test',
      title: 'Họp chốt dự án 2027',
      date: '2027-05-10',
      time: '10:00',
      reminderMinutes: [0, 5, 15, 30, 1440, 2880, 7200] as const,
      category: 'career' as const,
      note: 'Chuẩn bị slide',
    };
    const mutableEv = { ...ev, reminderMinutes: [...ev.reminderMinutes] };

    // 5 days before (2027-05-05 10:00)
    const fiveDaysBefore = new Date(2027, 4, 5, 10, 1);
    expect(getEventTriggerTimestamp(mutableEv, 7200)).toBe(new Date(2027, 4, 5, 10, 0).getTime());
    const due5d = getDueCalendarEventReminders([mutableEv], new Set(), fiveDaysBefore);
    expect(due5d).toHaveLength(1);
    expect(due5d[0].leadMinutes).toBe(7200);
    expect(due5d[0].body).toContain('5 ngày');

    // Deduplication: once delivered key is stored, does not fire again
    expect(
      getDueCalendarEventReminders([mutableEv], new Set([due5d[0].key]), fiveDaysBefore),
    ).toHaveLength(0);

    // 15 minutes before (2027-05-10 09:45)
    const due15m = getDueCalendarEventReminders(
      [mutableEv],
      new Set(),
      new Date(2027, 4, 10, 9, 46),
    );
    expect(due15m.some((d) => d.leadMinutes === 15)).toBe(true);

    // On time (2027-05-10 10:00)
    const dueOnTime = getDueCalendarEventReminders(
      [mutableEv],
      new Set(),
      new Date(2027, 4, 10, 10, 0),
    );
    expect(dueOnTime.some((d) => d.leadMinutes === 0 && d.body.includes('Đã đến giờ'))).toBe(true);

    // Completed events (done: true) do not trigger future reminders or count as pending today
    const completedEv = { ...mutableEv, done: true };
    expect(
      getDueCalendarEventReminders([completedEv], new Set(), new Date(2027, 4, 10, 10, 0)),
    ).toHaveLength(0);
    const seedWithDoneEvent = { ...createSeedState(new Date(2027, 4, 10)), events: [completedEv] };
    expect(
      buildDailyReminderSummary(seedWithDoneEvent, new Date(2027, 4, 10, 9, 0)).todayEvents,
    ).toHaveLength(0);
    // Legacy imported state without todos defaults cleanly; valid todos round-trip
    const parsedLegacy = parseImportedState(
      JSON.stringify({ ...seedWithDoneEvent, todos: undefined }),
    );
    expect(parsedLegacy?.todos).toEqual([]);

    const parsedWithTodos = parseImportedState(
      JSON.stringify({
        ...seedWithDoneEvent,
        todos: [
          { id: 't1', text: 'Gửi email khách hàng', done: false, createdAt: '2026-12-25' },
          { bad: true },
        ],
      }),
    );
    expect(parsedWithTodos?.todos).toHaveLength(1);
    expect(parsedWithTodos?.todos?.[0]?.text).toBe('Gửi email khách hàng');
  });

  it('validates Supabase cloud config and deletes local account bucket cleanly', () => {
    expect(
      isValidSupabaseConfig('https://abcdefghijkl.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test'),
    ).toBe(true);
    expect(isValidSupabaseConfig('http://evil.com', 'short')).toBe(false);

    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    const origWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: mockStorage },
      configurable: true,
    });
    try {
      const acc = {
        name: 'Delete Me',
        email: 'del@gmail.com',
        bio: '',
        signedIn: true,
        provider: 'google' as const,
        googleSub: 'sub-del',
      };
      savePlannerState({ ...createSeedState(), account: acc });
      expect(store.has(getAccountStorageKey(acc))).toBe(true);
      deleteLocalAccountBucket(acc);
      expect(store.has(getAccountStorageKey(acc))).toBe(false);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: origWindow,
        configurable: true,
      });
    }
  });
});

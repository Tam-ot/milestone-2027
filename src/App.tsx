import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Compass,
  Download,
  Flame,
  Heart,
  KanbanSquare,
  Moon,
  RotateCcw,
  Sun,
  Target,
  Timer,
  Upload,
} from 'lucide-react';
import type { ColorPaletteId, NavTab, PlannerState, Quarter, UserAccount } from './types';
import {
  DEFAULT_VISION_BOARD_IMAGE,
  createFreshAccountState,
  createSeedState,
  deleteLocalAccountBucket,
  loadGoogleAccountState,
  loadGuestState,
  loadLegacyLocalState,
  loadPlannerState,
  parseImportedState,
  savePlannerState,
} from './lib/storage';
import { APP_BRAND_NAME, type GoogleUserProfile } from './lib/googleAuth';
import {
  deleteCloudAccount,
  isCloudSyncConfigured,
  loadCloudPlannerState,
  saveCloudPlannerState,
  signOutCloudSession,
  subscribeCloudAuth,
} from './lib/supabaseSync';
import { buildAmbientTexture } from './lib/perf';
import { VisionView } from './components/VisionView';
import { TabArtworkBackdrop } from './components/TabArtworkBackdrop';
import { AccountMenu } from './components/AccountMenu';
import { GoatMascot } from './components/GoatMascot';
import { ReminderBell } from './components/ReminderBell';

const loadGoalsView = () => import('./components/GoalsView');
const loadKanbanView = () => import('./components/KanbanView');
const loadCalendarView = () => import('./components/CalendarView');
const loadHabitsView = () => import('./components/HabitsView');
const loadFocusView = () => import('./components/FocusView');
const loadAnalyticsView = () => import('./components/AnalyticsView');

const GoalsView = lazy(() => loadGoalsView().then((m) => ({ default: m.GoalsView })));
const KanbanView = lazy(() => loadKanbanView().then((m) => ({ default: m.KanbanView })));
const CalendarView = lazy(() => loadCalendarView().then((m) => ({ default: m.CalendarView })));
const HabitsView = lazy(() => loadHabitsView().then((m) => ({ default: m.HabitsView })));
const FocusView = lazy(() => loadFocusView().then((m) => ({ default: m.FocusView })));
const AnalyticsView = lazy(() => loadAnalyticsView().then((m) => ({ default: m.AnalyticsView })));
const OnboardingModal = lazy(() =>
  import('./components/OnboardingModal').then((m) => ({ default: m.OnboardingModal })),
);
const SupportModal = lazy(() =>
  import('./components/SupportModal').then((m) => ({ default: m.SupportModal })),
);

const TAB_PREFETCHERS: Partial<Record<NavTab, () => Promise<unknown>>> = {
  goals: loadGoalsView,
  kanban: loadKanbanView,
  calendar: loadCalendarView,
  habits: loadHabitsView,
  focus: loadFocusView,
  analytics: loadAnalyticsView,
};

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof Compass }[] = [
  { id: 'vision', label: 'Tầm nhìn 2027', shortLabel: 'Tầm nhìn', icon: Compass },
  { id: 'goals', label: 'Mục tiêu & Quý', shortLabel: 'Mục tiêu', icon: Target },
  { id: 'kanban', label: 'Kanban 2027', shortLabel: 'Kanban', icon: KanbanSquare },
  { id: 'calendar', label: 'Lịch 2027', shortLabel: 'Lịch', icon: CalendarDays },
  { id: 'habits', label: 'Thói quen & To do', shortLabel: 'Thói quen', icon: Flame },
  { id: 'focus', label: 'Time Focus', shortLabel: 'Focus', icon: Timer },
  { id: 'analytics', label: 'Tổng kết 2027', shortLabel: 'Tổng kết', icon: BarChart3 },
];

export function App() {
  const [state, setState] = useState<PlannerState>(() => loadPlannerState());
  const [activeTab, setActiveTab] = useState<NavTab>('vision');
  const [goalQuarter, setGoalQuarter] = useState<Quarter | 'ALL'>('ALL');
  const [toast, setToast] = useState<string | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [ambientTexture, setAmbientTexture] = useState<string | null>(null);
  const [onboardingDraft, setOnboardingDraft] = useState<{
    previousLocal: PlannerState | null;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cloudHydratedSubRef = useRef<string | null>(null);
  const skipNextCloudSaveRef = useRef(false);
  const cloudSyncEnabled = isCloudSyncConfigured();

  const ambientBoardSrc = state.visionBoardImage || DEFAULT_VISION_BOARD_IMAGE;

  useEffect(() => {
    let active = true;
    buildAmbientTexture(ambientBoardSrc).then((url) => {
      if (active) setAmbientTexture(url);
    });
    return () => {
      active = false;
    };
  }, [ambientBoardSrc]);

  useEffect(() => {
    const ok = savePlannerState(state);
    if (!ok) {
      showToast('Bộ nhớ trình duyệt gần đầy — đã ưu tiên giữ nguyên mục tiêu & công việc');
    }
  }, [state]);

  // Subscribe to Supabase Cloud Google OAuth sessions when configured
  useEffect(() => {
    if (!cloudSyncEnabled) return;
    return subscribeCloudAuth(
      async (profile) => {
        if (cloudHydratedSubRef.current === profile.sub) return;
        cloudHydratedSubRef.current = profile.sub;

        const cloudState = await loadCloudPlannerState(profile.sub);
        const localExisting = loadGoogleAccountState(profile.sub, profile.email);
        const existing = cloudState ?? localExisting;

        const verifiedAccount: UserAccount = {
          name: profile.name,
          email: profile.email,
          bio: existing?.account.bio || `Kiên định · Chủ động · ${APP_BRAND_NAME}`,
          avatar: profile.picture || existing?.account.avatar,
          signedIn: true,
          provider: 'google',
          googleSub: profile.sub,
          lastSignedInAt: profile.signedInAt,
        };

        skipNextCloudSaveRef.current = Boolean(cloudState);
        if (existing) {
          setOnboardingDraft(null);
          const nextState: PlannerState = { ...existing, account: verifiedAccount };
          savePlannerState(nextState);
          setState(nextState);
          if (!cloudState) {
            void saveCloudPlannerState(profile.sub, nextState);
          }
          showToast(`Đã đồng bộ đám mây cho ${profile.name}`);
        } else {
          setState((curr) => {
            const previousLocal =
              (curr.account.provider !== 'google' &&
              (curr.goals.length > 0 || curr.tasks.length > 0 || curr.habits.length > 0)
                ? curr
                : null) ?? loadLegacyLocalState();
            const fresh = createFreshAccountState(verifiedAccount, curr.theme, curr.palette);
            savePlannerState(fresh);
            void saveCloudPlannerState(profile.sub, fresh);
            setOnboardingDraft({ previousLocal });
            return fresh;
          });
          showToast(`Chào mừng ${profile.name}! Hãy thiết lập năm 2027 của bạn`);
        }
      },
      () => {
        cloudHydratedSubRef.current = null;
      },
    );
  }, [cloudSyncEnabled]);

  // Debounced cloud sync whenever a cloud-authenticated Google user edits their plan
  useEffect(() => {
    if (!cloudSyncEnabled) return;
    const sub = state.account.googleSub;
    if (!state.account.signedIn || state.account.provider !== 'google' || !sub) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveCloudPlannerState(sub, state);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [cloudSyncEnabled, state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#1A2333' : '#F8F6F2');
  }, [state.theme]);

  useEffect(() => {
    document.documentElement.dataset.palette = state.palette;
  }, [state.palette]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  };

  const handleNavigate = (tab: NavTab, quarter?: Quarter) => {
    if (quarter) setGoalQuarter(quarter);
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planner-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất bản sao lưu JSON thành công');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedState(String(reader.result ?? ''));
      if (!parsed) {
        showToast('File JSON không đúng định dạng Planner 2027');
        return;
      }
      setState(parsed);
      showToast('Đã khôi phục kế hoạch 2027 từ JSON');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    if (!window.confirm('Đặt lại toàn bộ dữ liệu về mẫu Planner 2027 ban đầu?')) return;
    setState((prev) => ({
      ...createSeedState(),
      theme: prev.theme,
      palette: prev.palette,
      account: prev.account,
    }));
    showToast('Đã khôi phục dữ liệu mẫu Planner 2027');
  };

  const handleGoogleSignIn = (profile: GoogleUserProfile, mode: 'signin' | 'signup') => {
    // Persist the departing account before switching buckets
    savePlannerState(state);

    const existing = loadGoogleAccountState(profile.sub, profile.email);
    const verifiedAccount: UserAccount = {
      name: profile.name,
      email: profile.email,
      bio: existing?.account.bio || `Kiên định · Chủ động · ${APP_BRAND_NAME}`,
      avatar: profile.picture || existing?.account.avatar,
      signedIn: true,
      provider: 'google',
      googleSub: profile.sub,
      lastSignedInAt: profile.signedInAt,
    };

    if (existing) {
      setOnboardingDraft(null);
      const nextState: PlannerState = {
        ...existing,
        account: verifiedAccount,
      };
      // Immediately persist into this account's dedicated google:<sub> bucket
      savePlannerState(nextState);
      setState(nextState);
      setActiveTab('vision');
      showToast(
        `Chào mừng ${profile.name} quay lại (${existing.goals.length} mục tiêu · ${existing.tasks.length} việc)`,
      );
      return;
    }

    // Brand-new Google account: offer legacy local workspace if any exists
    const previousLocal =
      (state.account.provider !== 'google' &&
      (state.goals.length > 0 ||
        state.tasks.length > 0 ||
        state.habits.length > 0 ||
        Boolean(state.visionBoardImage))
        ? state
        : null) ?? loadLegacyLocalState();

    const fresh = createFreshAccountState(verifiedAccount, state.theme, state.palette);
    savePlannerState(fresh);
    setState(fresh);
    setActiveTab('vision');
    setOnboardingDraft({ previousLocal });
    showToast(
      mode === 'signup'
        ? `Tạo tài khoản ${profile.name} thành công — hãy thiết lập năm 2027 của bạn!`
        : `Tài khoản mới ${profile.name} — bắt đầu thiết lập không gian 2027`,
    );
  };

  const handleRestoreLegacyBackup = () => {
    const legacy = loadLegacyLocalState();
    if (!legacy) {
      showToast('Không tìm thấy dữ liệu cũ nào lưu trên máy');
      return;
    }
    if (
      !window.confirm(
        `Khôi phục dữ liệu cũ (${legacy.goals.length} mục tiêu, ${legacy.tasks.length} việc, ${legacy.habits.length} thói quen) vào tài khoản ${state.account.email}?`,
      )
    ) {
      return;
    }
    const restored: PlannerState = {
      ...legacy,
      account: state.account,
    };
    savePlannerState(restored);
    setState(restored);
    showToast('Đã khôi phục dữ liệu cũ vào tài khoản Google hiện tại');
  };

  const handleSignOut = () => {
    savePlannerState(state);
    cloudHydratedSubRef.current = null;
    if (cloudSyncEnabled) void signOutCloudSession();
    setOnboardingDraft(null);
    setState(loadGuestState(state.theme, state.palette));
    setActiveTab('vision');
    showToast('Đã đăng xuất — dữ liệu tài khoản của bạn đã được lưu riêng an toàn');
  };

  const handleDeleteAccount = async () => {
    const label = state.account.signedIn ? state.account.email : 'dữ liệu hiện tại';
    if (
      !window.confirm(
        `Xóa vĩnh viễn tài khoản (${label}) và toàn bộ mục tiêu, Kanban, lịch, thói quen? Hành động này không thể hoàn tác.`,
      )
    ) {
      return;
    }
    const departingAccount = state.account;
    cloudHydratedSubRef.current = null;
    if (cloudSyncEnabled && departingAccount.signedIn) {
      await deleteCloudAccount(departingAccount.googleSub);
    }
    deleteLocalAccountBucket(departingAccount);
    setOnboardingDraft(null);
    setState(loadGuestState(state.theme, state.palette));
    setActiveTab('vision');
    showToast('Đã xóa vĩnh viễn tài khoản và toàn bộ dữ liệu kế hoạch');
  };

  const handleCompleteOnboardingBlank = (setup: {
    northStar: string;
    palette: ColorPaletteId;
    quarterThemes: Record<Quarter, string>;
  }) => {
    setState((prev) => ({
      ...prev,
      northStar: setup.northStar,
      palette: setup.palette,
      quarterThemes: setup.quarterThemes,
    }));
    setOnboardingDraft(null);
    showToast('Đã sẵn sàng! Bắt đầu thêm mục tiêu 2027 của riêng bạn nha');
  };

  const handleCompleteOnboardingSample = (setup: {
    northStar: string;
    palette: ColorPaletteId;
    quarterThemes: Record<Quarter, string>;
  }) => {
    setState((prev) => ({
      ...createSeedState(),
      theme: prev.theme,
      palette: setup.palette,
      account: prev.account,
      northStar: setup.northStar,
      quarterThemes: setup.quarterThemes,
    }));
    setOnboardingDraft(null);
    showToast('Đã tạo không gian 2027 kèm dữ liệu mẫu tham khảo');
  };

  const handleImportPreviousLocalIntoNewAccount = () => {
    const prevLocal = onboardingDraft?.previousLocal;
    if (!prevLocal) {
      setOnboardingDraft(null);
      return;
    }
    setState((curr) => ({
      ...prevLocal,
      account: curr.account,
    }));
    setOnboardingDraft(null);
    showToast('Đã chuyển toàn bộ dữ liệu nháp vào tài khoản Google mới của bạn');
  };

  const accountStatsSummary = `${state.goals.length} mục tiêu · ${state.tasks.length} việc · ${state.habits.length} thói quen`;
  const hasLegacyBackup = useMemo(
    () => Boolean(loadLegacyLocalState()),
    [state.account.email, state.account.signedIn, state.goals.length, state.tasks.length],
  );

  return (
    <div className="relative min-h-dvh w-full max-w-[100vw] overflow-x-clip bg-[var(--canvas)] text-[var(--ink)]">
      {/* Zero-blur GPU Ambient Backdrop: pre-downscaled 24x14 Vision Board texture + pure radial gradients */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {ambientTexture && (
          <div
            style={{ backgroundImage: `url(${ambientTexture})` }}
            className="absolute inset-0 scale-110 bg-cover bg-center opacity-35 saturate-150 transition-opacity duration-500 dark:opacity-20 dark:saturate-125"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#FBF8F3]/74 via-[#F7F4EE]/66 to-[#F4F7F6]/72 dark:from-[#1B2435]/88 dark:via-[#1D2638]/84 dark:to-[#182030]/90"
        />
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(620px circle at 22% 6%, var(--mesh-1), transparent 70%), radial-gradient(660px circle at 92% 94%, var(--mesh-2), transparent 70%), radial-gradient(520px circle at 6% 48%, var(--mesh-3), transparent 70%)',
          }}
        />
        <TabArtworkBackdrop tab={activeTab} />
      </div>

      {/* Desktop Sidebar Rail (crisp translucent tint over pre-blurred ambient, no sticky backdrop-filter clash) */}
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col justify-between border-r border-white/70 bg-[#FAF8F4]/86 px-4 py-6 shadow-[1px_0_20px_-12px_rgba(15,23,42,0.08)] lg:flex dark:border-white/10 dark:bg-[#1C2638]/92">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <AccountMenu
              align="left"
              account={state.account}
              theme={state.theme}
              palette={state.palette}
              statsSummary={accountStatsSummary}
              hasLegacyBackup={hasLegacyBackup}
              onUpdateAccount={(account) => setState((prev) => ({ ...prev, account }))}
              onGoogleSignIn={handleGoogleSignIn}
              onSignOut={handleSignOut}
              onDeleteAccount={handleDeleteAccount}
              onRestoreLegacyBackup={handleRestoreLegacyBackup}
              onToggleTheme={() =>
                setState((prev) => ({
                  ...prev,
                  theme: prev.theme === 'light' ? 'dark' : 'light',
                }))
              }
              onSelectPalette={(palette) => setState((prev) => ({ ...prev, palette }))}
              onExport={handleExport}
              onImport={() => fileInputRef.current?.click()}
              onReset={handleReset}
              onNotify={showToast}
            />
            <div className="min-w-0">
              <p className="font-display truncate text-base leading-tight font-extrabold">
                {state.account.signedIn ? state.account.name : 'Chế độ khách'}
              </p>
              <p className="truncate text-[11px] text-[var(--muted)]">
                {state.account.signedIn ? state.account.email : 'Chưa đăng nhập'}
              </p>
            </div>
          </div>

          <nav aria-label="Điều hướng chính" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  onPointerEnter={() => void TAB_PREFETCHERS[item.id]?.()}
                  onFocus={() => void TAB_PREFETCHERS[item.id]?.()}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                          boxShadow: '0 6px 18px -6px var(--accent-shadow)',
                        }
                      : undefined
                  }
                  className={`touch-press flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? ''
                      : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className="touch-press flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/18 dark:text-rose-300"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            Ủng hộ Milestone
          </button>
          <p className="px-2 text-[11px] font-medium text-[var(--muted)]">
            Lưu tự động trên trình duyệt
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleExport}
              title="Xuất JSON sao lưu"
              className="touch-press flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-[var(--surface-subtle)] py-2 text-[11px] font-medium hover:text-[var(--accent-text)]"
            >
              <Download className="h-4 w-4" />
              Xuất
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Nhập JSON"
              className="touch-press flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-[var(--surface-subtle)] py-2 text-[11px] font-medium hover:text-[var(--accent-text)]"
            >
              <Upload className="h-4 w-4" />
              Nhập
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Khôi phục mẫu 2027"
              className="touch-press flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-[var(--surface-subtle)] py-2 text-[11px] font-medium hover:text-rose-600"
            >
              <RotateCcw className="h-4 w-4" />
              Mẫu
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 min-w-0 lg:pl-64">
        {/* Top Bar (no sticky backdrop-filter over scrolling glass cards -> locked 60fps scroll) */}
        <header className="sticky top-0 z-40 border-b border-black/6 bg-[#F8F5F0]/88 dark:border-white/10 dark:bg-[#1A2333]/92">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <AccountMenu
                align="left"
                account={state.account}
                theme={state.theme}
                palette={state.palette}
                statsSummary={accountStatsSummary}
                hasLegacyBackup={hasLegacyBackup}
                onUpdateAccount={(account) => setState((prev) => ({ ...prev, account }))}
                onGoogleSignIn={handleGoogleSignIn}
                onSignOut={handleSignOut}
                onDeleteAccount={handleDeleteAccount}
                onRestoreLegacyBackup={handleRestoreLegacyBackup}
                onToggleTheme={() =>
                  setState((prev) => ({
                    ...prev,
                    theme: prev.theme === 'light' ? 'dark' : 'light',
                  }))
                }
                onSelectPalette={(palette) => setState((prev) => ({ ...prev, palette }))}
                onExport={handleExport}
                onImport={() => fileInputRef.current?.click()}
                onReset={handleReset}
                onNotify={showToast}
              />
              <span className="font-display max-w-[104px] truncate text-sm font-extrabold sm:max-w-[150px] sm:text-base">
                {state.account.signedIn ? state.account.name : 'Chế độ khách'}
              </span>
            </div>

            <div className="hidden items-center gap-2 text-xs text-[var(--muted)] lg:flex">
              <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)]" />
              <span>
                {cloudSyncEnabled && state.account.signedIn && state.account.provider === 'google'
                  ? 'Đang đồng bộ đám mây · Sẵn sàng cho năm 2027'
                  : 'Dữ liệu cá nhân lưu cục bộ · Sẵn sàng cho năm 2027'}
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => setSupportOpen(true)}
                aria-label="Ủng hộ duy trì Milestone"
                title="Ủng hộ duy trì & phát triển Milestone"
                className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/18 dark:text-rose-300"
              >
                <Heart className="h-4 w-4 fill-current" />
                <span className="hidden sm:inline">Ủng hộ</span>
              </button>
              <ReminderBell
                state={state}
                onUpdateReminders={(reminders) =>
                  setState((prev) => ({ ...prev, reminders }))
                }
                onNavigate={handleNavigate}
                onNotify={showToast}
              />
              <button
                type="button"
                onClick={handleExport}
                aria-label="Xuất dữ liệu JSON"
                className="touch-press cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-[var(--muted)] hover:text-[var(--accent-text)] lg:hidden"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Nhập dữ liệu JSON"
                className="touch-press cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-[var(--muted)] hover:text-[var(--accent-text)] lg:hidden"
              >
                <Upload className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    theme: prev.theme === 'light' ? 'dark' : 'light',
                  }))
                }
                aria-label="Chuyển giao diện Sáng / Tối"
                className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent-border)]"
              >
                {state.theme === 'light' ? (
                  <>
                    <Moon className="h-4 w-4" />
                    <span className="hidden sm:inline">Tối</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-4 w-4 text-amber-400" />
                    <span className="hidden sm:inline">Sáng</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('vision')}
                title="Milestone — Plan for 2027"
                aria-label="Milestone — về trang chủ"
                className="touch-press inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-1.5 transition hover:border-[var(--accent-border)]"
              >
                <img
                  src="/milestone-logo.png"
                  alt="Milestone"
                  className="h-5 w-5 shrink-0 object-contain"
                />
                <span className="font-display hidden text-xs font-extrabold tracking-tight text-[var(--ink)] sm:inline sm:text-sm">
                  Milestone
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl min-w-0 px-3.5 pt-4 pb-24 sm:px-6 sm:pt-5 lg:pb-10">
          {activeTab === 'vision' ? (
            <VisionView state={state} onUpdate={setState} onNavigate={handleNavigate} />
          ) : (
            <Suspense
              fallback={
                <div className="bento-card flex min-h-[260px] items-center justify-center rounded-3xl p-8 text-xs font-semibold text-[var(--muted)]">
                  Đang mở không gian 2027...
                </div>
              }
            >
              {activeTab === 'goals' && (
                <GoalsView
                  state={state}
                  initialQuarter={goalQuarter}
                  onQuarterChange={setGoalQuarter}
                  onUpdate={setState}
                />
              )}
              {activeTab === 'kanban' && <KanbanView state={state} onUpdate={setState} />}
              {activeTab === 'calendar' && (
                <CalendarView state={state} onUpdate={setState} onNotify={showToast} />
              )}
              {activeTab === 'habits' && <HabitsView state={state} onUpdate={setState} />}
              {activeTab === 'focus' && <FocusView onNotify={showToast} />}
              {activeTab === 'analytics' && <AnalyticsView state={state} />}
            </Suspense>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Locked fixed to 100vw bottom edge, all 7 tabs always visible) */}
      <nav
        aria-label="Thanh điều hướng di động"
        className="fixed right-0 bottom-0 left-0 z-40 w-full max-w-[100vw] border-t border-[var(--border-hairline)] bg-[#FAF8F4]/96 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_-12px_rgba(15,23,42,0.18)] lg:hidden dark:bg-[#1A2333]/96"
      >
        <div className="mx-auto grid max-w-lg grid-cols-7 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`touch-press flex min-h-[48px] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[9.5px] font-semibold transition ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'text-[var(--muted)]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="max-w-full truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Hidden file input for JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* First-time setup modal for brand-new Google accounts */}
      {onboardingDraft && (
        <Suspense fallback={null}>
          <OnboardingModal
            account={state.account}
            initialNorthStar={state.northStar}
            initialPalette={state.palette}
            initialQuarterThemes={state.quarterThemes}
            canImportPreviousLocal={Boolean(onboardingDraft.previousLocal)}
            onPreviewPalette={(palette) => setState((prev) => ({ ...prev, palette }))}
            onCompleteBlank={handleCompleteOnboardingBlank}
            onCompleteWithSample={handleCompleteOnboardingSample}
            onImportPreviousLocal={handleImportPreviousLocalIntoNewAccount}
          />
        </Suspense>
      )}

      {/* Support / Donate VietQR Modal */}
      {supportOpen && (
        <Suspense fallback={null}>
          <SupportModal onClose={() => setSupportOpen(false)} />
        </Suspense>
      )}

      {/* Bottom-right interactive 2027 Goat Mascot */}
      <GoatMascot
        userName={state.account.name}
        signedIn={state.account.signedIn}
        activeTab={activeTab}
      />

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--canvas)] shadow-lg lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;

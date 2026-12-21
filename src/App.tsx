import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Compass,
  Download,
  Flame,
  KanbanSquare,
  Moon,
  RotateCcw,
  Sun,
  Target,
  Upload,
} from 'lucide-react';
import type { NavTab, PlannerState, Quarter } from './types';
import {
  DEFAULT_VISION_BOARD_IMAGE,
  createSeedState,
  loadPlannerState,
  parseImportedState,
  savePlannerState,
} from './lib/storage';
import { VisionView } from './components/VisionView';
import { GoalsView } from './components/GoalsView';
import { KanbanView } from './components/KanbanView';
import { CalendarView } from './components/CalendarView';
import { HabitsView } from './components/HabitsView';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof Compass }[] = [
  { id: 'vision', label: 'Tầm nhìn 2027', shortLabel: 'Tầm nhìn', icon: Compass },
  { id: 'goals', label: 'Mục tiêu & Quý', shortLabel: 'Mục tiêu', icon: Target },
  { id: 'kanban', label: 'Kanban 2027', shortLabel: 'Kanban', icon: KanbanSquare },
  { id: 'calendar', label: 'Lịch 2027', shortLabel: 'Lịch', icon: CalendarDays },
  { id: 'habits', label: 'Thói quen', shortLabel: 'Thói quen', icon: Flame },
];

export function App() {
  const [state, setState] = useState<PlannerState>(() => loadPlannerState());
  const [activeTab, setActiveTab] = useState<NavTab>('vision');
  const [goalQuarter, setGoalQuarter] = useState<Quarter | 'ALL'>('ALL');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    savePlannerState(state);
  }, [state]);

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

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  const handleNavigate = (tab: NavTab, quarter?: Quarter) => {
    if (quarter) setGoalQuarter(quarter);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    setState((prev) => ({ ...createSeedState(), theme: prev.theme }));
    showToast('Đã khôi phục dữ liệu mẫu Planner 2027');
  };

  const ambientBoardSrc = state.visionBoardImage || DEFAULT_VISION_BOARD_IMAGE;

  return (
    <div className="relative min-h-dvh bg-[var(--canvas)] text-[var(--ink)]">
      {/* Dynamic Light/Dark Ambient Backdrop synced to the user's Vision Board colors */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={ambientBoardSrc}
          alt=""
          className="h-full w-full scale-125 object-cover opacity-30 blur-[110px] saturate-150 transition-opacity duration-700 dark:opacity-18 dark:saturate-125"
        />
        {/* Soft luminous ambient veil — bright airy in light mode, Japanese twilight slate + rose ember in dark mode */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#FBF8F3]/76 via-[#F7F4EE]/66 to-[#F4F7F6]/74 dark:from-[#1B2435]/88 dark:via-[#1D2638]/84 dark:to-[#182030]/90" />
        <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-teal-300/18 blur-[120px] dark:bg-[#8A6D9B]/22" />
        <div className="absolute right-0 bottom-0 h-[28rem] w-[28rem] rounded-full bg-amber-200/24 blur-[130px] dark:bg-[#E05A6D]/18" />
        <div className="hidden dark:block absolute top-1/3 -left-16 h-80 w-80 rounded-full bg-[#E05A6D]/14 blur-[120px]" />
      </div>

      {/* Desktop Sidebar Rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-white/60 bg-white/58 px-4 py-6 shadow-[1px_0_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:flex dark:border-white/10 dark:bg-[#1E283B]/78">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-600 font-display text-sm font-extrabold text-white shadow-sm dark:from-[#E05A6D] dark:to-[#9E4F71]">
              27
            </div>
            <div>
              <p className="font-display text-base leading-tight font-extrabold">Planner 2027</p>
              <p className="text-[11px] text-[var(--muted)]">Tầm nhìn · Mục tiêu · Nhịp sống</p>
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
                  className={`touch-press flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-teal-700 text-white shadow-xs dark:bg-[#E05A6D] dark:text-[#FFF5F6] dark:shadow-[0_6px_18px_-6px_rgba(224,90,109,0.55)]'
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
          <p className="px-2 text-[11px] font-medium text-[var(--muted)]">
            Lưu tự động trên trình duyệt
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleExport}
              title="Xuất JSON sao lưu"
              className="touch-press flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-[var(--surface-subtle)] py-2 text-[11px] font-medium hover:text-teal-700 dark:hover:text-[#F3A6B1]"
            >
              <Download className="h-4 w-4" />
              Xuất
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Nhập JSON"
              className="touch-press flex cursor-pointer flex-col items-center gap-1 rounded-xl bg-[var(--surface-subtle)] py-2 text-[11px] font-medium hover:text-teal-700 dark:hover:text-[#F3A6B1]"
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
      <div className="relative z-10 lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-white/55 bg-white/45 backdrop-blur-xl dark:border-white/10 dark:bg-[#1A2333]/75">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 to-emerald-600 font-display text-xs font-extrabold text-white dark:from-[#E05A6D] dark:to-[#9E4F71]">
                27
              </div>
              <span className="font-display text-base font-extrabold">Planner 2027</span>
            </div>

            <div className="hidden items-center gap-2 text-xs text-[var(--muted)] lg:flex">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 dark:bg-[#E05A6D]" />
              <span>Dữ liệu cá nhân lưu cục bộ · Sẵn sàng cho năm 2027</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExport}
                aria-label="Xuất dữ liệu JSON"
                className="touch-press cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-[var(--muted)] hover:text-[var(--ink)] lg:hidden"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Nhập dữ liệu JSON"
                className="touch-press cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] p-2 text-[var(--muted)] hover:text-[var(--ink)] lg:hidden"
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
                className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold hover:border-teal-600/40"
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
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 lg:pb-10">
          {activeTab === 'vision' && (
            <VisionView state={state} onUpdate={setState} onNavigate={handleNavigate} />
          )}
          {activeTab === 'goals' && (
            <GoalsView
              state={state}
              initialQuarter={goalQuarter}
              onQuarterChange={setGoalQuarter}
              onUpdate={setState}
            />
          )}
          {activeTab === 'kanban' && <KanbanView state={state} onUpdate={setState} />}
          {activeTab === 'calendar' && <CalendarView state={state} onUpdate={setState} />}
          {activeTab === 'habits' && <HabitsView state={state} onUpdate={setState} />}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Touch-friendly >= 44px) */}
      <nav
        aria-label="Thanh điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--surface)]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`touch-press flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition ${
                  active
                    ? 'bg-teal-600/12 text-teal-700 dark:bg-[#E05A6D]/18 dark:text-[#F3A6B1]'
                    : 'text-[var(--muted)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.shortLabel}</span>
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

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-20 z-50 rounded-2xl bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--canvas)] shadow-lg lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;

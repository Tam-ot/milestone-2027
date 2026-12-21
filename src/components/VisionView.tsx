import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  ImagePlus,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Sparkles,
  Sprout,
  Sun,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import {
  HANDWRITING_FONTS,
  QUARTER_META,
  type HandwritingFontId,
  type NavTab,
  type PlannerState,
  type Quarter,
} from '../types';
import { computeStreak, formatDateVi, getYear2027Progress } from '../lib/date2027';
import {
  DEFAULT_VISION_BOARD_IMAGE,
  getGoalProgress,
  getQuarterStats,
} from '../lib/storage';

gsap.registerPlugin(useGSAP);

interface VisionViewProps {
  state: PlannerState;
  onUpdate: (updater: (prev: PlannerState) => PlannerState) => void;
  onNavigate: (tab: NavTab, quarter?: Quarter) => void;
}

const QUARTERS: Quarter[] = ['Q1', 'Q2', 'Q3', 'Q4'];
const HANDWRITING_FONT_IDS: HandwritingFontId[] = [
  'playwrite',
  'dancing',
  'charm',
  'patrick',
  'mali',
];

const QUARTER_VISUALS: Record<
  Quarter,
  {
    icon: typeof Sprout;
    orbClass: string;
    barClass: string;
    glowClass: string;
  }
> = {
  Q1: {
    icon: Sprout,
    orbClass:
      'bg-gradient-to-br from-teal-400/90 to-emerald-600/90 text-white dark:from-[#E05A6D] dark:to-[#B94A67] dark:text-[#FFF5F6]',
    barClass: 'from-teal-500 to-emerald-400 dark:from-[#E05A6D] dark:to-[#C96B84]',
    glowClass: 'bg-teal-400/25 dark:bg-[#E05A6D]/25',
  },
  Q2: {
    icon: Rocket,
    orbClass:
      'bg-gradient-to-br from-indigo-400/90 to-sky-600/90 text-white dark:from-indigo-300 dark:to-sky-400 dark:text-slate-950',
    barClass: 'from-indigo-500 to-sky-400',
    glowClass: 'bg-indigo-400/25',
  },
  Q3: {
    icon: Sun,
    orbClass:
      'bg-gradient-to-br from-amber-400/95 to-orange-500/90 text-white dark:from-amber-300 dark:to-orange-400 dark:text-slate-950',
    barClass: 'from-amber-500 to-orange-400',
    glowClass: 'bg-amber-400/25',
  },
  Q4: {
    icon: Trophy,
    orbClass:
      'bg-gradient-to-br from-rose-400/90 to-amber-500/90 text-white dark:from-rose-300 dark:to-amber-400 dark:text-slate-950',
    barClass: 'from-rose-500 to-amber-400',
    glowClass: 'bg-rose-400/25',
  },
};

export function VisionView({ state, onUpdate, onNavigate }: VisionViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const boardInputRef = useRef<HTMLInputElement>(null);
  const [boardError, setBoardError] = useState<string | null>(null);

  const [editingHero, setEditingHero] = useState(false);
  const [heroTitle, setHeroTitle] = useState(state.northStar);
  const [heroKeywords, setHeroKeywords] = useState(state.keywords.join(', '));
  const [northStarCollapsed, setNorthStarCollapsed] = useState(false);
  const [countdownCollapsed, setCountdownCollapsed] = useState(false);

  const [addingAffirmation, setAddingAffirmation] = useState(false);
  const [newAffirmation, setNewAffirmation] = useState('');
  const [editingAffIdx, setEditingAffIdx] = useState<number | null>(null);
  const [editingAffText, setEditingAffText] = useState('');

  const yearInfo = getYear2027Progress();

  const avgGoalProgress =
    state.goals.length > 0
      ? Math.round(
          state.goals.reduce((sum, g) => sum + getGoalProgress(g), 0) / state.goals.length,
        )
      : 0;

  const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
  const bestStreak = state.habits.reduce((max, h) => Math.max(max, computeStreak(h.logs)), 0);
  const nextEvent = [...state.events].sort((a, b) => a.date.localeCompare(b.date))[0];

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.from('.vision-reveal', {
        y: 16,
        opacity: 0,
        duration: 0.42,
        stagger: 0.045,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      // Lightweight pointer-reactive glow on fine-pointer (desktop) devices
      const heroEl = heroRef.current;
      const glowEl = glowRef.current;
      if (heroEl && glowEl && window.matchMedia('(pointer: fine)').matches) {
        const xTo = gsap.quickTo(glowEl, 'x', { duration: 0.45, ease: 'power3.out' });
        const yTo = gsap.quickTo(glowEl, 'y', { duration: 0.45, ease: 'power3.out' });

        const onMove = (e: MouseEvent) => {
          const rect = heroEl.getBoundingClientRect();
          xTo(e.clientX - rect.left - 140);
          yTo(e.clientY - rect.top - 140);
        };
        heroEl.addEventListener('mousemove', onMove);
        return () => heroEl.removeEventListener('mousemove', onMove);
      }
    },
    { scope: containerRef },
  );

  const saveHero = () => {
    const cleanKeywords = heroKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 5);

    onUpdate((prev) => ({
      ...prev,
      northStar: heroTitle.trim() || prev.northStar,
      keywords: cleanKeywords.length > 0 ? cleanKeywords : prev.keywords,
    }));
    setEditingHero(false);
  };

  const addAffirmation = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newAffirmation.trim();
    if (!clean) return;
    onUpdate((prev) => ({
      ...prev,
      affirmations: [...prev.affirmations, clean],
    }));
    setNewAffirmation('');
    setAddingAffirmation(false);
  };

  const updateAffirmation = (index: number, value: string) => {
    const clean = value.trim();
    if (!clean) return;
    onUpdate((prev) => ({
      ...prev,
      affirmations: prev.affirmations.map((item, idx) => (idx === index ? clean : item)),
    }));
    setEditingAffIdx(null);
  };

  const deleteAffirmation = (index: number) => {
    onUpdate((prev) => ({
      ...prev,
      affirmations: prev.affirmations.filter((_, idx) => idx !== index),
    }));
    if (editingAffIdx === index) setEditingAffIdx(null);
  };

  // Standardize uploaded Vision Board image to 1920x1080 (16:9 cover crop) so it stays crisp and within localStorage limits
  const handleBoardImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setBoardError('Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP).');
      return;
    }
    setBoardError(null);

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const targetW = 1920;
        const targetH = 1080;
        const targetRatio = targetW / targetH;
        const srcRatio = img.naturalWidth / img.naturalHeight;

        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;

        if (srcRatio > targetRatio) {
          sw = img.naturalHeight * targetRatio;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth / targetRatio;
          sy = (img.naturalHeight - sh) / 2;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        onUpdate((prev) => ({ ...prev, visionBoardImage: dataUrl }));
      } catch {
        setBoardError('Không thể xử lý ảnh này, vui lòng thử ảnh khác nhỏ hơn.');
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setBoardError('Không đọc được ảnh vừa chọn.');
    };
    img.src = objectUrl;
  };

  const boardImageSrc = state.visionBoardImage || DEFAULT_VISION_BOARD_IMAGE;
  const hasCustomBoardImage = Boolean(state.visionBoardImage);
  const activeHandwriting =
    HANDWRITING_FONTS[state.affirmationFont] ?? HANDWRITING_FONTS.playwrite;

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = yearInfo.phase === 'countdown' ? Math.max(8, avgGoalProgress) : yearInfo.percent;
  const ringOffset = ringCircumference * (1 - ringProgress / 100);

  return (
    <div ref={containerRef} className="space-y-6 pb-8">
      {/* Full-bleed Vision Board Hero Stage (PixelForge-inspired Liquid Glass) */}
      <section
        ref={heroRef}
        className="vision-reveal relative min-h-[540px] overflow-hidden rounded-[2rem] border border-white/15 bg-[#0D1622] text-white shadow-2xl sm:min-h-[590px]"
      >
        {/* Vision Board 1920x1080 as live Hero Background */}
        <img
          src={boardImageSrc}
          alt="Vision Board năm 2027 (chuẩn 1920×1080)"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Balanced atmospheric scrim — fades away when both panels collapse so Vision Board shines 100% */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08101A]/75 via-[#08101A]/35 to-[#08101A]/20 transition-opacity duration-500 ${
            northStarCollapsed && countdownCollapsed
              ? 'opacity-0'
              : northStarCollapsed
                ? 'opacity-35'
                : 'opacity-100'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08101A]/65 via-transparent to-[#08101A]/20 transition-opacity duration-500 ${
            northStarCollapsed && countdownCollapsed ? 'opacity-25' : 'opacity-100'
          }`}
        />

        {/* GPU-composited pointer glow */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -left-10 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl will-change-transform"
        />

        {/* Collapsed Left Edge Handle (North Star 2027) */}
        <button
          type="button"
          onClick={() => setNorthStarCollapsed(false)}
          aria-label="Mở rộng North Star 2027"
          title="Mở lại North Star 2027"
          className={`crystal-glass-handle touch-press absolute top-1/2 left-0 z-30 flex h-16 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-2xl border-l-0 text-white transition-all duration-300 hover:w-11 ${
            northStarCollapsed
              ? 'translate-x-0 opacity-100'
              : 'pointer-events-none -translate-x-full opacity-0'
          }`}
        >
          <ChevronRight className="h-5 w-5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]" />
        </button>

        {/* Collapsed Right Edge Handle (Countdown 2027) */}
        <button
          type="button"
          onClick={() => setCountdownCollapsed(false)}
          aria-label="Mở rộng thời gian đếm ngược"
          title="Mở lại thời gian đếm ngược"
          className={`crystal-glass-handle touch-press absolute top-1/2 right-0 z-30 flex h-16 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-2xl border-r-0 text-white transition-all duration-300 hover:w-11 ${
            countdownCollapsed
              ? 'translate-x-0 opacity-100'
              : 'pointer-events-none translate-x-full opacity-0'
          }`}
        >
          <ChevronLeft className="h-5 w-5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]" />
        </button>

        {/* Main Hero Content Grid: Left Liquid Glass Panel + Right Floating Countdown */}
        <div className="relative z-10 flex min-h-[540px] flex-col justify-between gap-6 p-4 sm:min-h-[590px] sm:p-7 lg:p-8">
          <div className="grid flex-1 items-center gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(240px,0.85fr)] xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,0.8fr)]">
            {/* LEFT: Primary Liquid Glass Panel (North Star + Horizontal 4-Quarter Roadmap at bottom) */}
            <div
              className={`hero-liquid-glass relative overflow-hidden rounded-3xl p-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-7 ${
                northStarCollapsed
                  ? 'pointer-events-none -translate-x-[112%] opacity-0'
                  : 'translate-x-0 opacity-100'
              }`}
            >
              {/* Top-edge luminous specular flare */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-px left-1/4 h-[2px] w-1/2 bg-gradient-to-r from-transparent via-teal-200/95 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 left-1/3 h-20 w-44 rounded-full bg-teal-300/25 blur-2xl"
              />

              {/* Collapse North Star button at top-right corner */}
              <button
                type="button"
                onClick={() => setNorthStarCollapsed(true)}
                aria-label="Thu gọn North Star 2027 sang cạnh trái"
                title="Thu gọn để xem Vision Board"
                className="crystal-glass-handle touch-press absolute top-4 right-4 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-all"
              >
                <ChevronLeft className="h-4 w-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
              </button>

              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center gap-2 pr-10">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] text-teal-200/95 uppercase">
                    <Compass className="h-3.5 w-3.5" />
                    NORTH STAR 2027
                  </span>
                  <span aria-hidden="true" className="h-px w-8 bg-white/30" />
                  {!editingHero && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeroTitle(state.northStar);
                        setHeroKeywords(state.keywords.join(', '));
                        setEditingHero(true);
                      }}
                      className="touch-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] text-white/85 hover:bg-white/20"
                    >
                      <Pencil className="h-3 w-3" />
                      Chỉnh chủ đề
                    </button>
                  )}
                </div>

                {editingHero ? (
                  <div className="space-y-3 rounded-2xl border border-white/20 bg-black/35 p-4 backdrop-blur-md">
                    <input
                      value={heroTitle}
                      onChange={(e) => setHeroTitle(e.target.value)}
                      placeholder="Chủ đề năm 2027..."
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-base font-semibold text-white placeholder:text-white/50 focus:border-teal-300 focus:outline-none"
                    />
                    <input
                      value={heroKeywords}
                      onChange={(e) => setHeroKeywords(e.target.value)}
                      placeholder="Từ khóa cách nhau bởi dấu phẩy (VD: Chủ động, Sáng tạo, Bền bỉ)"
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white/90 placeholder:text-white/50 focus:border-teal-300 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={saveHero}
                        className="touch-press cursor-pointer rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 dark:bg-[#E05A6D] dark:text-[#FFF5F6] dark:hover:bg-[#EA6D7E]"
                      >
                        Lưu chủ đề
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingHero(false)}
                        className="touch-press cursor-pointer rounded-xl bg-white/10 px-3 py-2 text-xs text-white/80 hover:bg-white/20"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h1 className="font-display pr-8 text-2xl leading-[1.15] font-extrabold tracking-tight text-white sm:text-4xl">
                      <span className="bg-gradient-to-r from-white via-teal-100 to-amber-200 bg-clip-text text-transparent">
                        {state.northStar}
                      </span>
                    </h1>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate('goals')}
                        className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-teal-400 to-sky-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-md shadow-teal-500/20 hover:brightness-105 dark:from-[#E05A6D] dark:to-[#C84B62] dark:text-[#FFF5F6] dark:shadow-[#E05A6D]/30"
                      >
                        Mục tiêu 2027
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('kanban')}
                        className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        Mở Kanban
                      </button>
                      <div className="hidden flex-wrap gap-1.5 sm:flex">
                        {state.keywords.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-medium text-teal-100/90"
                          >
                            # {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Horizontal 4-Quarter Roadmap integrated along bottom of glass panel */}
                <div className="mt-5 border-t border-white/15 pt-4">
                  <div className="scroll-strip -mx-1 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
                    {QUARTERS.map((q) => {
                      const stats = getQuarterStats(state, q);
                      const meta = QUARTER_META[q];
                      const visual = QUARTER_VISUALS[q];
                      const QIcon = visual.icon;

                      return (
                        <div
                          key={q}
                          className="group/q flex w-[210px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.06] p-3 transition hover:border-teal-300/45 hover:bg-white/[0.12] sm:w-auto"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className={`liquid-glass-orb flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${visual.orbClass}`}
                                title={`${q} · ${meta.range}`}
                              >
                                <QIcon className="h-4 w-4" />
                              </span>
                              <div className="min-w-0 leading-tight">
                                <span className="font-mono-num block text-xs font-bold text-white">
                                  {q}
                                </span>
                                <span className="block whitespace-nowrap text-[10px] text-white/65">
                                  {meta.range}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onNavigate('goals', q)}
                              aria-label={`Mở mục tiêu ${q}`}
                              className="touch-press flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white/10 text-white/75 hover:bg-white/25 hover:text-white"
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <input
                            value={state.quarterThemes[q]}
                            onChange={(e) =>
                              onUpdate((prev) => ({
                                ...prev,
                                quarterThemes: { ...prev.quarterThemes, [q]: e.target.value },
                              }))
                            }
                            aria-label={`Chủ đề ${q}`}
                            className="font-display mt-2.5 -mx-1 w-full rounded bg-transparent px-1 text-xs font-bold text-white focus:bg-white/15 focus:outline-none"
                          />

                          <div className="mt-2 space-y-1">
                            <div className="flex justify-between text-[10px] text-white/65">
                              <span>{stats.goalCount} mục tiêu</span>
                              <span className="font-mono-num font-semibold text-white/90">
                                {stats.progress}%
                              </span>
                            </div>
                            <div className="h-1 overflow-hidden rounded-full bg-white/15">
                              <div
                                className={`h-full rounded-full bg-gradient-to-r ${visual.barClass} transition-[width] duration-500 ease-out`}
                                style={{ width: `${stats.progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: Floating Liquid Glass Countdown Card (preserving ring + ambient orbit + right-edge collapse) */}
            <div
              className={`flex flex-col items-stretch gap-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:items-end lg:self-start lg:pt-2 ${
                countdownCollapsed
                  ? 'pointer-events-none translate-x-[115%] opacity-0'
                  : 'translate-x-0 opacity-100'
              }`}
            >
              <div className="hero-liquid-glass relative overflow-hidden rounded-3xl px-5 py-5 pr-11">
                {/* Collapse Countdown button at top-right corner */}
                <button
                  type="button"
                  onClick={() => setCountdownCollapsed(true)}
                  aria-label="Thu gọn đồng hồ đếm ngược sang cạnh phải"
                  title="Thu gọn để xem Vision Board"
                  className="crystal-glass-handle touch-press absolute top-3 right-3 z-20 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white transition-all"
                >
                  <ChevronRight className="h-4 w-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" />
                </button>
                {/* Ambient orbital ring preserved */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 220"
                  className="ambient-orbit pointer-events-none absolute -right-10 -bottom-12 h-40 w-40 opacity-30"
                >
                  <circle
                    cx="110"
                    cy="110"
                    r="88"
                    fill="none"
                    stroke="url(#orbGrad)"
                    strokeWidth="2"
                    strokeDasharray="8 10"
                  />
                  <circle cx="110" cy="22" r="5" fill="#FBBF24" />
                  <defs>
                    <linearGradient id="orbGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#2DD4BF" />
                      <stop offset="100%" stopColor="#FBBF24" />
                    </linearGradient>
                  </defs>
                </svg>

                <div className="relative z-10 flex items-center gap-4">
                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                    <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="7"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r={ringRadius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        className="text-teal-400 transition-[stroke-dashoffset] duration-700 ease-out dark:text-[#E05A6D]"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono-num text-xl font-bold text-white">
                        {yearInfo.phase === 'countdown'
                          ? `${yearInfo.daysRemainingToStart}d`
                          : `${yearInfo.percent}%`}
                      </span>
                      <span className="text-[10px] tracking-wider text-teal-200/85 uppercase">
                        {yearInfo.phase === 'countdown' ? 'đến 2027' : 'năm 2027'}
                      </span>
                    </div>
                  </div>
                  <div className="min-w-[126px] space-y-1">
                    <p className="text-xs font-medium text-teal-200/90">
                      {yearInfo.phase === 'countdown'
                        ? 'Đếm ngược khai mở'
                        : yearInfo.phase === 'active'
                          ? `Ngày ${yearInfo.dayOfYear} / 365`
                          : 'Hoàn tất năm 2027'}
                    </p>
                    <p className="font-mono-num text-lg font-bold text-white">
                      {yearInfo.phase === 'countdown'
                        ? `${yearInfo.daysRemainingToStart} ngày ${yearInfo.hoursRemainingToStart} giờ`
                        : `${avgGoalProgress}% mục tiêu`}
                    </p>
                    <p className="text-[11px] text-white/70">
                      {yearInfo.phase === 'countdown'
                        ? `Đã sẵn sàng ${avgGoalProgress}% mục tiêu`
                        : 'Giữ nhịp mỗi tuần'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Bar over Vision Board Background: Scroll cue + Change Vision Board Photo */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-wide text-white/75">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Vision Board 2027 · 1920 × 1080
            </span>

            <div className="flex items-center gap-1.5">
              {hasCustomBoardImage && (
                <button
                  type="button"
                  onClick={() => onUpdate((prev) => ({ ...prev, visionBoardImage: undefined }))}
                  title="Quay lại ảnh mẫu"
                  className="touch-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-black/45 px-2.5 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md hover:bg-black/70"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Ảnh mẫu</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => boardInputRef.current?.click()}
                className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-black/50 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md hover:bg-black/75"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Đổi ảnh nền Vision Board
              </button>
            </div>
          </div>
        </div>

        <input
          ref={boardInputRef}
          type="file"
          accept="image/*"
          onChange={handleBoardImageChange}
          className="hidden"
        />
      </section>

      {boardError && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {boardError}
        </p>
      )}

      {/* Glassmorphism KPI Strip (between Vision Board Hero and Affirmations) */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('goals')}
          className="vision-reveal liquid-glass touch-press relative cursor-pointer overflow-hidden rounded-2xl p-4 text-left"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-teal-400/22 blur-2xl dark:bg-[#E05A6D]/25"
          />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-teal-700 dark:text-[#F3A6B1]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/12 dark:bg-[#E05A6D]/18">
                <Target className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-60" />
            </div>
            <p className="font-mono-num mt-3 text-2xl font-bold">{avgGoalProgress}%</p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Tiến độ {state.goals.length} mục tiêu năm
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('kanban')}
          className="vision-reveal liquid-glass touch-press relative cursor-pointer overflow-hidden rounded-2xl p-4 text-left"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-indigo-400/22 blur-2xl"
          />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/12 dark:bg-indigo-400/15">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-60" />
            </div>
            <p className="font-mono-num mt-3 text-2xl font-bold">
              {doneTasks}/{state.tasks.length}
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">Thẻ Kanban hoàn thành</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('habits')}
          className="vision-reveal liquid-glass touch-press relative cursor-pointer overflow-hidden rounded-2xl p-4 text-left"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-amber-400/25 blur-2xl"
          />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/12 dark:bg-amber-400/15">
                <Flame className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-60" />
            </div>
            <p className="font-mono-num mt-3 text-2xl font-bold">{bestStreak} ngày</p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">Chuỗi thói quen cao nhất</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('calendar')}
          className="vision-reveal liquid-glass touch-press relative cursor-pointer overflow-hidden rounded-2xl p-4 text-left"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-rose-400/22 blur-2xl"
          />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/12 dark:bg-rose-400/15">
                <CalendarClock className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 opacity-60" />
            </div>
            <p className="font-mono-num mt-3 truncate text-base font-bold sm:text-lg">
              {nextEvent ? formatDateVi(nextEvent.date) : 'Chưa có'}
            </p>
            <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
              {nextEvent ? nextEvent.title : 'Thêm cột mốc 2027'}
            </p>
          </div>
        </button>
      </section>

      {/* Affirmations & Manifest Glass Canvas (5 Vietnamese handwriting fonts) */}
      <section className="vision-reveal">

        {/* Unified Glassmorphism Canvas (No title — free-form tilted handwritten Vietnamese affirmations) */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-400/25 via-sky-300/18 to-amber-300/25 p-[1px] dark:from-[#E05A6D]/30 dark:via-[#8A6D9B]/22 dark:to-[#4A5E82]/25">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-12 h-56 w-56 rounded-full bg-teal-400/25 blur-3xl dark:bg-[#E05A6D]/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-10 h-60 w-60 rounded-full bg-amber-300/28 blur-3xl dark:bg-[#8A6D9B]/22"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-300/15 blur-3xl"
          />

          <div className="liquid-glass relative z-10 min-h-[260px] overflow-hidden rounded-[calc(1.5rem-1px)] px-5 pt-5 pb-7 hover:transform-none sm:min-h-[300px] sm:px-9 sm:pt-6 sm:pb-9">
            {/* Compact 5-handwriting-font picker + "+" button (no title bar) */}
            <div className="relative z-20 mb-4 flex items-center justify-between gap-2">
              <div
                role="radiogroup"
                aria-label="Chọn font chữ viết tay"
                className="scroll-strip flex max-w-[calc(100%-44px)] items-center gap-1 overflow-x-auto rounded-full border border-black/8 bg-white/45 p-1 backdrop-blur-md dark:border-white/12 dark:bg-black/20"
              >
                {HANDWRITING_FONT_IDS.map((fontId) => {
                  const f = HANDWRITING_FONTS[fontId];
                  const selected = state.affirmationFont === fontId;
                  return (
                    <button
                      key={fontId}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        onUpdate((prev) => ({ ...prev, affirmationFont: fontId }))
                      }
                      style={{ fontFamily: f.family, fontSynthesisWeight: 'none' }}
                      className={`touch-press shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs transition ${
                        selected
                          ? 'bg-teal-700 text-white shadow-xs dark:bg-[#E05A6D] dark:text-[#FFF5F6]'
                          : 'text-[var(--ink)]/75 hover:bg-white/70 hover:text-[var(--ink)] dark:hover:bg-white/10'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setAddingAffirmation((v) => !v)}
                title={addingAffirmation ? 'Đóng' : 'Thêm câu khẳng định'}
                aria-label={addingAffirmation ? 'Đóng ô thêm câu' : 'Thêm câu khẳng định'}
                className="touch-press flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/65 text-[var(--ink)] backdrop-blur-md hover:bg-white dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/20"
              >
                {addingAffirmation ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>
            </div>

            {addingAffirmation && (
              <form
                onSubmit={addAffirmation}
                className="relative z-20 mb-5 flex flex-col gap-2 rounded-2xl border border-black/10 bg-white/75 p-2.5 backdrop-blur-md sm:flex-row sm:items-center dark:border-white/15 dark:bg-black/35"
              >
                <input
                  autoFocus
                  required
                  value={newAffirmation}
                  onChange={(e) => setNewAffirmation(e.target.value)}
                  placeholder="Viết một lời nhắn viết tay cho năm 2027..."
                  style={{ fontFamily: activeHandwriting.family, fontSynthesisWeight: 'none' }}
                  className="flex-1 bg-transparent px-2.5 py-1.5 text-base leading-relaxed text-[var(--ink)] placeholder:font-sans placeholder:text-sm placeholder:text-[var(--muted)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="touch-press cursor-pointer rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-600 dark:bg-[#E05A6D] dark:text-[#FFF5F6] dark:hover:bg-[#EA6D7E]"
                >
                  Thêm câu
                </button>
              </form>
            )}

            {/* Free-form gently tilted handwritten affirmations */}
            {state.affirmations.length === 0 ? (
              <div className="relative z-10 flex min-h-[190px] items-center justify-center text-center">
                <p className="text-xs text-[var(--muted)]">
                  Bấm nút &ldquo;+&rdquo; ở góc phải để viết thêm lời nhắn cho năm 2027.
                </p>
              </div>
            ) : (
              <div className="relative z-10 grid grid-cols-1 gap-y-5 pt-1 md:grid-cols-12 md:gap-x-6 md:gap-y-6">
                {state.affirmations.map((text, idx) => {
                  const slotClasses = [
                    'md:col-span-6 md:col-start-1 -rotate-[1.5deg] self-start',
                    'md:col-span-6 md:col-start-7 rotate-[1.4deg] self-start md:mt-4',
                    'md:col-span-5 md:col-start-2 rotate-[1.2deg] self-center',
                    'md:col-span-6 md:col-start-7 -rotate-[1.4deg] self-center md:mt-2',
                    'md:col-span-6 md:col-start-1 -rotate-[1.1deg] self-end',
                    'md:col-span-5 md:col-start-8 rotate-[1.3deg] self-end md:mt-3',
                  ][idx % 6];

                  const isEditing = editingAffIdx === idx;
                  const isAccent = idx === 1;

                  return (
                    <div
                      key={idx}
                      className={`group relative transition-transform duration-300 ease-out hover:rotate-0 ${slotClasses}`}
                    >
                      {isEditing ? (
                        <div className="rounded-2xl border border-teal-500/40 bg-white/85 p-3 shadow-sm backdrop-blur-md dark:border-[#E05A6D]/45 dark:bg-[#1E283B]/90">
                          <textarea
                            autoFocus
                            rows={2}
                            value={editingAffText}
                            onChange={(e) => setEditingAffText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                updateAffirmation(idx, editingAffText);
                              } else if (e.key === 'Escape') {
                                setEditingAffIdx(null);
                              }
                            }}
                            style={{
                              fontFamily: activeHandwriting.family,
                              fontSynthesisWeight: 'none',
                            }}
                            className={`w-full resize-none bg-transparent text-[var(--ink)] focus:outline-none ${activeHandwriting.baseClass}`}
                          />
                          <div className="mt-1.5 flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingAffIdx(null)}
                              className="cursor-pointer rounded-lg px-2.5 py-1 text-[11px] text-[var(--muted)] hover:bg-black/5 dark:hover:bg-white/10"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={() => updateAffirmation(idx, editingAffText)}
                              className="cursor-pointer rounded-lg bg-teal-700 px-3 py-1 text-[11px] font-semibold text-white dark:bg-[#E05A6D] dark:text-[#FFF5F6]"
                            >
                              Lưu
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="relative inline-flex max-w-full items-start gap-2 rounded-2xl px-3 py-2 transition-colors hover:bg-white/40 dark:hover:bg-white/8">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAffIdx(idx);
                              setEditingAffText(text);
                            }}
                            title="Chạm để sửa"
                            style={{
                              fontFamily: activeHandwriting.family,
                              fontSynthesisWeight: 'none',
                            }}
                            className={`cursor-pointer text-left ${
                              isAccent
                                ? `${activeHandwriting.accentClass} text-teal-950 dark:text-[#FFD6DC]`
                                : `${activeHandwriting.baseClass} text-[var(--ink)]/90`
                            }`}
                          >
                            {text}
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteAffirmation(idx)}
                            aria-label="Xóa câu"
                            className="mt-1 shrink-0 cursor-pointer rounded-full p-1 text-[var(--muted)] opacity-55 transition hover:bg-rose-500/15 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

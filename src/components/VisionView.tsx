import { useEffect, useRef, useState } from 'react';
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
  Shuffle,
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
  splitAffirmationLines,
} from '../lib/storage';
import { ensureHandwritingFontLoaded } from '../lib/perf';
import { ThemePalettePicker } from './ThemePalettePicker';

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

// Asymmetric free-form scatter presets (organic staggered flow on both mobile & desktop)
const SCATTER_PRESETS = [
  'max-w-[88%] mr-auto -rotate-[1.6deg] md:max-w-[330px] md:ml-1 md:mr-0 md:mt-0 md:-rotate-[2.1deg]',
  'max-w-[92%] mx-auto text-center rotate-[1.1deg] md:max-w-[430px] md:ml-0 md:mr-2 md:mt-6 md:text-left md:rotate-[1.6deg]',
  'max-w-[84%] ml-auto text-right -rotate-[1.2deg] md:basis-[72%] md:max-w-[520px] md:mx-auto md:my-1 md:rotate-[0.9deg] md:text-center',
  'max-w-[86%] mr-auto rotate-[1.4deg] md:max-w-[360px] md:ml-6 md:mr-0 md:mt-2 md:-rotate-[1.9deg]',
  'max-w-[85%] ml-auto text-right -rotate-[1.5deg] md:max-w-[350px] md:ml-0 md:mr-4 md:mt-8 md:text-left md:rotate-[1.8deg]',
  'max-w-[90%] mx-auto text-center rotate-[0.9deg] md:basis-[68%] md:max-w-[490px] md:mx-auto md:mt-1 md:-rotate-[1.1deg] md:text-center',
  'max-w-[84%] mr-auto -rotate-[1.1deg] md:max-w-[370px] md:ml-10 md:mr-0 md:mt-4 md:rotate-[1.4deg]',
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
      'bg-gradient-to-br from-[var(--accent)] to-[var(--accent-hover)] text-[var(--accent-ink)]',
    barClass: 'from-[var(--accent)] to-[var(--art-secondary)]',
    glowClass: 'bg-[var(--accent-soft)]',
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
  const [scatterSeed, setScatterSeed] = useState(0);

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

  useEffect(() => {
    ensureHandwritingFontLoaded(state.affirmationFont);
  }, [state.affirmationFont]);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.from('.vision-reveal', {
        y: 10,
        opacity: 0,
        duration: 0.28,
        stagger: 0.03,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });

      // Zero-blur, compositor-only pointer spotlight with cached bounding rect (no layout thrashing)
      const heroEl = heroRef.current;
      const glowEl = glowRef.current;
      if (heroEl && glowEl && window.matchMedia('(pointer: fine)').matches) {
        gsap.set(glowEl, { xPercent: -50, yPercent: -50, opacity: 0 });
        const xTo = gsap.quickTo(glowEl, 'x', { duration: 0.12, ease: 'power2.out' });
        const yTo = gsap.quickTo(glowEl, 'y', { duration: 0.12, ease: 'power2.out' });

        let rect = heroEl.getBoundingClientRect();
        let rectDirty = false;
        const markDirty = () => {
          rectDirty = true;
        };

        const onEnter = (e: PointerEvent) => {
          rect = heroEl.getBoundingClientRect();
          rectDirty = false;
          gsap.set(glowEl, { x: e.clientX - rect.left, y: e.clientY - rect.top });
          gsap.to(glowEl, { opacity: 1, duration: 0.18, ease: 'power2.out', overwrite: 'auto' });
        };
        const onMove = (e: PointerEvent) => {
          if (rectDirty) {
            rect = heroEl.getBoundingClientRect();
            rectDirty = false;
          }
          xTo(e.clientX - rect.left);
          yTo(e.clientY - rect.top);
        };
        const onLeave = () => {
          gsap.to(glowEl, { opacity: 0, duration: 0.22, ease: 'power2.out', overwrite: 'auto' });
        };

        heroEl.addEventListener('pointerenter', onEnter, { passive: true });
        heroEl.addEventListener('pointermove', onMove, { passive: true });
        heroEl.addEventListener('pointerleave', onLeave, { passive: true });
        window.addEventListener('resize', markDirty, { passive: true });
        window.addEventListener('scroll', markDirty, { passive: true });

        return () => {
          heroEl.removeEventListener('pointerenter', onEnter);
          heroEl.removeEventListener('pointermove', onMove);
          heroEl.removeEventListener('pointerleave', onLeave);
          window.removeEventListener('resize', markDirty);
          window.removeEventListener('scroll', markDirty);
        };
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
      {/* Full-bleed Vision Board Hero Stage (always 16:9 horizontal on mobile so full 1920×1080 board is visible) */}
      <section
        ref={heroRef}
        className={`vision-reveal relative overflow-hidden rounded-2xl border border-white/15 bg-[#0D1622] text-white shadow-2xl sm:rounded-[2rem] ${
          editingHero ? 'min-h-[240px] sm:min-h-[590px]' : 'aspect-video sm:aspect-auto sm:min-h-[590px]'
        }`}
      >
        {/* Vision Board 1920x1080 as live Hero Background */}
        <img
          src={boardImageSrc}
          alt="Vision Board năm 2027 (chuẩn 1920×1080)"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Balanced atmospheric scrim — fades away when both panels collapse so Vision Board shines 100% */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08101A]/75 via-[#08101A]/35 to-[#08101A]/20 transition-opacity duration-350 ${
            northStarCollapsed && countdownCollapsed
              ? 'opacity-0'
              : northStarCollapsed
                ? 'opacity-35'
                : 'opacity-100'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08101A]/65 via-transparent to-[#08101A]/20 transition-opacity duration-350 ${
            northStarCollapsed && countdownCollapsed ? 'opacity-25' : 'opacity-100'
          }`}
        />

        {/* Zero-blur pointer spotlight layered ABOVE glass (normal alpha blend avoids Chromium backdrop-filter seam clipping) */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-spotlight pointer-events-none absolute top-0 left-0 z-20 h-80 w-80 rounded-full opacity-0"
        />

        {/* Collapsed Left Edge Handle (North Star 2027) */}
        <button
          type="button"
          onClick={() => setNorthStarCollapsed(false)}
          aria-label="Mở rộng North Star 2027"
          title="Mở lại North Star 2027"
          className={`crystal-glass-handle touch-press absolute top-1/2 left-0 z-30 flex h-10 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-r-xl border-l-0 text-white transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-16 sm:w-9 sm:rounded-r-2xl ${
            northStarCollapsed
              ? 'translate-x-0 opacity-100'
              : 'pointer-events-none -translate-x-full opacity-0'
          }`}
        >
          <ChevronRight className="h-4 w-4 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] sm:h-5 sm:w-5" />
        </button>

        {/* Collapsed Right Edge Handle (Countdown 2027) */}
        <button
          type="button"
          onClick={() => setCountdownCollapsed(false)}
          aria-label="Mở rộng thời gian đếm ngược"
          title="Mở lại thời gian đếm ngược"
          className={`crystal-glass-handle touch-press absolute top-1/2 right-0 z-30 flex h-10 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-l-xl border-r-0 text-white transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-16 sm:w-9 sm:rounded-l-2xl ${
            countdownCollapsed
              ? 'translate-x-0 opacity-100'
              : 'pointer-events-none translate-x-full opacity-0'
          }`}
        >
          <ChevronLeft className="h-4 w-4 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] sm:h-5 sm:w-5" />
        </button>

        {/* Main Hero Content Grid: Left Liquid Glass Panel + Right Floating Countdown (scaled side-by-side inside 16:9 on mobile) */}
        <div
          className={`z-10 flex h-full flex-col justify-between gap-1.5 p-2 sm:relative sm:min-h-[590px] sm:gap-6 sm:p-7 lg:p-8 ${
            editingHero ? 'relative' : 'absolute inset-0'
          }`}
        >
          <div
            className={`grid flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-1 sm:gap-5 lg:grid-cols-[minmax(0,1.55fr)_auto] xl:grid-cols-[minmax(0,1.7fr)_auto] ${
              northStarCollapsed && countdownCollapsed ? 'hidden sm:grid' : ''
            }`}
          >
            {/* LEFT: Primary Liquid Glass Panel (North Star + Horizontal 4-Quarter Roadmap at bottom) */}
            <div
              className={`hero-liquid-glass relative overflow-hidden rounded-2xl p-2 transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-3xl sm:p-7 ${
                northStarCollapsed
                  ? 'pointer-events-none invisible -translate-x-[112%] opacity-0 sm:visible'
                  : 'translate-x-0 opacity-100'
              }`}
            >
              {/* Top-edge luminous specular flare (pure gradient, zero blur filter) */}
              <div
                aria-hidden="true"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)',
                }}
                className="pointer-events-none absolute -top-px left-1/4 h-[2px] w-1/2 opacity-85"
              />
              <div
                aria-hidden="true"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 0%, var(--mesh-1), transparent 70%)',
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-20"
              />

              {/* Collapse North Star button at top-right corner */}
              <button
                type="button"
                onClick={() => setNorthStarCollapsed(true)}
                aria-label="Thu gọn North Star 2027 sang cạnh trái"
                title="Thu gọn để xem Vision Board"
                className="crystal-glass-handle touch-press absolute top-1.5 right-1.5 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white sm:top-4 sm:right-4 sm:h-8 sm:w-8"
              >
                <ChevronLeft className="h-3.5 w-3.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)] sm:h-4 sm:w-4" />
              </button>

              <div className="relative z-10 space-y-1.5 sm:space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 pr-7 sm:gap-2 sm:pr-10">
                  <span className="inline-flex items-center gap-1 text-[8.5px] font-semibold tracking-[0.14em] text-white/90 uppercase sm:gap-1.5 sm:text-[11px] sm:tracking-[0.2em]">
                    <Compass className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" style={{ color: 'var(--accent)' }} />
                    NORTH STAR 2027
                  </span>
                  <span aria-hidden="true" className="hidden h-px w-8 bg-white/30 sm:inline-block" />
                  {!editingHero && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeroTitle(state.northStar);
                        setHeroKeywords(state.keywords.join(', '));
                        setEditingHero(true);
                      }}
                      className="touch-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/10 px-1.5 py-0.5 text-[9px] text-white/85 hover:bg-white/20 sm:px-2.5 sm:text-[11px]"
                    >
                      <Pencil className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                      <span className="hidden sm:inline">Chỉnh chủ đề</span>
                    </button>
                  )}
                </div>

                {editingHero ? (
                  <div className="space-y-3 rounded-2xl border border-white/20 bg-black/35 p-4 backdrop-blur-md">
                    <input
                      value={heroTitle}
                      onChange={(e) => setHeroTitle(e.target.value)}
                      placeholder="Chủ đề năm 2027..."
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-base font-semibold text-white placeholder:text-white/50 focus:border-[var(--accent)] focus:outline-none"
                    />
                    <input
                      value={heroKeywords}
                      onChange={(e) => setHeroKeywords(e.target.value)}
                      placeholder="Từ khóa cách nhau bởi dấu phẩy (VD: Chủ động, Sáng tạo, Bền bỉ)"
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white/90 placeholder:text-white/50 focus:border-[var(--accent)] focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={saveHero}
                        className="touch-press cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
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
                    <h1 className="font-display line-clamp-2 pr-6 text-xs leading-[1.2] font-extrabold tracking-tight text-white sm:line-clamp-none sm:pr-8 sm:text-4xl sm:leading-[1.15]">
                      {state.northStar.split(/(2027)/g).map((part, i) =>
                        part === '2027' ? (
                          <span
                            key={i}
                            style={{
                              fontFamily: activeHandwriting.family,
                              fontWeight: 400,
                              fontSynthesisWeight: 'none',
                              backgroundImage:
                                'linear-gradient(100deg, color-mix(in srgb, var(--accent) 42%, #ffffff) 0%, #ffffff 48%, color-mix(in srgb, var(--art-secondary) 48%, #ffffff) 100%)',
                              filter: 'drop-shadow(0 0 16px var(--accent-shadow))',
                            }}
                            className="-mx-1 inline-block -rotate-2 bg-clip-text px-1.5 py-0.5 text-[1.12em] leading-[1.25] italic text-transparent sm:-mx-1.5 sm:px-2.5 sm:py-1 sm:leading-[1.3]"
                          >
                            2027
                          </span>
                        ) : (
                          <span
                            key={i}
                            style={{
                              backgroundImage:
                                'linear-gradient(95deg, #ffffff 0%, #ffffff 55%, color-mix(in srgb, var(--accent) 26%, #ffffff) 100%)',
                            }}
                            className="bg-clip-text text-transparent"
                          >
                            {part}
                          </span>
                        ),
                      )}
                    </h1>

                    <div className="hidden flex-wrap items-center gap-2.5 pt-1 sm:flex">
                      <button
                        type="button"
                        onClick={() => onNavigate('goals')}
                        style={{
                          background:
                            'linear-gradient(135deg, var(--accent) 0%, var(--accent-hover) 100%)',
                          color: 'var(--accent-ink)',
                          boxShadow: '0 8px 20px -8px var(--accent-shadow)',
                        }}
                        className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold hover:brightness-105"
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
                            className="rounded-full border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-medium text-white/85"
                          >
                            # {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Horizontal 4-Quarter Roadmap integrated along bottom of glass panel */}
                <div className="mt-1.5 border-t border-white/15 pt-1.5 sm:mt-5 sm:pt-4">
                  {/* Mobile scaled miniature 4-quarter bar fitting inside 16:9 horizontal Vision Board */}
                  <div className="grid grid-cols-4 gap-1 sm:hidden">
                    {QUARTERS.map((q) => {
                      const stats = getQuarterStats(state, q);
                      const visual = QUARTER_VISUALS[q];
                      const QIcon = visual.icon;
                      return (
                        <button
                          key={q}
                          type="button"
                          onClick={() => onNavigate('goals', q)}
                          className="touch-press flex flex-col items-center gap-0.5 rounded-lg border border-white/12 bg-white/[0.08] px-1 py-1 text-center"
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded ${visual.orbClass}`}
                          >
                            <QIcon className="h-2.5 w-2.5" />
                          </span>
                          <span className="font-mono-num text-[8.5px] leading-none font-bold text-white">
                            {q} · {stats.progress}%
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tablet & Desktop full 4-quarter roadmap */}
                  <div className="hidden grid-cols-2 gap-2.5 sm:grid xl:grid-cols-4">
                    {QUARTERS.map((q) => {
                      const stats = getQuarterStats(state, q);
                      const meta = QUARTER_META[q];
                      const visual = QUARTER_VISUALS[q];
                      const QIcon = visual.icon;

                      return (
                        <div
                          key={q}
                          className="group/q flex w-[210px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.06] p-3 transition hover:border-[var(--accent-border)] hover:bg-white/[0.12] sm:w-auto"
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
              className={`flex flex-col items-end gap-2 transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] sm:items-stretch sm:gap-3 lg:items-end lg:self-start lg:pt-2 ${
                countdownCollapsed
                  ? 'pointer-events-none invisible translate-x-[115%] opacity-0 sm:visible'
                  : 'translate-x-0 opacity-100'
              }`}
            >
              <div className="hero-liquid-glass relative overflow-hidden rounded-2xl px-2 py-2 pr-6 sm:rounded-3xl sm:px-5 sm:py-5 sm:pr-11">
                {/* Collapse Countdown button at top-right corner */}
                <button
                  type="button"
                  onClick={() => setCountdownCollapsed(true)}
                  aria-label="Thu gọn đồng hồ đếm ngược sang cạnh phải"
                  title="Thu gọn để xem Vision Board"
                  className="crystal-glass-handle touch-press absolute top-1.5 right-1.5 z-20 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-white sm:top-3 sm:right-3 sm:h-7 sm:w-7"
                >
                  <ChevronRight className="h-3 w-3 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)] sm:h-4 sm:w-4" />
                </button>
                {/* Ambient orbital ring preserved */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 220"
                  className="ambient-orbit pointer-events-none absolute -right-10 -bottom-12 h-24 w-24 opacity-30 sm:h-40 sm:w-40"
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
                  <circle cx="110" cy="22" r="5" fill="var(--accent)" />
                  <defs>
                    <linearGradient id="orbGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" />
                      <stop offset="100%" stopColor="var(--art-secondary)" />
                    </linearGradient>
                  </defs>
                </svg>

                <div className="relative z-10 flex flex-col items-center gap-1 sm:flex-row sm:gap-4">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center sm:h-24 sm:w-24">
                    <svg viewBox="0 0 100 100" className="h-12 w-12 -rotate-90 sm:h-24 sm:w-24">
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
                        style={{ color: 'var(--accent)' }}
                        className="transition-[stroke-dashoffset] duration-700 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono-num text-xs font-bold text-white sm:text-xl">
                        {yearInfo.phase === 'countdown'
                          ? `${yearInfo.daysRemainingToStart}d`
                          : `${yearInfo.percent}%`}
                      </span>
                      <span className="hidden text-[10px] tracking-wider text-white/80 uppercase sm:inline">
                        {yearInfo.phase === 'countdown' ? 'đến 2027' : 'năm 2027'}
                      </span>
                    </div>
                  </div>
                  <p className="font-mono-num text-center text-[8.5px] font-semibold text-white/85 sm:hidden">
                    {yearInfo.phase === 'countdown' ? 'đến 2027' : 'năm 2027'}
                  </p>
                  <div className="hidden space-y-1 sm:block">
                    <p className="whitespace-nowrap text-xs font-medium text-white/85">
                      {yearInfo.phase === 'countdown'
                        ? 'Đếm ngược khai mở'
                        : yearInfo.phase === 'active'
                          ? `Ngày ${yearInfo.dayOfYear} / 365`
                          : 'Hoàn tất năm 2027'}
                    </p>
                    <p className="font-mono-num whitespace-nowrap text-lg font-bold text-white">
                      {yearInfo.phase === 'countdown'
                        ? `${yearInfo.daysRemainingToStart} ngày ${yearInfo.hoursRemainingToStart} giờ`
                        : `${avgGoalProgress}% mục tiêu`}
                    </p>
                    <p className="whitespace-nowrap text-[11px] text-white/70">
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
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="hidden items-center gap-2 text-[11px] font-medium tracking-wide text-white/75 sm:inline-flex">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Vision Board 2027 · 1920 × 1080
            </span>

            <div className="ml-auto flex items-center gap-1.5">
              {hasCustomBoardImage && (
                <button
                  type="button"
                  onClick={() => onUpdate((prev) => ({ ...prev, visionBoardImage: undefined }))}
                  title="Quay lại ảnh mẫu"
                  className="touch-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-black/45 px-2 py-1 text-[10px] font-medium text-white/90 backdrop-blur-md hover:bg-black/70 sm:px-2.5 sm:py-1.5 sm:text-[11px]"
                >
                  <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Ảnh mẫu</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => boardInputRef.current?.click()}
                className="touch-press inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/30 bg-black/50 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md hover:bg-black/75 sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs"
              >
                <ImagePlus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span className="sm:hidden">Đổi ảnh nền</span>
                <span className="hidden sm:inline">Đổi ảnh nền Vision Board</span>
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

      {/* Glassmorphism KPI Strip + Spring Theme Navigation Panel on the same row */}
      <section className="relative z-30 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => onNavigate('goals')}
          className="vision-reveal liquid-glass touch-press relative cursor-pointer overflow-hidden rounded-2xl p-4 text-left"
        >
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(140px circle at 95% 5%, var(--mesh-1), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0"
          />
          <div className="relative z-10">
            <div className="flex items-center justify-between text-[var(--accent-text)]">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)]">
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
            style={{
              background:
                'radial-gradient(120px circle at 95% 5%, rgba(99,102,241,0.15), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0"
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
            style={{
              background:
                'radial-gradient(120px circle at 95% 5%, rgba(251,191,36,0.18), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0"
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
            style={{
              background:
                'radial-gradient(120px circle at 95% 5%, rgba(244,63,94,0.15), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0"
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

        {/* 5th card: Spring Panel Navigation for 5 Color Themes */}
        <ThemePalettePicker
          value={state.palette}
          onChange={(palette) => onUpdate((prev) => ({ ...prev, palette }))}
        />
      </section>

      {/* Affirmations & Manifest Glass Canvas (single clean layer avoids Android GPU tile banding) */}
      <section className="vision-reveal">
        <div
          style={{ borderColor: 'var(--accent-border)' }}
          className="liquid-glass relative min-h-[260px] overflow-hidden rounded-3xl border px-4 pt-5 pb-7 hover:transform-none sm:min-h-[320px] sm:px-9 sm:pt-6 sm:pb-9"
        >
          <div
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(360px circle at 10% 95%, var(--mesh-1), transparent 70%), radial-gradient(380px circle at 92% 8%, var(--mesh-2), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0 opacity-75"
          />
            {/* Etched-glass crystal engraving layer (double-stroke deboss: light specular + subtle dark groove, zero GPU blur) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 460"
              preserveAspectRatio="xMidYMid slice"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {/* Subtle etched groove shadow layer (offset -0.8px) */}
              <g
                transform="translate(-0.8 -0.8)"
                fill="none"
                stroke="currentColor"
                className="text-slate-900/[0.08] dark:text-black/40"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Etched fine corner frames */}
                <path d="M 26 66 L 26 26 L 66 26 M 934 26 L 974 26 L 974 66 M 26 394 L 26 434 L 66 434 M 934 434 L 974 434 L 974 394" strokeWidth="1.2" />
                {/* Center celestial compass rings */}
                <circle cx="500" cy="235" r="142" strokeWidth="1" strokeDasharray="3 7" />
                <circle cx="500" cy="235" r="102" strokeWidth="0.9" />
                <ellipse cx="500" cy="235" rx="220" ry="72" transform="rotate(-14 500 235)" strokeWidth="0.9" />
                {/* Four-point engraved crystal stars */}
                <path d="M 500 72 L 503.5 88 L 519 91.5 L 503.5 95 L 500 111 L 496.5 95 L 481 91.5 L 496.5 88 Z" strokeWidth="1.1" />
                <path d="M 852 128 L 854.5 138 L 864.5 140.5 L 854.5 143 L 852 153 L 849.5 143 L 839.5 140.5 L 849.5 138 Z" strokeWidth="1" />
                <path d="M 152 318 L 154 326 L 162 328 L 154 330 L 152 338 L 150 330 L 142 328 L 150 326 Z" strokeWidth="1" />
                <path d="M 730 356 L 732 363 L 739 365 L 732 367 L 730 374 L 728 367 L 721 365 L 728 363 Z" strokeWidth="0.9" />
                {/* Delicate botanical leaf sprig bottom-left */}
                <path d="M 38 422 C 74 386, 118 364, 178 352" strokeWidth="1.2" />
                <path d="M 74 392 C 66 372, 76 356, 94 352 C 92 370, 84 384, 74 392 Z" strokeWidth="1" />
                <path d="M 110 374 C 108 354, 122 342, 138 342 C 132 358, 122 368, 110 374 Z" strokeWidth="1" />
                <path d="M 102 378 C 118 386, 134 386, 146 374 C 130 370, 116 372, 102 378 Z" strokeWidth="1" />
                {/* Delicate botanical leaf sprig top-right */}
                <path d="M 962 42 C 924 76, 882 96, 824 108" strokeWidth="1.2" />
                <path d="M 926 70 C 934 90, 922 106, 904 108 C 908 90, 916 78, 926 70 Z" strokeWidth="1" />
                <path d="M 888 88 C 890 106, 876 118, 860 118 C 866 102, 876 94, 888 88 Z" strokeWidth="1" />
                <path d="M 896 84 C 880 76, 864 78, 852 88 C 868 92, 882 90, 896 84 Z" strokeWidth="1" />
                {/* Etched watermark numerals */}
                <text
                  x="500"
                  y="258"
                  textAnchor="middle"
                  fontSize="94"
                  fontWeight="300"
                  letterSpacing="14"
                  strokeWidth="1"
                  style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}
                >
                  2027
                </text>
              </g>

              {/* Specular white glass-etched highlight layer (offset +0.8px) */}
              <g
                transform="translate(0.8 0.8)"
                fill="none"
                stroke="white"
                className="opacity-85 dark:opacity-[0.16]"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M 26 66 L 26 26 L 66 26 M 934 26 L 974 26 L 974 66 M 26 394 L 26 434 L 66 434 M 934 434 L 974 434 L 974 394" strokeWidth="1.2" />
                <circle cx="500" cy="235" r="142" strokeWidth="1" strokeDasharray="3 7" />
                <circle cx="500" cy="235" r="102" strokeWidth="0.9" />
                <ellipse cx="500" cy="235" rx="220" ry="72" transform="rotate(-14 500 235)" strokeWidth="0.9" />
                <path d="M 500 72 L 503.5 88 L 519 91.5 L 503.5 95 L 500 111 L 496.5 95 L 481 91.5 L 496.5 88 Z" strokeWidth="1.1" />
                <path d="M 852 128 L 854.5 138 L 864.5 140.5 L 854.5 143 L 852 153 L 849.5 143 L 839.5 140.5 L 849.5 138 Z" strokeWidth="1" />
                <path d="M 152 318 L 154 326 L 162 328 L 154 330 L 152 338 L 150 330 L 142 328 L 150 326 Z" strokeWidth="1" />
                <path d="M 730 356 L 732 363 L 739 365 L 732 367 L 730 374 L 728 367 L 721 365 L 728 363 Z" strokeWidth="0.9" />
                <path d="M 38 422 C 74 386, 118 364, 178 352" strokeWidth="1.2" />
                <path d="M 74 392 C 66 372, 76 356, 94 352 C 92 370, 84 384, 74 392 Z" strokeWidth="1" />
                <path d="M 110 374 C 108 354, 122 342, 138 342 C 132 358, 122 368, 110 374 Z" strokeWidth="1" />
                <path d="M 102 378 C 118 386, 134 386, 146 374 C 130 370, 116 372, 102 378 Z" strokeWidth="1" />
                <path d="M 962 42 C 924 76, 882 96, 824 108" strokeWidth="1.2" />
                <path d="M 926 70 C 934 90, 922 106, 904 108 C 908 90, 916 78, 926 70 Z" strokeWidth="1" />
                <path d="M 888 88 C 890 106, 876 118, 860 118 C 866 102, 876 94, 888 88 Z" strokeWidth="1" />
                <path d="M 896 84 C 880 76, 864 78, 852 88 C 868 92, 882 90, 896 84 Z" strokeWidth="1" />
                <text
                  x="500"
                  y="258"
                  textAnchor="middle"
                  fontSize="94"
                  fontWeight="300"
                  letterSpacing="14"
                  strokeWidth="1"
                  style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}
                >
                  2027
                </text>
              </g>
            </svg>
            {/* Compact 5-handwriting-font picker + "+" button (no title bar) */}
            <div className="relative z-20 mb-4 flex items-center justify-between gap-2">
              <div
                role="radiogroup"
                aria-label="Chọn font chữ viết tay"
                className="scroll-strip flex max-w-[calc(100%-44px)] items-center gap-1 overflow-x-auto rounded-full border border-black/8 bg-white/55 p-1 dark:border-white/12 dark:bg-black/25"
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
                      onPointerEnter={() => ensureHandwritingFontLoaded(fontId)}
                      onFocus={() => ensureHandwritingFontLoaded(fontId)}
                      onClick={() =>
                        onUpdate((prev) => ({ ...prev, affirmationFont: fontId }))
                      }
                      style={{
                        fontFamily: f.family,
                        fontSynthesisWeight: 'none',
                        ...(selected
                          ? {
                              backgroundColor: 'var(--accent)',
                              color: 'var(--accent-ink)',
                              boxShadow: '0 4px 12px -4px var(--accent-shadow)',
                            }
                          : {}),
                      }}
                      className={`touch-press shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs transition ${
                        selected
                          ? ''
                          : 'text-[var(--ink)]/75 hover:bg-white/70 hover:text-[var(--ink)] dark:hover:bg-white/10'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setScatterSeed((s) => (s + 1) % SCATTER_PRESETS.length)}
                  title="Xáo ngẫu nhiên vị trí các câu"
                  aria-label="Xáo ngẫu nhiên vị trí các câu"
                  className="touch-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/75 text-[var(--ink)] hover:bg-white dark:border-white/15 dark:bg-white/12 dark:hover:bg-white/20"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAddingAffirmation((v) => !v)}
                  title={addingAffirmation ? 'Đóng' : 'Thêm câu khẳng định'}
                  aria-label={addingAffirmation ? 'Đóng ô thêm câu' : 'Thêm câu khẳng định'}
                  className="touch-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/75 text-[var(--ink)] hover:bg-white dark:border-white/15 dark:bg-white/12 dark:hover:bg-white/20"
                >
                  {addingAffirmation ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </button>
              </div>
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
                  className="touch-press cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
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
              <div className="relative z-10 flex flex-col gap-3 px-0.5 pt-1 pb-3 md:flex-row md:flex-wrap md:items-start md:justify-between md:gap-x-8 md:gap-y-6 md:px-2 md:pt-2 md:pb-4">
                {state.affirmations.map((text, idx) => {
                  const slotClass =
                    SCATTER_PRESETS[(idx + scatterSeed) % SCATTER_PRESETS.length];

                  const isEditing = editingAffIdx === idx;
                  const isAccent = idx === 1;

                  return (
                    <div
                      key={idx}
                      className={`group relative [backface-visibility:hidden] transition-transform duration-300 ease-out hover:rotate-0 md:w-auto ${slotClass}`}
                    >
                      {isEditing ? (
                        <div className="rounded-2xl border border-[var(--accent-border)] bg-white/85 p-3 shadow-sm backdrop-blur-md dark:bg-[#1E283B]/90">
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
                              className="cursor-pointer rounded-lg bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                            >
                              Lưu
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="relative inline-block max-w-full rounded-2xl px-2.5 py-1.5 pr-6 transition-colors hover:bg-white/40 sm:px-3 sm:py-2 sm:pr-7 dark:hover:bg-white/8">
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
                            className={`cursor-pointer text-inherit ${
                              isAccent
                                ? `${activeHandwriting.accentClass} text-[var(--accent-text)]`
                                : `${activeHandwriting.baseClass} text-[var(--ink)]/90`
                            }`}
                          >
                            {splitAffirmationLines(text).map((line, lIdx) => (
                              <span key={lIdx} className="block text-balance">
                                {line}
                              </span>
                            ))}
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteAffirmation(idx)}
                            aria-label="Xóa câu"
                            className="absolute top-1.5 right-1.5 cursor-pointer rounded-full p-1 text-[var(--muted)] opacity-55 transition hover:bg-rose-500/15 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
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
      </section>
    </div>
  );
}

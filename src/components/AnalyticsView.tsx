import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Award, CalendarCheck2, Flame, Layers, Target, TrendingUp } from 'lucide-react';
import { CATEGORY_META, type Category, type PlannerState } from '../types';
import {
  ANALYTICS_CATEGORIES,
  buildMonthly2027Series,
  computeYearAnalytics,
} from '../lib/analytics';
import { CategoryIcon, CategoryIconOrb } from './CategoryBadge';

gsap.registerPlugin(useGSAP);

interface AnalyticsViewProps {
  state: PlannerState;
}

const CATEGORY_BAR_COLORS: Record<Category, { fill: string; stroke: string }> = {
  career: { fill: 'fill-teal-600/85 dark:fill-[#E05A6D]/85', stroke: '#0D9488' },
  finance: { fill: 'fill-amber-500/85 dark:fill-amber-400/80', stroke: '#D97706' },
  health: { fill: 'fill-emerald-500/85 dark:fill-emerald-400/80', stroke: '#059669' },
  learning: { fill: 'fill-indigo-500/85 dark:fill-indigo-400/80', stroke: '#4F46E5' },
  personal: { fill: 'fill-rose-500/80 dark:fill-rose-300/80', stroke: '#E11D48' },
};

function buildSmoothPath(
  points: { x: number; y: number }[],
  minY: number,
  maxY: number,
): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function AnalyticsView({ state }: AnalyticsViewProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [categoryFilter, setCategoryFilter] = useState<Category | 'ALL'>('ALL');
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const stats = useMemo(() => computeYearAnalytics(state), [state]);
  const monthlySeries = useMemo(
    () => buildMonthly2027Series(state, categoryFilter),
    [state, categoryFilter],
  );

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.analytics-reveal', {
        y: 12,
        opacity: 0,
        duration: 0.3,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: scopeRef },
  );

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - stats.persistenceScore / 100);

  // Combo Bar + Line SVG geometry (12 months T1..T12)
  const chartW = 820;
  const chartH = 260;
  const padL = 38;
  const padR = 38;
  const padT = 24;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxBarVal = Math.max(8, ...monthlySeries.map((m) => m.totalActivity));
  const slotW = plotW / 12;
  const barW = Math.min(28, slotW * 0.48);

  const linePoints = monthlySeries.map((m, i) => ({
    x: padL + slotW * i + slotW / 2,
    y: padT + plotH - (m.trendPct / 100) * plotH,
    data: m,
  }));
  const linePath = buildSmoothPath(linePoints, padT, padT + plotH);
  const areaPath =
    linePoints.length > 0
      ? `${linePath} L ${linePoints[linePoints.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${linePoints[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const activeMonthData = hoveredMonth !== null ? monthlySeries[hoveredMonth] : null;

  // 5-axis SVG Radar geometry (enlarged, generously padded from title)
  const radarCx = 170;
  const radarCy = 168;
  const radarMaxR = 112;
  const radarAxes = stats.categoryBalance.map((pt, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / stats.categoryBalance.length;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const r = pt.score > 0 ? (Math.max(8, pt.score) / 100) * radarMaxR : 4;
    return {
      ...pt,
      x: radarCx + cos * r,
      y: radarCy + sin * r,
      axisX: radarCx + cos * radarMaxR,
      axisY: radarCy + sin * radarMaxR,
      labelX: radarCx + cos * (radarMaxR + 30),
      labelY: radarCy + sin * (radarMaxR + 24),
    };
  });
  const radarPolygon = radarAxes.map((a) => `${a.x.toFixed(1)},${a.y.toFixed(1)}`).join(' ');

  return (
    <div ref={scopeRef} className="space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Tổng kết kiên trì 2027</h1>
        <p className="text-xs text-[var(--muted)] sm:text-sm">
          Nhìn lại toàn cảnh hành trình kỷ luật trong 12 tháng năm 2027 theo từng lĩnh vực
        </p>
      </div>

      {/* Hero Persistence Score Card — Liquid Glass Frame */}
      <section
        style={{
          background:
            'linear-gradient(135deg, var(--mesh-1), var(--accent-border), var(--mesh-2))',
        }}
        className="analytics-reveal relative overflow-hidden rounded-3xl p-[1px]"
      >
        <div className="liquid-glass relative overflow-hidden rounded-[calc(1.5rem-1px)] p-5 hover:transform-none sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-px left-1/4 h-[1.5px] w-1/2 bg-gradient-to-r from-transparent via-white/95 to-transparent dark:via-white/50"
          />
          <div
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(340px circle at 8% 10%, var(--mesh-1), transparent 70%), radial-gradient(340px circle at 92% 90%, var(--mesh-2), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0"
          />

          <div className="relative z-10 grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center">
            <div className="flex items-center gap-4">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg viewBox="0 0 112 112" className="h-28 w-28 -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    className="text-black/8 dark:text-white/10"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    style={{ stroke: 'var(--accent)' }}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono-num text-2xl font-extrabold">
                    {stats.persistenceScore}
                  </span>
                  <span className="text-[10px] font-semibold tracking-wider text-[var(--muted)] uppercase">
                    điểm
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-text)]">
                  <Award className="h-3.5 w-3.5" />
                  {stats.rankLabel}
                </span>
                <h2 className="font-display text-lg font-extrabold sm:text-xl">
                  Chỉ số kiên trì tổng hợp
                </h2>
                <p className="max-w-sm text-xs text-[var(--muted)]">
                  Tổng hợp từ 45% nhịp độ thói quen, 35% tiến độ mục tiêu và 20% hoàn thành Kanban.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/75 bg-white/52 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] dark:border-white/12 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  Ngày duy trì
                </div>
                <p className="font-mono-num mt-1.5 text-xl font-extrabold">{stats.activeDayCount}</p>
                <p className="text-[11px] text-[var(--muted)]">{stats.totalHabitChecks} lượt tích</p>
              </div>

              <div className="rounded-2xl border border-white/75 bg-white/52 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] dark:border-white/12 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  Kỷ lục chuỗi
                </div>
                <p className="font-mono-num mt-1.5 text-xl font-extrabold">
                  {stats.allTimeBestStreak} ngày
                </p>
                <p className="text-[11px] text-[var(--muted)]">Liên tiếp cao nhất</p>
              </div>

              <div className="rounded-2xl border border-white/75 bg-white/52 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] dark:border-white/12 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
                  <Target className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                  Mục tiêu năm
                </div>
                <p className="font-mono-num mt-1.5 text-xl font-extrabold">{stats.avgGoalProgress}%</p>
                <p className="text-[11px] text-[var(--muted)]">{state.goals.length} mục tiêu</p>
              </div>

              <div className="rounded-2xl border border-white/75 bg-white/52 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)] dark:border-white/12 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
                  <Layers className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Kanban xong
                </div>
                <p className="font-mono-num mt-1.5 text-xl font-extrabold">
                  {stats.doneTasks}/{stats.totalTasks}
                </p>
                <p className="text-[11px] text-[var(--muted)]">{stats.taskCompletionPct}% hoàn tất</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Chart: 2027 12-Month Combo Bar + Line Chart — Liquid Glass Frame */}
      <section
        style={{
          background:
            'linear-gradient(135deg, var(--mesh-2), var(--accent-border), var(--mesh-3))',
        }}
        className="analytics-reveal relative overflow-hidden rounded-3xl p-[1px]"
      >
        <div className="liquid-glass relative space-y-4 overflow-hidden rounded-[calc(1.5rem-1px)] p-5 hover:transform-none sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-px left-1/5 h-[1.5px] w-3/5 bg-gradient-to-r from-transparent via-white/95 to-transparent dark:via-white/45"
          />
          <div
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(360px circle at 92% 10%, var(--mesh-2), transparent 70%), radial-gradient(360px circle at 10% 92%, var(--mesh-1), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0"
          />

          <div className="relative z-10 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <h2 className="font-display flex items-center gap-2 text-base font-bold sm:text-lg">
                <TrendingUp className="h-4 w-4 text-[var(--accent-text)]" />
                Biểu đồ hành trình năm 2027 theo lĩnh vực
              </h2>
              <p className="min-h-[2rem] text-xs leading-4 text-[var(--muted)]">
                {activeMonthData
                  ? `Tháng ${activeMonthData.monthIndex + 1}/2027 — ${activeMonthData.goalsCount} mục tiêu · ${activeMonthData.doneTasks}/${activeMonthData.totalTasks} việc · ${activeMonthData.eventsCount} sự kiện · ${activeMonthData.habitChecks} lượt thói quen · Xu hướng ${activeMonthData.trendPct}%`
                  : 'Cột biểu thị mật độ hoạt động từng tháng (T1–T12), đường biểu thị nhịp độ kiên trì (%)'}
              </p>
            </div>

            {/* Category Filter Strip (Glass Pill — full visibility, never clips Cá nhân) */}
            <div
              role="radiogroup"
              aria-label="Lọc biểu đồ theo lĩnh vực"
              className="flex shrink-0 flex-wrap items-center gap-1 self-start rounded-2xl border border-white/75 bg-white/48 p-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] sm:rounded-full xl:self-auto dark:border-white/12 dark:bg-black/22 dark:shadow-none"
            >
              <button
                type="button"
                role="radio"
                aria-checked={categoryFilter === 'ALL'}
                onClick={() => setCategoryFilter('ALL')}
                className={`touch-press shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  categoryFilter === 'ALL'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                    : 'text-[var(--muted)] hover:bg-white/60 hover:text-[var(--ink)] dark:hover:bg-white/10'
                }`}
              >
                Tất cả
              </button>
              {ANALYTICS_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCategoryFilter(cat)}
                    className={`touch-press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                        : 'text-[var(--muted)] hover:bg-white/60 hover:text-[var(--ink)] dark:hover:bg-white/10'
                    }`}
                  >
                    <CategoryIcon category={cat} className="h-3.5 w-3.5" />
                    {CATEGORY_META[cat].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Responsive Combo SVG Chart */}
          <div className="scroll-strip relative z-10 overflow-x-auto rounded-2xl border border-white/65 bg-white/35 p-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)] dark:border-white/10 dark:bg-black/15 dark:shadow-none">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-auto min-w-[600px] w-full select-none"
            role="img"
            aria-label="Biểu đồ cột kết hợp đường 12 tháng năm 2027"
            onMouseLeave={() => setHoveredMonth(null)}
          >
            <defs>
              <linearGradient id="trendAreaLight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--accent)' }} stopOpacity="0.22" />
                <stop offset="100%" style={{ stopColor: 'var(--accent)' }} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines + left/right axis ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padT + plotH - t * plotH;
              const actTick = Math.round(t * maxBarVal);
              const pctTick = Math.round(t * 100);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="currentColor"
                    strokeDasharray={t === 0 ? undefined : '3 5'}
                    className="text-black/8 dark:text-white/10"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="font-mono-num fill-current text-[10px] text-[var(--muted)]"
                  >
                    {actTick}
                  </text>
                  <text
                    x={chartW - padR + 8}
                    y={y + 3}
                    textAnchor="start"
                    className="font-mono-num fill-current text-[10px] text-[var(--muted)]"
                  >
                    {pctTick}%
                  </text>
                </g>
              );
            })}

            {/* Soft area wash under trend line */}
            {areaPath && (
              <path
                d={areaPath}
                fill="url(#trendAreaLight)"
                className="pointer-events-none"
              />
            )}

            {/* Stacked / Single-Category Bars for T1..T12 */}
            {monthlySeries.map((m, i) => {
              const xCenter = padL + slotW * i + slotW / 2;
              const barX = xCenter - barW / 2;
              const isHovered = hoveredMonth === i;
              const catsToDraw =
                categoryFilter === 'ALL' ? ANALYTICS_CATEGORIES : [categoryFilter];

              let cumulativeH = 0;
              return (
                <g key={m.label} className="pointer-events-none">
                  {/* Subtle hover column highlight (keep fill constant so fade-out never flashes SVG default black) */}
                  <rect
                    x={padL + slotW * i + 4}
                    y={padT}
                    width={slotW - 8}
                    height={plotH}
                    rx={10}
                    className={`fill-black/[0.045] transition-opacity duration-150 dark:fill-white/[0.06] ${
                      isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Baseline subtle placeholder bar for months with 0 activity */}
                  {m.totalActivity === 0 && (
                    <rect
                      x={barX}
                      y={padT + plotH - 4}
                      width={barW}
                      height={4}
                      rx={2}
                      className="fill-black/10 dark:fill-white/12"
                    />
                  )}

                  {catsToDraw.map((cat) => {
                    const val = m.byCategory[cat];
                    if (val <= 0) return null;
                    const segH = Math.max(4, (val / maxBarVal) * plotH);
                    const y = padT + plotH - cumulativeH - segH;
                    cumulativeH += segH;
                    return (
                      <rect
                        key={cat}
                        x={barX}
                        y={y}
                        width={barW}
                        height={segH}
                        rx={4}
                        className={`${CATEGORY_BAR_COLORS[cat].fill} transition-opacity duration-150 ${
                          hoveredMonth !== null && !isHovered ? 'opacity-50' : 'opacity-95'
                        }`}
                      />
                    );
                  })}

                  {/* Month X label */}
                  <text
                    x={xCenter}
                    y={chartH - 10}
                    textAnchor="middle"
                    className={`font-mono-num fill-current text-[11px] ${
                      isHovered ? 'font-bold text-[var(--ink)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}

            {/* Smooth Persistence Trend Line */}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                style={{ stroke: 'var(--accent)' }}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pointer-events-none"
              />
            )}

            {/* Trend Line Nodes */}
            {linePoints.map((pt, i) => {
              const isHovered = hoveredMonth === i;
              return (
                <g key={pt.data.label} className="pointer-events-none">
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 6 : 4}
                    style={{ stroke: 'var(--accent)' }}
                    strokeWidth="2"
                    className="fill-white transition-all duration-150 dark:fill-[#1A2333]"
                  />
                  {isHovered && (
                    <text
                      x={pt.x}
                      y={Math.max(padT + 10, pt.y - 11)}
                      textAnchor="middle"
                      className="font-mono-num fill-current text-[10px] font-bold text-[var(--ink)]"
                    >
                      {pt.data.trendPct}%
                    </text>
                  )}
                </g>
              );
            })}

            {/* Unified edge-to-edge hit columns on top so hover never drops across line/dots/gaps */}
            {monthlySeries.map((m, i) => (
              <rect
                key={`hit-${m.label}`}
                x={padL + slotW * i}
                y={padT}
                width={slotW}
                height={plotH + padB}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredMonth(i)}
                onClick={() => setHoveredMonth((cur) => (cur === i ? null : i))}
              />
            ))}
          </svg>
        </div>

          {/* Legend */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-black/8 pt-3 text-[11px] text-[var(--muted)] dark:border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              {ANALYTICS_CATEGORIES.map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-sm ${CATEGORY_META[cat].dot}`} />
                  {CATEGORY_META[cat].label}
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
              <span className="inline-block h-0.5 w-4 rounded-full bg-[var(--accent)]" />
              Đường xu hướng kiên trì (%)
            </span>
          </div>
        </div>
      </section>

      {/* 5-Pillar Life Balance Radar — Liquid Glass Frame */}
      <section
        style={{
          background:
            'linear-gradient(135deg, var(--mesh-3), var(--accent-border), var(--mesh-1))',
        }}
        className="analytics-reveal relative overflow-hidden rounded-3xl p-[1px]"
      >
        <div className="liquid-glass relative flex flex-col justify-between overflow-hidden rounded-[calc(1.5rem-1px)] p-5 hover:transform-none sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-px left-1/4 h-[1.5px] w-1/2 bg-gradient-to-r from-transparent via-white/95 to-transparent dark:via-white/45"
          />
          <div
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(320px circle at 12% 88%, var(--mesh-3), transparent 70%), radial-gradient(320px circle at 90% 15%, var(--mesh-2), transparent 70%)',
            }}
            className="pointer-events-none absolute inset-0"
          />

          <div className="relative z-10 border-b border-black/8 pb-3 dark:border-white/10">
            <h2 className="font-display text-base font-bold sm:text-lg">Bánh xe cân bằng</h2>
          </div>

          <div className="relative z-10 mt-6 flex flex-col items-center gap-8 sm:flex-row sm:justify-around">
            <svg viewBox="0 0 340 324" className="h-72 w-72 shrink-0 sm:h-80 sm:w-80">
              {[0.33, 0.66, 1].map((scale) => {
                const pts = stats.categoryBalance
                  .map((_, i) => {
                    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                    return `${(radarCx + Math.cos(angle) * radarMaxR * scale).toFixed(1)},${(
                      radarCy +
                      Math.sin(angle) * radarMaxR * scale
                    ).toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={scale}
                    points={pts}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.1"
                    className="text-black/10 dark:text-white/14"
                  />
                );
              })}

              {radarAxes.map((a) => (
                <line
                  key={a.category}
                  x1={radarCx}
                  y1={radarCy}
                  x2={a.axisX}
                  y2={a.axisY}
                  stroke="currentColor"
                  strokeWidth="1.1"
                  className="text-black/10 dark:text-white/14"
                />
              ))}

              <polygon
                points={radarPolygon}
                style={{ fill: 'var(--accent)', fillOpacity: 0.24, stroke: 'var(--accent)' }}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {radarAxes.map((a) => (
                <circle
                  key={a.category}
                  cx={a.x}
                  cy={a.y}
                  r="5"
                  style={{ fill: 'var(--accent)' }}
                  className="stroke-white dark:stroke-[#1A2333]"
                  strokeWidth="2"
                />
              ))}

              {radarAxes.map((a) => (
                <text
                  key={a.category}
                  x={a.labelX}
                  y={a.labelY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="fill-current text-[12px] font-semibold text-[var(--ink)]/80"
                >
                  {CATEGORY_META[a.category].label}
                </text>
              ))}
            </svg>

            <div className="w-full max-w-xs space-y-2.5">
              {stats.categoryBalance.map((pt) => (
                <div
                  key={pt.category}
                  className="space-y-1.5 rounded-2xl border border-white/65 bg-white/42 px-3 py-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)] dark:border-white/10 dark:bg-white/[0.05] dark:shadow-none"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <CategoryIconOrb category={pt.category} />
                      <span className="font-semibold">{CATEGORY_META[pt.category].label}</span>
                    </div>
                    <span className="font-mono-num font-bold">{pt.score}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-black/8 dark:bg-white/10">
                    <div
                      style={{ width: `${Math.max(4, pt.score)}%` }}
                      className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

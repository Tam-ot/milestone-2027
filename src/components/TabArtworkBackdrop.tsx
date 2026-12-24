import type { NavTab } from '../types';

interface TabArtworkBackdropProps {
  tab: NavTab;
}

/**
 * Lightweight, zero-blur SVG decorative backdrops for inner tabs
 * (Goals, Kanban, Habits, Analytics). Rendered inside the fixed
 * viewport layer so scrolling stays locked at 60fps with 0 repaint cost.
 */
export function TabArtworkBackdrop({ tab }: TabArtworkBackdropProps) {
  if (tab === 'vision' || tab === 'calendar') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden lg:left-64"
    >
      {tab === 'goals' && <GoalsArtwork />}
      {tab === 'kanban' && <KanbanArtwork />}
      {tab === 'habits' && <HabitsArtwork />}
      {tab === 'focus' && <FocusArtwork />}
      {tab === 'analytics' && <AnalyticsArtwork />}
    </div>
  );
}

/** Mục tiêu & Quý: La bàn Bắc Đẩu, vòng quỹ đạo 4 Quý & nhánh nguyệt quế */
function GoalsArtwork() {
  return (
    <div className="relative h-full w-full" style={{ color: 'var(--art-primary)' }}>
      {/* Subtle celestial dot-grid texture */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.14] dark:opacity-[0.14]">
        <defs>
          <pattern id="pat-goals-dots" width="36" height="36" patternUnits="userSpaceOnUse">
            <circle cx="18" cy="18" r="1.15" fill="currentColor" />
            <circle cx="0" cy="0" r="0.6" fill="currentColor" opacity="0.45" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-goals-dots)" />
      </svg>

      {/* Top-right: Celestial Compass Rose & 4-Quarter Orbital Rings */}
      <svg
        viewBox="0 0 520 520"
        fill="none"
        className="absolute -top-24 -right-24 h-[430px] w-[430px] opacity-[0.22] sm:h-[520px] sm:w-[520px] dark:opacity-[0.24]"
      >
        <circle cx="310" cy="210" r="220" stroke="currentColor" strokeWidth="1" strokeDasharray="5 7" />
        <circle cx="310" cy="210" r="168" stroke="currentColor" strokeWidth="1.2" opacity="0.85" />
        <circle cx="310" cy="210" r="116" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 6" />
        <circle cx="310" cy="210" r="64" stroke="currentColor" strokeWidth="1.1" opacity="0.7" />

        {/* Compass crosshairs & 4-quarter cardinal ticks */}
        <line x1="60" y1="210" x2="500" y2="210" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 6" opacity="0.65" />
        <line x1="310" y1="0" x2="310" y2="455" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 6" opacity="0.65" />
        <line x1="154" y1="54" x2="466" y2="366" stroke="currentColor" strokeWidth="0.7" opacity="0.4" />
        <line x1="466" y1="54" x2="154" y2="366" stroke="currentColor" strokeWidth="0.7" opacity="0.4" />

        {/* 8-point North Star */}
        <path
          d="M310 156 L320 198 L364 210 L320 222 L310 264 L300 222 L256 210 L300 198 Z"
          stroke="currentColor"
          strokeWidth="1.4"
          fill="currentColor"
          fillOpacity="0.09"
        />
        <path
          d="M310 178 L315 204 L342 210 L315 216 L310 242 L305 216 L278 210 L305 204 Z"
          fill="currentColor"
          fillOpacity="0.22"
        />

        {/* Orbital quarter milestone nodes */}
        <circle cx="142" cy="210" r="5" fill="currentColor" fillOpacity="0.4" />
        <circle cx="310" cy="378" r="5" fill="currentColor" fillOpacity="0.4" />
        <circle cx="192" cy="328" r="3.5" fill="currentColor" fillOpacity="0.55" />
        <circle cx="228" cy="128" r="3" fill="currentColor" fillOpacity="0.55" />

        {/* Small 4-point sparkles */}
        <path d="M118 118 L121 127 L130 130 L121 133 L118 142 L115 133 L106 130 L115 127 Z" fill="currentColor" opacity="0.65" />
        <path d="M164 388 L166 394 L172 396 L166 398 L164 404 L162 398 L156 396 L162 394 Z" fill="currentColor" opacity="0.55" />
      </svg>

      {/* Bottom-left: Sweeping Laurel Sprigs & Rising Trajectory Arc */}
      <svg
        viewBox="0 0 460 360"
        fill="none"
        style={{ color: 'var(--art-secondary)' }}
        className="absolute -bottom-8 -left-10 h-[280px] w-[360px] opacity-[0.22] sm:h-[340px] sm:w-[440px] dark:opacity-[0.24]"
      >
        <path d="M-20 330 Q 120 260, 220 155 T 430 45" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 6" />
        <path d="M10 350 Q 145 280, 265 205 T 445 120" stroke="currentColor" strokeWidth="0.9" opacity="0.6" />

        {/* Botanical laurel branch curving up from bottom-left */}
        <path d="M24 344 C 54 276, 108 214, 186 168" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M62 288 C 44 268, 42 246, 60 236 C 72 252, 72 272, 62 288 Z" stroke="currentColor" strokeWidth="1.15" fill="currentColor" fillOpacity="0.08" />
        <path d="M78 268 C 98 258, 118 264, 122 280 C 102 286, 86 280, 78 268 Z" stroke="currentColor" strokeWidth="1.15" fill="currentColor" fillOpacity="0.08" />
        <path d="M106 234 C 92 212, 94 190, 112 184 C 122 200, 120 220, 106 234 Z" stroke="currentColor" strokeWidth="1.15" fill="currentColor" fillOpacity="0.08" />
        <path d="M126 214 C 148 206, 166 214, 168 230 C 148 234, 134 226, 126 214 Z" stroke="currentColor" strokeWidth="1.15" fill="currentColor" fillOpacity="0.08" />
        <path d="M158 186 C 148 166, 156 146, 174 146 C 180 162, 174 176, 158 186 Z" stroke="currentColor" strokeWidth="1.15" fill="currentColor" fillOpacity="0.08" />

        {/* Target rings & diamond accents */}
        <circle cx="316" cy="264" r="34" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" opacity="0.65" />
        <circle cx="316" cy="264" r="14" stroke="currentColor" strokeWidth="1" opacity="0.7" />
        <circle cx="316" cy="264" r="3.5" fill="currentColor" />
        <path d="M220 155 L224 162 L231 166 L224 170 L220 177 L216 170 L209 166 L216 162 Z" fill="currentColor" opacity="0.65" />
      </svg>
    </div>
  );
}

/** Kanban 2027: Bản vẽ kiến trúc drafting-grid, dòng chảy S-curve & khối hình học */
function KanbanArtwork() {
  return (
    <div className="relative h-full w-full" style={{ color: 'var(--art-primary)' }}>
      {/* Architectural drafting cross-grid pattern */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.14] dark:opacity-[0.13]">
        <defs>
          <pattern id="pat-kanban-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.45" />
            <path d="M 21 24 H 27 M 24 21 V 27" stroke="currentColor" strokeWidth="1" opacity="0.75" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-kanban-grid)" />
      </svg>

      {/* Flowing horizontal workflow ribbon across viewport */}
      <svg
        viewBox="0 0 1200 320"
        preserveAspectRatio="none"
        fill="none"
        style={{ color: 'var(--art-primary)' }}
        className="absolute top-[22%] left-0 h-[260px] w-full opacity-[0.16] dark:opacity-[0.2]"
      >
        <path
          d="M -40 220 C 180 80, 360 280, 600 150 C 840 20, 1000 220, 1240 90"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeDasharray="8 8"
        />
        <path
          d="M -40 252 C 200 116, 380 300, 620 182 C 860 64, 1020 250, 1240 124"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.6"
        />
        {/* Flow milestone nodes */}
        <circle cx="240" cy="176" r="5" fill="currentColor" />
        <circle cx="600" cy="150" r="6" fill="currentColor" />
        <circle cx="940" cy="144" r="5" fill="currentColor" />
      </svg>

      {/* Top-right: Geometric stacked card & isometric cube accents */}
      <svg
        viewBox="0 0 380 340"
        fill="none"
        style={{ color: 'var(--art-primary)' }}
        className="absolute -top-6 -right-8 h-[270px] w-[300px] opacity-[0.2] sm:h-[320px] sm:w-[360px] dark:opacity-[0.22]"
      >
        <rect x="130" y="34" width="150" height="96" rx="18" stroke="currentColor" strokeWidth="1.3" transform="rotate(6 205 82)" />
        <rect x="160" y="64" width="150" height="96" rx="18" stroke="currentColor" strokeWidth="1.1" strokeDasharray="5 5" transform="rotate(-4 235 112)" />
        {/* Isometric hexagon prism */}
        <g transform="translate(230 198)" stroke="currentColor" strokeWidth="1.2">
          <polygon points="48,0 92,25 92,75 48,100 4,75 4,25" fill="currentColor" fillOpacity="0.06" />
          <line x1="48" y1="0" x2="48" y2="50" />
          <line x1="48" y1="50" x2="92" y2="25" />
          <line x1="48" y1="50" x2="4" y2="25" />
          <line x1="48" y1="50" x2="48" y2="100" strokeDasharray="3 4" opacity="0.6" />
        </g>
        {/* Drafting chevrons */}
        <path d="M74 102 L86 114 L74 126 M92 102 L104 114 L92 126 M110 102 L122 114 L110 126" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
      </svg>

      {/* Bottom-left: Drafting brackets & staggered checklist motifs */}
      <svg
        viewBox="0 0 360 280"
        fill="none"
        style={{ color: 'var(--art-secondary)' }}
        className="absolute -bottom-6 -left-6 h-[220px] w-[280px] opacity-[0.18] sm:h-[260px] sm:w-[340px] dark:opacity-[0.22]"
      >
        <path d="M36 96 V 244 H 210" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M52 128 H 146 M52 154 H 188 M52 180 H 126 M52 206 H 164" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="3 6" />
        <rect x="210" y="136" width="84" height="58" rx="14" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.05" />
        <path d="M232 165 L242 175 L264 152" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="98" cy="72" r="22" stroke="currentColor" strokeWidth="1" strokeDasharray="4 5" opacity="0.7" />
      </svg>
    </div>
  );
}

/** Thói quen: Nhịp sóng hữu cơ, cành lá nảy mầm & vòng bình minh kỷ luật */
function HabitsArtwork() {
  return (
    <div className="relative h-full w-full" style={{ color: 'var(--art-primary)' }}>
      {/* Soft organic scalloped dot-wave texture */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.13] dark:opacity-[0.13]">
        <defs>
          <pattern id="pat-habits-waves" width="64" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 16 Q 16 4, 32 16 T 64 16" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
            <circle cx="32" cy="16" r="1.2" fill="currentColor" opacity="0.65" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-habits-waves)" />
      </svg>

      {/* Top-right: Botanical sprouting branch & blossom rings */}
      <svg
        viewBox="0 0 460 420"
        fill="none"
        className="absolute -top-10 -right-12 h-[340px] w-[380px] opacity-[0.24] sm:h-[420px] sm:w-[460px] dark:opacity-[0.25]"
      >
        {/* Main graceful botanical stem */}
        <path
          d="M440 20 C 370 86, 308 148, 224 226 C 186 262, 152 292, 118 330"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Leaves along stem */}
        <path d="M354 102 C 330 74, 300 72, 290 94 C 312 110, 336 112, 354 102 Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.09" />
        <path d="M332 124 C 362 122, 384 140, 378 164 C 350 160, 334 144, 332 124 Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.09" />
        <path d="M276 178 C 248 154, 218 158, 212 180 C 234 194, 258 192, 276 178 Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.09" />
        <path d="M254 198 C 284 198, 304 218, 296 240 C 268 236, 254 218, 254 198 Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.09" />
        <path d="M196 254 C 170 234, 146 240, 142 260 C 164 270, 182 268, 196 254 Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.09" />
        <path d="M172 276 C 198 278, 214 296, 206 316 C 182 310, 172 294, 172 276 Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity="0.09" />

        {/* Delicate 5-petal blossom & habit rhythm rings */}
        <g transform="translate(364 268)" stroke="currentColor" strokeWidth="1.1">
          <circle cx="0" cy="0" r="46" strokeDasharray="4 6" opacity="0.55" />
          <circle cx="0" cy="0" r="24" opacity="0.7" />
          <circle cx="0" cy="0" r="5" fill="currentColor" fillOpacity="0.45" />
        </g>

        {/* Sparkle buds */}
        <circle cx="118" cy="330" r="4" fill="currentColor" fillOpacity="0.5" />
        <path d="M138 148 L141 156 L149 159 L141 162 L138 170 L135 162 L127 159 L135 156 Z" fill="currentColor" opacity="0.6" />
      </svg>

      {/* Bottom-left: Sunrise concentric rhythm waves & streak dots */}
      <svg
        viewBox="0 0 520 320"
        fill="none"
        style={{ color: 'var(--art-secondary)' }}
        className="absolute -bottom-10 -left-12 h-[240px] w-[420px] opacity-[0.22] sm:h-[300px] sm:w-[500px] dark:opacity-[0.24]"
      >
        <circle cx="120" cy="310" r="90" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="120" cy="310" r="140" stroke="currentColor" strokeWidth="1.1" strokeDasharray="6 6" />
        <circle cx="120" cy="310" r="195" stroke="currentColor" strokeWidth="0.95" opacity="0.7" />
        <circle cx="120" cy="310" r="250" stroke="currentColor" strokeWidth="0.85" strokeDasharray="2 8" opacity="0.55" />

        {/* Rhythmic daily streak beads curving along the arc */}
        <circle cx="242" cy="242" r="4.5" fill="currentColor" fillOpacity="0.55" />
        <circle cx="272" cy="216" r="3.5" fill="currentColor" fillOpacity="0.45" />
        <circle cx="306" cy="196" r="5" fill="currentColor" fillOpacity="0.5" />
        <circle cx="344" cy="182" r="3" fill="currentColor" fillOpacity="0.4" />
        <circle cx="386" cy="176" r="4" fill="currentColor" fillOpacity="0.55" />

        {/* Flowing wave ribbon */}
        <path d="M 10 170 Q 115 110, 225 160 T 465 130" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
      </svg>
    </div>
  );
}

/** Tổng kết 2027: Thiên cầu Astrolabe, chòm sao & chân trời 2027 */
function AnalyticsArtwork() {
  return (
    <div className="relative h-full w-full" style={{ color: 'var(--art-primary)' }}>
      {/* Fine diagonal starlight diamond texture */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.12] dark:opacity-[0.14]">
        <defs>
          <pattern id="pat-analytics-stars" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M28 24 L29.5 27 L32.5 28.5 L29.5 30 L28 33 L26.5 30 L23.5 28.5 L26.5 27 Z" fill="currentColor" opacity="0.55" />
            <circle cx="8" cy="10" r="0.9" fill="currentColor" opacity="0.45" />
            <circle cx="48" cy="46" r="0.8" fill="currentColor" opacity="0.35" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-analytics-stars)" />
      </svg>

      {/* Top-right: Astronomical Astrolabe Arcs & Constellation Lines */}
      <svg
        viewBox="0 0 540 480"
        fill="none"
        className="absolute -top-20 -right-20 h-[380px] w-[420px] opacity-[0.22] sm:h-[470px] sm:w-[520px] dark:opacity-[0.24]"
      >
        <circle cx="350" cy="180" r="215" stroke="currentColor" strokeWidth="1.1" />
        <circle cx="350" cy="180" r="176" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 7" />
        <ellipse cx="350" cy="180" rx="235" ry="92" stroke="currentColor" strokeWidth="1" transform="rotate(-24 350 180)" opacity="0.75" />
        <ellipse cx="350" cy="180" rx="210" ry="74" stroke="currentColor" strokeWidth="0.85" strokeDasharray="5 6" transform="rotate(28 350 180)" opacity="0.6" />

        {/* Constellation chain */}
        <polyline
          points="86,124 152,96 208,144 274,116 336,162 412,132"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeDasharray="4 4"
          opacity="0.85"
        />
        <circle cx="86" cy="124" r="3.5" fill="currentColor" />
        <circle cx="152" cy="96" r="4.5" fill="currentColor" />
        <circle cx="208" cy="144" r="3" fill="currentColor" />
        <circle cx="274" cy="116" r="5" fill="currentColor" />
        <circle cx="336" cy="162" r="3.5" fill="currentColor" />
        <circle cx="412" cy="132" r="4" fill="currentColor" />

        {/* Crescent accent */}
        <path
          d="M174 282 A 26 26 0 1 0 206 314 A 20 20 0 1 1 174 282 Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="currentColor"
          fillOpacity="0.1"
        />
      </svg>

      {/* Bottom-left: Sweeping horizon rays & etched 2027 emblem */}
      <svg
        viewBox="0 0 500 320"
        fill="none"
        style={{ color: 'var(--art-secondary)' }}
        className="absolute -bottom-8 -left-8 h-[240px] w-[380px] opacity-[0.22] sm:h-[300px] sm:w-[480px] dark:opacity-[0.24]"
      >
        {/* Horizon arcs */}
        <path d="M -20 290 Q 190 175, 440 275" stroke="currentColor" strokeWidth="1.2" />
        <path d="M -20 312 Q 200 205, 470 298" stroke="currentColor" strokeWidth="0.95" strokeDasharray="5 7" opacity="0.7" />
        {/* Sunburst rays */}
        <line x1="110" y1="260" x2="62" y2="160" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
        <line x1="110" y1="260" x2="112" y2="138" stroke="currentColor" strokeWidth="1" opacity="0.65" />
        <line x1="110" y1="260" x2="166" y2="152" stroke="currentColor" strokeWidth="0.9" opacity="0.55" />
        <line x1="110" y1="260" x2="212" y2="184" stroke="currentColor" strokeWidth="0.85" opacity="0.45" />

        {/* Delicate outlined 2027 watermark */}
        <text
          x="36"
          y="292"
          fontSize="68"
          fontWeight="700"
          letterSpacing="6"
          stroke="currentColor"
          strokeWidth="1"
          fill="currentColor"
          fillOpacity="0.04"
          className="font-display"
        >
          2027
        </text>

        {/* Floating geometric diamonds */}
        <polygon points="318,162 328,176 318,190 308,176" stroke="currentColor" strokeWidth="1.1" fill="currentColor" fillOpacity="0.08" />
        <path d="M254 114 L257 123 L266 126 L257 129 L254 138 L251 129 L242 126 L251 123 Z" fill="currentColor" opacity="0.65" />
      </svg>
    </div>
  );
}

/** Time Focus: Vòng sóng tần số tĩnh tâm & đồng hồ cát thiền định */
function FocusArtwork() {
  return (
    <div className="relative h-full w-full" style={{ color: 'var(--art-primary)' }}>
      <svg className="absolute inset-0 h-full w-full opacity-[0.12] dark:opacity-[0.13]">
        <defs>
          <pattern id="pat-focus-ripples" width="60" height="60" patternUnits="userSpaceOnUse">
            <circle cx="30" cy="30" r="1.1" fill="currentColor" opacity="0.65" />
            <circle cx="30" cy="30" r="14" fill="none" stroke="currentColor" strokeWidth="0.55" opacity="0.35" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-focus-ripples)" />
      </svg>

      {/* Top-right: Concentric focus soundwaves */}
      <svg
        viewBox="0 0 480 440"
        fill="none"
        className="absolute -top-16 -right-16 h-[360px] w-[390px] opacity-[0.22] sm:h-[440px] sm:w-[480px] dark:opacity-[0.24]"
      >
        <circle cx="320" cy="180" r="210" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" />
        <circle cx="320" cy="180" r="158" stroke="currentColor" strokeWidth="1.2" opacity="0.8" />
        <circle cx="320" cy="180" r="108" stroke="currentColor" strokeWidth="0.95" strokeDasharray="6 6" />
        <circle cx="320" cy="180" r="56" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="320" cy="180" r="6" fill="currentColor" fillOpacity="0.45" />
        <path d="M54 180 Q 112 132, 170 180 T 286 180" stroke="currentColor" strokeWidth="1.3" opacity="0.65" />
      </svg>

      {/* Bottom-left: Minimalist hourglass & acoustic wave */}
      <svg
        viewBox="0 0 460 320"
        fill="none"
        style={{ color: 'var(--art-secondary)' }}
        className="absolute -bottom-8 -left-10 h-[240px] w-[360px] opacity-[0.22] sm:h-[300px] sm:w-[440px] dark:opacity-[0.24]"
      >
        <path d="M 10 230 Q 110 155, 220 225 T 430 195" stroke="currentColor" strokeWidth="1.3" />
        <path d="M 10 256 Q 115 190, 225 252 T 440 226" stroke="currentColor" strokeWidth="0.95" strokeDasharray="5 6" opacity="0.65" />
        <g transform="translate(88 122)" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          <line x1="0" y1="0" x2="72" y2="0" />
          <line x1="0" y1="112" x2="72" y2="112" />
          <path d="M10 0 C 10 38, 36 46, 36 56 C 36 66, 10 74, 10 112" />
          <path d="M62 0 C 62 38, 36 46, 36 56 C 36 66, 62 74, 62 112" />
        </g>
      </svg>
    </div>
  );
}

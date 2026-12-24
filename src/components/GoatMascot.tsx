import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Sparkles, X } from 'lucide-react';
import type { NavTab } from '../types';

export type MascotMood = 'wave' | 'happy' | 'excited' | 'dejected' | 'angry' | 'crying';

const MOOD_SPRITES: Record<MascotMood, string> = {
  wave: '/mascot/wave.png',
  happy: '/mascot/happy.png',
  excited: '/mascot/excited.png',
  dejected: '/mascot/dejected.png',
  angry: '/mascot/angry.png',
  crying: '/mascot/crying.png',
};

export interface MascotLine {
  text: string;
  mood: MascotMood;
}

export function getMascotWelcomeGreeting(
  userName: string,
  signedIn: boolean,
  now = new Date(),
): MascotLine {
  const hour = now.getHours();
  const displayName = signedIn && userName.trim() ? userName.trim() : 'bạn';

  if (hour >= 5 && hour < 11) {
    return {
      text: `Chào buổi sáng ${displayName}! Năng lượng đầu ngày tràn đầy nhé — cùng mình chinh phục 2027 nào!`,
      mood: 'wave',
    };
  }
  if (hour >= 11 && hour < 14) {
    return {
      text: `Chào buổi trưa ${displayName}! Nhớ nghỉ ngơi chút rồi mình lại tiếp tục hoàn thành mục tiêu nhé.`,
      mood: 'happy',
    };
  }
  if (hour >= 14 && hour < 18) {
    return {
      text: `Chào buổi chiều ${displayName}! Năm 2027 là năm của sự bứt phá — hôm nay mình làm việc nào trước đây?`,
      mood: 'wave',
    };
  }
  return {
    text: `Chào buổi tối ${displayName}! Dành vài phút nhìn lại hôm nay và chuẩn bị nhẹ nhàng cho ngày mai nhé.`,
    mood: 'happy',
  };
}

const TAB_LINES: Record<NavTab, MascotLine[]> = {
  vision: [
    {
      text: 'Nhìn bảng tầm nhìn 2027 mỗi ngày giúp não bộ luôn nhớ điều bạn thực sự muốn đó!',
      mood: 'excited',
    },
    {
      text: 'Năm Đinh Mùi 2027 rồi nè — cứ bước từng bước nhỏ nhưng đều đặn, mình luôn cổ vũ bạn!',
      mood: 'wave',
    },
  ],
  goals: [
    {
      text: 'Chia mục tiêu lớn theo từng quý Q1–Q4 sẽ dễ hoàn thành hơn gấp nhiều lần đấy!',
      mood: 'excited',
    },
    {
      text: 'Mỗi cột mốc nhỏ được tick xong đều xứng đáng được ăn mừng nha!',
      mood: 'happy',
    },
  ],
  kanban: [
    {
      text: 'Kéo 1–2 việc quan trọng nhất sang "Đang làm" để tập trung xử lý dứt điểm nhé!',
      mood: 'happy',
    },
    {
      text: 'Cảm giác kéo thẻ sang cột "Hoàn thành" đã lắm luôn — thử làm ngay một việc nhỏ đi!',
      mood: 'excited',
    },
  ],
  calendar: [
    {
      text: 'Ghi sẵn các ngày quan trọng của năm 2027 vào lịch để không bỏ lỡ cột mốc nào nhé.',
      mood: 'wave',
    },
    {
      text: 'Bốn mùa Xuân – Hạ – Thu – Đông 2027 đều đang chờ những dấu ấn tuyệt vời từ bạn!',
      mood: 'happy',
    },
  ],
  habits: [
    {
      text: 'Hôm nay bạn đã tick thói quen chưa? Đừng để chuỗi kỷ lục bị đứt nha!',
      mood: 'excited',
    },
    {
      text: 'Không cần hoàn hảo 100%, chỉ cần hôm nay đừng bỏ cuộc là bạn đã thắng rồi!',
      mood: 'happy',
    },
  ],
  focus: [
    {
      text: 'Chọn mốc 30p hay 45p, bật bản nhạc yêu thích và mình cùng tập trung sâu nhé!',
      mood: 'happy',
    },
    {
      text: 'Suỵt… vào chế độ tập trung nào! Xong phiên này nhớ thưởng cho bản thân một cái vươn vai nhé.',
      mood: 'wave',
    },
  ],
  analytics: [
    {
      text: 'Cùng nhìn lại biểu đồ kiên trì 2027 xem bạn đã đi xa đến đâu rồi nè!',
      mood: 'excited',
    },
    {
      text: 'Dù điểm số đang thấp hay cao, mọi hành trình lớn đều bắt đầu từ bước đầu tiên đó!',
      mood: 'dejected',
    },
  ],
};

const POKE_REACTIONS: MascotLine[] = [
  { text: 'Hì hì, nhột quá đi mất! Bạn đang cần thêm động lực đúng không?', mood: 'excited' },
  { text: 'Khoan đã, chọc mình hoài là mình giận thiệt đó nha!', mood: 'angry' },
  { text: 'Huhu đừng trêu mình nữa mà… quay lại làm kế hoạch 2027 đi nào!', mood: 'crying' },
  { text: 'Thôi không giận nữa, thương bạn lắm — cố lên nhé!', mood: 'happy' },
];

interface GoatMascotProps {
  userName: string;
  signedIn: boolean;
  activeTab: NavTab;
}

export function GoatMascot({ userName, signedIn, activeTab }: GoatMascotProps) {
  const [entered, setEntered] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [hopping, setHopping] = useState(false);
  const [line, setLine] = useState<MascotLine>(() =>
    getMascotWelcomeGreeting(userName, signedIn),
  );

  const lineIdxRef = useRef(0);
  const pokeCountRef = useRef(0);
  const lastPokeAtRef = useRef(0);
  const hopTimerRef = useRef<number | null>(null);
  const preloadedRef = useRef(false);

  const preloadExpressions = () => {
    if (preloadedRef.current) return;
    preloadedRef.current = true;
    (Object.values(MOOD_SPRITES) as string[]).forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  };

  // Smooth welcome pop-in right after the web app opens
  useEffect(() => {
    const enterId = window.setTimeout(() => setEntered(true), 220);
    const greetId = window.setTimeout(() => {
      setLine(getMascotWelcomeGreeting(userName, signedIn));
      setBubbleOpen(true);
    }, 520);

    return () => {
      window.clearTimeout(enterId);
      window.clearTimeout(greetId);
      if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
    };
    // Run initial welcome greeting once on app open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerHop = () => {
    setHopping(false);
    window.requestAnimationFrame(() => setHopping(true));
    if (hopTimerRef.current) window.clearTimeout(hopTimerRef.current);
    hopTimerRef.current = window.setTimeout(() => setHopping(false), 480);
  };

  const showNextGreeting = (fromMascotTap: boolean) => {
    preloadExpressions();
    triggerHop();
    setBubbleOpen(true);

    const now = Date.now();
    if (fromMascotTap) {
      if (now - lastPokeAtRef.current < 2600) {
        pokeCountRef.current += 1;
      } else {
        pokeCountRef.current = 1;
      }
      lastPokeAtRef.current = now;

      if (pokeCountRef.current >= 4) {
        const reaction =
          POKE_REACTIONS[(pokeCountRef.current - 4) % POKE_REACTIONS.length];
        setLine(reaction);
        return;
      }
    }

    const pool: MascotLine[] = [
      getMascotWelcomeGreeting(userName, signedIn),
      ...TAB_LINES[activeTab],
    ];
    lineIdxRef.current = (lineIdxRef.current + 1) % pool.length;
    setLine(pool[lineIdxRef.current]);
  };

  const handleCloseBubble = () => {
    setBubbleOpen(false);
    setLine((prev) => ({ ...prev, mood: 'wave' }));
  };

  const handleRestore = () => {
    setMinimized(false);
    triggerHop();
    setLine({
      text: `Mình quay lại rồi đây ${signedIn && userName.trim() ? userName.trim() : 'bạn'} ơi! Cần mình cổ vũ gì nào?`,
      mood: 'happy',
    });
    setBubbleOpen(true);
  };

  if (minimized) {
    return (
      <button
        type="button"
        onClick={handleRestore}
        aria-label="Mở linh vật dê 2027"
        title="Gọi linh vật dê 2027"
        className="touch-press fixed right-0 bottom-20 z-40 flex cursor-pointer items-center gap-1.5 rounded-l-2xl border border-r-0 border-[var(--accent-border)] bg-white/90 py-1.5 pr-2 pl-2.5 shadow-lg transition hover:pr-3 lg:bottom-6 dark:bg-[#1E293B]/92"
      >
        <img
          src={MOOD_SPRITES.happy}
          alt=""
          className="h-8 w-8 object-contain"
          draggable={false}
        />
      </button>
    );
  }

  return (
    <div
      className={`mascot-dock pointer-events-none fixed right-3 bottom-[76px] z-40 flex flex-col items-end lg:right-5 lg:bottom-5 ${
        entered ? 'is-ready' : ''
      }`}
    >
      {/* Interactive Speech Bubble */}
      <div
        role="status"
        aria-live="polite"
        className={`mascot-bubble pointer-events-auto relative mb-2 w-64 rounded-2xl border border-[var(--accent-border)] bg-white/94 px-3.5 py-3 text-left shadow-[0_18px_38px_-16px_rgba(15,23,42,0.25)] sm:w-72 dark:bg-[#1B263B]/95 dark:shadow-[0_20px_44px_-16px_rgba(0,0,0,0.65)] ${
          bubbleOpen ? 'is-open' : 'pointer-events-none'
        }`}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--accent-text)]">
            <Sparkles className="h-3 w-3" />
            Bé Mùi · 2027
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => showNextGreeting(false)}
              className="cursor-pointer rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-text)] transition hover:bg-[var(--accent-soft)]"
            >
              Nói tiếp
            </button>
            <button
              type="button"
              onClick={handleCloseBubble}
              aria-label="Đóng lời chào"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p className="text-[12.5px] leading-relaxed font-medium text-[var(--ink)]">
          {line.text}
        </p>

        {/* Speech bubble tail pointing to mascot */}
        <span
          aria-hidden="true"
          className="absolute right-8 -bottom-1.5 h-3 w-3 rotate-45 border-r border-b border-[var(--accent-border)] bg-white/94 dark:bg-[#1B263B]/95"
        />
      </div>

      {/* Mascot Character Button + Subtle Minimize Control */}
      <div className="group pointer-events-auto relative flex items-end">
        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label="Thu gọn linh vật vào cạnh phải"
          title="Thu gọn linh vật"
          className="mb-1 mr-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--border-hairline)] bg-white/85 text-[var(--muted)] opacity-75 shadow-sm transition sm:mb-2 sm:opacity-0 sm:group-hover:opacity-100 hover:border-[var(--accent-border)] hover:text-[var(--ink)] focus-visible:opacity-100 dark:bg-[#1E293B]/90"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => showNextGreeting(true)}
          onPointerEnter={preloadExpressions}
          onFocus={preloadExpressions}
          aria-label="Trò chuyện với linh vật Bé Mùi 2027"
          title="Nhấn để trò chuyện với Bé Mùi 2027"
          className={`mascot-char relative cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            hopping ? 'is-hop' : ''
          }`}
        >
          <img
            src={MOOD_SPRITES[line.mood]}
            alt="Linh vật dê 2027 Bé Mùi"
            draggable={false}
            className="h-16 w-16 object-contain drop-shadow-[0_10px_14px_rgba(15,23,42,0.2)] transition-transform duration-200 hover:scale-105 active:scale-95 sm:h-24 sm:w-24 lg:h-28 lg:w-28 dark:drop-shadow-[0_12px_18px_rgba(0,0,0,0.55)]"
          />
        </button>
      </div>
    </div>
  );
}

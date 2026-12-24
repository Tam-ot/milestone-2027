import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FOCUS_PRESET_MINUTES,
  FOCUS_TRACKS,
  FocusSoundEngine,
  formatTimerMmSs,
  getNextFocusTrackIndex,
  playCompletionChime,
  type FocusTrackId,
} from '../lib/focusAudio';

interface FocusViewProps {
  onNotify: (msg: string) => void;
}

function TrackArtwork({ id }: { id: FocusTrackId }) {
  if (id === 'alpha-study') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-as-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3B82F6" />
            <stop offset=".55" stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#312E81" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-as-bg)" />
        <path
          d="M14 44 C20 26, 30 22, 34 32 C38 42, 46 38, 52 20"
          fill="none"
          stroke="#FFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity=".9"
        />
        <circle cx="20" cy="18" r="2.2" fill="#E0E7FF" opacity=".8" />
        <circle cx="48" cy="44" r="3" fill="#DDD6FE" opacity=".65" />
      </svg>
    );
  }

  if (id === 'mua-trang') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-mt-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0F172A" />
            <stop offset=".52" stopColor="#0284C7" />
            <stop offset="1" stopColor="#34D399" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-mt-bg)" />
        <path
          d="M16 16 L12 28 M27 12 L23 26 M39 16 L35 28 M50 14 L46 26"
          stroke="#E0F2FE"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".85"
        />
        <ellipse cx="32" cy="46" rx="18" ry="5" fill="none" stroke="#FFF" strokeWidth="1.5" opacity=".7" />
        <ellipse cx="32" cy="46" rx="10" ry="2.6" fill="none" stroke="#FFF" strokeWidth="1.2" opacity=".9" />
      </svg>
    );
  }

  if (id === 'deep-focus') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-df-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1E1B4B" />
            <stop offset=".55" stopColor="#6366F1" />
            <stop offset="1" stopColor="#C084FC" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-df-bg)" />
        <circle cx="32" cy="32" r="20" fill="none" stroke="#FFF" strokeWidth="1.3" strokeDasharray="4 4" opacity=".55" />
        <circle cx="32" cy="32" r="11" fill="none" stroke="#FFF" strokeWidth="1.8" opacity=".85" />
        <circle cx="32" cy="32" r="3.5" fill="#FDE68A" />
        <circle cx="14" cy="14" r="1.2" fill="#FFF" opacity=".8" />
        <circle cx="51" cy="17" r="1" fill="#FFF" opacity=".7" />
      </svg>
    );
  }

  if (id === 'nhip-lam-viec') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-nlv-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FB923C" />
            <stop offset=".52" stopColor="#EC4899" />
            <stop offset="1" stopColor="#6D28D9" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-nlv-bg)" />
        <rect x="14" y="34" width="6" height="16" rx="3" fill="#FFF" opacity=".78" />
        <rect x="24" y="22" width="6" height="28" rx="3" fill="#FFF" opacity=".95" />
        <rect x="34" y="28" width="6" height="22" rx="3" fill="#FFF" opacity=".84" />
        <rect x="44" y="16" width="6" height="34" rx="3" fill="#FEF3C7" opacity=".95" />
      </svg>
    );
  }

  if (id === 'ethereal-resonance') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-er-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#14B8A6" />
            <stop offset=".5" stopColor="#6366F1" />
            <stop offset="1" stopColor="#4C1D95" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-er-bg)" />
        <path
          d="M32 10 L35.5 26.5 L52 30 L35.5 33.5 L32 50 L28.5 33.5 L12 30 L28.5 26.5 Z"
          fill="#FFF"
          opacity=".88"
        />
        <circle cx="48" cy="14" r="2" fill="#CCFBF1" opacity=".85" />
        <circle cx="16" cy="48" r="1.6" fill="#E0E7FF" opacity=".75" />
      </svg>
    );
  }

  if (id === 'gamma-40') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-sky-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5A3FC8" />
            <stop offset=".45" stopColor="#E9508A" />
            <stop offset=".85" stopColor="#FF9A5C" />
          </linearGradient>
          <linearGradient id="fa-sun-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF1B8" />
            <stop offset="1" stopColor="#FFB25E" />
          </linearGradient>
          <linearGradient id="fa-sea-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3B2A8F" />
            <stop offset="1" stopColor="#1D1550" />
          </linearGradient>
          <clipPath id="fa-cut-g">
            <rect x="0" y="0" width="64" height="27" />
            <rect x="0" y="29" width="64" height="2.6" />
            <rect x="0" y="33.4" width="64" height="2" />
            <rect x="0" y="37" width="64" height="1.4" />
          </clipPath>
        </defs>
        <rect width="64" height="64" fill="url(#fa-sky-g)" />
        <circle cx="10" cy="11" r=".9" fill="#FFF" opacity=".8" />
        <circle cx="50" cy="8" r=".7" fill="#FFF" opacity=".75" />
        <circle cx="32" cy="39" r="15" fill="url(#fa-sun-g)" clipPath="url(#fa-cut-g)" />
        <path d="M0 40h64v24H0Z" fill="url(#fa-sea-g)" />
        <path
          d="M18 44h28M22 47.5h20M26 51h12"
          stroke="#FFB774"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity=".8"
        />
      </svg>
    );
  }

  if (id === 'ambient-432') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-432-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#38BDF8" />
            <stop offset=".55" stopColor="#818CF8" />
            <stop offset="1" stopColor="#C084FC" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-432-bg)" />
        <circle cx="32" cy="32" r="22" fill="none" stroke="#FFF" strokeWidth="1.2" opacity=".35" />
        <circle cx="32" cy="32" r="14" fill="none" stroke="#FFF" strokeWidth="1.4" opacity=".6" />
        <circle cx="32" cy="32" r="6" fill="#FFF" opacity=".85" />
      </svg>
    );
  }

  if (id === 'alpha-10') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-alp-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#10B981" />
            <stop offset=".55" stopColor="#0EA5E9" />
            <stop offset="1" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-alp-bg)" />
        <path
          d="M0 32 Q 16 14, 32 32 T 64 32"
          fill="none"
          stroke="#FFF"
          strokeWidth="2.2"
          opacity=".85"
        />
        <path
          d="M0 40 Q 16 22, 32 40 T 64 40"
          fill="none"
          stroke="#FFF"
          strokeWidth="1.3"
          opacity=".48"
        />
        <path
          d="M0 24 Q 16 6, 32 24 T 64 24"
          fill="none"
          stroke="#FFF"
          strokeWidth="1.3"
          opacity=".48"
        />
      </svg>
    );
  }

  if (id === 'soft-rain') {
    return (
      <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fa-rain-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1E293B" />
            <stop offset=".55" stopColor="#3B5584" />
            <stop offset="1" stopColor="#60A5FA" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="url(#fa-rain-bg)" />
        <path
          d="M16 18 L11 30 M28 14 L23 28 M42 16 L37 30 M52 22 L47 34 M22 36 L17 48 M36 38 L31 50 M48 40 L43 52"
          stroke="#E0F2FE"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".75"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="block h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="fa-piano-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F59E0B" />
          <stop offset=".52" stopColor="#EC4899" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill="url(#fa-piano-bg)" />
      <rect x="12" y="28" width="40" height="24" rx="4" fill="#FFF" opacity=".88" />
      <rect x="19" y="28" width="5" height="14" rx="1.5" fill="#1E1B4B" />
      <rect x="29" y="28" width="5" height="14" rx="1.5" fill="#1E1B4B" />
      <rect x="39" y="28" width="5" height="14" rx="1.5" fill="#1E1B4B" />
      <circle cx="48" cy="14" r="5" fill="#FEF3C7" opacity=".85" />
    </svg>
  );
}

export function FocusView({ onNotify }: FocusViewProps) {
  // Countdown state
  const [selectedMinutes, setSelectedMinutes] = useState<number>(45);
  const [remainingSec, setRemainingSec] = useState<number>(45 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [completedMinutes, setCompletedMinutes] = useState(0);
  const [stopMusicOnEnd, setStopMusicOnEnd] = useState(true);
  const endTimestampRef = useRef<number | null>(null);

  // Real seekable AudioBuffer player state (Lucian #474)
  const engineRef = useRef<FocusSoundEngine | null>(null);
  const scrubRef = useRef<HTMLDivElement>(null);
  const dragTargetSecRef = useRef<number | null>(null);
  const [trackIndex, setTrackIndex] = useState(0);
  const [trackDuration, setTrackDuration] = useState(FOCUS_TRACKS[0].durationSec);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicPos, setMusicPos] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [muted, setMuted] = useState(false);

  const trackIndexRef = useRef(trackIndex);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const musicPlayingRef = useRef(musicPlaying);
  const pausedByTimerRef = useRef(false);
  trackIndexRef.current = trackIndex;
  volumeRef.current = volume;
  mutedRef.current = muted;
  musicPlayingRef.current = musicPlaying;

  const activeTrack = FOCUS_TRACKS[trackIndex];
  const musicTracks = FOCUS_TRACKS.map((track, idx) => ({ track, idx })).filter((x) =>
    Boolean(x.track.audioSrc),
  );
  const frequencyTracks = FOCUS_TRACKS.map((track, idx) => ({ track, idx })).filter(
    (x) => !x.track.audioSrc,
  );
  const totalSec = selectedMinutes * 60;
  const timerProgress = totalSec > 0 ? Math.max(0, Math.min(1, 1 - remainingSec / totalSec)) : 0;

  useEffect(() => {
    const engine = new FocusSoundEngine();
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Drift-free wall-clock countdown loop
  useEffect(() => {
    if (!timerRunning) return;
    endTimestampRef.current = Date.now() + remainingSec * 1000;

    const id = window.setInterval(() => {
      const target = endTimestampRef.current;
      if (!target) return;
      const nextSec = Math.max(0, Math.ceil((target - Date.now()) / 1000));
      setRemainingSec(nextSec);

      if (nextSec <= 0) {
        window.clearInterval(id);
        setTimerRunning(false);
        endTimestampRef.current = null;
        setCompletedSessions((s) => s + 1);
        setCompletedMinutes((m) => m + selectedMinutes);
        playCompletionChime();
        pausedByTimerRef.current = false;
        if (stopMusicOnEnd) {
          engineRef.current?.pause();
          setMusicPlaying(false);
        }
        onNotify(`Xuất sắc! Bạn đã hoàn thành phiên tập trung ${selectedMinutes} phút`);
      }
    }, 250);

    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRunning, selectedMinutes, stopMusicOnEnd]);

  // Sync progress UI directly from the hardware audio clock while playing
  useEffect(() => {
    if (!musicPlaying) return;
    let raf = 0;

    const tick = () => {
      const engine = engineRef.current;
      if (!engine || !engine.isPlaying()) return;
      if (!dragging) {
        const cur = engine.getCurrentTime();
        setMusicPos(cur);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [musicPlaying, dragging]);

  const handleTrackEnded = () => {
    const engine = engineRef.current;
    if (!engine) {
      setMusicPlaying(false);
      setMusicPos(0);
      return;
    }
    const nextIdx = getNextFocusTrackIndex(trackIndexRef.current);
    const nextTrack = FOCUS_TRACKS[nextIdx];
    trackIndexRef.current = nextIdx;
    setTrackIndex(nextIdx);
    setTrackDuration(nextTrack.durationSec);
    setMusicPos(0);
    engine.setVolume(mutedRef.current ? 0 : volumeRef.current);
    engine.play(nextTrack.id, 0, handleTrackEnded, setTrackDuration, () => {
      setMusicPlaying(false);
    });
    setMusicPlaying(true);
  };

  const pauseMusicForTimer = (allowAutoResume: boolean) => {
    if (!stopMusicOnEnd || !musicPlayingRef.current) return;
    const engine = engineRef.current;
    if (!engine) return;
    const pausedAt = engine.pause();
    setMusicPos(pausedAt);
    setMusicPlaying(false);
    pausedByTimerRef.current = allowAutoResume;
  };

  const selectPreset = (mins: number) => {
    setTimerRunning(false);
    endTimestampRef.current = null;
    pauseMusicForTimer(false);
    pausedByTimerRef.current = false;
    setSelectedMinutes(mins);
    setRemainingSec(mins * 60);
  };

  const toggleTimer = () => {
    if (timerRunning) {
      setTimerRunning(false);
      pauseMusicForTimer(true);
      return;
    }
    if (remainingSec <= 0) {
      setRemainingSec(selectedMinutes * 60);
    }
    setTimerRunning(true);
    if (pausedByTimerRef.current && !musicPlayingRef.current) {
      const engine = engineRef.current;
      if (engine) {
        const startAt = musicPos >= trackDuration - 0.5 ? 0 : musicPos;
        engine.setVolume(mutedRef.current ? 0 : volumeRef.current);
        engine.play(activeTrack.id, startAt, handleTrackEnded, setTrackDuration, () => {
          setMusicPlaying(false);
        });
        setMusicPos(startAt);
        setMusicPlaying(true);
      }
      pausedByTimerRef.current = false;
    }
  };

  const resetTimer = () => {
    setTimerRunning(false);
    endTimestampRef.current = null;
    pauseMusicForTimer(false);
    pausedByTimerRef.current = false;
    setRemainingSec(selectedMinutes * 60);
  };

  const toggleMusic = () => {
    const engine = engineRef.current;
    if (!engine) return;
    pausedByTimerRef.current = false;
    if (musicPlaying) {
      const pausedAt = engine.pause();
      setMusicPos(pausedAt);
      setMusicPlaying(false);
    } else {
      const startAt = musicPos >= trackDuration - 0.5 ? 0 : musicPos;
      engine.setVolume(muted ? 0 : volume);
      engine.play(activeTrack.id, startAt, handleTrackEnded, setTrackDuration, () => {
        setMusicPlaying(false);
      });
      setMusicPos(startAt);
      setMusicPlaying(true);
    }
  };

  const switchTrack = (nextIdx: number) => {
    const normalized = (nextIdx + FOCUS_TRACKS.length) % FOCUS_TRACKS.length;
    const nextTrack = FOCUS_TRACKS[normalized];
    trackIndexRef.current = normalized;
    setTrackIndex(normalized);
    setTrackDuration(nextTrack.durationSec);
    setMusicPos(0);
    const engine = engineRef.current;
    if (!engine) return;
    if (musicPlaying) {
      engine.setVolume(muted ? 0 : volume);
      engine.play(nextTrack.id, 0, handleTrackEnded, setTrackDuration, () => {
        setMusicPlaying(false);
      });
    } else {
      engine.setTrack(nextTrack.id);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    setMuted(nextVol === 0);
    engineRef.current?.setVolume(nextVol);
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    engineRef.current?.setVolume(nextMuted ? 0 : volume);
  };

  const calcSecondsFromClientX = (clientX: number): number => {
    const el = scrubRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * trackDuration;
  };

  const commitSeek = (targetSec: number) => {
    const clamped = Math.max(0, Math.min(trackDuration, targetSec));
    setMusicPos(clamped);
    engineRef.current?.seek(clamped);
  };

  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - timerProgress);
  const musicRatio = trackDuration > 0 ? Math.min(1, musicPos / trackDuration) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Time Focus</h1>
          <p className="text-xs text-[var(--muted)] sm:text-sm">
            Chọn mốc thời gian phù hợp và bật nhạc tần số không bản quyền để tập trung tối đa
          </p>
        </div>
        {completedSessions > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-text)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Hôm nay: {completedSessions} phiên · {completedMinutes} phút
          </span>
        )}
      </div>

      {/* Unified Countdown + Lucian #474 Music Player Liquid Glass Studio Card */}
      <section className="liquid-glass relative overflow-hidden rounded-3xl p-5 hover:transform-none sm:p-7">
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(320px circle at 12% 8%, var(--mesh-1), transparent 72%), radial-gradient(320px circle at 90% 92%, var(--mesh-2), transparent 72%)',
          }}
          className="pointer-events-none absolute inset-0 opacity-85"
        />

        <div className="relative z-10 flex flex-col items-center gap-6">
          {/* Duration Preset Pills: 5p · 15p · 30p · 45p · 60p */}
          <div
            role="radiogroup"
            aria-label="Chọn thời lượng tập trung"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            {FOCUS_PRESET_MINUTES.map((mins) => {
              const active = selectedMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectPreset(mins)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                          boxShadow: '0 8px 18px -8px var(--accent-shadow)',
                        }
                      : undefined
                  }
                  className={`touch-press min-w-[60px] cursor-pointer rounded-full px-4 py-2 font-mono-num text-xs font-bold transition sm:text-sm ${
                    active
                      ? ''
                      : 'border border-[var(--border-hairline)] bg-white/60 text-[var(--ink)] hover:border-[var(--accent-border)] dark:bg-white/[0.06]'
                  }`}
                >
                  {mins}p
                </button>
              );
            })}
          </div>

          {/* Circular Countdown Ring */}
          <div className="relative flex h-56 w-56 items-center justify-center sm:h-60 sm:w-60">
            <svg viewBox="0 0 256 256" className="h-full w-full -rotate-90">
              <circle
                cx="128"
                cy="128"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-black/8 dark:text-white/10"
              />
              <circle
                cx="128"
                cy="128"
                r={ringRadius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-text)]">
                <Sparkles className="h-3 w-3" />
                {timerRunning
                  ? 'Đang tập trung'
                  : remainingSec === 0
                    ? 'Hoàn thành!'
                    : `${selectedMinutes} phút sâu`}
              </span>
              <p className="font-mono-num mt-2 text-5xl font-extrabold tracking-tight text-[var(--ink)] sm:text-[54px]">
                {formatTimerMmSs(remainingSec)}
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {musicPlaying ? `Đang phát · ${activeTrack.badge}` : 'Không xao nhãng · Làm tới nơi'}
              </p>
            </div>
          </div>

          {/* Timer Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTimer}
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
                boxShadow: '0 12px 24px -10px var(--accent-shadow)',
              }}
              className="touch-press inline-flex cursor-pointer items-center gap-2 rounded-2xl px-7 py-3 text-sm font-bold transition hover:brightness-105"
            >
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timerRunning
                ? 'Tạm dừng'
                : remainingSec < totalSec && remainingSec > 0
                  ? 'Tiếp tục'
                  : 'Bắt đầu tập trung'}
            </button>

            <button
              type="button"
              onClick={resetTimer}
              aria-label="Đặt lại đồng hồ"
              title="Đặt lại đồng hồ"
              className="touch-press flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-white/65 text-[var(--muted)] hover:border-[var(--accent-border)] hover:text-[var(--ink)] dark:bg-white/[0.06]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {/* Embedded Lucian #474 Focus Music Player directly under Timer */}
          <div className="w-full space-y-4 border-t border-black/8 pt-5 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <Headphones className="h-4 w-4 text-[var(--accent-text)]" />
                <h2 className="font-display text-sm font-bold">
                  Nhạc không lời & Tần số tập trung
                </h2>
                <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-text)]">
                  0% bản quyền
                </span>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] font-medium text-[var(--muted)]">
                <input
                  type="checkbox"
                  checked={stopMusicOnEnd}
                  onChange={(e) => setStopMusicOnEnd(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                />
                Tự dừng nhạc khi dừng / hết giờ Focus
              </label>
            </div>

            <div className={`focus-pl py-1 ${musicPlaying ? 'is-play' : ''}`}>
              <i
                className="focus-pl-gl"
                aria-hidden="true"
                style={{
                  background: `radial-gradient(closest-side at 30% 40%, ${activeTrack.glowColors[0]}, transparent), radial-gradient(closest-side at 70% 45%, ${activeTrack.glowColors[1]}, transparent), radial-gradient(closest-side at 50% 75%, ${activeTrack.glowColors[2]}, transparent)`,
                }}
              />

              <div className="focus-pl-c" aria-label="Trình phát nhạc tập trung">
                <div className="flex items-center gap-3.5">
                  <div className="focus-pl-art">
                    <TrackArtwork id={activeTrack.id} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                      <span className="truncate">{activeTrack.title}</span>
                      <span className="focus-pl-eq" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                    </h3>
                    <p className="mt-0.5 truncate text-xs font-medium text-[var(--muted)]">
                      {activeTrack.artist}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => switchTrack(trackIndex - 1)}
                      aria-label="Bản nhạc trước"
                      className="touch-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleMusic}
                      aria-label={musicPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc'}
                      className="focus-pl-btn"
                    >
                      <span className="focus-pl-ic" aria-hidden="true">
                        <i />
                        <i />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => switchTrack(trackIndex + 1)}
                      aria-label="Bản nhạc tiếp theo"
                      className="touch-press flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)] dark:hover:bg-white/10"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Real Interactive Scrubber: click or drag anywhere to jump audio */}
                <div
                  ref={scrubRef}
                  role="slider"
                  tabIndex={0}
                  aria-label="Vị trí phát nhạc"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(trackDuration)}
                  aria-valuenow={Math.round(musicPos)}
                  style={{ '--p': musicRatio.toFixed(4) } as React.CSSProperties}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    setDragging(true);
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore
                    }
                    const nextSec = calcSecondsFromClientX(e.clientX);
                    dragTargetSecRef.current = nextSec;
                    setMusicPos(nextSec);
                  }}
                  onPointerMove={(e) => {
                    if (!dragging) return;
                    const nextSec = calcSecondsFromClientX(e.clientX);
                    dragTargetSecRef.current = nextSec;
                    setMusicPos(nextSec);
                  }}
                  onPointerUp={() => {
                    if (!dragging) return;
                    setDragging(false);
                    if (dragTargetSecRef.current !== null) {
                      commitSeek(dragTargetSecRef.current);
                      dragTargetSecRef.current = null;
                    }
                  }}
                  onPointerCancel={() => {
                    setDragging(false);
                    dragTargetSecRef.current = null;
                  }}
                  onLostPointerCapture={() => {
                    if (!dragging) return;
                    setDragging(false);
                    if (dragTargetSecRef.current !== null) {
                      commitSeek(dragTargetSecRef.current);
                      dragTargetSecRef.current = null;
                    }
                  }}
                  onKeyDown={(e) => {
                    const deltaMap: Record<string, number> = {
                      ArrowRight: 5,
                      ArrowUp: 5,
                      ArrowLeft: -5,
                      ArrowDown: -5,
                      PageUp: 30,
                      PageDown: -30,
                    };
                    if (e.key === 'Home') {
                      e.preventDefault();
                      commitSeek(0);
                    } else if (e.key === 'End') {
                      e.preventDefault();
                      commitSeek(trackDuration - 1);
                    } else if (e.key in deltaMap) {
                      e.preventDefault();
                      commitSeek(musicPos + deltaMap[e.key]);
                    }
                  }}
                  className={`focus-pl-sk ${dragging ? 'is-drag' : ''}`}
                >
                  <div className="focus-pl-tr">
                    <i className="focus-pl-fi" />
                  </div>
                  <i className="focus-pl-th" />
                </div>

                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="font-mono-num flex items-center gap-2 text-[11px] font-semibold text-[var(--muted)]">
                    <span>{formatTimerMmSs(musicPos)}</span>
                    <span className="opacity-50">/</span>
                    <span>-{formatTimerMmSs(Math.max(0, trackDuration - musicPos))}</span>
                  </div>

                  {/* Volume Control */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
                      className="cursor-pointer rounded-lg p-1 text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      {muted || volume === 0 ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      aria-label="Âm lượng nhạc tập trung"
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      className="h-1 w-20 cursor-pointer accent-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Track Selector Pills grouped into Music & Focus Frequencies */}
            <div className="space-y-3">
              {[
                { label: 'Nhạc không lời', items: musicTracks },
                { label: 'Tần số tập trung', items: frequencyTracks },
              ].map((group) => (
                <div key={group.label} className="space-y-1.5 text-center">
                  <p className="text-[10.5px] font-bold tracking-wider text-[var(--muted)] uppercase">
                    {group.label}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {group.items.map(({ track, idx }) => {
                      const selected = idx === trackIndex;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => switchTrack(idx)}
                          style={
                            selected
                              ? {
                                  borderColor: 'var(--accent)',
                                  backgroundColor: 'var(--accent-soft)',
                                  color: 'var(--accent-text)',
                                }
                              : undefined
                          }
                          className={`touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                            selected
                              ? ''
                              : 'border-[var(--border-hairline)] bg-white/55 text-[var(--muted)] hover:border-[var(--accent-border)] hover:text-[var(--ink)] dark:bg-white/[0.05]'
                          }`}
                        >
                          <span className="font-mono-num rounded bg-black/8 px-1.5 py-0.5 text-[10px] font-bold dark:bg-white/10">
                            {track.badge}
                          </span>
                          <span>{track.title}</span>
                        </button>
                      );
                    })}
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

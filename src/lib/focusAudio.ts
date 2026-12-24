export type FocusTrackId =
  | 'alpha-study'
  | 'mua-trang'
  | 'deep-focus'
  | 'nhip-lam-viec'
  | 'ethereal-resonance'
  | 'gamma-40'
  | 'ambient-432'
  | 'alpha-10'
  | 'soft-rain'
  | 'lofi-piano';

export interface FocusTrackMeta {
  id: FocusTrackId;
  title: string;
  artist: string;
  badge: string;
  durationSec: number;
  glowColors: [string, string, string];
  /** Static audio file path under /public; when omitted, track is synthesized via Web Audio */
  audioSrc?: string;
}

export const FOCUS_PRESET_MINUTES = [5, 15, 30, 45, 60] as const;

export const FOCUS_TRACKS: FocusTrackMeta[] = [
  {
    id: 'alpha-study',
    title: 'Alpha Study',
    artist: 'sailMiddle · Piano & Dây dịu',
    badge: 'Study',
    durationSec: 182,
    glowColors: ['#60A5FA', '#A78BFA', '#4F46E5'],
    audioSrc: '/audio/alpha-study.mp3',
  },
  {
    id: 'mua-trang',
    title: 'Mưa Trắng',
    artist: 'sailMiddle · Mưa nhẹ & Piano',
    badge: 'Mưa',
    durationSec: 128,
    glowColors: ['#38BDF8', '#34D399', '#1E3A8A'],
    audioSrc: '/audio/mua-trang.mp3',
  },
  {
    id: 'deep-focus',
    title: 'Deep Focus',
    artist: 'sailMiddle · Không gian sâu',
    badge: 'Deep',
    durationSec: 143,
    glowColors: ['#818CF8', '#C084FC', '#312E81'],
    audioSrc: '/audio/deep-focus.mp3',
  },
  {
    id: 'nhip-lam-viec',
    title: 'Nhịp Làm Việc',
    artist: 'sailMiddle · Lofi nhịp đều',
    badge: 'Flow',
    durationSec: 196,
    glowColors: ['#FB923C', '#F472B6', '#7C3AED'],
    audioSrc: '/audio/nhip-lam-viec.mp3',
  },
  {
    id: 'ethereal-resonance',
    title: 'Ethereal Resonance',
    artist: 'sailMiddle · Âm vang thư thái',
    badge: 'Calm',
    durationSec: 164,
    glowColors: ['#2DD4BF', '#818CF8', '#6D28D9'],
    audioSrc: '/audio/ethereal-resonance.mp3',
  },
  {
    id: 'gamma-40',
    title: '40 Hz Gamma Focus',
    artist: 'Sóng Gamma · Tập trung sâu',
    badge: '40 Hz',
    durationSec: 120,
    glowColors: ['#FF8A5B', '#F2508C', '#7B4DD8'],
  },
  {
    id: 'ambient-432',
    title: '432 Hz Warm Horizon',
    artist: 'Tần số 432 Hz · Không lời',
    badge: '432 Hz',
    durationSec: 120,
    glowColors: ['#56D8F5', '#A78BFA', '#3781F6'],
  },
  {
    id: 'alpha-10',
    title: 'Alpha 10 Hz Study',
    artist: 'Sóng Alpha · Học bài & Ghi nhớ',
    badge: '10 Hz',
    durationSec: 120,
    glowColors: ['#6AD48E', '#38BDF8', '#6366F1'],
  },
  {
    id: 'soft-rain',
    title: 'Midnight Soft Rain',
    artist: 'Mưa đêm & Brown Noise dịu',
    badge: 'Rain',
    durationSec: 120,
    glowColors: ['#60A5FA', '#818CF8', '#334155'],
  },
  {
    id: 'lofi-piano',
    title: 'Afterglow Piano Drift',
    artist: 'Piano không lời · Tối giản',
    badge: 'Piano',
    durationSec: 120,
    glowColors: ['#FBBF24', '#F472B6', '#8B5CF6'],
  },
];

export function formatTimerMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextFocusTrackIndex(currentIndex: number): number {
  return (currentIndex + 1 + FOCUS_TRACKS.length) % FOCUS_TRACKS.length;
}

const SYNTH_SAMPLE_RATE = 22050;
const TWO_PI = Math.PI * 2;

function getTrackMeta(trackId: FocusTrackId): FocusTrackMeta {
  return FOCUS_TRACKS.find((t) => t.id === trackId) ?? FOCUS_TRACKS[0];
}

function getTrackDuration(trackId: FocusTrackId): number {
  return getTrackMeta(trackId).durationSec;
}

/** Deterministic PRNG so rain noise is identical at the same timestamp on seek */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Helper to mix a warm decaying harmonic note into stereo PCM buffers */
function addPianoNote(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  startSec: number,
  durSec: number,
  freq: number,
  amp: number,
  pan = 0, // -1..1
) {
  const startIdx = Math.max(0, Math.floor(startSec * sr));
  const len = Math.floor(durSec * sr);
  const endIdx = Math.min(left.length, startIdx + len);
  const lGain = amp * (0.5 - pan * 0.25);
  const rGain = amp * (0.5 + pan * 0.25);
  const attackSamples = Math.max(1, Math.floor(0.025 * sr));

  for (let i = startIdx; i < endIdx; i++) {
    const local = i - startIdx;
    const t = local / sr;
    const env =
      local < attackSamples
        ? local / attackSamples
        : Math.exp(-t * (2.6 / Math.max(0.8, durSec * 0.65)));
    // Soft Rhodes-like harmonic mix (fundamental + gentle 2nd & 3rd)
    const sample =
      (Math.sin(TWO_PI * freq * t) +
        0.26 * Math.sin(TWO_PI * freq * 2 * t) * Math.exp(-t * 2.2) +
        0.07 * Math.sin(TWO_PI * freq * 3 * t) * Math.exp(-t * 4.0)) *
      env;
    left[i] += sample * lGain;
    right[i] += sample * rGain;
  }
}

/**
 * Synthesizes a complete, multi-section, seekable stereo AudioBuffer for a track.
 * Each 30-second section has distinct chord/melody/texture evolution so seeking
 * anywhere on the scrub bar immediately changes what you hear, and playback stops
 * cleanly at the exact track end.
 */
function renderTrackBuffer(ctx: AudioContext, trackId: FocusTrackId): AudioBuffer {
  const duration = getTrackDuration(trackId);
  const sr = SYNTH_SAMPLE_RATE;
  const totalSamples = duration * sr;
  const buffer = ctx.createBuffer(2, totalSamples, sr);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  if (trackId === 'gamma-40') {
    // 40 Hz binaural (200Hz L / 240Hz R) + 4 evolving 30s harmonic pad sections
    const roots = [130.81, 110.0, 174.61, 146.83]; // C3, A2, F3, D3
    const fifths = [196.0, 164.81, 261.63, 220.0];
    const shimmer = [329.63, 261.63, 392.0, 329.63];

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      const section = Math.min(3, Math.floor(t / 30));
      const secT = (t % 30) / 30;
      const crossEnv = Math.sin(Math.PI * Math.min(1, secT * 6)) * 0.15 + 0.85;
      const breath = 0.65 + 0.35 * Math.sin(TWO_PI * 0.14 * t);

      const biL = Math.sin(TWO_PI * 200 * t) * 0.19;
      const biR = Math.sin(TWO_PI * 240 * t) * 0.19;
      const pad =
        (Math.sin(TWO_PI * roots[section] * t) * 0.15 +
          Math.sin(TWO_PI * fifths[section] * t) * 0.11 +
          (section >= 1 && section <= 2
            ? Math.sin(TWO_PI * shimmer[section] * t) * 0.06 * breath
            : 0)) *
        crossEnv;

      left[i] = biL + pad;
      right[i] = biR + pad;
    }
    // Gentle crystalline pulse notes every 4s (denser in middle minute)
    const motif = [392.0, 440.0, 523.25, 493.88, 392.0, 329.63, 440.0, 523.25];
    for (let sec = 4; sec < duration - 6; sec += sec >= 30 && sec < 90 ? 3 : 5) {
      const freq = motif[Math.floor(sec / 3) % motif.length];
      addPianoNote(left, right, sr, sec, 2.8, freq, 0.14, Math.sin(sec) * 0.45);
    }
  } else if (trackId === 'ambient-432') {
    // 432 Hz tuned harmonic journey: 4 distinct tonal plateaus across 2 minutes
    const baseSeq = [216, 243, 288, 216]; // 432Hz harmonic ratios
    const upperSeq = [432, 486, 576, 324];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      const secIdx = Math.min(3, Math.floor(t / 30));
      const swell = 0.55 + 0.45 * Math.sin(TWO_PI * 0.08 * t);
      const b = baseSeq[secIdx];
      const u = upperSeq[secIdx];

      const l =
        Math.sin(TWO_PI * b * t) * 0.22 +
        Math.sin(TWO_PI * (b * 1.5) * t) * 0.13 * swell +
        Math.sin(TWO_PI * (u - 0.6) * t) * 0.09 * swell;
      const r =
        Math.sin(TWO_PI * (b + 0.4) * t) * 0.22 +
        Math.sin(TWO_PI * (b * 1.5 + 0.3) * t) * 0.13 * swell +
        Math.sin(TWO_PI * (u + 0.6) * t) * 0.09 * swell;
      left[i] = l;
      right[i] = r;
    }
    // Warm 432Hz bowl chimes spaced musically across sections
    const bowls = [432, 648, 540, 486, 648, 432];
    for (let s = 3; s < duration - 6; s += 6) {
      const f = bowls[Math.floor(s / 6) % bowls.length];
      addPianoNote(left, right, sr, s, 4.5, f, 0.16, ((s % 12) - 6) / 10);
    }
  } else if (trackId === 'alpha-10') {
    // 10 Hz Alpha binaural (220Hz L / 230Hz R) + 4-phase calm melodic arpeggio
    const bassSeq = [110.0, 146.83, 130.81, 110.0];
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      const section = Math.min(3, Math.floor(t / 30));
      const warmth = 0.7 + 0.3 * Math.sin(TWO_PI * 0.11 * t);
      const biL = Math.sin(TWO_PI * 220 * t) * 0.16;
      const biR = Math.sin(TWO_PI * 230 * t) * 0.16;
      const bass = Math.sin(TWO_PI * bassSeq[section] * t) * 0.14 * warmth;
      left[i] = biL + bass;
      right[i] = biR + bass;
    }
    const phrases: number[][] = [
      [329.63, 392.0, 440.0, 523.25], // Section 1: calm intro
      [440.0, 493.88, 523.25, 659.25, 587.33, 523.25], // Section 2: flowing study
      [523.25, 659.25, 783.99, 659.25, 587.33, 493.88], // Section 3: bright focus peak
      [440.0, 392.0, 329.63, 293.66, 261.63], // Section 4: calm settle
    ];
    let step = 0;
    for (let sec = 1.5; sec < duration - 5; sec += 1.6) {
      const section = Math.min(3, Math.floor(sec / 30));
      const notes = phrases[section];
      const freq = notes[step % notes.length];
      addPianoNote(left, right, sr, sec, 2.4, freq, 0.19, Math.sin(step * 0.7) * 0.5);
      step++;
    }
  } else if (trackId === 'soft-rain') {
    // Evolving 4-stage rainstorm (drizzle -> cozy steady -> rich rain -> soft calm outro)
    const randL = mulberry32(202701);
    const randR = mulberry32(202702);
    let bL = 0;
    let bR = 0;
    let lpL = 0;
    let lpR = 0;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sr;
      // Intensity curve: gentle start, richer mid-section, quiet ending
      const stormCurve =
        t < 25
          ? 0.55 + (t / 25) * 0.3
          : t < 85
            ? 0.85 + 0.15 * Math.sin(TWO_PI * 0.06 * t)
            : Math.max(0.45, 0.85 - ((t - 85) / 35) * 0.35);

      const wL = randL() * 2 - 1;
      const wR = randR() * 2 - 1;
      bL = (bL + 0.03 * wL) / 1.03;
      bR = (bR + 0.03 * wR) / 1.03;

      // Single-pole lowpass whose cutoff shifts subtly over time
      const alpha = 0.08 + 0.09 * stormCurve;
      lpL += alpha * (bL * 2.8 - lpL);
      lpR += alpha * (bR * 2.8 - lpR);

      // Warm distant night pad underneath rain
      const nightChord =
        (Math.sin(TWO_PI * 146.83 * t) * 0.05 + Math.sin(TWO_PI * 220.0 * t) * 0.035) *
        (0.5 + 0.5 * Math.sin(TWO_PI * 0.05 * t));

      left[i] = lpL * stormCurve * 0.65 + nightChord;
      right[i] = lpR * stormCurve * 0.65 + nightChord;
    }
  } else {
    // lofi-piano: composed 4-section Rhodes electric piano piece
    const sectionChords: number[][][] = [
      // 0:00-0:30 Intro (Cmaj7 - Am7)
      [
        [130.81, 196.0, 246.94, 329.63],
        [110.0, 164.81, 220.0, 261.63],
      ],
      // 0:30-1:00 Verse (Fmaj7 - G6 - Em7 - Am7)
      [
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 329.63],
        [164.81, 246.94, 293.66, 392.0],
        [110.0, 196.0, 246.94, 329.63],
      ],
      // 1:00-1:30 Bloom Chorus (Fmaj7 - G9 - Cmaj9 - Am9)
      [
        [174.61, 261.63, 329.63, 392.0],
        [196.0, 293.66, 349.23, 440.0],
        [130.81, 246.94, 293.66, 392.0],
        [110.0, 220.0, 246.94, 329.63],
      ],
      // 1:30-2:00 Calm Outro (Dm7 - G6 - Cmaj7)
      [
        [146.83, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0],
        [130.81, 196.0, 246.94, 329.63],
      ],
    ];

    const sectionMelodies: number[][] = [
      [523.25, 493.88, 392.0, 440.0, 329.63, 392.0],
      [523.25, 587.33, 659.25, 587.33, 493.88, 523.25, 440.0, 392.0],
      [659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 659.25, 523.25],
      [587.33, 523.25, 493.88, 392.0, 329.63, 261.63],
    ];

    let bar = 0;
    for (let sec = 0.2; sec < duration - 4.5; sec += 3.2) {
      const section = Math.min(3, Math.floor(sec / 30));
      const chords = sectionChords[section];
      const chord = chords[bar % chords.length];
      chord.forEach((f, idx) => {
        addPianoNote(left, right, sr, sec + idx * 0.08, 3.3, f, 0.16, (idx - 1.5) * 0.25);
      });

      const mel = sectionMelodies[section];
      const notesPerBar = section === 2 ? 3 : 2;
      for (let k = 0; k < notesPerBar; k++) {
        const noteTime = sec + 0.55 + k * (section === 2 ? 0.9 : 1.25);
        if (noteTime < duration - 3.5) {
          const mf = mel[(bar * 2 + k) % mel.length];
          addPianoNote(left, right, sr, noteTime, 2.0, mf, 0.22, k % 2 === 0 ? 0.3 : -0.3);
        }
      }
      bar++;
    }
  }

  // Smooth fade-in (0.5s) and fade-out (3.0s) + gentle soft-clip limiter
  const fadeInSamples = Math.floor(0.5 * sr);
  const fadeOutSamples = Math.floor(3.0 * sr);
  for (let i = 0; i < totalSamples; i++) {
    let env = 1;
    if (i < fadeInSamples) env = i / fadeInSamples;
    else if (i > totalSamples - fadeOutSamples) {
      env = Math.max(0, (totalSamples - i) / fadeOutSamples);
    }
    left[i] = Math.tanh(left[i] * env * 1.15) * 0.85;
    right[i] = Math.tanh(right[i] * env * 1.15) * 0.85;
  }

  return buffer;
}

/**
 * Unified seekable focus audio player supporting both static MP3 files (HTMLAudioElement)
 * and synthesized Web Audio frequency tracks (AudioBufferSourceNode).
 * Supports instant seeking, accurate progress, and clean stop at track end.
 */
export class FocusSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private cachedTrackId: FocusTrackId | null = null;
  private cachedBuffer: AudioBuffer | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private activeAudioSrc: string | null = null;
  private pendingSeek: number | null = null;
  private playToken = 0;

  private volume = 0.55;
  private playing = false;
  private startedAtCtxTime = 0;
  private pausedOffset = 0;
  private activeTrackId: FocusTrackId = FOCUS_TRACKS[0].id;
  private onEndedCb: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.65;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureAudioEl(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.audioEl) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = this.volume;
      this.audioEl = audio;
    }
    return this.audioEl;
  }

  private getOrBuildBuffer(ctx: AudioContext, trackId: FocusTrackId): AudioBuffer {
    if (this.cachedTrackId === trackId && this.cachedBuffer) {
      return this.cachedBuffer;
    }
    const buf = renderTrackBuffer(ctx, trackId);
    this.cachedTrackId = trackId;
    this.cachedBuffer = buf;
    return buf;
  }

  private stopAllSilently(): void {
    this.playToken++;
    this.pendingSeek = null;

    if (this.source) {
      const src = this.source;
      this.source = null;
      src.onended = null;
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    }

    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onloadedmetadata = null;
      try {
        this.audioEl.pause();
      } catch {
        // ignore
      }
    }
  }

  public setTrack(trackId: FocusTrackId): void {
    this.stopAllSilently();
    this.playing = false;
    this.activeTrackId = trackId;
    this.pausedOffset = 0;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.65, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
  }

  public getDuration(trackId: FocusTrackId = this.activeTrackId): number {
    const meta = getTrackMeta(trackId);
    if (
      meta.audioSrc &&
      this.audioEl &&
      this.activeAudioSrc === meta.audioSrc &&
      Number.isFinite(this.audioEl.duration) &&
      this.audioEl.duration > 0
    ) {
      return this.audioEl.duration;
    }
    return meta.durationSec;
  }

  public play(
    trackId: FocusTrackId,
    offsetSec = 0,
    onEnded?: () => void,
    onDuration?: (dur: number) => void,
    onError?: () => void,
  ): void {
    const meta = getTrackMeta(trackId);
    this.stopAllSilently();
    const token = this.playToken;
    this.activeTrackId = trackId;
    this.onEndedCb = onEnded ?? null;

    if (meta.audioSrc) {
      const audio = this.ensureAudioEl();
      if (!audio) return;

      audio.volume = this.volume;
      if (this.activeAudioSrc !== meta.audioSrc) {
        audio.src = meta.audioSrc;
        this.activeAudioSrc = meta.audioSrc;
        audio.load();
      }

      const initialDur = this.getDuration(trackId);
      const clampedOffset = Math.max(0, Math.min(Math.max(0, initialDur - 0.05), offsetSec));

      audio.onended = () => {
        if (this.playToken !== token) return;
        this.playing = false;
        this.pausedOffset = 0;
        this.pendingSeek = null;
        const cb = this.onEndedCb;
        this.onEndedCb = null;
        cb?.();
      };

      audio.onloadedmetadata = () => {
        if (this.playToken !== token) return;
        const realDur =
          Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : meta.durationSec;
        onDuration?.(realDur);
        if (this.pendingSeek !== null) {
          const target = Math.max(0, Math.min(Math.max(0, realDur - 0.05), this.pendingSeek));
          this.pendingSeek = null;
          try {
            audio.currentTime = target;
          } catch {
            // ignore seek before ready
          }
        }
      };

      if (audio.readyState >= 1) {
        const realDur =
          Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : meta.durationSec;
        onDuration?.(realDur);
        try {
          audio.currentTime = Math.max(0, Math.min(Math.max(0, realDur - 0.05), clampedOffset));
        } catch {
          // ignore
        }
        this.pendingSeek = null;
      } else {
        this.pendingSeek = clampedOffset;
      }

      this.pausedOffset = clampedOffset;
      this.playing = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (this.playToken !== token) return;
          this.playing = false;
          this.onEndedCb = null;
          onError?.();
        });
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const buffer = this.getOrBuildBuffer(ctx, trackId);
    onDuration?.(buffer.duration);
    const maxOffset = Math.max(0, buffer.duration - 0.05);
    const clampedOffset = Math.max(0, Math.min(maxOffset, offsetSec));

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = false;
    src.connect(this.masterGain);

    // Subtle 25ms fade-in prevents click/pop when starting or seeking mid-track
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.65), now + 0.035);

    src.onended = () => {
      if (this.playToken !== token || this.source !== src) return;
      this.source = null;
      this.playing = false;
      this.pausedOffset = 0;
      const cb = this.onEndedCb;
      this.onEndedCb = null;
      cb?.();
    };

    src.start(0, clampedOffset);
    this.source = src;
    this.startedAtCtxTime = ctx.currentTime - clampedOffset;
    this.pausedOffset = clampedOffset;
    this.playing = true;
  }

  public seek(offsetSec: number): void {
    const meta = getTrackMeta(this.activeTrackId);
    const dur = this.getDuration(this.activeTrackId);
    const clamped = Math.max(0, Math.min(dur, offsetSec));
    this.pausedOffset = clamped;

    if (this.playing) {
      if (clamped >= dur - 0.05) {
        this.stopAllSilently();
        this.playing = false;
        this.pausedOffset = 0;
        const cb = this.onEndedCb;
        this.onEndedCb = null;
        cb?.();
        return;
      }
      if (meta.audioSrc && this.audioEl && this.activeAudioSrc === meta.audioSrc) {
        if (this.audioEl.readyState >= 1) {
          this.audioEl.currentTime = clamped;
          this.pendingSeek = null;
        } else {
          this.pendingSeek = clamped;
        }
        return;
      }
      this.play(this.activeTrackId, clamped, this.onEndedCb ?? undefined);
    } else if (
      meta.audioSrc &&
      this.audioEl &&
      this.activeAudioSrc === meta.audioSrc &&
      this.audioEl.readyState >= 1
    ) {
      try {
        this.audioEl.currentTime = clamped;
      } catch {
        // ignore
      }
    }
  }

  public pause(): number {
    const current = this.getCurrentTime();
    this.stopAllSilently();
    this.playing = false;
    this.pausedOffset = current;
    return current;
  }

  public getCurrentTime(): number {
    const meta = getTrackMeta(this.activeTrackId);
    const dur = this.getDuration(this.activeTrackId);
    if (meta.audioSrc && this.audioEl && this.activeAudioSrc === meta.audioSrc) {
      if (this.pendingSeek !== null) return Math.max(0, Math.min(dur, this.pendingSeek));
      if (this.playing) return Math.max(0, Math.min(dur, this.audioEl.currentTime || 0));
      return Math.max(0, Math.min(dur, this.pausedOffset));
    }
    if (this.playing && this.ctx) {
      return Math.max(0, Math.min(dur, this.ctx.currentTime - this.startedAtCtxTime));
    }
    return Math.max(0, Math.min(dur, this.pausedOffset));
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public dispose(): void {
    this.stopAllSilently();
    this.playing = false;
    this.cachedBuffer = null;
    this.cachedTrackId = null;
    if (this.audioEl) {
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
      this.audioEl = null;
      this.activeAudioSrc = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

/** Gentle Tibetan singing-bowl chime played when a focus timer finishes */
export function playCompletionChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [528, 792, 1056];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.0001, now + i * 0.12);
      gain.gain.linearRampToValueAtTime(0.14 / (i + 1), now + i * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 2.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 2.2);
    });
    window.setTimeout(() => void ctx.close(), 2600);
  } catch {
    // Audio playback blocked before interaction — safe to ignore
  }
}

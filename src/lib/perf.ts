import type { HandwritingFontId } from '../types';

const FONT_STYLESHEET_URLS: Record<HandwritingFontId, string> = {
  playwrite: 'https://fonts.googleapis.com/css2?family=Playwrite+VN:wght@300..400&display=swap',
  dancing: 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@500;600&display=swap',
  charm: 'https://fonts.googleapis.com/css2?family=Charm:wght@400;700&display=swap',
  patrick: 'https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap',
  mali: 'https://fonts.googleapis.com/css2?family=Mali:wght@400;500&display=swap',
};

const loadedFonts = new Set<HandwritingFontId>();

export function ensureHandwritingFontLoaded(fontId: HandwritingFontId): void {
  if (typeof document === 'undefined' || loadedFonts.has(fontId)) return;
  loadedFonts.add(fontId);

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = FONT_STYLESHEET_URLS[fontId];
  document.head.appendChild(link);
}

const ambientCache = new Map<string, string>();

/**
 * Downscales an image once onto a tiny 24x14 canvas so CSS background stretching
 * produces a smooth 100px-equivalent ambient glow at zero per-frame GPU blur cost.
 */
export function buildAmbientTexture(src: string): Promise<string | null> {
  const cached = ambientCache.get(src);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 14;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL('image/jpeg', 0.72);
        ambientCache.set(src, url);
        resolve(url);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

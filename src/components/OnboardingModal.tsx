import { useState } from 'react';
import { Check, FolderInput, Sparkles, Wand2 } from 'lucide-react';
import type { ColorPaletteId, Quarter, UserAccount } from '../types';
import { COLOR_PALETTE_LIST } from '../lib/themes';

interface OnboardingModalProps {
  account: UserAccount;
  initialNorthStar: string;
  initialPalette: ColorPaletteId;
  initialQuarterThemes: Record<Quarter, string>;
  canImportPreviousLocal: boolean;
  onPreviewPalette: (palette: ColorPaletteId) => void;
  onCompleteBlank: (setup: {
    northStar: string;
    palette: ColorPaletteId;
    quarterThemes: Record<Quarter, string>;
  }) => void;
  onCompleteWithSample: (setup: {
    northStar: string;
    palette: ColorPaletteId;
    quarterThemes: Record<Quarter, string>;
  }) => void;
  onImportPreviousLocal: () => void;
}

const QUARTERS: Quarter[] = ['Q1', 'Q2', 'Q3', 'Q4'];

export function OnboardingModal({
  account,
  initialNorthStar,
  initialPalette,
  initialQuarterThemes,
  canImportPreviousLocal,
  onPreviewPalette,
  onCompleteBlank,
  onCompleteWithSample,
  onImportPreviousLocal,
}: OnboardingModalProps) {
  const [northStar, setNorthStar] = useState(initialNorthStar);
  const [palette, setPalette] = useState<ColorPaletteId>(initialPalette);
  const [quarterThemes, setQuarterThemes] =
    useState<Record<Quarter, string>>(initialQuarterThemes);

  const buildPayload = () => ({
    northStar: northStar.trim() || `Hành trình bứt phá 2027 của ${account.name}`,
    palette,
    quarterThemes: {
      Q1: quarterThemes.Q1.trim() || 'Khởi động & Nền tảng',
      Q2: quarterThemes.Q2.trim() || 'Tăng tốc & Thực thi',
      Q3: quarterThemes.Q3.trim() || 'Tối ưu & Mở rộng',
      Q4: quarterThemes.Q4.trim() || 'Về đích & Tổng kết',
    },
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Thiết lập không gian 2027 cho tài khoản mới"
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="bento-card relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(280px circle at 10% 0%, var(--mesh-1), transparent 70%), radial-gradient(280px circle at 92% 8%, var(--mesh-2), transparent 70%)',
          }}
          className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-90"
        />

        <div className="relative z-10 space-y-5">
          {/* Welcome Header */}
          <div className="flex items-center gap-3.5">
            {account.avatar ? (
              <img
                src={account.avatar}
                alt={account.name}
                referrerPolicy="no-referrer"
                className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--canvas)]"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)]">
                <Sparkles className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--accent-text)]">
                Tài khoản mới · Plan for 2027
              </span>
              <h2 className="font-display mt-0.5 truncate text-lg font-extrabold sm:text-xl">
                Chào mừng {account.name}!
              </h2>
              <p className="truncate text-xs text-[var(--muted)]">
                Thiết lập nhanh không gian riêng cho tài khoản {account.email}
              </p>
            </div>
          </div>

          {/* 1. North Star */}
          <label className="block space-y-1.5 text-xs font-semibold text-[var(--muted)]">
            <span>1. Mục tiêu Bắc Đẩu (North Star 2027)</span>
            <input
              value={northStar}
              onChange={(e) => setNorthStar(e.target.value)}
              placeholder="Ví dụ: Tập trung sâu · Tự do tài chính & sức khỏe bền bỉ"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>

          {/* 2. Theme Palette */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[var(--muted)]">
              2. Chọn chủ đề màu yêu thích
            </p>
            <div className="grid grid-cols-5 gap-2">
              {COLOR_PALETTE_LIST.map((item) => {
                const selected = item.id === palette;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPalette(item.id);
                      onPreviewPalette(item.id);
                    }}
                    className="touch-press group flex cursor-pointer flex-col items-center gap-1"
                  >
                    <span
                      style={{ background: item.previewGradient }}
                      className={`relative flex h-10 w-full items-center justify-center rounded-xl ring-1 ring-inset ring-black/10 transition dark:ring-white/20 ${
                        selected
                          ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--canvas)]'
                          : 'opacity-85 group-hover:opacity-100'
                      }`}
                    >
                      {selected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </span>
                    <span
                      className={`w-full truncate text-center text-[10px] font-semibold ${
                        selected ? 'text-[var(--accent-text)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Quarter Themes */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[var(--muted)]">
              3. Chủ đề 4 Quý 2027 (có thể đổi bất cứ lúc nào)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {QUARTERS.map((q) => (
                <div
                  key={q}
                  className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1.5"
                >
                  <span className="font-mono-num shrink-0 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--accent-text)]">
                    {q}
                  </span>
                  <input
                    value={quarterThemes[q]}
                    onChange={(e) =>
                      setQuarterThemes((prev) => ({ ...prev, [q]: e.target.value }))
                    }
                    className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[var(--ink)] focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => onCompleteBlank(buildPayload())}
              className="touch-press flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-bold text-[var(--accent-ink)] shadow-sm hover:bg-[var(--accent-hover)]"
            >
              <Sparkles className="h-4 w-4" />
              Bắt đầu với không gian trống (tự thiết lập)
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onCompleteWithSample(buildPayload())}
                className="touch-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent-border)]"
              >
                <Wand2 className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                Dùng dữ liệu mẫu tham khảo
              </button>

              {canImportPreviousLocal && (
                <button
                  type="button"
                  onClick={onImportPreviousLocal}
                  className="touch-press flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)]"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                  Mang dữ liệu nháp hiện tại vào
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

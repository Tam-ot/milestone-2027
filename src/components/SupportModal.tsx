import { useEffect } from 'react';
import { Download, Heart, Sparkles, X } from 'lucide-react';

interface SupportModalProps {
  onClose: () => void;
}

export function SupportModal({ onClose }: SupportModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ủng hộ duy trì và phát triển Milestone 2027"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bento-card relative max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6"
      >
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(240px circle at 15% 0%, var(--mesh-1), transparent 70%), radial-gradient(240px circle at 90% 10%, var(--mesh-2), transparent 70%)',
          }}
          className="pointer-events-none absolute inset-x-0 top-0 h-36 opacity-85"
        />

        <div className="relative z-10 space-y-4 text-center">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/12 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
              <Heart className="h-3 w-3 fill-current" />
              Tiếp sức cho Milestone
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="touch-press cursor-pointer rounded-xl p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5 px-1">
            <h2 className="font-display text-lg font-extrabold text-[var(--ink)]">
              Mời Milestone một ly cà phê
            </h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Nếu bạn thấy <strong className="text-[var(--ink)]">Milestone</strong> hữu dụng và
              thương dự án nhỏ này, bạn có thể ủng hộ chi phí duy trì máy chủ và tiếp động lực để
              cập nhật thêm nhiều tính năng mới cho năm 2027 tại đây nha!
            </p>
          </div>

          {/* Pure white card ensures banking apps scan VietQR cleanly in both Light & Dark mode */}
          <div className="mx-auto w-fit rounded-2xl border border-black/10 bg-white p-3 shadow-md">
            <img
              src="/donate-qr.jpg"
              alt="Mã VietQR ủng hộ Milestone — Võ Thành Tâm"
              className="mx-auto max-h-[280px] w-auto rounded-xl object-contain"
            />
          </div>

          <div className="flex items-center justify-center gap-2">
            <a
              href="/donate-qr.jpg"
              download="Milestone-2027-VietQR.jpg"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
                boxShadow: '0 8px 18px -8px var(--accent-shadow)',
              }}
              className="touch-press inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition hover:brightness-105"
            >
              <Download className="h-3.5 w-3.5" />
              Lưu ảnh QR về máy
            </a>
            <button
              type="button"
              onClick={onClose}
              className="touch-press cursor-pointer rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent-border)]"
            >
              Đóng
            </button>
          </div>

          <p className="inline-flex items-center justify-center gap-1 text-[11px] text-[var(--muted)]">
            <Sparkles className="h-3 w-3 text-amber-500" />
            Cảm ơn bạn rất nhiều vì đã đồng hành cùng Milestone 2027!
          </p>
        </div>
      </div>
    </div>
  );
}

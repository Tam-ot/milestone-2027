import { Suspense, lazy, useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  HelpCircle,
  ImagePlus,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import type { ColorPaletteId, UserAccount } from '../types';
import { COLOR_PALETTE_LIST } from '../lib/themes';
import {
  APP_BRAND_NAME,
  revokeGoogleAccessToken,
  type GoogleUserProfile,
} from '../lib/googleAuth';
const AuthModal = lazy(() =>
  import('./AuthModal').then((m) => ({ default: m.AuthModal })),
);

interface AccountMenuProps {
  account: UserAccount;
  theme: 'light' | 'dark';
  palette: ColorPaletteId;
  statsSummary: string;
  hasLegacyBackup: boolean;
  align?: 'left' | 'right';
  onUpdateAccount: (next: UserAccount) => void;
  onGoogleSignIn: (profile: GoogleUserProfile, mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
  onDeleteAccount: () => void | Promise<void>;
  onRestoreLegacyBackup: () => void;
  onToggleTheme: () => void;
  onSelectPalette: (palette: ColorPaletteId) => void;
  onExport: () => void;
  onImport: () => void;
  onReset: () => void;
  onNotify: (msg: string) => void;
}

type ModalKind = 'profile' | 'settings' | 'help' | 'auth-signin' | 'auth-signup' | null;

function DefaultLucianAvatar({ guest }: { guest?: boolean }) {
  if (guest) {
    return (
      <svg viewBox="0 0 46 46" aria-hidden="true" className="block h-full w-full">
        <rect width="46" height="46" fill="#E5E7EB" />
        <circle cx="23" cy="18.5" r="7.5" fill="#9CA3AF" />
        <path d="M9 46c1.5-8 7-12 14-12s12.5 4 14 12z" fill="#9CA3AF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 46 46" aria-hidden="true" className="block h-full w-full">
      <path d="M7 46c1.6-8.6 7.6-13 16-13s14.4 4.4 16 13z" fill="var(--accent)" />
      <path d="M19.6 29h6.8v5.4a3.4 3.4 0 0 1-6.8 0z" fill="#E9B08C" />
      <circle cx="23" cy="21" r="9" fill="#F6C6A4" />
      <path
        d="M13.6 21.6c-.8-7 3.6-11.6 9.6-11.6s10.2 4.4 9.4 11c-3-.6-5.8-2.6-7.4-5.2-2.6 3.2-7 5.2-11.6 5.8z"
        fill="#2B2238"
      />
      <circle cx="19.6" cy="22.6" r="1" fill="#2B2238" />
      <circle cx="26.4" cy="22.6" r="1" fill="#2B2238" />
      <path
        d="M20.8 25.8c1.3 1 3.1 1 4.4 0"
        fill="none"
        stroke="#2B2238"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="17.4" cy="25" r="1.4" fill="#F49B8A" opacity=".55" />
      <circle cx="28.6" cy="25" r="1.4" fill="#F49B8A" opacity=".55" />
    </svg>
  );
}

function cropAvatarSquare(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File ảnh không hợp lệ'));
      img.onload = () => {
        const size = 160;
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Không hỗ trợ xử lý ảnh'));
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  });
}

export function AccountMenu({
  account,
  theme,
  palette,
  statsSummary,
  hasLegacyBackup,
  align = 'right',
  onUpdateAccount,
  onGoogleSignIn,
  onSignOut,
  onDeleteAccount,
  onRestoreLegacyBackup,
  onToggleTheme,
  onSelectPalette,
  onExport,
  onImport,
  onReset,
  onNotify,
}: AccountMenuProps) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const avatarBtnRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const googleTokenRef = useRef<string | null>(null);

  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState<ModalKind>(null);
  const [draft, setDraft] = useState<UserAccount>(account);

  const openMenu = (focusIdx?: number) => {
    setOpen(true);
    if (focusIdx !== undefined) {
      window.requestAnimationFrame(() => {
        const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
        if (items.length === 0) return;
        const target = items[(focusIdx + items.length) % items.length];
        target?.focus({ preventScroll: true });
      });
    }
  };

  const closeMenu = (focusBack = false) => {
    setOpen(false);
    if (focusBack) avatarBtnRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (open && rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [open]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  const handleAvatarKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      openMenu(e.key === 'ArrowDown' ? 0 : -1);
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation();
      closeMenu();
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    const items = itemRefs.current.filter((el): el is HTMLButtonElement => el !== null);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(i + 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
    } else if (e.key === 'Tab') {
      closeMenu();
    }
  };

  const openProfileModal = () => {
    setDraft(account);
    setModal('profile');
    closeMenu();
  };

  const handleSignOutOrIn = () => {
    closeMenu();
    if (account.signedIn) {
      revokeGoogleAccessToken(googleTokenRef.current);
      googleTokenRef.current = null;
      onSignOut();
    } else {
      setModal('auth-signin');
    }
  };

  const handleGoogleSuccess = (profile: GoogleUserProfile, mode: 'signin' | 'signup') => {
    googleTokenRef.current = profile.accessToken;
    setModal(null);
    onGoogleSignIn(profile, mode);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await cropAvatarSquare(file);
      setDraft((prev) => ({ ...prev, avatar: dataUrl }));
    } catch {
      onNotify('Không thể tải ảnh đại diện, vui lòng chọn ảnh khác');
    }
  };

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = draft.name.trim() || 'Tâm';
    const cleanedEmail = draft.email.trim() || 'tam@planfor2027.app';
    onUpdateAccount({
      ...account,
      name: cleanedName,
      email: cleanedEmail,
      bio: draft.bio.trim(),
      avatar: draft.avatar,
      signedIn: true,
    });
    setModal(null);
    onNotify('Đã cập nhật hồ sơ tài khoản');
  };

  return (
    <>
      <div ref={rootRef} className={`acct ${align === 'left' ? 'is-left' : ''} ${open ? 'is-open' : ''}`}>
        <button
          ref={avatarBtnRef}
          type="button"
          className="acct-av"
          aria-label="Mở menu tài khoản"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => (open ? closeMenu() : openMenu())}
          onKeyDown={handleAvatarKeyDown}
        >
          {account.signedIn && account.avatar ? (
            <img
              src={account.avatar}
              alt={account.name}
              referrerPolicy="no-referrer"
              className="block h-full w-full object-cover"
            />
          ) : (
            <DefaultLucianAvatar guest={!account.signedIn} />
          )}
        </button>

        <span
          className={`acct-dot ${account.signedIn ? '' : 'is-offline'}`}
          aria-hidden="true"
        />

        <div
          id={menuId}
          role="menu"
          aria-label="Menu tài khoản"
          aria-hidden={!open}
          onKeyDown={handleMenuKeyDown}
          className="acct-m"
        >
          <div className="acct-hd" style={{ '--i': 0 } as React.CSSProperties}>
            <div className="flex items-center gap-1.5">
              <b className="truncate">{account.signedIn ? account.name : 'Chế độ khách'}</b>
              {account.signedIn && account.provider === 'google' && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-2.5 w-2.5" />
                  Google
                </span>
              )}
            </div>
            <span className="truncate">
              {account.signedIn ? account.email : `Đăng nhập vào ${APP_BRAND_NAME}`}
            </span>
            <span className="mt-0.5 truncate text-[10.5px] font-medium text-[var(--accent-text)]">
              {statsSummary}
            </span>
          </div>

          <button
            ref={(el) => {
              itemRefs.current[0] = el;
            }}
            type="button"
            role="menuitem"
            tabIndex={open ? 0 : -1}
            style={{ '--i': 1 } as React.CSSProperties}
            onClick={() => {
              setModal(account.signedIn && account.provider === 'google' ? 'auth-signin' : 'auth-signup');
              closeMenu();
            }}
            className="acct-it"
          >
            <ShieldCheck aria-hidden="true" />
            <span>
              {account.signedIn && account.provider === 'google'
                ? 'Đổi tài khoản Google'
                : 'Đăng nhập / Đăng ký Google'}
            </span>
          </button>

          <button
            ref={(el) => {
              itemRefs.current[1] = el;
            }}
            type="button"
            role="menuitem"
            tabIndex={open ? 0 : -1}
            style={{ '--i': 2 } as React.CSSProperties}
            onClick={openProfileModal}
            className="acct-it"
          >
            <User aria-hidden="true" />
            <span>Hồ sơ cá nhân</span>
          </button>

          <button
            ref={(el) => {
              itemRefs.current[2] = el;
            }}
            type="button"
            role="menuitem"
            tabIndex={open ? 0 : -1}
            style={{ '--i': 3 } as React.CSSProperties}
            onClick={() => {
              setModal('settings');
              closeMenu();
            }}
            className="acct-it"
          >
            <Settings aria-hidden="true" />
            <span>Cài đặt</span>
          </button>

          <button
            ref={(el) => {
              itemRefs.current[3] = el;
            }}
            type="button"
            role="menuitem"
            tabIndex={open ? 0 : -1}
            style={{ '--i': 4 } as React.CSSProperties}
            onClick={() => {
              setModal('help');
              closeMenu();
            }}
            className="acct-it"
          >
            <HelpCircle aria-hidden="true" />
            <span>Trợ giúp</span>
          </button>

          <div className="acct-hr" role="separator" style={{ '--i': 5 } as React.CSSProperties} />

          <button
            ref={(el) => {
              itemRefs.current[4] = el;
            }}
            type="button"
            role="menuitem"
            tabIndex={open ? 0 : -1}
            style={{ '--i': 6 } as React.CSSProperties}
            onClick={handleSignOutOrIn}
            className={`acct-it ${account.signedIn ? 'is-out' : ''}`}
          >
            {account.signedIn ? (
              <>
                <LogOut aria-hidden="true" />
                <span>Đăng xuất</span>
              </>
            ) : (
              <>
                <LogIn aria-hidden="true" />
                <span>Đăng nhập Google</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Profile Modal */}
      {modal === 'profile' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hồ sơ cá nhân"
          onClick={() => setModal(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={saveProfile}
            onClick={(e) => e.stopPropagation()}
            className="bento-card w-full max-w-md space-y-4 rounded-3xl p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold">Hồ sơ cá nhân</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Đóng"
                className="touch-press cursor-pointer rounded-xl p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#ffe1cc] ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--canvas)]">
                {draft.avatar ? (
                  <img
                    src={draft.avatar}
                    alt={draft.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <DefaultLucianAvatar />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--accent-border)] hover:text-[var(--accent-text)]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Đổi ảnh đại diện
                </button>
                {draft.avatar && (
                  <button
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, avatar: undefined }))}
                    className="touch-press inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Ảnh mặc định
                  </button>
                )}
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>

            <div className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold text-[var(--muted)]">
                <span>Tên hiển thị</span>
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="Tên của bạn"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-[var(--muted)]">
                <span>Email</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                  placeholder="you@planner2027.app"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-[var(--muted)]">
                <span>Lời nhắc bản thân 2027</span>
                <input
                  value={draft.bio}
                  onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
                  placeholder="Kiên định · Chủ động · Bứt phá..."
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            </div>

            {account.provider === 'google' && account.signedIn ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  Đã kết nối Google ({APP_BRAND_NAME})
                </span>
                <a
                  href="https://myaccount.google.com/connections"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 underline dark:text-emerald-300"
                >
                  Kiểm tra <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setModal('auth-signup')}
                className="touch-press flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] py-2 text-xs font-bold text-[var(--accent-text)] hover:brightness-95"
              >
                <ShieldCheck className="h-4 w-4" />
                Liên kết tài khoản Google với {APP_BRAND_NAME}
              </button>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="touch-press cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="touch-press cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Lưu hồ sơ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settings Modal */}
      {modal === 'settings' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cài đặt Planner 2027"
          onClick={() => setModal(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bento-card w-full max-w-md space-y-4 rounded-3xl p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold">Cài đặt nhanh</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Đóng"
                className="touch-press cursor-pointer rounded-xl p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-3">
              <div>
                <p className="text-sm font-semibold">Chế độ giao diện</p>
                <p className="text-xs text-[var(--muted)]">
                  Đang dùng chế độ {theme === 'light' ? 'Sáng' : 'Tối'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="touch-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                {theme === 'light' ? 'Bật tối' : 'Bật sáng'}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--muted)]">Chủ đề màu sắc</p>
              <div className="grid grid-cols-5 gap-2">
                {COLOR_PALETTE_LIST.map((item) => {
                  const selected = item.id === palette;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPalette(item.id)}
                      title={item.name}
                      className={`touch-press relative flex h-11 cursor-pointer items-center justify-center rounded-xl ring-1 ring-inset ring-black/10 transition dark:ring-white/20 ${
                        selected ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--canvas)]' : ''
                      }`}
                      style={{ background: item.previewGradient }}
                    >
                      {selected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
              <p className="text-xs font-semibold text-[var(--muted)]">Sao lưu & Dữ liệu cục bộ</p>
              {hasLegacyBackup && account.provider === 'google' && account.signedIn && (
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onRestoreLegacyBackup();
                  }}
                  className="touch-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] py-2 text-xs font-bold text-[var(--accent-text)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Khôi phục dữ liệu cũ trên máy vào tài khoản này
                </button>
              )}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onExport();
                  }}
                  className="touch-press flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] py-2 text-xs font-semibold hover:text-[var(--accent-text)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Xuất JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onImport();
                  }}
                  className="touch-press flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] py-2 text-xs font-semibold hover:text-[var(--accent-text)]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Nhập JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    onReset();
                  }}
                  className="touch-press flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] py-2 text-xs font-semibold hover:text-rose-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[var(--muted)]">Quyền riêng tư &amp; Tài khoản</span>
                <a
                  href="/privacy.html"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)] hover:underline"
                >
                  Chính sách bảo mật
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModal(null);
                  void onDeleteAccount();
                }}
                className="touch-press flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-500/18 dark:text-rose-300"
              >
                Xóa vĩnh viễn tài khoản &amp; toàn bộ dữ liệu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {modal === 'help' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn nhanh Planner 2027"
          onClick={() => setModal(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bento-card w-full max-w-md space-y-4 rounded-3xl p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold">Hướng dẫn nhanh</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Đóng"
                className="touch-press cursor-pointer rounded-xl p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="space-y-2.5 text-xs leading-relaxed text-[var(--muted)]">
              <li>
                <b className="text-[var(--ink)]">Lưu tự động cục bộ:</b> Mọi thay đổi Vision Board,
                mục tiêu, Kanban, lịch và thói quen đều lưu ngay trên trình duyệt của bạn.
              </li>
              <li>
                <b className="text-[var(--ink)]">Sao lưu an toàn:</b> Nhấn <i>Xuất JSON</i> định
                kỳ để lưu bản dự phòng khi đổi máy hoặc xóa cache trình duyệt.
              </li>
              <li>
                <b className="text-[var(--ink)]">Đổi chủ đề & Vision Board:</b> Bấm thẻ{' '}
                <i>Chủ đề màu sắc</i> ngay hàng KPI hoặc nút <i>Đổi ảnh nền</i> trên Vision Board.
              </li>
              <li>
                <b className="text-[var(--ink)]">Phím tắt menu:</b> Dùng phím{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 text-[var(--ink)]">
                  ↑ / ↓ / Esc
                </code>{' '}
                để điều hướng nhanh các menu tài khoản, chủ đề và lọc lĩnh vực.
              </li>
            </ul>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="touch-press cursor-pointer rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Google Sign-In / Sign-Up Modal */}
      {(modal === 'auth-signin' || modal === 'auth-signup') && (
        <Suspense fallback={null}>
          <AuthModal
            initialMode={modal === 'auth-signup' ? 'signup' : 'signin'}
            onClose={() => setModal(null)}
            onGoogleSuccess={handleGoogleSuccess}
          />
        </Suspense>
      )}
    </>
  );
}

import { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  APP_BRAND_NAME,
  getStoredGoogleClientId,
  isEnvGoogleClientId,
  isValidGoogleClientId,
  preloadGoogleGsiScript,
  saveGoogleClientId,
  startGoogleOAuthSignIn,
  type GoogleUserProfile,
} from '../lib/googleAuth';
import { isCloudSyncConfigured, startSupabaseGoogleOAuth } from '../lib/supabaseSync';

interface AuthModalProps {
  initialMode?: 'signin' | 'signup';
  onClose: () => void;
  onGoogleSuccess: (profile: GoogleUserProfile, mode: 'signin' | 'signup') => void;
}

function GoogleColorLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.94H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.83 3.6-4.94 6.72-4.94Z"
      />
    </svg>
  );
}

export function AuthModal({
  initialMode = 'signin',
  onClose,
  onGoogleSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [clientId, setClientId] = useState<string>(() => getStoredGoogleClientId());
  const [clientIdDraft, setClientIdDraft] = useState<string>(() => getStoredGoogleClientId());
  const [showSetup, setShowSetup] = useState<boolean>(() => !getStoredGoogleClientId());
  const [gsiReady, setGsiReady] = useState<boolean>(() => Boolean(window.google?.accounts?.oauth2));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedOrigin, setCopiedOrigin] = useState(false);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:5173';
  const cloudSyncEnabled = isCloudSyncConfigured();
  const fromEnv = isEnvGoogleClientId();
  const hasValidClientId = isValidGoogleClientId(clientId);

  useEffect(() => {
    let active = true;
    preloadGoogleGsiScript()
      .then(() => {
        if (active) setGsiReady(true);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải thư viện Google.');
        }
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const handleSaveClientId = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = clientIdDraft.trim();
    if (!isValidGoogleClientId(cleaned)) {
      setError('Client ID chưa đúng định dạng (phải kết thúc bằng .apps.googleusercontent.com).');
      return;
    }
    saveGoogleClientId(cleaned);
    setClientId(cleaned);
    setError(null);
    setShowSetup(false);
  };

  const handleGoogleClick = async () => {
    if (cloudSyncEnabled) {
      setError(null);
      setLoading(true);
      const { error: oauthErr } = await startSupabaseGoogleOAuth();
      if (oauthErr) {
        setLoading(false);
        setError(oauthErr);
      }
      return;
    }

    if (!hasValidClientId) {
      setShowSetup(true);
      setError('Cần nhập Google OAuth Client ID trước để Google gửi thông báo thật về tài khoản.');
      return;
    }
    setError(null);
    setLoading(true);

    startGoogleOAuthSignIn({
      clientId,
      mode,
      onSuccess: (profile) => {
        setLoading(false);
        onGoogleSuccess(profile, mode);
      },
      onError: (msg) => {
        setLoading(false);
        setError(msg);
      },
    });
  };

  const copyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(currentOrigin);
      setCopiedOrigin(true);
      window.setTimeout(() => setCopiedOrigin(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Đăng nhập hoặc đăng ký ${APP_BRAND_NAME}`}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bento-card relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6"
      >
        {/* Subtle top accent mesh wash */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(280px circle at 10% 0%, var(--mesh-1), transparent 70%), radial-gradient(260px circle at 92% 8%, var(--mesh-2), transparent 70%)',
          }}
          className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-85"
        />

        <div className="relative z-10 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-text)]">
                <Sparkles className="h-3 w-3" />
                {APP_BRAND_NAME}
              </span>
              <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">
                {mode === 'signin' ? 'Đăng nhập tài khoản' : 'Đăng ký tài khoản mới'}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                {mode === 'signin'
                  ? `Kết nối Google để đăng nhập vào ${APP_BRAND_NAME}`
                  : `Tạo phiên kết nối Google chính thức cho ${APP_BRAND_NAME}`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="touch-press cursor-pointer rounded-xl p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Sign in / Sign up Segmented Switch */}
          <div
            role="tablist"
            aria-label="Chọn chế độ đăng nhập hoặc đăng ký"
            className="grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`cursor-pointer rounded-xl py-2 text-xs font-bold transition ${
                mode === 'signin'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`cursor-pointer rounded-xl py-2 text-xs font-bold transition ${
                mode === 'signup'
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Đăng ký
            </button>
          </div>

          {/* Google OAuth 2.0 Primary CTA */}
          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleClick}
              className="touch-press flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border border-black/12 bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-70 dark:border-white/15 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin text-slate-600" />
              ) : (
                <GoogleColorLogo />
              )}
              <span>
                {loading
                  ? 'Đang xác thực với Google...'
                  : mode === 'signin'
                    ? 'Tiếp tục với Google'
                    : 'Đăng ký bằng tài khoản Google'}
              </span>
            </button>

            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[var(--ink)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" />
              <span>
                Sử dụng <b>Google OAuth 2.0 chính thức</b>: sau khi bạn cấp quyền, Google sẽ tự
                động ghi nhận <b>{APP_BRAND_NAME}</b> trong mục bảo mật và gửi thông báo xác nhận
                đăng nhập về Gmail của bạn.
              </span>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                {error}
              </p>
            )}
          </div>

          {/* Collapsible Google Client ID Setup Drawer (only when local GIS mode is used) */}
          {!cloudSyncEnabled && (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/75">
            <button
              type="button"
              onClick={() => setShowSetup((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                <span>
                  Cấu hình Google OAuth ({hasValidClientId ? 'Đã sẵn sàng' : 'Cần dán Client ID'})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    hasValidClientId && gsiReady ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--muted)] transition-transform ${
                    showSetup ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            {showSetup && (
              <div className="space-y-3 border-t border-[var(--border-hairline)] px-3.5 py-3 text-[11.5px] leading-relaxed text-[var(--muted)]">
                <ol className="list-decimal space-y-1.5 pl-4">
                  <li>
                    Mở{' '}
                    <a
                      href="https://console.cloud.google.com/apis/credentials"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[var(--accent-text)] underline"
                    >
                      Google Cloud Console <ExternalLink className="h-3 w-3" />
                    </a>{' '}
                    → <b>OAuth consent screen</b> → đặt <b>App name</b> là{' '}
                    <code className="rounded bg-black/8 px-1 py-0.5 font-semibold text-[var(--ink)] dark:bg-white/10">
                      {APP_BRAND_NAME}
                    </code>{' '}
                    (thêm Gmail của bạn vào <i>Test users</i>).
                  </li>
                  <li>
                    Tạo <b>Credentials → OAuth client ID → Web application</b> và thêm{' '}
                    <b>Authorized JavaScript origin</b>:
                    <div className="mt-1 flex items-center gap-1.5">
                      <code className="flex-1 truncate rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 py-1 font-mono text-[11px] text-[var(--ink)]">
                        {currentOrigin}
                      </code>
                      <button
                        type="button"
                        onClick={copyOrigin}
                        className="touch-press inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent-border)]"
                      >
                        {copiedOrigin ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Chép
                          </>
                        )}
                      </button>
                    </div>
                  </li>
                  <li>Dán <b>Client ID</b> (không cần Client Secret) vào ô bên dưới hoặc file <code>.env.local</code>:</li>
                </ol>

                <form onSubmit={handleSaveClientId} className="flex gap-1.5">
                  <input
                    value={clientIdDraft}
                    onChange={(e) => setClientIdDraft(e.target.value)}
                    disabled={fromEnv}
                    placeholder="123456789-xxx.apps.googleusercontent.com"
                    className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface)] px-2.5 py-2 font-mono text-[11px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-60"
                  />
                  {!fromEnv && (
                    <button
                      type="submit"
                      className="touch-press shrink-0 cursor-pointer rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                    >
                      Lưu
                    </button>
                  )}
                </form>

                {fromEnv && (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Đang dùng <code>VITE_GOOGLE_CLIENT_ID</code> từ biến môi trường.
                  </p>
                )}
              </div>
            )}
            </div>
          )}

          <div className="space-y-2 text-center">
            <button
              type="button"
              onClick={onClose}
              className="w-full cursor-pointer text-center text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Tiếp tục dùng cục bộ không cần đăng nhập Google
            </button>
            <p className="text-[11px] text-[var(--muted)]">
              <a
                href="/privacy.html"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-[var(--ink)]"
              >
                Chính sách bảo mật
              </a>
              {' · '}
              <a
                href="/delete-account.html"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-[var(--ink)]"
              >
                Xóa dữ liệu &amp; tài khoản
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

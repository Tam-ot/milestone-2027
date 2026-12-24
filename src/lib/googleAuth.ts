const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const CLIENT_ID_STORAGE_KEY = 'plan-for-2027-google-client-id';

export const APP_BRAND_NAME = 'Plan for 2027';

export interface GoogleUserProfile {
  sub: string;
  name: string;
  email: string;
  picture?: string;
  emailVerified?: boolean;
  accessToken: string;
  signedInAt: string;
}

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: GoogleTokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => GoogleTokenClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

let scriptLoadPromise: Promise<void> | null = null;

export function isValidGoogleClientId(value: string): boolean {
  const trimmed = value.trim();
  return /^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$/.test(trimmed);
}

export function getStoredGoogleClientId(): string {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
  if (isValidGoogleClientId(envId)) return envId;
  try {
    const saved = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim() ?? '';
    return isValidGoogleClientId(saved) ? saved : '';
  } catch {
    return '';
  }
}

export function isEnvGoogleClientId(): boolean {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
  return isValidGoogleClientId(envId);
}

export function saveGoogleClientId(clientId: string): boolean {
  const trimmed = clientId.trim();
  if (!trimmed) {
    try {
      window.localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
    } catch {
      // ignore
    }
    return true;
  }
  if (!isValidGoogleClientId(trimmed)) return false;
  try {
    window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, trimmed);
    return true;
  } catch {
    return false;
  }
}

export function preloadGoogleGsiScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          scriptLoadPromise = null;
          reject(new Error('Không thể tải Google Identity Services'));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Không thể kết nối tới Google Identity Services (kiểm tra mạng).'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

/**
 * Triggers real Google OAuth 2.0 consent/sign-in popup so Google officially
 * records "Plan for 2027" in the user's Google Account and sends Google's
 * security notification email upon granting access.
 */
export function startGoogleOAuthSignIn(options: {
  clientId: string;
  mode: 'signin' | 'signup';
  onSuccess: (profile: GoogleUserProfile) => void;
  onError: (message: string) => void;
}): void {
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    options.onError(
      'Thư viện Google chưa sẵn sàng — vui lòng đợi 1 giây hoặc kiểm tra kết nối mạng rồi thử lại.',
    );
    return;
  }

  const client = oauth2.initTokenClient({
    client_id: options.clientId.trim(),
    scope: 'openid email profile',
    callback: async (resp) => {
      if (resp.error || !resp.access_token) {
        options.onError(
          resp.error === 'access_denied'
            ? 'Bạn đã hủy cấp quyền đăng nhập Google.'
            : `Google từ chối đăng nhập (${resp.error ?? 'không rõ nguyên nhân'}).`,
        );
        return;
      }

      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${resp.access_token}` },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const info = (await res.json()) as {
          sub?: string;
          name?: string;
          email?: string;
          picture?: string;
          email_verified?: boolean;
        };

        if (!info.email || !info.sub) {
          throw new Error('Thiếu thông tin email từ Google');
        }

        options.onSuccess({
          sub: info.sub,
          name: info.name?.trim() || info.email.split('@')[0],
          email: info.email,
          picture: info.picture,
          emailVerified: info.email_verified,
          accessToken: resp.access_token,
          signedInAt: new Date().toISOString(),
        });
      } catch {
        options.onError('Không lấy được thông tin tài khoản từ Google. Vui lòng thử lại.');
      }
    },
    error_callback: (err) => {
      if (err.type === 'popup_closed') {
        options.onError('Cửa sổ đăng nhập Google đã được đóng.');
      } else if (err.type === 'popup_failed_to_open') {
        options.onError('Trình duyệt đã chặn cửa sổ bật lên (popup). Hãy cho phép popup rồi thử lại.');
      } else {
        options.onError(
          'Không thể mở Google OAuth. Kiểm tra lại Client ID và Authorized JavaScript origin trong Google Cloud Console.',
        );
      }
    },
  });

  // In 'signup' mode, request explicit consent so Google shows the
  // "Plan for 2027 wants to access your Google Account" prompt & triggers notification.
  client.requestAccessToken({
    prompt: options.mode === 'signup' ? 'consent select_account' : 'select_account',
  });
}

export function revokeGoogleAccessToken(token: string | null): void {
  if (!token) return;
  try {
    window.google?.accounts?.oauth2?.revoke?.(token);
  } catch {
    // Non-fatal on sign out
  }
}

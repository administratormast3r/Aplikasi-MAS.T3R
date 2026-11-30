export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
];

// Access token kept strictly in JS memory (never localStorage / sessionStorage)
let cachedAccessToken: string | null = null;

interface SarprasNativeAuthBridge {
  isSupported: () => boolean;
  startGoogleSignIn: (authUrl: string) => boolean;
  startLocalGoogleSignIn?: (includeWorkspace: boolean) => boolean;
  consumePendingAuthResult?: () => string;
}

function getNativeAuthBridge(): SarprasNativeAuthBridge | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { SarprasNativeAuth?: SarprasNativeAuthBridge };
  return win.SarprasNativeAuth ?? null;
}

export function hasNativeGoogleBridge(): boolean {
  try {
    return Boolean(getNativeAuthBridge()?.isSupported?.());
  } catch {
    return false;
  }
}

export function isAndroidNativeWebView(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (win.Capacitor?.isNativePlatform?.()) return true;
  return /Android/i.test(navigator.userAgent) && /;\s*wv\)/i.test(navigator.userAgent);
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function setWorkspaceAccessToken(token: string | null): void {
  cachedAccessToken = token;
}

export function clearWorkspaceAccessToken(): void {
  cachedAccessToken = null;
}

interface GoogleIdentityOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: { access_token?: string; error?: string }) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }) => {
    requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
  };
}

function loadGsiScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window as unknown as {
      google?: { accounts?: { oauth2?: GoogleIdentityOAuth2 } };
    };
    if (win.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Gagal memuat Google Identity Services.')),
        { once: true }
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Gagal memuat Google Identity Services.'));
    document.head.appendChild(script);
  });
}

export async function requestGoogleWorkspaceToken(): Promise<string> {
  const clientId = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env?.VITE_GOOGLE_CLIENT_ID;

  if (!clientId) {
    throw new Error(
      'Untuk menyimpan otomatis langsung tanpa login Google OAuth, tempel "URL Google Apps Script Web App" di pengaturan Koneksi Google Spreadsheet.'
    );
  }

  await loadGsiScript();
  const win = window as unknown as {
    google?: { accounts?: { oauth2?: GoogleIdentityOAuth2 } };
  };
  const oauth2 = win.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services tidak tersedia di browser ini.');
  }

  return await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES.join(' '),
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Izin akses Google Sheets dibatalkan.'));
          return;
        }
        cachedAccessToken = resp.access_token;
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || 'Gagal membuka jendela izin Google.'));
      },
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

import { resolveAppPath } from './appUrl';
import { normalizeWhatsAppInternational } from './utils';

export type WaGatewayProvider = 'fonnte' | 'wablas' | 'custom';

export interface WaGatewayConfig {
  provider: WaGatewayProvider;
  url: string;
  token: string;
  updatedAt?: string;
}

export const WA_GATEWAY_PRESETS: Record<
  WaGatewayProvider,
  { label: string; defaultUrl: string; hint: string }
> = {
  fonnte: {
    label: 'Fonnte (api.fonnte.com/send)',
    defaultUrl: 'https://api.fonnte.com/send',
    hint: 'Tempel Token Device dari dashboard Fonnte (perangkat harus berstatus Connected).',
  },
  wablas: {
    label: 'Wablas',
    defaultUrl: 'https://pati.wablas.com/api/send-message',
    hint: 'Sesuaikan subdomain server Wablas Anda beserta Token API dari menu Device.',
  },
  custom: {
    label: 'Gateway / Webhook HTTPS Lainnya',
    defaultUrl: '',
    hint: 'Masukkan endpoint HTTPS webhook WhatsApp Gateway Anda beserta token Authorization.',
  },
};

const WA_GATEWAY_STORAGE_KEY = 'mast3r_wa_gateway_config_v1';

export function inferGatewayProvider(url: string): WaGatewayProvider {
  const lower = url.trim().toLowerCase();
  if (lower.includes('fonnte.com')) return 'fonnte';
  if (lower.includes('wablas.com')) return 'wablas';
  return 'custom';
}

export function isValidGatewayUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export const DEFAULT_WA_GATEWAY_CONFIG: WaGatewayConfig = {
  provider: 'fonnte',
  url: WA_GATEWAY_PRESETS.fonnte.defaultUrl,
  token: 'vVZYo3G7U9T6EEX6rnUL',
};

export function getStoredWaGatewayConfig(): WaGatewayConfig {
  const fallback: WaGatewayConfig = { ...DEFAULT_WA_GATEWAY_CONFIG };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(WA_GATEWAY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WaGatewayConfig>;
    const url =
      typeof parsed.url === 'string' && parsed.url.trim()
        ? parsed.url.trim()
        : DEFAULT_WA_GATEWAY_CONFIG.url;
    const token =
      typeof parsed.token === 'string' && parsed.token.trim()
        ? parsed.token.trim()
        : DEFAULT_WA_GATEWAY_CONFIG.token;
    const provider: WaGatewayProvider =
      parsed.provider === 'fonnte' ||
      parsed.provider === 'wablas' ||
      parsed.provider === 'custom'
        ? parsed.provider
        : inferGatewayProvider(url);
    return {
      provider,
      url,
      token,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return fallback;
  }
}

export function saveStoredWaGatewayConfig(config: WaGatewayConfig): WaGatewayConfig {
  const cleanUrl = config.url.trim();
  const cleanToken = config.token.trim();
  const normalized: WaGatewayConfig = {
    provider: config.provider || inferGatewayProvider(cleanUrl),
    url: cleanUrl,
    token: cleanToken,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(WA_GATEWAY_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage errors
    }
  }
  return normalized;
}

export function clearStoredWaGatewayConfig(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WA_GATEWAY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function interpretGatewayResponse(
  statusCode: number,
  rawText: string
): { ok: boolean; reason?: string } {
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    parsed = null;
  }

  if (parsed) {
    const rejected =
      parsed.status === false ||
      parsed.ok === false ||
      parsed.success === false;
    if (rejected || statusCode < 200 || statusCode >= 300) {
      const reason = String(
        parsed.reason ||
          parsed.message ||
          parsed.error ||
          parsed.detail ||
          `HTTP ${statusCode}`
      );
      return { ok: false, reason };
    }
    return { ok: true };
  }

  if (statusCode >= 200 && statusCode < 300) {
    return { ok: true };
  }
  return { ok: false, reason: `HTTP ${statusCode}` };
}

export async function sendViaWaGatewayDirect(params: {
  targetPhone: string;
  message: string;
  gatewayUrl: string;
  gatewayToken: string;
  fileUrl?: string | null;
}): Promise<{ ok: true; targetPhone: string; message: string }> {
  const cleanPhone = normalizeWhatsAppInternational(params.targetPhone);
  if (!cleanPhone || cleanPhone.length < 8) {
    throw new Error('Nomor WhatsApp tujuan tidak valid.');
  }
  const cleanUrl = params.gatewayUrl.trim();
  if (!isValidGatewayUrl(cleanUrl)) {
    throw new Error('URL WhatsApp Gateway harus diawali https:// yang valid.');
  }
  const cleanToken = params.gatewayToken.trim();
  if (!cleanToken) {
    throw new Error('Token API WhatsApp Gateway wajib diisi.');
  }

  // 1. Try server-side Express proxy (/api/wa-gateway) first to avoid browser CORS blocks
  let proxyFailure: string | null = null;
  try {
    const proxyRes = await fetch(resolveAppPath('api/wa-gateway'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetPhone: cleanPhone,
        message: params.message,
        gatewayUrl: cleanUrl,
        gatewayToken: cleanToken,
        fileUrl: params.fileUrl || undefined,
      }),
    });

    const contentType = proxyRes.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await proxyRes.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        reason?: string;
      };
      if (proxyRes.ok && data.ok) {
        return {
          ok: true,
          targetPhone: cleanPhone,
          message:
            data.message ||
            `Laporan WhatsApp berhasil dikirim langsung ke +${cleanPhone}!`,
        };
      }
      // If the gateway itself rejected (e.g., invalid token or disconnected device), surface it directly
      if (proxyRes.status !== 404 && proxyRes.status !== 405) {
        throw new Error(
          data.error ||
            data.reason ||
            `Pengiriman WhatsApp Gateway gagal (HTTP ${proxyRes.status}).`
        );
      }
    }
  } catch (err) {
    // Fall through to direct fetch when local proxy endpoint is unavailable
    const msg = err instanceof Error ? err.message : '';
    if (
      msg &&
      !msg.includes('Failed to fetch') &&
      !msg.includes('NetworkError') &&
      !msg.includes('404')
    ) {
      throw err;
    }
    proxyFailure = msg || null;
  }

  // 2. Fallback direct fetch if local Express proxy is unavailable
  try {
    const parsedDirectUrl = new URL(cleanUrl);
    const directHost = parsedDirectUrl.hostname.toLowerCase();
    const isFonnte = directHost === 'fonnte.com' || directHost.endsWith('.fonnte.com');
    const isWablas = directHost === 'wablas.com' || directHost.endsWith('.wablas.com');

    let directHeaders: Record<string, string> = {
      Authorization: cleanToken,
    };
    let directBody: BodyInit;

    if (isFonnte) {
      const form = new URLSearchParams();
      form.set('target', cleanPhone);
      form.set('countryCode', '62');
      form.set('message', params.message);
      directBody = form;
    } else if (isWablas) {
      const form = new URLSearchParams();
      form.set('phone', cleanPhone);
      form.set('message', params.message);
      if (params.fileUrl && params.fileUrl.startsWith('https://')) {
        form.set('url', params.fileUrl);
      }
      directBody = form;
    } else {
      directHeaders = {
        ...directHeaders,
        'Content-Type': 'application/json',
      };
      directBody = JSON.stringify({
        target: cleanPhone,
        phone: cleanPhone,
        message: params.message,
        fileUrl:
          params.fileUrl && params.fileUrl.startsWith('https://')
            ? params.fileUrl
            : undefined,
      });
    }

    const directRes = await fetch(cleanUrl, {
      method: 'POST',
      headers: directHeaders,
      body: directBody,
    });
    const rawText = await directRes.text();
    const check = interpretGatewayResponse(directRes.status, rawText);
    if (!check.ok) {
      throw new Error(
        `WhatsApp Gateway menolak pengiriman (${check.reason || 'periksa token & status device'}).`
      );
    }
    return {
      ok: true,
      targetPhone: cleanPhone,
      message: `Laporan WhatsApp berhasil dikirim langsung ke +${cleanPhone}!`,
    };
  } catch (directErr) {
    const detail =
      directErr instanceof Error ? directErr.message : String(directErr);
    if (proxyFailure && detail.includes('Failed to fetch')) {
      throw new Error(
        'Gagal menghubungi WhatsApp Gateway karena batasan jaringan/CORS. Pastikan perangkat terhubung atau perbarui Apps Script Code.gs terbaru.'
      );
    }
    throw new Error(detail || 'Gagal mengirim WhatsApp via Gateway.');
  }
}

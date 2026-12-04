import { isValidAppsScriptUrl } from './appsScriptTemplate';
import { extractSpreadsheetId } from './googleSheets';

const SHORT_LINK_PATTERN = /^(?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S+$/i;

export function normalizeShortLinkInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (SHORT_LINK_PATTERN.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isExternalShortOrHttpUrl(raw: string): boolean {
  const normalized = normalizeShortLinkInput(raw);
  if (!/^https?:\/\//i.test(normalized)) return false;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'docs.google.com' ||
      host === 'script.google.com' ||
      host === 'script.googleusercontent.com'
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function resolveShortLinkUrl(raw: string): Promise<string> {
  const normalized = normalizeShortLinkInput(raw);
  if (!normalized) return '';
  if (!isExternalShortOrHttpUrl(normalized)) {
    return normalized;
  }

  // 1. Coba resolve lewat endpoint server lokal / Express (menghindari blokir CORS dari s.id / bit.ly / dll.)
  try {
    const res = await fetch('/api/resolve-shortlink', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: normalized }),
      signal: AbortSignal.timeout(12000),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = (await res.json()) as {
        ok?: boolean;
        resolvedUrl?: string;
        error?: string;
      };
      if (res.ok && data.ok && data.resolvedUrl) {
        return data.resolvedUrl;
      }
      if (!res.ok && data.error) {
        throw new Error(data.error);
      }
    }
  } catch (err) {
    // Jika error berasal dari pesan validasi server yang jelas, teruskan kecuali gagal jaringan/404
    if (
      err instanceof Error &&
      !err.message.includes('Failed to fetch') &&
      !err.message.includes('NetworkError') &&
      !err.message.includes('Load failed') &&
      !err.message.includes('timed out') &&
      !err.message.includes('JSON')
    ) {
      throw err;
    }
  }

  // 2. Fallback langsung dari browser (jika shortener mendukung CORS / berjalan di APK tanpa server lokal)
  try {
    const directRes = await fetch(normalized, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
    if (directRes.url && directRes.url !== normalized) {
      return directRes.url;
    }
  } catch {
    // Abaikan jika terblokir CORS
  }

  throw new Error(
    `Short link "${raw.trim()}" tidak dapat dibuka otomatis dari perangkat ini. Pastikan link aktif, atau jalankan lewat server lokal / tempel langsung URL tujuan Google.`
  );
}

export async function resolveSpreadsheetInput(
  raw: string
): Promise<{ spreadsheetId: string; resolvedUrl?: string }> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { spreadsheetId: '' };
  }

  const directMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (directMatch && directMatch[1]) {
    return { spreadsheetId: directMatch[1] };
  }

  if (!isExternalShortOrHttpUrl(trimmed)) {
    return { spreadsheetId: extractSpreadsheetId(trimmed) };
  }

  const resolvedUrl = await resolveShortLinkUrl(trimmed);
  const resolvedMatch = resolvedUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!resolvedMatch || !resolvedMatch[1]) {
    throw new Error(
      `Short link "${trimmed}" berhasil dibuka (${resolvedUrl}), tetapi tidak mengarah ke link Google Spreadsheet (/spreadsheets/d/...).`
    );
  }

  return {
    spreadsheetId: resolvedMatch[1],
    resolvedUrl,
  };
}

export async function resolveAppsScriptInput(raw: string): Promise<{
  appsScriptUrl: string;
  wasShortLink: boolean;
}> {
  const normalized = normalizeShortLinkInput(raw);
  if (!normalized) {
    return { appsScriptUrl: '', wasShortLink: false };
  }

  if (isValidAppsScriptUrl(normalized)) {
    return { appsScriptUrl: normalized, wasShortLink: false };
  }

  if (!isExternalShortOrHttpUrl(normalized)) {
    throw new Error(
      'URL Apps Script tidak valid. Gunakan https://script.google.com/macros/s/.../exec atau short link seperti s.id/...'
    );
  }

  const resolvedUrl = await resolveShortLinkUrl(normalized);
  if (!isValidAppsScriptUrl(resolvedUrl)) {
    throw new Error(
      `Short link "${raw.trim()}" tidak mengarah ke URL Google Apps Script Web App (https://script.google.com/...). Tujuan ditemukan: ${resolvedUrl}`
    );
  }

  return {
    appsScriptUrl: resolvedUrl,
    wasShortLink: true,
  };
}

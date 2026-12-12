import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { resolveAppPath } from './appUrl';
import { isValidAppsScriptUrl } from './appsScriptTemplate';
import { extractSpreadsheetId } from './googleSheets';

const SHORT_LINK_PATTERN = /^(?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S+$/i;

export function normalizeShortLinkInput(raw: string): string {
  const trimmed = raw
    .trim()
    .replace(/^[<"']+|[>"']+$/g, '')
    .trim();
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

function isTargetGoogleUrlClient(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    return (
      (host === 'docs.google.com' && /\/spreadsheets\/d\/[a-zA-Z0-9-_]+/.test(u.pathname)) ||
      (host === 'drive.google.com' &&
        (/\/file\/d\/[a-zA-Z0-9-_]+/.test(u.pathname) || u.searchParams.has('id'))) ||
      (host === 'script.google.com' &&
        (/\/macros\/s\/[a-zA-Z0-9-_]+/.test(u.pathname) ||
          /\/a\/macros\/[^/]+\/s\/[a-zA-Z0-9-_]+/.test(u.pathname))) ||
      host === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

function extractRedirectFromHtmlClient(html: string, baseUrl: string): string | null {
  if (!html) return null;
  const metaMatch =
    html.match(
      /<meta[^>]+http-equiv=["']?refresh["']?[^>]+content=["'][^"']*url=([^"'\s>]+)/i
    ) ||
    html.match(
      /<meta[^>]+content=["'][^"']*url=([^"'\s>]+)[^>]+http-equiv=["']?refresh["']?/i
    );
  if (metaMatch?.[1]) {
    try {
      return new URL(metaMatch[1].replace(/&amp;/g, '&'), baseUrl).toString();
    } catch {
      // ignore invalid meta refresh
    }
  }

  const googleRegex =
    /https:\/\/(?:docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+[^\s"'<>\\]*|drive\.google\.com\/(?:file\/d\/[a-zA-Z0-9-_]+|open\?[^\s"'<>\\]*id=[a-zA-Z0-9-_]+)[^\s"'<>\\]*|script\.google\.com\/(?:a\/macros\/[^/]+\/)?macros\/s\/[a-zA-Z0-9-_]+[^\s"'<>\\]*|script\.google\.com\/a\/macros\/[^/]+\/s\/[a-zA-Z0-9-_]+[^\s"'<>\\]*|script\.googleusercontent\.com\/[^\s"'<>\\]*)/i;

  const googleMatch = html.match(googleRegex);
  if (googleMatch?.[0]) {
    return googleMatch[0].replace(/&amp;/g, '&');
  }

  const unescaped = html.replace(/\\\//g, '/').replace(/\\u002F/gi, '/');
  const escapedMatch = unescaped.match(googleRegex);
  if (escapedMatch?.[0]) {
    return escapedMatch[0].replace(/&amp;/g, '&');
  }

  const encodedGoogleMatch = html.match(
    /https%3A%2F%2F(?:docs\.google\.com|script\.google\.com|drive\.google\.com)%2F[^\s"'<>]+/i
  );
  if (encodedGoogleMatch?.[0]) {
    try {
      const decoded = decodeURIComponent(encodedGoogleMatch[0]);
      if (isTargetGoogleUrlClient(decoded)) {
        return decoded;
      }
    } catch {
      // ignore malformed URI sequence
    }
  }

  const jsLocMatch =
    html.match(/(?:window\.)?location(?:\.href)?\s*=\s*["'](https?:\/\/[^"']+)["']/i) ||
    html.match(/location\.(?:replace|assign)\(\s*["'](https?:\/\/[^"']+)["']\s*\)/i);
  if (jsLocMatch?.[1]) {
    return jsLocMatch[1].replace(/&amp;/g, '&');
  }

  return null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  if (typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function getHeaderIgnoreCase(
  headers: Record<string, string> | undefined,
  name: string
): string | undefined {
  if (!headers) return undefined;
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && typeof v === 'string' && v.trim()) {
      return v.trim();
    }
  }
  return undefined;
}

async function resolveShortLinkViaCapacitorHttp(startUrl: string): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return null;

  let currentUrl = startUrl;
  const uaCandidates = [
    'curl/8.7.1',
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  ];

  for (let hop = 0; hop < 10; hop += 1) {
    if (isTargetGoogleUrlClient(currentUrl)) {
      return currentUrl;
    }

    let response = null as Awaited<ReturnType<typeof CapacitorHttp.get>> | null;
    for (let u = 0; u < uaCandidates.length; u += 1) {
      const res = await CapacitorHttp.get({
        url: currentUrl,
        disableRedirects: true,
        connectTimeout: 10000,
        readTimeout: 10000,
        responseType: 'text',
        headers: {
          'User-Agent': uaCandidates[u],
          Accept: '*/*',
        },
      });
      response = res;
      const blocked =
        res.status === 403 || res.status === 405 || res.status === 429 || res.status === 503;
      if (!blocked || u === uaCandidates.length - 1) {
        break;
      }
    }

    if (!response) break;

    const location = getHeaderIgnoreCase(response.headers, 'location');
    if (response.status >= 300 && response.status < 400 && location) {
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = nextUrl;
      if (isTargetGoogleUrlClient(nextUrl)) {
        return nextUrl;
      }
      continue;
    }

    if (response.url && response.url !== currentUrl) {
      currentUrl = response.url;
      if (isTargetGoogleUrlClient(currentUrl)) {
        return currentUrl;
      }
      continue;
    }

    const bodyText =
      typeof response.data === 'string'
        ? response.data
        : response.data
        ? JSON.stringify(response.data)
        : '';
    if (bodyText) {
      const extracted = extractRedirectFromHtmlClient(bodyText, currentUrl);
      if (extracted && extracted !== currentUrl) {
        currentUrl = extracted;
        if (isTargetGoogleUrlClient(extracted)) {
          return extracted;
        }
        continue;
      }
    }

    break;
  }

  return currentUrl !== startUrl ? currentUrl : null;
}

export const PRESET_SHORT_LINKS: Record<string, string> = {
  's.id/db-mast3r':
    'https://docs.google.com/spreadsheets/d/1xpsU04z91VYnOVeHaB5Ap6Nkgp5gwMzuaWDRK-NEeKI/edit?usp=sharing',
  's.id/gs-mast3r':
    'https://script.google.com/macros/s/AKfycbzluIDq6vX9OEPGHW4Ub5alemtZXNCB6-yr8KErI4dEuDkYzi6RZyQzCTq1ZiLVGDnpYg/exec',
};

export async function resolveShortLinkUrl(raw: string): Promise<string> {
  const normalized = normalizeShortLinkInput(raw);
  if (!normalized) return '';
  if (!isExternalShortOrHttpUrl(normalized)) {
    return normalized;
  }

  const cleanNoProto = normalized.replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase();
  if (PRESET_SHORT_LINKS[cleanNoProto]) {
    return PRESET_SHORT_LINKS[cleanNoProto];
  }

  // 1. Jika berjalan di APK Capacitor (Android/iOS), pakai native HTTP agar bebas CORS & tanpa butuh server lokal
  if (Capacitor.isNativePlatform()) {
    try {
      const nativeResolved = await resolveShortLinkViaCapacitorHttp(normalized);
      if (nativeResolved && nativeResolved !== normalized) {
        return nativeResolved;
      }
    } catch {
      // Lanjut ke fallback server / fetch
    }
  }

  // 2. Resolve lewat endpoint server (/api/resolve-shortlink) agar bebas CORS (s.id, bit.ly, dll.)
  let serverValidationError: string | null = null;
  try {
    const res = await fetchWithTimeout(
      resolveAppPath('api/resolve-shortlink'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalized }),
      },
      14000
    );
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
        serverValidationError = data.error;
      }
    }
  } catch {
    // Abaikan error jaringan/timeout agar bisa mencoba fallback berikutnya
  }

  // 3. Fallback langsung dari browser (untuk shortener yang mendukung CORS)
  try {
    const directRes = await fetchWithTimeout(
      normalized,
      {
        method: 'GET',
        redirect: 'follow',
      },
      10000
    );
    if (directRes.url && directRes.url !== normalized) {
      return directRes.url;
    }
    const ct = directRes.headers.get('content-type') || '';
    if (directRes.ok && ct.toLowerCase().includes('text/html')) {
      const html = (await directRes.text()).slice(0, 262144);
      const extracted = extractRedirectFromHtmlClient(html, directRes.url || normalized);
      if (extracted && extracted !== normalized) {
        return extracted;
      }
    }
  } catch {
    // Abaikan jika terblokir CORS
  }

  if (serverValidationError) {
    throw new Error(serverValidationError);
  }

  throw new Error(
    `Short link "${raw.trim()}" tidak dapat dibuka otomatis dari perangkat ini. Pastikan link aktif dan terhubung ke internet, atau tempel langsung URL tujuan Google.`
  );
}

function extractSpreadsheetIdFromUrl(url: string): string {
  const sheetMatch =
    url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/) ||
    url.match(/\/file\/d\/([a-zA-Z0-9-_]+)/) ||
    url.match(/[?&]id=([a-zA-Z0-9-_]{15,})/);
  return sheetMatch?.[1] || '';
}

export async function resolveSpreadsheetInput(
  raw: string
): Promise<{ spreadsheetId: string; resolvedUrl?: string }> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { spreadsheetId: '' };
  }

  const directId = extractSpreadsheetIdFromUrl(trimmed);
  if (directId) {
    return { spreadsheetId: directId };
  }

  if (!isExternalShortOrHttpUrl(trimmed)) {
    return { spreadsheetId: extractSpreadsheetId(trimmed) };
  }

  const resolvedUrl = await resolveShortLinkUrl(trimmed);
  const resolvedId = extractSpreadsheetIdFromUrl(resolvedUrl);
  if (!resolvedId) {
    if (isValidAppsScriptUrl(resolvedUrl)) {
      throw new Error(
        `Short link "${trimmed}" mengarah ke URL Google Apps Script, bukan link Google Spreadsheet. Tempelkan link ini di kolom URL Apps Script.`
      );
    }
    throw new Error(
      `Short link "${trimmed}" berhasil dibuka (${resolvedUrl}), tetapi tidak mengarah ke link Google Spreadsheet (/spreadsheets/d/...).`
    );
  }

  return {
    spreadsheetId: resolvedId,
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
    if (/\/spreadsheets\/d\/[a-zA-Z0-9-_]+/.test(resolvedUrl)) {
      throw new Error(
        `Short link "${raw.trim()}" mengarah ke link Google Spreadsheet, bukan URL Google Apps Script Web App. Tempelkan link ini di kolom Link Spreadsheet.`
      );
    }
    throw new Error(
      `Short link "${raw.trim()}" tidak mengarah ke URL Google Apps Script Web App (https://script.google.com/...). Tujuan ditemukan: ${resolvedUrl}`
    );
  }

  return {
    appsScriptUrl: resolvedUrl,
    wasShortLink: true,
  };
}

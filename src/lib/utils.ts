import { InventoryItem, MaintenanceStatusInfo } from '../types/inventory';
import { resolveAppPath } from './appUrl';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const date = new Date(`${dateISO}T00:00:00`);
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysUntil(targetDateISO: string | null): number | null {
  if (!targetDateISO) return null;
  const today = new Date(`${todayISO()}T00:00:00`);
  const target = new Date(`${targetDateISO}T00:00:00`);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getMaintenanceStatus(
  item: Pick<InventoryItem, 'maintenanceIntervalDays' | 'nextMaintenanceDate' | 'condition'>,
  reminderThresholdDays: number
): MaintenanceStatusInfo {
  if (item.condition === 'Perlu Perawatan' && (!item.nextMaintenanceDate || item.maintenanceIntervalDays <= 0)) {
    return {
      urgency: 'overdue',
      daysRemaining: 0,
      label: 'Perlu Perawatan',
    };
  }

  if (!item.nextMaintenanceDate || item.maintenanceIntervalDays <= 0) {
    return {
      urgency: 'none',
      daysRemaining: null,
      label: 'Tanpa Jadwal Rutin',
    };
  }

  const remaining = daysUntil(item.nextMaintenanceDate);
  if (remaining === null) {
    return { urgency: 'none', daysRemaining: null, label: 'Tanpa Jadwal Rutin' };
  }

  if (remaining < 0) {
    return {
      urgency: 'overdue',
      daysRemaining: remaining,
      label: `Terlambat ${Math.abs(remaining)} hari`,
    };
  }

  if (remaining === 0) {
    return {
      urgency: 'overdue',
      daysRemaining: 0,
      label: 'Jatuh Tempo Hari Ini',
    };
  }

  if (remaining <= reminderThresholdDays) {
    return {
      urgency: 'due-soon',
      daysRemaining: remaining,
      label: `${remaining} hari lagi`,
    };
  }

  return {
    urgency: 'scheduled',
    daysRemaining: remaining,
    label: `Terjadwal (${remaining} hari lagi)`,
  };
}

export function formatDateID(dateISO: string | null): string {
  if (!dateISO) return '—';
  const date = new Date(`${dateISO}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateISO;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatThousandsID(amount: number): string {
  if (!amount || amount <= 0) return '';
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function parseNominalInput(raw: string): { display: string; numeric: number } {
  const digits = raw.replace(/\D/g, '');
  if (!digits) {
    return { display: '', numeric: 0 };
  }
  const numeric = Number.parseInt(digits, 10);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return { display: '', numeric: 0 };
  }
  return {
    display: new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(numeric),
    numeric,
  };
}

export function toLocalDateISO(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return '';
  const trimmed = isoOrDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return trimmed.slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function dedupeById<T extends { id: string }>(rows: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of rows) {
    if (!row || !row.id || seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(row);
  }
  return out;
}

export function sanitizeCodePrefix(prefix: string | undefined, fallback: string): string {
  const clean = (prefix ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  return clean || fallback;
}

export function formatSequentialCode(prefix: string, seq: number, digits = 4): string {
  const num = Math.max(0, Math.floor(seq));
  return `${prefix}-${String(num).padStart(digits, '0')}`;
}

export function generateNextItemCode(
  existingCodes: string[],
  customPrefix?: string,
  currentCounter = 0
): { code: string; nextCounter: number } {
  const prefix = sanitizeCodePrefix(customPrefix, 'INV-SKL');
  const codeSet = new Set(existingCodes.map((c) => c.trim().toUpperCase()));
  let seq = Math.max(0, Math.floor(currentCounter)) + 1;
  let candidate = formatSequentialCode(prefix, seq, 4);
  while (codeSet.has(candidate.toUpperCase())) {
    seq += 1;
    candidate = formatSequentialCode(prefix, seq, 4);
  }
  return { code: candidate, nextCounter: seq };
}

export function generateNextRoomCode(
  existingCodes: string[],
  customPrefix?: string,
  currentCounter = 0
): { code: string; nextCounter: number } {
  const prefix = sanitizeCodePrefix(customPrefix, 'R');
  const codeSet = new Set(existingCodes.map((c) => c.trim().toUpperCase()));
  let seq = Math.max(0, Math.floor(currentCounter)) + 1;
  let candidate = formatSequentialCode(prefix, seq, 4);
  while (codeSet.has(candidate.toUpperCase())) {
    seq += 1;
    candidate = formatSequentialCode(prefix, seq, 4);
  }
  return { code: candidate, nextCounter: seq };
}

export function generateRoomCode(
  existingCodes: string[],
  customPrefix?: string,
  currentCounter = 0
): string {
  return generateNextRoomCode(existingCodes, customPrefix, currentCounter).code;
}

export function extractHighestSequentialNumber(
  codes: string[],
  customPrefix?: string
): number {
  let maxSeq = 0;
  const prefix = customPrefix ? sanitizeCodePrefix(customPrefix, '') : '';
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const strictRegex = escapedPrefix
    ? new RegExp(`^${escapedPrefix}-0*(\\d+)$`, 'i')
    : null;
  const fallbackRegex = /-0*(\d+)$/;

  for (const raw of codes) {
    const code = String(raw ?? '').trim().toUpperCase();
    if (!code) continue;
    const strictMatch = strictRegex ? code.match(strictRegex) : null;
    if (strictMatch) {
      const n = Number.parseInt(strictMatch[1], 10);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      continue;
    }
    const fallbackMatch = code.match(fallbackRegex);
    if (fallbackMatch) {
      const n = Number.parseInt(fallbackMatch[1], 10);
      if (Number.isFinite(n) && n > maxSeq && n < 1000000) maxSeq = n;
    }
  }
  return maxSeq;
}

export interface BatchCodeConflictResolution {
  code: string;
  wasConflict: boolean;
  originalCode: string;
  originalPrefix: string;
  newPrefix: string;
}

export function splitCodePrefixAndNumber(
  rawCode: string,
  fallbackPrefix: string
): { prefix: string; seqDigits: string; seqNumber: number | null } {
  const clean = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  const safeFallback = sanitizeCodePrefix(fallbackPrefix, 'INV');
  if (!clean) {
    return { prefix: safeFallback, seqDigits: '', seqNumber: null };
  }

  const hyphenMatch = clean.match(/^(.+?)-(\d+)$/);
  if (hyphenMatch) {
    const prefix = sanitizeCodePrefix(hyphenMatch[1], safeFallback);
    const digits = hyphenMatch[2];
    const num = Number.parseInt(digits, 10);
    return {
      prefix,
      seqDigits: digits,
      seqNumber: Number.isFinite(num) ? num : null,
    };
  }

  const trailingDigitsMatch = clean.match(/^([A-Z0-9_-]*?[A-Z_])(\d+)$/);
  if (trailingDigitsMatch) {
    const prefix = sanitizeCodePrefix(trailingDigitsMatch[1], safeFallback);
    const digits = trailingDigitsMatch[2];
    const num = Number.parseInt(digits, 10);
    return {
      prefix,
      seqDigits: digits,
      seqNumber: Number.isFinite(num) ? num : null,
    };
  }

  return {
    prefix: sanitizeCodePrefix(clean, safeFallback),
    seqDigits: '',
    seqNumber: null,
  };
}

function stripBatchSuffixFromPrefix(prefix: string): string {
  return prefix.replace(/-(?:IMP|B)\d*$/i, '') || prefix;
}

/**
 * Resolves numbering conflicts when an imported asset or room code already exists
 * in the local database or earlier in the same import batch.
 * Automatically assigns a smart, collision-free new prefix (cached per original prefix
 * within the batch so imported items maintain consistent sequential numbering).
 */
export function resolveImportCodeConflict(options: {
  explicitCode: string;
  usedCodesLower: Set<string>;
  defaultPrefix: string;
  batchPrefixMap: Map<string, string>;
  seqDigitsWidth?: number;
}): BatchCodeConflictResolution {
  const cleanOriginal = options.explicitCode.trim().toUpperCase();
  const { prefix: origPrefix, seqDigits, seqNumber } = splitCodePrefixAndNumber(
    cleanOriginal,
    options.defaultPrefix
  );

  if (cleanOriginal && !options.usedCodesLower.has(cleanOriginal.toLowerCase())) {
    return {
      code: cleanOriginal,
      wasConflict: false,
      originalCode: cleanOriginal,
      originalPrefix: origPrefix,
      newPrefix: origPrefix,
    };
  }

  const baseRoot = stripBatchSuffixFromPrefix(origPrefix);
  const width = Math.max(options.seqDigitsWidth ?? 4, seqDigits.length || 0);
  const existingPrefixesUpper = new Set<string>();
  for (const existing of options.usedCodesLower) {
    const idx = existing.lastIndexOf('-');
    if (idx > 0) {
      existingPrefixesUpper.add(existing.slice(0, idx).toUpperCase());
    }
  }

  let targetPrefix = options.batchPrefixMap.get(origPrefix);
  if (!targetPrefix) {
    // Pick the first smart new prefix that is not yet used in the local DB
    const candidates: string[] = [`${baseRoot}-IMP`];
    for (let batchIdx = 2; batchIdx <= 99; batchIdx++) {
      candidates.push(`${baseRoot}-IMP${batchIdx}`);
    }

    for (const candidate of candidates) {
      const candidateUpper = candidate.toUpperCase();
      const testSeq = seqNumber !== null ? seqNumber : 1;
      const testCode = formatSequentialCode(candidateUpper, testSeq, width);
      if (
        !existingPrefixesUpper.has(candidateUpper) &&
        !options.usedCodesLower.has(testCode.toLowerCase())
      ) {
        targetPrefix = candidateUpper;
        break;
      }
    }

    if (!targetPrefix) {
      targetPrefix = `${baseRoot}-B${Date.now().toString(36).slice(-3).toUpperCase()}`;
    }
    options.batchPrefixMap.set(origPrefix, targetPrefix);
  }

  // Try preserving original sequential number under the new prefix first
  let seq = seqNumber !== null && seqNumber > 0 ? seqNumber : 1;
  let candidateCode = formatSequentialCode(targetPrefix, seq, width);
  if (options.usedCodesLower.has(candidateCode.toLowerCase())) {
    // Advance to next available number under this smart prefix
    const maxUnderPrefix = extractHighestSequentialNumber(
      Array.from(options.usedCodesLower),
      targetPrefix
    );
    seq = Math.max(1, maxUnderPrefix + 1);
    candidateCode = formatSequentialCode(targetPrefix, seq, width);
    while (options.usedCodesLower.has(candidateCode.toLowerCase())) {
      seq += 1;
      candidateCode = formatSequentialCode(targetPrefix, seq, width);
    }
  }

  return {
    code: candidateCode,
    wasConflict: true,
    originalCode: cleanOriginal,
    originalPrefix: origPrefix,
    newPrefix: targetPrefix,
  };
}

export const MAX_PHOTO_SIZE_MB = 5;
export const MAX_RAW_PHOTO_INPUT_MB = 25;

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

export function validateImageFileSize(
  file: File,
  maxMb = MAX_PHOTO_SIZE_MB
): { ok: boolean; message?: string } {
  const maxBytes = maxMb * 1024 * 1024;
  if (file.size > maxBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      message: `Ukuran file foto melebihi batas (maksimal ${maxMb} MB). File yang Anda pilih berukuran ${sizeMb} MB. Silakan pilih foto dengan ukuran lebih kecil.`,
    };
  }
  return { ok: true };
}

export async function compressImageFile(
  file: File,
  maxDimension = 800,
  quality = 0.78,
  maxMb = MAX_PHOTO_SIZE_MB
): Promise<string> {
  // Terima foto resolusi tinggi langsung dari kamera HP (hingga 25 MB) lalu kompres otomatis;
  // batas maxMb (5 MB) divalidasi pada hasil akhir yang akan disimpan/diunggah.
  const rawLimitMb = Math.max(MAX_RAW_PHOTO_INPUT_MB, maxMb * 5);
  const rawCheck = validateImageFileSize(file, rawLimitMb);
  if (!rawCheck.ok) {
    throw new Error(
      `Ukuran file foto mentah terlalu besar (${(file.size / (1024 * 1024)).toFixed(1)} MB, batas input ${rawLimitMb} MB).`
    );
  }

  return new Promise((resolve, reject) => {
    const canUseObjectUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
    const decodeSource = (src: string, revoke?: () => void) => {
      const img = new Image();
      img.onerror = () => {
        revoke?.();
        reject(new Error('Format gambar tidak valid atau belum didukung browser.'));
      };
      img.onload = () => {
        let { width, height } = img;
        revoke?.();
        if (!width || !height) {
          reject(new Error('Dimensi gambar tidak terbaca.'));
          return;
        }
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDimension) / width));
            width = maxDimension;
          } else {
            width = Math.max(1, Math.round((width * maxDimension) / height));
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia untuk memproses gambar.'));
          return;
        }

        const preferPng = file.type === 'image/png';
        if (!preferPng) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);

        const maxBytes = maxMb * 1024 * 1024;
        let dataUrl = canvas.toDataURL(preferPng ? 'image/png' : 'image/jpeg', quality);

        // Jika PNG terlalu besar (> 1 MB), konversi ke JPEG agar hemat kuota & cepat diunggah
        if (preferPng && estimateDataUrlBytes(dataUrl) > Math.min(maxBytes, 1024 * 1024)) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        // Turunkan kualitas bertahap bila hasil kompresi masih melampaui maxMb
        if (estimateDataUrlBytes(dataUrl) > maxBytes) {
          for (const fallbackQuality of [0.65, 0.5, 0.35]) {
            dataUrl = canvas.toDataURL('image/jpeg', Math.min(quality, fallbackQuality));
            if (estimateDataUrlBytes(dataUrl) <= maxBytes) break;
          }
        }

        const finalBytes = estimateDataUrlBytes(dataUrl);
        if (finalBytes > maxBytes) {
          const finalMb = (finalBytes / (1024 * 1024)).toFixed(1);
          reject(
            new Error(
              `Ukuran foto setelah dikompresi (${finalMb} MB) masih melebihi batas maksimal ${maxMb} MB.`
            )
          );
          return;
        }

        resolve(dataUrl);
      };
      img.src = src;
    };

    if (canUseObjectUrl) {
      const objectUrl = URL.createObjectURL(file);
      decodeSource(objectUrl, () => URL.revokeObjectURL(objectUrl));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => decodeSource(String(reader.result));
    reader.readAsDataURL(file);
  });
}

interface SarprasNotificationBridge {
  isSupported: () => boolean;
  getPermissionStatus: () => string;
  requestPermission: () => string;
  showNotification: (title: string, body: string, id?: number) => boolean;
  syncReminder: (enabled: boolean, dueCount: number, summaryBody: string) => void;
}

function getNativeNotificationBridge(): SarprasNotificationBridge | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { SarprasNotificationBridge?: SarprasNotificationBridge };
  return win.SarprasNotificationBridge ?? null;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  const nativeBridge = getNativeNotificationBridge();
  if (nativeBridge) {
    const current = nativeBridge.getPermissionStatus();
    if (current === 'granted') {
      return 'granted';
    }
    return await new Promise<NotificationPermission>((resolve) => {
      let settled = false;
      const onResult = (ev: Event) => {
        if (settled) return;
        settled = true;
        window.removeEventListener('mast3r-notif-permission', onResult);
        const detail = (ev as CustomEvent<{ granted?: boolean }>).detail;
        resolve(detail?.granted ? 'granted' : 'denied');
      };
      window.addEventListener('mast3r-notif-permission', onResult);
      const immediate = nativeBridge.requestPermission();
      if (immediate === 'granted') {
        settled = true;
        window.removeEventListener('mast3r-notif-permission', onResult);
        resolve('granted');
        return;
      }
      window.setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('mast3r-notif-permission', onResult);
        const latest = nativeBridge.getPermissionStatus();
        resolve(latest === 'granted' ? 'granted' : 'denied');
      }, 15000);
    });
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  return await Notification.requestPermission();
}

export function sendMaintenanceNotification(title: string, body: string, id = 1001): void {
  const nativeBridge = getNativeNotificationBridge();
  if (nativeBridge) {
    try {
      nativeBridge.showNotification(title, body, id);
    } catch {
      // Ignore bridge error
    }
    return;
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const iconPath = resolveAppPath('pwa-192x192.png');

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => {
        if (reg && typeof reg.showNotification === 'function') {
          return reg.showNotification(title, {
            body,
            icon: iconPath,
            badge: iconPath,
            tag: `mast3r-${id}`,
          });
        }
        throw new Error('No SW showNotification');
      })
      .catch(() => {
        try {
          new Notification(title, {
            body,
            icon: iconPath,
            badge: iconPath,
          });
        } catch {
          // Ignore restricted notification contexts (e.g. Android Chrome non-SW)
        }
      });
    return;
  }

  try {
    new Notification(title, {
      body,
      icon: iconPath,
      badge: iconPath,
    });
  } catch {
    // Ignore restricted notification contexts
  }
}

export function syncNativeMaintenanceReminder(
  enabled: boolean,
  dueCount: number,
  summaryBody: string
): void {
  const nativeBridge = getNativeNotificationBridge();
  if (!nativeBridge || typeof nativeBridge.syncReminder !== 'function') return;
  try {
    nativeBridge.syncReminder(enabled, dueCount, summaryBody);
  } catch {
    // Ignore native reminder sync error
  }
}

const REMINDER_PUSH_STORAGE_KEY = 'mast3r_last_maintenance_push_date';

export function triggerScheduledMaintenancePushReminders(options: {
  enabled: boolean;
  items: InventoryItem[];
  reminderDaysBefore: number;
  force?: boolean;
}): { sent: boolean; dueCount: number; message: string } {
  const dueItems = options.items.filter((item) => {
    const st = getMaintenanceStatus(item, options.reminderDaysBefore);
    return st.urgency === 'overdue' || st.urgency === 'due-soon';
  });

  if (dueItems.length === 0) {
    syncNativeMaintenanceReminder(options.enabled, 0, '');
    return {
      sent: false,
      dueCount: 0,
      message: 'Tidak ada aset yang jatuh tempo atau mendekati jadwal perawatan saat ini.',
    };
  }

  const overdueCount = dueItems.filter(
    (item) => getMaintenanceStatus(item, options.reminderDaysBefore).urgency === 'overdue'
  ).length;
  const dueSoonCount = dueItems.length - overdueCount;
  const previewNames = dueItems
    .slice(0, 3)
    .map((i) => i.name)
    .join(', ');
  const suffix = dueItems.length > 3 ? ` (+${dueItems.length - 3} lainnya)` : '';
  const summaryBody = `${
    overdueCount > 0 ? `${overdueCount} terlambat/jatuh tempo` : ''
  }${overdueCount > 0 && dueSoonCount > 0 ? ', ' : ''}${
    dueSoonCount > 0 ? `${dueSoonCount} mendekati jadwal` : ''
  }: ${previewNames}${suffix}`;

  syncNativeMaintenanceReminder(options.enabled, dueItems.length, summaryBody);

  if (!options.enabled) {
    return {
      sent: false,
      dueCount: dueItems.length,
      message: 'Notifikasi pengingat perawatan sedang dinonaktifkan.',
    };
  }

  const today = todayISO();
  if (!options.force && typeof window !== 'undefined') {
    try {
      const lastDate = window.localStorage.getItem(REMINDER_PUSH_STORAGE_KEY);
      if (lastDate === `${today}:${dueItems.length}`) {
        return {
          sent: false,
          dueCount: dueItems.length,
          message: 'Pengingat hari ini sudah dikirim sebelumnya.',
        };
      }
    } catch {
      // Ignore storage access errors
    }
  }

  sendMaintenanceNotification(
    `Pengingat Perawatan Aset (${dueItems.length} Unit)`,
    summaryBody,
    2026
  );

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(REMINDER_PUSH_STORAGE_KEY, `${today}:${dueItems.length}`);
    } catch {
      // Ignore storage errors
    }
  }

  return {
    sent: true,
    dueCount: dueItems.length,
    message: `Notifikasi pengingat dikirim untuk ${dueItems.length} aset.`,
  };
}

/**
 * Preserves leading '0' on Indonesian phone/WhatsApp numbers for UI, Excel & Google Sheets storage.
 * Recovers stripped leading zero when Sheets/Excel stored '0812...' as numeric '812...'.
 */
export function normalizePhonePreserveLeadingZero(raw: unknown): string {
  const cleaned = String(raw ?? '')
    .replace(/^'+/, '')
    .trim();
  if (!cleaned) return '';
  const digitsOnly = cleaned.replace(/[^0-9]/g, '');
  // If numeric stripping in Sheets turned '08123456789' into '8123456789'
  if (/^8\d{7,13}$/.test(cleaned)) {
    return `0${cleaned}`;
  }
  if (!cleaned.startsWith('0') && !cleaned.startsWith('+') && /^8\d{7,13}$/.test(digitsOnly)) {
    return `0${digitsOnly}`;
  }
  return cleaned;
}

/**
 * Normalizes Indonesian phone/WhatsApp numbers into international WhatsApp format ('628...', without '+' or leading '0').
 */
export function normalizeWhatsAppInternational(raw: unknown): string {
  let digits = String(raw ?? '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.replace(/^0+/, '');
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('620')) {
    return `62${digits.slice(2).replace(/^0+/, '')}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Normalizes legacy 'mas-t3r' / 'MAST3R' spreadsheet or app names into 'MAS.T3R'.
 */
export function normalizeLegacyBrandTitle(raw: string | null | undefined, fallback = 'MAS.T3R'): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return fallback;
  if (/^(database[\s._-]*)?(mas[\s._-]*t3r|mast3r)$/i.test(trimmed)) {
    return 'MAS.T3R';
  }
  return trimmed;
}

export function sortLocationsByNumber<T extends { code: string; name: string }>(
  list: T[]
): T[] {
  return [...list].sort((a, b) => {
    const codeA = (a.code || '').trim();
    const codeB = (b.code || '').trim();
    if (codeA && !codeB) return -1;
    if (!codeA && codeB) return 1;
    if (codeA && codeB) {
      const codeCmp = codeA.localeCompare(codeB, 'id', {
        numeric: true,
        sensitivity: 'base',
      });
      if (codeCmp !== 0) return codeCmp;
    }
    return (a.name || '').localeCompare(b.name || '', 'id', {
      numeric: true,
      sensitivity: 'base',
    });
  });
}


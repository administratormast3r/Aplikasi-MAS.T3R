import {
  AssignedRole,
  StoredUserRecord,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types/inventory';
import {
  generateId,
  normalizeLegacyBrandTitle,
  normalizePhonePreserveLeadingZero,
} from './utils';

const SESSION_KEY = 'mast3r_auth_session_v1';
const SHEET_CONN_KEY = 'mast3r_sheet_connection_v1';

export interface PersistedSession {
  uid: string;
  email: string;
  signedInAt: string;
}

export interface PersistedSheetConnection {
  spreadsheetId: string | null;
  spreadsheetTitle: string | null;
  appsScriptUrl: string | null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Pure-JS SHA-256 fallback for insecure HTTP / older WebViews where crypto.subtle may be absent
function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    try {
      const data = new TextEncoder().encode(input);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return bytesToHex(new Uint8Array(buf));
    } catch {
      return sha256FallbackHex(input);
    }
  }
  return sha256FallbackHex(input);
}

function randomSaltHex(lenBytes = 12): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(lenBytes);
    crypto.getRandomValues(buf);
    return bytesToHex(buf);
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  const salt = randomSaltHex(12);
  const digest = await sha256Hex(`${salt}:${plainPassword}`);
  return `$sha256$${salt}$${digest}`;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(
  plainPassword: string,
  storedHash: string | undefined
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (!storedHash) return { valid: false, needsRehash: false };
  const trimmedStored = storedHash.trim();
  if (!trimmedStored) return { valid: false, needsRehash: false };

  if (trimmedStored.startsWith('$sha256$')) {
    const parts = trimmedStored.split('$');
    if (parts.length !== 4) return { valid: false, needsRehash: false };
    const [, , salt, expectedHex] = parts;
    const actualHex = await sha256Hex(`${salt}:${plainPassword}`);
    return {
      valid: constantTimeEquals(actualHex, expectedHex),
      needsRehash: false,
    };
  }

  // Compatibility: Admin entered initial password directly in Google Spreadsheet / AppSheet row
  return {
    valid: constantTimeEquals(plainPassword, trimmedStored),
    needsRehash: true,
  };
}

export async function createUserRecord(params: {
  email: string;
  displayName: string;
  password: string;
  role: AssignedRole | UserRole;
  status?: UserStatus;
  phoneNumber?: string;
}): Promise<StoredUserRecord> {
  const now = new Date().toISOString();
  const cleanEmail = params.email.trim().toLowerCase();
  const passwordHash = params.password ? await hashPassword(params.password) : '';
  const cleanPhone = normalizePhonePreserveLeadingZero(params.phoneNumber ?? '');
  return {
    uid: generateId('usr'),
    email: cleanEmail,
    displayName: params.displayName.trim() || cleanEmail.split('@')[0] || 'Pengguna',
    phoneNumber: cleanPhone,
    whatsappNumber: cleanPhone,
    role: params.role,
    status: params.status ?? (params.role === 'pending' ? 'pending' : 'active'),
    passwordHash,
    createdAt: now,
    updatedAt: now,
  };
}

export async function authenticateSpreadsheetUser(
  email: string,
  password: string,
  users: StoredUserRecord[]
): Promise<{ user: StoredUserRecord; upgradedHash?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Alamat email wajib diisi.');
  }
  if (!password) {
    throw new Error('Kata sandi wajib diisi.');
  }

  const found = users.find((u) => u.email.trim().toLowerCase() === cleanEmail);
  if (!found) {
    throw new Error(
      'Akun tidak ditemukan. Pastikan akun sudah dibuat Admin di Google Spreadsheet / AppSheet atau tarik data terbaru dari Spreadsheet.'
    );
  }

  const { valid, needsRehash } = await verifyPassword(password, found.passwordHash);
  if (!valid) {
    if (!found.passwordHash) {
      throw new Error(
        'Akun ini belum memiliki kata sandi di Spreadsheet. Minta Admin mengatur kata sandi di menu Pengguna & Role atau tab Pengguna di Google Sheets.'
      );
    }
    throw new Error('Email atau kata sandi salah.');
  }

  if (found.status === 'suspended') {
    throw new Error('Akun Anda sedang dinonaktifkan oleh Admin.');
  }

  if (needsRehash) {
    const upgradedHash = await hashPassword(password);
    return {
      user: { ...found, passwordHash: upgradedHash, updatedAt: new Date().toISOString() },
      upgradedHash,
    };
  }

  return { user: found };
}

export function getStoredSession(): PersistedSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSession>;
    if (!parsed.uid || !parsed.email) return null;
    return {
      uid: String(parsed.uid),
      email: String(parsed.email),
      signedInAt: String(parsed.signedInAt || ''),
    };
  } catch {
    return null;
  }
}

export function setStoredSession(user: Pick<UserProfile, 'uid' | 'email'>): void {
  if (typeof window === 'undefined') return;
  try {
    const session: PersistedSession = {
      uid: user.uid,
      email: user.email,
      signedInAt: new Date().toISOString(),
    };
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const DEFAULT_PERSISTED_SHEET_CONNECTION: PersistedSheetConnection = {
  spreadsheetId: '1xpsU04z91VYnOVeHaB5Ap6Nkgp5gwMzuaWDRK-NEeKI',
  spreadsheetTitle: 'database-spreadsheet-mast3r-2026-11-30',
  appsScriptUrl:
    'https://script.google.com/macros/s/AKfycbzluIDq6vX9OEPGHW4Ub5alemtZXNCB6-yr8KErI4dEuDkYzi6RZyQzCTq1ZiLVGDnpYg/exec',
};

export function getStoredSheetConnection(): PersistedSheetConnection {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PERSISTED_SHEET_CONNECTION };
  }
  try {
    const raw = window.localStorage.getItem(SHEET_CONN_KEY);
    if (!raw) return { ...DEFAULT_PERSISTED_SHEET_CONNECTION };
    const parsed = JSON.parse(raw) as Partial<PersistedSheetConnection>;
    return {
      spreadsheetId: parsed.spreadsheetId ? String(parsed.spreadsheetId) : DEFAULT_PERSISTED_SHEET_CONNECTION.spreadsheetId,
      spreadsheetTitle: parsed.spreadsheetTitle
        ? normalizeLegacyBrandTitle(String(parsed.spreadsheetTitle))
        : DEFAULT_PERSISTED_SHEET_CONNECTION.spreadsheetTitle,
      appsScriptUrl: parsed.appsScriptUrl ? String(parsed.appsScriptUrl) : DEFAULT_PERSISTED_SHEET_CONNECTION.appsScriptUrl,
    };
  } catch {
    return { ...DEFAULT_PERSISTED_SHEET_CONNECTION };
  }
}

export async function syncSheetConnectionToServer(conn: PersistedSheetConnection): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await fetch('./api/server-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        spreadsheetId: conn.spreadsheetId || '',
        spreadsheetTitle: conn.spreadsheetTitle || '',
        appsScriptUrl: conn.appsScriptUrl || '',
      }),
    });
  } catch {
    // Ignore network error
  }
}

export async function fetchServerSheetConnection(): Promise<PersistedSheetConnection> {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_PERSISTED_SHEET_CONNECTION };
  }
  try {
    const res = await fetch('./api/server-config');
    if (!res.ok) return { ...DEFAULT_PERSISTED_SHEET_CONNECTION };
    const data = await res.json();
    if (data.ok && data.config) {
      return {
        spreadsheetId: data.config.spreadsheetId
          ? String(data.config.spreadsheetId)
          : DEFAULT_PERSISTED_SHEET_CONNECTION.spreadsheetId,
        spreadsheetTitle: data.config.spreadsheetTitle
          ? normalizeLegacyBrandTitle(String(data.config.spreadsheetTitle))
          : DEFAULT_PERSISTED_SHEET_CONNECTION.spreadsheetTitle,
        appsScriptUrl: data.config.appsScriptUrl
          ? String(data.config.appsScriptUrl)
          : DEFAULT_PERSISTED_SHEET_CONNECTION.appsScriptUrl,
      };
    }
  } catch {
    // Ignore
  }
  return { ...DEFAULT_PERSISTED_SHEET_CONNECTION };
}

export function saveStoredSheetConnection(conn: PersistedSheetConnection): void {
  if (typeof window === 'undefined') return;
  try {
    const cleanConn: PersistedSheetConnection = {
      ...conn,
      spreadsheetTitle: conn.spreadsheetTitle
        ? normalizeLegacyBrandTitle(conn.spreadsheetTitle)
        : null,
    };
    window.localStorage.setItem(SHEET_CONN_KEY, JSON.stringify(cleanConn));
    void syncSheetConnectionToServer(cleanConn);
  } catch {
    // Ignore storage errors
  }
}

import {
  AppSettings,
  InventoryItem,
  ItemCategory,
  ItemCondition,
  LocationRoom,
  MaintenanceLog,
  MaintenanceType,
  ReportSignatorySettings,
  RoomCategory,
  StoredUserRecord,
  UserRole,
  UserStatus,
} from '../types/inventory';
import { isValidAppsScriptUrl } from './appsScriptTemplate';
import { TAB_NAMES } from './googleSheets';
import { dedupeById, normalizePhonePreserveLeadingZero } from './utils';

export function buildSpreadsheetRows(payload: {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users?: StoredUserRecord[];
}) {
  const roomRows: (string | number)[][] = [
    [
      'ID',
      'Kode Ruangan',
      'Nama Ruangan',
      'Kategori',
      'Lantai',
      'Penanggung Jawab (PIC)',
      'Catatan',
      'Dibuat',
      'Diperbarui',
    ],
    ...payload.locations.map((r) => [
      r.id,
      r.code,
      r.name,
      r.category,
      r.floor,
      r.picName,
      r.notes,
      r.createdAt,
      r.updatedAt,
    ]),
  ];

  const itemRows: (string | number)[][] = [
    [
      'ID',
      'Kode Aset',
      'Nama Aset',
      'Merek / Tipe',
      'Kategori',
      'ID Ruangan',
      'Jumlah',
      'Satuan',
      'Kondisi',
      'Tanggal Perolehan',
      'Harga Satuan',
      'Interval Servis (Hari)',
      'Servis Terakhir',
      'Jadwal Servis Berikutnya',
      'Catatan',
      'ID Foto Drive',
      'Link Foto Drive',
      'Dibuat',
      'Diperbarui',
      'Foto Lokal (Base64)',
      'Aset Lama',
    ],
    ...payload.items.map((i) => [
      i.id,
      i.code,
      i.name,
      i.brandModel,
      i.category,
      i.locationId,
      i.quantity,
      i.unit,
      i.condition,
      i.acquiredDate,
      i.unitPrice,
      i.maintenanceIntervalDays,
      i.lastMaintenanceDate ?? '',
      i.nextMaintenanceDate ?? '',
      i.notes,
      i.drivePhotoFileId ?? '',
      i.drivePhotoFileId
        ? `https://drive.google.com/file/d/${i.drivePhotoFileId}/view`
        : '',
      i.createdAt,
      i.updatedAt,
      i.photoDataUrl && i.photoDataUrl.length <= 48000 ? i.photoDataUrl : '',
      i.isLegacyAsset ? 'Ya' : 'Tidak',
    ]),
  ];

  const logRows: (string | number)[][] = [
    [
      'ID',
      'ID Aset',
      'Tanggal',
      'Jenis Perawatan',
      'Petugas / Teknisi',
      'Biaya (Rp)',
      'Kondisi Hasil',
      'Catatan',
      'Dibuat',
    ],
    ...payload.maintenanceLogs.map((l) => [
      l.id,
      l.itemId,
      l.date,
      l.type,
      l.technician,
      l.cost,
      l.resultCondition,
      l.notes,
      l.createdAt,
    ]),
  ];

  const sig = payload.settings.reportSignatures;
  const settingsRows: (string | number)[][] = [
    ['Kunci', 'Nilai'],
    ['appName', payload.settings.appName],
    ['schoolName', payload.settings.schoolName],
    ['schoolSubtitle', payload.settings.schoolSubtitle],
    ['reminderDaysBefore', payload.settings.reminderDaysBefore],
    [
      'autoSyncMinutes',
      payload.settings.autoSyncMinutes === 0
        ? 0
        : Math.max(0, Math.min(10080, Math.round(Number(payload.settings.autoSyncMinutes) || 5))),
    ],
    [
      'enableBrowserNotifications',
      payload.settings.enableBrowserNotifications ? 'true' : 'false',
    ],
    ['itemCodePrefix', payload.settings.itemCodePrefix ?? 'INV-SKL'],
    ['roomCodePrefix', payload.settings.roomCodePrefix ?? 'R'],
    ['itemCodeCounter', payload.settings.itemCodeCounter ?? 0],
    ['roomCodeCounter', payload.settings.roomCodeCounter ?? 0],
    ['roomCategories', JSON.stringify(payload.settings.roomCategories ?? [])],
    ['roomFloors', JSON.stringify(payload.settings.roomFloors ?? [])],
    ['itemCategories', JSON.stringify(payload.settings.itemCategories ?? [])],
    ['spreadsheetId', payload.settings.spreadsheetId ?? ''],
    ['spreadsheetTitle', payload.settings.spreadsheetTitle ?? ''],
    ['appsScriptUrl', payload.settings.appsScriptUrl ?? ''],
    ['driveFolderId', payload.settings.driveFolderId ?? ''],
    ['driveLogoFileId', payload.settings.driveLogoFileId ?? ''],
    [
      'customLogo',
      payload.settings.customLogo && payload.settings.customLogo.length <= 48000
        ? payload.settings.customLogo
        : '',
    ],
    [
      'reportSignaturesMeta',
      JSON.stringify({
        reportCity: sig?.reportCity ?? '',
        principalName: sig?.principalName ?? '',
        principalNip: sig?.principalNip ?? '',
        principalSignatureMode: sig?.principalSignatureMode ?? 'blank',
        vicePrincipalSarprasName: sig?.vicePrincipalSarprasName ?? '',
        vicePrincipalNip: sig?.vicePrincipalNip ?? '',
        vicePrincipalSignatureMode: sig?.vicePrincipalSignatureMode ?? 'blank',
        adminSarprasName: sig?.adminSarprasName ?? '',
        adminSarprasNip: sig?.adminSarprasNip ?? '',
        adminSarprasSignatureMode: sig?.adminSarprasSignatureMode ?? 'blank',
      }),
    ],
    [
      'principalSignatureImage',
      sig?.principalSignatureImage && sig.principalSignatureImage.length <= 48000
        ? sig.principalSignatureImage
        : '',
    ],
    [
      'vicePrincipalSignatureImage',
      sig?.vicePrincipalSignatureImage &&
      sig.vicePrincipalSignatureImage.length <= 48000
        ? sig.vicePrincipalSignatureImage
        : '',
    ],
    [
      'adminSarprasSignatureImage',
      sig?.adminSarprasSignatureImage && sig.adminSarprasSignatureImage.length <= 48000
        ? sig.adminSarprasSignatureImage
        : '',
    ],
    ['lastSyncedAt', payload.settings.lastSyncedAt ?? ''],
    ['updatedAt', payload.settings.updatedAt],
  ];

  const userRows: (string | number)[][] = [
    [
      'UID',
      'Email',
      'Nama Lengkap',
      'Nomor WhatsApp',
      'Role',
      'Status',
      'Password_Hash',
      'Dibuat',
      'Diperbarui',
    ],
    ...(payload.users ?? []).map((u) => [
      u.uid,
      u.email,
      u.displayName,
      normalizePhonePreserveLeadingZero(u.phoneNumber || u.whatsappNumber || ''),
      u.role,
      u.status,
      u.passwordHash ?? '',
      u.createdAt,
      u.updatedAt,
    ]),
  ];

  return { roomRows, itemRows, logRows, settingsRows, userRows };
}

function normalizeUserRole(raw: unknown): UserRole {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'admin' || s === 'administrator') return 'admin';
  if (s.includes('wakasek') || s.includes('wakil')) return 'wakasek_sarpras';
  if (s.includes('kepala') || s.includes('kepsek')) return 'kepala_sekolah';
  if (s.includes('petugas') || s.includes('sarpras') || s.includes('staff')) {
    return 'petugas_sarpras';
  }
  return 'pending';
}

function normalizeUserStatus(raw: unknown, role: UserRole): UserStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'suspended' || s === 'nonaktif' || s === 'inactive') return 'suspended';
  if (s === 'pending' || s === 'menunggu') return 'pending';
  if (s === 'active' || s === 'aktif') return role === 'pending' ? 'pending' : 'active';
  return role === 'pending' ? 'pending' : 'active';
}

export function parseUsersRows(userRows: string[][]): StoredUserRecord[] {
  if (userRows.length <= 1) return [];
  const headers = userRows[0].map((h) => String(h ?? '').trim().toLowerCase());
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const colUid = findCol(['uid', 'id']);
  const colEmail = findCol(['email']);
  const colName = findCol(['nama', 'name', 'display']);
  const colPhone = findCol(['wa', 'whatsapp', 'telepon', 'phone', 'hp', 'nomor']);
  const colRole = findCol(['role', 'peran', 'jabatan']);
  const colStatus = findCol(['status']);
  const colPass = findCol(['password', 'sandi', 'pin']);
  const colCreated = findCol(['dibuat', 'created']);
  const colUpdated = findCol(['diperbarui', 'updated']);

  const now = new Date().toISOString();
  const seenEmails = new Set<string>();
  const out: StoredUserRecord[] = [];

  for (let i = 1; i < userRows.length; i++) {
    const r = userRows[i];
    if (!r) continue;
    const emailIdx = colEmail !== -1 ? colEmail : 1;
    const email = String(r[emailIdx] ?? '').trim().toLowerCase();
    if (!email || !email.includes('@') || seenEmails.has(email)) continue;
    seenEmails.add(email);

    const uid =
      (colUid !== -1 ? String(r[colUid] ?? '').trim() : String(r[0] ?? '').trim()) ||
      `usr-${email.replace(/[^a-z0-9]/g, '').slice(0, 12)}-${i}`;
    const displayName =
      (colName !== -1 ? String(r[colName] ?? '').trim() : String(r[2] ?? '').trim()) ||
      email.split('@')[0];
    const phoneNumber =
      colPhone !== -1 ? normalizePhonePreserveLeadingZero(r[colPhone]) : '';
    const role = normalizeUserRole(colRole !== -1 ? r[colRole] : r[4] ?? r[3]);
    const status = normalizeUserStatus(colStatus !== -1 ? r[colStatus] : r[5] ?? r[4], role);
    const passwordHash =
      colPass !== -1 ? String(r[colPass] ?? '').trim() : String(r[6] ?? r[5] ?? '').trim();

    out.push({
      uid,
      email,
      displayName,
      phoneNumber,
      whatsappNumber: phoneNumber,
      role,
      status,
      passwordHash,
      createdAt: String((colCreated !== -1 ? r[colCreated] : r[7] ?? r[6]) || now),
      updatedAt: String((colUpdated !== -1 ? r[colUpdated] : r[8] ?? r[7]) || now),
    });
  }

  return out;
}

export function parseTableData(
  roomRows: string[][],
  itemRows: string[][],
  logRows: string[][],
  settingsRows: string[][],
  currentItems: InventoryItem[],
  userRows: string[][] = []
): {
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  settingsPatch: Partial<AppSettings>;
  users: StoredUserRecord[];
} {
  const localPhotoMap = new Map(currentItems.map((i) => [i.id, i.photoDataUrl]));
  const now = new Date().toISOString();

  // Support both 9-column (without Gedung) and legacy 10-column (with Gedung) sheets
  const roomHeaders = (roomRows[0] ?? []).map((h) => String(h ?? '').trim().toLowerCase());
  const hasGedungHeader = roomHeaders.some((h) => h.includes('gedung'));

  const locations: LocationRoom[] = dedupeById(
    roomRows
      .slice(1)
      .filter((r) => r[0] && r[2])
      .map((r) => {
        const isTenCol = hasGedungHeader || r.length >= 10;
        return {
          id: String(r[0]),
          code: String(r[1] || ''),
          name: String(r[2] || ''),
          category: (r[3] as RoomCategory) || 'Kelas',
          building: '',
          floor: String((isTenCol ? r[5] : r[4]) || ''),
          picName: String((isTenCol ? r[6] : r[5]) || ''),
          notes: String((isTenCol ? r[7] : r[6]) || ''),
          createdAt: String((isTenCol ? r[8] : r[7]) || now),
          updatedAt: String((isTenCol ? r[9] : r[8]) || now),
        };
      })
  );

  const parseSheetNumber = (raw: unknown, fallback = 0): number => {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    const s = String(raw ?? '').replace(/rp/gi, '').replace(/\s+/g, '').trim();
    if (!s) return fallback;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
      const num = Number(s.replace(/\./g, '').replace(',', '.'));
      return Number.isFinite(num) ? num : fallback;
    }
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
      const num = Number(s.replace(/,/g, ''));
      return Number.isFinite(num) ? num : fallback;
    }
    const num = Number(s.replace(/,/g, '.'));
    return Number.isFinite(num) ? num : fallback;
  };

  const items: InventoryItem[] = dedupeById(
    itemRows
      .slice(1)
      .filter((r) => r[0] && r[2])
      .map((r) => {
        const id = String(r[0]);
        const drivePhotoFileId = r[15] && !String(r[15]).includes(' ') ? String(r[15]) : null;
        const inlinePhoto =
          r[19] && String(r[19]).trim().startsWith('data:image/')
            ? String(r[19]).trim()
            : null;
        const legacyRaw = String(r[20] ?? '').trim().toLowerCase();
        const isLegacyAsset =
          legacyRaw === 'ya' || legacyRaw === 'true' || legacyRaw === '1' || legacyRaw === 'yes';
        return {
          id,
          code: String(r[1] || ''),
          name: String(r[2] || ''),
          brandModel: String(r[3] || ''),
          category: (r[4] as ItemCategory) || 'Lainnya',
          locationId: String(r[5] || ''),
          quantity: Math.max(1, Math.round(parseSheetNumber(r[6], 1))),
          unit: String(r[7] || 'Unit'),
          condition: (r[8] as ItemCondition) || 'Baik',
          acquiredDate: String(r[9] || ''),
          unitPrice: isLegacyAsset ? 0 : Math.max(0, Math.round(parseSheetNumber(r[10], 0))),
          isLegacyAsset,
          maintenanceIntervalDays: Math.max(0, Math.round(parseSheetNumber(r[11], 0))),
          lastMaintenanceDate: r[12] ? String(r[12]) : null,
          nextMaintenanceDate: r[13] ? String(r[13]) : null,
          notes: String(r[14] || ''),
          drivePhotoFileId,
          photoDataUrl: inlinePhoto ?? localPhotoMap.get(id) ?? null,
          createdAt: String(r[17] || r[16] || now),
          updatedAt: String(r[18] || r[17] || now),
        };
      })
  );

  const maintenanceLogs: MaintenanceLog[] = dedupeById(
    logRows
      .slice(1)
      .filter((r) => r[0] && r[1])
      .map((r) => ({
        id: String(r[0]),
        itemId: String(r[1]),
        date: String(r[2] || ''),
        type: (r[3] as MaintenanceType) || 'Rutin',
        technician: String(r[4] || ''),
        cost: Math.max(0, Math.round(parseSheetNumber(r[5], 0))),
        resultCondition: (r[6] as ItemCondition) || 'Baik',
        notes: String(r[7] || ''),
        createdAt: String(r[8] || now),
      }))
  );

  const settingsPatch: Partial<AppSettings> = {};
  let parsedSigMeta: Partial<ReportSignatorySettings> | null = null;
  let principalImg: string | null = null;
  let vicePrincipalImg: string | null = null;
  let adminSarprasImg: string | null = null;

  for (const row of settingsRows.slice(1)) {
    const key = row[0];
    const val = row[1];
    if (key === 'appName' && val) settingsPatch.appName = String(val);
    if (key === 'schoolName' && val) settingsPatch.schoolName = String(val);
    if (key === 'schoolSubtitle' && val !== undefined)
      settingsPatch.schoolSubtitle = String(val);
    if (key === 'reminderDaysBefore' && val)
      settingsPatch.reminderDaysBefore = Math.max(1, Number(val) || 14);
    if (key === 'autoSyncMinutes' && val !== undefined && val !== '') {
      const parsedMin = Math.round(Number(val));
      settingsPatch.autoSyncMinutes = Number.isFinite(parsedMin)
        ? Math.max(0, Math.min(10080, parsedMin))
        : 5;
    }
    if (key === 'enableBrowserNotifications' && val !== undefined && val !== '')
      settingsPatch.enableBrowserNotifications = String(val).toLowerCase() === 'true';
    if (key === 'itemCodePrefix' && val)
      settingsPatch.itemCodePrefix = String(val);
    if (key === 'roomCodePrefix' && val)
      settingsPatch.roomCodePrefix = String(val);
    if (key === 'itemCodeCounter' && val !== undefined && val !== '')
      settingsPatch.itemCodeCounter = Math.max(0, Number(val) || 0);
    if (key === 'roomCodeCounter' && val !== undefined && val !== '')
      settingsPatch.roomCodeCounter = Math.max(0, Number(val) || 0);
    if (key === 'appsScriptUrl' && val && isValidAppsScriptUrl(String(val)))
      settingsPatch.appsScriptUrl = String(val).trim();
    if (key === 'driveFolderId' && val)
      settingsPatch.driveFolderId = String(val).trim();
    if (key === 'driveLogoFileId' && val)
      settingsPatch.driveLogoFileId = String(val).trim();
    if (key === 'lastSyncedAt' && val)
      settingsPatch.lastSyncedAt = String(val).trim();
    if (
      key === 'customLogo' &&
      val &&
      (String(val).trim().startsWith('data:image/') ||
        String(val).trim().startsWith('/'))
    ) {
      settingsPatch.customLogo = String(val).trim();
    }
    if (key === 'roomCategories' && val) {
      try {
        const parsed = JSON.parse(String(val));
        if (Array.isArray(parsed) && parsed.length > 0) {
          settingsPatch.roomCategories = parsed.map(String);
        }
      } catch {
        // Ignore malformed JSON
      }
    }
    if (key === 'roomFloors' && val) {
      try {
        const parsed = JSON.parse(String(val));
        if (Array.isArray(parsed) && parsed.length > 0) {
          settingsPatch.roomFloors = parsed.map(String);
        }
      } catch {
        // Ignore malformed JSON
      }
    }
    if (key === 'itemCategories' && val) {
      try {
        const parsed = JSON.parse(String(val));
        if (Array.isArray(parsed) && parsed.length > 0) {
          settingsPatch.itemCategories = parsed.map(String);
        }
      } catch {
        // Ignore malformed JSON
      }
    }
    if (key === 'reportSignaturesMeta' && val) {
      try {
        const parsed = JSON.parse(String(val)) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object') {
          parsedSigMeta = {
            reportCity: String(parsed.reportCity ?? ''),
            principalName: String(parsed.principalName ?? ''),
            principalNip: String(parsed.principalNip ?? ''),
            principalSignatureMode:
              parsed.principalSignatureMode === 'image' ||
              parsed.principalSignatureMode === 'qr'
                ? parsed.principalSignatureMode
                : 'blank',
            vicePrincipalSarprasName: String(parsed.vicePrincipalSarprasName ?? ''),
            vicePrincipalNip: String(parsed.vicePrincipalNip ?? ''),
            vicePrincipalSignatureMode:
              parsed.vicePrincipalSignatureMode === 'image' ||
              parsed.vicePrincipalSignatureMode === 'qr'
                ? parsed.vicePrincipalSignatureMode
                : 'blank',
            adminSarprasName: String(parsed.adminSarprasName ?? ''),
            adminSarprasNip: String(parsed.adminSarprasNip ?? ''),
            adminSarprasSignatureMode:
              parsed.adminSarprasSignatureMode === 'image' ||
              parsed.adminSarprasSignatureMode === 'qr'
                ? parsed.adminSarprasSignatureMode
                : 'blank',
          };
        }
      } catch {
        // Ignore malformed JSON
      }
    }
    if (
      key === 'principalSignatureImage' &&
      val &&
      String(val).trim().startsWith('data:image/')
    ) {
      principalImg = String(val).trim();
    }
    if (
      key === 'vicePrincipalSignatureImage' &&
      val &&
      String(val).trim().startsWith('data:image/')
    ) {
      vicePrincipalImg = String(val).trim();
    }
    if (
      key === 'adminSarprasSignatureImage' &&
      val &&
      String(val).trim().startsWith('data:image/')
    ) {
      adminSarprasImg = String(val).trim();
    }
  }

  if (parsedSigMeta || principalImg || vicePrincipalImg || adminSarprasImg) {
    settingsPatch.reportSignatures = {
      reportCity: parsedSigMeta?.reportCity ?? '',
      principalName: parsedSigMeta?.principalName ?? '',
      principalNip: parsedSigMeta?.principalNip ?? '',
      principalSignatureMode: parsedSigMeta?.principalSignatureMode ?? 'blank',
      principalSignatureImage: principalImg,
      vicePrincipalSarprasName: parsedSigMeta?.vicePrincipalSarprasName ?? '',
      vicePrincipalNip: parsedSigMeta?.vicePrincipalNip ?? '',
      vicePrincipalSignatureMode:
        parsedSigMeta?.vicePrincipalSignatureMode ?? 'blank',
      vicePrincipalSignatureImage: vicePrincipalImg,
      adminSarprasName: parsedSigMeta?.adminSarprasName ?? '',
      adminSarprasNip: parsedSigMeta?.adminSarprasNip ?? '',
      adminSarprasSignatureMode:
        parsedSigMeta?.adminSarprasSignatureMode ?? 'blank',
      adminSarprasSignatureImage: adminSarprasImg,
    };
  }

  const users = parseUsersRows(userRows);

  return { locations, items, maintenanceLogs, settingsPatch, users };
}

function parseGvizResponse(text: string): string[][] {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) return [];
  const json = JSON.parse(text.slice(start, end + 1)) as {
    status?: string;
    table?: {
      cols?: { label?: string }[];
      rows?: { c?: ({ v?: unknown; f?: string } | null)[] }[];
    };
  };
  if (json.status === 'error' || !json.table) return [];

  const header = (json.table.cols ?? []).map((c) => String(c.label ?? ''));
  const rows = (json.table.rows ?? []).map((row) =>
    (row.c ?? []).map((cell) => {
      if (!cell || cell.v === null || cell.v === undefined) return '';
      return String(cell.f ?? cell.v);
    })
  );
  return header.some(Boolean) ? [header, ...rows] : rows;
}

async function fetchPublicTab(spreadsheetId: string, sheetName: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    spreadsheetId
  )}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const text = await res.text();
  if (text.includes('accounts.google.com') || text.includes('<!DOCTYPE html>')) {
    throw new Error(
      'Spreadsheet belum dibagikan untuk umum. Setel akses Bagikan → "Siapa saja yang memiliki link dapat melihat" di Google Sheets.'
    );
  }
  return parseGvizResponse(text);
}

export async function readPublicUsersFromSpreadsheet(
  spreadsheetId: string
): Promise<StoredUserRecord[]> {
  let userRows = await fetchPublicTab(spreadsheetId, TAB_NAMES.USERS);
  if (userRows.length === 0) {
    userRows = await fetchPublicTab(spreadsheetId, 'Users');
  }
  return parseUsersRows(userRows);
}

export async function readPublicSpreadsheetById(
  spreadsheetId: string,
  currentItems: InventoryItem[]
): Promise<{
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  settingsPatch: Partial<AppSettings>;
  users: StoredUserRecord[];
}> {
  const [roomRows, asetRows, logRows, settingsRows, userRows] = await Promise.all([
    fetchPublicTab(spreadsheetId, TAB_NAMES.ROOMS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.ITEMS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.LOGS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.SETTINGS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.USERS),
  ]);

  let itemRows = asetRows;
  if (itemRows.length === 0) {
    itemRows = await fetchPublicTab(spreadsheetId, 'Barang');
  }

  let resolvedUserRows = userRows;
  if (resolvedUserRows.length === 0) {
    resolvedUserRows = await fetchPublicTab(spreadsheetId, 'Users');
  }

  if (
    roomRows.length === 0 &&
    itemRows.length === 0 &&
    resolvedUserRows.length === 0
  ) {
    throw new Error(
      `Tab "${TAB_NAMES.ROOMS}", "${TAB_NAMES.ITEMS}", atau "${TAB_NAMES.USERS}" belum ditemukan atau masih kosong di spreadsheet ini.`
    );
  }

  return parseTableData(
    roomRows,
    itemRows,
    logRows,
    settingsRows,
    currentItems,
    resolvedUserRows
  );
}

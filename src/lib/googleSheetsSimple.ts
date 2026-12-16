import {
  ActivityCategory,
  ActivityLog,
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
import {
  dedupeById,
  generateId,
  getMaintenanceStatus,
  normalizePhonePreserveLeadingZero,
} from './utils';

export function extractDriveFileId(raw?: string | null): string | null {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return null;
  const urlMatch =
    trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) return urlMatch[1];
  if (!trimmed.includes(' ') && !trimmed.includes('/')) {
    return trimmed;
  }
  return null;
}

export function getDriveAssetThumbnailUrl(fileId: string, size = 1000): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId.trim())}&sz=w${size}`;
}

export function resolveAssetPhotoSrc(
  item?: Pick<InventoryItem, 'photoDataUrl' | 'drivePhotoFileId'> | null,
  size = 1000
): string | null {
  if (!item) return null;
  if (item.photoDataUrl && item.photoDataUrl.startsWith('data:image/')) {
    return item.photoDataUrl;
  }
  if (item.drivePhotoFileId && item.drivePhotoFileId.trim()) {
    return getDriveAssetThumbnailUrl(item.drivePhotoFileId, size);
  }
  return null;
}

export interface PhotoSyncStats {
  readyToSendCount: number;
  syncedDriveCount: number;
  totalWithPhotoCount: number;
  readyItems: InventoryItem[];
}

export function getPhotoSyncStats(items: InventoryItem[]): PhotoSyncStats {
  const readyItems: InventoryItem[] = [];
  let syncedDriveCount = 0;
  let totalWithPhotoCount = 0;

  for (const item of items) {
    const hasLocalPhoto = Boolean(
      item.photoDataUrl && item.photoDataUrl.startsWith('data:image/')
    );
    const hasDrivePhoto = Boolean(item.drivePhotoFileId && item.drivePhotoFileId.trim());
    if (hasDrivePhoto) {
      syncedDriveCount += 1;
    }
    if (hasLocalPhoto && !hasDrivePhoto) {
      readyItems.push(item);
    }
    if (hasLocalPhoto || hasDrivePhoto) {
      totalWithPhotoCount += 1;
    }
  }

  return {
    readyToSendCount: readyItems.length,
    syncedDriveCount,
    totalWithPhotoCount,
    readyItems,
  };
}

export function buildSpreadsheetRows(payload: {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users?: StoredUserRecord[];
  activityLogs?: ActivityLog[];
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

  const locationNameMap = new Map(payload.locations.map((r) => [r.id, r.name]));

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
      'Nama Ruangan',
      'Kode Yayasan',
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
      i.isLegacyAsset ? 0 : i.unitPrice,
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
      !i.drivePhotoFileId && i.photoDataUrl && i.photoDataUrl.length <= 240000
        ? i.photoDataUrl
        : '',
      i.isLegacyAsset ? 'Ya' : 'Tidak',
      locationNameMap.get(i.locationId) ?? '',
      i.foundationCode?.trim() ?? '',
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
    [
      'principalQrImage',
      sig?.principalQrImage && sig.principalQrImage.length <= 48000
        ? sig.principalQrImage
        : '',
    ],
    [
      'vicePrincipalQrImage',
      sig?.vicePrincipalQrImage && sig.vicePrincipalQrImage.length <= 48000
        ? sig.vicePrincipalQrImage
        : '',
    ],
    [
      'adminSarprasQrImage',
      sig?.adminSarprasQrImage && sig.adminSarprasQrImage.length <= 48000
        ? sig.adminSarprasQrImage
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
      String(u.uid ?? '').trim(),
      String(u.email ?? '').trim(),
      String(u.displayName ?? '').trim(),
      normalizePhonePreserveLeadingZero(u.phoneNumber || u.whatsappNumber || ''),
      String(u.role ?? 'pending').trim(),
      String(u.status ?? 'pending').trim(),
      String(u.passwordHash ?? ''),
      String(u.createdAt ?? ''),
      String(u.updatedAt ?? ''),
    ]),
  ];

  const sortedActivities = [...(payload.activityLogs ?? [])]
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 2500);

  const activityRows: (string | number)[][] = [
    [
      'ID',
      'Waktu',
      'Pengguna',
      'Role',
      'Kategori',
      'Aksi',
      'Jenis Objek',
      'Nama Target',
      'ID Target',
      'Detail Aktivitas',
    ],
    ...sortedActivities.map((act) => [
      String(act.id ?? '').trim(),
      String(act.timestamp ?? '').trim(),
      String(act.userName ?? '').trim(),
      String(act.userRole ?? 'admin').trim(),
      String(act.category ?? 'settings').trim(),
      String(act.action ?? '').trim(),
      String(act.targetType ?? '').trim(),
      String(act.targetName ?? '').trim(),
      String(act.targetId ?? '').trim(),
      String(act.details ?? '').trim(),
    ]),
  ];

  return { roomRows, itemRows, logRows, settingsRows, userRows, activityRows };
}

export function buildSpreadsheetSummaryTabs(payload: {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
}) {
  const locationMap = new Map(payload.locations.map((r) => [r.id, r]));

  const nameMap = new Map<
    string,
    {
      name: string;
      categories: Set<string>;
      roomNames: Set<string>;
      entryCount: number;
      totalUnits: number;
      goodUnits: number;
      careUnits: number;
      brokenUnits: number;
      totalValue: number;
    }
  >();

  for (const item of payload.items) {
    const cleanName = item.name.trim() || 'Tanpa Nama';
    const key = cleanName.toLowerCase();
    const acc = nameMap.get(key) || {
      name: cleanName,
      categories: new Set<string>(),
      roomNames: new Set<string>(),
      entryCount: 0,
      totalUnits: 0,
      goodUnits: 0,
      careUnits: 0,
      brokenUnits: 0,
      totalValue: 0,
    };

    if (item.category) acc.categories.add(item.category);
    const rName = locationMap.get(item.locationId)?.name;
    if (rName) acc.roomNames.add(rName);

    const qty = Math.max(0, item.quantity || 0);
    const val = item.isLegacyAsset ? 0 : Math.max(0, item.unitPrice || 0);
    acc.entryCount += 1;
    acc.totalUnits += qty;
    acc.totalValue += qty * val;
    if (item.condition === 'Baik') acc.goodUnits += qty;
    else if (item.condition === 'Perlu Perawatan') acc.careUnits += qty;
    else acc.brokenUnits += qty;

    nameMap.set(key, acc);
  }

  const sortedNames = Array.from(nameMap.values()).sort(
    (a, b) => b.totalUnits - a.totalUnits || a.name.localeCompare(b.name, 'id')
  );

  const itemNameSummaryRows: (string | number)[][] = [
    [
      'Nama Aset',
      'Kategori',
      'Jumlah Entri',
      'Jumlah Ruangan',
      'Total Unit',
      'Baik',
      'Perlu Perawatan',
      'Rusak',
      'Total Nilai (Rp)',
      'Daftar Ruangan',
    ],
    ...sortedNames.map((r) => [
      r.name,
      r.categories.size > 0 ? Array.from(r.categories).join(', ') : 'Lainnya',
      r.entryCount,
      r.roomNames.size,
      r.totalUnits,
      r.goodUnits,
      r.careUnits,
      r.brokenUnits,
      r.totalValue,
      r.roomNames.size > 0 ? Array.from(r.roomNames).join(', ') : '-',
    ]),
  ];

  const reminderDays = payload.settings.reminderDaysBefore || 14;
  const urgencyRank: Record<string, number> = {
    overdue: 0,
    'due-soon': 1,
    scheduled: 2,
    none: 3,
  };
  const scheduledItems = payload.items
    .filter((item) => item.maintenanceIntervalDays > 0 || Boolean(item.nextMaintenanceDate))
    .map((item) => ({
      item,
      status: getMaintenanceStatus(item, reminderDays),
    }))
    .sort((a, b) => {
      const rankDiff =
        (urgencyRank[a.status.urgency] ?? 9) - (urgencyRank[b.status.urgency] ?? 9);
      if (rankDiff !== 0) return rankDiff;
      return (a.item.nextMaintenanceDate ?? '9999-12-31').localeCompare(
        b.item.nextMaintenanceDate ?? '9999-12-31'
      );
    });

  const serviceScheduleRows: (string | number)[][] = [
    [
      'Kode Aset',
      'Kode Yayasan',
      'Nama Aset',
      'Merek / Tipe',
      'Ruangan',
      'Kondisi',
      'Interval Servis (Hari)',
      'Servis Terakhir',
      'Jadwal Servis Berikutnya',
      'Status Perawatan',
    ],
    ...scheduledItems.map(({ item, status }) => [
      item.code,
      item.foundationCode?.trim() || '-',
      item.name,
      item.brandModel || '-',
      locationMap.get(item.locationId)?.name ?? '-',
      item.condition,
      item.maintenanceIntervalDays,
      item.lastMaintenanceDate ?? '',
      item.nextMaintenanceDate ?? '',
      status.label,
    ]),
  ];

  return { itemNameSummaryRows, serviceScheduleRows };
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
  const findCol = (candidates: string[]) => {
    for (const c of candidates) {
      const idx = headers.findIndex((h) => h === c);
      if (idx !== -1) return idx;
    }
    for (const c of candidates) {
      const idx = headers.findIndex((h) => h.includes(c));
      if (idx !== -1) return idx;
    }
    return -1;
  };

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

const VALID_ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'auth',
  'item',
  'room',
  'maintenance',
  'checklist',
  'report',
  'backup',
  'sync',
  'settings',
  'user',
];

function normalizeActivityCategory(raw: unknown): ActivityCategory {
  const s = String(raw ?? '').trim().toLowerCase();
  if ((VALID_ACTIVITY_CATEGORIES as string[]).includes(s)) {
    return s as ActivityCategory;
  }
  if (s.includes('login') || s.includes('auth') || s.includes('akun')) return 'auth';
  if (s.includes('ruang') || s.includes('room') || s.includes('lokasi')) return 'room';
  if (s.includes('rawat') || s.includes('servis') || s.includes('maint')) return 'maintenance';
  if (s.includes('check') || s.includes('bersih')) return 'checklist';
  if (s.includes('lapor') || s.includes('report') || s.includes('pdf')) return 'report';
  if (s.includes('backup') || s.includes('cadang') || s.includes('pulih')) return 'backup';
  if (s.includes('sync') || s.includes('sheet') || s.includes('sinkron')) return 'sync';
  if (s.includes('user') || s.includes('pengguna')) return 'user';
  if (s.includes('aset') || s.includes('item') || s.includes('barang')) return 'item';
  return 'settings';
}

export function parseActivityLogsRows(activityRows: string[][]): ActivityLog[] {
  if (activityRows.length <= 1) return [];
  const headers = activityRows[0].map((h) => String(h ?? '').trim().toLowerCase());
  const findCol = (candidates: string[], exclude: string[] = []) => {
    for (const c of candidates) {
      const idx = headers.findIndex((h) => h === c);
      if (idx !== -1) return idx;
    }
    for (const c of candidates) {
      const idx = headers.findIndex(
        (h) => h.includes(c) && !exclude.some((ex) => h.includes(ex))
      );
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colId = findCol(['id', 'uid'], ['target']);
  const colTime = findCol(['waktu', 'timestamp', 'tanggal', 'created']);
  const colUser = findCol(['pengguna', 'user', 'pelaku', 'nama pengguna']);
  const colRole = findCol(['role', 'peran', 'jabatan']);
  const colCat = findCol(['kategori', 'category']);
  const colAction = findCol(['aksi', 'action', 'aktivitas']);
  const colTargetType = findCol(['jenis objek', 'target type', 'jenis']);
  const colTargetName = findCol(['nama target', 'target name']);
  const colTargetId = findCol(['id target', 'target id']);
  const colDetails = findCol(['detail aktivitas', 'detail', 'keterangan', 'catatan']);

  const now = new Date().toISOString();
  const parsed: ActivityLog[] = [];

  for (let i = 1; i < activityRows.length; i++) {
    const r = activityRows[i];
    if (!r || r.every((c) => !String(c ?? '').trim())) continue;

    const action = String((colAction !== -1 ? r[colAction] : r[5]) || '').trim();
    const details = String((colDetails !== -1 ? r[colDetails] : r[9]) || '').trim();
    if (!action && !details) continue;

    const rawId = colId !== -1 ? String(r[colId] ?? '').trim() : String(r[0] ?? '').trim();
    const timestamp =
      String((colTime !== -1 ? r[colTime] : r[1]) || '').trim() || now;
    const userName =
      String((colUser !== -1 ? r[colUser] : r[2]) || '').trim() || 'Sistem';
    const userRole = normalizeUserRole(colRole !== -1 ? r[colRole] : r[3]);
    const category = normalizeActivityCategory(colCat !== -1 ? r[colCat] : r[4]);
    const targetType = String((colTargetType !== -1 ? r[colTargetType] : r[6]) || '').trim();
    const targetName = String((colTargetName !== -1 ? r[colTargetName] : r[7]) || '').trim();
    const targetId = String((colTargetId !== -1 ? r[colTargetId] : r[8]) || '').trim();

    parsed.push({
      id: rawId || generateId('act') || `act-${i}`,
      timestamp,
      userId: userName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24) || 'system',
      userName,
      userRole,
      category,
      action: action || 'Aktivitas Sistem',
      targetType: targetType || undefined,
      targetId: targetId || undefined,
      targetName: targetName || undefined,
      details: details || action,
    });
  }

  return dedupeById(parsed).sort((a, b) =>
    (b.timestamp || '').localeCompare(a.timestamp || '')
  );
}

export function parseTableData(
  roomRows: string[][],
  itemRows: string[][],
  logRows: string[][],
  settingsRows: string[][],
  currentItems: InventoryItem[],
  userRows: string[][] = [],
  activityRows: string[][] = []
): {
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  settingsPatch: Partial<AppSettings>;
  users: StoredUserRecord[];
  activityLogs: ActivityLog[];
} {
  const localItemMap = new Map(currentItems.map((i) => [i.id, i]));
  const now = new Date().toISOString();

  const parseSheetNumber = (raw: unknown, fallback = 0): number => {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    const s = String(raw ?? '')
      .replace(/rp/gi, '')
      .replace(/\s+/g, '')
      .replace(/(?:,-|\.-|-)$/g, '')
      .trim();
    if (!s) return fallback;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
      const num = Number(s.replace(/\./g, '').replace(',', '.'));
      return Number.isFinite(num) ? num : fallback;
    }
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
      const num = Number(s.replace(/,/g, ''));
      return Number.isFinite(num) ? num : fallback;
    }
    const num = Number(s.replace(/\.(?=\d{3}(?:\D|$))/g, '').replace(/,/g, '.'));
    return Number.isFinite(num) ? num : fallback;
  };

  // Support both 9-column, 10-column (with Gedung), and custom header configurations
  const roomHeaders = (roomRows[0] ?? []).map((h) => String(h ?? '').trim().toLowerCase());
  const hasGedungHeader = roomHeaders.some((h) => h.includes('gedung'));
  const findRoomCol = (candidates: string[], exclude: string[] = []) => {
    for (const c of candidates) {
      const idx = roomHeaders.findIndex((h) => h === c);
      if (idx !== -1) return idx;
    }
    for (const c of candidates) {
      const idx = roomHeaders.findIndex(
        (h) => h.includes(c) && !exclude.some((ex) => h.includes(ex))
      );
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colRoomId = findRoomCol(['id', 'uid']);
  const colRoomCode = findRoomCol(['kode ruangan', 'kode', 'code']);
  const colRoomName = findRoomCol(['nama ruangan', 'nama', 'ruangan', 'name'], ['id ', 'id_', 'kode ']);
  const colRoomCat = findRoomCol(['kategori', 'category']);
  const colRoomFloor = findRoomCol(['lantai', 'floor']);
  const colRoomPic = findRoomCol(['penanggung jawab', 'pj', 'pic', 'penanggung']);
  const colRoomNotes = findRoomCol(['catatan', 'keterangan', 'notes', 'deskripsi']);
  const colRoomCreated = findRoomCol(['dibuat', 'created']);
  const colRoomUpdated = findRoomCol(['diperbarui', 'updated']);

  const parsedLocations: LocationRoom[] = [];
  for (let i = 1; i < roomRows.length; i++) {
    const r = roomRows[i];
    if (!r || r.every((c) => !String(c ?? '').trim())) continue;
    const name = String((colRoomName !== -1 ? r[colRoomName] : r[2]) || '').trim();
    const code = String((colRoomCode !== -1 ? r[colRoomCode] : r[1]) || '').trim();
    if (!name && !code) continue;

    const rawId = colRoomId !== -1 ? String(r[colRoomId] ?? '').trim() : String(r[0] ?? '').trim();
    const id =
      rawId ||
      generateId('loc') ||
      `loc-${(code || name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || i}`;

    const isTenCol = hasGedungHeader || r.length >= 10;
    const floor = String((colRoomFloor !== -1 ? r[colRoomFloor] : (isTenCol ? r[5] : r[4])) || '');
    const picName = String((colRoomPic !== -1 ? r[colRoomPic] : (isTenCol ? r[6] : r[5])) || '');
    const notes = String((colRoomNotes !== -1 ? r[colRoomNotes] : (isTenCol ? r[7] : r[6])) || '');
    const createdAt = String((colRoomCreated !== -1 ? r[colRoomCreated] : (isTenCol ? r[8] : r[7])) || now);
    const updatedAt = String((colRoomUpdated !== -1 ? r[colRoomUpdated] : (isTenCol ? r[9] : r[8])) || now);
    const category = ((colRoomCat !== -1 ? r[colRoomCat] : r[3]) as RoomCategory) || 'Kelas';

    parsedLocations.push({
      id,
      code,
      name: name || code,
      category,
      building: '',
      floor,
      picName,
      notes,
      createdAt,
      updatedAt,
    });
  }
  const locations: LocationRoom[] = dedupeById(parsedLocations);

  const locMapById = new Map(locations.map((l) => [l.id, l]));
  const locMapByName = new Map(locations.map((l) => [l.name.toLowerCase().trim(), l]));
  const locMapByCode = new Map(locations.map((l) => [l.code.toLowerCase().trim(), l]));

  const itemHeaders = (itemRows[0] ?? []).map((h) => String(h ?? '').trim().toLowerCase());
  const findItemCol = (candidates: string[], exclude: string[] = []) => {
    for (const c of candidates) {
      const idx = itemHeaders.findIndex((h) => h === c);
      if (idx !== -1) return idx;
    }
    for (const c of candidates) {
      const idx = itemHeaders.findIndex(
        (h) => h.includes(c) && !exclude.some((ex) => h.includes(ex))
      );
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colItemId = findItemCol(['id', 'uid']);
  const colItemCode = findItemCol(['kode aset', 'kode barang', 'kode', 'code'], ['yayasan']);
  const colItemFoundationCode = findItemCol([
    'kode yayasan',
    'kode inv yayasan',
    'kode inventaris yayasan',
    'kode barang yayasan',
    'no inventaris yayasan',
    'foundation code',
  ]);
  const colItemName = findItemCol(['nama aset', 'nama barang', 'nama item', 'nama', 'name']);
  const colItemBrand = findItemCol(['merek / tipe', 'merek/tipe', 'merek', 'merk', 'tipe', 'brand', 'model']);
  const colItemCat = findItemCol(['kategori', 'category']);
  const colItemRoomId = findItemCol(['id ruangan', 'id_ruangan', 'ruangan id', 'id lokasi']);
  const colItemRoomName = findItemCol(['nama ruangan', 'ruangan', 'lokasi', 'room'], ['id ', 'id_', 'kode ']);
  const colItemQty = findItemCol(['jumlah', 'qty', 'quantity', 'total unit']);
  const colItemUnit = findItemCol(['satuan', 'unit']);
  const colItemCond = findItemCol(['kondisi', 'condition', 'keadaan']);
  const colItemAcquired = findItemCol(['tanggal perolehan', 'tgl perolehan', 'tanggal beli', 'perolehan', 'acquired']);
  const colItemPrice = findItemCol(['harga satuan', 'harga', 'price', 'nilai satuan']);
  const colItemInterval = findItemCol(['interval servis', 'interval', 'siklus servis', 'interval perawatan']);
  const colItemLastMaint = findItemCol(['servis terakhir', 'terakhir servis', 'last maintenance']);
  const colItemNextMaint = findItemCol(['jadwal servis', 'servis berikutnya', 'berikutnya', 'next maintenance']);
  const colItemNotes = findItemCol(['catatan', 'keterangan', 'notes', 'deskripsi']);
  const colItemDrivePhoto = findItemCol(['id foto drive', 'drive photo id', 'foto drive', 'id drive', 'drive photo']);
  const colItemInlinePhoto = findItemCol(['foto lokal', 'foto base64', 'photo base64']);
  const colItemLegacy = findItemCol(['aset lama', 'barang lama', 'legacy']);
  const colItemCreated = findItemCol(['dibuat', 'created']);
  const colItemUpdated = findItemCol(['diperbarui', 'updated']);

  const parsedItems: InventoryItem[] = [];
  for (let i = 1; i < itemRows.length; i++) {
    const r = itemRows[i];
    if (!r || r.every((c) => !String(c ?? '').trim())) continue;

    const name = String((colItemName !== -1 ? r[colItemName] : r[2]) || '').trim();
    const code = String((colItemCode !== -1 ? r[colItemCode] : r[1]) || '').trim();
    if (!name && !code) continue;

    const rawId = colItemId !== -1 ? String(r[colItemId] ?? '').trim() : String(r[0] ?? '').trim();
    const id =
      rawId ||
      generateId('itm') ||
      `itm-${(code || name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || i}`;

    const brandModel = String((colItemBrand !== -1 ? r[colItemBrand] : r[3]) || '').trim();
    const category = ((colItemCat !== -1 ? r[colItemCat] : r[4]) as ItemCategory) || 'Lainnya';

    let locationId = colItemRoomId !== -1 ? String(r[colItemRoomId] ?? '').trim() : String(r[5] ?? '').trim();
    const roomNameCandidate = colItemRoomName !== -1 ? String(r[colItemRoomName] ?? '').trim() : '';

    if (!locationId || !locMapById.has(locationId)) {
      const matchedByName =
        (roomNameCandidate ? locMapByName.get(roomNameCandidate.toLowerCase()) : null) ||
        (locationId ? locMapByName.get(locationId.toLowerCase()) : null) ||
        (locationId ? locMapByCode.get(locationId.toLowerCase()) : null);
      if (matchedByName) {
        locationId = matchedByName.id;
      } else if (locations.length > 0 && !locationId) {
        locationId = locations[0].id;
      }
    }

    const rawQty = colItemQty !== -1 ? r[colItemQty] : r[6];
    const quantity = Math.max(1, Math.round(parseSheetNumber(rawQty, 1)));
    const unit = String((colItemUnit !== -1 ? r[colItemUnit] : r[7]) || 'Unit').trim() || 'Unit';
    const condition = ((colItemCond !== -1 ? r[colItemCond] : r[8]) as ItemCondition) || 'Baik';
    const acquiredDate = String((colItemAcquired !== -1 ? r[colItemAcquired] : r[9]) || '').trim();

    const legacyRaw = String((colItemLegacy !== -1 ? r[colItemLegacy] : r[20]) ?? '').trim().toLowerCase();
    const isLegacyAsset =
      legacyRaw === 'ya' || legacyRaw === 'true' || legacyRaw === '1' || legacyRaw === 'yes';

    const rawPrice = colItemPrice !== -1 ? r[colItemPrice] : r[10];
    const unitPrice = isLegacyAsset ? 0 : Math.max(0, Math.round(parseSheetNumber(rawPrice, 0)));

    const rawInterval = colItemInterval !== -1 ? r[colItemInterval] : r[11];
    const maintenanceIntervalDays = Math.max(0, Math.round(parseSheetNumber(rawInterval, 0)));

    const lastMaintenanceDate =
      (colItemLastMaint !== -1 ? r[colItemLastMaint] : r[12])
        ? String(colItemLastMaint !== -1 ? r[colItemLastMaint] : r[12]).trim()
        : null;
    const nextMaintenanceDate =
      (colItemNextMaint !== -1 ? r[colItemNextMaint] : r[13])
        ? String(colItemNextMaint !== -1 ? r[colItemNextMaint] : r[13]).trim()
        : null;
    const notes = String((colItemNotes !== -1 ? r[colItemNotes] : r[14]) || '').trim();

    const rawDrivePhoto = colItemDrivePhoto !== -1 ? r[colItemDrivePhoto] : r[15];
    const drivePhotoFileId = extractDriveFileId(
      rawDrivePhoto !== undefined && rawDrivePhoto !== null ? String(rawDrivePhoto) : null
    );

    const rawInlinePhoto = colItemInlinePhoto !== -1 ? r[colItemInlinePhoto] : r[19];
    const inlinePhoto =
      rawInlinePhoto && String(rawInlinePhoto).trim().startsWith('data:image/')
        ? String(rawInlinePhoto).trim()
        : null;

    const createdAt = String(
      (colItemCreated !== -1 ? r[colItemCreated] : r[17] || r[16]) || now
    ).trim() || now;
    const updatedAt = String(
      (colItemUpdated !== -1 ? r[colItemUpdated] : r[18] || r[17]) || now
    ).trim() || now;

    const rawFoundationCode = String(
      (colItemFoundationCode !== -1 ? r[colItemFoundationCode] : r[22]) || ''
    ).trim();
    const foundationCode = rawFoundationCode === '-' ? '' : rawFoundationCode;

    const prevLocal = localItemMap.get(id);
    const canReuseLocalPhoto =
      Boolean(prevLocal?.photoDataUrl) &&
      (!drivePhotoFileId || prevLocal?.drivePhotoFileId === drivePhotoFileId);

    parsedItems.push({
      id,
      code,
      foundationCode,
      name: name || code,
      brandModel,
      category,
      locationId,
      quantity,
      unit,
      condition,
      acquiredDate,
      unitPrice,
      isLegacyAsset,
      maintenanceIntervalDays,
      lastMaintenanceDate: lastMaintenanceDate || null,
      nextMaintenanceDate: nextMaintenanceDate || null,
      notes,
      drivePhotoFileId,
      photoDataUrl: inlinePhoto ?? (canReuseLocalPhoto ? prevLocal?.photoDataUrl ?? null : null),
      createdAt,
      updatedAt,
    });
  }
  const items: InventoryItem[] = dedupeById(parsedItems);

  const logHeaders = (logRows[0] ?? []).map((h) => String(h ?? '').trim().toLowerCase());
  const findLogCol = (candidates: string[]) => {
    for (const c of candidates) {
      const idx = logHeaders.findIndex((h) => h === c);
      if (idx !== -1) return idx;
    }
    for (const c of candidates) {
      const idx = logHeaders.findIndex((h) => h.includes(c));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colLogId = findLogCol(['id', 'uid']);
  const colLogItemId = findLogCol(['id aset', 'id barang', 'item id', 'id_aset']);
  const colLogDate = findLogCol(['tanggal', 'tgl', 'date']);
  const colLogType = findLogCol(['jenis', 'type']);
  const colLogTech = findLogCol(['teknisi', 'petugas', 'technician']);
  const colLogCost = findLogCol(['biaya', 'cost', 'harga']);
  const colLogResult = findLogCol(['kondisi hasil', 'kondisi', 'hasil']);
  const colLogNotes = findLogCol(['catatan', 'keterangan', 'notes']);
  const colLogCreated = findLogCol(['dibuat', 'created']);

  const parsedLogs: MaintenanceLog[] = [];
  for (let i = 1; i < logRows.length; i++) {
    const r = logRows[i];
    if (!r || r.every((c) => !String(c ?? '').trim())) continue;
    const itemId = String((colLogItemId !== -1 ? r[colLogItemId] : r[1]) || '').trim();
    const date = String((colLogDate !== -1 ? r[colLogDate] : r[2]) || '').trim();
    if (!itemId && !date) continue;

    const rawId = colLogId !== -1 ? String(r[colLogId] ?? '').trim() : String(r[0] ?? '').trim();
    const id = rawId || generateId('log') || `log-${i}`;

    parsedLogs.push({
      id,
      itemId,
      date,
      type: ((colLogType !== -1 ? r[colLogType] : r[3]) as MaintenanceType) || 'Rutin',
      technician: String((colLogTech !== -1 ? r[colLogTech] : r[4]) || '').trim(),
      cost: Math.max(0, Math.round(parseSheetNumber(colLogCost !== -1 ? r[colLogCost] : r[5], 0))),
      resultCondition: ((colLogResult !== -1 ? r[colLogResult] : r[6]) as ItemCondition) || 'Baik',
      notes: String((colLogNotes !== -1 ? r[colLogNotes] : r[7]) || '').trim(),
      createdAt: String((colLogCreated !== -1 ? r[colLogCreated] : r[8]) || now),
    });
  }
  const maintenanceLogs: MaintenanceLog[] = dedupeById(parsedLogs);

  const settingsPatch: Partial<AppSettings> = {};
  let parsedSigMeta: Partial<ReportSignatorySettings> | null = null;
  let principalImg: string | null = null;
  let vicePrincipalImg: string | null = null;
  let adminSarprasImg: string | null = null;
  let principalQrImg: string | null = null;
  let vicePrincipalQrImg: string | null = null;
  let adminSarprasQrImg: string | null = null;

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
    if (key === 'spreadsheetId' && val)
      settingsPatch.spreadsheetId = String(val).trim();
    if (key === 'spreadsheetTitle' && val)
      settingsPatch.spreadsheetTitle = String(val).trim();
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
    if (
      key === 'principalQrImage' &&
      val &&
      String(val).trim().startsWith('data:image/')
    ) {
      principalQrImg = String(val).trim();
    }
    if (
      key === 'vicePrincipalQrImage' &&
      val &&
      String(val).trim().startsWith('data:image/')
    ) {
      vicePrincipalQrImg = String(val).trim();
    }
    if (
      key === 'adminSarprasQrImage' &&
      val &&
      String(val).trim().startsWith('data:image/')
    ) {
      adminSarprasQrImg = String(val).trim();
    }
  }

  if (
    parsedSigMeta ||
    principalImg ||
    vicePrincipalImg ||
    adminSarprasImg ||
    principalQrImg ||
    vicePrincipalQrImg ||
    adminSarprasQrImg
  ) {
    settingsPatch.reportSignatures = {
      reportCity: parsedSigMeta?.reportCity ?? '',
      principalName: parsedSigMeta?.principalName ?? '',
      principalNip: parsedSigMeta?.principalNip ?? '',
      principalSignatureMode: parsedSigMeta?.principalSignatureMode ?? 'blank',
      principalSignatureImage: principalImg,
      principalQrImage: principalQrImg,
      vicePrincipalSarprasName: parsedSigMeta?.vicePrincipalSarprasName ?? '',
      vicePrincipalNip: parsedSigMeta?.vicePrincipalNip ?? '',
      vicePrincipalSignatureMode:
        parsedSigMeta?.vicePrincipalSignatureMode ?? 'blank',
      vicePrincipalSignatureImage: vicePrincipalImg,
      vicePrincipalQrImage: vicePrincipalQrImg,
      adminSarprasName: parsedSigMeta?.adminSarprasName ?? '',
      adminSarprasNip: parsedSigMeta?.adminSarprasNip ?? '',
      adminSarprasSignatureMode:
        parsedSigMeta?.adminSarprasSignatureMode ?? 'blank',
      adminSarprasSignatureImage: adminSarprasImg,
      adminSarprasQrImage: adminSarprasQrImg,
    };
  }

  const users = parseUsersRows(userRows);
  const activityLogs = parseActivityLogsRows(activityRows);

  return { locations, items, maintenanceLogs, settingsPatch, users, activityLogs };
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
  activityLogs: ActivityLog[];
  hasActivitiesTab: boolean;
}> {
  const [roomRows, asetRows, logRows, settingsRows, userRows, activityRows] = await Promise.all([
    fetchPublicTab(spreadsheetId, TAB_NAMES.ROOMS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.ITEMS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.LOGS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.SETTINGS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.USERS),
    fetchPublicTab(spreadsheetId, TAB_NAMES.ACTIVITIES),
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

  const parsed = parseTableData(
    roomRows,
    itemRows,
    logRows,
    settingsRows,
    currentItems,
    resolvedUserRows,
    activityRows
  );

  return {
    ...parsed,
    hasActivitiesTab: activityRows.length > 0,
  };
}

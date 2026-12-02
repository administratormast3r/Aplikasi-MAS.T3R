import {
  AppSettings,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
} from '../types/inventory';
import {
  downloadDriveImageAsDataUrl,
  findOrCreateDriveFolder,
  moveFileIntoFolder,
  uploadImageDataUrlToDrive,
} from './googleDrive';
import { dedupeById, normalizeLegacyBrandTitle } from './utils';
import {
  buildSpreadsheetRows,
  buildSpreadsheetSummaryTabs,
  parseTableData,
} from './googleSheetsSimple';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_BASE = 'https://www.googleapis.com/drive/v3/files';

export const TAB_NAMES = {
  ROOMS: 'Ruangan',
  ITEMS: 'Aset',
  LOGS: 'Riwayat_Perawatan',
  SETTINGS: 'Pengaturan',
  USERS: 'Pengguna',
} as const;

export const SUMMARY_TAB_NAMES = {
  ITEM_NAME_SUMMARY: 'Rekap_Nama_Aset',
  SERVICE_SCHEDULE: 'Jadwal_Servis',
} as const;

export interface SpreadsheetSummary {
  id: string;
  name: string;
  modifiedTime?: string;
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

async function fetchJsonWithAuth<T>(
  url: string,
  accessToken: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      detail = errBody?.error?.message || detail;
    } catch {
      // Ignore json parse failure
    }
    if (res.status === 401) {
      throw new Error('Sesi Google Anda telah berakhir. Silakan berikan izin Google Sheets kembali.');
    }
    throw new Error(`Google Sheets API: ${detail}`);
  }

  return (await res.json()) as T;
}

export async function listAppSpreadsheets(
  accessToken: string
): Promise<SpreadsheetSummary[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const url = `${DRIVE_BASE}?q=${query}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=20`;
  const data = await fetchJsonWithAuth<{ files?: SpreadsheetSummary[] }>(
    url,
    accessToken
  );
  return data.files ?? [];
}

async function getSpreadsheetMetaFull(
  accessToken: string,
  spreadsheetId: string
): Promise<{
  title: string;
  sheets: { sheetId: number; title: string; hidden?: boolean }[];
}> {
  const url = `${SHEETS_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets.properties(sheetId,title,hidden)`;
  const data = await fetchJsonWithAuth<{
    properties?: { title?: string };
    sheets?: { properties?: { sheetId?: number; title?: string; hidden?: boolean } }[];
  }>(url, accessToken);

  return {
    title: normalizeLegacyBrandTitle(data.properties?.title, 'MAS.T3R'),
    sheets: (data.sheets ?? [])
      .map((s) => ({
        sheetId: Number(s.properties?.sheetId ?? 0),
        title: String(s.properties?.title ?? ''),
        hidden: Boolean(s.properties?.hidden),
      }))
      .filter((s) => Boolean(s.title)),
  };
}

export async function getSpreadsheetMeta(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; sheetTitles: string[] }> {
  const full = await getSpreadsheetMetaFull(accessToken, spreadsheetId);
  return {
    title: full.title,
    sheetTitles: full.sheets.map((s) => s.title),
  };
}

export async function createInventorySpreadsheet(
  accessToken: string,
  title: string,
  folderId?: string
): Promise<{ spreadsheetId: string; title: string; folderId: string }> {
  const targetFolderId =
    folderId || (await findOrCreateDriveFolder(accessToken, 'MAS.T3R - Database Sekolah'));

  const body = {
    properties: { title },
    sheets: [
      { properties: { title: TAB_NAMES.ITEMS } },
      { properties: { title: TAB_NAMES.ROOMS } },
      { properties: { title: TAB_NAMES.LOGS } },
      { properties: { title: TAB_NAMES.SETTINGS } },
      { properties: { title: TAB_NAMES.USERS } },
      { properties: { title: SUMMARY_TAB_NAMES.ITEM_NAME_SUMMARY } },
      { properties: { title: SUMMARY_TAB_NAMES.SERVICE_SCHEDULE } },
    ],
  };

  const data = await fetchJsonWithAuth<{
    spreadsheetId: string;
    properties?: { title?: string };
  }>(SHEETS_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  try {
    await moveFileIntoFolder(accessToken, data.spreadsheetId, targetFolderId);
  } catch {
    // Non-fatal if move fails on restricted folder
  }

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || title,
    folderId: targetFolderId,
  };
}

async function ensureRequiredTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<string> {
  const meta = await getSpreadsheetMetaFull(accessToken, spreadsheetId);
  const byLower = new Map(
    meta.sheets.map((s) => [s.title.trim().toLowerCase(), s])
  );
  const required = [
    TAB_NAMES.ITEMS,
    TAB_NAMES.ROOMS,
    TAB_NAMES.LOGS,
    TAB_NAMES.SETTINGS,
    TAB_NAMES.USERS,
    SUMMARY_TAB_NAMES.ITEM_NAME_SUMMARY,
    SUMMARY_TAB_NAMES.SERVICE_SCHEDULE,
  ];

  const requests: Record<string, unknown>[] = [];
  for (const canonical of required) {
    const existingSheet = byLower.get(canonical.toLowerCase());
    if (!existingSheet) {
      requests.push({ addSheet: { properties: { title: canonical } } });
    } else if (existingSheet.title !== canonical || existingSheet.hidden) {
      requests.push({
        updateSheetProperties: {
          properties: {
            sheetId: existingSheet.sheetId,
            title: canonical,
            hidden: false,
          },
          fields: 'title,hidden',
        },
      });
    }
  }

  if (requests.length > 0) {
    await fetchJsonWithAuth(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests }),
      }
    );
  }
  return meta.title;
}

export async function writeDatabaseToSheet(
  accessToken: string,
  spreadsheetId: string,
  payload: {
    settings: AppSettings;
    locations: LocationRoom[];
    items: InventoryItem[];
    maintenanceLogs: MaintenanceLog[];
    users?: StoredUserRecord[];
  }
): Promise<{
  spreadsheetTitle: string;
  driveFolderId: string | null;
  driveLogoFileId: string | null;
  updatedItems: InventoryItem[];
  uploadedMediaCount: number;
  userCount: number;
}> {
  const spreadsheetTitle = await ensureRequiredTabs(accessToken, spreadsheetId);

  let driveFolderId = payload.settings.driveFolderId ?? null;
  let driveLogoFileId = payload.settings.driveLogoFileId ?? null;
  let uploadedMediaCount = 0;
  let updatedItems: InventoryItem[] = [...payload.items];

  try {
    const resolvedDriveFolderId =
      driveFolderId ||
      (await findOrCreateDriveFolder(accessToken, 'MAS.T3R - Database Sekolah'));
    driveFolderId = resolvedDriveFolderId;
    const photosFolderId = await findOrCreateDriveFolder(
      accessToken,
      'Foto_Aset',
      resolvedDriveFolderId
    );

    if (
      payload.settings.customLogo &&
      payload.settings.customLogo.startsWith('data:image/')
    ) {
      try {
        driveLogoFileId = await uploadImageDataUrlToDrive(
          accessToken,
          photosFolderId,
          'logo-sekolah',
          payload.settings.customLogo,
          driveLogoFileId
        );
        uploadedMediaCount += 1;
      } catch {
        // Non-fatal: continue writing Sheets tabs
      }
    }

    const nextItems: InventoryItem[] = [];
    for (const item of payload.items) {
      if (
        item.photoDataUrl &&
        item.photoDataUrl.startsWith('data:image/') &&
        !item.drivePhotoFileId
      ) {
        try {
          const fileId = await uploadImageDataUrlToDrive(
            accessToken,
            photosFolderId,
            `${item.code}-${item.id}`,
            item.photoDataUrl,
            null
          );
          uploadedMediaCount += 1;
          nextItems.push({ ...item, drivePhotoFileId: fileId });
        } catch {
          nextItems.push(item);
        }
      } else {
        nextItems.push(item);
      }
    }
    updatedItems = nextItems;
  } catch {
    // Non-fatal if Drive API is unavailable/restricted; still write all Sheets tabs
  }

  const syncTimestamp = new Date().toISOString();
  const syncedSettings: AppSettings = {
    ...payload.settings,
    spreadsheetId,
    spreadsheetTitle,
    driveFolderId,
    driveLogoFileId,
    lastSyncedAt: syncTimestamp,
  };
  const { roomRows, itemRows, logRows, settingsRows, userRows } =
    buildSpreadsheetRows({
      settings: syncedSettings,
      locations: payload.locations,
      items: updatedItems,
      maintenanceLogs: payload.maintenanceLogs,
      users: payload.users,
    });
  const { itemNameSummaryRows, serviceScheduleRows } = buildSpreadsheetSummaryTabs({
    settings: syncedSettings,
    locations: payload.locations,
    items: updatedItems,
  });

  await fetchJsonWithAuth(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: [
          `'${TAB_NAMES.ROOMS}'!A1:Z5000`,
          `'${TAB_NAMES.ITEMS}'!A1:Z5000`,
          `'${TAB_NAMES.LOGS}'!A1:Z5000`,
          `'${TAB_NAMES.SETTINGS}'!A1:Z100`,
          `'${TAB_NAMES.USERS}'!A1:Z1000`,
          `'${SUMMARY_TAB_NAMES.ITEM_NAME_SUMMARY}'!A1:Z5000`,
          `'${SUMMARY_TAB_NAMES.SERVICE_SCHEDULE}'!A1:Z5000`,
        ],
      }),
    }
  );

  // Format sensitive Code, Date, & WhatsApp columns as Plain Text before writing values
  try {
    const fullMeta = await getSpreadsheetMetaFull(accessToken, spreadsheetId);
    const sheetByName = new Map(fullMeta.sheets.map((s) => [s.title, s.sheetId]));
    const textFormatRequests: Record<string, unknown>[] = [];
    const addTextRange = (
      sheetName: string,
      rowCount: number,
      startCol: number,
      endCol: number
    ) => {
      const sid = sheetByName.get(sheetName);
      if (sid === undefined) return;
      textFormatRequests.push({
        repeatCell: {
          range: {
            sheetId: sid,
            startRowIndex: 1,
            endRowIndex: Math.max(rowCount + 50, 200),
            startColumnIndex: startCol,
            endColumnIndex: endCol,
          },
          cell: { userEnteredFormat: { numberFormat: { type: 'TEXT' } } },
          fields: 'userEnteredFormat.numberFormat',
        },
      });
    };

    addTextRange(TAB_NAMES.USERS, userRows.length, 0, 9); // Seluruh kolom Pengguna sebagai teks biasa
    addTextRange(TAB_NAMES.ROOMS, roomRows.length, 1, 2); // Kode Ruangan
    addTextRange(TAB_NAMES.ITEMS, itemRows.length, 1, 2); // Kode Aset
    addTextRange(TAB_NAMES.ITEMS, itemRows.length, 9, 10); // Tanggal Perolehan
    addTextRange(TAB_NAMES.ITEMS, itemRows.length, 12, 14); // Servis Terakhir & Jadwal Berikutnya
    addTextRange(TAB_NAMES.LOGS, logRows.length, 2, 3); // Tanggal Servis
    addTextRange(SUMMARY_TAB_NAMES.SERVICE_SCHEDULE, serviceScheduleRows.length, 0, 1); // Kode Aset
    addTextRange(SUMMARY_TAB_NAMES.SERVICE_SCHEDULE, serviceScheduleRows.length, 6, 8); // Tanggal Servis

    if (textFormatRequests.length > 0) {
      await fetchJsonWithAuth(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({ requests: textFormatRequests }),
        }
      );
    }
  } catch {
    // Continue even if formatting call fails; RAW input preserves strings
  }

  await fetchJsonWithAuth(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: `'${TAB_NAMES.SETTINGS}'!A1`, values: settingsRows },
          { range: `'${SUMMARY_TAB_NAMES.ITEM_NAME_SUMMARY}'!A1`, values: itemNameSummaryRows },
        ],
      }),
    }
  );

  await fetchJsonWithAuth(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          { range: `'${TAB_NAMES.ROOMS}'!A1`, values: roomRows },
          { range: `'${TAB_NAMES.ITEMS}'!A1`, values: itemRows },
          { range: `'${TAB_NAMES.LOGS}'!A1`, values: logRows },
          { range: `'${TAB_NAMES.USERS}'!A1`, values: userRows },
          { range: `'${SUMMARY_TAB_NAMES.SERVICE_SCHEDULE}'!A1`, values: serviceScheduleRows },
        ],
      }),
    }
  );

  return {
    spreadsheetTitle,
    driveFolderId,
    driveLogoFileId,
    updatedItems,
    uploadedMediaCount,
    userCount: Math.max(0, userRows.length - 1),
  };
}

export async function readDatabaseFromSheet(
  accessToken: string,
  spreadsheetId: string,
  currentItems: InventoryItem[],
  currentLogoDataUrl: string | null
): Promise<{
  spreadsheetTitle: string;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  settingsPatch: Partial<AppSettings>;
  users: StoredUserRecord[];
  downloadedPhotoCount: number;
}> {
  const meta = await getSpreadsheetMeta(accessToken, spreadsheetId);
  const byLower = new Map(
    meta.sheetTitles.map((t) => [t.trim().toLowerCase(), t])
  );
  const findTab = (...candidates: string[]): string | undefined => {
    for (const c of candidates) {
      const hit = byLower.get(c.toLowerCase());
      if (hit) return hit;
    }
    return undefined;
  };

  const roomsTab = findTab(TAB_NAMES.ROOMS);
  const itemsTab = findTab(TAB_NAMES.ITEMS, 'Barang');
  const logsTab = findTab(TAB_NAMES.LOGS);
  const settingsTab = findTab(TAB_NAMES.SETTINGS);
  const usersTab = findTab(TAB_NAMES.USERS, 'Users');

  const rangesToRead: string[] = [];
  if (roomsTab) rangesToRead.push(`'${roomsTab}'!A1:J5000`);
  if (itemsTab) rangesToRead.push(`'${itemsTab}'!A1:V5000`);
  if (logsTab) rangesToRead.push(`'${logsTab}'!A1:I5000`);
  if (settingsTab) rangesToRead.push(`'${settingsTab}'!A1:B100`);
  if (usersTab) rangesToRead.push(`'${usersTab}'!A1:I1000`);

  if (rangesToRead.length === 0) {
    throw new Error(
      `Spreadsheet "${meta.title}" belum memiliki tab database MAS.T3R (${TAB_NAMES.ROOMS}, ${TAB_NAMES.ITEMS}, ${TAB_NAMES.LOGS}, ${TAB_NAMES.USERS}). Gunakan tombol "Kirim ke Spreadsheet" untuk menginisialisasi tab.`
    );
  }

  const rangeParams = rangesToRead
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&');

  const res = await fetchJsonWithAuth<{
    valueRanges?: { range: string; values?: string[][] }[];
  }>(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${rangeParams}`,
    accessToken
  );

  let roomRows: string[][] = [];
  let itemRows: string[][] = [];
  let logRows: string[][] = [];
  let settingsRows: string[][] = [];
  let userRows: string[][] = [];

  for (const vr of res.valueRanges ?? []) {
    const rows = vr.values ?? [];
    if (rows.length <= 1) continue;
    const rangeTabLower = (vr.range.split('!')[0] || '')
      .replace(/^'|'$/g, '')
      .trim()
      .toLowerCase();
    if (roomsTab && rangeTabLower === roomsTab.trim().toLowerCase()) {
      roomRows = rows;
    } else if (itemsTab && rangeTabLower === itemsTab.trim().toLowerCase()) {
      itemRows = rows;
    } else if (logsTab && rangeTabLower === logsTab.trim().toLowerCase()) {
      logRows = rows;
    } else if (settingsTab && rangeTabLower === settingsTab.trim().toLowerCase()) {
      settingsRows = rows;
    } else if (usersTab && rangeTabLower === usersTab.trim().toLowerCase()) {
      userRows = rows;
    }
  }

  const parsed = parseTableData(
    roomRows,
    itemRows,
    logRows,
    settingsRows,
    currentItems,
    userRows
  );

  const locations = dedupeById(parsed.locations);
  const items = dedupeById(parsed.items);
  const maintenanceLogs = dedupeById(parsed.maintenanceLogs);
  const settingsPatch = parsed.settingsPatch;
  const users = parsed.users;

  if (settingsPatch.driveLogoFileId && !settingsPatch.customLogo && !currentLogoDataUrl) {
    try {
      const logo = await downloadDriveImageAsDataUrl(
        accessToken,
        settingsPatch.driveLogoFileId
      );
      if (logo) settingsPatch.customLogo = logo;
    } catch {
      // Non-fatal
    }
  }

  let downloadedPhotoCount = 0;
  const pendingPullIndices = items
    .map((itm, idx) => (!itm.photoDataUrl && itm.drivePhotoFileId ? idx : -1))
    .filter((idx) => idx !== -1);

  for (let start = 0; start < pendingPullIndices.length; start += 4) {
    const batch = pendingPullIndices.slice(start, start + 4);
    await Promise.all(
      batch.map(async (idx) => {
        const itm = items[idx];
        if (!itm.drivePhotoFileId) return;
        try {
          const img = await downloadDriveImageAsDataUrl(
            accessToken,
            itm.drivePhotoFileId
          );
          if (img) {
            items[idx] = { ...itm, photoDataUrl: img };
            downloadedPhotoCount += 1;
          }
        } catch {
          // Non-fatal
        }
      })
    );
  }

  return {
    spreadsheetTitle: meta.title,
    locations,
    items,
    maintenanceLogs,
    settingsPatch,
    users,
    downloadedPhotoCount,
  };
}

export async function writeQuickRecapToSheet(
  accessToken: string,
  spreadsheetId: string,
  options: {
    sheetName: string;
    rows: (string | number)[][];
    writeMode: 'replace' | 'append';
  }
): Promise<{
  spreadsheetTitle: string;
  sheetName: string;
  writtenRowCount: number;
  spreadsheetUrl: string;
}> {
  const safeSheetName =
    options.sheetName.trim().replace(/[\\/?*\[\]:]/g, ' ').slice(0, 60) ||
    'Rekapitulasi_Cepat';

  const meta = await getSpreadsheetMeta(accessToken, spreadsheetId);
  const existingTabs = new Set(meta.sheetTitles);

  if (!existingTabs.has(safeSheetName)) {
    await fetchJsonWithAuth(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: [{ addSheet: { properties: { title: safeSheetName } } }],
        }),
      }
    );
  }

  if (options.writeMode === 'append') {
    const appendRows = existingTabs.has(safeSheetName)
      ? [[''], ...options.rows]
      : options.rows;
    const appendRange = encodeURIComponent(`'${safeSheetName}'!A1`);
    await fetchJsonWithAuth(
      `${SHEETS_BASE}/${encodeURIComponent(
        spreadsheetId
      )}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          values: appendRows,
        }),
      }
    );
  } else {
    const clearRange = encodeURIComponent(`'${safeSheetName}'!A1:Z10000`);
    await fetchJsonWithAuth(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${clearRange}:clear`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({}),
      }
    );

    const updateRange = `'${safeSheetName}'!A1`;
    await fetchJsonWithAuth(
      `${SHEETS_BASE}/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(updateRange)}?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          range: updateRange,
          values: options.rows,
        }),
      }
    );
  }

  return {
    spreadsheetTitle: meta.title,
    sheetName: safeSheetName,
    writtenRowCount: options.rows.length,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
      spreadsheetId
    )}/edit`,
  };
}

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
import { buildSpreadsheetRows, parseTableData } from './googleSheetsSimple';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE_BASE = 'https://www.googleapis.com/drive/v3/files';

export const TAB_NAMES = {
  ROOMS: 'Ruangan',
  ITEMS: 'Aset',
  LOGS: 'Riwayat_Perawatan',
  SETTINGS: 'Pengaturan',
  USERS: 'Pengguna',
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
): Promise<{ title: string; sheets: { sheetId: number; title: string }[] }> {
  const url = `${SHEETS_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets.properties(sheetId,title)`;
  const data = await fetchJsonWithAuth<{
    properties?: { title?: string };
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  }>(url, accessToken);

  return {
    title: normalizeLegacyBrandTitle(data.properties?.title, 'MAS.T3R'),
    sheets: (data.sheets ?? [])
      .map((s) => ({
        sheetId: Number(s.properties?.sheetId ?? 0),
        title: String(s.properties?.title ?? ''),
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
  const meta = await getSpreadsheetMeta(accessToken, spreadsheetId);
  const existing = new Set(meta.sheetTitles);
  const required = [
    TAB_NAMES.ITEMS,
    TAB_NAMES.ROOMS,
    TAB_NAMES.LOGS,
    TAB_NAMES.SETTINGS,
    TAB_NAMES.USERS,
  ];
  const missing = required.filter((name) => !existing.has(name));

  if (missing.length > 0) {
    await fetchJsonWithAuth(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missing.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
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
  driveFolderId: string;
  driveLogoFileId: string | null;
  updatedItems: InventoryItem[];
  uploadedMediaCount: number;
}> {
  const spreadsheetTitle = await ensureRequiredTabs(accessToken, spreadsheetId);

  const driveFolderId =
    payload.settings.driveFolderId ||
    (await findOrCreateDriveFolder(accessToken, 'MAS.T3R - Database Sekolah'));
  const photosFolderId = await findOrCreateDriveFolder(
    accessToken,
    'Foto_Aset',
    driveFolderId
  );

  let uploadedMediaCount = 0;

  let driveLogoFileId = payload.settings.driveLogoFileId ?? null;
  if (payload.settings.customLogo) {
    driveLogoFileId = await uploadImageDataUrlToDrive(
      accessToken,
      photosFolderId,
      'logo-sekolah',
      payload.settings.customLogo,
      driveLogoFileId
    );
    uploadedMediaCount += 1;
  }

  const updatedItems: InventoryItem[] = [];
  for (const item of payload.items) {
    if (item.photoDataUrl && !item.drivePhotoFileId) {
      const fileId = await uploadImageDataUrlToDrive(
        accessToken,
        photosFolderId,
        `${item.code}-${item.id}`,
        item.photoDataUrl,
        null
      );
      uploadedMediaCount += 1;
      updatedItems.push({ ...item, drivePhotoFileId: fileId });
    } else {
      updatedItems.push(item);
    }
  }

  const syncTimestamp = new Date().toISOString();
  const { roomRows, itemRows, logRows, settingsRows, userRows } =
    buildSpreadsheetRows({
      settings: {
        ...payload.settings,
        spreadsheetId,
        spreadsheetTitle,
        driveFolderId,
        driveLogoFileId,
        lastSyncedAt: syncTimestamp,
      },
      locations: payload.locations,
      items: updatedItems,
      maintenanceLogs: payload.maintenanceLogs,
      users: payload.users,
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
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: `'${TAB_NAMES.ROOMS}'!A1`, values: roomRows },
          { range: `'${TAB_NAMES.ITEMS}'!A1`, values: itemRows },
          { range: `'${TAB_NAMES.LOGS}'!A1`, values: logRows },
          { range: `'${TAB_NAMES.SETTINGS}'!A1`, values: settingsRows },
        ],
      }),
    }
  );

  // Format column D (Nomor WhatsApp) as Plain Text and write Pengguna rows via RAW
  // so Google Sheets never strips the leading '0' (e.g., '081234567890').
  try {
    const fullMeta = await getSpreadsheetMetaFull(accessToken, spreadsheetId);
    const usersSheet = fullMeta.sheets.find((s) => s.title === TAB_NAMES.USERS);
    if (usersSheet) {
      await fetchJsonWithAuth(
        `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({
            requests: [
              {
                repeatCell: {
                  range: {
                    sheetId: usersSheet.sheetId,
                    startRowIndex: 1,
                    endRowIndex: Math.max(userRows.length + 50, 200),
                    startColumnIndex: 3,
                    endColumnIndex: 4,
                  },
                  cell: {
                    userEnteredFormat: {
                      numberFormat: { type: 'TEXT' },
                    },
                  },
                  fields: 'userEnteredFormat.numberFormat',
                },
              },
            ],
          }),
        }
      );
    }
  } catch {
    // Continue even if formatting call fails; RAW input still preserves text string
  }

  await fetchJsonWithAuth(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [{ range: `'${TAB_NAMES.USERS}'!A1`, values: userRows }],
      }),
    }
  );

  return {
    spreadsheetTitle,
    driveFolderId,
    driveLogoFileId,
    updatedItems,
    uploadedMediaCount,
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
}> {
  const meta = await getSpreadsheetMeta(accessToken, spreadsheetId);
  const existingTabs = new Set(meta.sheetTitles);

  const rangesToRead: string[] = [];
  if (existingTabs.has(TAB_NAMES.ROOMS)) rangesToRead.push(`'${TAB_NAMES.ROOMS}'!A1:J5000`);
  if (existingTabs.has(TAB_NAMES.ITEMS)) {
    rangesToRead.push(`'${TAB_NAMES.ITEMS}'!A1:U5000`);
  } else if (existingTabs.has('Barang')) {
    rangesToRead.push(`'Barang'!A1:U5000`);
  }
  if (existingTabs.has(TAB_NAMES.LOGS)) rangesToRead.push(`'${TAB_NAMES.LOGS}'!A1:I5000`);
  if (existingTabs.has(TAB_NAMES.SETTINGS)) rangesToRead.push(`'${TAB_NAMES.SETTINGS}'!A1:B100`);
  if (existingTabs.has(TAB_NAMES.USERS)) rangesToRead.push(`'${TAB_NAMES.USERS}'!A1:I1000`);

  if (rangesToRead.length === 0) {
    throw new Error(
      `Spreadsheet "${meta.title}" belum memiliki tab database MAS.T3R (${TAB_NAMES.ROOMS}, ${TAB_NAMES.ITEMS}, ${TAB_NAMES.LOGS}). Gunakan tombol "Kirim ke Spreadsheet" untuk menginisialisasi tab.`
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
    if (vr.range.includes(TAB_NAMES.ROOMS)) {
      roomRows = rows;
    } else if (vr.range.includes(TAB_NAMES.ITEMS) || vr.range.includes('Barang')) {
      itemRows = rows;
    } else if (vr.range.includes(TAB_NAMES.LOGS)) {
      logRows = rows;
    } else if (vr.range.includes(TAB_NAMES.SETTINGS)) {
      settingsRows = rows;
    } else if (vr.range.includes(TAB_NAMES.USERS)) {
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

  for (let idx = 0; idx < items.length; idx++) {
    const itm = items[idx];
    if (!itm.photoDataUrl && itm.drivePhotoFileId) {
      try {
        const img = await downloadDriveImageAsDataUrl(
          accessToken,
          itm.drivePhotoFileId
        );
        if (img) {
          items[idx] = { ...itm, photoDataUrl: img };
        }
      } catch {
        // Non-fatal
      }
    }
  }

  return {
    spreadsheetTitle: meta.title,
    locations,
    items,
    maintenanceLogs,
    settingsPatch,
    users,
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

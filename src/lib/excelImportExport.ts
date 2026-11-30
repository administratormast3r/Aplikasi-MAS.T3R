import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import {
  AppSettings,
  InventoryItem,
  ItemCondition,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
} from '../types/inventory';
import { buildSpreadsheetRows, parseTableData } from './googleSheetsSimple';
import { TAB_NAMES } from './googleSheets';
import { saveBytesFile } from './fileDownload';
import {
  addDaysISO,
  formatSequentialCode,
  generateId,
  generateNextItemCode,
  generateNextRoomCode,
  todayISO,
} from './utils';

const VALID_CONDITIONS: ItemCondition[] = [
  'Baik',
  'Perlu Perawatan',
  'Rusak Ringan',
  'Rusak Berat',
];

const VALID_LEGACY_FLAGS = ['Tidak', 'Ya'];

function normalizeHeader(h: unknown): string {
  return String(h ?? '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeCondition(raw: unknown): ItemCondition {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s.includes('berat')) return 'Rusak Berat';
  if (s.includes('ringan') || s === 'rusak') return 'Rusak Ringan';
  if (s.includes('perawatan') || s.includes('servis')) return 'Perlu Perawatan';
  if (s === 'baik') return 'Baik';
  const exact = VALID_CONDITIONS.find((c) => c.toLowerCase() === s);
  return exact ?? 'Baik';
}

function parseLegacyFlag(raw: unknown): boolean {
  const s = String(raw ?? '').trim().toLowerCase();
  return s === 'ya' || s === 'yes' || s === 'true' || s === '1' || s === 'lama';
}

function parseExcelDateToISO(raw: unknown, fallbackISO: string): string {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000) {
    const utcMs = Math.round((raw - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  const str = String(raw ?? '').trim();
  if (!str) return fallbackISO;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const slashMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (slashMatch) {
    const day = slashMatch[1].padStart(2, '0');
    const month = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3];
    return `${year}-${month}-${day}`;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return fallbackISO;
}

function parseNumericCell(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const cleaned = String(raw ?? '')
    .replace(/rp/gi, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(?:\D|$))/g, '')
    .replace(/,/g, '.');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : fallback;
}

function styleHeaderRow(ws: ExcelJS.Worksheet) {
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FF0F172A' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF1F5F9' },
  };
  headerRow.alignment = { vertical: 'middle' };
  headerRow.height = 24;
  ws.views = [{ state: 'frozen', ySplit: 1 }];
}

function applyListValidation(
  ws: ExcelJS.Worksheet,
  range: string,
  formula: string,
  title: string
) {
  (
    ws as unknown as {
      dataValidations: {
        add: (ref: string, rule: Record<string, unknown>) => void;
      };
    }
  ).dataValidations.add(range, {
    type: 'list',
    allowBlank: true,
    formulae: [formula],
    showErrorMessage: true,
    errorStyle: 'warning',
    errorTitle: title,
    error: 'Silakan pilih nilai dari daftar dropdown Referensi_Input.',
  });
}

export function buildRoomSheetNames(
  locations: LocationRoom[]
): Array<{ room: LocationRoom; sheetName: string }> {
  const used = new Set<string>(['referensi_input']);
  return locations.map((room, index) => {
    const raw = (room.name || room.code || `Ruang_${index + 1}`)
      .replace(/[\\/?*\[\]:]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
    let candidate = (raw || `Ruang_${index + 1}`).slice(0, 31);
    let suffix = 2;
    while (used.has(candidate.toLowerCase())) {
      const tag = ` (${suffix})`;
      candidate = `${(raw || `Ruang_${index + 1}`).slice(0, Math.max(1, 31 - tag.length))}${tag}`;
      suffix += 1;
    }
    used.add(candidate.toLowerCase());
    return { room, sheetName: candidate };
  });
}

export async function downloadItemImportTemplate(
  locations: LocationRoom[],
  itemCategories: string[]
): Promise<string> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'MAS.T3R';
  wb.created = new Date();

  const roomSheets = buildRoomSheetNames(locations);
  const safeCategories = itemCategories.length > 0 ? itemCategories : ['Elektronik & TI', 'Lainnya'];
  const catEndRow = 1 + safeCategories.length;
  const condEndRow = 1 + VALID_CONDITIONS.length;
  const legacyEndRow = 1 + VALID_LEGACY_FLAGS.length;
  const roomEndRow = Math.max(2, 1 + roomSheets.length);

  const itemHeader = [
    'Kode Aset (Opsional)',
    'Nama Aset (Wajib)',
    'Merek / Tipe',
    'Kategori',
    'Jumlah',
    'Satuan',
    'Kondisi',
    'Aset Lama (Ya/Tidak)',
    'Harga Satuan (Rp)',
    'Tanggal Perolehan (YYYY-MM-DD)',
    'Interval Servis (Hari)',
    'Catatan',
  ];

  const colWidths = [22, 28, 20, 22, 10, 12, 18, 20, 18, 26, 20, 36];

  if (roomSheets.length > 0) {
    for (const { room, sheetName } of roomSheets) {
      const wsRoom = wb.addWorksheet(sheetName);
      wsRoom.addRow(itemHeader);
      wsRoom.addRow([
        '',
        `Contoh Aset - ${room.name}`,
        'Merek Contoh',
        safeCategories[0],
        1,
        'Unit',
        'Baik',
        'Tidak',
        1500000,
        todayISO(),
        90,
        `Isi aset khusus untuk ${room.name} (${room.code}) - hapus/ganti baris contoh ini`,
      ]);
      colWidths.forEach((w, idx) => {
        wsRoom.getColumn(idx + 1).width = w;
      });
      styleHeaderRow(wsRoom);

      applyListValidation(wsRoom, 'D2:D500', `'Referensi_Input'!$E$2:$E$${catEndRow}`, 'Kategori Aset');
      applyListValidation(wsRoom, 'G2:G500', `'Referensi_Input'!$F$2:$F$${condEndRow}`, 'Kondisi Aset');
      applyListValidation(wsRoom, 'H2:H500', `'Referensi_Input'!$G$2:$G$${legacyEndRow}`, 'Status Aset Lama');
    }
  } else {
    const wsFallback = wb.addWorksheet('Import_Aset');
    wsFallback.addRow([
      'Kode Aset (Opsional)',
      'Nama Aset (Wajib)',
      'Merek / Tipe',
      'Kategori',
      'Kode atau Nama Ruangan',
      'Jumlah',
      'Satuan',
      'Kondisi',
      'Aset Lama (Ya/Tidak)',
      'Harga Satuan (Rp)',
      'Tanggal Perolehan (YYYY-MM-DD)',
      'Interval Servis (Hari)',
      'Catatan',
    ]);
    wsFallback.addRow([
      '',
      'Proyektor LCD Ruang Kelas',
      'Epson EB-X500',
      safeCategories[0],
      'R-0001',
      1,
      'Unit',
      'Baik',
      'Tidak',
      6500000,
      todayISO(),
      90,
      'Tambahkan ruangan dulu agar template otomatis membuat 1 sheet per ruangan',
    ]);
    [22, 28, 20, 22, 24, 10, 12, 18, 20, 18, 26, 20, 36].forEach((w, idx) => {
      wsFallback.getColumn(idx + 1).width = w;
    });
    styleHeaderRow(wsFallback);

    applyListValidation(wsFallback, 'D2:D500', `'Referensi_Input'!$E$2:$E$${catEndRow}`, 'Kategori Aset');
    if (roomSheets.length > 0) {
      applyListValidation(wsFallback, 'E2:E500', `'Referensi_Input'!$C$2:$C$${roomEndRow}`, 'Ruangan');
    }
    applyListValidation(wsFallback, 'H2:H500', `'Referensi_Input'!$F$2:$F$${condEndRow}`, 'Kondisi Aset');
    applyListValidation(wsFallback, 'I2:I500', `'Referensi_Input'!$G$2:$G$${legacyEndRow}`, 'Status Aset Lama');
  }

  const wsRef = wb.addWorksheet('Referensi_Input');
  wsRef.addRow([
    'Nama Sheet Ruangan',
    'Kode Ruangan',
    'Nama Ruangan',
    '',
    'KATEGORI ASET VALID',
    'KONDISI VALID',
    'ASET LAMA',
  ]);

  const maxLen = Math.max(
    roomSheets.length,
    safeCategories.length,
    VALID_CONDITIONS.length,
    VALID_LEGACY_FLAGS.length
  );
  for (let i = 0; i < maxLen; i++) {
    const entry = roomSheets[i];
    wsRef.addRow([
      entry?.sheetName ?? '',
      entry?.room.code ?? '',
      entry?.room.name ?? '',
      '',
      safeCategories[i] ?? '',
      VALID_CONDITIONS[i] ?? '',
      VALID_LEGACY_FLAGS[i] ?? '',
    ]);
  }
  [28, 16, 28, 4, 24, 20, 14].forEach((w, idx) => {
    wsRef.getColumn(idx + 1).width = w;
  });
  styleHeaderRow(wsRef);

  const filename = `format-import-aset-per-ruang-${todayISO()}.xlsx`;
  const rawBuffer = await wb.xlsx.writeBuffer();
  const buf = rawBuffer instanceof ArrayBuffer ? rawBuffer : new Uint8Array(rawBuffer).buffer;
  saveBytesFile(
    buf,
    filename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  return filename;
}

export async function parseItemsFromExcelFile(
  file: File,
  options: {
    locations: LocationRoom[];
    existingCodes: string[];
    existingItems?: Array<
      Pick<InventoryItem, 'code' | 'name' | 'brandModel' | 'locationId'>
    >;
    defaultCategories: string[];
    itemCodePrefix?: string;
    itemCodeCounter?: number;
  }
): Promise<{
  items: InventoryItem[];
  skippedRows: { rowNumber: number; reason: string }[];
  duplicateCount: number;
  newCategories: string[];
  nextItemCodeCounter: number;
}> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  if (wb.SheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
  }

  const sheetPairs = buildRoomSheetNames(options.locations);
  const sheetToRoomMap = new Map<string, LocationRoom>();
  for (const { room, sheetName } of sheetPairs) {
    sheetToRoomMap.set(sheetName.trim().toLowerCase(), room);
    sheetToRoomMap.set(room.name.trim().toLowerCase(), room);
    sheetToRoomMap.set(room.code.trim().toLowerCase(), room);
  }

  const locByCode = new Map(
    options.locations.map((l) => [l.code.trim().toLowerCase(), l])
  );
  const locByName = new Map(
    options.locations.map((l) => [l.name.trim().toLowerCase(), l])
  );
  const locById = new Map(options.locations.map((l) => [l.id, l]));

  const skipSheetNames = new Set([
    'referensi_input',
    'referensi',
    'pengaturan',
    'settings',
    'pengguna',
    'users',
    'riwayat_perawatan',
    'ruangan',
  ]);

  const usedCodes = [...options.existingCodes];
  const existingCodeSetLower = new Set(options.existingCodes.map((c) => c.trim().toLowerCase()));
  const usedCodesLower = new Set(usedCodes.map((c) => c.trim().toLowerCase()));

  // Build deduplication keys from existing database items + items already added in current upload batch
  const existingItemSignatureSet = new Set<string>();
  const existingItemNameRoomSet = new Set<string>();
  for (const ex of options.existingItems ?? []) {
    const loc = ex.locationId.trim().toLowerCase();
    const nm = ex.name.trim().toLowerCase();
    const br = (ex.brandModel || '').trim().toLowerCase();
    existingItemSignatureSet.add(`${loc}::${nm}::${br}`);
    existingItemNameRoomSet.add(`${loc}::${nm}`);
  }

  const knownCatLower = new Set(
    options.defaultCategories.map((c) => c.trim().toLowerCase())
  );

  let counter = Math.max(0, Math.floor(options.itemCodeCounter ?? 0));
  const items: InventoryItem[] = [];
  const skippedRows: { rowNumber: number; reason: string }[] = [];
  let duplicateCount = 0;
  const newCategories: string[] = [];

  const today = todayISO();
  const nowIso = new Date().toISOString();
  let parsedAnyAssetSheet = false;

  for (const sheetName of wb.SheetNames) {
    const normalizedSheet = sheetName.trim().toLowerCase();
    if (skipSheetNames.has(normalizedSheet)) continue;

    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: '',
    });
    if (rawRows.length < 2) continue;

    const headers = rawRows[0].map(normalizeHeader);
    const findCol = (candidates: string[]) =>
      headers.findIndex((h) => candidates.some((c) => h.includes(c)));

    const colCode = findCol(['kode aset', 'kode barang', 'kode']);
    const colName = findCol(['nama aset', 'nama barang', 'nama']);
    const colBrand = findCol(['merek', 'tipe', 'merk', 'brand']);
    const colCat = findCol(['kategori']);
    const colRoom = findCol(['ruangan', 'lokasi', 'id ruangan']);
    const colQty = findCol(['jumlah', 'qty']);
    const colUnit = findCol(['satuan', 'unit']);
    const colCond = findCol(['kondisi']);
    const colLegacy = findCol(['aset lama', 'barang lama', 'legacy']);
    const colPrice = findCol(['harga', 'nilai']);
    const colAcqDate = findCol(['tanggal perolehan', 'tgl perolehan', 'tanggal']);
    const colInterval = findCol(['interval', 'servis']);
    const colNotes = findCol(['catatan', 'keterangan']);

    if (colName === -1) continue;
    parsedAnyAssetSheet = true;

    const sheetMatchedRoom = sheetToRoomMap.get(normalizedSheet);

    for (let i = 1; i < rawRows.length; i++) {
      const row = rawRows[i];
      if (!row || row.every((cell) => String(cell ?? '').trim() === '')) continue;

      const rowNumber = i + 1;
      const name = String(row[colName] ?? '').trim();
      if (!name) {
        skippedRows.push({
          rowNumber,
          reason: `[${sheetName}] Nama aset kosong`,
        });
        continue;
      }

      const rawRoom = colRoom !== -1 ? String(row[colRoom] ?? '').trim() : '';
      const roomKey = rawRoom.toLowerCase();
      const rowMatchedRoom = rawRoom
        ? locById.get(rawRoom) || locByCode.get(roomKey) || locByName.get(roomKey)
        : undefined;

      const targetRoom = sheetMatchedRoom || rowMatchedRoom;
      if (!targetRoom) {
        skippedRows.push({
          rowNumber,
          reason: `[${sheetName}] Sheet atau kolom ruangan "${rawRoom || sheetName}" tidak cocok dengan ruangan terdaftar`,
        });
        continue;
      }

      const brandModel = colBrand !== -1 ? String(row[colBrand] ?? '').trim() : '';
      const rawExplicitCode =
        colCode !== -1 ? String(row[colCode] ?? '').trim().toUpperCase() : '';

      // Deduplication check 1: explicit code already exists in database or earlier in this batch
      if (rawExplicitCode && existingCodeSetLower.has(rawExplicitCode.toLowerCase())) {
        duplicateCount += 1;
        skippedRows.push({
          rowNumber,
          reason: `[${sheetName}] Dilewati (sudah ada): Kode aset "${rawExplicitCode}" sudah terdaftar`,
        });
        continue;
      }

      // Deduplication check 2: same room + item name (+ brand when provided) already exists in database
      const sigFull = `${targetRoom.id.trim().toLowerCase()}::${name.toLowerCase()}::${brandModel.toLowerCase()}`;
      const sigNameRoom = `${targetRoom.id.trim().toLowerCase()}::${name.toLowerCase()}`;
      if (
        existingItemSignatureSet.has(sigFull) ||
        (!brandModel && existingItemNameRoomSet.has(sigNameRoom))
      ) {
        duplicateCount += 1;
        skippedRows.push({
          rowNumber,
          reason: `[${sheetName}] Dilewati (sudah ada): "${name}"${brandModel ? ` (${brandModel})` : ''} sudah ada di ${targetRoom.name}`,
        });
        continue;
      }

      const rawCat = colCat !== -1 ? String(row[colCat] ?? '').trim() : '';
      const category = rawCat || options.defaultCategories[0] || 'Lainnya';
      if (!knownCatLower.has(category.toLowerCase())) {
        knownCatLower.add(category.toLowerCase());
        newCategories.push(category);
      }

      let resolvedCode = rawExplicitCode;
      if (!resolvedCode || usedCodesLower.has(resolvedCode.toLowerCase())) {
        const gen = generateNextItemCode(usedCodes, options.itemCodePrefix, counter);
        resolvedCode = gen.code;
        counter = gen.nextCounter;
      }
      usedCodes.push(resolvedCode);
      usedCodesLower.add(resolvedCode.toLowerCase());
      existingCodeSetLower.add(resolvedCode.toLowerCase());
      existingItemSignatureSet.add(sigFull);
      existingItemNameRoomSet.add(sigNameRoom);

      const quantity = Math.max(
        1,
        Math.round(colQty !== -1 ? parseNumericCell(row[colQty], 1) : 1)
      );
      const unit =
        (colUnit !== -1 ? String(row[colUnit] ?? '').trim() : '') || 'Unit';
      const condition = normalizeCondition(colCond !== -1 ? row[colCond] : 'Baik');
      const isLegacyAsset = colLegacy !== -1 ? parseLegacyFlag(row[colLegacy]) : false;
      const unitPrice = isLegacyAsset
        ? 0
        : Math.max(
            0,
            Math.round(colPrice !== -1 ? parseNumericCell(row[colPrice], 0) : 0)
          );
      const acquiredDate =
        colAcqDate !== -1 ? parseExcelDateToISO(row[colAcqDate], today) : today;
      const maintenanceIntervalDays = Math.max(
        0,
        Math.round(colInterval !== -1 ? parseNumericCell(row[colInterval], 0) : 0)
      );
      const nextMaintenanceDate =
        maintenanceIntervalDays > 0
          ? addDaysISO(today, maintenanceIntervalDays)
          : null;

      items.push({
        id: generateId('itm'),
        code: resolvedCode,
        name,
        brandModel,
        category,
        locationId: targetRoom.id,
        quantity,
        unit,
        condition,
        acquiredDate,
        unitPrice,
        isLegacyAsset,
        photoDataUrl: null,
        maintenanceIntervalDays,
        lastMaintenanceDate: null,
        nextMaintenanceDate,
        notes: colNotes !== -1 ? String(row[colNotes] ?? '').trim() : '',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  if (!parsedAnyAssetSheet) {
    throw new Error(
      'Kolom "Nama Aset" tidak ditemukan di sheet mana pun. Pastikan menggunakan Format Import Aset per Ruangan.'
    );
  }

  return {
    items,
    skippedRows,
    duplicateCount,
    newCategories,
    nextItemCodeCounter: counter,
  };
}

export async function downloadRoomImportTemplate(
  roomCategories: string[],
  roomFloors: string[]
): Promise<string> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'MAS.T3R';
  wb.created = new Date();

  const safeCategories = roomCategories.length > 0 ? roomCategories : ['Kelas', 'Laboratorium'];
  const safeFloors = roomFloors.length > 0 ? roomFloors : ['Lantai 1', 'Lantai 2'];

  const wsTemplate = wb.addWorksheet('Import_Ruangan');
  wsTemplate.addRow([
    'Kode Ruangan (Opsional)',
    'Nama Ruangan (Wajib)',
    'Kategori Ruangan',
    'Lantai',
    'Penanggung Jawab (PIC)',
    'Keterangan',
  ]);
  wsTemplate.addRow([
    '',
    'Ruang Kelas X-A',
    safeCategories[0],
    safeFloors[0],
    'Bpk. Budi Santoso',
    'Contoh ruangan 1 (kode kosong akan dibuat otomatis)',
  ]);
  wsTemplate.addRow([
    '',
    'Laboratorium IPA Terpadu',
    safeCategories[1] || safeCategories[0],
    safeFloors[1] || safeFloors[0],
    'Ibu Maria Sari',
    'Contoh ruangan 2',
  ]);
  [24, 28, 22, 20, 26, 38].forEach((w, idx) => {
    wsTemplate.getColumn(idx + 1).width = w;
  });
  styleHeaderRow(wsTemplate);

  const catEndRow = 1 + safeCategories.length;
  const floorEndRow = 1 + safeFloors.length;
  applyListValidation(wsTemplate, 'C2:C500', `'Referensi_Input'!$A$2:$A$${catEndRow}`, 'Kategori Ruangan');
  applyListValidation(wsTemplate, 'D2:D500', `'Referensi_Input'!$B$2:$B$${floorEndRow}`, 'Lantai Ruangan');

  const wsRef = wb.addWorksheet('Referensi_Input');
  wsRef.addRow(['KATEGORI RUANGAN VALID', 'PILIHAN LANTAI']);
  const maxLen = Math.max(safeCategories.length, safeFloors.length);
  for (let i = 0; i < maxLen; i++) {
    wsRef.addRow([safeCategories[i] ?? '', safeFloors[i] ?? '']);
  }
  [26, 24].forEach((w, idx) => {
    wsRef.getColumn(idx + 1).width = w;
  });
  styleHeaderRow(wsRef);

  const filename = `format-import-ruangan-${todayISO()}.xlsx`;
  const rawBuffer = await wb.xlsx.writeBuffer();
  const buf = rawBuffer instanceof ArrayBuffer ? rawBuffer : new Uint8Array(rawBuffer).buffer;
  saveBytesFile(
    buf,
    filename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  return filename;
}

export async function parseRoomsFromExcelFile(
  file: File,
  options: {
    existingCodes: string[];
    existingLocations?: Array<Pick<LocationRoom, 'code' | 'name' | 'floor'>>;
    defaultCategories: string[];
    defaultFloors: string[];
    roomCodePrefix?: string;
    roomCodeCounter?: number;
  }
): Promise<{
  rooms: LocationRoom[];
  skippedRows: { rowNumber: number; reason: string }[];
  duplicateCount: number;
  newCategories: string[];
  newFloors: string[];
  nextRoomCodeCounter: number;
}> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName =
    wb.SheetNames.find(
      (n) => n.toLowerCase().includes('ruang') || n.toLowerCase().includes('lokasi')
    ) || wb.SheetNames[0];
  if (!sheetName) {
    throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
  }

  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: '',
  });

  if (rawRows.length < 2) {
    throw new Error('File Excel kosong atau belum memiliki baris data di bawah header.');
  }

  const headers = rawRows[0].map(normalizeHeader);
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const colCode = findCol(['kode ruangan', 'kode']);
  const colName = findCol(['nama ruangan', 'nama']);
  const colCat = findCol(['kategori']);
  const colFloor = findCol(['lantai']);
  const colPic = findCol(['pic', 'penanggung jawab', 'pj']);
  const colNotes = findCol(['keterangan', 'catatan']);

  if (colName === -1) {
    throw new Error(
      'Kolom "Nama Ruangan" tidak ditemukan. Pastikan menggunakan Format Import Ruangan yang disediakan.'
    );
  }

  const usedCodes = [...options.existingCodes];
  const existingCodeSetLower = new Set(options.existingCodes.map((c) => c.trim().toLowerCase()));
  const usedCodesLower = new Set(usedCodes.map((c) => c.trim().toLowerCase()));

  const existingRoomNameSet = new Set<string>();
  const existingRoomNameFloorSet = new Set<string>();
  for (const loc of options.existingLocations ?? []) {
    const nm = loc.name.trim().toLowerCase();
    const fl = (loc.floor || '').trim().toLowerCase();
    existingRoomNameSet.add(nm);
    existingRoomNameFloorSet.add(`${nm}::${fl}`);
  }

  const knownCatLower = new Set(
    options.defaultCategories.map((c) => c.trim().toLowerCase())
  );
  const knownFloorLower = new Set(
    options.defaultFloors.map((f) => f.trim().toLowerCase())
  );

  let counter = Math.max(0, Math.floor(options.roomCodeCounter ?? 0));
  const rooms: LocationRoom[] = [];
  const skippedRows: { rowNumber: number; reason: string }[] = [];
  let duplicateCount = 0;
  const newCategories: string[] = [];
  const newFloors: string[] = [];

  const nowIso = new Date().toISOString();

  for (let i = 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row || row.every((cell) => String(cell ?? '').trim() === '')) continue;

    const rowNumber = i + 1;
    const name = String(row[colName] ?? '').trim();
    if (!name) {
      skippedRows.push({ rowNumber, reason: 'Nama ruangan kosong' });
      continue;
    }

    const rawFloor = colFloor !== -1 ? String(row[colFloor] ?? '').trim() : '';
    const floor = rawFloor || options.defaultFloors[0] || 'Lantai 1';
    const rawExplicitCode =
      colCode !== -1 ? String(row[colCode] ?? '').trim().toUpperCase() : '';

    if (rawExplicitCode && existingCodeSetLower.has(rawExplicitCode.toLowerCase())) {
      duplicateCount += 1;
      skippedRows.push({
        rowNumber,
        reason: `Dilewati (sudah ada): Kode ruangan "${rawExplicitCode}" sudah terdaftar`,
      });
      continue;
    }

    const nameKey = name.toLowerCase();
    const nameFloorKey = `${nameKey}::${floor.trim().toLowerCase()}`;
    if (
      existingRoomNameFloorSet.has(nameFloorKey) ||
      (!rawFloor && existingRoomNameSet.has(nameKey))
    ) {
      duplicateCount += 1;
      skippedRows.push({
        rowNumber,
        reason: `Dilewati (sudah ada): Ruangan "${name}" (${floor}) sudah terdaftar`,
      });
      continue;
    }

    let code = rawExplicitCode;
    if (!code || usedCodesLower.has(code.toLowerCase())) {
      const gen = generateNextRoomCode(usedCodes, options.roomCodePrefix, counter);
      code = gen.code;
      counter = gen.nextCounter;
    }
    usedCodes.push(code);
    usedCodesLower.add(code.toLowerCase());
    existingCodeSetLower.add(code.toLowerCase());
    existingRoomNameSet.add(nameKey);
    existingRoomNameFloorSet.add(nameFloorKey);

    const rawCat = colCat !== -1 ? String(row[colCat] ?? '').trim() : '';
    const category = rawCat || options.defaultCategories[0] || 'Kelas';
    if (!knownCatLower.has(category.toLowerCase())) {
      knownCatLower.add(category.toLowerCase());
      newCategories.push(category);
    }

    if (!knownFloorLower.has(floor.toLowerCase())) {
      knownFloorLower.add(floor.toLowerCase());
      newFloors.push(floor);
    }

    const picName = colPic !== -1 ? String(row[colPic] ?? '').trim() : '';

    rooms.push({
      id: generateId('loc'),
      code,
      name,
      category,
      building: '',
      floor,
      picName,
      notes: colNotes !== -1 ? String(row[colNotes] ?? '').trim() : '',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return {
    rooms,
    skippedRows,
    duplicateCount,
    newCategories,
    newFloors,
    nextRoomCodeCounter: counter,
  };
}

export function exportDatabaseSpreadsheetExcel(payload: {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users?: StoredUserRecord[];
}): string {
  const { roomRows, itemRows, logRows, settingsRows, userRows } =
    buildSpreadsheetRows(payload);

  const wb = XLSX.utils.book_new();

  const wsItems = XLSX.utils.aoa_to_sheet(itemRows);
  wsItems['!cols'] = [
    { wch: 18 },
    { wch: 16 },
    { wch: 26 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 10 },
    { wch: 10 },
    { wch: 16 },
    { wch: 16 },
    { wch: 15 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 26 },
    { wch: 18 },
    { wch: 24 },
    { wch: 22 },
    { wch: 22 },
    { wch: 24 },
    { wch: 14 },
  ];

  const wsRooms = XLSX.utils.aoa_to_sheet(roomRows);
  wsRooms['!cols'] = [
    { wch: 18 },
    { wch: 16 },
    { wch: 26 },
    { wch: 18 },
    { wch: 14 },
    { wch: 24 },
    { wch: 28 },
    { wch: 22 },
    { wch: 22 },
  ];

  const wsLogs = XLSX.utils.aoa_to_sheet(logRows);
  wsLogs['!cols'] = [
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 20 },
    { wch: 14 },
    { wch: 16 },
    { wch: 28 },
    { wch: 22 },
  ];

  const wsSettings = XLSX.utils.aoa_to_sheet(settingsRows);
  wsSettings['!cols'] = [{ wch: 24 }, { wch: 48 }];

  XLSX.utils.book_append_sheet(wb, wsItems, TAB_NAMES.ITEMS);
  XLSX.utils.book_append_sheet(wb, wsRooms, TAB_NAMES.ROOMS);
  XLSX.utils.book_append_sheet(wb, wsLogs, TAB_NAMES.LOGS);
  XLSX.utils.book_append_sheet(wb, wsSettings, TAB_NAMES.SETTINGS);

  if (userRows.length > 0) {
    const wsUsers = XLSX.utils.aoa_to_sheet(userRows);
    for (let r = 1; r < userRows.length; r++) {
      const addr = XLSX.utils.encode_cell({ r, c: 3 });
      const rawPhone = String(userRows[r]?.[3] ?? '').trim();
      const safePhone = /^8\d{7,13}$/.test(rawPhone) ? `0${rawPhone}` : rawPhone;
      wsUsers[addr] = { t: 's', v: safePhone, z: '@' };
    }
    wsUsers['!cols'] = [
      { wch: 18 },
      { wch: 28 },
      { wch: 24 },
      { wch: 20 },
      { wch: 18 },
      { wch: 14 },
      { wch: 30 },
      { wch: 22 },
      { wch: 22 },
    ];
    XLSX.utils.book_append_sheet(wb, wsUsers, TAB_NAMES.USERS);
  }

  const filename = `database-spreadsheet-MAS.T3R-${todayISO()}.xlsx`;
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  saveBytesFile(
    buf,
    filename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  return filename;
}

export function downloadDatabaseSpreadsheetTemplateExcel(settings: AppSettings): string {
  const roomPrefix = settings.roomCodePrefix || 'R';
  const itemPrefix = settings.itemCodePrefix || 'INV-SKL';
  const roomCat1 = settings.roomCategories?.[0] || 'Kelas';
  const roomCat2 = settings.roomCategories?.[1] || 'Laboratorium';
  const itemCat1 = settings.itemCategories?.[0] || 'Elektronik & TI';
  const itemCat2 = settings.itemCategories?.[1] || 'Furnitur & Mebel';

  const sampleLocations: LocationRoom[] = [
    {
      id: 'loc-001',
      code: formatSequentialCode(roomPrefix, 1, 4),
      name: 'Ruang Kelas VII-A',
      category: roomCat1,
      building: '',
      floor: settings.roomFloors?.[0] || 'Lantai 1',
      picName: 'Dra. Endang Sulastri',
      notes: 'Ruang kelas teori',
      createdAt: todayISO(),
      updatedAt: todayISO(),
    },
    {
      id: 'loc-002',
      code: formatSequentialCode(roomPrefix, 2, 4),
      name: 'Laboratorium Komputer',
      category: roomCat2,
      building: '',
      floor: settings.roomFloors?.[0] || 'Lantai 1',
      picName: 'Budi Santoso, S.Kom',
      notes: 'Lab multimedia & TIK',
      createdAt: todayISO(),
      updatedAt: todayISO(),
    },
  ];

  const sampleItems: InventoryItem[] = [
    {
      id: 'itm-001',
      code: formatSequentialCode(itemPrefix, 1, 4),
      name: 'Air Conditioner Split 1.5 PK',
      brandModel: 'Daikin FTKQ35UVM4',
      category: itemCat1,
      locationId: 'loc-001',
      quantity: 1,
      unit: 'Unit',
      condition: 'Baik',
      acquiredDate: todayISO(),
      unitPrice: 5800000,
      isLegacyAsset: false,
      maintenanceIntervalDays: 90,
      lastMaintenanceDate: todayISO(),
      nextMaintenanceDate: addDaysISO(todayISO(), 90),
      notes: 'Terpasang di dinding barat',
      photoDataUrl: null,
      createdAt: todayISO(),
      updatedAt: todayISO(),
    },
    {
      id: 'itm-002',
      code: formatSequentialCode(itemPrefix, 2, 4),
      name: 'Meja Siswa Kayu Jati',
      brandModel: 'Standar Sekolah',
      category: itemCat2,
      locationId: 'loc-001',
      quantity: 32,
      unit: 'Unit',
      condition: 'Baik',
      acquiredDate: '2020-01-15',
      unitPrice: 0,
      isLegacyAsset: true,
      maintenanceIntervalDays: 365,
      lastMaintenanceDate: null,
      nextMaintenanceDate: null,
      notes: 'Aset lama pengadaan sekolah',
      photoDataUrl: null,
      createdAt: todayISO(),
      updatedAt: todayISO(),
    },
  ];

  const sampleLogs: MaintenanceLog[] = [
    {
      id: 'log-001',
      itemId: 'itm-001',
      date: todayISO(),
      type: 'Rutin',
      technician: 'CV Sejuk Mandiri',
      cost: 150000,
      resultCondition: 'Baik',
      notes: 'Cuci filter dan penambahan freon',
      createdAt: todayISO(),
    },
  ];

  const sampleUsers: StoredUserRecord[] = [
    {
      uid: 'usr-admin-01',
      email: 'admin@sekolah.sch.id',
      displayName: 'Administrator Sarpras',
      phoneNumber: '081234567890',
      whatsappNumber: '081234567890',
      role: 'admin',
      status: 'active',
      passwordHash: '',
      createdAt: todayISO(),
      updatedAt: todayISO(),
    },
  ];

  const filename = `template-database-spreadsheet-MAS.T3R-${todayISO()}.xlsx`;
  const { roomRows, itemRows, logRows, settingsRows, userRows } = buildSpreadsheetRows({
    settings,
    locations: sampleLocations,
    items: sampleItems,
    maintenanceLogs: sampleLogs,
    users: sampleUsers,
  });

  const wb = XLSX.utils.book_new();
  const wsItems = XLSX.utils.aoa_to_sheet(itemRows);
  const wsRooms = XLSX.utils.aoa_to_sheet(roomRows);
  const wsLogs = XLSX.utils.aoa_to_sheet(logRows);
  const wsSettings = XLSX.utils.aoa_to_sheet(settingsRows);
  const wsUsers = XLSX.utils.aoa_to_sheet(userRows);
  for (let r = 1; r < userRows.length; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 3 });
    const rawPhone = String(userRows[r]?.[3] ?? '').trim();
    const safePhone = /^8\d{7,13}$/.test(rawPhone) ? `0${rawPhone}` : rawPhone;
    wsUsers[addr] = { t: 's', v: safePhone, z: '@' };
  }

  wsItems['!cols'] = [
    { wch: 18 }, { wch: 16 }, { wch: 26 }, { wch: 18 }, { wch: 20 },
    { wch: 18 }, { wch: 10 }, { wch: 10 }, { wch: 16 }, { wch: 16 },
    { wch: 15 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 26 },
    { wch: 18 }, { wch: 24 }, { wch: 22 }, { wch: 22 }, { wch: 24 },
    { wch: 14 }
  ];
  wsRooms['!cols'] = [
    { wch: 18 }, { wch: 16 }, { wch: 26 }, { wch: 18 }, { wch: 14 },
    { wch: 24 }, { wch: 28 }, { wch: 22 }, { wch: 22 }
  ];
  wsLogs['!cols'] = [
    { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 16 }, { wch: 20 },
    { wch: 14 }, { wch: 16 }, { wch: 28 }, { wch: 22 }
  ];
  wsSettings['!cols'] = [{ wch: 24 }, { wch: 48 }];
  wsUsers['!cols'] = [
    { wch: 18 }, { wch: 28 }, { wch: 24 }, { wch: 20 }, { wch: 18 },
    { wch: 14 }, { wch: 30 }, { wch: 22 }, { wch: 22 }
  ];

  XLSX.utils.book_append_sheet(wb, wsItems, TAB_NAMES.ITEMS);
  XLSX.utils.book_append_sheet(wb, wsRooms, TAB_NAMES.ROOMS);
  XLSX.utils.book_append_sheet(wb, wsLogs, TAB_NAMES.LOGS);
  XLSX.utils.book_append_sheet(wb, wsSettings, TAB_NAMES.SETTINGS);
  XLSX.utils.book_append_sheet(wb, wsUsers, TAB_NAMES.USERS);

  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  saveBytesFile(
    buf,
    filename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  return filename;
}

export async function parseFullDatabaseFromExcelFile(
  file: File,
  currentSettings: AppSettings,
  currentItems: InventoryItem[] = []
): Promise<{
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users: StoredUserRecord[];
}> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });

  const getSheetRows = (name: string): string[][] => {
    const sheet = wb.Sheets[name];
    if (!sheet) return [];
    return XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' }) as string[][];
  };

  const itemRows = getSheetRows(TAB_NAMES.ITEMS);
  const roomRows = getSheetRows(TAB_NAMES.ROOMS);
  const logRows = getSheetRows(TAB_NAMES.LOGS);
  const settingsRows = getSheetRows(TAB_NAMES.SETTINGS);
  const userRows = getSheetRows(TAB_NAMES.USERS);

  if (itemRows.length === 0 && roomRows.length === 0) {
    throw new Error('File Excel tidak memiliki sheet "Aset" atau "Ruangan" yang sesuai format database.');
  }

  const { locations, items, maintenanceLogs, settingsPatch, users } = parseTableData(
    roomRows,
    itemRows,
    logRows,
    settingsRows,
    currentItems,
    userRows
  );

  const mergedSettings: AppSettings = {
    ...currentSettings,
    ...settingsPatch,
    updatedAt: new Date().toISOString(),
  };

  return {
    settings: mergedSettings,
    locations,
    items,
    maintenanceLogs,
    users,
  };
}

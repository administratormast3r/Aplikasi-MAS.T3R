import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import {
  ActivityLog,
  AppSettings,
  InventoryItem,
  ItemCondition,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
} from '../types/inventory';
import {
  buildSpreadsheetRows,
  buildSpreadsheetSummaryTabs,
  parseTableData,
} from './googleSheetsSimple';
import { SUMMARY_TAB_NAMES, TAB_NAMES } from './googleSheets';
import { saveBytesFile } from './fileDownload';
import {
  addDaysISO,
  generateId,
  generateNextItemCode,
  generateNextRoomCode,
  resolveImportCodeConflict,
  todayISO,
} from './utils';

export interface ImportCodeConflictEntry {
  rowNumber: number;
  sheetName: string;
  itemName: string;
  originalCode: string;
  resolvedCode: string;
  originalPrefix: string;
  newPrefix: string;
}

export interface ImportAssignedPrefixSummary {
  originalPrefix: string;
  newPrefix: string;
  count: number;
}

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

function normalizeMatchText(raw: unknown): string {
  return String(raw ?? '')
    .toLowerCase()
    .replace(/[\\/?*\[\]:]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findHeaderRowIndex(
  rawRows: unknown[][],
  requiredHeaderTokens: string[]
): number {
  const limit = Math.min(rawRows.length, 8);
  for (let r = 0; r < limit; r++) {
    const headers = (rawRows[r] ?? []).map(normalizeHeader);
    if (
      headers.some((h) => requiredHeaderTokens.some((tok) => h.includes(tok)))
    ) {
      return r;
    }
  }
  return 0;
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
  const stripped = String(raw ?? '')
    .replace(/rp/gi, '')
    .replace(/\s+/g, '')
    .replace(/(?:,-|\.-|-)$/g, '')
    .trim();
  if (!stripped) return fallback;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(stripped)) {
    const num = Number(stripped.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(num) ? num : fallback;
  }
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(stripped)) {
    const num = Number(stripped.replace(/,/g, ''));
    return Number.isFinite(num) ? num : fallback;
  }
  const cleaned = stripped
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
    allowDuplicates?: boolean;
    fallbackLocationId?: string;
  }
): Promise<{
  items: InventoryItem[];
  skippedRows: { rowNumber: number; reason: string }[];
  duplicateCount: number;
  unmatchedRoomCount: number;
  newCategories: string[];
  nextItemCodeCounter: number;
  codeConflicts: ImportCodeConflictEntry[];
  assignedPrefixes: ImportAssignedPrefixSummary[];
}> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  if (wb.SheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
  }

  const sheetPairs = buildRoomSheetNames(options.locations);
  const sheetToRoomMap = new Map<string, LocationRoom>();
  const normTextToRoomMap = new Map<string, LocationRoom>();
  for (const { room, sheetName } of sheetPairs) {
    sheetToRoomMap.set(sheetName.trim().toLowerCase(), room);
    sheetToRoomMap.set(room.name.trim().toLowerCase(), room);
    sheetToRoomMap.set(room.code.trim().toLowerCase(), room);
    normTextToRoomMap.set(normalizeMatchText(sheetName), room);
    normTextToRoomMap.set(normalizeMatchText(room.name), room);
    normTextToRoomMap.set(normalizeMatchText(room.code), room);
  }

  const locByCode = new Map(
    options.locations.map((l) => [l.code.trim().toLowerCase(), l])
  );
  const locByName = new Map(
    options.locations.map((l) => [l.name.trim().toLowerCase(), l])
  );
  const locById = new Map(options.locations.map((l) => [l.id, l]));
  const fallbackRoom =
    (options.fallbackLocationId && locById.get(options.fallbackLocationId)) ||
    undefined;

  const resolveRoomFromText = (rawText: string): LocationRoom | undefined => {
    const trimmed = rawText.trim();
    if (!trimmed) return undefined;
    const lower = trimmed.toLowerCase();
    const direct =
      locById.get(trimmed) ||
      locByCode.get(lower) ||
      locByName.get(lower) ||
      sheetToRoomMap.get(lower);
    if (direct) return direct;

    const norm = normalizeMatchText(trimmed);
    if (norm && normTextToRoomMap.has(norm)) {
      return normTextToRoomMap.get(norm);
    }

    // Handle formats like "Lab Komputer (R-0001)" or "R-0001 - Lab Komputer"
    const parenMatch = trimmed.match(/\(([^)]+)\)/);
    if (parenMatch) {
      const inner = parenMatch[1].trim().toLowerCase();
      const byInner =
        locByCode.get(inner) ||
        locByName.get(inner) ||
        normTextToRoomMap.get(normalizeMatchText(inner));
      if (byInner) return byInner;
      const beforeParen = trimmed.replace(/\(.*?\)/g, '').trim();
      const byBefore =
        locByName.get(beforeParen.toLowerCase()) ||
        normTextToRoomMap.get(normalizeMatchText(beforeParen));
      if (byBefore) return byBefore;
    }

    // Match room code token embedded anywhere in text (e.g., "R-0001 - Lab")
    for (const loc of options.locations) {
      const codeNorm = loc.code.trim().toLowerCase();
      if (codeNorm && lower.includes(codeNorm)) {
        return loc;
      }
    }

    return undefined;
  };

  const skipSheetNames = new Set([
    'referensi_input',
    'referensi',
    'pengaturan',
    'settings',
    'pengguna',
    'users',
    'riwayat_perawatan',
    'ruangan',
    'log_aktivitas',
    'log aktivitas',
    'rekap_nama_aset',
    'jadwal_servis',
  ]);

  const usedCodes = [...options.existingCodes];
  const usedCodesLower = new Set(usedCodes.map((c) => c.trim().toLowerCase()));
  const batchPrefixMap = new Map<string, string>();
  const prefixCountMap = new Map<string, { originalPrefix: string; newPrefix: string; count: number }>();

  // Build deduplication keys ONLY from items already saved in the database
  // (never reject distinct rows within the same uploaded Excel sheet)
  const existingDbSignatureSet = new Set<string>();
  for (const ex of options.existingItems ?? []) {
    const loc = ex.locationId.trim().toLowerCase();
    const nm = normalizeMatchText(ex.name);
    const br = normalizeMatchText(ex.brandModel || '');
    existingDbSignatureSet.add(`${loc}::${nm}::${br}`);
  }

  const knownCatLower = new Set(
    options.defaultCategories.map((c) => c.trim().toLowerCase())
  );

  let counter = Math.max(0, Math.floor(options.itemCodeCounter ?? 0));
  const items: InventoryItem[] = [];
  const skippedRows: { rowNumber: number; reason: string }[] = [];
  const codeConflicts: ImportCodeConflictEntry[] = [];
  let duplicateCount = 0;
  let unmatchedRoomCount = 0;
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

    const headerRowIdx = findHeaderRowIndex(rawRows, [
      'nama aset',
      'nama barang',
      'nama item',
    ]);
    const headerSource =
      headerRowIdx >= 0 && rawRows[headerRowIdx] ? rawRows[headerRowIdx] : rawRows[0];
    const headers = headerSource.map(normalizeHeader);
    const findCol = (candidates: string[], exclude: string[] = []) => {
      for (const candidate of candidates) {
        const idx = headers.findIndex((h) => h === candidate);
        if (idx !== -1) return idx;
      }
      for (const candidate of candidates) {
        const idx = headers.findIndex(
          (h) => h.includes(candidate) && !exclude.some((ex) => h.includes(ex))
        );
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const colCode = findCol(['kode aset', 'kode barang', 'kode']);
    const colName = findCol(['nama aset', 'nama barang', 'nama item', 'nama']);
    const colBrand = findCol(['merek', 'tipe', 'merk', 'brand']);
    const colCat = findCol(['kategori']);
    const colRoomName = findCol(['nama ruangan', 'ruangan', 'lokasi'], ['id ', 'id_', 'kode ']);
    const colRoomCode = findCol(['kode ruangan', 'kode lokasi']);
    const colRoomId = findCol(['id ruangan', 'id_ruangan']);
    const colQty = findCol(['jumlah', 'qty']);
    const colUnit = findCol(['satuan', 'unit']);
    const colCond = findCol(['kondisi']);
    const colLegacy = findCol(['aset lama', 'barang lama', 'legacy']);
    const colPrice = findCol(['harga', 'nilai']);
    const colAcqDate = findCol(['tanggal perolehan', 'tgl perolehan', 'tanggal']);
    const colInterval = findCol(['interval servis', 'interval', 'siklus servis', 'siklus']);
    const colLastMaint = findCol(['servis terakhir', 'terakhir servis', 'last maintenance']);
    const colNextMaint = findCol(['jadwal servis', 'servis berikutnya', 'next maintenance']);
    const colNotes = findCol(['catatan', 'keterangan']);

    if (colName === -1) continue;
    parsedAnyAssetSheet = true;

    const sheetMatchedRoom =
      sheetToRoomMap.get(normalizedSheet) ||
      normTextToRoomMap.get(normalizeMatchText(sheetName)) ||
      resolveRoomFromText(sheetName);

    for (let i = headerRowIdx + 1; i < rawRows.length; i++) {
      const row = rawRows[i];
      if (!row || row.every((cell) => String(cell ?? '').trim() === '')) continue;

      const rowNumber = i + 1;
      const name = String(row[colName] ?? '').trim();
      if (!name) {
        skippedRows.push({
          rowNumber,
          reason: `[${sheetName}] Baris ${rowNumber}: Nama aset kosong`,
        });
        continue;
      }

      const rawRoomName = colRoomName !== -1 ? String(row[colRoomName] ?? '').trim() : '';
      const rawRoomCode = colRoomCode !== -1 ? String(row[colRoomCode] ?? '').trim() : '';
      const rawRoomId = colRoomId !== -1 ? String(row[colRoomId] ?? '').trim() : '';

      const rowMatchedRoom =
        resolveRoomFromText(rawRoomName) ||
        resolveRoomFromText(rawRoomCode) ||
        resolveRoomFromText(rawRoomId);

      const singleRoomAutoFallback =
        !rawRoomName && !rawRoomCode && !rawRoomId && options.locations.length === 1
          ? options.locations[0]
          : undefined;

      const targetRoom =
        sheetMatchedRoom || rowMatchedRoom || fallbackRoom || singleRoomAutoFallback;
      if (!targetRoom) {
        unmatchedRoomCount += 1;
        const roomHint = rawRoomName || rawRoomCode || rawRoomId || sheetName;
        skippedRows.push({
          rowNumber,
          reason: `[${sheetName}] Baris ${rowNumber}: Ruangan "${roomHint}" tidak cocok dengan daftar ruangan aktif`,
        });
        continue;
      }

      const brandModel = colBrand !== -1 ? String(row[colBrand] ?? '').trim() : '';
      const rawExplicitCode =
        colCode !== -1 ? String(row[colCode] ?? '').trim().toUpperCase() : '';

      if (!options.allowDuplicates) {
        // Deduplication check: same room + item name + brand already in active database
        const sigFull = `${targetRoom.id.trim().toLowerCase()}::${normalizeMatchText(
          name
        )}::${normalizeMatchText(brandModel)}`;
        if (existingDbSignatureSet.has(sigFull)) {
          duplicateCount += 1;
          skippedRows.push({
            rowNumber,
            reason: `[${sheetName}] Baris ${rowNumber}: "${name}"${
              brandModel ? ` (${brandModel})` : ''
            } sudah ada di ${targetRoom.name}`,
          });
          continue;
        }
      }

      const rawCat = colCat !== -1 ? String(row[colCat] ?? '').trim() : '';
      const category = rawCat || options.defaultCategories[0] || 'Lainnya';
      if (!knownCatLower.has(category.toLowerCase())) {
        knownCatLower.add(category.toLowerCase());
        newCategories.push(category);
      }

      let resolvedCode = rawExplicitCode;
      if (!resolvedCode) {
        const gen = generateNextItemCode(usedCodes, options.itemCodePrefix, counter);
        resolvedCode = gen.code;
        counter = gen.nextCounter;
      } else if (usedCodesLower.has(resolvedCode.toLowerCase())) {
        const resolution = resolveImportCodeConflict({
          explicitCode: resolvedCode,
          usedCodesLower,
          defaultPrefix: options.itemCodePrefix || 'INV-SKL',
          batchPrefixMap,
          seqDigitsWidth: 4,
        });
        resolvedCode = resolution.code;
        codeConflicts.push({
          rowNumber,
          sheetName,
          itemName: name,
          originalCode: resolution.originalCode,
          resolvedCode: resolution.code,
          originalPrefix: resolution.originalPrefix,
          newPrefix: resolution.newPrefix,
        });
        const mapKey = `${resolution.originalPrefix}::${resolution.newPrefix}`;
        const existingSummary = prefixCountMap.get(mapKey);
        if (existingSummary) {
          existingSummary.count += 1;
        } else {
          prefixCountMap.set(mapKey, {
            originalPrefix: resolution.originalPrefix,
            newPrefix: resolution.newPrefix,
            count: 1,
          });
        }
      } else {
        counter = Math.max(
          counter,
          extractCounterFromCode(resolvedCode, options.itemCodePrefix)
        );
      }
      usedCodes.push(resolvedCode);
      usedCodesLower.add(resolvedCode.toLowerCase());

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
      const lastMaintenanceDate =
        colLastMaint !== -1 && row[colLastMaint]
          ? parseExcelDateToISO(row[colLastMaint], '') || null
          : null;
      const rawNextMaint =
        colNextMaint !== -1 && row[colNextMaint]
          ? parseExcelDateToISO(row[colNextMaint], '')
          : '';
      const nextMaintenanceDate =
        rawNextMaint ||
        (maintenanceIntervalDays > 0
          ? addDaysISO(lastMaintenanceDate || today, maintenanceIntervalDays)
          : null);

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
        lastMaintenanceDate,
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
    unmatchedRoomCount,
    newCategories,
    nextItemCodeCounter: counter,
    codeConflicts,
    assignedPrefixes: Array.from(prefixCountMap.values()),
  };
}

function extractCounterFromCode(code: string, prefix?: string): number {
  const cleanPrefix = (prefix || '').trim().toUpperCase();
  const upper = code.trim().toUpperCase();
  if (cleanPrefix && !upper.startsWith(`${cleanPrefix}-`)) return 0;
  const m = upper.match(/(\d+)\s*$/);
  return m ? Number.parseInt(m[1], 10) || 0 : 0;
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
    allowDuplicates?: boolean;
  }
): Promise<{
  rooms: LocationRoom[];
  skippedRows: { rowNumber: number; reason: string }[];
  duplicateCount: number;
  newCategories: string[];
  newFloors: string[];
  nextRoomCodeCounter: number;
  codeConflicts: ImportCodeConflictEntry[];
  assignedPrefixes: ImportAssignedPrefixSummary[];
}> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const skipRoomSheets = new Set(['referensi_input', 'referensi', 'pengaturan', 'settings']);
  const candidateSheets = wb.SheetNames.filter(
    (n) => !skipRoomSheets.has(n.trim().toLowerCase())
  );
  const sheetName =
    candidateSheets.find(
      (n) => n.toLowerCase().includes('ruang') || n.toLowerCase().includes('lokasi')
    ) ||
    candidateSheets[0] ||
    wb.SheetNames[0];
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

  const headerRowIdx = findHeaderRowIndex(rawRows, ['nama ruangan', 'nama lokasi']);
  const headerSource =
    headerRowIdx >= 0 && rawRows[headerRowIdx] ? rawRows[headerRowIdx] : rawRows[0];
  const headers = headerSource.map(normalizeHeader);
  const findCol = (candidates: string[]) => {
    for (const candidate of candidates) {
      const idx = headers.findIndex((h) => h === candidate);
      if (idx !== -1) return idx;
    }
    for (const candidate of candidates) {
      const idx = headers.findIndex((h) => h.includes(candidate));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const colCode = findCol(['kode ruangan', 'kode']);
  const colName = findCol(['nama ruangan', 'nama lokasi', 'nama']);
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
  const usedCodesLower = new Set(usedCodes.map((c) => c.trim().toLowerCase()));
  const batchPrefixMap = new Map<string, string>();
  const prefixCountMap = new Map<string, { originalPrefix: string; newPrefix: string; count: number }>();

  // Check duplicates ONLY against active rooms currently saved in the database
  const existingRoomNameFloorSet = new Set<string>();
  for (const loc of options.existingLocations ?? []) {
    const nm = normalizeMatchText(loc.name);
    const fl = normalizeMatchText(loc.floor || '');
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
  const codeConflicts: ImportCodeConflictEntry[] = [];
  let duplicateCount = 0;
  const newCategories: string[] = [];
  const newFloors: string[] = [];

  const nowIso = new Date().toISOString();

  for (let i = headerRowIdx + 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row || row.every((cell) => String(cell ?? '').trim() === '')) continue;

    const rowNumber = i + 1;
    const name = String(row[colName] ?? '').trim();
    if (!name) {
      skippedRows.push({
        rowNumber,
        reason: `Baris ${rowNumber}: Nama ruangan kosong`,
      });
      continue;
    }

    const rawFloor = colFloor !== -1 ? String(row[colFloor] ?? '').trim() : '';
    const floor = rawFloor || options.defaultFloors[0] || 'Lantai 1';
    const rawExplicitCode =
      colCode !== -1 ? String(row[colCode] ?? '').trim().toUpperCase() : '';

    if (!options.allowDuplicates) {
      const nameFloorKey = `${normalizeMatchText(name)}::${normalizeMatchText(floor)}`;
      if (existingRoomNameFloorSet.has(nameFloorKey)) {
        duplicateCount += 1;
        skippedRows.push({
          rowNumber,
          reason: `Baris ${rowNumber}: Ruangan "${name}" (${floor}) sudah terdaftar`,
        });
        continue;
      }
    }

    let code = rawExplicitCode;
    if (!code) {
      const gen = generateNextRoomCode(usedCodes, options.roomCodePrefix, counter);
      code = gen.code;
      counter = gen.nextCounter;
    } else if (usedCodesLower.has(code.toLowerCase())) {
      const resolution = resolveImportCodeConflict({
        explicitCode: code,
        usedCodesLower,
        defaultPrefix: options.roomCodePrefix || 'R',
        batchPrefixMap,
        seqDigitsWidth: 4,
      });
      code = resolution.code;
      codeConflicts.push({
        rowNumber,
        sheetName,
        itemName: name,
        originalCode: resolution.originalCode,
        resolvedCode: resolution.code,
        originalPrefix: resolution.originalPrefix,
        newPrefix: resolution.newPrefix,
      });
      const mapKey = `${resolution.originalPrefix}::${resolution.newPrefix}`;
      const existingSummary = prefixCountMap.get(mapKey);
      if (existingSummary) {
        existingSummary.count += 1;
      } else {
        prefixCountMap.set(mapKey, {
          originalPrefix: resolution.originalPrefix,
          newPrefix: resolution.newPrefix,
          count: 1,
        });
      }
    } else {
      counter = Math.max(
        counter,
        extractCounterFromCode(code, options.roomCodePrefix)
      );
    }
    usedCodes.push(code);
    usedCodesLower.add(code.toLowerCase());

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
    codeConflicts,
    assignedPrefixes: Array.from(prefixCountMap.values()),
  };
}

export function exportDatabaseSpreadsheetExcel(payload: {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users?: StoredUserRecord[];
  activityLogs?: ActivityLog[];
}): string {
  const { roomRows, itemRows, logRows, settingsRows, userRows, activityRows } =
    buildSpreadsheetRows(payload);
  const { itemNameSummaryRows, serviceScheduleRows } = buildSpreadsheetSummaryTabs(payload);

  const wb = XLSX.utils.book_new();

  const wsItems = XLSX.utils.aoa_to_sheet(itemRows);
  for (let r = 1; r < itemRows.length; r++) {
    for (const c of [1, 9, 12, 13]) {
      const addr = XLSX.utils.encode_cell({ r, c });
      wsItems[addr] = { t: 's', v: String(itemRows[r]?.[c] ?? ''), z: '@' };
    }
  }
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
    { wch: 24 },
  ];

  const wsRooms = XLSX.utils.aoa_to_sheet(roomRows);
  for (let r = 1; r < roomRows.length; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 1 });
    wsRooms[addr] = { t: 's', v: String(roomRows[r]?.[1] ?? ''), z: '@' };
  }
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
  for (let r = 1; r < logRows.length; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 2 });
    wsLogs[addr] = { t: 's', v: String(logRows[r]?.[2] ?? ''), z: '@' };
  }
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

  const wsActivities = XLSX.utils.aoa_to_sheet(activityRows);
  for (let r = 1; r < activityRows.length; r++) {
    for (const c of [0, 1, 8]) {
      const addr = XLSX.utils.encode_cell({ r, c });
      wsActivities[addr] = { t: 's', v: String(activityRows[r]?.[c] ?? ''), z: '@' };
    }
  }
  wsActivities['!cols'] = [
    { wch: 20 },
    { wch: 24 },
    { wch: 22 },
    { wch: 18 },
    { wch: 14 },
    { wch: 24 },
    { wch: 14 },
    { wch: 24 },
    { wch: 18 },
    { wch: 44 },
  ];
  XLSX.utils.book_append_sheet(wb, wsActivities, TAB_NAMES.ACTIVITIES);

  const wsItemNameSummary = XLSX.utils.aoa_to_sheet(itemNameSummaryRows);
  wsItemNameSummary['!cols'] = [
    { wch: 28 },
    { wch: 22 },
    { wch: 14 },
    { wch: 15 },
    { wch: 12 },
    { wch: 10 },
    { wch: 16 },
    { wch: 10 },
    { wch: 18 },
    { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, wsItemNameSummary, SUMMARY_TAB_NAMES.ITEM_NAME_SUMMARY);

  const wsServiceSchedule = XLSX.utils.aoa_to_sheet(serviceScheduleRows);
  for (let r = 1; r < serviceScheduleRows.length; r++) {
    for (const c of [0, 6, 7]) {
      const addr = XLSX.utils.encode_cell({ r, c });
      wsServiceSchedule[addr] = { t: 's', v: String(serviceScheduleRows[r]?.[c] ?? ''), z: '@' };
    }
  }
  wsServiceSchedule['!cols'] = [
    { wch: 16 },
    { wch: 26 },
    { wch: 18 },
    { wch: 24 },
    { wch: 18 },
    { wch: 18 },
    { wch: 16 },
    { wch: 20 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsServiceSchedule, SUMMARY_TAB_NAMES.SERVICE_SCHEDULE);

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
  const cleanSettings: AppSettings = {
    ...settings,
    itemCodeCounter: 0,
    roomCodeCounter: 0,
    spreadsheetId: null,
    spreadsheetTitle: null,
    appsScriptUrl: null,
    driveFolderId: null,
    driveLogoFileId: null,
    customLogo: null,
    lastSyncedAt: null,
    updatedAt: todayISO(),
  };

  const filename = `database-kosongan-MAS.T3R-${todayISO()}.xlsx`;
  const { roomRows, itemRows, logRows, settingsRows, userRows, activityRows } = buildSpreadsheetRows({
    settings: cleanSettings,
    locations: [],
    items: [],
    maintenanceLogs: [],
    users: [],
    activityLogs: [],
  });

  const wb = XLSX.utils.book_new();
  const wsItems = XLSX.utils.aoa_to_sheet(itemRows);
  const wsRooms = XLSX.utils.aoa_to_sheet(roomRows);
  const wsLogs = XLSX.utils.aoa_to_sheet(logRows);
  const wsSettings = XLSX.utils.aoa_to_sheet(settingsRows);
  const wsUsers = XLSX.utils.aoa_to_sheet(userRows);
  const wsActivities = XLSX.utils.aoa_to_sheet(activityRows);

  // Pre-format kolom Kode, Tanggal, & Nomor WhatsApp sebagai Teks ('@') agar nol di depan & ISO date terjaga
  for (let r = 1; r <= 200; r++) {
    for (const c of [1, 9, 12, 13]) {
      wsItems[XLSX.utils.encode_cell({ r, c })] = { t: 's', v: '', z: '@' };
    }
    wsRooms[XLSX.utils.encode_cell({ r, c: 1 })] = { t: 's', v: '', z: '@' };
    wsLogs[XLSX.utils.encode_cell({ r, c: 2 })] = { t: 's', v: '', z: '@' };
    wsUsers[XLSX.utils.encode_cell({ r, c: 3 })] = { t: 's', v: '', z: '@' };
    for (const c of [0, 1, 8]) {
      wsActivities[XLSX.utils.encode_cell({ r, c })] = { t: 's', v: '', z: '@' };
    }
  }
  const extendRef = (ws: XLSX.WorkSheet, fallbackRef: string) => {
    const range = XLSX.utils.decode_range(ws['!ref'] || fallbackRef);
    range.e.r = Math.max(range.e.r, 200);
    ws['!ref'] = XLSX.utils.encode_range(range);
  };
  extendRef(wsItems, 'A1:V1');
  extendRef(wsRooms, 'A1:I1');
  extendRef(wsLogs, 'A1:I1');
  extendRef(wsUsers, 'A1:I1');
  extendRef(wsActivities, 'A1:J1');

  wsItems['!cols'] = [
    { wch: 18 }, { wch: 16 }, { wch: 26 }, { wch: 18 }, { wch: 20 },
    { wch: 18 }, { wch: 10 }, { wch: 10 }, { wch: 16 }, { wch: 16 },
    { wch: 15 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 26 },
    { wch: 18 }, { wch: 24 }, { wch: 22 }, { wch: 22 }, { wch: 24 },
    { wch: 14 }, { wch: 24 },
  ];
  wsRooms['!cols'] = [
    { wch: 18 }, { wch: 16 }, { wch: 26 }, { wch: 18 }, { wch: 14 },
    { wch: 24 }, { wch: 28 }, { wch: 22 }, { wch: 22 },
  ];
  wsLogs['!cols'] = [
    { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 16 }, { wch: 20 },
    { wch: 14 }, { wch: 16 }, { wch: 28 }, { wch: 22 },
  ];
  wsSettings['!cols'] = [{ wch: 24 }, { wch: 48 }];
  wsUsers['!cols'] = [
    { wch: 18 }, { wch: 28 }, { wch: 24 }, { wch: 20 }, { wch: 18 },
    { wch: 14 }, { wch: 30 }, { wch: 22 }, { wch: 22 },
  ];
  wsActivities['!cols'] = [
    { wch: 20 }, { wch: 24 }, { wch: 22 }, { wch: 18 }, { wch: 14 },
    { wch: 24 }, { wch: 14 }, { wch: 24 }, { wch: 18 }, { wch: 44 },
  ];

  XLSX.utils.book_append_sheet(wb, wsItems, TAB_NAMES.ITEMS);
  XLSX.utils.book_append_sheet(wb, wsRooms, TAB_NAMES.ROOMS);
  XLSX.utils.book_append_sheet(wb, wsLogs, TAB_NAMES.LOGS);
  XLSX.utils.book_append_sheet(wb, wsSettings, TAB_NAMES.SETTINGS);
  XLSX.utils.book_append_sheet(wb, wsUsers, TAB_NAMES.USERS);
  XLSX.utils.book_append_sheet(wb, wsActivities, TAB_NAMES.ACTIVITIES);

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
  activityLogs: ActivityLog[];
  hasActivitiesTab: boolean;
}> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });

  const sheetNameLookup = new Map<string, string>(
    wb.SheetNames.map((n) => [n.trim().toLowerCase(), n])
  );
  const getSheetRows = (...names: string[]): string[][] => {
    for (const name of names) {
      const resolved =
        wb.Sheets[name]
          ? name
          : sheetNameLookup.get(name.trim().toLowerCase());
      if (resolved && wb.Sheets[resolved]) {
        return XLSX.utils.sheet_to_json<string[]>(wb.Sheets[resolved], {
          header: 1,
          defval: '',
        }) as string[][];
      }
    }
    return [];
  };

  const itemRows = getSheetRows(TAB_NAMES.ITEMS, 'Barang');
  const roomRows = getSheetRows(TAB_NAMES.ROOMS);
  const logRows = getSheetRows(TAB_NAMES.LOGS);
  const settingsRows = getSheetRows(TAB_NAMES.SETTINGS);
  const userRows = getSheetRows(TAB_NAMES.USERS, 'Users');
  const activityRows = getSheetRows(TAB_NAMES.ACTIVITIES, 'Log Aktivitas', 'Aktivitas');

  if (itemRows.length === 0 && roomRows.length === 0) {
    throw new Error('File Excel tidak memiliki sheet "Aset" atau "Ruangan" yang sesuai format database.');
  }

  const { locations, items, maintenanceLogs, settingsPatch, users, activityLogs } = parseTableData(
    roomRows,
    itemRows,
    logRows,
    settingsRows,
    currentItems,
    userRows,
    activityRows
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
    activityLogs,
    hasActivitiesTab: activityRows.length > 0,
  };
}

import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import {
  AppSettings,
  InventoryItem,
  ItemReportColumnKey,
  LocationRoom,
  MaintenanceLog,
  ReportMode,
  RoomSummaryColumnKey,
  SignatureMode,
} from '../types/inventory';
import {
  formatDateID,
  formatRupiah,
  getMaintenanceStatus,
  todayISO,
  toLocalDateISO,
} from './utils';
import { saveBytesFile } from './fileDownload';
import { createDefaultReportSignatures, DEFAULT_LOGO_PATH } from '../data/seedData';
import { sanitizePdfText } from './pdfText';

export interface ReportContext {
  mode: ReportMode;
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs?: MaintenanceLog[];
  selectedLocationId?: string;
  selectedCategory?: string;
  selectedDamagedCondition?: 'ALL' | 'Rusak Berat' | 'Rusak Ringan' | 'Perlu Perawatan';
  selectedMaintenanceType?: 'ALL' | 'Rutin' | 'Perbaikan' | 'Inspeksi';
  selectedMaintenanceUrgency?: 'ALL' | 'overdue' | 'due-soon' | 'scheduled';
  startDate?: string;
  endDate?: string;
  dateBasis?: 'created' | 'acquired';
  selectedItemColumns?: ItemReportColumnKey[];
  selectedRoomColumns?: RoomSummaryColumnKey[];
  printLayout?: 'normal' | 'single-page';
}

export interface ColumnDefinition<K extends string> {
  key: K;
  label: string;
  shortLabel?: string;
  align?: 'left' | 'right';
}

export const ITEM_REPORT_COLUMNS: ColumnDefinition<ItemReportColumnKey>[] = [
  { key: 'no', label: 'No', align: 'left' },
  { key: 'code', label: 'Kode Aset', shortLabel: 'Kode', align: 'left' },
  { key: 'foundationCode', label: 'Kode Yayasan', shortLabel: 'Kd. Yayasan', align: 'left' },
  { key: 'name', label: 'Nama Barang', shortLabel: 'Nama Barang', align: 'left' },
  { key: 'brandModel', label: 'Merek / Tipe', shortLabel: 'Merek', align: 'left' },
  { key: 'category', label: 'Kategori', align: 'left' },
  { key: 'room', label: 'Ruangan', align: 'left' },
  { key: 'quantity', label: 'Jumlah', align: 'right' },
  { key: 'condition', label: 'Kondisi', align: 'left' },
  { key: 'unitPrice', label: 'Harga Satuan', align: 'right' },
  { key: 'totalValue', label: 'Total Nilai', align: 'right' },
  { key: 'createdDate', label: 'Tgl Input', align: 'left' },
  { key: 'acquiredDate', label: 'Tgl Perolehan', align: 'left' },
  { key: 'lastMaintenance', label: 'Servis Terakhir', align: 'left' },
  { key: 'nextMaintenance', label: 'Jadwal Servis', align: 'left' },
  { key: 'maintenanceStatus', label: 'Status Perawatan', align: 'left' },
  { key: 'notes', label: 'Catatan', align: 'left' },
];

export const ROOM_SUMMARY_COLUMNS: ColumnDefinition<RoomSummaryColumnKey>[] = [
  { key: 'no', label: 'No', align: 'left' },
  { key: 'code', label: 'Kode Ruangan', shortLabel: 'Kode', align: 'left' },
  { key: 'name', label: 'Nama Ruangan', align: 'left' },
  { key: 'category', label: 'Kategori', align: 'left' },
  { key: 'floor', label: 'Lantai', align: 'left' },
  { key: 'picName', label: 'Penanggung Jawab', shortLabel: 'PJ Ruangan', align: 'left' },
  { key: 'itemTypes', label: 'Jenis', align: 'right' },
  { key: 'totalUnits', label: 'Total Unit', align: 'right' },
  { key: 'goodUnits', label: 'Baik', align: 'right' },
  { key: 'careUnits', label: 'Perawatan', align: 'right' },
  { key: 'brokenUnits', label: 'Rusak', align: 'right' },
  { key: 'totalValue', label: 'Estimasi Nilai', align: 'right' },
];

export function getDefaultItemColumns(mode: ReportMode): ItemReportColumnKey[] {
  if (mode === 'by-room') {
    return ['no', 'code', 'foundationCode', 'name', 'brandModel', 'category', 'quantity', 'condition', 'totalValue'];
  }
  if (mode === 'by-date-range') {
    return ['no', 'createdDate', 'acquiredDate', 'code', 'foundationCode', 'name', 'brandModel', 'room', 'quantity', 'condition'];
  }
  if (mode === 'maintenance') {
    return ['no', 'code', 'foundationCode', 'name', 'brandModel', 'room', 'condition', 'nextMaintenance', 'maintenanceStatus'];
  }
  if (mode === 'damaged-items') {
    return ['no', 'code', 'foundationCode', 'name', 'brandModel', 'room', 'quantity', 'condition', 'totalValue', 'notes'];
  }
  if (mode === 'legacy-assets') {
    return ['no', 'code', 'foundationCode', 'name', 'brandModel', 'category', 'room', 'quantity', 'condition', 'notes'];
  }
  return ['no', 'code', 'foundationCode', 'name', 'brandModel', 'category', 'room', 'quantity', 'condition', 'totalValue'];
}

export const DEFAULT_ROOM_SUMMARY_COLUMNS: RoomSummaryColumnKey[] = [
  'no',
  'code',
  'name',
  'category',
  'floor',
  'picName',
  'itemTypes',
  'totalUnits',
  'goodUnits',
  'brokenUnits',
  'totalValue',
];

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'data'
  );
}

export function filterItemsByDateRange(
  items: InventoryItem[],
  startDate?: string,
  endDate?: string,
  dateBasis: 'created' | 'acquired' = 'created'
): InventoryItem[] {
  const from = startDate?.trim() || '';
  const to = endDate?.trim() || '';
  return items
    .filter((item) => {
      const targetDate =
        dateBasis === 'acquired'
          ? toLocalDateISO(item.acquiredDate)
          : toLocalDateISO(item.createdAt);
      if (!targetDate) return false;
      if (from && targetDate < from) return false;
      if (to && targetDate > to) return false;
      return true;
    })
    .sort((a, b) => {
      const da =
        dateBasis === 'acquired'
          ? toLocalDateISO(a.acquiredDate)
          : toLocalDateISO(a.createdAt);
      const db =
        dateBasis === 'acquired'
          ? toLocalDateISO(b.acquiredDate)
          : toLocalDateISO(b.createdAt);
      return da.localeCompare(db) || a.code.localeCompare(b.code);
    });
}

export interface ItemNameSummaryRecord {
  name: string;
  category: string;
  itemCount: number;
  roomCount: number;
  totalUnits: number;
  goodUnits: number;
  careUnits: number;
  brokenUnits: number;
  totalValue: number;
  conditionsText: string;
}

export function getItemNameSummaryRecords(items: InventoryItem[]): ItemNameSummaryRecord[] {
  const map = new Map<
    string,
    {
      name: string;
      categories: Set<string>;
      roomIds: Set<string>;
      count: number;
      units: number;
      good: number;
      care: number;
      broken: number;
      val: number;
      conds: Map<string, number>;
    }
  >();

  for (const item of items) {
    const rawName = item.name.trim();
    const key = rawName.toLowerCase();
    const existing = map.get(key) || {
      name: rawName || 'Tanpa Nama',
      categories: new Set<string>(),
      roomIds: new Set<string>(),
      count: 0,
      units: 0,
      good: 0,
      care: 0,
      broken: 0,
      val: 0,
      conds: new Map<string, number>(),
    };

    if (item.category) existing.categories.add(item.category);
    if (item.locationId) existing.roomIds.add(item.locationId);

    const qty = Math.max(0, item.quantity || 0);
    const unitVal = item.isLegacyAsset ? 0 : Math.max(0, item.unitPrice || 0);
    const cond = item.condition || 'Baik';

    existing.count += 1;
    existing.units += qty;
    existing.val += qty * unitVal;
    if (cond === 'Baik') existing.good += qty;
    else if (cond === 'Perlu Perawatan') existing.care += qty;
    else existing.broken += qty;

    existing.conds.set(cond, (existing.conds.get(cond) ?? 0) + qty);
    map.set(key, existing);
  }

  return Array.from(map.values())
    .map((r) => {
      const condList = Array.from(r.conds.entries())
        .map(([c, q]) => `${c}: ${q}`)
        .join(', ');
      const categoryLabel =
        r.categories.size > 0 ? Array.from(r.categories).join(', ') : 'Lainnya';
      return {
        name: r.name,
        category: categoryLabel,
        itemCount: r.count,
        roomCount: r.roomIds.size,
        totalUnits: r.units,
        goodUnits: r.good,
        careUnits: r.care,
        brokenUnits: r.broken,
        totalValue: r.val,
        conditionsText: condList || '-',
      };
    })
    .sort((a, b) => b.totalUnits - a.totalUnits || a.name.localeCompare(b.name, 'id'));
}

export interface CategorySummaryRecord {
  category: string;
  itemCount: number;
  roomCount: number;
  totalUnits: number;
  goodUnits: number;
  careUnits: number;
  brokenUnits: number;
  totalValue: number;
  valueSharePct: number;
}

export function getCategorySummaryRecords(items: InventoryItem[]): CategorySummaryRecord[] {
  const map = new Map<
    string,
    {
      category: string;
      roomIds: Set<string>;
      count: number;
      units: number;
      good: number;
      care: number;
      broken: number;
      val: number;
    }
  >();

  let grandTotalVal = 0;

  for (const item of items) {
    const cat = (item.category || '').trim() || 'Lainnya';
    const key = cat.toLowerCase();
    const existing = map.get(key) || {
      category: cat,
      roomIds: new Set<string>(),
      count: 0,
      units: 0,
      good: 0,
      care: 0,
      broken: 0,
      val: 0,
    };

    if (item.locationId) existing.roomIds.add(item.locationId);
    const qty = Math.max(0, item.quantity || 0);
    const unitVal = item.isLegacyAsset ? 0 : Math.max(0, item.unitPrice || 0);
    const rowVal = qty * unitVal;
    const cond = item.condition || 'Baik';

    existing.count += 1;
    existing.units += qty;
    existing.val += rowVal;
    grandTotalVal += rowVal;
    if (cond === 'Baik') existing.good += qty;
    else if (cond === 'Perlu Perawatan') existing.care += qty;
    else existing.broken += qty;

    map.set(key, existing);
  }

  return Array.from(map.values())
    .map((r) => ({
      category: r.category,
      itemCount: r.count,
      roomCount: r.roomIds.size,
      totalUnits: r.units,
      goodUnits: r.good,
      careUnits: r.care,
      brokenUnits: r.broken,
      totalValue: r.val,
      valueSharePct: grandTotalVal > 0 ? Math.round((r.val / grandTotalVal) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.totalValue - a.totalValue || b.totalUnits - a.totalUnits || a.category.localeCompare(b.category, 'id'));
}

export function getFilteredMaintenanceLogs(
  logs: MaintenanceLog[] = [],
  startDate?: string,
  endDate?: string,
  typeFilter: 'ALL' | 'Rutin' | 'Perbaikan' | 'Inspeksi' = 'ALL',
  locationIdFilter?: string,
  items: InventoryItem[] = []
): MaintenanceLog[] {
  const from = startDate?.trim() || '';
  const to = endDate?.trim() || '';
  const cleanLoc = locationIdFilter && locationIdFilter !== 'ALL' ? locationIdFilter : '';
  const itemRoomMap = cleanLoc ? new Map(items.map((i) => [i.id, i.locationId])) : null;
  return logs
    .filter((log) => {
      if (typeFilter !== 'ALL' && log.type !== typeFilter) return false;
      if (itemRoomMap && itemRoomMap.get(log.itemId) !== cleanLoc) return false;
      const logDate = toLocalDateISO(log.date);
      if (from && (!logDate || logDate < from)) return false;
      if (to && (!logDate || logDate > to)) return false;
      return true;
    })
    .sort((a, b) => {
      const da = toLocalDateISO(a.date) || a.date || '';
      const db = toLocalDateISO(b.date) || b.date || '';
      return db.localeCompare(da) || (b.createdAt || '').localeCompare(a.createdAt || '');
    });
}

function getOptionalRoomFilter(ctx: ReportContext): { id: string; room?: LocationRoom } {
  const raw = ctx.selectedLocationId?.trim() || '';
  if (!raw || raw === 'ALL') return { id: '' };
  const room = ctx.locations.find((l) => l.id === raw);
  return { id: raw, room };
}

function resolveReportMeta(ctx: ReportContext): {
  title: string;
  subtitle: string;
  filenameSlug: string;
  filteredItems: InventoryItem[];
} {
  const locationMap = new Map(ctx.locations.map((l) => [l.id, l]));
  const optRoom = getOptionalRoomFilter(ctx);
  const optRoomSuffix = optRoom.room ? ` · Ruangan: ${optRoom.room.name}` : '';
  const baseByOptRoom = optRoom.id
    ? ctx.items.filter((i) => i.locationId === optRoom.id)
    : ctx.items;

  if (ctx.mode === 'by-room') {
    const room = ctx.selectedLocationId ? locationMap.get(ctx.selectedLocationId) : undefined;
    const roomItems = ctx.items
      .filter((i) => i.locationId === ctx.selectedLocationId)
      .sort((a, b) => a.code.localeCompare(b.code, 'id'));
    return {
      title: `Laporan Inventaris Ruangan: ${room ? room.name : 'Semua'}`,
      subtitle: room
        ? `Kode: ${room.code} · Kategori: ${room.category} · ${room.floor || '-'}${
            room.picName ? ` · PIC: ${room.picName}` : ''
          }`
        : 'Daftar aset per ruangan',
      filenameSlug: room ? `inventaris-${room.code.toLowerCase()}` : 'inventaris-ruangan',
      filteredItems: roomItems,
    };
  }

  if (ctx.mode === 'category-summary') {
    const filtered = baseByOptRoom;
    const catCount = getCategorySummaryRecords(filtered).length;
    return {
      title: 'Laporan Rekapitulasi Inventaris Per Kategori Aset',
      subtitle: `Total ${catCount} kategori aset · ${filtered.length} entri aset${optRoomSuffix}`,
      filenameSlug: optRoom.room
        ? `rekap-kategori-${slugify(optRoom.room.code)}`
        : 'rekap-per-kategori',
      filteredItems: filtered,
    };
  }

  if (ctx.mode === 'stock-opname') {
    const cat = ctx.selectedCategory?.trim() || 'ALL';
    const filtered = baseByOptRoom
      .filter((i) => cat === 'ALL' || i.category === cat)
      .sort((a, b) => {
        const ra = locationMap.get(a.locationId)?.name || '';
        const rb = locationMap.get(b.locationId)?.name || '';
        return ra.localeCompare(rb, 'id') || a.code.localeCompare(b.code, 'id');
      });
    return {
      title: 'Lembar Stock Opname & Verifikasi Fisik Aset',
      subtitle: `Formulir audit kecocokan fisik aset sekolah${optRoomSuffix}${
        cat !== 'ALL' ? ` · Kategori: ${cat}` : ''
      } · Total ${filtered.length} entri aset`,
      filenameSlug: optRoom.room
        ? `stock-opname-${slugify(optRoom.room.code)}`
        : 'lembar-stock-opname',
      filteredItems: filtered,
    };
  }

  if (ctx.mode === 'all-items' || ctx.mode === 'by-category') {
    const cat = ctx.selectedCategory?.trim() || 'ALL';
    const filtered =
      cat === 'ALL'
        ? [...baseByOptRoom].sort(
            (a, b) => a.category.localeCompare(b.category, 'id') || a.code.localeCompare(b.code, 'id')
          )
        : baseByOptRoom
            .filter((i) => i.category === cat)
            .sort((a, b) => a.code.localeCompare(b.code, 'id'));
    return {
      title:
        cat === 'ALL'
          ? 'Laporan Semua Aset & Kategori Inventaris Sekolah'
          : `Laporan Inventaris Kategori: ${cat}`,
      subtitle:
        cat === 'ALL'
          ? `Semua Kategori${optRoomSuffix} · Total ${filtered.length} entri aset`
          : `Kategori Aset: ${cat}${optRoomSuffix} · Total ${filtered.length} entri aset`,
      filenameSlug:
        cat === 'ALL' ? 'inventaris-semua-aset' : `inventaris-kategori-${slugify(cat)}`,
      filteredItems: filtered,
    };
  }

  if (ctx.mode === 'by-date-range') {
    const basis = ctx.dateBasis ?? 'created';
    const from = ctx.startDate || todayISO();
    const to = ctx.endDate || todayISO();
    const filtered = filterItemsByDateRange(baseByOptRoom, from, to, basis);
    const basisLabel =
      basis === 'acquired' ? 'Tanggal Perolehan' : 'Tanggal Input Aset';
    return {
      title: `Laporan Inventaris Periode ${formatDateID(from)} s.d. ${formatDateID(to)}`,
      subtitle: `Filter: ${basisLabel}${optRoomSuffix} · Total ${filtered.length} entri aset`,
      filenameSlug: `inventaris-${from}-sd-${to}`,
      filteredItems: filtered,
    };
  }

  if (ctx.mode === 'maintenance') {
    const urgencyFilter = ctx.selectedMaintenanceUrgency ?? 'ALL';
    const urgencyRank: Record<string, number> = {
      overdue: 0,
      'due-soon': 1,
      scheduled: 2,
      none: 3,
    };
    const dueItems = baseByOptRoom.filter((item) => {
      const status = getMaintenanceStatus(item, ctx.settings.reminderDaysBefore);
      if (urgencyFilter !== 'ALL') {
        return status.urgency === urgencyFilter;
      }
      return (
        status.urgency === 'overdue' ||
        status.urgency === 'due-soon' ||
        item.condition !== 'Baik' ||
        item.maintenanceIntervalDays > 0
      );
    });
    dueItems.sort((a, b) => {
      const sa = getMaintenanceStatus(a, ctx.settings.reminderDaysBefore);
      const sb = getMaintenanceStatus(b, ctx.settings.reminderDaysBefore);
      const rankDiff = (urgencyRank[sa.urgency] ?? 9) - (urgencyRank[sb.urgency] ?? 9);
      if (rankDiff !== 0) return rankDiff;
      const da = a.nextMaintenanceDate ?? '9999-12-31';
      const db = b.nextMaintenanceDate ?? '9999-12-31';
      return da.localeCompare(db) || a.code.localeCompare(b.code, 'id');
    });
    const urgencyLabel =
      urgencyFilter === 'overdue'
        ? 'Terlambat (Overdue)'
        : urgencyFilter === 'due-soon'
        ? 'Segera Jatuh Tempo'
        : urgencyFilter === 'scheduled'
        ? 'Terjadwal Aman'
        : 'Semua Jadwal & Perlu Perhatian';
    return {
      title: 'Laporan Jadwal & Status Perawatan Aset',
      subtitle: `Status: ${urgencyLabel} · Ambang pengingat: ${ctx.settings.reminderDaysBefore} hari${optRoomSuffix} · Total ${dueItems.length} entri aset`,
      filenameSlug: 'laporan-perawatan-aset',
      filteredItems: dueItems,
    };
  }

  if (ctx.mode === 'room-summary') {
    return {
      title: 'Laporan Rekapitulasi Inventaris Per Ruangan',
      subtitle: `Total ${ctx.locations.length} ruangan · ${ctx.items.length} jenis aset`,
      filenameSlug: 'rekap-per-ruangan',
      filteredItems: ctx.items,
    };
  }

  if (ctx.mode === 'by-item-name') {
    const cat = ctx.selectedCategory?.trim() || 'ALL';
    const sortedAll = [...baseByOptRoom]
      .filter((i) => cat === 'ALL' || i.category === cat)
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
    return {
      title: 'Laporan Rekap Jumlah Berdasarkan Nama Aset',
      subtitle: `Akumulasi unit & estimasi nilai dikelompokkan berdasarkan nama aset yang sama${optRoomSuffix}${
        cat !== 'ALL' ? ` · Kategori: ${cat}` : ''
      } · Total ${sortedAll.length} entri`,
      filenameSlug: 'rekap-berdasarkan-nama-aset',
      filteredItems: sortedAll,
    };
  }

  if (ctx.mode === 'damaged-items') {
    const condFilter = ctx.selectedDamagedCondition ?? 'ALL';
    const severityRank: Record<string, number> = {
      'Rusak Berat': 0,
      'Rusak Ringan': 1,
      'Perlu Perawatan': 2,
      Baik: 3,
    };
    const damaged = baseByOptRoom
      .filter((item) =>
        condFilter === 'ALL' ? item.condition !== 'Baik' : item.condition === condFilter
      )
      .sort((a, b) => {
        const diff = (severityRank[a.condition] ?? 9) - (severityRank[b.condition] ?? 9);
        if (diff !== 0) return diff;
        return a.code.localeCompare(b.code, 'id');
      });
    return {
      title:
        condFilter === 'ALL'
          ? 'Laporan Aset Rusak & Perlu Perbaikan'
          : `Laporan Aset Kondisi: ${condFilter}`,
      subtitle: `Daftar sarana prasarana yang membutuhkan perbaikan, perawatan, atau tindak lanjut penghapusan${optRoomSuffix} · Total ${damaged.length} entri aset`,
      filenameSlug:
        condFilter === 'ALL'
          ? 'laporan-aset-rusak-perbaikan'
          : `laporan-aset-${slugify(condFilter)}`,
      filteredItems: damaged,
    };
  }

  if (ctx.mode === 'legacy-assets') {
    const legacy = baseByOptRoom
      .filter((item) => Boolean(item.isLegacyAsset))
      .sort((a, b) => a.code.localeCompare(b.code, 'id'));
    return {
      title: 'Laporan Daftar Barang Lama / Aset Lama (Rp 0)',
      subtitle: `Inventaris lama tanpa nominal pembelian untuk verifikasi & penilaian aset${optRoomSuffix} · Total ${legacy.length} entri aset`,
      filenameSlug: 'laporan-aset-lama',
      filteredItems: legacy,
    };
  }

  if (ctx.mode === 'maintenance-history') {
    const typeFilter = ctx.selectedMaintenanceType ?? 'ALL';
    const from = ctx.startDate || '';
    const to = ctx.endDate || '';
    const periodLabel =
      from && to
        ? `Periode ${formatDateID(from)} s.d. ${formatDateID(to)}`
        : 'Seluruh Periode';
    const typeLabel = typeFilter === 'ALL' ? 'Semua Jenis' : typeFilter;
    const matchedLogs = getFilteredMaintenanceLogs(
      ctx.maintenanceLogs ?? [],
      ctx.startDate,
      ctx.endDate,
      typeFilter,
      optRoom.id,
      ctx.items
    );
    return {
      title: 'Laporan Riwayat Servis & Biaya Perawatan',
      subtitle: `${periodLabel} · Jenis: ${typeLabel}${optRoomSuffix} · Total ${matchedLogs.length} catatan servis`,
      filenameSlug: 'laporan-riwayat-biaya-servis',
      filteredItems: baseByOptRoom,
    };
  }

  const sortedAll = [...ctx.items].sort((a, b) => a.code.localeCompare(b.code, 'id'));
  return {
    title: 'Laporan Seluruh Aset Inventaris Sekolah',
    subtitle: `Total ${sortedAll.length} entri aset di ${ctx.locations.length} ruangan`,
    filenameSlug: 'inventaris-semua-aset',
    filteredItems: sortedAll,
  };
}

interface LoadedImageInfo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

async function loadImageForPdf(src: string): Promise<LoadedImageInfo | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 256;
        const natH = img.naturalHeight || 256;
        const maxDim = 360;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const canvasW = Math.max(1, Math.round(natW * scale));
        const canvasH = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasW, canvasH);
        ctx.drawImage(img, 0, 0, canvasW, canvasH);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          format: 'PNG',
          width: canvasW,
          height: canvasH,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function resolveSignatureAssetForPdf(
  mode: SignatureMode,
  imageDataUrl: string | null,
  qrImageDataUrl: string | null,
  roleLabel: string,
  personName: string,
  personNip: string,
  schoolName: string,
  reportTitle: string
): Promise<{ kind: 'image' | 'qr' | 'blank'; info: LoadedImageInfo | null }> {
  if (mode === 'image' && imageDataUrl) {
    const loaded = await loadImageForPdf(imageDataUrl);
    if (loaded) return { kind: 'image', info: loaded };
  }
  if (mode === 'qr') {
    if (qrImageDataUrl) {
      const loadedCustomQr = await loadImageForPdf(qrImageDataUrl);
      if (loadedCustomQr) return { kind: 'qr', info: loadedCustomQr };
    }
    const payload = [
      'PENGESAHAN LAPORAN INVENTARIS',
      `Jabatan: ${roleLabel}`,
      `Nama: ${personName || '-'}`,
      personNip ? `NIP/NIK: ${personNip}` : '',
      `Sekolah: ${schoolName}`,
      `Laporan: ${reportTitle}`,
      `Tanggal: ${formatDateID(todayISO())}`,
    ]
      .filter(Boolean)
      .join(' | ');
    try {
      const qrDataUrl = await QRCode.toDataURL(payload, {
        width: 240,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      const loaded = await loadImageForPdf(qrDataUrl);
      if (loaded) return { kind: 'qr', info: loaded };
    } catch {
      return { kind: 'blank', info: null };
    }
  }
  return { kind: 'blank', info: null };
}

function getEffectiveItemColumns(ctx: ReportContext): ItemReportColumnKey[] {
  const raw =
    ctx.selectedItemColumns && ctx.selectedItemColumns.length > 0
      ? ctx.selectedItemColumns
      : getDefaultItemColumns(ctx.mode);
  const allowedOrder = ITEM_REPORT_COLUMNS.map((c) => c.key);
  const selectedSet = new Set(raw);
  const ordered = allowedOrder.filter((k) => selectedSet.has(k));
  return ordered.length > 0 ? ordered : ['no', 'code', 'name', 'brandModel', 'quantity', 'condition'];
}

function getEffectiveRoomColumns(ctx: ReportContext): RoomSummaryColumnKey[] {
  const raw =
    ctx.selectedRoomColumns && ctx.selectedRoomColumns.length > 0
      ? ctx.selectedRoomColumns
      : DEFAULT_ROOM_SUMMARY_COLUMNS;
  const allowedOrder = ROOM_SUMMARY_COLUMNS.map((c) => c.key);
  const selectedSet = new Set(raw);
  const ordered = allowedOrder.filter((k) => selectedSet.has(k));
  return ordered.length > 0 ? ordered : ['no', 'code', 'name', 'itemTypes', 'totalUnits'];
}

export function getItemCellText(
  col: ItemReportColumnKey,
  item: InventoryItem,
  index: number,
  room: LocationRoom | undefined,
  reminderDaysBefore: number,
  forPdf = false
): string | number {
  const mStatus = getMaintenanceStatus(item, reminderDaysBefore);
  switch (col) {
    case 'no':
      return forPdf ? String(index + 1) : index + 1;
    case 'code':
      return item.code;
    case 'foundationCode':
      return item.foundationCode?.trim() || '-';
    case 'name':
      return item.name;
    case 'brandModel':
      return item.brandModel?.trim() || '-';
    case 'category':
      return item.category;
    case 'room':
      return room ? room.name : '-';
    case 'quantity':
      return `${item.quantity} ${item.unit}`;
    case 'condition':
      return item.condition;
    case 'unitPrice':
      if (item.isLegacyAsset && item.unitPrice === 0) {
        return forPdf ? 'Aset Lama' : 0;
      }
      return forPdf ? formatRupiah(item.unitPrice) : item.unitPrice;
    case 'totalValue':
      if (item.isLegacyAsset && item.unitPrice === 0) {
        return forPdf ? 'Aset Lama' : 0;
      }
      return forPdf
        ? formatRupiah(item.quantity * item.unitPrice)
        : item.quantity * item.unitPrice;
    case 'createdDate':
      return formatDateID(toLocalDateISO(item.createdAt));
    case 'acquiredDate':
      return formatDateID(item.acquiredDate);
    case 'lastMaintenance':
      return formatDateID(item.lastMaintenanceDate);
    case 'nextMaintenance':
      return formatDateID(item.nextMaintenanceDate);
    case 'maintenanceStatus':
      return mStatus.label;
    case 'notes':
      return item.notes || '-';
  }
}

export function getRoomCellText(
  col: RoomSummaryColumnKey,
  room: LocationRoom,
  index: number,
  roomItems: InventoryItem[],
  forPdf = false
): string | number {
  const totalUnits = roomItems.reduce((acc, i) => acc + i.quantity, 0);
  const goodUnits = roomItems
    .filter((i) => i.condition === 'Baik')
    .reduce((acc, i) => acc + i.quantity, 0);
  const careUnits = roomItems
    .filter((i) => i.condition === 'Perlu Perawatan')
    .reduce((acc, i) => acc + i.quantity, 0);
  const brokenUnits = roomItems
    .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
    .reduce((acc, i) => acc + i.quantity, 0);
  const totalValue = roomItems.reduce(
    (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
    0
  );

  switch (col) {
    case 'no':
      return forPdf ? String(index + 1) : index + 1;
    case 'code':
      return room.code;
    case 'name':
      return room.name;
    case 'category':
      return room.category;
    case 'floor':
      return room.floor || '-';
    case 'picName':
      return room.picName || '-';
    case 'itemTypes':
      return forPdf ? String(roomItems.length) : roomItems.length;
    case 'totalUnits':
      return forPdf ? String(totalUnits) : totalUnits;
    case 'goodUnits':
      return forPdf ? String(goodUnits) : goodUnits;
    case 'careUnits':
      return forPdf ? String(careUnits) : careUnits;
    case 'brokenUnits':
      return forPdf ? String(brokenUnits) : brokenUnits;
    case 'totalValue':
      return forPdf ? formatRupiah(totalValue) : totalValue;
  }
}

interface SinglePageFitResult {
  fontSize: number;
  cellPadding: number;
  compactBottom: boolean;
}

function resolveSinglePageAutoTableStyle(
  tableStartY: number,
  marginX: number,
  defaultFontSize: number,
  defaultCellPadding: number,
  maxFinalYNormal: number,
  maxFinalYCompact: number,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  baseTableOptions: Record<string, any>
): SinglePageFitResult {
  const candidates: SinglePageFitResult[] = [
    {
      fontSize: defaultFontSize,
      cellPadding: defaultCellPadding,
      compactBottom: false,
    },
    {
      fontSize: Math.min(defaultFontSize, 7.6),
      cellPadding: 1.65,
      compactBottom: false,
    },
    { fontSize: 7.0, cellPadding: 1.35, compactBottom: false },
    { fontSize: 6.4, cellPadding: 1.1, compactBottom: false },
    { fontSize: 5.9, cellPadding: 0.9, compactBottom: true },
    { fontSize: 5.4, cellPadding: 0.75, compactBottom: true },
    { fontSize: 4.9, cellPadding: 0.6, compactBottom: true },
    { fontSize: 4.4, cellPadding: 0.5, compactBottom: true },
    { fontSize: 4.0, cellPadding: 0.42, compactBottom: true },
    { fontSize: 3.6, cellPadding: 0.35, compactBottom: true },
    { fontSize: 3.2, cellPadding: 0.28, compactBottom: true },
  ];

  for (const candidate of candidates) {
    const probe = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });
    autoTable(probe, {
      ...baseTableOptions,
      startY: tableStartY,
      margin: { left: marginX, right: marginX, bottom: 16 },
      styles: {
        ...(baseTableOptions.styles || {}),
        fontSize: candidate.fontSize,
        cellPadding: candidate.cellPadding,
        minCellHeight: 0,
      },
    });
    const finalY =
      (probe as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 999;
    const maxAllowed = candidate.compactBottom ? maxFinalYCompact : maxFinalYNormal;
    if (probe.getNumberOfPages() === 1 && finalY <= maxAllowed) {
      return candidate;
    }
  }

  return candidates[candidates.length - 1];
}

export async function buildReportPDFDoc(ctx: ReportContext): Promise<{
  doc: jsPDF;
  filename: string;
  title: string;
  subtitle: string;
}> {
  const meta = resolveReportMeta(ctx);
  const locationMap = new Map(ctx.locations.map((l) => [l.id, l]));
  const isSinglePage = ctx.printLayout === 'single-page';

  // All reports use A4 Portrait as requested
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const usableWidth = pageWidth - marginX * 2; // 182mm
  let startX = marginX;

  if (isSinglePage) {
    // Clean double frame border suitable for framing and wall display
    doc.setDrawColor(0, 82, 155);
    doc.setLineWidth(0.7);
    doc.rect(7.5, 7.5, pageWidth - 15, pageHeight - 15);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.rect(9, 9, pageWidth - 18, pageHeight - 18);
  }

  const logoSrc = ctx.settings.customLogo || DEFAULT_LOGO_PATH;
  const resolvedLogo = await loadImageForPdf(logoSrc);
  const logoTop = isSinglePage ? 12 : 11;
  let logoBottom = logoTop;
  if (resolvedLogo) {
    try {
      const box = isSinglePage ? 14 : 15;
      const ratio = resolvedLogo.width / resolvedLogo.height;
      const drawW = ratio >= 1 ? box : box * ratio;
      const drawH = ratio >= 1 ? box / ratio : box;
      doc.addImage(
        resolvedLogo.dataUrl,
        resolvedLogo.format,
        marginX + (box - drawW) / 2,
        logoTop + (box - drawH) / 2,
        drawW,
        drawH
      );
      startX = marginX + (isSinglePage ? 17.5 : 19);
      logoBottom = logoTop + box;
    } catch {
      startX = marginX;
    }
  }

  const safeAppName = sanitizePdfText(ctx.settings.appName || 'MAS.T3R');
  const safeSchoolName = sanitizePdfText(ctx.settings.schoolName || safeAppName);
  const safeSchoolSub = sanitizePdfText(ctx.settings.schoolSubtitle || safeAppName);
  const headerMaxW = Math.max(70, pageWidth - marginX - startX);

  const schoolNameSize = isSinglePage ? 11.8 : 12.2;
  const schoolSubSize = isSinglePage ? 8.2 : 8.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(schoolNameSize);
  const schoolNameLines = doc.splitTextToSize(safeSchoolName, headerMaxW) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(schoolSubSize);
  const schoolSubLines = doc.splitTextToSize(safeSchoolSub, headerMaxW) as string[];
  const printDateLines = doc.splitTextToSize(
    sanitizePdfText(`Dicetak pada: ${formatDateID(todayISO())} · Aplikasi: ${safeAppName}`),
    headerMaxW
  ) as string[];

  let kopY = isSinglePage ? 16 : 15.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(schoolNameSize);
  doc.setTextColor(15, 23, 42);
  doc.text(schoolNameLines, startX, kopY);
  kopY += schoolNameLines.length * 4.5 + 0.4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(schoolSubSize);
  doc.setTextColor(71, 85, 105);
  doc.text(schoolSubLines, startX, kopY);
  kopY += schoolSubLines.length * 3.7 + 0.4;

  doc.text(printDateLines, startX, kopY);
  const headerTextBottom = kopY + (printDateLines.length - 1) * 3.6;

  doc.setDrawColor(0, 82, 155);
  doc.setLineWidth(0.6);
  const dividerY = Math.max(
    isSinglePage ? 28.5 : 29.5,
    headerTextBottom + 2.2,
    logoBottom + 2.2
  );
  doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

  const titleFontSize = isSinglePage ? 9.8 : 10.4;
  const subFontSize = isSinglePage ? 8.0 : 8.4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(titleFontSize);
  const titleLines = doc.splitTextToSize(sanitizePdfText(meta.title), usableWidth) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(subFontSize);
  const subtitleLines = doc.splitTextToSize(
    sanitizePdfText(meta.subtitle),
    usableWidth
  ) as string[];

  let metaY = dividerY + 5.0;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(titleFontSize);
  doc.setTextColor(15, 23, 42);
  doc.text(titleLines, marginX, metaY);
  metaY += titleLines.length * 4.2 + 0.6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(subFontSize);
  doc.setTextColor(71, 85, 105);
  doc.text(subtitleLines, marginX, metaY);
  const metaBottomY = metaY + (subtitleLines.length - 1) * 3.7;

  const tableStartY = metaBottomY + 3.2;
  const footerLineY = isSinglePage ? pageHeight - 15 : pageHeight - 11.5;
  const footerTextY = isSinglePage ? pageHeight - 11.5 : pageHeight - 7.5;
  const bottomLimitY = isSinglePage ? footerLineY - 2.5 : pageHeight - 14;

  const sortedLocations = [...ctx.locations].sort((a, b) =>
    a.code.localeCompare(b.code, 'id') || a.name.localeCompare(b.name, 'id')
  );

  const totalQtyAll = meta.filteredItems.reduce((acc, i) => acc + i.quantity, 0);
  const totalValAll = meta.filteredItems.reduce(
    (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
    0
  );

  // Pre-compute Summary & Signature exact dimensions so single-page scaling reserves accurate space
  const goodUnitsSummary = meta.filteredItems
    .filter((i) => i.condition === 'Baik')
    .reduce((acc, i) => acc + i.quantity, 0);
  const careUnitsSummary = meta.filteredItems
    .filter((i) => i.condition === 'Perlu Perawatan')
    .reduce((acc, i) => acc + i.quantity, 0);
  const brokenUnitsSummary = meta.filteredItems
    .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
    .reduce((acc, i) => acc + i.quantity, 0);

  const itemNameRecords =
    ctx.mode === 'by-item-name' ? getItemNameSummaryRecords(meta.filteredItems) : [];

  const categorySummaryRecords =
    ctx.mode === 'category-summary' ? getCategorySummaryRecords(meta.filteredItems) : [];

  const filteredMaintenanceLogs =
    ctx.mode === 'maintenance-history'
      ? getFilteredMaintenanceLogs(
          ctx.maintenanceLogs ?? [],
          ctx.startDate,
          ctx.endDate,
          ctx.selectedMaintenanceType ?? 'ALL',
          getOptionalRoomFilter(ctx).id,
          ctx.items
        )
      : [];
  const totalServiceCost = filteredMaintenanceLogs.reduce(
    (acc, l) => acc + Math.max(0, l.cost || 0),
    0
  );

  const showPriceInfo =
    ctx.mode === 'by-item-name' ||
    ctx.mode === 'category-summary' ||
    ctx.mode === 'maintenance-history'
      ? true
      : ctx.mode === 'stock-opname'
      ? false
      : ctx.mode === 'room-summary'
      ? getEffectiveRoomColumns(ctx).includes('totalValue')
      : getEffectiveItemColumns(ctx).includes('unitPrice') ||
        getEffectiveItemColumns(ctx).includes('totalValue');

  const priceSuffix = showPriceInfo ? ` · Nilai: ${formatRupiah(totalValAll)}` : '';
  const summaryLine = sanitizePdfText(
    ctx.mode === 'room-summary'
      ? `Rekapitulasi: ${sortedLocations.length} ruangan · ${meta.filteredItems.length} jenis aset · ${totalQtyAll} unit (Baik: ${goodUnitsSummary}, Perawatan: ${careUnitsSummary}, Rusak: ${brokenUnitsSummary})${priceSuffix}`
      : ctx.mode === 'category-summary'
      ? `Rekapitulasi: ${categorySummaryRecords.length} kategori aset · ${meta.filteredItems.length} entri · Total ${totalQtyAll} unit (Baik: ${goodUnitsSummary}, Perawatan: ${careUnitsSummary}, Rusak: ${brokenUnitsSummary})${priceSuffix}`
      : ctx.mode === 'stock-opname'
      ? `Rekapitulasi Audit: ${meta.filteredItems.length} entri aset · Total Tercatat: ${totalQtyAll} unit (Baik: ${goodUnitsSummary}, Perawatan: ${careUnitsSummary}, Rusak: ${brokenUnitsSummary}) — Verifikasi Lapangan`
      : ctx.mode === 'by-item-name'
      ? `Rekapitulasi: ${itemNameRecords.length} nama aset berbeda · ${meta.filteredItems.length} entri · Total ${totalQtyAll} unit (Baik: ${goodUnitsSummary}, Perawatan: ${careUnitsSummary}, Rusak: ${brokenUnitsSummary})${priceSuffix}`
      : ctx.mode === 'maintenance-history'
      ? `Rekapitulasi: ${filteredMaintenanceLogs.length} catatan servis · Total Biaya Perawatan: ${formatRupiah(totalServiceCost)}`
      : `Rekapitulasi: ${meta.filteredItems.length} entri aset · Total ${totalQtyAll} unit (Baik: ${goodUnitsSummary}, Perawatan: ${careUnitsSummary}, Rusak: ${brokenUnitsSummary})${priceSuffix}`
  );

  const measureSummaryLayout = (compact: boolean) => {
    const fontSize = compact ? 7.2 : 8.1;
    const lineH = compact ? 3.5 : 3.9;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(summaryLine, usableWidth - 6) as string[];
    const boxHeight = Math.max(compact ? 8 : 10, 3.6 + lines.length * lineH + 2.4);
    const gap = compact ? 2.5 : isSinglePage ? 4.0 : 5.5;
    return { fontSize, lineH, lines, boxHeight, gap };
  };

  const sigConfig = {
    ...createDefaultReportSignatures(),
    ...(ctx.settings.reportSignatures ?? {}),
  };

  const cityLabel = sigConfig.reportCity?.trim() || '';
  const dateSignatureHeading = sanitizePdfText(
    cityLabel ? `${cityLabel}, ${formatDateID(todayISO())}` : formatDateID(todayISO())
  );

  const colWidth = usableWidth / 3; // ~60.6mm
  const colCenters = [
    marginX + colWidth * 0.5,
    marginX + colWidth * 1.5,
    marginX + colWidth * 2.5,
  ];
  const sigTextMaxW = colWidth - 5;

  interface MeasuredSigColumn {
    centerX: number;
    topLines: string[];
    roleLines: string[];
    hasPersonName: boolean;
    nameLines: string[];
    nameMaxLineW: number;
    nipLines: string[];
  }

  const measureSignatureBlock = (compact: boolean) => {
    const sigFontSize = compact ? 7.3 : 8.1;
    const nipFontSize = compact ? 6.5 : 7.1;
    const sigLineH = compact ? 3.4 : 3.8;
    const nipLineH = compact ? 3.1 : 3.4;

    const rawCols = [
      {
        centerX: colCenters[0],
        topLine: 'Mengetahui,',
        roleLine: 'Kepala Sekolah',
        personName: sigConfig.principalName,
        personNip: sigConfig.principalNip,
      },
      {
        centerX: colCenters[1],
        topLine: 'Menyetujui,',
        roleLine: 'Wakil Kepsek Bid. Sarpras',
        personName: sigConfig.vicePrincipalSarprasName,
        personNip: sigConfig.vicePrincipalNip,
      },
      {
        centerX: colCenters[2],
        topLine: dateSignatureHeading,
        roleLine: 'Admin Input Sarana Prasarana',
        personName: sigConfig.adminSarprasName,
        personNip: sigConfig.adminSarprasNip,
      },
    ];

    const measuredCols: MeasuredSigColumn[] = rawCols.map((c) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(sigFontSize);
      const topLines = doc.splitTextToSize(sanitizePdfText(c.topLine), sigTextMaxW) as string[];

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(sigFontSize);
      const roleLines = doc.splitTextToSize(sanitizePdfText(c.roleLine), sigTextMaxW) as string[];

      const cleanName = sanitizePdfText(c.personName).trim();
      const hasPersonName = Boolean(cleanName);
      const displayName = hasPersonName ? cleanName : '........................................';
      const nameLines = doc.splitTextToSize(displayName, sigTextMaxW) as string[];
      const nameMaxLineW = Math.max(0, ...nameLines.map((ln) => doc.getTextWidth(ln)));

      const cleanNip = sanitizePdfText(c.personNip).trim();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(nipFontSize);
      const nipLines = cleanNip
        ? (doc.splitTextToSize(`NIP/NIK. ${cleanNip}`, sigTextMaxW) as string[])
        : [];

      return {
        centerX: c.centerX,
        topLines,
        roleLines,
        hasPersonName,
        nameLines,
        nameMaxLineW,
        nipLines,
      };
    });

    const maxTopLines = Math.max(1, ...measuredCols.map((m) => m.topLines.length));
    const maxRoleLines = Math.max(1, ...measuredCols.map((m) => m.roleLines.length));
    const maxNameLines = Math.max(1, ...measuredCols.map((m) => m.nameLines.length));
    const maxNipLines = Math.max(0, ...measuredCols.map((m) => m.nipLines.length));

    const roleOffset = maxTopLines * sigLineH + 0.6;
    const areaOffset = roleOffset + maxRoleLines * sigLineH + (compact ? 1.5 : 2.2);
    const areaHeight = compact ? 13.5 : 19.5;
    const nameOffset = areaOffset + areaHeight + (compact ? 3.2 : 4.2);
    const nameBottomOffset = nameOffset + (maxNameLines - 1) * sigLineH;
    const underlineOffset = nameBottomOffset + 1.2;
    const nipOffset = underlineOffset + (compact ? 3.4 : 3.9);
    const blockHeight =
      maxNipLines > 0
        ? nipOffset + (maxNipLines - 1) * nipLineH + 1.5
        : underlineOffset + 2.0;
    const gap = compact ? 3.0 : isSinglePage ? 4.5 : 7.5;

    return {
      sigFontSize,
      nipFontSize,
      sigLineH,
      measuredCols,
      roleOffset,
      areaOffset,
      areaHeight,
      nameOffset,
      underlineOffset,
      nipOffset,
      blockHeight,
      gap,
    };
  };

  const summaryNormal = measureSummaryLayout(false);
  const summaryCompact = measureSummaryLayout(true);
  const sigNormal = measureSignatureBlock(false);
  const sigCompact = measureSignatureBlock(true);

  const maxFinalYNormal =
    bottomLimitY -
    (summaryNormal.gap + summaryNormal.boxHeight + sigNormal.gap + sigNormal.blockHeight);
  const maxFinalYCompact =
    bottomLimitY -
    (summaryCompact.gap + summaryCompact.boxHeight + sigCompact.gap + sigCompact.blockHeight);
  let useCompactBottom = false;

  if (ctx.mode === 'room-summary') {
    const activeCols = getEffectiveRoomColumns(ctx);
    const colDefMap = new Map(ROOM_SUMMARY_COLUMNS.map((c) => [c.key, c]));
    const headers = activeCols.map((k) => {
      const def = colDefMap.get(k);
      return sanitizePdfText(def?.shortLabel || def?.label || k);
    });

    let sumItemTypes = 0;
    let sumUnits = 0;
    let sumGood = 0;
    let sumCare = 0;
    let sumBroken = 0;
    let sumVal = 0;

    const dataRows = sortedLocations.map((room, index) => {
      const roomItems = ctx.items.filter((i) => i.locationId === room.id);
      sumItemTypes += roomItems.length;
      sumUnits += roomItems.reduce((acc, i) => acc + i.quantity, 0);
      sumGood += roomItems
        .filter((i) => i.condition === 'Baik')
        .reduce((acc, i) => acc + i.quantity, 0);
      sumCare += roomItems
        .filter((i) => i.condition === 'Perlu Perawatan')
        .reduce((acc, i) => acc + i.quantity, 0);
      sumBroken += roomItems
        .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
        .reduce((acc, i) => acc + i.quantity, 0);
      sumVal += roomItems.reduce(
        (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
        0
      );

      return activeCols.map((k) =>
        sanitizePdfText(String(getRoomCellText(k, room, index, roomItems, true)))
      );
    });

    const body =
      dataRows.length > 0
        ? dataRows
        : [
            [
              {
                content: 'Belum ada data ruangan terdaftar untuk direkap.',
                colSpan: headers.length,
                styles: { halign: 'center' as const, textColor: [100, 116, 139] as [number, number, number], fontStyle: 'italic' as const },
              },
            ],
          ];

    const footerRow = activeCols.map((k, idx) => {
      if (idx === 0) return '';
      if (k === 'name' || (idx === 1 && !activeCols.includes('name'))) return 'TOTAL';
      if (k === 'itemTypes') return String(sumItemTypes);
      if (k === 'totalUnits') return String(sumUnits);
      if (k === 'goodUnits') return String(sumGood);
      if (k === 'careUnits') return String(sumCare);
      if (k === 'brokenUnits') return String(sumBroken);
      if (k === 'totalValue') return sanitizePdfText(formatRupiah(sumVal));
      return '';
    });
    if (!footerRow.includes('TOTAL') && footerRow.length > 1) {
      footerRow[1] = 'TOTAL';
    }

    const columnStyles: Record<number, { halign?: 'left' | 'right' | 'center' }> = {};
    activeCols.forEach((k, idx) => {
      if (colDefMap.get(k)?.align === 'right') {
        columnStyles[idx] = { halign: 'right' };
      }
    });

    const defaultFontSize = activeCols.length >= 10 ? 6.8 : activeCols.length >= 8 ? 7.5 : 8.2;
    const defaultCellPadding = activeCols.length >= 10 ? 1.6 : 2.1;

    const baseTableConfig = {
      head: [headers],
      body,
      foot: dataRows.length > 0 ? [footerRow] : undefined,
      showFoot: 'lastPage' as const,
      styles: {
        fontSize: defaultFontSize,
        cellPadding: defaultCellPadding,
        textColor: [30, 41, 59] as [number, number, number],
        valign: 'middle' as const,
        overflow: 'linebreak' as const,
      },
      headStyles: { fillColor: [0, 82, 155] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [239, 246, 255] as [number, number, number],
        textColor: [0, 59, 115] as [number, number, number],
        fontStyle: 'bold' as const,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
      columnStyles,
      didParseCell: (hookData: { section: string; column: { index: number }; cell: { raw: unknown; styles: { textColor?: unknown; fontStyle?: string } } }) => {
        if (hookData.section !== 'body') return;
        const colKey = activeCols[hookData.column.index];
        if (colKey === 'brokenUnits' && Number(hookData.cell.raw) > 0) {
          hookData.cell.styles.textColor = [190, 18, 60];
          hookData.cell.styles.fontStyle = 'bold';
        }
      },
    };

    let finalFontSize = defaultFontSize;
    let finalCellPadding = defaultCellPadding;

    if (isSinglePage) {
      const fit = resolveSinglePageAutoTableStyle(
        tableStartY,
        marginX,
        defaultFontSize,
        defaultCellPadding,
        maxFinalYNormal,
        maxFinalYCompact,
        baseTableConfig
      );
      finalFontSize = fit.fontSize;
      finalCellPadding = fit.cellPadding;
      useCompactBottom = fit.compactBottom;
    }

    autoTable(doc, {
      ...baseTableConfig,
      startY: tableStartY,
      styles: {
        ...baseTableConfig.styles,
        fontSize: finalFontSize,
        cellPadding: finalCellPadding,
        ...(isSinglePage ? { minCellHeight: 0 } : {}),
      },
      margin: { left: marginX, right: marginX, bottom: isSinglePage ? 17 : 16 },
    });
  } else if (ctx.mode === 'category-summary') {
    const records = categorySummaryRecords;
    const headers = ['No', 'Kategori Aset', 'Entri', 'Ruang', 'Total Unit', 'Baik', 'Rawat', 'Rusak', 'Total Nilai', 'Porsi'];
    let sumEntries = 0;
    let sumUnits = 0;
    let sumGood = 0;
    let sumCare = 0;
    let sumBroken = 0;
    let sumVal = 0;

    const dataRows = records.map((rec, index) => {
      sumEntries += rec.itemCount;
      sumUnits += rec.totalUnits;
      sumGood += rec.goodUnits;
      sumCare += rec.careUnits;
      sumBroken += rec.brokenUnits;
      sumVal += rec.totalValue;
      return [
        String(index + 1),
        sanitizePdfText(rec.category),
        String(rec.itemCount),
        String(rec.roomCount),
        String(rec.totalUnits),
        String(rec.goodUnits),
        String(rec.careUnits),
        String(rec.brokenUnits),
        sanitizePdfText(formatRupiah(rec.totalValue)),
        `${rec.valueSharePct}%`,
      ];
    });

    const body =
      dataRows.length > 0
        ? dataRows
        : [
            [
              {
                content: 'Tidak ada data kategori aset untuk direkap.',
                colSpan: headers.length,
                styles: { halign: 'center' as const, textColor: [100, 116, 139] as [number, number, number], fontStyle: 'italic' as const },
              },
            ],
          ];

    const footerRow = [
      '',
      'TOTAL',
      String(sumEntries),
      '',
      String(sumUnits),
      String(sumGood),
      String(sumCare),
      String(sumBroken),
      sanitizePdfText(formatRupiah(sumVal)),
      sumVal > 0 ? '100%' : '0%',
    ];

    const defaultFontSize = 7.5;
    const defaultCellPadding = 1.9;
    const baseTableConfig = {
      head: [headers],
      body,
      foot: dataRows.length > 0 ? [footerRow] : undefined,
      showFoot: 'lastPage' as const,
      styles: {
        fontSize: defaultFontSize,
        cellPadding: defaultCellPadding,
        textColor: [30, 41, 59] as [number, number, number],
        valign: 'middle' as const,
        overflow: 'linebreak' as const,
      },
      headStyles: { fillColor: [0, 82, 155] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [239, 246, 255] as [number, number, number],
        textColor: [0, 59, 115] as [number, number, number],
        fontStyle: 'bold' as const,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
      columnStyles: {
        0: { halign: 'center' as const },
        2: { halign: 'right' as const },
        3: { halign: 'right' as const },
        4: { halign: 'right' as const },
        5: { halign: 'right' as const },
        6: { halign: 'right' as const },
        7: { halign: 'right' as const },
        8: { halign: 'right' as const },
        9: { halign: 'right' as const },
      },
    };

    let finalFontSize = defaultFontSize;
    let finalCellPadding = defaultCellPadding;

    if (isSinglePage) {
      const fit = resolveSinglePageAutoTableStyle(
        tableStartY,
        marginX,
        defaultFontSize,
        defaultCellPadding,
        maxFinalYNormal,
        maxFinalYCompact,
        baseTableConfig
      );
      finalFontSize = fit.fontSize;
      finalCellPadding = fit.cellPadding;
      useCompactBottom = fit.compactBottom;
    }

    autoTable(doc, {
      ...baseTableConfig,
      startY: tableStartY,
      styles: {
        ...baseTableConfig.styles,
        fontSize: finalFontSize,
        cellPadding: finalCellPadding,
        ...(isSinglePage ? { minCellHeight: 0 } : {}),
      },
      margin: { left: marginX, right: marginX, bottom: isSinglePage ? 17 : 16 },
    });
  } else if (ctx.mode === 'stock-opname') {
    const headers = ['No', 'Kode Aset', 'Kd. Yayasan', 'Nama & Merek Aset', 'Ruangan', 'Tercatat', 'Kondisi Sistem', 'Fisik Nyata', 'Status Cek', 'Catatan Audit'];
    const dataRows = meta.filteredItems.map((item, index) => {
      const room = locationMap.get(item.locationId);
      const labelName = item.brandModel?.trim()
        ? `${item.name} (${item.brandModel.trim()})`
        : item.name;
      return [
        String(index + 1),
        sanitizePdfText(item.code),
        sanitizePdfText(item.foundationCode?.trim() || '-'),
        sanitizePdfText(labelName),
        sanitizePdfText(room ? room.name : '-'),
        sanitizePdfText(`${item.quantity} ${item.unit}`),
        sanitizePdfText(item.condition),
        '........',
        '[  ] Sesuai   [  ] Selisih',
        '',
      ];
    });

    const body =
      dataRows.length > 0
        ? dataRows
        : [
            [
              {
                content: 'Tidak ada data aset untuk diverifikasi.',
                colSpan: headers.length,
                styles: { halign: 'center' as const, textColor: [100, 116, 139] as [number, number, number], fontStyle: 'italic' as const },
              },
            ],
          ];

    const footerRow = ['', 'TOTAL', '', `${meta.filteredItems.length} entri aset`, '', `${totalQtyAll} unit`, '', '', '', ''];

    const defaultFontSize = 6.8;
    const defaultCellPadding = 1.6;
    const baseTableConfig = {
      head: [headers],
      body,
      foot: dataRows.length > 0 ? [footerRow] : undefined,
      showFoot: 'lastPage' as const,
      styles: {
        fontSize: defaultFontSize,
        cellPadding: defaultCellPadding,
        textColor: [30, 41, 59] as [number, number, number],
        valign: 'middle' as const,
        overflow: 'linebreak' as const,
      },
      headStyles: { fillColor: [0, 82, 155] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [239, 246, 255] as [number, number, number],
        textColor: [0, 59, 115] as [number, number, number],
        fontStyle: 'bold' as const,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
      columnStyles: {
        0: { halign: 'center' as const, cellWidth: 7 },
        5: { halign: 'right' as const },
        7: { halign: 'center' as const, cellWidth: 15 },
        8: { cellWidth: 30 },
        9: { cellWidth: 24 },
      },
    };

    let finalFontSize = defaultFontSize;
    let finalCellPadding = defaultCellPadding;

    if (isSinglePage) {
      const fit = resolveSinglePageAutoTableStyle(
        tableStartY,
        marginX,
        defaultFontSize,
        defaultCellPadding,
        maxFinalYNormal,
        maxFinalYCompact,
        baseTableConfig
      );
      finalFontSize = fit.fontSize;
      finalCellPadding = fit.cellPadding;
      useCompactBottom = fit.compactBottom;
    }

    autoTable(doc, {
      ...baseTableConfig,
      startY: tableStartY,
      styles: {
        ...baseTableConfig.styles,
        fontSize: finalFontSize,
        cellPadding: finalCellPadding,
        ...(isSinglePage ? { minCellHeight: 0 } : {}),
      },
      margin: { left: marginX, right: marginX, bottom: isSinglePage ? 17 : 16 },
    });
  } else if (ctx.mode === 'by-item-name') {
    const records = itemNameRecords;
    const headers = ['No', 'Nama Barang (Sama)', 'Kategori', 'Jml Entri', 'Total Unit', 'Total Nilai', 'Kondisi Fisik'];
    let sumEntries = 0;
    let sumUnits = 0;
    let sumVal = 0;

    const dataRows = records.map((rec, index) => {
      sumEntries += rec.itemCount;
      sumUnits += rec.totalUnits;
      sumVal += rec.totalValue;
      return [
        String(index + 1),
        sanitizePdfText(rec.name),
        sanitizePdfText(rec.category),
        String(rec.itemCount),
        `${rec.totalUnits} unit`,
        sanitizePdfText(formatRupiah(rec.totalValue)),
        sanitizePdfText(rec.conditionsText),
      ];
    });

    const body =
      dataRows.length > 0
        ? dataRows
        : [
            [
              {
                content: 'Tidak ada data aset untuk direkap.',
                colSpan: headers.length,
                styles: { halign: 'center' as const, textColor: [100, 116, 139] as [number, number, number], fontStyle: 'italic' as const },
              },
            ],
          ];

    const footerRow = ['', 'TOTAL', '', String(sumEntries), `${sumUnits} unit`, sanitizePdfText(formatRupiah(sumVal)), ''];
    const columnStyles: Record<number, { halign?: 'left' | 'right' | 'center' }> = {
      0: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    };

    const defaultFontSize = 8.1;
    const defaultCellPadding = 2.1;
    const baseTableConfig = {
      head: [headers],
      body,
      foot: dataRows.length > 0 ? [footerRow] : undefined,
      showFoot: 'lastPage' as const,
      styles: {
        fontSize: defaultFontSize,
        cellPadding: defaultCellPadding,
        textColor: [30, 41, 59] as [number, number, number],
        valign: 'middle' as const,
        overflow: 'linebreak' as const,
      },
      headStyles: { fillColor: [0, 82, 155] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [239, 246, 255] as [number, number, number],
        textColor: [0, 59, 115] as [number, number, number],
        fontStyle: 'bold' as const,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
      columnStyles,
    };

    let finalFontSize = defaultFontSize;
    let finalCellPadding = defaultCellPadding;

    if (isSinglePage) {
      const fit = resolveSinglePageAutoTableStyle(
        tableStartY,
        marginX,
        defaultFontSize,
        defaultCellPadding,
        maxFinalYNormal,
        maxFinalYCompact,
        baseTableConfig
      );
      finalFontSize = fit.fontSize;
      finalCellPadding = fit.cellPadding;
      useCompactBottom = fit.compactBottom;
    }

    autoTable(doc, {
      ...baseTableConfig,
      startY: tableStartY,
      styles: {
        ...baseTableConfig.styles,
        fontSize: finalFontSize,
        cellPadding: finalCellPadding,
        ...(isSinglePage ? { minCellHeight: 0 } : {}),
      },
      margin: { left: marginX, right: marginX, bottom: isSinglePage ? 17 : 16 },
    });
  } else if (ctx.mode === 'maintenance-history') {
    const itemMap = new Map(ctx.items.map((i) => [i.id, i]));
    const headers = ['No', 'Tanggal', 'Aset', 'Ruangan', 'Jenis', 'Teknisi', 'Hasil', 'Biaya (Rp)'];
    const dataRows = filteredMaintenanceLogs.map((log, index) => {
      const asset = itemMap.get(log.itemId);
      const room = asset ? locationMap.get(asset.locationId) : undefined;
      return [
        String(index + 1),
        sanitizePdfText(formatDateID(log.date)),
        sanitizePdfText(asset ? `${asset.code} - ${asset.name}` : log.itemId || '-'),
        sanitizePdfText(room ? room.name : '-'),
        sanitizePdfText(log.type),
        sanitizePdfText(log.technician || '-'),
        sanitizePdfText(log.resultCondition),
        sanitizePdfText(formatRupiah(log.cost || 0)),
      ];
    });

    const body =
      dataRows.length > 0
        ? dataRows
        : [
            [
              {
                content: 'Belum ada catatan riwayat servis pada periode ini.',
                colSpan: headers.length,
                styles: { halign: 'center' as const, textColor: [100, 116, 139] as [number, number, number], fontStyle: 'italic' as const },
              },
            ],
          ];

    const footerRow = [
      '',
      '',
      `TOTAL (${filteredMaintenanceLogs.length} servis)`,
      '',
      '',
      '',
      '',
      sanitizePdfText(formatRupiah(totalServiceCost)),
    ];

    const defaultFontSize = 7.6;
    const defaultCellPadding = 1.9;
    const baseTableConfig = {
      head: [headers],
      body,
      foot: dataRows.length > 0 ? [footerRow] : undefined,
      showFoot: 'lastPage' as const,
      styles: {
        fontSize: defaultFontSize,
        cellPadding: defaultCellPadding,
        textColor: [30, 41, 59] as [number, number, number],
        valign: 'middle' as const,
        overflow: 'linebreak' as const,
      },
      headStyles: { fillColor: [0, 82, 155] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [239, 246, 255] as [number, number, number],
        textColor: [0, 59, 115] as [number, number, number],
        fontStyle: 'bold' as const,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
      columnStyles: {
        0: { halign: 'center' as const },
        7: { halign: 'right' as const },
      },
    };

    let finalFontSize = defaultFontSize;
    let finalCellPadding = defaultCellPadding;

    if (isSinglePage) {
      const fit = resolveSinglePageAutoTableStyle(
        tableStartY,
        marginX,
        defaultFontSize,
        defaultCellPadding,
        maxFinalYNormal,
        maxFinalYCompact,
        baseTableConfig
      );
      finalFontSize = fit.fontSize;
      finalCellPadding = fit.cellPadding;
      useCompactBottom = fit.compactBottom;
    }

    autoTable(doc, {
      ...baseTableConfig,
      startY: tableStartY,
      styles: {
        ...baseTableConfig.styles,
        fontSize: finalFontSize,
        cellPadding: finalCellPadding,
        ...(isSinglePage ? { minCellHeight: 0 } : {}),
      },
      margin: { left: marginX, right: marginX, bottom: isSinglePage ? 17 : 16 },
    });
  } else {
    const activeCols = getEffectiveItemColumns(ctx);
    const colDefMap = new Map(ITEM_REPORT_COLUMNS.map((c) => [c.key, c]));
    const headers = activeCols.map((k) => {
      const def = colDefMap.get(k);
      return sanitizePdfText(def?.shortLabel || def?.label || k);
    });
    const dataRows = meta.filteredItems.map((item, index) => {
      const room = locationMap.get(item.locationId);
      return activeCols.map((k) =>
        sanitizePdfText(
          String(
            getItemCellText(k, item, index, room, ctx.settings.reminderDaysBefore, true)
          )
        )
      );
    });

    const body =
      dataRows.length > 0
        ? dataRows
        : [
            [
              {
                content: 'Tidak ada data aset yang sesuai dengan kriteria laporan ini.',
                colSpan: headers.length,
                styles: { halign: 'center' as const, textColor: [100, 116, 139] as [number, number, number], fontStyle: 'italic' as const },
              },
            ],
          ];

    const footerRow = activeCols.map((k, idx) => {
      if (idx === 0) return '';
      if (k === 'name' || (idx === 1 && !activeCols.includes('name'))) return 'TOTAL';
      if (k === 'quantity') return `${totalQtyAll} unit`;
      if (k === 'totalValue') return sanitizePdfText(formatRupiah(totalValAll));
      return '';
    });
    if (!footerRow.includes('TOTAL') && footerRow.length > 1) {
      footerRow[1] = 'TOTAL';
    }

    const columnStyles: Record<number, { halign?: 'left' | 'right' | 'center' }> = {};
    activeCols.forEach((k, idx) => {
      if (colDefMap.get(k)?.align === 'right') {
        columnStyles[idx] = { halign: 'right' };
      }
    });

    const defaultFontSize = activeCols.length >= 10 ? 6.8 : activeCols.length >= 8 ? 7.4 : 8.1;
    const defaultCellPadding = activeCols.length >= 10 ? 1.6 : 2.1;

    const baseTableConfig = {
      head: [headers],
      body,
      foot: dataRows.length > 0 ? [footerRow] : undefined,
      showFoot: 'lastPage' as const,
      styles: {
        fontSize: defaultFontSize,
        cellPadding: defaultCellPadding,
        textColor: [30, 41, 59] as [number, number, number],
        valign: 'middle' as const,
        overflow: 'linebreak' as const,
      },
      headStyles: { fillColor: [0, 82, 155] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [239, 246, 255] as [number, number, number],
        textColor: [0, 59, 115] as [number, number, number],
        fontStyle: 'bold' as const,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
      columnStyles,
      didParseCell: (hookData: { section: string; column: { index: number }; cell: { raw: unknown; styles: { textColor?: unknown; fontStyle?: string } } }) => {
        if (hookData.section !== 'body') return;
        const colKey = activeCols[hookData.column.index];
        const rawText = String(hookData.cell.raw ?? '');
        if (colKey === 'condition') {
          if (rawText === 'Baik') {
            hookData.cell.styles.textColor = [5, 150, 105];
            hookData.cell.styles.fontStyle = 'bold';
          } else if (rawText === 'Perlu Perawatan') {
            hookData.cell.styles.textColor = [180, 83, 9];
            hookData.cell.styles.fontStyle = 'bold';
          } else if (rawText.includes('Rusak')) {
            hookData.cell.styles.textColor = [190, 18, 60];
            hookData.cell.styles.fontStyle = 'bold';
          }
        } else if (colKey === 'maintenanceStatus') {
          const lower = rawText.toLowerCase();
          if (lower.includes('terlambat')) {
            hookData.cell.styles.textColor = [190, 18, 60];
            hookData.cell.styles.fontStyle = 'bold';
          } else if (lower.includes('hari lagi') || lower.includes('hari ini')) {
            hookData.cell.styles.textColor = [180, 83, 9];
            hookData.cell.styles.fontStyle = 'bold';
          } else if (lower.includes('aman') || lower.includes('terjadwal')) {
            hookData.cell.styles.textColor = [5, 150, 105];
          }
        }
      },
    };

    let finalFontSize = defaultFontSize;
    let finalCellPadding = defaultCellPadding;

    if (isSinglePage) {
      const fit = resolveSinglePageAutoTableStyle(
        tableStartY,
        marginX,
        defaultFontSize,
        defaultCellPadding,
        maxFinalYNormal,
        maxFinalYCompact,
        baseTableConfig
      );
      finalFontSize = fit.fontSize;
      finalCellPadding = fit.cellPadding;
      useCompactBottom = fit.compactBottom;
    }

    autoTable(doc, {
      ...baseTableConfig,
      startY: tableStartY,
      styles: {
        ...baseTableConfig.styles,
        fontSize: finalFontSize,
        cellPadding: finalCellPadding,
        ...(isSinglePage ? { minCellHeight: 0 } : {}),
      },
      margin: { left: marginX, right: marginX, bottom: isSinglePage ? 17 : 16 },
    });
  }

  let cursorY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60;

  const activeSummary = useCompactBottom ? summaryCompact : summaryNormal;
  const activeSig = useCompactBottom ? sigCompact : sigNormal;
  const pageBottomThreshold = isSinglePage ? bottomLimitY : pageHeight - 16;

  if (cursorY + activeSummary.gap + activeSummary.boxHeight > pageBottomThreshold) {
    doc.addPage();
    cursorY = 18;
  } else {
    cursorY += activeSummary.gap;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(
    marginX,
    cursorY,
    usableWidth,
    activeSummary.boxHeight,
    1.5,
    1.5,
    'FD'
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(activeSummary.fontSize);
  doc.setTextColor(15, 23, 42);
  doc.text(activeSummary.lines, marginX + 3, cursorY + (useCompactBottom ? 4.8 : 5.6));
  cursorY += activeSummary.boxHeight;

  // Signature Block (3 synchronized columns: Kepala Sekolah, Wakasek Bid. Sarpras, Admin Input Sarpras)
  const sigBottomThreshold = isSinglePage ? bottomLimitY : pageHeight - 14;

  if (cursorY + activeSig.gap + activeSig.blockHeight > sigBottomThreshold) {
    doc.addPage();
    cursorY = 20;
  } else if (isSinglePage && doc.getNumberOfPages() === 1) {
    // Balance framed single-page layout by anchoring signature block cleanly above footer
    cursorY = Math.max(
      cursorY + activeSig.gap,
      bottomLimitY - activeSig.blockHeight
    );
  } else {
    cursorY += activeSig.gap;
  }

  const [principalAsset, viceAsset, adminAsset] = await Promise.all([
    resolveSignatureAssetForPdf(
      sigConfig.principalSignatureMode,
      sigConfig.principalSignatureImage,
      sigConfig.principalQrImage ?? null,
      'Kepala Sekolah',
      sigConfig.principalName,
      sigConfig.principalNip,
      safeSchoolName,
      meta.title
    ),
    resolveSignatureAssetForPdf(
      sigConfig.vicePrincipalSignatureMode,
      sigConfig.vicePrincipalSignatureImage,
      sigConfig.vicePrincipalQrImage ?? null,
      'Wakil Kepala Sekolah Bidang Sarana Prasarana',
      sigConfig.vicePrincipalSarprasName,
      sigConfig.vicePrincipalNip,
      safeSchoolName,
      meta.title
    ),
    resolveSignatureAssetForPdf(
      sigConfig.adminSarprasSignatureMode,
      sigConfig.adminSarprasSignatureImage,
      sigConfig.adminSarprasQrImage ?? null,
      'Admin Input Sarana Prasarana',
      sigConfig.adminSarprasName,
      sigConfig.adminSarprasNip,
      safeSchoolName,
      meta.title
    ),
  ]);

  const sigAssets = [principalAsset, viceAsset, adminAsset];

  activeSig.measuredCols.forEach((col, idx) => {
    const asset = sigAssets[idx];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(activeSig.sigFontSize);
    doc.setTextColor(51, 65, 85);
    doc.text(col.topLines, col.centerX, cursorY, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(activeSig.sigFontSize);
    doc.setTextColor(15, 23, 42);
    doc.text(col.roleLines, col.centerX, cursorY + activeSig.roleOffset, {
      align: 'center',
    });

    const areaTop = cursorY + activeSig.areaOffset;
    if (asset?.info) {
      if (asset.kind === 'qr') {
        const labelReserve = 3.2;
        const maxQrH = activeSig.areaHeight - labelReserve;
        const maxQrW = useCompactBottom ? 26 : 32;
        const ratio = asset.info.width / Math.max(1, asset.info.height);
        let drawW = maxQrH * ratio;
        let drawH = maxQrH;
        if (drawW > maxQrW) {
          drawW = maxQrW;
          drawH = drawW / ratio;
        }
        doc.addImage(
          asset.info.dataUrl,
          asset.info.format,
          col.centerX - drawW / 2,
          areaTop + Math.max(0.2, (maxQrH - drawH) / 2),
          drawW,
          drawH
        );
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(useCompactBottom ? 5.5 : 6.1);
        doc.setTextColor(100, 116, 139);
        doc.text('TTD QR Terverifikasi', col.centerX, areaTop + activeSig.areaHeight - 0.4, {
          align: 'center',
        });
      } else {
        const maxW = useCompactBottom ? 26 : 34;
        const maxH = activeSig.areaHeight - 1.5;
        const ratio = asset.info.width / Math.max(1, asset.info.height);
        let drawW = maxW;
        let drawH = drawW / ratio;
        if (drawH > maxH) {
          drawH = maxH;
          drawW = drawH * ratio;
        }
        doc.addImage(
          asset.info.dataUrl,
          asset.info.format,
          col.centerX - drawW / 2,
          areaTop + (activeSig.areaHeight - drawH) / 2,
          drawW,
          drawH
        );
      }
    }

    const nameY = cursorY + activeSig.nameOffset;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(activeSig.sigFontSize);
    doc.setTextColor(15, 23, 42);
    doc.text(col.nameLines, col.centerX, nameY, { align: 'center' });

    if (col.hasPersonName) {
      const underlineW = Math.min(colWidth - 8, col.nameMaxLineW + 2);
      const underlineY = cursorY + activeSig.underlineOffset;
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.25);
      doc.line(
        col.centerX - underlineW / 2,
        underlineY,
        col.centerX + underlineW / 2,
        underlineY
      );
    }

    if (col.nipLines.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(activeSig.nipFontSize);
      doc.setTextColor(71, 85, 105);
      doc.text(col.nipLines, col.centerX, cursorY + activeSig.nipOffset, {
        align: 'center',
      });
    }
  });

  // Page footer (and frame border if single-page overflows) on every page
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    if (isSinglePage && p > 1) {
      doc.setDrawColor(0, 82, 155);
      doc.setLineWidth(0.7);
      doc.rect(7.5, 7.5, pageWidth - 15, pageHeight - 15);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.rect(9, 9, pageWidth - 18, pageHeight - 18);
    }
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, footerLineY, pageWidth - marginX, footerLineY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`${safeSchoolName} · ${safeAppName}`),
      marginX,
      footerTextY
    );
    doc.text(`Halaman ${p} dari ${pageCount}`, pageWidth - marginX, footerTextY, {
      align: 'right',
    });
  }

  const filename = `${meta.filenameSlug}${isSinglePage ? '-1-lembar' : ''}-${todayISO()}.pdf`;
  return { doc, filename, title: meta.title, subtitle: meta.subtitle };
}

export async function exportReportToPDF(ctx: ReportContext): Promise<string> {
  const { doc, filename } = await buildReportPDFDoc(ctx);
  const pdfBytes = doc.output('arraybuffer');
  saveBytesFile(pdfBytes, filename, 'application/pdf');
  return filename;
}

export async function generateReportPDFBase64(ctx: ReportContext): Promise<{
  filename: string;
  pdfBase64: string;
  title: string;
  subtitle: string;
}> {
  const { doc, filename, title, subtitle } = await buildReportPDFDoc(ctx);
  const rawUri = doc.output('datauristring');
  const pdfBase64 = rawUri.includes(',') ? rawUri.split(',')[1] : rawUri;
  return { filename, pdfBase64, title, subtitle };
}

export async function generateReportPDFBlobUrl(ctx: ReportContext): Promise<{
  filename: string;
  blobUrl: string;
  title: string;
  subtitle: string;
}> {
  const { doc, filename, title, subtitle } = await buildReportPDFDoc(ctx);
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  return { filename, blobUrl, title, subtitle };
}

export async function exportReportToExcel(ctx: ReportContext): Promise<string> {
  const meta = resolveReportMeta(ctx);
  const locationMap = new Map(ctx.locations.map((l) => [l.id, l]));
  const sortedLocations = [...ctx.locations].sort((a, b) =>
    a.code.localeCompare(b.code, 'id') || a.name.localeCompare(b.name, 'id')
  );

  const wb = new ExcelJS.Workbook();
  wb.creator = ctx.settings.appName || 'MAS.T3R';
  wb.created = new Date();
  const ws = wb.addWorksheet('Laporan Inventaris');

  ws.addRow([ctx.settings.schoolName || ctx.settings.appName]);
  ws.addRow([ctx.settings.schoolSubtitle || '']);
  ws.addRow([meta.title]);
  ws.addRow([meta.subtitle]);
  ws.addRow([`Tanggal Cetak: ${formatDateID(todayISO())}`]);
  ws.addRow([]);

  const tableStartRowNumber = 7; // 1-indexed
  let headers: string[] = [];
  const dataRows: (string | number)[][] = [];
  let totalRowValues: (string | number)[] | null = null;
  let rightCols: number[] = [];
  let currencyCols: number[] = [];
  let textCols: number[] = [];
  let centerCols: number[] = [1];

  if (ctx.mode === 'room-summary') {
    const activeCols = getEffectiveRoomColumns(ctx);
    const colDefMap = new Map(ROOM_SUMMARY_COLUMNS.map((c) => [c.key, c]));
    headers = activeCols.map((k) => colDefMap.get(k)?.label || k);
    activeCols.forEach((k, idx) => {
      if (colDefMap.get(k)?.align === 'right') rightCols.push(idx + 1);
      if (k === 'totalValue') currencyCols.push(idx + 1);
    });

    let sumTypes = 0;
    let sumUnits = 0;
    let sumGood = 0;
    let sumCare = 0;
    let sumBroken = 0;
    let sumVal = 0;

    sortedLocations.forEach((room, index) => {
      const roomItems = ctx.items.filter((i) => i.locationId === room.id);
      sumTypes += roomItems.length;
      sumUnits += roomItems.reduce((acc, i) => acc + i.quantity, 0);
      sumGood += roomItems
        .filter((i) => i.condition === 'Baik')
        .reduce((acc, i) => acc + i.quantity, 0);
      sumCare += roomItems
        .filter((i) => i.condition === 'Perlu Perawatan')
        .reduce((acc, i) => acc + i.quantity, 0);
      sumBroken += roomItems
        .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
        .reduce((acc, i) => acc + i.quantity, 0);
      sumVal += roomItems.reduce(
        (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
        0
      );

      dataRows.push(activeCols.map((k) => getRoomCellText(k, room, index, roomItems, false)));
    });

    if (sortedLocations.length > 0) {
      const tRow = activeCols.map((k, idx) => {
        if (idx === 0) return '';
        if (k === 'name' || (idx === 1 && !activeCols.includes('name'))) return 'TOTAL';
        if (k === 'itemTypes') return sumTypes;
        if (k === 'totalUnits') return sumUnits;
        if (k === 'goodUnits') return sumGood;
        if (k === 'careUnits') return sumCare;
        if (k === 'brokenUnits') return sumBroken;
        if (k === 'totalValue') return sumVal;
        return '';
      });
      if (!tRow.includes('TOTAL') && tRow.length > 1) tRow[1] = 'TOTAL';
      totalRowValues = tRow;
    }
  } else if (ctx.mode === 'category-summary') {
    const records = getCategorySummaryRecords(meta.filteredItems);
    headers = ['No', 'Kategori Aset', 'Jumlah Entri', 'Ruangan', 'Total Unit', 'Baik', 'Perawatan', 'Rusak', 'Total Estimasi Nilai (Rp)', 'Porsi (%)'];
    rightCols = [3, 4, 5, 6, 7, 8, 9, 10];
    currencyCols = [9];
    let sumEntries = 0;
    let sumUnits = 0;
    let sumGood = 0;
    let sumCare = 0;
    let sumBroken = 0;
    let sumVal = 0;

    records.forEach((rec, idx) => {
      sumEntries += rec.itemCount;
      sumUnits += rec.totalUnits;
      sumGood += rec.goodUnits;
      sumCare += rec.careUnits;
      sumBroken += rec.brokenUnits;
      sumVal += rec.totalValue;
      dataRows.push([
        idx + 1,
        rec.category,
        rec.itemCount,
        rec.roomCount,
        rec.totalUnits,
        rec.goodUnits,
        rec.careUnits,
        rec.brokenUnits,
        rec.totalValue,
        `${rec.valueSharePct}%`,
      ]);
    });
    if (records.length > 0) {
      totalRowValues = ['', 'TOTAL', sumEntries, '', sumUnits, sumGood, sumCare, sumBroken, sumVal, sumVal > 0 ? '100%' : '0%'];
    }
  } else if (ctx.mode === 'stock-opname') {
    headers = ['No', 'Kode Aset', 'Kode Yayasan', 'Nama Aset', 'Merek / Tipe', 'Ruangan', 'Jumlah Sistem', 'Satuan', 'Kondisi Sistem', 'Jumlah Fisik Nyata', 'Status Cek (Sesuai/Selisih)', 'Catatan Verifikasi'];
    rightCols = [7, 10];
    textCols = [2, 3];
    let sumUnits = 0;
    meta.filteredItems.forEach((item, idx) => {
      const room = locationMap.get(item.locationId);
      sumUnits += item.quantity;
      dataRows.push([
        idx + 1,
        item.code,
        item.foundationCode?.trim() || '-',
        item.name,
        item.brandModel?.trim() || '-',
        room?.name ?? '-',
        item.quantity,
        item.unit,
        item.condition,
        '',
        '',
        item.notes || '',
      ]);
    });
    if (meta.filteredItems.length > 0) {
      totalRowValues = ['', 'TOTAL', '', `${meta.filteredItems.length} Entri Aset`, '', '', sumUnits, 'Unit', '', '', '', ''];
    }
  } else if (ctx.mode === 'by-item-name') {
    const records = getItemNameSummaryRecords(meta.filteredItems);
    headers = ['No', 'Nama Barang (Sama)', 'Kategori', 'Jumlah Entri', 'Total Unit', 'Total Estimasi Nilai (Rp)', 'Kondisi Fisik'];
    rightCols = [4, 5, 6];
    currencyCols = [6];
    let sumEntries = 0;
    let sumUnits = 0;
    let sumVal = 0;
    records.forEach((rec, idx) => {
      sumEntries += rec.itemCount;
      sumUnits += rec.totalUnits;
      sumVal += rec.totalValue;
      dataRows.push([
        idx + 1,
        rec.name,
        rec.category,
        rec.itemCount,
        rec.totalUnits,
        rec.totalValue,
        rec.conditionsText,
      ]);
    });
    if (records.length > 0) {
      totalRowValues = ['', 'TOTAL', '', sumEntries, sumUnits, sumVal, ''];
    }
  } else if (ctx.mode === 'maintenance-history') {
    const logs = getFilteredMaintenanceLogs(
      ctx.maintenanceLogs ?? [],
      ctx.startDate,
      ctx.endDate,
      ctx.selectedMaintenanceType ?? 'ALL',
      getOptionalRoomFilter(ctx).id,
      ctx.items
    );
    const itemMap = new Map(ctx.items.map((i) => [i.id, i]));
    headers = [
      'No',
      'Tanggal',
      'Kode Aset',
      'Nama Aset',
      'Ruangan',
      'Jenis Perawatan',
      'Teknisi / Petugas',
      'Kondisi Hasil',
      'Biaya (Rp)',
      'Catatan',
    ];
    rightCols = [9];
    currencyCols = [9];
    let totalCost = 0;
    logs.forEach((log, idx) => {
      const asset = itemMap.get(log.itemId);
      const room = asset ? locationMap.get(asset.locationId) : undefined;
      const costVal = Math.max(0, log.cost || 0);
      totalCost += costVal;
      dataRows.push([
        idx + 1,
        formatDateID(log.date),
        asset?.code ?? '-',
        asset?.name ?? (log.itemId || '-'),
        room?.name ?? '-',
        log.type,
        log.technician || '-',
        log.resultCondition,
        costVal,
        log.notes || '-',
      ]);
    });
    if (logs.length > 0) {
      totalRowValues = ['', 'TOTAL', '', `${logs.length} Catatan Servis`, '', '', '', '', totalCost, ''];
    }
  } else {
    const activeCols = getEffectiveItemColumns(ctx);
    const colDefMap = new Map(ITEM_REPORT_COLUMNS.map((c) => [c.key, c]));
    headers = activeCols.map((k) => colDefMap.get(k)?.label || k);
    activeCols.forEach((k, idx) => {
      if (colDefMap.get(k)?.align === 'right') rightCols.push(idx + 1);
      if (k === 'unitPrice' || k === 'totalValue') currencyCols.push(idx + 1);
      if (k === 'code' || k === 'foundationCode') textCols.push(idx + 1);
    });

    meta.filteredItems.forEach((item, index) => {
      const room = locationMap.get(item.locationId);
      dataRows.push(
        activeCols.map((k) =>
          getItemCellText(k, item, index, room, ctx.settings.reminderDaysBefore, false)
        )
      );
    });

    if (meta.filteredItems.length > 0) {
      const totalUnits = meta.filteredItems.reduce((acc, i) => acc + i.quantity, 0);
      const totalValue = meta.filteredItems.reduce(
        (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
        0
      );
      const tRow = activeCols.map((k, idx) => {
        if (idx === 0) return '';
        if (k === 'name' || (idx === 1 && !activeCols.includes('name'))) return 'TOTAL';
        if (k === 'quantity') return `${totalUnits} unit`;
        if (k === 'totalValue') return totalValue;
        return '';
      });
      if (!tRow.includes('TOTAL') && tRow.length > 1) tRow[1] = 'TOTAL';
      totalRowValues = tRow;
    }
  }

  const colCount = Math.max(6, headers.length);
  ws.addRow(headers);
  dataRows.forEach((r) => ws.addRow(r));
  if (totalRowValues) ws.addRow(totalRowValues);

  // Style Document Header (Rows 1..5)
  ws.getRow(1).font = { bold: true, size: 13, color: { argb: 'FF0F172A' } };
  ws.getRow(2).font = { size: 10, color: { argb: 'FF475569' } };
  ws.getRow(3).font = { bold: true, size: 11.5, color: { argb: 'FF00529B' } };
  ws.getRow(4).font = { size: 10, color: { argb: 'FF334155' } };
  ws.getRow(5).font = { italic: true, size: 9.5, color: { argb: 'FF64748B' } };

  // Style Table Header Row
  const headerRow = ws.getRow(tableStartRowNumber);
  headerRow.height = 26;
  headerRow.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
  for (let c = 1; c <= headers.length; c++) {
    const cell = headerRow.getCell(c);
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF00529B' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: rightCols.includes(c) ? 'right' : centerCols.includes(c) ? 'center' : 'left',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF003B73' } },
      bottom: { style: 'medium', color: { argb: 'FF003B73' } },
      left: { style: 'thin', color: { argb: 'FF003B73' } },
      right: { style: 'thin', color: { argb: 'FF003B73' } },
    };
  }

  // Style Body Rows
  for (let i = 0; i < dataRows.length; i++) {
    const row = ws.getRow(tableStartRowNumber + 1 + i);
    row.height = 20;
    const isAlt = i % 2 === 1;
    for (let c = 1; c <= headers.length; c++) {
      const cell = row.getCell(c);
      if (isAlt) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' },
        };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: rightCols.includes(c) ? 'right' : centerCols.includes(c) ? 'center' : 'left',
        wrapText: true,
      };
      if (currencyCols.includes(c) && typeof cell.value === 'number') {
        cell.numFmt = '#,##0';
      } else if (textCols.includes(c)) {
        cell.numFmt = '@';
      }
    }
  }

  // Style TOTAL Row
  if (totalRowValues) {
    const totRow = ws.getRow(tableStartRowNumber + 1 + dataRows.length);
    totRow.height = 23;
    totRow.font = { bold: true, size: 10, color: { argb: 'FF003B73' } };
    for (let c = 1; c <= headers.length; c++) {
      const cell = totRow.getCell(c);
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFEFF6FF' },
      };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF93C5FD' } },
        bottom: { style: 'medium', color: { argb: 'FF93C5FD' } },
        left: { style: 'thin', color: { argb: 'FFBFDBFE' } },
        right: { style: 'thin', color: { argb: 'FFBFDBFE' } },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: rightCols.includes(c) ? 'right' : centerCols.includes(c) ? 'center' : 'left',
      };
      if (currencyCols.includes(c) && typeof cell.value === 'number') {
        cell.numFmt = '#,##0';
      }
    }
  }

  // Signature Footer
  const sigConfig = {
    ...createDefaultReportSignatures(),
    ...(ctx.settings.reportSignatures ?? {}),
  };
  const cityLabel = sigConfig.reportCity?.trim() || '';
  const dateSignatureHeading = cityLabel
    ? `${cityLabel}, ${formatDateID(todayISO())}`
    : formatDateID(todayISO());

  const sigCol1 = 2;
  const sigCol2 = Math.max(3, Math.ceil(headers.length / 2));
  const sigCol3 = Math.max(5, headers.length - 1);

  ws.addRow([]);
  const sigTopRow = ws.addRow([]);
  sigTopRow.getCell(sigCol1).value = 'Mengetahui,';
  sigTopRow.getCell(sigCol2).value = 'Menyetujui,';
  sigTopRow.getCell(sigCol3).value = dateSignatureHeading;

  const sigRoleRow = ws.addRow([]);
  sigRoleRow.font = { bold: true, size: 10 };
  sigRoleRow.getCell(sigCol1).value = 'Kepala Sekolah';
  sigRoleRow.getCell(sigCol2).value = 'Wakil Kepsek Bid. Sarpras';
  sigRoleRow.getCell(sigCol3).value = 'Admin Input Sarana Prasarana';

  ws.addRow([]);
  ws.addRow([]);
  const sigNameRow = ws.addRow([]);
  sigNameRow.font = { bold: true, underline: true, size: 10 };
  sigNameRow.getCell(sigCol1).value = sigConfig.principalName || '........................';
  sigNameRow.getCell(sigCol2).value = sigConfig.vicePrincipalSarprasName || '........................';
  sigNameRow.getCell(sigCol3).value = sigConfig.adminSarprasName || '........................';

  // Auto column widths based on table headers & content (excluding title banner)
  for (let c = 1; c <= colCount; c++) {
    const headerLen = String(headers[c - 1] ?? '').length;
    const maxDataLen = dataRows.reduce((best, r) => {
      return Math.max(best, String(r[c - 1] ?? '').length);
    }, headerLen);
    ws.getColumn(c).width = c === 1 ? 6 : Math.min(38, Math.max(13, maxDataLen + 3));
  }

  ws.views = [{ state: 'frozen', ySplit: tableStartRowNumber }];

  const filename = `${meta.filenameSlug}-${todayISO()}.xlsx`;
  const rawBuffer = await wb.xlsx.writeBuffer();
  const excelBuffer =
    rawBuffer instanceof ArrayBuffer ? rawBuffer : new Uint8Array(rawBuffer).buffer;
  saveBytesFile(
    excelBuffer,
    filename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  return filename;
}

export function buildQuickRecapSheetRows(ctx: ReportContext): {
  title: string;
  subtitle: string;
  rowCount: number;
  rows: (string | number)[][];
} {
  const meta = resolveReportMeta(ctx);
  const locationMap = new Map(ctx.locations.map((l) => [l.id, l]));
  const sentAtLabel = new Date().toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rows: (string | number)[][] = [
    [ctx.settings.schoolName || ctx.settings.appName],
    [meta.title],
    [`${meta.subtitle} | Rekap cepat dikirim: ${sentAtLabel}`],
    [],
  ];

  let dataRowCount = 0;

  if (ctx.mode === 'room-summary') {
    const activeCols = getEffectiveRoomColumns(ctx);
    const colDefMap = new Map(ROOM_SUMMARY_COLUMNS.map((c) => [c.key, c]));
    rows.push(activeCols.map((k) => colDefMap.get(k)?.label || k));

    ctx.locations.forEach((room, index) => {
      const roomItems = ctx.items.filter((i) => i.locationId === room.id);
      rows.push(activeCols.map((k) => getRoomCellText(k, room, index, roomItems, false)));
    });
    dataRowCount = ctx.locations.length;

    const showRoomPriceInfo = activeCols.includes('totalValue');
    const totalUnits = ctx.items.reduce((acc, i) => acc + i.quantity, 0);
    const totalValue = ctx.items.reduce(
      (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
      0
    );
    rows.push([]);
    rows.push(
      showRoomPriceInfo
        ? [
            'RINGKASAN',
            `${ctx.locations.length} Ruangan`,
            `${ctx.items.length} Jenis Aset`,
            `${totalUnits} Total Unit`,
            'Total Estimasi Nilai:',
            totalValue,
          ]
        : [
            'RINGKASAN',
            `${ctx.locations.length} Ruangan`,
            `${ctx.items.length} Jenis Aset`,
            `${totalUnits} Total Unit`,
          ]
    );
  } else if (ctx.mode === 'category-summary') {
    const records = getCategorySummaryRecords(meta.filteredItems);
    rows.push(['No', 'Kategori Aset', 'Jml Entri', 'Ruangan', 'Total Unit', 'Baik', 'Perawatan', 'Rusak', 'Total Nilai (Rp)', 'Porsi (%)']);
    let sumUnits = 0;
    let sumVal = 0;
    records.forEach((rec, idx) => {
      sumUnits += rec.totalUnits;
      sumVal += rec.totalValue;
      rows.push([
        idx + 1,
        rec.category,
        rec.itemCount,
        rec.roomCount,
        rec.totalUnits,
        rec.goodUnits,
        rec.careUnits,
        rec.brokenUnits,
        rec.totalValue,
        `${rec.valueSharePct}%`,
      ]);
    });
    dataRowCount = records.length;
    rows.push([]);
    rows.push(['RINGKASAN', `${records.length} Kategori`, `${sumUnits} Total Unit`, 'Total Nilai:', sumVal]);
  } else if (ctx.mode === 'stock-opname') {
    rows.push(['No', 'Kode Aset', 'Kode Yayasan', 'Nama Aset', 'Merek / Tipe', 'Ruangan', 'Jumlah Sistem', 'Satuan', 'Kondisi Sistem', 'Jumlah Fisik', 'Status Verifikasi', 'Catatan']);
    let sumUnits = 0;
    meta.filteredItems.forEach((item, idx) => {
      const room = locationMap.get(item.locationId);
      sumUnits += item.quantity;
      rows.push([
        idx + 1,
        item.code,
        item.foundationCode?.trim() || '-',
        item.name,
        item.brandModel?.trim() || '-',
        room?.name ?? '-',
        item.quantity,
        item.unit,
        item.condition,
        '',
        'Belum Diverifikasi',
        item.notes || '-',
      ]);
    });
    dataRowCount = meta.filteredItems.length;
    rows.push([]);
    rows.push(['RINGKASAN', `${meta.filteredItems.length} Entri Aset`, `${sumUnits} Unit Tercatat`]);
  } else if (ctx.mode === 'by-item-name') {
    const records = getItemNameSummaryRecords(meta.filteredItems);
    rows.push(['No', 'Nama Barang (Sama)', 'Kategori', 'Jml Entri', 'Total Unit', 'Total Nilai (Rp)', 'Kondisi Fisik']);
    let sumEntries = 0;
    let sumUnits = 0;
    let sumVal = 0;
    records.forEach((rec, idx) => {
      sumEntries += rec.itemCount;
      sumUnits += rec.totalUnits;
      sumVal += rec.totalValue;
      rows.push([idx + 1, rec.name, rec.category, rec.itemCount, rec.totalUnits, rec.totalValue, rec.conditionsText]);
    });
    dataRowCount = records.length;
    rows.push([]);
    rows.push(['RINGKASAN', `${records.length} Nama Aset`, `${sumEntries} Entri`, `${sumUnits} Total Unit`, 'Total Nilai:', sumVal]);
  } else if (ctx.mode === 'maintenance-history') {
    const logs = getFilteredMaintenanceLogs(
      ctx.maintenanceLogs ?? [],
      ctx.startDate,
      ctx.endDate,
      ctx.selectedMaintenanceType ?? 'ALL',
      getOptionalRoomFilter(ctx).id,
      ctx.items
    );
    const itemMap = new Map(ctx.items.map((i) => [i.id, i]));
    rows.push(['No', 'Tanggal', 'Kode Aset', 'Nama Aset', 'Ruangan', 'Jenis', 'Teknisi', 'Hasil', 'Biaya (Rp)', 'Catatan']);
    let totalCost = 0;
    logs.forEach((log, idx) => {
      const asset = itemMap.get(log.itemId);
      const room = asset ? locationMap.get(asset.locationId) : undefined;
      const costVal = Math.max(0, log.cost || 0);
      totalCost += costVal;
      rows.push([
        idx + 1,
        formatDateID(log.date),
        asset?.code ?? '-',
        asset?.name ?? (log.itemId || '-'),
        room?.name ?? '-',
        log.type,
        log.technician || '-',
        log.resultCondition,
        costVal,
        log.notes || '-',
      ]);
    });
    dataRowCount = logs.length;
    rows.push([]);
    rows.push(['RINGKASAN', `${logs.length} Catatan Servis`, 'Total Biaya Perawatan:', totalCost]);
  } else {
    const activeCols = getEffectiveItemColumns(ctx);
    const colDefMap = new Map(ITEM_REPORT_COLUMNS.map((c) => [c.key, c]));
    rows.push(activeCols.map((k) => colDefMap.get(k)?.label || k));

    meta.filteredItems.forEach((item, index) => {
      const room = locationMap.get(item.locationId);
      rows.push(
        activeCols.map((k) =>
          getItemCellText(k, item, index, room, ctx.settings.reminderDaysBefore, false)
        )
      );
    });
    dataRowCount = meta.filteredItems.length;

    const showItemPriceInfo =
      activeCols.includes('unitPrice') || activeCols.includes('totalValue');
    const totalUnits = meta.filteredItems.reduce((acc, i) => acc + i.quantity, 0);
    const totalValue = meta.filteredItems.reduce(
      (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
      0
    );
    rows.push([]);
    rows.push(
      showItemPriceInfo
        ? [
            'RINGKASAN',
            `${meta.filteredItems.length} Entri Aset`,
            `${totalUnits} Total Unit`,
            'Total Nilai Aset:',
            totalValue,
          ]
        : ['RINGKASAN', `${meta.filteredItems.length} Entri Aset`, `${totalUnits} Total Unit`]
    );
  }

  return {
    title: meta.title,
    subtitle: meta.subtitle,
    rowCount: dataRowCount,
    rows,
  };
}


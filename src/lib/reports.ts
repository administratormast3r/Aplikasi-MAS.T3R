import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import * as XLSX from 'xlsx';
import {
  AppSettings,
  InventoryItem,
  ItemReportColumnKey,
  LocationRoom,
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

export interface ReportContext {
  mode: ReportMode;
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  selectedLocationId?: string;
  selectedCategory?: string;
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
    return ['no', 'code', 'name', 'brandModel', 'category', 'quantity', 'condition', 'totalValue'];
  }
  if (mode === 'by-date-range') {
    return ['no', 'createdDate', 'acquiredDate', 'code', 'name', 'brandModel', 'room', 'quantity', 'condition'];
  }
  if (mode === 'maintenance') {
    return ['no', 'code', 'name', 'brandModel', 'room', 'condition', 'nextMaintenance', 'maintenanceStatus'];
  }
  return ['no', 'code', 'name', 'brandModel', 'category', 'room', 'quantity', 'condition', 'totalValue'];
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

function resolveReportMeta(ctx: ReportContext): {
  title: string;
  subtitle: string;
  filenameSlug: string;
  filteredItems: InventoryItem[];
} {
  const locationMap = new Map(ctx.locations.map((l) => [l.id, l]));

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

  if (ctx.mode === 'by-category') {
    const cat = ctx.selectedCategory?.trim() || 'ALL';
    const filtered =
      cat === 'ALL'
        ? [...ctx.items].sort(
            (a, b) => a.category.localeCompare(b.category, 'id') || a.code.localeCompare(b.code, 'id')
          )
        : ctx.items
            .filter((i) => i.category === cat)
            .sort((a, b) => a.code.localeCompare(b.code, 'id'));
    return {
      title:
        cat === 'ALL'
          ? 'Laporan Inventaris Semua Kategori Aset'
          : `Laporan Inventaris Kategori: ${cat}`,
      subtitle:
        cat === 'ALL'
          ? `Menampilkan seluruh ${filtered.length} entri aset dikelompokkan berdasarkan kategori`
          : `Kategori Aset: ${cat} · Total ${filtered.length} entri aset`,
      filenameSlug:
        cat === 'ALL' ? 'inventaris-semua-kategori' : `inventaris-kategori-${slugify(cat)}`,
      filteredItems: filtered,
    };
  }

  if (ctx.mode === 'by-date-range') {
    const basis = ctx.dateBasis ?? 'created';
    const from = ctx.startDate || todayISO();
    const to = ctx.endDate || todayISO();
    const filtered = filterItemsByDateRange(ctx.items, from, to, basis);
    const basisLabel =
      basis === 'acquired' ? 'Tanggal Perolehan' : 'Tanggal Input Aset';
    return {
      title: `Laporan Inventaris Periode ${formatDateID(from)} s.d. ${formatDateID(to)}`,
      subtitle: `Filter: ${basisLabel} · Total ${filtered.length} entri aset`,
      filenameSlug: `inventaris-${from}-sd-${to}`,
      filteredItems: filtered,
    };
  }

  if (ctx.mode === 'maintenance') {
    const urgencyRank: Record<string, number> = {
      overdue: 0,
      'due-soon': 1,
      scheduled: 2,
      none: 3,
    };
    const dueItems = ctx.items.filter((item) => {
      const status = getMaintenanceStatus(item, ctx.settings.reminderDaysBefore);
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
    return {
      title: 'Laporan Jadwal & Status Perawatan Aset',
      subtitle: `Ambang pengingat: ${ctx.settings.reminderDaysBefore} hari · Total ${dueItems.length} entri aset`,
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
  const totalValue = roomItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);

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
  let startX = marginX;

  if (isSinglePage) {
    // Clean double frame border suitable for framing and wall display
    doc.setDrawColor(13, 148, 136);
    doc.setLineWidth(0.7);
    doc.rect(7.5, 7.5, pageWidth - 15, pageHeight - 15);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.rect(9, 9, pageWidth - 18, pageHeight - 18);
  }

  const logoSrc = ctx.settings.customLogo || DEFAULT_LOGO_PATH;
  const resolvedLogo = await loadImageForPdf(logoSrc);
  const logoTop = isSinglePage ? 12 : 11;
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
    } catch {
      startX = marginX;
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isSinglePage ? 12 : 12.5);
  doc.setTextColor(15, 23, 42);
  doc.text(ctx.settings.schoolName || ctx.settings.appName, startX, isSinglePage ? 16.5 : 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isSinglePage ? 8.2 : 8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(ctx.settings.schoolSubtitle || ctx.settings.appName, startX, isSinglePage ? 20.8 : 21);
  doc.text(
    `Dicetak pada: ${formatDateID(todayISO())} · Aplikasi: ${ctx.settings.appName}`,
    startX,
    isSinglePage ? 24.8 : 25.5
  );

  doc.setDrawColor(13, 148, 136);
  doc.setLineWidth(0.6);
  const dividerY = isSinglePage ? 28.5 : 29.5;
  doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isSinglePage ? 10 : 10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(meta.title, marginX, isSinglePage ? 34 : 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(isSinglePage ? 8 : 8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(meta.subtitle, marginX, isSinglePage ? 38.5 : 41);

  const tableStartY = isSinglePage ? 42 : 45;
  const footerLineY = isSinglePage ? pageHeight - 15 : pageHeight - 11.5;
  const footerTextY = isSinglePage ? pageHeight - 11.5 : pageHeight - 7.5;
  const bottomLimitY = isSinglePage ? footerLineY - 2 : pageHeight - 14;
  const maxFinalYNormal = bottomLimitY - 58;
  const maxFinalYCompact = bottomLimitY - 43;
  let useCompactBottom = false;

  const sortedLocations = [...ctx.locations].sort((a, b) =>
    a.code.localeCompare(b.code, 'id') || a.name.localeCompare(b.name, 'id')
  );

  const totalQtyAll = meta.filteredItems.reduce((acc, i) => acc + i.quantity, 0);
  const totalValAll = meta.filteredItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);

  if (ctx.mode === 'room-summary') {
    const activeCols = getEffectiveRoomColumns(ctx);
    const colDefMap = new Map(ROOM_SUMMARY_COLUMNS.map((c) => [c.key, c]));
    const headers = activeCols.map((k) => {
      const def = colDefMap.get(k);
      return def?.shortLabel || def?.label || k;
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
      sumVal += roomItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);

      return activeCols.map((k) => String(getRoomCellText(k, room, index, roomItems, true)));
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
      if (k === 'totalValue') return formatRupiah(sumVal);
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
      headStyles: { fillColor: [13, 148, 136] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [240, 253, 250] as [number, number, number],
        textColor: [15, 118, 110] as [number, number, number],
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
  } else {
    const activeCols = getEffectiveItemColumns(ctx);
    const colDefMap = new Map(ITEM_REPORT_COLUMNS.map((c) => [c.key, c]));
    const headers = activeCols.map((k) => {
      const def = colDefMap.get(k);
      return def?.shortLabel || def?.label || k;
    });
    const dataRows = meta.filteredItems.map((item, index) => {
      const room = locationMap.get(item.locationId);
      return activeCols.map((k) =>
        String(
          getItemCellText(k, item, index, room, ctx.settings.reminderDaysBefore, true)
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
      if (k === 'totalValue') return formatRupiah(totalValAll);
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
      headStyles: { fillColor: [13, 148, 136] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      footStyles: {
        fillColor: [240, 253, 250] as [number, number, number],
        textColor: [15, 118, 110] as [number, number, number],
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

  const summaryBoxHeight = useCompactBottom ? 8 : 11;
  const summaryGap = useCompactBottom ? 2.5 : isSinglePage ? 4.5 : 6;
  const pageBottomThreshold = isSinglePage ? bottomLimitY : pageHeight - 16;

  if (cursorY + summaryGap + summaryBoxHeight > pageBottomThreshold) {
    doc.addPage();
    cursorY = 18;
  } else {
    cursorY += summaryGap;
  }

  const goodUnitsSummary = meta.filteredItems
    .filter((i) => i.condition === 'Baik')
    .reduce((acc, i) => acc + i.quantity, 0);
  const careUnitsSummary = meta.filteredItems
    .filter((i) => i.condition === 'Perlu Perawatan')
    .reduce((acc, i) => acc + i.quantity, 0);
  const brokenUnitsSummary = meta.filteredItems
    .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
    .reduce((acc, i) => acc + i.quantity, 0);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, cursorY, pageWidth - marginX * 2, summaryBoxHeight, 1.5, 1.5, 'FD');

  const showPriceInfo =
    ctx.mode === 'room-summary'
      ? getEffectiveRoomColumns(ctx).includes('totalValue')
      : getEffectiveItemColumns(ctx).includes('unitPrice') ||
        getEffectiveItemColumns(ctx).includes('totalValue');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(useCompactBottom ? 7.2 : 8.2);
  doc.setTextColor(15, 23, 42);
  const priceSuffix = showPriceInfo ? ` · Nilai: ${formatRupiah(totalValAll)}` : '';
  const summaryLine =
    ctx.mode === 'room-summary'
      ? `Rekapitulasi: ${sortedLocations.length} ruangan · ${meta.filteredItems.length} jenis aset · ${totalQtyAll} unit (Baik: ${goodUnitsSummary}, Perawatan: ${careUnitsSummary}, Rusak: ${brokenUnitsSummary})${priceSuffix}`
      : `Rekapitulasi: ${meta.filteredItems.length} entri aset · Total ${totalQtyAll} unit (Baik: ${goodUnitsSummary}, Perawatan: ${careUnitsSummary}, Rusak: ${brokenUnitsSummary})${priceSuffix}`;
  doc.text(summaryLine, marginX + 3, cursorY + (useCompactBottom ? 5.2 : 6.7), {
    maxWidth: pageWidth - marginX * 2 - 6,
  });
  cursorY += summaryBoxHeight;

  // Signature Block (3 columns: Kepala Sekolah, Wakasek Bid. Sarpras, Admin Input Sarpras)
  const sigConfig = {
    ...createDefaultReportSignatures(),
    ...(ctx.settings.reportSignatures ?? {}),
  };

  const sigBlockHeight = useCompactBottom ? 29 : isSinglePage ? 38 : 46;
  const sigGap = useCompactBottom ? 3.5 : isSinglePage ? 5.5 : 8;
  const sigBottomThreshold = isSinglePage ? bottomLimitY : pageHeight - 14;

  if (cursorY + sigGap + sigBlockHeight > sigBottomThreshold) {
    doc.addPage();
    cursorY = 20;
  } else if (isSinglePage && doc.getNumberOfPages() === 1) {
    // Balance framed single-page layout by anchoring signature block cleanly near bottom
    cursorY = Math.max(cursorY + sigGap, bottomLimitY - sigBlockHeight);
  } else {
    cursorY += sigGap;
  }

  const usableWidth = pageWidth - marginX * 2; // 182mm
  const colWidth = usableWidth / 3;
  const colCenters = [
    marginX + colWidth * 0.5,
    marginX + colWidth * 1.5,
    marginX + colWidth * 2.5,
  ];

  const [principalAsset, viceAsset, adminAsset] = await Promise.all([
    resolveSignatureAssetForPdf(
      sigConfig.principalSignatureMode,
      sigConfig.principalSignatureImage,
      sigConfig.principalQrImage ?? null,
      'Kepala Sekolah',
      sigConfig.principalName,
      sigConfig.principalNip,
      ctx.settings.schoolName,
      meta.title
    ),
    resolveSignatureAssetForPdf(
      sigConfig.vicePrincipalSignatureMode,
      sigConfig.vicePrincipalSignatureImage,
      sigConfig.vicePrincipalQrImage ?? null,
      'Wakil Kepala Sekolah Bidang Sarana Prasarana',
      sigConfig.vicePrincipalSarprasName,
      sigConfig.vicePrincipalNip,
      ctx.settings.schoolName,
      meta.title
    ),
    resolveSignatureAssetForPdf(
      sigConfig.adminSarprasSignatureMode,
      sigConfig.adminSarprasSignatureImage,
      sigConfig.adminSarprasQrImage ?? null,
      'Admin Input Sarana Prasarana',
      sigConfig.adminSarprasName,
      sigConfig.adminSarprasNip,
      ctx.settings.schoolName,
      meta.title
    ),
  ]);

  const cityLabel = sigConfig.reportCity?.trim() || '';
  const dateSignatureHeading = cityLabel
    ? `${cityLabel}, ${formatDateID(todayISO())}`
    : formatDateID(todayISO());

  const drawSignatureColumn = (
    centerX: number,
    topLine: string,
    roleLine: string,
    personName: string,
    personNip: string,
    asset: { kind: 'image' | 'qr' | 'blank'; info: LoadedImageInfo | null }
  ) => {
    const sigFontSize = useCompactBottom ? 7.4 : 8.2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(sigFontSize);
    doc.setTextColor(51, 65, 85);
    doc.text(topLine, centerX, cursorY, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(sigFontSize);
    doc.setTextColor(15, 23, 42);
    doc.text(roleLine, centerX, cursorY + (useCompactBottom ? 3.5 : 4.2), { align: 'center' });

    const areaTop = cursorY + (useCompactBottom ? 5 : 6.5);
    const areaHeight = useCompactBottom ? 12.5 : 19;

    if (asset.info) {
      if (asset.kind === 'qr') {
        const maxQrH = useCompactBottom ? 11.5 : 16.5;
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
          centerX - drawW / 2,
          areaTop + Math.max(0.2, (maxQrH - drawH) / 2),
          drawW,
          drawH
        );
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(useCompactBottom ? 5.5 : 6.2);
        doc.setTextColor(100, 116, 139);
        doc.text('TTD QR Terverifikasi', centerX, areaTop + areaHeight + 0.3, {
          align: 'center',
        });
      } else {
        const maxW = useCompactBottom ? 26 : 34;
        const maxH = useCompactBottom ? 11 : 16.5;
        const ratio = asset.info.width / asset.info.height;
        let drawW = maxW;
        let drawH = drawW / ratio;
        if (drawH > maxH) {
          drawH = maxH;
          drawW = drawH * ratio;
        }
        doc.addImage(
          asset.info.dataUrl,
          asset.info.format,
          centerX - drawW / 2,
          areaTop + (areaHeight - drawH) / 2,
          drawW,
          drawH
        );
      }
    }

    const nameY = cursorY + (useCompactBottom ? 22 : 30.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(sigFontSize);
    doc.setTextColor(15, 23, 42);
    const displayName = personName.trim()
      ? personName.trim()
      : '........................................';
    doc.text(displayName, centerX, nameY, { align: 'center', maxWidth: colWidth - 4 });

    if (personName.trim()) {
      const textWidth = Math.min(colWidth - 8, doc.getTextWidth(displayName) + 2);
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.25);
      doc.line(centerX - textWidth / 2, nameY + 1, centerX + textWidth / 2, nameY + 1);
    }

    if (personNip.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(useCompactBottom ? 6.6 : 7.2);
      doc.setTextColor(71, 85, 105);
      doc.text(`NIP/NIK. ${personNip.trim()}`, centerX, nameY + (useCompactBottom ? 4 : 4.8), {
        align: 'center',
        maxWidth: colWidth - 4,
      });
    }
  };

  drawSignatureColumn(
    colCenters[0],
    'Mengetahui,',
    'Kepala Sekolah',
    sigConfig.principalName,
    sigConfig.principalNip,
    principalAsset
  );

  drawSignatureColumn(
    colCenters[1],
    'Menyetujui,',
    'Wakil Kepsek Bid. Sarpras',
    sigConfig.vicePrincipalSarprasName,
    sigConfig.vicePrincipalNip,
    viceAsset
  );

  drawSignatureColumn(
    colCenters[2],
    dateSignatureHeading,
    'Admin Input Sarana Prasarana',
    sigConfig.adminSarprasName,
    sigConfig.adminSarprasNip,
    adminAsset
  );

  // Page footer (and frame border if single-page overflows) on every page
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    if (isSinglePage && p > 1) {
      doc.setDrawColor(13, 148, 136);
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
      `${ctx.settings.schoolName || ctx.settings.appName} · ${ctx.settings.appName}`,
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

export function exportReportToExcel(ctx: ReportContext): string {
  const meta = resolveReportMeta(ctx);
  const locationMap = new Map(ctx.locations.map((l) => [l.id, l]));
  const sortedLocations = [...ctx.locations].sort((a, b) =>
    a.code.localeCompare(b.code, 'id') || a.name.localeCompare(b.name, 'id')
  );

  const rows: (string | number)[][] = [
    [ctx.settings.schoolName || ctx.settings.appName],
    [ctx.settings.schoolSubtitle || ''],
    [meta.title],
    [meta.subtitle],
    [`Tanggal Cetak: ${formatDateID(todayISO())}`],
    [],
  ];

  let colCount = 6;
  let tableStartRowIndex = 6;

  if (ctx.mode === 'room-summary') {
    const activeCols = getEffectiveRoomColumns(ctx);
    const colDefMap = new Map(ROOM_SUMMARY_COLUMNS.map((c) => [c.key, c]));
    colCount = activeCols.length;
    tableStartRowIndex = rows.length;
    rows.push(activeCols.map((k) => colDefMap.get(k)?.label || k));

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
      sumVal += roomItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);

      rows.push(activeCols.map((k) => getRoomCellText(k, room, index, roomItems, false)));
    });

    if (sortedLocations.length > 0) {
      const totalRow = activeCols.map((k, idx) => {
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
      if (!totalRow.includes('TOTAL') && totalRow.length > 1) totalRow[1] = 'TOTAL';
      rows.push(totalRow);
    }
  } else {
    const activeCols = getEffectiveItemColumns(ctx);
    const colDefMap = new Map(ITEM_REPORT_COLUMNS.map((c) => [c.key, c]));
    colCount = activeCols.length;
    tableStartRowIndex = rows.length;
    rows.push(activeCols.map((k) => colDefMap.get(k)?.label || k));

    meta.filteredItems.forEach((item, index) => {
      const room = locationMap.get(item.locationId);
      rows.push(
        activeCols.map((k) =>
          getItemCellText(k, item, index, room, ctx.settings.reminderDaysBefore, false)
        )
      );
    });

    if (meta.filteredItems.length > 0) {
      const totalUnits = meta.filteredItems.reduce((acc, i) => acc + i.quantity, 0);
      const totalValue = meta.filteredItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
      const totalRow = activeCols.map((k, idx) => {
        if (idx === 0) return '';
        if (k === 'name' || (idx === 1 && !activeCols.includes('name'))) return 'TOTAL';
        if (k === 'quantity') return totalUnits;
        if (k === 'totalValue') return totalValue;
        return '';
      });
      if (!totalRow.includes('TOTAL') && totalRow.length > 1) totalRow[1] = 'TOTAL';
      rows.push(totalRow);
    }
  }

  const sigConfig = {
    ...createDefaultReportSignatures(),
    ...(ctx.settings.reportSignatures ?? {}),
  };
  const cityLabel = sigConfig.reportCity?.trim() || '';
  const dateSignatureHeading = cityLabel
    ? `${cityLabel}, ${formatDateID(todayISO())}`
    : formatDateID(todayISO());

  rows.push([]);
  rows.push(['Mengetahui,', '', 'Menyetujui,', '', dateSignatureHeading]);
  rows.push([
    'Kepala Sekolah',
    '',
    'Wakil Kepsek Bid. Sarana Prasarana',
    '',
    'Admin Input Sarana Prasarana',
  ]);
  rows.push([]);
  rows.push([]);
  rows.push([
    sigConfig.principalName || '........................',
    '',
    sigConfig.vicePrincipalSarprasName || '........................',
    '',
    sigConfig.adminSarprasName || '........................',
  ]);

  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  const tableRowsOnly = rows.slice(tableStartRowIndex, rows.length - 6);
  worksheet['!cols'] = Array.from({ length: Math.max(6, colCount) }, (_, idx) => {
    const maxLen = tableRowsOnly.reduce((best, r) => {
      const val = String(r[idx] ?? '');
      return Math.max(best, val.length);
    }, 6);
    return {
      wch: idx === 0 ? 6 : Math.min(38, Math.max(12, maxLen + 3)),
    };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan Inventaris');
  const filename = `${meta.filenameSlug}-${todayISO()}.xlsx`;
  const excelBuffer = XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
  }) as ArrayBuffer;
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
    const totalValue = ctx.items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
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
      (acc, i) => acc + i.quantity * i.unitPrice,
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


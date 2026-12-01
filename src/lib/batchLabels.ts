import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { AppSettings, InventoryItem, LocationRoom } from '../types/inventory';
import { saveBytesFile, saveDataUrlFile } from './fileDownload';
import { todayISO } from './utils';
import { fitPdfSingleLine, sanitizePdfText, wrapPdfMaxLines } from './pdfText';

export type LabelTargetScope = 'items' | 'rooms' | 'both';
export type LabelPaperFormat = 'tj121' | 'a4';

export interface PrintableLabelEntry {
  id: string;
  typeLabel: 'Aset' | 'Ruangan';
  code: string;
  title: string;
  subtitle: string;
}

export interface BatchLabelOptions {
  entries: PrintableLabelEntry[];
  schoolName: string;
  paperFormat: LabelPaperFormat;
  startSlot: number; // 1..10
  showCutBorder: boolean;
}

/**
 * Tom & Jerry No. 121 physical geometry (all values in mm)
 * Label size: 75mm x 38mm, 2 columns x 5 rows = 10 labels per sheet.
 * Native Tom & Jerry No. 121 sheet: 162mm x 205mm.
 * A4 sheet: 210mm x 297mm (centered 2x5 grid of 75x38mm labels).
 */
export function getSheetGeometry(paperFormat: LabelPaperFormat) {
  const labelW = 75;
  const labelH = 38;
  const cols = 2;
  const rows = 5;

  if (paperFormat === 'a4') {
    const pageW = 210;
    const pageH = 297;
    const hGap = 10;
    const vGap = 8;
    const marginLeft = (pageW - (cols * labelW + hGap)) / 2; // 25mm
    const marginTop = (pageH - (rows * labelH + (rows - 1) * vGap)) / 2; // 37.5mm
    return {
      pageW,
      pageH,
      labelW,
      labelH,
      cols,
      rows,
      marginLeft,
      marginTop,
      hGap,
      vGap,
      perSheet: cols * rows,
    };
  }

  // Tom & Jerry No. 121 native sheet (162mm x 205mm)
  const pageW = 162;
  const pageH = 205;
  const hGap = 4;
  const vGap = 2.5;
  const marginLeft = (pageW - (cols * labelW + hGap)) / 2; // 4mm
  const marginTop = 2.5;
  return {
    pageW,
    pageH,
    labelW,
    labelH,
    cols,
    rows,
    marginLeft,
    marginTop,
    hGap,
    vGap,
    perSheet: cols * rows,
  };
}

export function buildLabelEntries(
  scope: LabelTargetScope,
  items: InventoryItem[],
  locations: LocationRoom[],
  options?: {
    roomFilterId?: string;
    selectedItemIds?: Set<string>;
    selectedRoomIds?: Set<string>;
    multiplyByQuantity?: boolean;
  }
): PrintableLabelEntry[] {
  const locationMap = new Map(locations.map((l) => [l.id, l]));
  const result: PrintableLabelEntry[] = [];

  if (scope === 'items' || scope === 'both') {
    const filteredItems = items.filter((item) => {
      if (options?.roomFilterId && options.roomFilterId !== 'ALL' && item.locationId !== options.roomFilterId) {
        return false;
      }
      if (options?.selectedItemIds && !options.selectedItemIds.has(item.id)) {
        return false;
      }
      return true;
    });

    for (const item of filteredItems) {
      const room = locationMap.get(item.locationId);
      const copies = options?.multiplyByQuantity
        ? Math.min(50, Math.max(1, item.quantity))
        : 1;
      for (let c = 0; c < copies; c++) {
        result.push({
          id: `${item.id}-${c}`,
          typeLabel: 'Aset',
          code: item.code,
          title: item.name,
          subtitle: `${room?.name ?? 'Tanpa Ruangan'} · ${item.quantity} ${item.unit}`,
        });
      }
    }
  }

  if (scope === 'rooms' || scope === 'both') {
    const filteredRooms = locations.filter((room) => {
      if (options?.roomFilterId && options.roomFilterId !== 'ALL' && room.id !== options.roomFilterId) {
        return false;
      }
      if (options?.selectedRoomIds && !options.selectedRoomIds.has(room.id)) {
        return false;
      }
      return true;
    });

    for (const room of filteredRooms) {
      result.push({
        id: room.id,
        typeLabel: 'Ruangan',
        code: room.code,
        title: room.name,
        subtitle: `${room.category} · ${room.floor || 'Lt. 1'}`,
      });
    }
  }

  return result;
}

export function paginateLabelsForSheets(
  entries: PrintableLabelEntry[],
  startSlot = 1
): (PrintableLabelEntry | null)[][] {
  const perSheet = 10;
  const clampedStart = Math.max(1, Math.min(10, Math.floor(startSlot)));
  const padded: (PrintableLabelEntry | null)[] = [
    ...Array.from({ length: clampedStart - 1 }, () => null),
    ...entries,
  ];
  if (padded.length === 0) return [Array.from({ length: perSheet }, () => null)];

  const sheets: (PrintableLabelEntry | null)[][] = [];
  for (let i = 0; i < padded.length; i += perSheet) {
    const chunk = padded.slice(i, i + perSheet);
    while (chunk.length < perSheet) {
      chunk.push(null);
    }
    sheets.push(chunk);
  }
  return sheets;
}

async function generateQrDataUrl(
  entry: PrintableLabelEntry,
  schoolName: string
): Promise<string> {
  const payload = JSON.stringify({
    jenis: entry.typeLabel,
    kode: entry.code,
    nama: entry.title,
    sekolah: schoolName,
  });
  return await QRCode.toDataURL(payload, {
    width: 280,
    margin: 1,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

function wrapTextLines(text: string, maxCharsPerLine: number, maxLines = 2): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word.slice(0, maxCharsPerLine));
        current = word.slice(maxCharsPerLine);
      }
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines).map((l, idx) =>
    idx === maxLines - 1 && l.length > maxCharsPerLine
      ? `${l.slice(0, maxCharsPerLine - 1)}…`
      : l
  );
}

export async function exportBatchLabelsPDF(
  options: BatchLabelOptions
): Promise<{ filename: string; pageCount: number; labelCount: number }> {
  const geom = getSheetGeometry(options.paperFormat);
  const sheets = paginateLabelsForSheets(options.entries, options.startSlot);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [geom.pageW, geom.pageH],
  });

  // Pre-generate unique QR codes by code+type
  const qrCache = new Map<string, string>();
  for (const entry of options.entries) {
    const cacheKey = `${entry.typeLabel}:${entry.code}`;
    if (!qrCache.has(cacheKey)) {
      qrCache.set(cacheKey, await generateQrDataUrl(entry, options.schoolName));
    }
  }

  for (let sheetIdx = 0; sheetIdx < sheets.length; sheetIdx++) {
    if (sheetIdx > 0) {
      doc.addPage([geom.pageW, geom.pageH], 'portrait');
    }

    const slots = sheets[sheetIdx];
    for (let slotIdx = 0; slotIdx < slots.length; slotIdx++) {
      const entry = slots[slotIdx];
      const col = slotIdx % geom.cols;
      const row = Math.floor(slotIdx / geom.cols);
      const x = geom.marginLeft + col * (geom.labelW + geom.hGap);
      const y = geom.marginTop + row * (geom.labelH + geom.vGap);

      if (options.showCutBorder) {
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.roundedRect(x, y, geom.labelW, geom.labelH, 1.5, 1.5, 'S');
      }

      if (!entry) continue;

      // Top header bar inside 75x38mm label
      const headerH = 6;
      doc.setFillColor(13, 148, 136);
      doc.rect(x + 0.6, y + 0.6, geom.labelW - 1.2, headerH, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.8);
      const typeUpper = sanitizePdfText(entry.typeLabel).toUpperCase();
      const typeW = doc.getTextWidth(typeUpper);

      doc.setFontSize(6.8);
      doc.setTextColor(255, 255, 255);
      const fittedSchool = fitPdfSingleLine(
        doc,
        options.schoolName,
        geom.labelW - 6 - typeW
      );
      doc.text(fittedSchool, x + 2.5, y + 4.5);

      doc.setFontSize(5.8);
      doc.text(typeUpper, x + geom.labelW - 2.5, y + 4.4, {
        align: 'right',
      });

      // QR Code on left (26.5x26.5mm)
      const qrDataUrl = qrCache.get(`${entry.typeLabel}:${entry.code}`);
      const qrSize = 26.5;
      const qrX = x + 2.2;
      const qrY = y + headerH + 2.8;
      if (qrDataUrl) {
        doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      }

      // Text details on right
      const textX = qrX + qrSize + 2.6;
      const maxTextW = geom.labelW - (textX - x) - 2.2;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.8);
      doc.setTextColor(100, 116, 139);
      doc.text(`LABEL ${typeUpper}`, textX, y + headerH + 4.8);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor(15, 23, 42);
      const fittedCode = fitPdfSingleLine(doc, entry.code, maxTextW);
      doc.text(fittedCode, textX, y + headerH + 9.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(15, 23, 42);
      const titleLines = wrapPdfMaxLines(doc, entry.title, maxTextW, 2);
      doc.text(titleLines[0] || '', textX, y + headerH + 14.3);
      if (titleLines[1]) {
        doc.text(titleLines[1], textX, y + headerH + 18.0);
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.4);
      doc.setTextColor(71, 85, 105);
      const subY = titleLines[1] ? y + headerH + 22.8 : y + headerH + 20.5;
      const fittedSub = fitPdfSingleLine(doc, entry.subtitle, maxTextW);
      doc.text(fittedSub, textX, subY);
    }
  }

  const tag = options.paperFormat === 'tj121' ? 'tj121' : 'a4-tj121';
  const filename = `label-barcode-${tag}-${todayISO()}.pdf`;
  const bytes = doc.output('arraybuffer');
  saveBytesFile(bytes, filename, 'application/pdf');

  return {
    filename,
    pageCount: sheets.length,
    labelCount: options.entries.length,
  };
}

export async function renderSheetToPngDataUrl(
  sheetSlots: (PrintableLabelEntry | null)[],
  settings: Pick<AppSettings, 'schoolName'>,
  paperFormat: LabelPaperFormat,
  showCutBorder: boolean
): Promise<string> {
  const geom = getSheetGeometry(paperFormat);
  const pxPerMm = 10; // ~254 DPI crisp PNG
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(geom.pageW * pxPerMm);
  canvas.height = Math.round(geom.pageH * pxPerMm);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const qrCache = new Map<string, string>();
  for (const entry of sheetSlots) {
    if (!entry) continue;
    const key = `${entry.typeLabel}:${entry.code}`;
    if (!qrCache.has(key)) {
      qrCache.set(key, await generateQrDataUrl(entry, settings.schoolName));
    }
  }

  for (let slotIdx = 0; slotIdx < sheetSlots.length; slotIdx++) {
    const entry = sheetSlots[slotIdx];
    const col = slotIdx % geom.cols;
    const row = Math.floor(slotIdx / geom.cols);
    const x = (geom.marginLeft + col * (geom.labelW + geom.hGap)) * pxPerMm;
    const y = (geom.marginTop + row * (geom.labelH + geom.vGap)) * pxPerMm;
    const w = geom.labelW * pxPerMm;
    const h = geom.labelH * pxPerMm;

    if (showCutBorder) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    }

    if (!entry) continue;

    const headerH = 6 * pxPerMm;
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(x + 6, y + 6, w - 12, headerH);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(settings.schoolName.slice(0, 32), x + 24, y + 45);

    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(entry.typeLabel.toUpperCase(), x + w - 24, y + 44);
    ctx.textAlign = 'left';

    const qrDataUrl = qrCache.get(`${entry.typeLabel}:${entry.code}`) ?? '';
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const qrSize = 26.5 * pxPerMm;
        const qrX = x + 22;
        const qrY = y + headerH + 28;
        ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

        const textX = qrX + qrSize + 26;
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`LABEL ${entry.typeLabel.toUpperCase()}`, textX, y + headerH + 52);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 31px monospace';
        ctx.fillText(entry.code.slice(0, 18), textX, y + headerH + 96);

        ctx.font = 'bold 26px sans-serif';
        const lines = wrapTextLines(entry.title, 22, 2);
        ctx.fillText(lines[0] || '', textX, y + headerH + 146);
        if (lines[1]) {
          ctx.fillText(lines[1], textX, y + headerH + 182);
        }

        ctx.fillStyle = '#475569';
        ctx.font = '22px sans-serif';
        const subY = lines[1] ? y + headerH + 232 : y + headerH + 210;
        ctx.fillText(entry.subtitle.slice(0, 28), textX, subY);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = qrDataUrl;
    });
  }

  return canvas.toDataURL('image/png');
}

export function downloadSheetPng(dataUrl: string, sheetNumber: number, paperFormat: LabelPaperFormat) {
  const tag = paperFormat === 'tj121' ? 'tj121' : 'a4-tj121';
  saveDataUrlFile(
    dataUrl,
    `label-barcode-${tag}-lembar-${sheetNumber}-${todayISO()}.png`,
    'image/png'
  );
}

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import {
  AppSettings,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
} from '../types/inventory';
import { saveBytesFile } from './fileDownload';
import {
  formatDateID,
  formatRupiah,
  getMaintenanceStatus,
  todayISO,
} from './utils';
import { DEFAULT_LOGO_PATH } from '../data/seedData';
import { fitPdfSingleLine, sanitizePdfText } from './pdfText';

interface LoadedImageInfo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

async function loadImageForCard(src: string): Promise<LoadedImageInfo | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 256;
        const natH = img.naturalHeight || 256;
        const maxDim = 320;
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

async function renderAssetMonitoringCardOnDoc(
  doc: jsPDF,
  item: InventoryItem,
  room: LocationRoom | undefined,
  logs: MaintenanceLog[],
  settings: AppSettings,
  sharedLogoImg: LoadedImageInfo | null
): Promise<void> {
  const startPage = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  // Outer hanging card border
  doc.setDrawColor(0, 59, 115);
  doc.setLineWidth(0.7);
  doc.roundedRect(marginX - 2, 8, contentWidth + 4, pageHeight - 16, 3, 3, 'S');

  // Top hanging punch hole indicator
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.45);
  doc.circle(pageWidth / 2, 13.5, 2.8, 'S');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('LUBANG GANTUNG KARTU', pageWidth / 2, 18.8, { align: 'center' });

  // Kop Sekolah + QR Asset
  const headerTop = 22;
  let textStartX = marginX + 2;
  const qrDataUrl = await QRCode.toDataURL(
    JSON.stringify({
      app: 'MAS.T3R',
      type: 'asset',
      code: item.code,
      ...(item.foundationCode?.trim()
        ? { foundationCode: item.foundationCode.trim() }
        : {}),
      id: item.id,
    }),
    {
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    }
  ).catch(() => '');

  let logoBottom = headerTop;
  if (sharedLogoImg) {
    const box = 14;
    const ratio = sharedLogoImg.width / sharedLogoImg.height;
    const drawW = ratio >= 1 ? box : box * ratio;
    const drawH = ratio >= 1 ? box / ratio : box;
    doc.addImage(
      sharedLogoImg.dataUrl,
      sharedLogoImg.format,
      marginX + 2 + (box - drawW) / 2,
      headerTop + (box - drawH) / 2,
      drawW,
      drawH
    );
    textStartX = marginX + 19;
    logoBottom = headerTop + box;
  }

  // QR Code Box at Top Right
  const qrSize = 23;
  const qrX = pageWidth - marginX - qrSize - 2;
  let qrBoxBottom = headerTop;
  if (qrDataUrl) {
    const qrImg = await loadImageForCard(qrDataUrl);
    if (qrImg) {
      const foundationTrimmed = item.foundationCode?.trim() || '';
      const extraQrH = foundationTrimmed ? 10 : 6.5;
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.roundedRect(qrX - 1.5, headerTop - 1, qrSize + 3, qrSize + extraQrH, 1.5, 1.5, 'S');
      doc.addImage(qrImg.dataUrl, qrImg.format, qrX, headerTop, qrSize, qrSize);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(15, 23, 42);
      const qrCodeLabel = fitPdfSingleLine(doc, item.code, qrSize + 1.5);
      doc.text(qrCodeLabel, qrX + qrSize / 2, headerTop + qrSize + 3.4, {
        align: 'center',
      });
      if (foundationTrimmed) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.5);
        doc.setTextColor(67, 56, 202);
        const yysQrLabel = fitPdfSingleLine(doc, `YYS: ${foundationTrimmed}`, qrSize + 2.0);
        doc.text(yysQrLabel, qrX + qrSize / 2, headerTop + qrSize + 6.8, {
          align: 'center',
        });
      }
      qrBoxBottom = headerTop + qrSize + extraQrH - 1;
    }
  }

  // Wrap Header lines safely within space to the left of QR box
  const headerMaxW = Math.max(60, qrX - 4 - textStartX);
  const safeAppName = sanitizePdfText(settings.appName || 'MAS.T3R');
  const safeSchoolName = sanitizePdfText(settings.schoolName || safeAppName);
  const safeSchoolSub = sanitizePdfText(settings.schoolSubtitle || safeAppName);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  const schoolNameLines = doc.splitTextToSize(safeSchoolName, headerMaxW) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  const schoolSubLines = doc.splitTextToSize(safeSchoolSub, headerMaxW) as string[];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const cardTitleLines = doc.splitTextToSize(
    'KARTU MONITORING PERBAIKAN & SERVIS ASET',
    headerMaxW
  ) as string[];

  let hdrY = headerTop + 4.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(schoolNameLines, textStartX, hdrY);
  hdrY += schoolNameLines.length * 4.5 + 0.6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text(schoolSubLines, textStartX, hdrY);
  hdrY += schoolSubLines.length * 3.6 + 1.2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 82, 155);
  doc.text(cardTitleLines, textStartX, hdrY);
  const headerTextBottom = hdrY + (cardTitleLines.length - 1) * 4.0;

  // Divider below the tallest element in Kop
  const dividerY = Math.max(headerTop + 26.5, headerTextBottom + 2.5, logoBottom + 2, qrBoxBottom + 1.5);
  doc.setDrawColor(0, 82, 155);
  doc.setLineWidth(0.5);
  doc.line(marginX + 2, dividerY, pageWidth - marginX - 2, dividerY);

  // Asset Details Box (dynamic wrapped 2-column rows so multi-line values never collide)
  const infoY = dividerY + 3;
  const infoLeftW = contentWidth - 4;
  const col1X = marginX + 5;
  const col2X = marginX + 95;
  const col1LabelW = 24;
  const col2LabelW = 28;
  const col1ValMaxW = col2X - (col1X + col1LabelW) - 4;
  const col2ValMaxW = pageWidth - marginX - 4 - (col2X + col2LabelW);
  const fieldLineH = 3.8;
  const fieldRowGap = 2.0;

  interface MeasuredField {
    label: string;
    lines: string[];
    height: number;
  }

  const measureFields = (
    defs: Array<{ label: string; val: string }>,
    maxValW: number
  ): MeasuredField[] => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    return defs.map((d) => {
      const cleanVal = sanitizePdfText(d.val || '-');
      const lines = doc.splitTextToSize(cleanVal || '-', maxValW) as string[];
      return {
        label: sanitizePdfText(d.label),
        lines: lines.length > 0 ? lines : ['-'],
        height: Math.max(1, lines.length) * fieldLineH + fieldRowGap,
      };
    });
  };

  const leftFields = measureFields(
    [
      { label: 'Kode Aset', val: item.code },
      { label: 'Kode Yayasan', val: item.foundationCode?.trim() || '-' },
      { label: 'Nama Aset', val: item.name },
      { label: 'Merek / Tipe', val: item.brandModel || '-' },
      { label: 'Kategori', val: item.category },
    ],
    col1ValMaxW
  );

  const rightFields = measureFields(
    [
      { label: 'Ruangan', val: room ? `${room.name} (${room.code})` : '-' },
      { label: 'Jumlah / Kondisi', val: `${item.quantity} ${item.unit} · ${item.condition}` },
      {
        label: 'Perolehan',
        val: item.isLegacyAsset
          ? `${formatDateID(item.acquiredDate)} (Aset Lama)`
          : `${formatDateID(item.acquiredDate)} · ${formatRupiah(item.unitPrice)}`,
      },
      { label: 'PJ Ruangan', val: room?.picName || '-' },
    ],
    col2ValMaxW
  );

  const leftContentH = leftFields.reduce((acc, f) => acc + f.height, 0);
  const rightContentH = rightFields.reduce((acc, f) => acc + f.height, 0);
  const detailsBoxH = Math.max(28, Math.max(leftContentH, rightContentH) + 5.5);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX + 2, infoY, infoLeftW, detailsBoxH, 2, 2, 'FD');

  const drawMeasuredColumn = (
    fields: MeasuredField[],
    startColX: number,
    labelOffsetW: number
  ) => {
    let rowY = infoY + 5.5;
    for (const f of fields) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(100, 116, 139);
      doc.text(f.label, startColX, rowY);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(15, 23, 42);
      doc.text(f.lines, startColX + labelOffsetW, rowY);

      rowY += f.height;
    }
  };

  drawMeasuredColumn(leftFields, col1X, col1LabelW);
  drawMeasuredColumn(rightFields, col2X, col2LabelW);

  // Routine Maintenance Schedule Box (dynamic wrapped height)
  const schedY = infoY + detailsBoxH + 3;
  const mStatus = getMaintenanceStatus(item, settings.reminderDaysBefore);
  const intervalLabel =
    item.maintenanceIntervalDays > 0
      ? `Setiap ${item.maintenanceIntervalDays} hari`
      : 'Tidak terjadwal rutin';
  const lastSvcLabel = formatDateID(item.lastMaintenanceDate);
  const nextSvcLabel = formatDateID(item.nextMaintenanceDate);
  const schedText = sanitizePdfText(
    `Interval: ${intervalLabel} | Servis Terakhir: ${lastSvcLabel} | Jadwal Berikutnya: ${nextSvcLabel} (${mStatus.label})`
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const schedLines = doc.splitTextToSize(schedText, infoLeftW - 6) as string[];
  const schedBoxH = Math.max(13, 8.2 + schedLines.length * 3.8 + 2.2);

  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(marginX + 2, schedY, infoLeftW, schedBoxH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(0, 59, 115);
  doc.text('JADWAL PERAWATAN RUTIN:', col1X, schedY + 5.0);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(schedLines, col1X, schedY + 9.4);

  // Table Header Title & Subtitle
  const tableTitleY = schedY + schedBoxH + 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  const tableHeadingLines = doc.splitTextToSize(
    'CATATAN PERBAIKAN, KENDALA & SERVIS BERKALA',
    infoLeftW
  ) as string[];
  doc.text(tableHeadingLines, marginX + 2, tableTitleY);

  const subTitleY = tableTitleY + tableHeadingLines.length * 4.0;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  const tableSubLines = doc.splitTextToSize(
    'Gantungkan kartu ini pada unit aset. Baris kosong di bawah dapat ditulis manual oleh teknisi/petugas saat pemeriksaan.',
    infoLeftW
  ) as string[];
  doc.text(tableSubLines, marginX + 2, subTitleY);

  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const existingRows = sortedLogs.map((log, idx) => [
    String(idx + 1),
    sanitizePdfText(formatDateID(log.date)),
    sanitizePdfText(log.type),
    sanitizePdfText(log.notes || '-'),
    sanitizePdfText(
      `${log.resultCondition}${log.cost > 0 ? `\n(${formatRupiah(log.cost)})` : ''}`
    ),
    sanitizePdfText(log.technician || '-'),
    'Tercatat App',
  ]);

  const blankRowsCount = Math.max(8, 15 - existingRows.length);
  const blankRows = Array.from({ length: blankRowsCount }, (_, idx) => [
    String(existingRows.length + idx + 1),
    '',
    '',
    '',
    '',
    '',
    '',
  ]);

  autoTable(doc, {
    startY: subTitleY + tableSubLines.length * 3.2 + 2.2,
    head: [
      [
        'No',
        'Tanggal',
        'Jenis',
        'Kendala / Tindakan Perbaikan',
        'Hasil Kondisi / Biaya',
        'Teknisi',
        'Paraf',
      ],
    ],
    body: [...existingRows, ...blankRows],
    styles: {
      fontSize: 7.6,
      cellPadding: 2.4,
      minCellHeight: 8.5,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [0, 82, 155],
      textColor: 255,
      fontStyle: 'bold',
      minCellHeight: 8,
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 23 },
      2: { cellWidth: 18 },
      3: { cellWidth: 58 },
      4: { cellWidth: 30 },
      5: { cellWidth: 24 },
      6: { cellWidth: 16, halign: 'center' },
    },
    margin: { left: marginX + 2, right: marginX + 2, bottom: 20 },
  });

  // Card Footer for this item's pages
  const endPage = doc.getNumberOfPages();
  const itemPageCount = endPage - startPage + 1;
  for (let p = startPage; p <= endPage; p++) {
    doc.setPage(p);
    if (p > startPage) {
      doc.setDrawColor(0, 59, 115);
      doc.setLineWidth(0.7);
      doc.roundedRect(marginX - 2, 8, contentWidth + 4, pageHeight - 16, 3, 3, 'S');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`Dicetak: ${formatDateID(todayISO())} · ${safeAppName} (${item.code})`),
      marginX + 2,
      pageHeight - 11.5
    );
    doc.text(
      `Hal ${p - startPage + 1}/${itemPageCount}`,
      pageWidth - marginX - 2,
      pageHeight - 11.5,
      {
        align: 'right',
      }
    );
  }
}

export async function exportAssetMonitoringCardPDF(
  item: InventoryItem,
  room: LocationRoom | undefined,
  logs: MaintenanceLog[],
  settings: AppSettings
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const logoSrc = settings.customLogo || DEFAULT_LOGO_PATH;
  const sharedLogoImg = await loadImageForCard(logoSrc);
  await renderAssetMonitoringCardOnDoc(doc, item, room, logs, settings, sharedLogoImg);

  const slug = item.code.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
  const filename = `kartu-monitoring-servis-${slug}-${todayISO()}.pdf`;
  const pdfBytes = doc.output('arraybuffer');
  saveBytesFile(pdfBytes, filename, 'application/pdf');
  return filename;
}

export async function exportBulkAssetMonitoringCardsPDF(
  targetItems: InventoryItem[],
  locationMap: Map<string, LocationRoom>,
  allLogs: MaintenanceLog[],
  settings: AppSettings,
  labelSlug = 'massal'
): Promise<string> {
  if (targetItems.length === 0) {
    throw new Error('Tidak ada aset yang dipilih untuk dicetak kartu servis.');
  }
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const logoSrc = settings.customLogo || DEFAULT_LOGO_PATH;
  const sharedLogoImg = await loadImageForCard(logoSrc);

  const logsByItem = new Map<string, MaintenanceLog[]>();
  for (const log of allLogs) {
    const arr = logsByItem.get(log.itemId);
    if (arr) {
      arr.push(log);
    } else {
      logsByItem.set(log.itemId, [log]);
    }
  }

  for (let i = 0; i < targetItems.length; i += 1) {
    if (i > 0) {
      doc.addPage();
    }
    const item = targetItems[i];
    await renderAssetMonitoringCardOnDoc(
      doc,
      item,
      locationMap.get(item.locationId),
      logsByItem.get(item.id) ?? [],
      settings,
      sharedLogoImg
    );
  }

  const safeSlug = labelSlug.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() || 'massal';
  const filename = `kartu-monitoring-servis-${safeSlug}-${targetItems.length}-aset-${todayISO()}.pdf`;
  const pdfBytes = doc.output('arraybuffer');
  saveBytesFile(pdfBytes, filename, 'application/pdf');
  return filename;
}

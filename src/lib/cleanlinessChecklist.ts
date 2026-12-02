import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppSettings, LocationRoom } from '../types/inventory';
import { saveBytesFile } from './fileDownload';
import { DEFAULT_LOGO_PATH } from '../data/seedData';
import { fitPdfSingleLine, sanitizePdfText, wrapPdfMaxLines } from './pdfText';
import {
  CleanlinessTemplateId,
  detectChecklistTemplateForRoom,
  getCleanlinessTemplateById,
} from './cleanlinessTemplates';

interface LoadedImageInfo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

export interface CleanlinessChecklistPdfOptions {
  templateId?: CleanlinessTemplateId | 'auto';
  customItems?: string[];
  monthYearValue?: string; // "YYYY-MM"
  daysInMonth?: number; // 28 | 29 | 30 | 31
}

export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export function getCurrentYearMonthValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getDaysInMonthFromYYYYMM(monthYearValue?: string): number {
  if (!monthYearValue || !/^\d{4}-\d{2}$/.test(monthYearValue.trim())) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  }
  const [yStr, mStr] = monthYearValue.trim().split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || monthIndex < 0 || monthIndex > 11) {
    return 31;
  }
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function formatMonthYearHeaderLabel(monthYearValue?: string): string {
  if (!monthYearValue || !/^\d{4}-\d{2}$/.test(monthYearValue.trim())) {
    const now = new Date();
    return `Bulan: ${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  }
  const [yStr, mStr] = monthYearValue.trim().split('-');
  const monthIdx = Number(mStr) - 1;
  const monthName = INDONESIAN_MONTHS[monthIdx] || 'Januari';
  return `Bulan: ${monthName} ${yStr}`;
}

function resolveEffectiveDaysInMonth(options?: CleanlinessChecklistPdfOptions): number {
  if (
    typeof options?.daysInMonth === 'number' &&
    options.daysInMonth >= 28 &&
    options.daysInMonth <= 31
  ) {
    return Math.round(options.daysInMonth);
  }
  if (options?.monthYearValue) {
    return getDaysInMonthFromYYYYMM(options.monthYearValue);
  }
  return 31;
}

async function loadImage(src: string): Promise<LoadedImageInfo | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 256;
        const natH = img.naturalHeight || 256;
        const maxDim = 240;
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

function drawA4DoubleFrame(doc: jsPDF, pageWidth: number, pageHeight: number) {
  doc.setDrawColor(0, 82, 155); // Tarakanita Blue
  doc.setLineWidth(0.75);
  doc.rect(9, 8, pageWidth - 18, pageHeight - 16, 'S');
  doc.setLineWidth(0.28);
  doc.rect(10.5, 9.5, pageWidth - 21, pageHeight - 19, 'S');
}

function renderRoomCleanlinessPage(
  doc: jsPDF,
  room: LocationRoom,
  settings: AppSettings,
  monthNameYear: string,
  options: CleanlinessChecklistPdfOptions | undefined,
  logoImg: LoadedImageInfo | null,
  effectiveDays: number
) {
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm
  const innerBottomLimit = pageHeight - 13; // 284mm

  const template =
    options?.templateId && options.templateId !== 'auto'
      ? getCleanlinessTemplateById(options.templateId)
      : detectChecklistTemplateForRoom(room);

  const rawItems =
    options?.customItems && options.customItems.length > 0
      ? options.customItems
      : template.items;

  const checklistItems = rawItems
    .map((item) => sanitizePdfText(item).replace(/^\d+\.\s*/, '').trim())
    .filter((item) => item.length > 0);

  const safeChecklist = checklistItems.length > 0 ? checklistItems : template.items;

  drawA4DoubleFrame(doc, pageWidth, pageHeight);

  let currentY = 13.5;

  // Header Kop (Logo locked left, text safely to the right -> zero overlap)
  const logoBoxSize = 15;
  if (logoImg) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.roundedRect(marginX, currentY, logoBoxSize, logoBoxSize, 1.5, 1.5, 'FD');
      const pad = 1;
      const avail = logoBoxSize - pad * 2;
      const ratio = Math.min(avail / logoImg.width, avail / logoImg.height);
      const drawW = logoImg.width * ratio;
      const drawH = logoImg.height * ratio;
      doc.addImage(
        logoImg.dataUrl,
        logoImg.format,
        marginX + (logoBoxSize - drawW) / 2,
        currentY + (logoBoxSize - drawH) / 2,
        drawW,
        drawH
      );
    } catch {
      // Skip broken image cleanly
    }
  }

  const textStartX = logoImg ? marginX + logoBoxSize + 3.5 : marginX;
  const textMaxW = pageWidth - marginX - textStartX;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(0, 82, 155);
  doc.text(
    fitPdfSingleLine(doc, settings.schoolName || 'SEKOLAH TARAKANITA', textMaxW),
    textStartX,
    currentY + 4.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  doc.text(
    fitPdfSingleLine(
      doc,
      settings.schoolSubtitle || 'Manajemen Sarana & Prasarana Sekolah · MAS.T3R',
      textMaxW
    ),
    textStartX,
    currentY + 9.2
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    fitPdfSingleLine(
      doc,
      `FORM CHECKLIST KEBERSIHAN & KERAPIAN HARIAN (${template.shortLabel.toUpperCase()})`,
      textMaxW
    ),
    textStartX,
    currentY + 13.6
  );

  currentY += 17.5;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.45);
  doc.line(marginX, currentY, pageWidth - marginX, currentY);
  currentY += 3;

  // Title Banner
  doc.setFillColor(0, 82, 155);
  doc.roundedRect(marginX, currentY, contentWidth, 8, 1.2, 1.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(255, 255, 255);
  doc.text(
    fitPdfSingleLine(
      doc,
      `CHECKLIST KEBERSIHAN RUANGAN - ${template.bannerLabel.toUpperCase()}`,
      contentWidth - 8
    ),
    pageWidth / 2,
    currentY + 5.3,
    { align: 'center' }
  );
  currentY += 10.5;

  // Room Info Card (dynamic height, bounded columns)
  const infoPadX = 3.5;
  const leftInfoW = 108;
  const rightInfoW = contentWidth - infoPadX * 2 - leftInfoW - 4;
  const cleanNoteText = `Catatan: ${room.notes?.trim() || template.defaultRoomNote}`;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  const noteLines = wrapPdfMaxLines(doc, cleanNoteText, contentWidth - infoPadX * 2, 2);
  const infoBoxH = noteLines.length > 1 ? 20.8 : 17.4;

  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, currentY, contentWidth, infoBoxH, 1.4, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  doc.setTextColor(15, 23, 42);
  doc.text(
    fitPdfSingleLine(doc, `Ruangan: ${room.name} (${room.code})`, leftInfoW),
    marginX + infoPadX,
    currentY + 4.9
  );

  doc.setTextColor(0, 82, 155);
  doc.text(
    fitPdfSingleLine(doc, monthNameYear, rightInfoW),
    pageWidth - marginX - infoPadX,
    currentY + 4.9,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    fitPdfSingleLine(
      doc,
      `Kategori: ${room.category}  |  Lantai: ${room.floor || '-'}  |  PIC: ${room.picName || 'Belum ada PIC'}`,
      leftInfoW
    ),
    marginX + infoPadX,
    currentY + 9.4
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(
    fitPdfSingleLine(doc, `Jenis Form: ${template.shortLabel} (${effectiveDays} Hari)`, rightInfoW),
    pageWidth - marginX - infoPadX,
    currentY + 9.4,
    { align: 'right' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(71, 85, 105);
  noteLines.forEach((line, idx) => {
    doc.text(line, marginX + infoPadX, currentY + 13.8 + idx * 3.4);
  });

  currentY += infoBoxH + 3.5;

  // Compact vertical metrics when there are more than 7 custom rows
  const isDenseList = safeChecklist.length > 7;
  const bodyFontSize = isDenseList ? 6.8 : 7.2;
  const cellPadV = isDenseList ? 1.25 : 1.65;
  const minCellH = isDenseList ? 5.6 : 6.6;

  // SECTION A: Tanggal 1 - 15 (17 cols -> 7 + 70 + 15*7 = 182mm)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(0, 59, 115);
  doc.text('PERIODE TANGGAL 1 s.d. 15', marginX, currentY);
  currentY += 1.6;

  const body1 = safeChecklist.map((item, idx) => [
    `${idx + 1}`,
    item,
    '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
  ]);

  autoTable(doc, {
    startY: currentY,
    tableWidth: contentWidth,
    head: [[
      'No',
      `Aspek Kebersihan (${template.shortLabel})`,
      '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15',
    ]],
    body: body1,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      overflow: 'linebreak',
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [0, 82, 155],
      textColor: [255, 255, 255],
      fontSize: 7.3,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      cellPadding: { top: 1.6, bottom: 1.6, left: 0.9, right: 0.9 },
    },
    bodyStyles: {
      fontSize: bodyFontSize,
      textColor: [15, 23, 42],
      valign: 'middle',
      cellPadding: { top: cellPadV, bottom: cellPadV, left: 1.3, right: 1.3 },
      minCellHeight: minCellH,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 7, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 70, halign: 'left' },
      2: { cellWidth: 7, halign: 'center' },
      3: { cellWidth: 7, halign: 'center' },
      4: { cellWidth: 7, halign: 'center' },
      5: { cellWidth: 7, halign: 'center' },
      6: { cellWidth: 7, halign: 'center' },
      7: { cellWidth: 7, halign: 'center' },
      8: { cellWidth: 7, halign: 'center' },
      9: { cellWidth: 7, halign: 'center' },
      10: { cellWidth: 7, halign: 'center' },
      11: { cellWidth: 7, halign: 'center' },
      12: { cellWidth: 7, halign: 'center' },
      13: { cellWidth: 7, halign: 'center' },
      14: { cellWidth: 7, halign: 'center' },
      15: { cellWidth: 7, halign: 'center' },
      16: { cellWidth: 7, halign: 'center' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'head' && hookData.column.index === 1) {
        hookData.cell.styles.halign = 'left';
      }
    },
    margin: { left: marginX, right: marginX },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  currentY = ((doc as any).lastAutoTable?.finalY ?? currentY + 60) + 4.2;

  // SECTION B: Tanggal 16 s.d. effectiveDays (28/29/30/31) + Paraf, exact 182mm total width
  const secondHalfDays = Math.max(13, Math.min(16, effectiveDays - 15));
  const noColW = 7;
  const parafColW = 16;
  const dayColW =
    effectiveDays === 28
      ? 7.0
      : effectiveDays === 29
      ? 6.8
      : effectiveDays === 30
      ? 6.7
      : 6.5;
  const aspectColW = Number(
    (contentWidth - noColW - parafColW - secondHalfDays * dayColW).toFixed(2)
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(0, 59, 115);
  doc.text(`PERIODE TANGGAL 16 s.d. ${effectiveDays} & PARAF PEMERIKSA`, marginX, currentY);
  currentY += 1.6;

  const secondHalfHeaders = Array.from({ length: secondHalfDays }, (_, i) => String(16 + i));
  const emptyDayCells = Array.from({ length: secondHalfDays }, () => '');

  const body2 = safeChecklist.map((item, idx) => [
    `${idx + 1}`,
    item,
    ...emptyDayCells,
    '',
  ]);

  const secBColumnStyles: Record<number, { cellWidth: number; halign: 'center' | 'left'; fontStyle?: 'bold' }> = {
    0: { cellWidth: noColW, halign: 'center', fontStyle: 'bold' },
    1: { cellWidth: aspectColW, halign: 'left' },
  };
  for (let i = 0; i < secondHalfDays; i++) {
    secBColumnStyles[2 + i] = { cellWidth: dayColW, halign: 'center' };
  }
  secBColumnStyles[2 + secondHalfDays] = { cellWidth: parafColW, halign: 'center' };

  autoTable(doc, {
    startY: currentY,
    tableWidth: contentWidth,
    head: [[
      'No',
      `Aspek Kebersihan (${template.shortLabel})`,
      ...secondHalfHeaders,
      'Paraf',
    ]],
    body: body2,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      overflow: 'linebreak',
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [0, 82, 155],
      textColor: [255, 255, 255],
      fontSize: 7.2,
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      cellPadding: { top: 1.6, bottom: 1.6, left: 0.7, right: 0.7 },
    },
    bodyStyles: {
      fontSize: bodyFontSize,
      textColor: [15, 23, 42],
      valign: 'middle',
      cellPadding: { top: cellPadV, bottom: cellPadV, left: 1.3, right: 1.3 },
      minCellHeight: minCellH,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: secBColumnStyles,
    didParseCell: (hookData) => {
      if (hookData.section === 'head' && hookData.column.index === 1) {
        hookData.cell.styles.halign = 'left';
      }
    },
    margin: { left: marginX, right: marginX },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  currentY = ((doc as any).lastAutoTable?.finalY ?? currentY + 70) + 4.5;

  // Ensure Instructions + Signature block never overflow the inner A4 frame
  const neededBottomHeight = 45;
  if (currentY + neededBottomHeight > innerBottomLimit) {
    doc.addPage();
    drawA4DoubleFrame(doc, pageWidth, pageHeight);
    currentY = 18;
  }

  // Instructions Box
  const noteBoxH = 16.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, currentY, contentWidth, noteBoxH, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(15, 23, 42);
  doc.text('Keterangan Pengisian:', marginX + 3, currentY + 4.3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    '1. Berikan tanda centang (v) atau paraf pada kotak tanggal setelah selesai membersihkan dan memeriksa ruangan.',
    marginX + 3,
    currentY + 8.1
  );
  doc.text(
    '2. Masukkan lembar ini ke bingkai kaca / papan informasi ruangan dan isi setiap hari oleh petugas piket.',
    marginX + 3,
    currentY + 11.4
  );
  doc.text(
    '3. Apabila ditemukan kerusakan sarana prasarana atau kondisi tidak higienis, segera laporkan kepada PIC / Unit Sarpras.',
    marginX + 3,
    currentY + 14.7
  );

  currentY += noteBoxH + 5.5;

  // 3-Column Signature Block
  const colW = contentWidth / 3;
  const sigY = currentY;
  const sigLineY = sigY + 18.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 23, 42);

  const col1Cx = marginX + colW * 0.5;
  doc.text('Petugas Piket / Kebersihan,', col1Cx, sigY, { align: 'center' });
  doc.text('( ........................................ )', col1Cx, sigLineY, {
    align: 'center',
  });

  const col2Cx = marginX + colW * 1.5;
  doc.text('Penanggung Jawab (PIC) Ruangan,', col2Cx, sigY, { align: 'center' });
  doc.setFont('helvetica', room.picName ? 'bold' : 'normal');
  doc.text(
    fitPdfSingleLine(
      doc,
      room.picName || '( ........................................ )',
      colW - 6
    ),
    col2Cx,
    sigLineY,
    { align: 'center' }
  );

  const col3Cx = marginX + colW * 2.5;
  doc.setFont('helvetica', 'normal');
  doc.text('Mengetahui,', col3Cx, sigY, { align: 'center' });
  doc.text('Wakasek Sarpras / Kepala Sekolah,', col3Cx, sigY + 3.6, {
    align: 'center',
  });
  const officialName =
    settings.reportSignatures?.vicePrincipalSarprasName?.trim() ||
    settings.reportSignatures?.principalName?.trim() ||
    '';
  doc.setFont('helvetica', officialName ? 'bold' : 'normal');
  doc.text(
    fitPdfSingleLine(
      doc,
      officialName || '( ........................................ )',
      colW - 6
    ),
    col3Cx,
    sigLineY,
    { align: 'center' }
  );

  // Subtle bottom frame footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    fitPdfSingleLine(
      doc,
      `${settings.appName || 'MAS.T3R'} · Form Checklist ${template.shortLabel} (${effectiveDays} Hari)`,
      100
    ),
    marginX,
    pageHeight - 12.2
  );
  doc.text(
    fitPdfSingleLine(doc, `${room.code} - ${room.name}`, 80),
    pageWidth - marginX,
    pageHeight - 12.2,
    { align: 'right' }
  );
}

export async function exportRoomCleanlinessChecklistPDF(
  room: LocationRoom,
  settings: AppSettings,
  monthNameYear: string = formatMonthYearHeaderLabel(getCurrentYearMonthValue()),
  options?: CleanlinessChecklistPdfOptions
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const logoSrc = settings.customLogo || DEFAULT_LOGO_PATH;
  const logoImg = await loadImage(logoSrc);
  const effectiveDays = resolveEffectiveDaysInMonth(options);

  renderRoomCleanlinessPage(
    doc,
    room,
    settings,
    monthNameYear,
    options,
    logoImg,
    effectiveDays
  );

  const safeSlug = room.name.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const monthSuffix = options?.monthYearValue ? `_${options.monthYearValue}` : '';
  const filename = `Checklist_Kebersihan_${room.code}_${safeSlug || 'Ruangan'}${monthSuffix}.pdf`;
  const pdfOutput = doc.output('arraybuffer');
  saveBytesFile(new Uint8Array(pdfOutput), filename, 'application/pdf');
  return filename;
}

export async function exportBatchRoomCleanlinessChecklistPDF(
  rooms: LocationRoom[],
  settings: AppSettings,
  monthNameYear: string = formatMonthYearHeaderLabel(getCurrentYearMonthValue()),
  options?: CleanlinessChecklistPdfOptions
): Promise<string> {
  if (rooms.length === 0) {
    throw new Error('Tidak ada ruangan yang dipilih untuk dicetak.');
  }
  if (rooms.length === 1) {
    return exportRoomCleanlinessChecklistPDF(rooms[0], settings, monthNameYear, options);
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const logoSrc = settings.customLogo || DEFAULT_LOGO_PATH;
  const logoImg = await loadImage(logoSrc);
  const effectiveDays = resolveEffectiveDaysInMonth(options);

  rooms.forEach((room, idx) => {
    if (idx > 0) {
      doc.addPage('a4', 'portrait');
    }
    const perRoomOptions: CleanlinessChecklistPdfOptions = {
      ...options,
      customItems:
        options?.templateId && options.templateId !== 'auto' ? options.customItems : undefined,
    };
    renderRoomCleanlinessPage(
      doc,
      room,
      settings,
      monthNameYear,
      perRoomOptions,
      logoImg,
      effectiveDays
    );
  });

  const monthSuffix = options?.monthYearValue
    ? `_${options.monthYearValue}`
    : '';
  const filename = `Checklist_Kebersihan_${rooms.length}_Ruangan${monthSuffix}.pdf`;
  const pdfOutput = doc.output('arraybuffer');
  saveBytesFile(new Uint8Array(pdfOutput), filename, 'application/pdf');
  return filename;
}

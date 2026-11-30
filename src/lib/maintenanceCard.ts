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

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  // Outer hanging card border
  doc.setDrawColor(15, 118, 110);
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
  const logoSrc = settings.customLogo || DEFAULT_LOGO_PATH;
  const [logoImg, qrDataUrl] = await Promise.all([
    loadImageForCard(logoSrc),
    QRCode.toDataURL(
      JSON.stringify({
        app: 'MAS.T3R',
        type: 'asset',
        code: item.code,
        id: item.id,
      }),
      {
        width: 240,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
      }
    ).catch(() => ''),
  ]);

  if (logoImg) {
    const box = 14;
    const ratio = logoImg.width / logoImg.height;
    const drawW = ratio >= 1 ? box : box * ratio;
    const drawH = ratio >= 1 ? box / ratio : box;
    doc.addImage(
      logoImg.dataUrl,
      logoImg.format,
      marginX + 2 + (box - drawW) / 2,
      headerTop + (box - drawH) / 2,
      drawW,
      drawH
    );
    textStartX = marginX + 19;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(settings.schoolName || settings.appName, textStartX, headerTop + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text(settings.schoolSubtitle || settings.appName, textStartX, headerTop + 9.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(13, 148, 136);
  doc.text(
    'KARTU MONITORING PERBAIKAN & SERVIS ASET',
    textStartX,
    headerTop + 15
  );

  // QR Code Box at Top Right
  if (qrDataUrl) {
    const qrImg = await loadImageForCard(qrDataUrl);
    if (qrImg) {
      const qrSize = 23;
      const qrX = pageWidth - marginX - qrSize - 2;
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.roundedRect(qrX - 1.5, headerTop - 1, qrSize + 3, qrSize + 6.5, 1.5, 1.5, 'S');
      doc.addImage(qrImg.dataUrl, qrImg.format, qrX, headerTop, qrSize, qrSize);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(15, 23, 42);
      doc.text(item.code, qrX + qrSize / 2, headerTop + qrSize + 3.5, {
        align: 'center',
      });
    }
  }

  // Divider
  doc.setDrawColor(13, 148, 136);
  doc.setLineWidth(0.5);
  doc.line(marginX + 2, headerTop + 26, pageWidth - marginX - 2, headerTop + 26);

  // Asset Details Box
  const infoY = headerTop + 29;
  const infoLeftW = contentWidth - 4;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX + 2, infoY, infoLeftW, 30, 2, 2, 'FD');

  const col1X = marginX + 5;
  const col2X = marginX + 96;
  const drawField = (x: number, y: number, label: string, val: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, x, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(val, x + 28, y, { maxWidth: 60 });
  };

  drawField(col1X, infoY + 6, 'Kode Aset', item.code);
  drawField(col1X, infoY + 12, 'Nama Aset', item.name);
  drawField(col1X, infoY + 18, 'Merek / Tipe', item.brandModel || '-');
  drawField(col1X, infoY + 24, 'Kategori', item.category);

  drawField(
    col2X,
    infoY + 6,
    'Ruangan',
    room ? `${room.name} (${room.code})` : '-'
  );
  drawField(col2X, infoY + 12, 'Jumlah / Kondisi', `${item.quantity} ${item.unit} · ${item.condition}`);
  drawField(
    col2X,
    infoY + 18,
    'Perolehan',
    item.isLegacyAsset
      ? `${formatDateID(item.acquiredDate)} (Aset Lama)`
      : `${formatDateID(item.acquiredDate)} · ${formatRupiah(item.unitPrice)}`
  );
  drawField(col2X, infoY + 24, 'PJ Ruangan', room?.picName || '-');

  // Routine Maintenance Schedule Box
  const schedY = infoY + 33;
  const mStatus = getMaintenanceStatus(item, settings.reminderDaysBefore);
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(153, 246, 228);
  doc.roundedRect(marginX + 2, schedY, infoLeftW, 13, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 118, 110);
  doc.text('JADWAL PERAWATAN RUTIN:', col1X, schedY + 5.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  const intervalLabel =
    item.maintenanceIntervalDays > 0
      ? `Setiap ${item.maintenanceIntervalDays} hari`
      : 'Tidak terjadwal rutin';
  const lastSvcLabel = formatDateID(item.lastMaintenanceDate);
  const nextSvcLabel = formatDateID(item.nextMaintenanceDate);
  doc.text(
    `Interval: ${intervalLabel}   |   Servis Terakhir: ${lastSvcLabel}   |   Jadwal Berikutnya: ${nextSvcLabel} (${mStatus.label})`,
    col1X,
    schedY + 10.2,
    { maxWidth: infoLeftW - 6 }
  );

  // Table Header Title
  const tableTitleY = schedY + 19;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text('CATATAN PERBAIKAN, KENDALA & SERVIS BERKALA', marginX + 2, tableTitleY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Gantungkan kartu ini pada unit aset. Baris kosong di bawah dapat ditulis manual oleh teknisi/petugas saat pemeriksaan.',
    marginX + 2,
    tableTitleY + 4
  );

  const sortedLogs = [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const existingRows = sortedLogs.map((log, idx) => [
    String(idx + 1),
    formatDateID(log.date),
    log.type,
    log.notes || '-',
    `${log.resultCondition}${log.cost > 0 ? `\n(${formatRupiah(log.cost)})` : ''}`,
    log.technician || '-',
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
    startY: tableTitleY + 6.5,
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
      fillColor: [13, 148, 136],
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

  // Card Footer
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    if (p > 1) {
      doc.setDrawColor(15, 118, 110);
      doc.setLineWidth(0.7);
      doc.roundedRect(marginX - 2, 8, contentWidth + 4, pageHeight - 16, 3, 3, 'S');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dicetak: ${formatDateID(todayISO())} · ${settings.appName} (${item.code})`,
      marginX + 2,
      pageHeight - 11.5
    );
    doc.text(`Hal ${p}/${pageCount}`, pageWidth - marginX - 2, pageHeight - 11.5, {
      align: 'right',
    });
  }

  const slug = item.code.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
  const filename = `kartu-monitoring-servis-${slug}-${todayISO()}.pdf`;
  const pdfBytes = doc.output('arraybuffer');
  saveBytesFile(pdfBytes, filename, 'application/pdf');
  return filename;
}

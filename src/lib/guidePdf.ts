import { jsPDF } from 'jspdf';
import { AppSettings } from '../types/inventory';
import { APP_EXPANSION, APP_TAGLINE, DEFAULT_LOGO_PATH } from '../data/seedData';
import {
  GUIDE_FAQ_ITEMS,
  GuideSection,
  QUICK_START_CHECKLIST,
  ROLE_PERMISSION_MATRIX,
  USER_GUIDE_SECTIONS,
} from '../data/userGuideData';
import { saveBytesFile } from './fileDownload';
import { formatDateID, todayISO } from './utils';
import {
  getGuideScreenshotMeta,
  renderGuideChapterScreenshot,
} from './guideScreenshots';
import { fitPdfSingleLine, sanitizePdfText, wrapPdfMaxLines } from './pdfText';

type RGB = [number, number, number];

const PDF_ACCENT_PALETTE: Record<
  GuideSection['accentColor'],
  { fill: RGB; border: RGB; text: RGB }
> = {
  teal: { fill: [240, 253, 250], border: [153, 246, 228], text: [15, 118, 110] },
  amber: { fill: [255, 251, 235], border: [253, 230, 138], text: [180, 83, 9] },
  indigo: { fill: [238, 242, 255], border: [199, 210, 254], text: [67, 56, 202] },
  purple: { fill: [250, 245, 255], border: [233, 213, 255], text: [126, 34, 206] },
  violet: { fill: [245, 243, 255], border: [221, 214, 254], text: [109, 40, 217] },
  emerald: { fill: [236, 253, 245], border: [167, 243, 208], text: [4, 120, 87] },
  sky: { fill: [240, 249, 255], border: [186, 230, 253], text: [3, 105, 161] },
  rose: { fill: [255, 241, 242], border: [254, 205, 211], text: [190, 18, 60] },
  fuchsia: { fill: [253, 244, 255], border: [245, 208, 254], text: [162, 28, 175] },
  cyan: { fill: [236, 254, 255], border: [165, 243, 252], text: [8, 145, 178] },
};

interface TocRecord {
  badge: string;
  title: string;
  subtitle: string;
  pageNumber: number;
  palette: { fill: RGB; border: RGB; text: RGB };
}

async function loadLogoPng(src: string): Promise<{
  dataUrl: string;
  width: number;
  height: number;
} | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 256;
        const natH = img.naturalHeight || 256;
        const scale = Math.min(1, 240 / Math.max(natW, natH));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(natW * scale));
        canvas.height = Math.max(1, Math.round(natH * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportUserGuidePDF(settings: AppSettings): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 16;
  const contentW = pageWidth - marginX * 2; // 178mm
  const maxY = pageHeight - 18;

  const logoSrc = settings.customLogo || DEFAULT_LOGO_PATH;
  const logoInfo = await loadLogoPng(logoSrc);

  const safeAppName = sanitizePdfText(settings.appName || 'MAS.T3R');
  const safeSchoolName = sanitizePdfText(settings.schoolName || 'Sekolah');
  const safeSubtitle = sanitizePdfText(settings.schoolSubtitle || '');
  const editionDate = formatDateID(todayISO());
  const totalStepsCount = USER_GUIDE_SECTIONS.reduce((acc, s) => acc + s.steps.length, 0);

  // =========================================================================
  // HALAMAN 1: HALAMAN COVER / SAMPUL PENUH A4
  // =========================================================================
  // Clean off-white canvas background
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Subtle decorative border frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(8, 8, pageWidth - 16, pageHeight - 16, 4, 4, 'S');

  // Top hero cover band (Tarakanita Blue #003B73 -> #00529B -> Amber accent)
  doc.setFillColor(0, 59, 115);
  doc.rect(0, 0, pageWidth, 72, 'F');
  doc.setFillColor(0, 82, 155);
  doc.rect(0, 72, pageWidth, 5, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 77, pageWidth, 1.8, 'F');

  // Top pill label
  doc.setFillColor(0, 46, 92);
  doc.roundedRect(pageWidth / 2 - 48, 14, 96, 7.5, 3.5, 3.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(191, 219, 254);
  doc.text('DOKUMEN RESMI PANDUAN PENGGUNA  |  VERSI 1.0 (2026)', pageWidth / 2, 19.1, {
    align: 'center',
  });

  // Big brand title in cover header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(255, 255, 255);
  doc.text(safeAppName.toUpperCase(), pageWidth / 2, 36, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(219, 234, 254);
  doc.text('SISTEM MANAJEMEN INVENTARIS & PERAWATAN ASET SEKOLAH', pageWidth / 2, 44.5, {
    align: 'center',
  });

  // Centered overlapping white Logo Card
  const coverLogoBox = 42;
  const coverLogoX = pageWidth / 2 - coverLogoBox / 2;
  const coverLogoY = 49;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(147, 197, 253);
  doc.setLineWidth(0.8);
  doc.roundedRect(coverLogoX, coverLogoY, coverLogoBox, coverLogoBox, 5, 5, 'FD');

  if (logoInfo) {
    const innerPad = 5;
    const avail = coverLogoBox - innerPad * 2;
    const ratio = Math.min(avail / logoInfo.width, avail / logoInfo.height);
    const lw = logoInfo.width * ratio;
    const lh = logoInfo.height * ratio;
    doc.addImage(
      logoInfo.dataUrl,
      'PNG',
      coverLogoX + (coverLogoBox - lw) / 2,
      coverLogoY + (coverLogoBox - lh) / 2,
      lw,
      lh
    );
  }

  // Main Cover Title & Tagline below logo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19.5);
  doc.setTextColor(15, 23, 42);
  doc.text('BUKU PANDUAN PENGGUNA LENGKAP', pageWidth / 2, 104, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(0, 82, 155);
  const coverExpLines = doc.splitTextToSize(
    sanitizePdfText(APP_EXPANSION),
    contentW - 12
  ) as string[];
  doc.text(coverExpLines, pageWidth / 2, 112, { align: 'center' });

  const afterExpY = 112 + (coverExpLines.length - 1) * 4.8 + 6;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.6);
  doc.setTextColor(71, 85, 105);
  const coverTagLines = doc.splitTextToSize(
    sanitizePdfText(`"${APP_TAGLINE}"`),
    contentW - 16
  ) as string[];
  doc.text(coverTagLines, pageWidth / 2, afterExpY, { align: 'center' });

  // Divider line
  const dividerY = afterExpY + (coverTagLines.length - 1) * 4.4 + 5.5;
  doc.setDrawColor(0, 82, 155);
  doc.setLineWidth(0.7);
  doc.line(pageWidth / 2 - 28, dividerY, pageWidth / 2 + 28, dividerY);

  // School Identity Card
  const schoolCardY = dividerY + 6;
  const schoolCardH = safeSubtitle ? 26 : 21;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  doc.setLineWidth(0.5);
  doc.roundedRect(marginX, schoolCardY, contentW, schoolCardH, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(0, 82, 155);
  doc.text('INSTANSI PENGGUNA & EDISI PANDUAN', pageWidth / 2, schoolCardY + 6, {
    align: 'center',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(
    fitPdfSingleLine(doc, safeSchoolName, contentW - 14),
    pageWidth / 2,
    schoolCardY + 12.6,
    { align: 'center' }
  );

  if (safeSubtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    doc.text(
      fitPdfSingleLine(doc, `${safeSubtitle}  |  Edisi ${editionDate}`, contentW - 14),
      pageWidth / 2,
      schoolCardY + 19.6,
      { align: 'center' }
    );
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    doc.text(`Edisi Pembaruan: ${editionDate}`, pageWidth / 2, schoolCardY + 18, {
      align: 'center',
    });
  }

  // 2x2 Highlights Grid filling middle-lower cover area cleanly
  const gridTopY = schoolCardY + schoolCardH + 7;
  const cardGap = 6;
  const halfCardW = (contentW - cardGap) / 2;
  const footerBandY = pageHeight - 40;
  const availGridH = footerBandY - 8 - gridTopY;
  const halfCardH = Math.max(28, (availGridH - cardGap) / 2);

  const coverHighlights: Array<{
    badge: string;
    title: string;
    desc: string;
    palette: { fill: RGB; border: RGB; text: RGB };
  }> = [
    {
      badge: `${USER_GUIDE_SECTIONS.length} BAB LENGKAP`,
      title: `${totalStepsCount} Langkah Operasional Rinci`,
      desc: 'Panduan lengkap akses /mast3r/ & server lokal port 8520: Login (Server Terpusat & Short Link s.id), Beranda (Banner Minimized & Status DB 1 Menit), Lokasi (Filter Lanjutan & Checklist 28-31 Hari), Aset (Ekspor & Impor Excel Referensi_Input, Kartu Servis Massal), QR T&J 121, Spreadsheet v3.4, Pejabat TTD, Backup & Log, 11 Mode Laporan (+ Pratinjau PDF & Stock Opname), hingga Bab 13 Log_Aktivitas.',
      palette: PDF_ACCENT_PALETTE.cyan,
    },
    {
      badge: 'VISUAL BERANOTASI',
      title: 'Tangkapan Layar Setiap Bab',
      desc: 'Setiap bab disertai ilustrasi antarmuka Desktop & Handphone bernuansa Biru Tarakanita dengan penanda bernomor [1] [2] [3] agar mudah dipraktikkan oleh petugas baru.',
      palette: PDF_ACCENT_PALETTE.indigo,
    },
    {
      badge: 'SETUP & SEMUA ROLE',
      title: 'Mulai Cepat & Matriks RBAC',
      desc: 'Tersedia untuk seluruh 4 peran (Admin, Wakasek Sarpras, Petugas Sarpras, Kepala Sekolah) lengkap dengan 6 langkah Checklist Setup Awal & Matriks Hak Akses RBAC.',
      palette: PDF_ACCENT_PALETTE.teal,
    },
    {
      badge: `${GUIDE_FAQ_ITEMS.length} FAQ & SOLUSI`,
      title: 'Pemecahan Masalah Lapangan',
      desc: 'Solusi cepat domain /mast3r/, port 8520, DB terpusat lintas perangkat, animasi kirim data, short link s.id/bit.ly, auto-kompres foto kamera (25MB -> 5MB), konflik kode Excel, Checklist 28-31 hari, Drive Foto_Aset, Log_Aktivitas, Apps Script v3.4, & T&J 121.',
      palette: PDF_ACCENT_PALETTE.amber,
    },
  ];

  coverHighlights.forEach((hl, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = marginX + col * (halfCardW + cardGap);
    const cy = gridTopY + row * (halfCardH + cardGap);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...hl.palette.border);
    doc.setLineWidth(0.5);
    doc.roundedRect(cx, cy, halfCardW, halfCardH, 2.5, 2.5, 'FD');

    // Left accent strip inside card
    doc.setFillColor(...hl.palette.text);
    doc.roundedRect(cx, cy, 2.5, halfCardH, 1, 1, 'F');

    // Badge (measured width so text always sits neatly inside)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    const badgeW = Math.min(halfCardW - 12, doc.getTextWidth(hl.badge) + 5.5);
    doc.setFillColor(...hl.palette.fill);
    doc.roundedRect(cx + 6, cy + 4, badgeW, 5.2, 1.2, 1.2, 'F');
    doc.setTextColor(...hl.palette.text);
    doc.text(hl.badge, cx + 6 + badgeW / 2, cy + 7.6, { align: 'center' });

    // Card title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(fitPdfSingleLine(doc, hl.title, halfCardW - 10), cx + 6, cy + 13.8);

    // Card desc (bounded to fit safely inside halfCardH)
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const maxDescLines = Math.max(2, Math.floor((halfCardH - 20.5) / 3.4));
    const descLines = wrapPdfMaxLines(doc, hl.desc, halfCardW - 10, maxDescLines);
    doc.text(descLines, cx + 6, cy + 18.8);
  });

  // Executive Bottom Cover Footer Band
  doc.setFillColor(0, 46, 92);
  doc.rect(0, footerBandY, pageWidth, 40, 'F');
  doc.setFillColor(0, 82, 155);
  doc.rect(0, footerBandY, pageWidth, 1.4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(147, 197, 253);
  doc.text('PEMBUAT & PENGEMBANG SISTEM', marginX, footerBandY + 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('Antonius Seno Pratomo, S.Kom', marginX, footerBandY + 16.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.0);
  doc.setTextColor(219, 234, 254);
  doc.text(
    'Web (/mast3r/ & Port 8520) · PWA Android · Google Drive (Foto_Aset) · Apps Script v3.4 · Semua Role RBAC',
    marginX,
    footerBandY + 23
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(148, 163, 184);
  doc.text(
    sanitizePdfText(`Sampul Resmi · Buku Panduan Pengguna ${safeAppName}`),
    pageWidth - marginX,
    footerBandY + 32,
    { align: 'right' }
  );

  // =========================================================================
  // HALAMAN 2: TEMPAT KHUSUS DAFTAR ISI (Akan diisi setelah nomor halaman tercatat)
  // =========================================================================
  doc.addPage('a4', 'portrait');
  const tocPageNumber = doc.getCurrentPageInfo().pageNumber; // Page 2

  // Start actual content on Page 3
  doc.addPage('a4', 'portrait');
  let cursorY = 18;

  const tocRecords: TocRecord[] = [];

  const ensureSpace = (neededHeight: number) => {
    if (cursorY + neededHeight > maxY) {
      doc.addPage('a4', 'portrait');
      cursorY = 18;
    }
  };

  const drawSectionBanner = (
    title: string,
    subtitle: string,
    palette: { fill: RGB; border: RGB; text: RGB },
    tocBadge?: string,
    tocTitle?: string,
    tocSubtitle?: string
  ) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const titleLines = doc.splitTextToSize(sanitizePdfText(title), contentW - 8) as string[];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const subLines = doc.splitTextToSize(sanitizePdfText(subtitle), contentW - 8) as string[];
    const subOffset = 4.2 + titleLines.length * 4.6 + 1.2;
    const boxH = Math.max(14, subOffset + subLines.length * 3.6 + 2.4);

    ensureSpace(boxH + 14);

    if (tocBadge && tocTitle) {
      tocRecords.push({
        badge: tocBadge,
        title: tocTitle,
        subtitle: tocSubtitle ?? subtitle,
        pageNumber: doc.getCurrentPageInfo().pageNumber,
        palette,
      });
    }

    doc.setFillColor(...palette.fill);
    doc.setDrawColor(...palette.border);
    doc.roundedRect(marginX, cursorY, contentW, boxH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...palette.text);
    doc.text(titleLines, marginX + 4, cursorY + 5.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(subLines, marginX + 4, cursorY + subOffset + 1.4);

    cursorY += boxH + 4;
  };

  // ==================== BAGIAN A: PANDUAN MULAI CEPAT ====================
  drawSectionBanner(
    'Bagian A - Panduan Mulai Cepat (6 Langkah Setup Awal)',
    'Urutan ringkas yang disarankan saat menyiapkan MAS.T3R dari awal untuk sekolah baru.',
    PDF_ACCENT_PALETTE.teal,
    'Bagian A',
    'Panduan Mulai Cepat (6 Langkah Setup Awal)',
    'Urutan persiapan awal mulai Login/Spreadsheet hingga cetak Barcode QR & Laporan'
  );

  for (const item of QUICK_START_CHECKLIST) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    const tLines = doc.splitTextToSize(
      sanitizePdfText(`${item.stepNo}. ${item.title} [${item.menuPath}]`),
      contentW - 8
    ) as string[];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const dLines = doc.splitTextToSize(sanitizePdfText(item.description), contentW - 10) as string[];
    const blockH = tLines.length * 4.1 + dLines.length * 3.8 + 4.5;
    ensureSpace(blockH);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginX, cursorY, contentW, blockH - 1.5, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    doc.text(tLines, marginX + 4, cursorY + 4.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(dLines, marginX + 6, cursorY + 4.8 + tLines.length * 4.1 + 0.5);

    cursorY += blockH + 1.2;
  }

  cursorY += 3;

  // ==================== BAGIAN B: MATRIKS HAK AKSES PERAN (RBAC) ====================
  drawSectionBanner(
    'Bagian B - Matriks Hak Akses Peran Pengguna (RBAC)',
    'Perbandingan kewenangan antara Admin, Wakil Kepala Sekolah (WKS), Petugas Sarpras, dan Kepala Sekolah.',
    PDF_ACCENT_PALETTE.indigo,
    'Bagian B',
    'Matriks Hak Akses Peran Pengguna (RBAC)',
    'Rincian kewenangan Admin, Wakasek Sarpras, Petugas Sarpras, dan Kepala Sekolah'
  );

  const colWidths = [58, 24, 30, 33, 33]; // sum = 178mm
  const drawMatrixHeader = () => {
    const hdrH = 8;
    ensureSpace(hdrH + 8);
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.rect(marginX, cursorY, contentW, hdrH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(0, 59, 115);
    const headers = ['Fitur / Kewenangan', 'Admin', 'Wakasek (WKS)', 'Petugas Sarpras', 'Kepala Sekolah'];
    let x = marginX;
    headers.forEach((h, i) => {
      doc.text(h, x + 2, cursorY + 5.2);
      if (i > 0) {
        doc.line(x, cursorY, x, cursorY + hdrH);
      }
      x += colWidths[i];
    });
    cursorY += hdrH;
  };

  drawMatrixHeader();

  ROLE_PERMISSION_MATRIX.forEach((row, idx) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    const cells = [row.feature, row.admin, row.wakasek, row.petugas, row.kepsek];
    const wrappedCells = cells.map(
      (c, i) => doc.splitTextToSize(sanitizePdfText(c), colWidths[i] - 4) as string[]
    );
    const maxLines = Math.max(...wrappedCells.map((w) => w.length));
    const rowH = Math.max(6.5, maxLines * 3.4 + 3);

    if (cursorY + rowH > maxY) {
      doc.addPage('a4', 'portrait');
      cursorY = 18;
      drawMatrixHeader();
    }

    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(marginX, cursorY, contentW, rowH, 'FD');

    let x = marginX;
    wrappedCells.forEach((lines, i) => {
      if (i > 0) {
        doc.setDrawColor(226, 232, 240);
        doc.line(x, cursorY, x, cursorY + rowH);
      }
      doc.setFont('helvetica', i === 0 ? 'bold' : 'normal');
      doc.setTextColor(i === 0 ? 15 : 51, i === 0 ? 23 : 65, i === 0 ? 42 : 85);
      doc.text(lines, x + 2, cursorY + 4.2);
      x += colWidths[i];
    });
    cursorY += rowH;
  });

  // Start Bab 1 cleanly on next page
  doc.addPage('a4', 'portrait');
  cursorY = 18;

  // ==================== BAB 1 - BAB 13 ====================
  for (const section of USER_GUIDE_SECTIONS) {
    const palette = PDF_ACCENT_PALETTE[section.accentColor] ?? PDF_ACCENT_PALETTE.teal;
    const shotMeta = getGuideScreenshotMeta(section.id);
    let shotDataUrl = '';
    try {
      shotDataUrl = await renderGuideChapterScreenshot(section.id, settings);
    } catch {
      shotDataUrl = '';
    }

    // Measure Chapter Heading Bar
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const chapterTitleLines = doc.splitTextToSize(
      sanitizePdfText(`${section.chapter} - ${section.title}`),
      contentW - 8
    ) as string[];
    const chapterTitleLH = 4.6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const summaryLines = doc.splitTextToSize(
      sanitizePdfText(section.summary),
      contentW - 8
    ) as string[];
    const summaryLH = 3.6;

    const chapterSummaryOffset = 4.2 + chapterTitleLines.length * chapterTitleLH + 1.2;
    const chapterBoxH = Math.max(
      14,
      chapterSummaryOffset + summaryLines.length * summaryLH + 2.4
    );

    // Measure Screenshot Frame
    const imgW = contentW - 4;
    const imgH = imgW * (680 / 1200);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    const shotTitleLines = doc.splitTextToSize(
      sanitizePdfText(shotMeta.title),
      contentW - 8
    ) as string[];
    const shotTitleLH = 3.8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const captionLines = doc.splitTextToSize(
      sanitizePdfText(shotMeta.caption),
      contentW - 8
    ) as string[];
    const captionLH = 3.6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    const calloutLines = shotMeta.callouts.flatMap((c) =>
      doc.splitTextToSize(sanitizePdfText(c), contentW - 10) as string[]
    );
    const calloutLH = 3.6;

    const shotHeaderH = 3.5 + shotTitleLines.length * shotTitleLH + 1.5;
    const fullShotBoxH = shotDataUrl
      ? shotHeaderH +
        imgH +
        4.2 +
        captionLines.length * captionLH +
        (calloutLines.length > 0 ? 1.2 + calloutLines.length * calloutLH : 0) +
        3.5
      : 0;

    // Keep Chapter Bar + Screenshot together
    ensureSpace(chapterBoxH + 3.5 + (shotDataUrl ? fullShotBoxH : 22));

    // Record exact page number where this chapter starts
    tocRecords.push({
      badge: section.chapter,
      title: section.title,
      subtitle: `${section.steps.length} langkah panduan · ${section.summary}`,
      pageNumber: doc.getCurrentPageInfo().pageNumber,
      palette,
    });

    // Draw Chapter Heading Bar
    doc.setFillColor(...palette.fill);
    doc.setDrawColor(...palette.border);
    doc.roundedRect(marginX, cursorY, contentW, chapterBoxH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...palette.text);
    doc.text(chapterTitleLines, marginX + 4, cursorY + 5.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(summaryLines, marginX + 4, cursorY + chapterSummaryOffset + 1.4);

    cursorY += chapterBoxH + 3.5;

    // Embedded Chapter Screenshot Frame
    if (shotDataUrl) {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(marginX, cursorY, contentW, fullShotBoxH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...palette.text);
      doc.text(shotTitleLines, marginX + 3, cursorY + 4.6);

      const imgX = marginX + 2;
      const imgY = cursorY + shotHeaderH;
      doc.addImage(shotDataUrl, 'PNG', imgX, imgY, imgW, imgH);
      doc.setDrawColor(203, 213, 225);
      doc.rect(imgX, imgY, imgW, imgH, 'S');

      let textY = imgY + imgH + 4.2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(71, 85, 105);
      doc.text(captionLines, marginX + 3.5, textY);
      textY += captionLines.length * captionLH + 1.2;

      if (calloutLines.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.4);
        doc.setTextColor(30, 41, 59);
        for (const cLine of calloutLines) {
          doc.text(cLine, marginX + 4, textY);
          textY += calloutLH;
        }
      }

      cursorY += fullShotBoxH + 5;
    }

    // Steps
    section.steps.forEach((step, stepIdx) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      const stepTitleLines = doc.splitTextToSize(
        sanitizePdfText(`${stepIdx + 1}. ${step.title}`),
        contentW - 4
      ) as string[];
      const stepTitleLH = 4.3;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      const descLines = doc.splitTextToSize(
        sanitizePdfText(step.description),
        contentW - 8
      ) as string[];
      const descLH = 4.0;

      const blockHeight =
        stepTitleLines.length * stepTitleLH + 1.0 + descLines.length * descLH + 3.2;
      ensureSpace(blockHeight);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(stepTitleLines, marginX + 2, cursorY);
      cursorY += stepTitleLines.length * stepTitleLH + 0.6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(51, 65, 85);
      doc.text(descLines, marginX + 6, cursorY);
      cursorY += descLines.length * descLH + 2.8;
    });

    // Important Note Box (Rose)
    if (section.importantNote) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.0);
      const noteText = sanitizePdfText(`Catatan Penting: ${section.importantNote}`);
      const noteLines = doc.splitTextToSize(noteText, contentW - 10) as string[];
      const noteLH = 3.9;
      const noteBoxH = Math.max(9.5, 4.0 + noteLines.length * noteLH + 2.6);
      ensureSpace(noteBoxH + 3);

      doc.setFillColor(255, 241, 242);
      doc.setDrawColor(254, 205, 211);
      doc.roundedRect(marginX + 2, cursorY, contentW - 2, noteBoxH, 1.5, 1.5, 'FD');

      doc.setTextColor(159, 18, 57);
      doc.text(noteLines, marginX + 5, cursorY + 4.8);
      cursorY += noteBoxH + 3.5;
    }

    // Tips Box (Amber)
    if (section.tips.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.0);
      const tipText = sanitizePdfText(`Tips Praktis: ${section.tips.join(' | ')}`);
      const tipLines = doc.splitTextToSize(tipText, contentW - 10) as string[];
      const tipLH = 3.9;
      const tipBoxH = Math.max(9.5, 4.0 + tipLines.length * tipLH + 2.8);
      ensureSpace(tipBoxH + 4);

      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(253, 230, 138);
      doc.roundedRect(marginX + 2, cursorY, contentW - 2, tipBoxH, 1.5, 1.5, 'FD');

      doc.setTextColor(146, 64, 14);
      doc.text(tipLines, marginX + 5, cursorY + 4.8);

      cursorY += tipBoxH + 6;
    } else {
      cursorY += 4;
    }
  }

  // ==================== BAGIAN C: TANYA JAWAB (FAQ) ====================
  drawSectionBanner(
    'Bagian C - Tanya Jawab (FAQ) & Pemecahan Masalah',
    'Jawaban atas kendala umum yang sering ditemui saat penggunaan harian maupun sinkronisasi.',
    PDF_ACCENT_PALETTE.amber,
    'Bagian C',
    `Tanya Jawab (FAQ) & Pemecahan Masalah (${GUIDE_FAQ_ITEMS.length} Topik)`,
    'Solusi cepat kendala Apps Script, format WA, Aset Lama Rp 0, stiker QR & offline PWA'
  );

  GUIDE_FAQ_ITEMS.forEach((faq, idx) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.7);
    const qLines = doc.splitTextToSize(
      sanitizePdfText(`${idx + 1}. [${faq.category}] ${faq.question}`),
      contentW - 8
    ) as string[];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const aLines = doc.splitTextToSize(sanitizePdfText(faq.answer), contentW - 10) as string[];
    const boxH = qLines.length * 4.1 + aLines.length * 3.9 + 5.2;
    ensureSpace(boxH + 2);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginX, cursorY, contentW, boxH - 1.5, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.7);
    doc.setTextColor(15, 23, 42);
    doc.text(qLines, marginX + 4, cursorY + 4.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(aLines, marginX + 6, cursorY + 4.8 + qLines.length * 4.1 + 0.6);

    cursorY += boxH + 1.5;
  });

  // =========================================================================
  // RENDER HALAMAN 2: DAFTAR ISI PENUH HALAMAN (TANPA SPACE KOSONG)
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  doc.setPage(tocPageNumber);

  // Header Banner on Page 2
  doc.setFillColor(0, 82, 155);
  doc.roundedRect(marginX, 14, contentW, 20, 2.5, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(255, 255, 255);
  doc.text('DAFTAR ISI BUKU PANDUAN', marginX + 5, 22.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.1);
  doc.setTextColor(219, 234, 254);
  doc.text(
    fitPdfSingleLine(
      doc,
      `${safeAppName} — ${safeSchoolName} · ${tocRecords.length} Bagian Utama (Halaman 3 s.d. ${totalPages})`,
      contentW - 10
    ),
    marginX + 5,
    29.5
  );

  // Distribute all TOC rows evenly across y = 38mm .. 279mm so there is ZERO awkward blank space
  const tocStartY = 38;
  const tocEndY = pageHeight - 18; // 279mm
  const tocAvailH = tocEndY - tocStartY; // 241mm

  const badgeW = 20;
  const pageColW = 16;
  const textColW = contentW - badgeW - pageColW - 12; // ~130mm

  const measuredRows = tocRecords.map((rec) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    const titleFitted = fitPdfSingleLine(doc, rec.title, textColW);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    const subFitted = fitPdfSingleLine(doc, rec.subtitle, textColW);
    return {
      ...rec,
      titleFitted,
      subFitted,
      baseH: 11.4,
    };
  });

  const count = measuredRows.length;
  const baseTotalH = measuredRows.reduce((s, r) => s + r.baseH, 0);
  const remainingH = Math.max(0, tocAvailH - baseTotalH);
  const gapY = count > 1 ? Math.min(2.6, (remainingH * 0.42) / (count - 1)) : 0;
  const usedForGaps = gapY * Math.max(0, count - 1);
  const extraPerRow = count > 0 ? Math.max(0, (remainingH - usedForGaps) / count) : 0;

  let rowY = tocStartY;
  measuredRows.forEach((row) => {
    const rowH = row.baseH + extraPerRow;

    // Row container
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...row.palette.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(marginX, rowY, contentW, rowH, 1.8, 1.8, 'FD');

    // Left vertical color bar
    doc.setFillColor(...row.palette.text);
    doc.roundedRect(marginX, rowY, 1.8, rowH, 0.8, 0.8, 'F');

    // Badge pill centered vertically
    const badgeH = 6.2;
    const badgeY = rowY + (rowH - badgeH) / 2;
    doc.setFillColor(...row.palette.fill);
    doc.setDrawColor(...row.palette.border);
    doc.roundedRect(marginX + 4, badgeY, badgeW, badgeH, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...row.palette.text);
    doc.text(row.badge, marginX + 4 + badgeW / 2, badgeY + 4.3, { align: 'center' });

    // Title & subtitle vertically centered inside row
    const textCenterY = rowY + rowH / 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    doc.setTextColor(15, 23, 42);
    doc.text(row.titleFitted, marginX + 4 + badgeW + 3.5, textCenterY - 0.9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(row.subFitted, marginX + 4 + badgeW + 3.5, textCenterY + 3.1);

    // Right-aligned page number pill
    const pgW = pageColW;
    const pgH = 6.2;
    const pgX = marginX + contentW - pgW - 3;
    const pgY = rowY + (rowH - pgH) / 2;
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(pgX, pgY, pgW, pgH, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(15, 23, 42);
    doc.text(`Hal. ${row.pageNumber}`, pgX + pgW / 2, pgY + 4.3, { align: 'center' });

    rowY += rowH + gapY;
  });

  // =========================================================================
  // PAGE NUMBERS & FOOTER (Halaman 2 s.d. akhir; Halaman 1 Cover tetap bersih)
  // =========================================================================
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`Buku Panduan Lengkap ${safeAppName} - ${safeSchoolName}`),
      marginX,
      pageHeight - 8
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = `buku-panduan-MAS.T3R-${todayISO()}.pdf`;
  const bytes = doc.output('arraybuffer');
  saveBytesFile(bytes, filename, 'application/pdf');
  return filename;
}

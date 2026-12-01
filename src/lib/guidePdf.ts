import { jsPDF } from 'jspdf';
import { AppSettings } from '../types/inventory';
import { APP_EXPANSION, APP_TAGLINE, DEFAULT_LOGO_PATH } from '../data/seedData';
import { GuideSection, USER_GUIDE_SECTIONS } from '../data/userGuideData';
import { saveBytesFile } from './fileDownload';
import { formatDateID, todayISO } from './utils';
import {
  getGuideScreenshotMeta,
  renderGuideChapterScreenshot,
} from './guideScreenshots';
import { sanitizePdfText } from './pdfText';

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
  cyan: { fill: [236, 254, 255], border: [165, 243, 252], text: [14, 116, 144] },
};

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
  const textStartX = logoInfo ? marginX + 25 : marginX;
  const headerMaxW = pageWidth - marginX - textStartX;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const coverTitleLines = doc.splitTextToSize(
    `BUKU PANDUAN PENGGUNA ${safeAppName.toUpperCase()}`,
    headerMaxW
  ) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  const expLines = doc.splitTextToSize(sanitizePdfText(APP_EXPANSION), headerMaxW) as string[];

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.1);
  const tagLines = doc.splitTextToSize(sanitizePdfText(`"${APP_TAGLINE}"`), headerMaxW) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.1);
  const editionLines = doc.splitTextToSize(
    sanitizePdfText(`${safeSchoolName} · Panduan Bergambar & Tangkapan Layar · Edisi ${formatDateID(todayISO())}`),
    headerMaxW
  ) as string[];

  const coverTitleEnd = 13 + (coverTitleLines.length - 1) * 5.4;
  const expStartY = coverTitleEnd + 5.2;
  const expEndY = expStartY + (expLines.length - 1) * 3.8;
  const tagStartY = expEndY + 4.4;
  const tagEndY = tagStartY + (tagLines.length - 1) * 3.6;
  const editionStartY = tagEndY + 4.8;
  const editionEndY = editionStartY + (editionLines.length - 1) * 3.6;
  const bannerHeight = Math.max(38, editionEndY + 6);

  // Header Banner (Cyan)
  doc.setFillColor(8, 145, 178);
  doc.rect(0, 0, pageWidth, bannerHeight, 'F');

  if (logoInfo) {
    const boxSize = 20;
    const logoTop = Math.max(8, (bannerHeight - boxSize) / 2);
    const ratio = Math.min(boxSize / logoInfo.width, boxSize / logoInfo.height);
    const w = logoInfo.width * ratio;
    const h = logoInfo.height * ratio;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(marginX, logoTop, boxSize, boxSize, 2.5, 2.5, 'F');
    doc.addImage(
      logoInfo.dataUrl,
      'PNG',
      marginX + (boxSize - w) / 2,
      logoTop + (boxSize - h) / 2,
      w,
      h
    );
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(coverTitleLines, textStartX, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.text(expLines, textStartX, expStartY);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.1);
  doc.text(tagLines, textStartX, tagStartY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.1);
  doc.text(editionLines, textStartX, editionStartY);

  let cursorY = bannerHeight + 7;

  // Quick Table of Contents Box (single column, clean wrapped spacing)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);

  const tocWrapped = USER_GUIDE_SECTIONS.map((sec) =>
    doc.splitTextToSize(
      sanitizePdfText(`${sec.chapter}. ${sec.title}`),
      contentW - 12
    ) as string[]
  );
  const lineStep = 4.0;
  const itemGap = 2.0;
  let totalTocH = 0;
  tocWrapped.forEach((lines) => {
    totalTocH += lines.length * lineStep + itemGap;
  });

  const tocBoxH = 12 + totalTocH + 3;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, cursorY, contentW, tocBoxH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Daftar Isi Panduan', marginX + 5, cursorY + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);

  let tocY = cursorY + 12.5;
  tocWrapped.forEach((lines) => {
    doc.text(lines, marginX + 6, tocY);
    tocY += lines.length * lineStep + itemGap;
  });

  // Start Bab 1 on the next page cleanly
  doc.addPage('a4', 'portrait');
  cursorY = 18;

  const ensureSpace = (neededHeight: number) => {
    if (cursorY + neededHeight > maxY) {
      doc.addPage('a4', 'portrait');
      cursorY = 18;
    }
  };

  for (const section of USER_GUIDE_SECTIONS) {
    const palette = PDF_ACCENT_PALETTE[section.accentColor] ?? PDF_ACCENT_PALETTE.teal;
    const shotMeta = getGuideScreenshotMeta(section.id);
    let shotDataUrl = '';
    try {
      shotDataUrl = await renderGuideChapterScreenshot(section.id, settings);
    } catch {
      shotDataUrl = '';
    }

    // Measure Chapter Heading Bar with exact active fonts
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

    // Measure Screenshot Frame with exact active fonts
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

    // Keep Chapter Bar + Screenshot together (or Chapter Bar + first step if no screenshot)
    // so there is never an orphaned heading or awkward half-empty space before screenshot
    ensureSpace(chapterBoxH + 3.5 + (shotDataUrl ? fullShotBoxH : 22));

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

    // Steps (wrap both step title and description with exact active fonts)
    section.steps.forEach((step, stepIdx) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      const stepTitleLines = doc.splitTextToSize(
        sanitizePdfText(`${stepIdx + 1}. ${step.title}`),
        contentW - 4
      ) as string[];
      const stepTitleLH = 4.3;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const descLines = doc.splitTextToSize(
        sanitizePdfText(step.description),
        contentW - 8
      ) as string[];
      const descLH = 4.1;

      const blockHeight =
        stepTitleLines.length * stepTitleLH + 1.0 + descLines.length * descLH + 3.2;
      ensureSpace(blockHeight);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(stepTitleLines, marginX + 2, cursorY);
      cursorY += stepTitleLines.length * stepTitleLH + 0.6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(descLines, marginX + 6, cursorY);
      cursorY += descLines.length * descLH + 2.8;
    });

    // Tips Box (measure in BOLD before rendering in BOLD so lines never overflow box)
    if (section.tips.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.1);
      const tipText = sanitizePdfText(`Tips: ${section.tips.join(' ')}`);
      const tipLines = doc.splitTextToSize(tipText, contentW - 10) as string[];
      const tipLH = 4.0;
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

  // Page numbers & footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`Buku Panduan ${safeAppName} - ${safeSchoolName}`),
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

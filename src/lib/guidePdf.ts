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

  // Header Banner (Cyan)
  doc.setFillColor(8, 145, 178);
  doc.rect(0, 0, pageWidth, 38, 'F');

  if (logoInfo) {
    const boxSize = 20;
    const ratio = Math.min(boxSize / logoInfo.width, boxSize / logoInfo.height);
    const w = logoInfo.width * ratio;
    const h = logoInfo.height * ratio;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(marginX, 9, boxSize, boxSize, 2.5, 2.5, 'F');
    doc.addImage(
      logoInfo.dataUrl,
      'PNG',
      marginX + (boxSize - w) / 2,
      9 + (boxSize - h) / 2,
      w,
      h
    );
  }

  const textStartX = logoInfo ? marginX + 25 : marginX;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`BUKU PANDUAN PENGGUNA ${settings.appName.toUpperCase()}`, textStartX, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.text(APP_EXPANSION, textStartX, 20);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.2);
  doc.text(`"${APP_TAGLINE}"`, textStartX, 25.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(
    `${settings.schoolName} · Panduan Bergambar & Tangkapan Layar · Edisi ${formatDateID(todayISO())}`,
    textStartX,
    31.5
  );

  let cursorY = 45;

  // Quick Table of Contents Box (dynamic line wrapping to prevent row collisions)
  const half = Math.ceil(USER_GUIDE_SECTIONS.length / 2);
  const colMaxW = contentW / 2 - 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  const tocWrapped = USER_GUIDE_SECTIONS.map((sec) =>
    doc.splitTextToSize(`${sec.chapter}. ${sec.title}`, colMaxW) as string[]
  );
  const lineStep = 3.8;
  const itemGap = 2.1;
  let col0H = 0;
  let col1H = 0;
  tocWrapped.forEach((lines, idx) => {
    const h = lines.length * lineStep + itemGap;
    if (idx < half) col0H += h;
    else col1H += h;
  });

  const tocBoxH = 13 + Math.max(col0H, col1H) + 2;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, cursorY, contentW, tocBoxH, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Daftar Isi Panduan', marginX + 4, cursorY + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  let yLeft = cursorY + 13;
  let yRight = cursorY + 13;
  tocWrapped.forEach((lines, idx) => {
    const isLeft = idx < half;
    const tocX = marginX + 4 + (isLeft ? 0 : contentW / 2);
    const tocY = isLeft ? yLeft : yRight;
    doc.text(lines, tocX, tocY);
    const stepH = lines.length * lineStep + itemGap;
    if (isLeft) yLeft += stepH;
    else yRight += stepH;
  });

  cursorY += tocBoxH + 8;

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

    const imgW = contentW - 4;
    const imgH = imgW * (680 / 1200);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const captionLines = doc.splitTextToSize(shotMeta.caption, contentW - 8) as string[];
    const calloutLines = shotMeta.callouts.flatMap((c) =>
      doc.splitTextToSize(c, contentW - 10) as string[]
    );
    const shotBlockH = shotDataUrl
      ? 7 + imgH + 4 + captionLines.length * 3.6 + calloutLines.length * 3.6 + 6
      : 0;

    ensureSpace(Math.min(maxY - 20, 18 + (shotBlockH > 0 ? Math.min(shotBlockH, 130) : 25)));

    // Chapter Heading Bar (color-coded, dynamic height)
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const summaryLines = doc.splitTextToSize(section.summary, contentW - 8) as string[];
    const chapterBoxH = Math.max(14, 9.5 + summaryLines.length * 3.6 + 2.5);

    doc.setFillColor(...palette.fill);
    doc.setDrawColor(...palette.border);
    doc.roundedRect(marginX, cursorY, contentW, chapterBoxH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...palette.text);
    doc.text(`${section.chapter} — ${section.title}`, marginX + 4, cursorY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(summaryLines, marginX + 4, cursorY + 10.8);

    cursorY += chapterBoxH + 3.5;

    // Embedded Chapter Screenshot Frame
    if (shotDataUrl) {
      const fullShotBoxH =
        6.5 + imgH + 4 + captionLines.length * 3.6 + calloutLines.length * 3.6 + 5;
      ensureSpace(fullShotBoxH + 3);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(marginX, cursorY, contentW, fullShotBoxH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...palette.text);
      doc.text(shotMeta.title, marginX + 3, cursorY + 4.8);

      const imgX = marginX + 2;
      const imgY = cursorY + 6.5;
      doc.addImage(shotDataUrl, 'PNG', imgX, imgY, imgW, imgH);
      doc.setDrawColor(203, 213, 225);
      doc.rect(imgX, imgY, imgW, imgH, 'S');

      let textY = imgY + imgH + 4.2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(71, 85, 105);
      doc.text(captionLines, marginX + 3.5, textY);
      textY += captionLines.length * 3.6 + 1;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(30, 41, 59);
      for (const cLine of calloutLines) {
        doc.text(cLine, marginX + 4, textY);
        textY += 3.6;
      }

      cursorY += fullShotBoxH + 5;
    }

    // Steps
    section.steps.forEach((step, stepIdx) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const descLines = doc.splitTextToSize(step.description, contentW - 9) as string[];
      const blockHeight = 5 + descLines.length * 4.1 + 3;
      ensureSpace(blockHeight);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(`${stepIdx + 1}. ${step.title}`, marginX + 2, cursorY);
      cursorY += 4.6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(descLines, marginX + 6, cursorY);
      cursorY += descLines.length * 4.1 + 2.6;
    });

    // Tips Box
    if (section.tips.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      const tipText = `Tips: ${section.tips.join(' ')}`;
      const tipLines = doc.splitTextToSize(tipText, contentW - 10) as string[];
      const tipBoxH = Math.max(9, tipLines.length * 4 + 5);
      ensureSpace(tipBoxH + 4);

      doc.setFillColor(255, 251, 235);
      doc.setDrawColor(253, 230, 138);
      doc.roundedRect(marginX + 2, cursorY, contentW - 2, tipBoxH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(146, 64, 14);
      doc.text(tipLines, marginX + 5, cursorY + 5);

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
      `Buku Panduan ${settings.appName} — ${settings.schoolName}`,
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

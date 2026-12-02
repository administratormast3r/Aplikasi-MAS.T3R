import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppSettings, LocationRoom } from '../types/inventory';
import { saveBytesFile } from './fileDownload';
import { DEFAULT_LOGO_PATH } from '../data/seedData';
import { sanitizePdfText } from './pdfText';

interface LoadedImageInfo {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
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

export async function exportRoomCleanlinessChecklistPDF(
  room: LocationRoom,
  settings: AppSettings,
  monthNameYear: string = 'Bulan: ................................. 2026'
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2; // 186mm

  // Outer border frame (ready for framing)
  doc.setDrawColor(0, 82, 155); // Tarakanita Blue
  doc.setLineWidth(0.8);
  doc.rect(marginX - 3, 8, contentWidth + 6, pageHeight - 16, 'S');
  doc.setLineWidth(0.3);
  doc.rect(marginX - 1.5, 9.5, contentWidth + 3, pageHeight - 19, 'S');

  // Load logo
  const logoSrc = settings.customLogo || DEFAULT_LOGO_PATH;
  const logoImg = await loadImage(logoSrc);

  let currentY = 16;

  // Header
  if (logoImg) {
    try {
      doc.addImage(logoImg.dataUrl, logoImg.format, marginX + 4, currentY, 14, 14);
    } catch {}
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 82, 155);
  doc.text(sanitizePdfText(settings.schoolName || 'SEKOLAH TARAKANITA'), pageWidth / 2, currentY + 3, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(sanitizePdfText(settings.schoolSubtitle || 'Manajemen Sarana & Prasarana Sekolah · MAS.T3R'), pageWidth / 2, currentY + 8, { align: 'center' });

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('FORM CHECKLIST KEBERSIHAN & KERAPIAN RUANGAN (DIISI MANUAL SETIAP HARI)', pageWidth / 2, currentY + 12.5, { align: 'center' });

  currentY += 18;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(marginX, currentY, pageWidth - marginX, currentY);
  currentY += 4;

  // Title Banner
  doc.setFillColor(0, 82, 155);
  doc.roundedRect(marginX, currentY, contentWidth, 8, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('CHECKLIST PEMELIHARAAN KEBERSIHAN HARIAN RUANGAN', pageWidth / 2, currentY + 5.2, { align: 'center' });
  currentY += 11;

  // Room Info Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(marginX, currentY, contentWidth, 18, 1.5, 1.5, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX, currentY, contentWidth, 18, 1.5, 1.5, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(`Nama Ruangan: ${room.name} (${room.code})`), marginX + 4, currentY + 5.5);
  doc.text(sanitizePdfText(monthNameYear), pageWidth - marginX - 4, currentY + 5.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(sanitizePdfText(`Kategori: ${room.category}  |  Lantai: ${room.floor}  |  Penanggung Jawab (PIC): ${room.picName || 'Belum ada PIC'}`), marginX + 4, currentY + 12);
  doc.text(sanitizePdfText(`Catatan: ${room.notes || 'Jaga kebersihan, kerapian, dan keselamatan perangkat di dalam ruangan.'}`), marginX + 4, currentY + 16);

  currentY += 21;

  // Table columns: No, Aspek Kebersihan, 1..31 days (abbreviated or numbered 1..15 and 16..31 or single table with compact 31 columns)
  // Since 31 columns plus No and Aspek in A4 portrait is very tight, we can make two tables (Tanggal 1-15 and Tanggal 16-31) or a comprehensive checklist table with 1..31 columns in landscape or rotated, OR a 2-part checklist table per month!
  // Let's create a beautifully structured table with Aspek Kebersihan and columns for Dates 1-15 and 16-31.
  const checklistItems = [
    '1. Menyapu dan mengepel lantai seluruh sudut ruangan',
    '2. Membersihkan kaca jendela, kusen, dan daun pintu',
    '3. Merapikan meja, kursi, almari, dan papan tulis / layar',
    '4. Mengosongkan tempat sampah & mengganti kantong plastik',
    '5. Membersihkan filter AC, kipas angin, dan ventilasi udara',
    '6. Merapikan kabel perangkat elektronik & proyektor',
    '7. Memastikan perangkat/alat aman, terkunci, & lampu/AC padam saat ditinggalkan',
  ];

  // Table 1: Tanggal 1 s.d. 15
  const body1 = checklistItems.map((item, idx) => [
    `${idx + 1}`,
    item,
    '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [[
      'No',
      'Aspek Pengecekan Kebersihan & Kerapian',
      '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15',
    ]],
    body: body1,
    theme: 'grid',
    headStyles: {
      fillColor: [0, 82, 155],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [15, 23, 42],
      cellPadding: 2.2,
      minCellHeight: 7,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 62 },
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
    margin: { left: marginX, right: marginX },
  });

  // @ts-ignore
  currentY = doc.lastAutoTable.finalY + 4;

  // Table 2: Tanggal 16 s.d. 31 + Paraf
  const body2 = checklistItems.map((item, idx) => [
    `${idx + 1}`,
    item,
    '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Paraf',
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [[
      'No',
      'Aspek Pengecekan Kebersihan & Kerapian',
      '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', 'Ket / Paraf',
    ]],
    body: body2,
    theme: 'grid',
    headStyles: {
      fillColor: [0, 82, 155],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [15, 23, 42],
      cellPadding: 2.2,
      minCellHeight: 7,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 48 },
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
      17: { cellWidth: 15, halign: 'center' },
    },
    margin: { left: marginX, right: marginX },
  });

  // @ts-ignore
  currentY = doc.lastAutoTable.finalY + 6;

  // Instructions & Signatures
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Keterangan Pengisian:', marginX, currentY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('1. Berikan tanda centang (✓) atau paraf pada kolom tanggal setelah selesai membersihkan dan memeriksa ruangan.', marginX, currentY + 3.5);
  doc.text('2. Form ini wajib ditaruh di dalam bingkai kaca / papan pengumuman di dalam ruangan dan diisi setiap hari oleh petugas piket.', marginX, currentY + 7);
  doc.text('3. Apabila ditemukan kerusakan sarana prasarana atau fasilitas yang tidak bersih, segera laporkan kepada Unit Sarpras Sekolah.', marginX, currentY + 10.5);

  currentY += 15;

  // Signatures block (3 signers: Petugas Kebersihan / Piket, Penanggung Jawab / PIC, Kepala Sekolah / Wakasek)
  const colW = contentWidth / 3;
  const sigY = currentY;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);

  // Col 1
  doc.text('Petugas Piket / Kebersihan,', marginX + colW / 2, sigY, { align: 'center' });
  doc.text('( ............................................ )', marginX + colW / 2, sigY + 18, { align: 'center' });

  // Col 2
  doc.text('Penanggung Jawab (PIC) Ruangan,', marginX + colW + colW / 2, sigY, { align: 'center' });
  doc.text(sanitizePdfText(room.picName || '( ............................................ )'), marginX + colW + colW / 2, sigY + 18, { align: 'center' });

  // Col 3
  doc.text('Mengetahui,\nWakasek Sarpras / Kepala Sekolah,', marginX + colW * 2 + colW / 2, sigY, { align: 'center' });
  doc.text('( ............................................ )', marginX + colW * 2 + colW / 2, sigY + 18, { align: 'center' });

  const filename = `Checklist_Kebersihan_${room.code}_${room.name.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
  const pdfOutput = doc.output('arraybuffer');
  saveBytesFile(new Uint8Array(pdfOutput), filename, 'application/pdf');
  return filename;
}

import { AppSettings } from '../types/inventory';
import {
  APP_EXPANSION,
  APP_NAME,
  APP_TAGLINE,
  DEFAULT_LOGO_PATH,
} from '../data/seedData';

export interface GuideScreenshotMeta {
  title: string;
  caption: string;
  callouts: string[];
}

const SCREENSHOT_META: Record<string, GuideScreenshotMeta> = {
  login: {
    title: 'Tangkapan Layar: Halaman Login Logo Permanen MAS.T3R, Cek Password & Link Sheet',
    caption:
      'Layar Login selalu menampilkan logo permanen MAS.T3R bersih berukuran besar di atas tab Masuk / Daftar Akun, cek penulisan password saat daftar/admin awal, input Nomor WhatsApp, kartu Status Koneksi Database, serta form Pengaturan Link Sheet.',
    callouts: [
      '[1] Panel Kiri: Identitas MAS.T3R, Tagline, Status Koneksi Database & Pengembang',
      '[2] Panel Kanan: Logo Permanen MAS.T3R di Atas Tab Masuk / Daftar Akun (+ Cek Password & WA)',
      '[3] Pengaturan Link Sheet: Input Link Spreadsheet MAS.T3R / Apps Script v2.2 & AppSheet',
    ],
  },
  beranda: {
    title: 'Tangkapan Layar: Beranda, Sidebar Anti-Terpotong, Info Sinkron & Sebaran Nilai',
    caption:
      'Menampilkan teks sidebar responsif anti-terpotong, Kartu Info Sinkron Global (tersembunyi di Pengaturan Umum & Kelola Database), header ringkas, logo/nama unit klik-ke-Beranda, Total Semua Aset, serta card Sebaran Nilai.',
    callouts: [
      '[1] Bilah Atas + Tombol Pengaturan Dropdown di Sebelah Ikon Pengguna & Info Sinkron Global',
      '[2] Banner MAS.T3R + Total Semua Aset di Semua Ruangan + 4 KPI & Ringkasan Kondisi',
      '[3] Card Sebaran Nilai Anti-Terpotong dengan Tombol Atas-Bawah (Kategori/Ruangan di atas Nilai/Unit)',
    ],
  },
  lokasi: {
    title: 'Tangkapan Layar: Daftar Lokasi Lengkap (Anti-Terpotong), Aksi Massal & Daftar HP',
    caption:
      'Halaman Lokasi memiliki bilah cari (Nama/Kode/PIC + Pindai QR), Pilih/Aksi Massal (Edit & Bulk Delete), tabel desktop penuh tanpa terpotong (otomatis menjadi daftar vertikal rapi di handphone), dan template Excel ber-dropdown validasi.',
    callouts: [
      '[1] Bilah Cari (Nama, Kode, PIC) + Pindai QR & Tombol Aksi Massal (Edit & Bulk Delete) / Tambah Ruangan',
      '[2] Tabel Desktop Anti-Terpotong (Otomatis Jadi Daftar Vertikal Rapi di Handphone) + Klik-Urut Header',
      '[3] Penanda "Baru" di Baris Teratas & Kontrol Batas 10 Data / Halaman',
    ],
  },
  aset: {
    title: 'Tangkapan Layar: Daftar Aset Penuh, Interval 3 Tahun, Daftar HP & Kartu Servis',
    caption:
      'Menu Aset menampilkan Aksi Massal (Edit Lokasi/Kondisi/Merek & Bulk Delete), Cetak Barcode T&J 121, Input Cepat berjadwal hingga 3 Tahun (1095 hari), tabel penuh tanpa terpotong (daftar vertikal rapi di HP), dan Kartu Servis.',
    callouts: [
      '[1] Tombol Aksi Massal, Cetak Barcode T&J 121, Input Cepat (Jadwal s.d. 3 Tahun + Aset Lama) & Tambah Aset',
      '[2] Filter Tanggal & Nilai Perolehan, Ruangan, Kondisi & Status Perawatan (Overdue / Due Soon / Aman)',
      '[3] Tabel Penuh Anti-Terpotong (Daftar Vertikal Rapi di HP), Label Aset Lama & Tombol Kartu Servis',
    ],
  },
  'qr-tj121': {
    title: 'Tangkapan Layar: Pindai QR Kamera & Cetak Massal Barcode Stiker T&J No. 121',
    caption:
      'Pemindai QR aset/ruangan instan lewat kamera maupun unggah gambar serta pencetakan massal stiker Tom & Jerry No. 121 (162 × 205 mm) dan kertas A4 dengan pemilihan slot awal 1–10.',
    callouts: [
      '[1] Pilih Data Barcode (Aset / Ruangan / Keduanya), Format Kertas & Slot Awal 1–10',
      '[2] Pratinjau Grid 10 Stiker Tom & Jerry No. 121 & Dukungan Pindai QR Kamera/Gambar',
      '[3] Tombol Unduh PDF Multi-Lembar, Unduh PNG (254 DPI) & Cetak Langsung',
    ],
  },
  spreadsheet: {
    title: 'Tangkapan Layar: Kelola Database MAS.T3R, Cek Koneksi & Apps Script v2.2',
    caption:
      'Dikelola terpusat di Pengaturan → Kelola Database: pengaturan interval auto-kirim bebas, Apps Script v2.2 (Spreadsheet MAS.T3R + No. WA teks angka 0 terjaga), hasil Cek Koneksi di bawah tombol, dan Unduh File / Template Excel 5-Tab.',
    callouts: [
      '[1] Pengaturan Interval Auto-Kirim Bebas (Menit / Jam / 0 = Manual) + Preset Cepat',
      '[2] Link Spreadsheet MAS.T3R, Apps Script v2.2 & Hasil Cek Koneksi Langsung di Bawah Tombol',
      '[3] Unduh File Excel Database MAS.T3R (.xlsx) & Template 5-Tab (Kolom WA Teks)',
    ],
  },
  pengaturan: {
    title: 'Tangkapan Layar: Pengaturan Umum Ringkas, Dropdown Bilah Atas & Push PWA',
    caption:
      'Menu Pengaturan tersedia sebagai dropdown di Sidebar dan ikon Pengaturan di sebelah Pengguna pada bilah atas. Nomor urut kode otomatis menyesuaikan naik dan turun saat data ditambahkan atau dihapus.',
    callouts: [
      '[1] Dropdown Pengaturan (Sidebar & Ikon ⚙ Bilah Atas Sebelah Pengguna)',
      '[2] Identitas Sekolah, Logo Kustom Aplikasi & Pengingat Push PWA Service Worker',
      '[3] Nomor Urut Kode Otomatis (Sesuaikan Tertinggi / Turun Saat Hapus) & Kategori',
    ],
  },
  'akun-sync': {
    title: 'Tangkapan Layar: Pengguna, Cek Penulisan Password, WA 08 Terjaga & RBAC',
    caption:
      'Admin dapat menambah akun dengan fitur Cek Penulisan Password (Konfirmasi Password), Nomor WhatsApp tersimpan sebagai teks menjaga angka 0 di depan, Edit Profil & WA, serta Reset Password pengguna lain khusus Admin & WKS.',
    callouts: [
      '[1] 4 Peran RBAC & Sinkron 9 Kolom Pengguna Spreadsheet MAS.T3R (WA Format Teks)',
      '[2] Tambah/Edit Akun + Cek Penulisan Password + Tautan Buka Chat WA',
      '[3] Menu Ikon Pengguna (Sebelah Pengaturan): Edit Profil, WA & Ubah Password',
    ],
  },
  backup: {
    title: 'Tangkapan Layar: Backup & Restore (.json & Pulihkan Excel 5-Tab .xlsx)',
    caption:
      'Menu Backup & Restore diakses melalui dropdown Pengaturan, difokuskan untuk ekspor cadangan penuh (.json) beserta foto & tanda tangan serta Restore dari file .json atau Excel 5-Tab (.xlsx).',
    callouts: [
      '[1] Statistik Langsung Jumlah Ruangan, Aset, Log Servis & Estimasi File',
      '[2] Buat Backup Data Lengkap (.json) — Foto Resolusi Asli, TTD & Akun',
      '[3] Restore / Pulihkan Data (.json atau .xlsx 5-Tab) dengan Mode Timpa / Gabung',
    ],
  },
  laporan: {
    title: 'Tangkapan Layar: Laporan Resmi A4 & Kirim Email / WhatsApp via Apps Script',
    caption:
      'Menu Laporan menampilkan kolom Nama Barang dan Merek terpisah, Cetak Normal vs Buat 1 Lembar (Siap Bingkai), serta Kirim Email / WhatsApp (nomor 0/62 otomatis disesuaikan & modal kirim otomatis tertutup saat berhasil).',
    callouts: [
      '[1] Tombol Aksi Laporan: Cetak Rekap Ruangan, Barcode T&J 121, TTD Pejabat & Kirim Email / WA',
      '[2] Pemilih Kolom (Nama Barang & Merek Terpisah) + Pilihan Format: Normal vs Buat 1 Lembar',
      '[3] Kirim Email (MailApp PDF) / WhatsApp (62... + Drive PDF / wa.me) Tutup Otomatis Saat Sukses',
    ],
  },
};

export function getGuideScreenshotMeta(sectionId: string): GuideScreenshotMeta {
  return (
    SCREENSHOT_META[sectionId] ?? {
      title: `Tangkapan Layar Aplikasi ${APP_NAME}`,
      caption: `Ilustrasi antarmuka aplikasi ${APP_NAME}.`,
      callouts: [],
    }
  );
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string,
  lineWidth = 1.5
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  num: string,
  color = '#ef4444'
) {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num, x, y + 0.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  bg: string,
  fg: string,
  border?: string,
  fontSize = 11
) {
  roundRect(ctx, x, y, w, h, 8, bg, border, 1.3);
  ctx.fillStyle = fg;
  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

const APP_SIDEBAR_MENUS: {
  id: string;
  label: string;
  accent: string;
  bgActive: string;
  indent?: boolean;
}[] = [
  { id: 'beranda', label: 'Beranda', accent: '#0d9488', bgActive: '#f0fdfa' },
  { id: 'aset', label: 'Aset', accent: '#4f46e5', bgActive: '#eef2ff' },
  { id: 'lokasi', label: 'Lokasi', accent: '#d97706', bgActive: '#fffbeb' },
  { id: 'laporan', label: 'Laporan', accent: '#7c3aed', bgActive: '#f5f3ff' },
  { id: 'pengaturan', label: 'Pengaturan ▾', accent: '#e11d48', bgActive: '#fff1f2' },
  { id: 'signatures', label: 'Pejabat & TTD', accent: '#4f46e5', bgActive: '#eef2ff', indent: true },
  { id: 'spreadsheet', label: 'Kelola Database', accent: '#059669', bgActive: '#ecfdf5', indent: true },
  { id: 'backup', label: 'Backup & Restore', accent: '#0284c7', bgActive: '#f0f9ff', indent: true },
  { id: 'akun-sync', label: 'Pengguna & Role', accent: '#c026d3', bgActive: '#fdf4ff', indent: true },
  { id: 'guide', label: 'Buku Panduan', accent: '#0891b2', bgActive: '#ecfeff' },
];

export async function renderGuideChapterScreenshot(
  sectionId: string,
  settings: AppSettings
): Promise<string> {
  const W = 1200;
  const H = 680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const brandName = settings.appName || APP_NAME;
  const rawSync = Number(settings.autoSyncMinutes);
  const syncMin = Number.isFinite(rawSync)
    ? Math.max(0, Math.min(10080, Math.round(rawSync)))
    : 5;
  const syncLabel =
    syncMin <= 0
      ? 'Manual (0)'
      : syncMin >= 60 && syncMin % 60 === 0
      ? `${syncMin / 60} Jam`
      : `${syncMin} Menit`;

  // Outer frame background
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, W, H);

  // Browser/App window container
  roundRect(ctx, 16, 16, W - 32, H - 32, 18, '#f8fafc', '#cbd5e1', 1.5);

  // Window Top Chrome
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(16, 16, W - 32, 38, [18, 18, 0, 0]);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.restore();

  ['#f43f5e', '#f59e0b', '#10b981'].forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(40 + i * 18, 35, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });
  const displaySchool =
    settings.schoolName && !settings.schoolName.toLowerCase().includes('citra raya')
      ? settings.schoolName
      : 'Sekolah Tarakanita';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${brandName} — ${displaySchool}  |  Tampilan Panduan Aplikasi`,
    112,
    39
  );

  const logoImg = await loadImage(settings.customLogo || DEFAULT_LOGO_PATH);
  const loginLogoImg = await loadImage(DEFAULT_LOGO_PATH);

  // ==================== BAB 1: LOGIN SCREEN (NO SIDEBAR) ====================
  if (sectionId === 'login') {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(16, 54, W - 32, H - 70, [0, 0, 18, 18]);
    const bgGrad = ctx.createLinearGradient(16, 54, W - 16, H - 16);
    bgGrad.addColorStop(0, '#f0fdfa');
    bgGrad.addColorStop(0.5, '#f8fafc');
    bgGrad.addColorStop(1, '#eef2ff');
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.restore();

    const cardX = 76;
    const cardY = 74;
    const cardW = W - 152;
    const cardH = H - 110;
    roundRect(ctx, cardX, cardY, cardW, cardH, 20, '#ffffff', '#cbd5e1', 1.4);

    // Left Teal Panel
    const leftW = 440;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, leftW, cardH, [20, 0, 0, 20]);
    const leftGrad = ctx.createLinearGradient(cardX, cardY, cardX + leftW, cardY + cardH);
    leftGrad.addColorStop(0, '#0f766e');
    leftGrad.addColorStop(0.55, '#0d9488');
    leftGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = leftGrad;
    ctx.fill();
    ctx.restore();

    // Brand header on left panel (always uses official MAS.T3R icon)
    roundRect(ctx, cardX + 28, cardY + 26, 48, 48, 12, '#ffffff');
    if (loginLogoImg) {
      ctx.drawImage(loginLogoImg, cardX + 33, cardY + 31, 38, 38);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, system-ui, sans-serif';
    ctx.fillText(APP_NAME, cardX + 88, cardY + 46);
    ctx.fillStyle = '#ccfbf1';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.fillText('Manajemen Aset Sekolah: Terdata, Terpantau,', cardX + 88, cardY + 62);
    ctx.fillText('Terawat, dan Rinci.', cardX + 88, cardY + 75);

    // Apa itu MAS.T3R card
    roundRect(ctx, cardX + 28, cardY + 92, leftW - 56, 140, 12, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.22)', 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText(`Apa itu ${APP_NAME}?`, cardX + 42, cardY + 114);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'italic 600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(`"${APP_TAGLINE}"`, cardX + 42, cardY + 132);
    ctx.fillStyle = '#ecfeff';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(APP_EXPANSION, cardX + 42, cardY + 150);
    ctx.fillText('Mendukung label QR Tom & Jerry 121, jadwal servis hingga', cardX + 42, cardY + 168);
    ctx.fillText('3 tahun, laporan A4 Portrait & Google Spreadsheet/AppSheet.', cardX + 42, cardY + 185);
    ctx.fillStyle = '#99f6e4';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(`Instansi aktif: ${displaySchool}`, cardX + 42, cardY + 212);

    // Status Koneksi Database Card
    roundRect(ctx, cardX + 28, cardY + 246, leftW - 56, 152, 12, 'rgba(15,23,42,0.24)', 'rgba(167,243,208,0.4)', 1.2);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('STATUS KONEKSI DATABASE', cardX + 44, cardY + 270);
    roundRect(ctx, cardX + 44, cardY + 284, leftW - 88, 30, 8, 'rgba(16,185,129,0.24)', 'rgba(110,231,183,0.45)', 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText(`● Terhubung · ${syncMin > 0 ? `Auto-Sync ${syncLabel}` : 'Sync Manual'}`, cardX + 56, cardY + 303);
    ctx.fillStyle = '#d1fae5';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Tab Link Sheet ditutup otomatis saat terhubung.', cardX + 44, cardY + 332);
    drawButton(
      ctx,
      cardX + 44,
      cardY + 346,
      leftW - 88,
      36,
      'Buka Pengaturan Link Sheet',
      '#ffffff',
      '#0f766e',
      undefined,
      11.5
    );
    drawBadge(ctx, cardX + 34, cardY + 246, '1');

    // Developer & Version card at bottom of left panel
    roundRect(ctx, cardX + 28, cardY + 414, leftW - 56, 74, 12, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.18)', 1);
    ctx.fillStyle = '#99f6e4';
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.fillText('PENGEMBANG & VERSI', cardX + 44, cardY + 435);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12.5px Inter, system-ui, sans-serif';
    ctx.fillText('Antonius Seno Pratomo, S.Kom  ·  v1.0 (2026)', cardX + 44, cardY + 458);
    ctx.fillStyle = '#ccfbf1';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Database Google Spreadsheet / AppSheet No-Code', cardX + 44, cardY + 477);

    // Right White Panel — Large Permanent MAS.T3R Logo Above Tabs
    const rx = cardX + leftW + 32;
    const rw = cardW - leftW - 64;

    const loginBoxX = rx + rw / 2 - 42;
    roundRect(ctx, loginBoxX, cardY + 14, 84, 84, 20, '#ffffff', '#99f6e4', 2);
    if (loginLogoImg) {
      ctx.drawImage(loginLogoImg, loginBoxX + 9, cardY + 23, 66, 66);
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(APP_NAME, rx + rw / 2, cardY + 116);
    ctx.textAlign = 'left';

    roundRect(ctx, rx, cardY + 126, rw, 38, 10, '#f1f5f9', '#e2e8f0', 1);
    drawButton(ctx, rx + 5, cardY + 130, (rw - 16) / 2, 30, 'Masuk', '#0d9488', '#ffffff', undefined, 11.5);
    drawButton(ctx, rx + 11 + (rw - 16) / 2, cardY + 130, (rw - 16) / 2, 30, 'Daftar Akun (+WA)', '#ffffff', '#475569', '#e2e8f0', 11.5);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15.5px Inter, system-ui, sans-serif';
    ctx.fillText('Masuk ke Aplikasi', rx, cardY + 188);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText('Gunakan akun & Nomor WhatsApp terdaftar di Spreadsheet.', rx, cardY + 206);

    ctx.fillStyle = '#334155';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillText('Email / Nama Pengguna', rx, cardY + 228);
    roundRect(ctx, rx, cardY + 235, rw, 34, 9, '#f8fafc', '#cbd5e1', 1.1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('admin@sekolah.sch.id', rx + 14, cardY + 256);

    ctx.fillStyle = '#334155';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillText('Kata Sandi', rx, cardY + 286);
    roundRect(ctx, rx, cardY + 293, rw, 34, 9, '#f8fafc', '#cbd5e1', 1.1);
    ctx.fillStyle = '#475569';
    ctx.font = '600 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('••••••••••', rx + 14, cardY + 314);

    drawButton(ctx, rx, cardY + 338, rw - 170, 36, 'Masuk Aplikasi', '#0d9488', '#ffffff', undefined, 12);
    drawButton(ctx, rx + rw - 160, cardY + 338, 160, 36, 'Muat Ulang Akun', '#f0fdfa', '#0f766e', '#99f6e4', 11);
    drawBadge(ctx, rx + rw - 12, cardY + 22, '2');

    roundRect(ctx, rx, cardY + 386, rw, 156, 14, '#f8fafc', '#99f6e4', 1.3);
    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Pengaturan Link Sheet (Dibuka dari Status Koneksi Database)', rx + 16, cardY + 410);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Tempel Link Google Spreadsheet & URL Web App Apps Script v2.2 (.../exec)', rx + 16, cardY + 430);
    ctx.fillText('• Daftar Akun & Admin Awal dilengkapi Cek Penulisan Password + No. WA', rx + 16, cardY + 448);

    roundRect(ctx, rx + 16, cardY + 460, rw - 32, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10.5px monospace';
    ctx.fillText('https://script.google.com/macros/s/AKfycb.../exec', rx + 26, cardY + 479);

    drawButton(ctx, rx + 16, cardY + 498, 152, 32, 'Simpan & Uji Koneksi', '#0d9488', '#ffffff', undefined, 10.5);
    drawButton(ctx, rx + 176, cardY + 498, 210, 32, 'Tampilkan Script & Tata Cara', '#eef2ff', '#3730a3', '#c7d2fe', 10.5);
    drawButton(ctx, rx + 394, cardY + 498, 130, 32, 'Putus Koneksi', '#fff1f2', '#be123c', '#fecdd3', 10.5);
    drawBadge(ctx, rx + 12, cardY + 386, '3');

    return canvas.toDataURL('image/png');
  }

  // ==================== LOGGED-IN APP CHROME ====================
  const sbX = 16;
  const sbY = 54;
  const sbW = 216;
  const sbH = H - 70;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sbX, sbY, sbW, sbH);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sbX + sbW, sbY);
  ctx.lineTo(sbX + sbW, sbY + sbH);
  ctx.stroke();

  // Sidebar Logo + Brand (clickable to Dashboard)
  roundRect(ctx, sbX + 14, sbY + 12, 34, 34, 8, '#f1f5f9', '#e2e8f0', 1);
  if (logoImg) {
    ctx.drawImage(logoImg, sbX + 17, sbY + 15, 28, 28);
  }
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px Inter, system-ui, sans-serif';
  ctx.fillText(brandName, sbX + 56, sbY + 26);
  ctx.fillStyle = '#0d9488';
  ctx.font = '600 9px Inter, system-ui, sans-serif';
  ctx.fillText('Manajemen Aset Sekolah:', sbX + 56, sbY + 39);
  ctx.fillText('Terdata, Terpantau, Terawat...', sbX + 56, sbY + 49);

  // Sidebar Pindai QR Button
  drawButton(ctx, sbX + 14, sbY + 62, sbW - 28, 32, 'Pindai QR', '#faf5ff', '#6b21a8', '#e9d5ff');

  const activeMenuId =
    sectionId === 'qr-tj121' ? 'aset' : sectionId;
  APP_SIDEBAR_MENUS.forEach((m, idx) => {
    const my = sbY + 104 + idx * 30;
    const isAct = m.id === activeMenuId;
    const leftPad = m.indent ? 24 : 12;
    if (isAct) {
      roundRect(ctx, sbX + leftPad, my, sbW - leftPad - 12, 26, 8, m.bgActive, m.accent, 1.2);
    }
    ctx.beginPath();
    ctx.arc(sbX + leftPad + 13, my + 13, m.indent ? 3.2 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = m.accent;
    ctx.fill();
    ctx.fillStyle = isAct ? '#0f172a' : '#475569';
    ctx.font = isAct
      ? `bold ${m.indent ? 11 : 12}px Inter, system-ui, sans-serif`
      : `500 ${m.indent ? 11 : 12}px Inter, system-ui, sans-serif`;
    ctx.fillText(m.label, sbX + leftPad + 25, my + 17);
  });
  drawButton(ctx, sbX + 14, sbY + sbH - 46, sbW - 28, 32, 'Tentang Aplikasi', '#ecfdf5', '#065f46', '#a7f3d0', 11);

  // Main Canvas Content Area
  const mcX = sbX + sbW + 18;
  const mcY = sbY + 10;
  const mcW = W - 16 - mcX - 18;

  // Compact Sticky Top Header Bar (No Sheets Auto pill, clickable school unit, icon-only Notifications & User)
  roundRect(ctx, mcX, mcY, mcW, 42, 10, '#ffffff', '#e2e8f0', 1);
  drawButton(ctx, mcX + 10, mcY + 7, 28, 28, '☰', '#f8fafc', '#475569', '#e2e8f0', 12);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px Inter, system-ui, sans-serif';
  ctx.fillText(`${displaySchool} (klik → Beranda)`, mcX + 46, mcY + 25);

  drawButton(ctx, mcX + mcW - 368, mcY + 6, 98, 30, 'Kirim ke Sheets', '#0d9488', '#ffffff', undefined, 10);
  drawButton(ctx, mcX + mcW - 264, mcY + 6, 102, 30, 'Tarik dari Sheets', '#ffffff', '#047857', '#a7f3d0', 10);
  // Icon-only Notifikasi Servis (Bell + count badge)
  drawButton(ctx, mcX + mcW - 156, mcY + 6, 34, 30, '🔔', '#fffbeb', '#b45309', '#fde68a', 12);
  roundRect(ctx, mcX + mcW - 132, mcY + 3, 15, 15, 8, '#f43f5e');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('3', mcX + mcW - 124.5, mcY + 13);
  ctx.textAlign = 'left';
  // Theme toggle
  drawButton(ctx, mcX + mcW - 114, mcY + 6, 30, 30, '☾', '#f8fafc', '#4f46e5', '#e2e8f0', 12);
  // Icon-only Pengaturan dropdown trigger beside User icon
  drawButton(ctx, mcX + mcW - 78, mcY + 6, 30, 30, '⚙', '#fff1f2', '#be123c', '#fda4af', 12);
  // Icon-only User trigger
  drawButton(ctx, mcX + mcW - 42, mcY + 6, 32, 30, '👤', '#f0fdfa', '#0f766e', '#99f6e4', 12);

  // Global Sync & Date Status Card (Shown on primary views)
  const syncCardY = mcY + 48;
  roundRect(ctx, mcX, syncCardY, mcW, 34, 9, '#ecfdf5', '#a7f3d0', 1.1);
  ctx.fillStyle = '#065f46';
  ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
  ctx.fillText(`● Sinkron Google Sheets Aktif · ${syncMin > 0 ? `Auto-Sync ${syncLabel}` : 'Sync Manual'}`, mcX + 12, syncCardY + 21);
  ctx.fillStyle = '#047857';
  ctx.font = '500 10px Inter, system-ui, sans-serif';
  ctx.fillText('Senin, 30 Nov 2026', mcX + 356, syncCardY + 21);
  drawButton(ctx, mcX + mcW - 146, syncCardY + 5, 134, 24, 'Kelola Link Sheet', '#ffffff', '#0f766e', '#6ee7b7', 9.5);

  const bodyY = syncCardY + 42; // 154 -> available height down to 660 is ~506px

  // ==================== CHAPTERS ====================
  if (sectionId === 'beranda') {
    drawBadge(ctx, mcX + mcW - 104, mcY + 10, '1');

    // 1. Clean Hero Banner with MAS.T3R expansion & tagline
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mcX, bodyY, mcW, 60, 13);
    const heroGrad = ctx.createLinearGradient(mcX, bodyY, mcX + mcW, bodyY + 60);
    heroGrad.addColorStop(0, '#0d9488');
    heroGrad.addColorStop(0.55, '#0891b2');
    heroGrad.addColorStop(1, '#4f46e5');
    ctx.fillStyle = heroGrad;
    ctx.fill();
    ctx.restore();

    roundRect(ctx, mcX + 14, bodyY + 8, 44, 44, 10, '#ffffff');
    if (logoImg) {
      ctx.drawImage(logoImg, mcX + 18, bodyY + 12, 36, 36);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText(`${brandName} — ${displaySchool}`, mcX + 68, bodyY + 24);
    ctx.fillStyle = '#ccfbf1';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.fillText(APP_EXPANSION, mcX + 68, bodyY + 39);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'italic 500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText(`"${APP_TAGLINE}"`, mcX + 68, bodyY + 52);
    roundRect(ctx, mcX + mcW - 86, bodyY + 18, 70, 24, 7, '#fbbf24');
    ctx.fillStyle = '#451a03';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Admin', mcX + mcW - 67, bodyY + 34);

    // 1b. Prominent Total Semua Aset di Semua Ruangan Banner
    const sumY = bodyY + 66;
    roundRect(ctx, mcX, sumY, mcW, 48, 11, '#f0fdfa', '#5eead4', 1.2);
    ctx.fillStyle = '#134e4a';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('TOTAL SEMUA ASET DI SEMUA RUANGAN', mcX + 14, sumY + 19);
    ctx.fillStyle = '#0f766e';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('18/18 Ruangan Terisi  ·  36 Jenis Barang  ·  8 Aset Lama', mcX + 14, sumY + 37);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px Inter, system-ui, sans-serif';
    ctx.fillText('142 Unit Fisik', mcX + mcW - 144, sumY + 30);
    drawBadge(ctx, mcX + mcW - 160, bodyY + 66, '2');

    // 2. 4 KPI Cards
    const kpiY = sumY + 54;
    const kpis = [
      { title: 'Total Nilai Aset', val: 'Rp 485.750.000', sub: '142 unit · 8 aset lama', border: '#99f6e4', bg: '#f0fdfa', accent: '#134e4a', strip: '#14b8a6' },
      { title: 'Aset Kategori Rusak', val: '4 jenis', sub: 'Ringan: 3 · Berat: 1', border: '#fecdd3', bg: '#fff1f2', accent: '#881337', strip: '#f43f5e' },
      { title: 'Perlu Perawatan', val: '5 item', sub: 'Overdue: 2 · Due Soon: 3', border: '#fde68a', bg: '#fffbeb', accent: '#78350f', strip: '#f59e0b' },
      { title: 'Lokasi & Ruangan', val: '18 ruangan', sub: 'Kondisi baik 89%', border: '#c7d2fe', bg: '#eef2ff', accent: '#312e81', strip: '#6366f1' },
    ];
    const kpiW = (mcW - 36) / 4;
    kpis.forEach((k, idx) => {
      const kx = mcX + idx * (kpiW + 12);
      roundRect(ctx, kx, kpiY, kpiW, 64, 11, k.bg, k.border, 1.2);
      ctx.fillStyle = k.strip;
      ctx.fillRect(kx + 12, kpiY + 1, kpiW - 24, 3.5);
      ctx.fillStyle = k.accent;
      ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(k.title, kx + 12, kpiY + 19);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
      ctx.fillText(k.val, kx + 12, kpiY + 39);
      ctx.fillStyle = '#475569';
      ctx.font = '500 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(k.sub, kx + 12, kpiY + 55);
    });

    // Ringkasan Kondisi Kesehatan Aset strip
    const hY = kpiY + 70;
    roundRect(ctx, mcX, hY, mcW, 74, 11, '#ffffff', '#e2e8f0', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('Ringkasan Kondisi Kesehatan Aset', mcX + 14, hY + 18);
    ctx.fillStyle = '#0d9488';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Lihat Daftar Aset →', mcX + mcW - 120, hY + 18);

    roundRect(ctx, mcX + 14, hY + 24, mcW - 28, 7, 3.5, '#f1f5f9');
    roundRect(ctx, mcX + 14, hY + 24, (mcW - 28) * 0.84, 7, 3.5, '#10b981');
    roundRect(ctx, mcX + 14 + (mcW - 28) * 0.84, hY + 24, (mcW - 28) * 0.1, 7, 0, '#f59e0b');
    roundRect(ctx, mcX + 14 + (mcW - 28) * 0.94, hY + 24, (mcW - 28) * 0.06, 7, 3.5, '#f43f5e');

    const healthCols = [
      { label: 'Baik', val: '126 unit (89%)', bg: '#ecfdf5', bd: '#a7f3d0', fg: '#065f46' },
      { label: 'Rusak (Ringan & Berat)', val: '6 unit (4%)', bg: '#fff1f2', bd: '#fecdd3', fg: '#9f1239' },
      { label: 'Perlu Perbaikan', val: '10 unit (7%)', bg: '#fffbeb', bd: '#fde68a', fg: '#92400e' },
    ];
    const hcW = (mcW - 52) / 3;
    healthCols.forEach((hc, i) => {
      const hx = mcX + 14 + i * (hcW + 12);
      roundRect(ctx, hx, hY + 36, hcW, 32, 7, hc.bg, hc.bd, 1);
      ctx.fillStyle = hc.fg;
      ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(hc.label, hx + 10, hY + 49);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px Inter, system-ui, sans-serif';
      ctx.fillText(hc.val, hx + 10, hY + 63);
    });

    // 3. Charts row (Sebaran Nilai with stacked atas-bawah buttons & untruncated text!)
    const chY = hY + 80;
    const chH = 186;
    roundRect(ctx, mcX, chY, 340, chH, 12, '#ffffff', '#e2e8f0', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12.5px Inter, system-ui, sans-serif';
    ctx.fillText('Grafik Kondisi Aset', mcX + 14, chY + 22);
    const dCx = mcX + 82;
    const dCy = chY + 108;
    [
      { start: -Math.PI / 2, end: Math.PI * 0.9, color: '#10b981' },
      { start: Math.PI * 0.9, end: Math.PI * 1.25, color: '#f59e0b' },
      { start: Math.PI * 1.25, end: Math.PI * 1.5, color: '#e11d48' },
    ].forEach((a) => {
      ctx.beginPath();
      ctx.arc(dCx, dCy, 42, a.start, a.end);
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 15;
      ctx.stroke();
    });
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('89%', dCx, dCy + 5);
    ctx.textAlign = 'left';

    [
      { name: 'Baik (89%)', col: '#10b981' },
      { name: 'Perlu Perawatan (7%)', col: '#f59e0b' },
      { name: 'Rusak Ringan/Berat (4%)', col: '#e11d48' },
    ].forEach((lb, i) => {
      const ly = chY + 70 + i * 32;
      ctx.fillStyle = lb.col;
      ctx.fillRect(mcX + 148, ly, 9, 9);
      ctx.fillStyle = '#334155';
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(lb.name, mcX + 164, ly + 8);
    });

    const bX = mcX + 352;
    const bW = mcW - 352;
    roundRect(ctx, bX, chY, bW, chH, 12, '#ffffff', '#e2e8f0', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Sebaran Nilai & Jumlah Aset', bX + 14, chY + 21);

    // Stacked atas-bawah toggle rows!
    roundRect(ctx, bX + bW - 180, chY + 7, 166, 22, 6, '#f1f5f9', '#e2e8f0', 1);
    drawButton(ctx, bX + bW - 177, chY + 9, 80, 18, 'Kategori', '#ffffff', '#0f766e', '#99f6e4', 9.5);
    drawButton(ctx, bX + bW - 95, chY + 9, 78, 18, 'Ruangan', '#f1f5f9', '#64748b', undefined, 9.5);

    roundRect(ctx, bX + bW - 180, chY + 32, 166, 22, 6, '#f1f5f9', '#e2e8f0', 1);
    drawButton(ctx, bX + bW - 177, chY + 34, 80, 18, 'Nilai (Rp)', '#ffffff', '#4f46e5', '#c7d2fe', 9.5);
    drawButton(ctx, bX + bW - 95, chY + 34, 78, 18, 'Jumlah Unit', '#f1f5f9', '#64748b', undefined, 9.5);

    const bars = [
      { name: 'Elektronik & TI Lengkap', pct: 0.85, col: '#4f46e5', val: 'Rp 240 Jt · 42 unit' },
      { name: 'Furnitur & Mebel Kelas', pct: 0.62, col: '#0d9488', val: 'Rp 128 Jt · 64 unit' },
      { name: 'Alat Laboratorium IPA', pct: 0.44, col: '#7c3aed', val: 'Rp 68 Jt · 24 unit' },
    ];
    bars.forEach((b, i) => {
      const y = chY + 74 + i * 36;
      ctx.fillStyle = '#334155';
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(b.name, bX + 14, y);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.fillText(b.val, bX + bW - 118, y);
      roundRect(ctx, bX + 14, y + 6, bW - 28, 9, 4.5, '#f1f5f9');
      roundRect(ctx, bX + 14, y + 6, (bW - 28) * b.pct, 9, 4.5, b.col);
    });
    drawBadge(ctx, bX + 18, chY + 14, '3');
  } else if (sectionId === 'lokasi') {
    // Top Search Bar Card
    roundRect(ctx, mcX, bodyY, mcW, 62, 11, '#ffffff', '#e2e8f0', 1.1);
    roundRect(ctx, mcX + 12, bodyY + 8, mcW - 24, 26, 7, '#f8fafc', '#cbd5e1', 1);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('🔍  Cari nama ruangan, kode ruangan, atau PIC...', mcX + 22, bodyY + 25);
    drawButton(ctx, mcX + mcW - 96, bodyY + 10, 76, 22, 'Pindai QR', '#f0fdfa', '#0f766e', '#99f6e4', 10);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.fillText('Filter cari:', mcX + 14, bodyY + 50);
    ['Semua', 'Nama Ruangan', 'Kode Ruangan', 'PIC'].forEach((t, i) => {
      drawButton(
        ctx,
        mcX + 74 + i * 98,
        bodyY + 38,
        90,
        19,
        t,
        i === 0 ? '#0d9488' : '#f1f5f9',
        i === 0 ? '#ffffff' : '#475569',
        undefined,
        9.5
      );
    });
    drawBadge(ctx, mcX + mcW - 106, bodyY + 8, '1');

    // Amber Header Card
    const hY = bodyY + 68;
    roundRect(ctx, mcX, hY, mcW, 120, 12, '#fffbeb', '#fde68a', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Daftar Lokasi & Ruangan', mcX + 14, hY + 22);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Menampilkan 1–10 dari 18 ruangan · Tabel penuh desktop & Daftar Vertikal HP', mcX + 14, hY + 38);

    drawButton(ctx, mcX + mcW - 446, hY + 9, 122, 28, 'Pilih / Aksi Massal', '#ffffff', '#78350f', '#fde68a', 10);
    drawButton(ctx, mcX + mcW - 316, hY + 9, 158, 28, 'Cetak Barcode (T&J 121)', '#ffffff', '#78350f', '#fde68a', 10);
    drawButton(ctx, mcX + mcW - 150, hY + 9, 136, 28, '+ Tambah Ruangan', '#d97706', '#ffffff', undefined, 10.5);

    const fW = (mcW - 52) / 3;
    ['Semua Kategori (8)', 'Semua Lantai (3)', 'Urutkan: Terbaru Didaftarkan'].forEach((lb, idx) => {
      const fx = mcX + 14 + idx * (fW + 12);
      roundRect(ctx, fx, hY + 48, fW, 27, 7, '#ffffff', '#cbd5e1', 1);
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillText(lb, fx + 10, hY + 65);
    });
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.fillText('Kategori:', mcX + 14, hY + 98);
    ['Semua', 'Ruang Kelas', 'Laboratorium', 'Perpustakaan', 'Kantor'].forEach((t, i) => {
      drawButton(
        ctx,
        mcX + 70 + i * 102,
        hY + 83,
        94,
        24,
        t,
        i === 0 ? '#d97706' : '#f1f5f9',
        i === 0 ? '#ffffff' : '#475569',
        undefined,
        10
      );
    });
    drawBadge(ctx, mcX + 18 + fW + 14, hY + 46, '2');

    // Rooms Table (Full untruncated columns + Pagination Footer)
    const tY = hY + 126;
    roundRect(ctx, mcX, tY, mcW, 250, 12, '#ffffff', '#fde68a', 1.2);
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(mcX + 1, tY + 1, mcW - 2, 28);
    ctx.fillStyle = '#78350f';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Ruangan ↕', mcX + 14, tY + 19);
    ctx.fillText('Kode ↕', mcX + 224, tY + 19);
    ctx.fillText('Kategori ↕ & Lantai', mcX + 308, tY + 19);
    ctx.fillText('PIC ↕', mcX + 468, tY + 19);
    ctx.fillText('Aset ↕', mcX + 592, tY + 19);
    ctx.fillText('Aksi Lengkap', mcX + 702, tY + 19);

    const roomRows = [
      { name: 'Lab Komputer 2', code: 'R-0018', cat: 'Laboratorium · Lt. 2', pic: 'Budi Santoso', units: '12 unit (4)', isNew: true },
      { name: 'Ruang Kelas X-A', code: 'R-0017', cat: 'Ruang Kelas · Lt. 1', pic: 'Sari Wijaya', units: '74 unit (9)', isNew: false },
      { name: 'Perpustakaan Sekolah', code: 'R-0016', cat: 'Perpustakaan · Lt. 1', pic: 'Ani Lestari', units: '42 unit (11)', isNew: false },
      { name: 'Ruang Guru Utama', code: 'R-0015', cat: 'Kantor · Lt. 1', pic: 'Dwi Nugroho', units: '28 unit (8)', isNew: false },
    ];
    roomRows.forEach((rw, idx) => {
      const ry = tY + 34 + idx * 44;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
      ctx.fillText(rw.name, mcX + 14, ry + 16);
      if (rw.isNew) {
        roundRect(ctx, mcX + 126, ry + 4, 38, 16, 5, '#dcfce7', '#86efac', 1);
        ctx.fillStyle = '#15803d';
        ctx.font = 'bold 9px Inter, system-ui, sans-serif';
        ctx.fillText('Baru', mcX + 134, ry + 15);
      }
      ctx.fillStyle = '#b45309';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(rw.code, mcX + 224, ry + 16);
      ctx.fillStyle = '#475569';
      ctx.font = '500 11px Inter, system-ui, sans-serif';
      ctx.fillText(rw.cat, mcX + 308, ry + 16);
      ctx.fillText(rw.pic, mcX + 468, ry + 16);
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.fillText(rw.units, mcX + 592, ry + 16);

      drawButton(ctx, mcX + 702, ry + 1, 60, 22, 'Lihat Aset', '#d97706', '#ffffff', undefined, 9);
      drawButton(ctx, mcX + 766, ry + 1, 32, 22, 'PDF', '#f8fafc', '#475569', '#cbd5e1', 9);
      drawButton(ctx, mcX + 802, ry + 1, 38, 22, 'Salin', '#fffbeb', '#b45309', '#fde68a', 9);
      drawButton(ctx, mcX + 844, ry + 1, 32, 22, 'QR', '#f0fdfa', '#0f766e', '#99f6e4', 9);

      ctx.strokeStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(mcX, ry + 32);
      ctx.lineTo(mcX + mcW, ry + 32);
      ctx.stroke();
    });

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mcX + 1, tY + 208, mcW - 2, 40);
    ctx.fillStyle = '#475569';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Menampilkan 1–10 dari 18 ruangan (Mode HP otomatis tampil sebagai Daftar Vertikal tanpa terpotong)', mcX + 14, tY + 232);
    drawButton(ctx, mcX + mcW - 210, tY + 216, 98, 24, 'Tampil: 10 ▾', '#ffffff', '#0f172a', '#cbd5e1', 10);
    drawButton(ctx, mcX + mcW - 104, tY + 216, 88, 24, 'Hal 1 / 2 ›', '#ffffff', '#d97706', '#fde68a', 10);
    drawBadge(ctx, mcX + mcW - 220, tY + 214, '3');
  } else if (sectionId === 'aset') {
    // Top Search Bar
    roundRect(ctx, mcX, bodyY, mcW, 58, 11, '#ffffff', '#e2e8f0', 1.1);
    roundRect(ctx, mcX + 12, bodyY + 7, mcW - 24, 25, 7, '#f8fafc', '#cbd5e1', 1);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('🔍  Cari nama aset, kode inventaris, merek, atau ruangan...', mcX + 22, bodyY + 23);
    drawButton(ctx, mcX + mcW - 96, bodyY + 9, 76, 21, 'Pindai QR', '#f0fdfa', '#0f766e', '#99f6e4', 9.5);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Filter cari:', mcX + 14, bodyY + 47);
    ['Semua', 'Nama Aset', 'Kode Aset', 'Nama Ruangan'].forEach((t, i) => {
      drawButton(
        ctx,
        mcX + 74 + i * 98,
        bodyY + 36,
        90,
        18,
        t,
        i === 0 ? '#0d9488' : '#f1f5f9',
        i === 0 ? '#ffffff' : '#475569',
        undefined,
        9.5
      );
    });

    // Indigo Header matching InventoryView.tsx
    const hY = bodyY + 64;
    roundRect(ctx, mcX, hY, mcW, 146, 12, '#eef2ff', '#c7d2fe', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Daftar Aset Inventaris', mcX + 14, hY + 22);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Menampilkan 1–10 dari 36 aset · Interval Servis s.d. 3 Tahun · Daftar HP Rapi', mcX + 14, hY + 38);

    drawButton(ctx, mcX + mcW - 564, hY + 10, 102, 28, 'Aksi Massal', '#ffffff', '#3730a3', '#c7d2fe', 10);
    drawButton(ctx, mcX + mcW - 454, hY + 10, 148, 28, 'Cetak Barcode (T&J 121)', '#ffffff', '#3730a3', '#c7d2fe', 9.5);
    drawButton(ctx, mcX + mcW - 298, hY + 10, 154, 28, 'Input Cepat per Ruang', '#fffbeb', '#78350f', '#fcd34d', 10);
    drawButton(ctx, mcX + mcW - 136, hY + 10, 122, 28, '+ Tambah Aset', '#4f46e5', '#ffffff', undefined, 10);
    drawBadge(ctx, mcX + mcW - 296, hY + 8, '1');

    const fW = (mcW - 52) / 3;
    ['Semua Ruangan (18)', 'Filter Tgl & Nilai Perolehan ▾', 'Urutkan: Terbaru Didaftarkan'].forEach((lb, idx) => {
      const fx = mcX + 14 + idx * (fW + 12);
      roundRect(ctx, fx, hY + 46, fW, 25, 7, '#ffffff', '#cbd5e1', 1);
      ctx.fillStyle = '#1e293b';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillText(lb, fx + 10, hY + 62);
    });

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Kondisi:', mcX + 14, hY + 92);
    ['Semua', 'Baik', 'Jadwal Servis', 'Perlu Perawatan', 'Semua Rusak'].forEach((t, i) => {
      drawButton(
        ctx,
        mcX + 66 + i * 104,
        hY + 78,
        96,
        22,
        t,
        i === 0 ? '#4f46e5' : '#f1f5f9',
        i === 0 ? '#ffffff' : '#475569',
        undefined,
        9.5
      );
    });

    ctx.fillStyle = '#312e81';
    ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Status Perawatan:', mcX + 14, hY + 124);
    [
      { label: 'Semua Status 36', bg: '#4f46e5', fg: '#ffffff', bd: '#4f46e5' },
      { label: 'Overdue 2', bg: '#fff1f2', fg: '#9f1239', bd: '#fecdd3' },
      { label: 'Due Soon 3', bg: '#fffbeb', fg: '#78350f', bd: '#fde68a' },
      { label: 'Aman 31', bg: '#ecfdf5', fg: '#065f46', bd: '#a7f3d0' },
    ].forEach((b, i) => {
      drawButton(ctx, mcX + 118 + i * 112, hY + 109, 104, 23, b.label, b.bg, b.fg, b.bd, 9.5);
    });
    drawBadge(ctx, mcX + 116, hY + 108, '2');

    // Items Table (Full untruncated columns + 3-year schedule + Kartu Servis)
    const tY = hY + 152;
    roundRect(ctx, mcX, tY, mcW, 232, 12, '#ffffff', '#c7d2fe', 1.2);
    ctx.fillStyle = '#eef2ff';
    ctx.fillRect(mcX + 1, tY + 1, mcW - 2, 26);
    ctx.fillStyle = '#1e1b4b';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Aset ↕', mcX + 14, tY + 18);
    ctx.fillText('Kode ↕', mcX + 258, tY + 18);
    ctx.fillText('Lokasi ↕', mcX + 362, tY + 18);
    ctx.fillText('Kondisi & Servis ↕', mcX + 496, tY + 18);
    ctx.fillText('Aksi & Kartu Servis', mcX + 668, tY + 18);

    const rows = [
      { name: 'Proyektor LCD Epson', code: 'INV-SKL-0036', room: 'Ruang Kelas X-A', cond: 'Baik · 180h', cCol: '#059669', tag: 'Baru' },
      { name: 'Panel Listrik Utama', code: 'INV-SKL-0035', room: 'Ruang Panel', cond: 'Baik · 3 Thn (1095h)', cCol: '#059669', tag: '' },
      { name: 'AC Split Daikin 2 PK', code: 'INV-SKL-0034', room: 'Ruang Kelas XI-B', cond: 'Perlu Perawatan', cCol: '#d97706', tag: 'Aset Lama' },
    ];
    rows.forEach((rw, idx) => {
      const ry = tY + 32 + idx * 48;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
      ctx.fillText(rw.name, mcX + 14, ry + 16);
      if (rw.tag) {
        const isLegacy = rw.tag === 'Aset Lama';
        roundRect(ctx, mcX + 178, ry + 4, isLegacy ? 64 : 38, 16, 5, isLegacy ? '#fef3c7' : '#dcfce7', isLegacy ? '#fcd34d' : '#86efac', 1);
        ctx.fillStyle = isLegacy ? '#92400e' : '#15803d';
        ctx.font = 'bold 9px Inter, system-ui, sans-serif';
        ctx.fillText(rw.tag, mcX + 185, ry + 15);
      }
      ctx.fillStyle = '#4338ca';
      ctx.font = 'bold 10.5px monospace';
      ctx.fillText(rw.code, mcX + 258, ry + 16);
      ctx.fillStyle = '#475569';
      ctx.font = '500 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(rw.room, mcX + 362, ry + 16);
      ctx.fillStyle = rw.cCol;
      ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(rw.cond, mcX + 496, ry + 16);

      drawButton(ctx, mcX + 668, ry + 2, 82, 23, 'Kartu Servis', '#f0fdfa', '#0f766e', '#99f6e4', 9);
      drawButton(ctx, mcX + 754, ry + 2, 48, 23, 'Salin', '#eef2ff', '#4338ca', '#c7d2fe', 9);
      drawButton(ctx, mcX + 806, ry + 2, 56, 23, 'Detail', '#f8fafc', '#334155', '#cbd5e1', 9);
      if (idx === 0) drawBadge(ctx, mcX + 706, ry - 4, '3');

      ctx.strokeStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(mcX, ry + 34);
      ctx.lineTo(mcX + mcW, ry + 34);
      ctx.stroke();
    });

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mcX + 1, tY + 190, mcW - 2, 40);
    ctx.fillStyle = '#475569';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Menampilkan 1–10 dari 36 aset (Di HP otomatis jadi Daftar Vertikal lengkap tanpa terpotong)', mcX + 14, tY + 214);
    drawButton(ctx, mcX + mcW - 208, tY + 198, 96, 24, 'Tampil: 10 ▾', '#ffffff', '#0f172a', '#cbd5e1', 10);
    drawButton(ctx, mcX + mcW - 104, tY + 198, 88, 24, 'Hal 1 / 4 ›', '#ffffff', '#4f46e5', '#c7d2fe', 10);
  } else if (sectionId === 'qr-tj121') {
    roundRect(ctx, mcX, bodyY, mcW, 474, 13, '#ffffff', '#cbd5e1', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px Inter, system-ui, sans-serif';
    ctx.fillText('Pindai QR Kamera & Cetak Massal Barcode QR (Tom & Jerry No. 121 / A4)', mcX + 18, bodyY + 26);

    roundRect(ctx, mcX + 18, bodyY + 42, 360, 416, 12, '#f8fafc', '#e2e8f0', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('1. Pilih Data Barcode', mcX + 34, bodyY + 66);
    drawButton(ctx, mcX + 34, bodyY + 78, 102, 28, 'Aset', '#0d9488', '#ffffff');
    drawButton(ctx, mcX + 142, bodyY + 78, 102, 28, 'Ruangan', '#ffffff', '#475569', '#cbd5e1');
    drawButton(ctx, mcX + 250, bodyY + 78, 110, 28, 'Keduanya', '#ffffff', '#475569', '#cbd5e1');

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('2. Format Kertas & Posisi Awal', mcX + 34, bodyY + 132);
    drawButton(ctx, mcX + 34, bodyY + 144, 158, 28, 'Tom & Jerry No. 121', '#f0fdfa', '#0f766e', '#0d9488', 10.5);
    drawButton(ctx, mcX + 200, bodyY + 144, 160, 28, 'Kertas A4', '#ffffff', '#475569', '#cbd5e1', 10.5);

    ctx.fillStyle = '#475569';
    ctx.font = '600 11px Inter, system-ui, sans-serif';
    ctx.fillText('Mulai dari Posisi Label ke: Slot 1 (Kiri Atas)', mcX + 34, bodyY + 194);
    ctx.fillText('☑ Cetak garis batas / potong label', mcX + 34, bodyY + 216);
    drawButton(ctx, mcX + 34, bodyY + 236, 326, 32, '📷 Buka Pemindai QR Kamera / Gambar', '#faf5ff', '#6b21a8', '#d8b4fe', 10.5);
    drawBadge(ctx, mcX + 34, bodyY + 46, '1');

    drawButton(ctx, mcX + 34, bodyY + 324, 326, 34, 'Unduh PDF Multi-Lembar', '#0d9488', '#ffffff');
    drawButton(ctx, mcX + 34, bodyY + 366, 326, 34, 'Unduh PNG (254 DPI)', '#ffffff', '#0f766e', '#0d9488');
    drawButton(ctx, mcX + 34, bodyY + 408, 326, 34, 'Cetak Lembar Langsung', '#0f172a', '#ffffff');
    drawBadge(ctx, mcX + 34, bodyY + 324, '3');

    const shX = mcX + 398;
    const shW = mcW - 416;
    roundRect(ctx, shX, bodyY + 42, shW, 416, 12, '#f1f5f9', '#cbd5e1', 1.1);
    roundRect(ctx, shX + 28, bodyY + 58, shW - 56, 384, 8, '#ffffff', '#94a3b8', 1);
    const lW = (shW - 104) / 2;
    const lH = 60;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 2; c++) {
        const lx = shX + 44 + c * (lW + 16);
        const ly = bodyY + 72 + r * (lH + 11);
        roundRect(ctx, lx, ly, lW, lH, 6, '#ffffff', '#94a3b8', 1);
        roundRect(ctx, lx + 8, ly + 8, 44, 44, 4, '#0f172a');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx + 13, ly + 13, 11, 11);
        ctx.fillRect(lx + 35, ly + 13, 11, 11);
        ctx.fillRect(lx + 13, ly + 35, 11, 11);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`INV-SKL-000${r * 2 + c + 1}`, lx + 60, ly + 22);
        ctx.fillStyle = '#475569';
        ctx.font = '500 9.5px Inter, system-ui, sans-serif';
        ctx.fillText(displaySchool, lx + 60, ly + 38);
      }
    }
    drawBadge(ctx, shX + 40, bodyY + 58, '2');
  } else if (sectionId === 'spreadsheet') {
    roundRect(ctx, mcX, bodyY, mcW, 474, 13, '#ffffff', '#cbd5e1', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px Inter, system-ui, sans-serif';
    ctx.fillText('Kelola Google Sheet & Interval Auto-Kirim Database', mcX + 18, bodyY + 24);

    // Custom Interval Card
    roundRect(ctx, mcX + 18, bodyY + 34, mcW - 36, 98, 10, '#ecfdf5', '#a7f3d0', 1.1);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText(`Interval Auto-Kirim Bebas Diatur — Aktif: ${syncLabel} (0 = Manual, maks. 7 hari)`, mcX + 32, bodyY + 54);
    roundRect(ctx, mcX + 32, bodyY + 64, 96, 26, 7, '#ffffff', '#6ee7b7', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText(String(syncMin), mcX + 44, bodyY + 81);
    drawButton(ctx, mcX + 134, bodyY + 64, 62, 26, 'Menit', '#059669', '#ffffff', undefined, 10);
    drawButton(ctx, mcX + 200, bodyY + 64, 58, 26, 'Jam', '#ffffff', '#065f46', '#6ee7b7', 10);
    drawButton(ctx, mcX + 264, bodyY + 64, 118, 26, 'Simpan Interval', '#0d9488', '#ffffff', undefined, 10);
    ['Manual (0)', '5 mnt', '15 mnt', '30 mnt', '1 jam', '6 jam', '24 jam'].forEach((p, idx) => {
      drawButton(ctx, mcX + 32 + idx * 96, bodyY + 97, 88, 24, p, '#ffffff', '#065f46', '#a7f3d0', 9.5);
    });
    drawBadge(ctx, mcX + 28, bodyY + 34, '1');

    // Link & Apps Script v2.2 Card + Hasil Cek Koneksi di Bawah Tombol
    roundRect(ctx, mcX + 18, bodyY + 140, mcW - 36, 198, 11, '#f0fdfa', '#99f6e4', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('1. Link Google Spreadsheet MAS.T3R & 2. URL Apps Script Web App v2.2', mcX + 34, bodyY + 160);
    roundRect(ctx, mcX + 34, bodyY + 168, mcW - 208, 26, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px monospace';
    ctx.fillText('https://docs.google.com/spreadsheets/d/.../edit', mcX + 44, bodyY + 185);
    drawButton(ctx, mcX + mcW - 164, bodyY + 168, 128, 26, 'Simpan Link', '#0d9488', '#ffffff', undefined, 10);

    roundRect(ctx, mcX + 34, bodyY + 201, mcW - 208, 26, 8, '#ffffff', '#c7d2fe', 1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px monospace';
    ctx.fillText('https://script.google.com/macros/s/.../exec  (Sync + Email/WA)', mcX + 44, bodyY + 218);
    drawButton(ctx, mcX + mcW - 164, bodyY + 201, 128, 26, 'Simpan URL Script', '#eef2ff', '#3730a3', '#c7d2fe', 10);

    drawButton(ctx, mcX + 34, bodyY + 236, 172, 30, 'Kirim ke Spreadsheet', '#0d9488', '#ffffff', undefined, 10);
    drawButton(ctx, mcX + 214, bodyY + 236, 184, 30, 'Tarik dari Spreadsheet', '#eef2ff', '#3730a3', '#c7d2fe', 10);
    drawButton(ctx, mcX + 406, bodyY + 236, 124, 30, 'Cek Koneksi', '#ffffff', '#0f766e', '#99f6e4', 10);
    drawButton(ctx, mcX + mcW - 164, bodyY + 236, 128, 30, 'Putus Koneksi', '#ffffff', '#be123c', '#fecdd3', 10);

    roundRect(ctx, mcX + 34, bodyY + 275, mcW - 70, 50, 8, '#ecfdf5', '#6ee7b7', 1);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('✓ Koneksi Apps Script ke "MAS.T3R" aktif! Ditemukan 142 aset, 18 ruangan, 6 pengguna.', mcX + 46, bodyY + 296);
    ctx.fillStyle = '#047857';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Hasil Cek Koneksi tampil tepat di bawah tombol · Diperiksa pukul 09:15:10', mcX + 46, bodyY + 314);
    drawBadge(ctx, mcX + 28, bodyY + 140, '2');

    // Excel 5-Tab Card
    roundRect(ctx, mcX + 18, bodyY + 346, mcW - 36, 118, 11, '#ecfdf5', '#a7f3d0', 1.2);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('Unduh File & Template Excel Database MAS.T3R (.xlsx) — Skema 5-Tab Terbaru', mcX + 34, bodyY + 368);
    ctx.fillStyle = '#334155';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('• Kolom No. WhatsApp berformat Teks (@) menjaga angka 0 di depan · Apps Script v2.2 otomatis menamai sheet MAS.T3R.', mcX + 34, bodyY + 390);
    drawButton(ctx, mcX + 34, bodyY + 410, 224, 34, 'Unduh File Excel Database (.xlsx)', '#059669', '#ffffff', undefined, 10.5);
    drawButton(ctx, mcX + 268, bodyY + 410, 188, 34, 'Unduh Template 5-Tab', '#ffffff', '#065f46', '#6ee7b7', 10.5);
    drawBadge(ctx, mcX + 28, bodyY + 346, '3');
  } else if (sectionId === 'pengaturan') {
    roundRect(ctx, mcX, bodyY, mcW, 136, 12, '#fff1f2', '#fecdd3', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.fillText('Pengaturan Umum (Ringkas — Tanpa Card Kelola Google Sheet)', mcX + 16, bodyY + 24);
    roundRect(ctx, mcX + 16, bodyY + 38, 190, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(`Nama App: ${brandName}`, mcX + 26, bodyY + 57);
    roundRect(ctx, mcX + 216, bodyY + 38, 234, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillText(displaySchool, mcX + 228, bodyY + 57);
    roundRect(ctx, mcX + 460, bodyY + 38, 174, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillText('Pengingat Servis: 14 Hari', mcX + 470, bodyY + 57);
    drawButton(ctx, mcX + 644, bodyY + 38, 114, 30, 'Tema Terang', '#ffffff', '#0d9488', '#5eead4', 10);
    drawButton(ctx, mcX + 766, bodyY + 38, 114, 30, 'Tema Gelap', '#0f172a', '#f8fafc', '#334155', 10);
    drawButton(ctx, mcX + 16, bodyY + 84, 224, 32, 'Aktifkan Notifikasi Perangkat', '#ffffff', '#be123c', '#fda4af', 10);
    drawButton(ctx, mcX + 250, bodyY + 84, 224, 32, '🔔 Uji Pengingat Jadwal Servis', '#fff1f2', '#be123c', '#fda4af', 10);
    drawButton(ctx, mcX + mcW - 194, bodyY + 84, 178, 32, 'Simpan Identitas & Tema', '#e11d48', '#ffffff', undefined, 10);
    drawBadge(ctx, mcX + 16, bodyY + 12, '1');

    const halfW = (mcW - 14) / 2;
    roundRect(ctx, mcX, bodyY + 148, halfW, 172, 12, '#f8fafc', '#cbd5e1', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.fillText('Logo Aplikasi (Khusus Setelah Login)', mcX + 16, bodyY + 172);
    roundRect(ctx, mcX + 16, bodyY + 186, 62, 62, 10, '#ffffff', '#cbd5e1', 1);
    if (logoImg) {
      ctx.drawImage(logoImg, mcX + 24, bodyY + 194, 46, 46);
    }
    ctx.fillStyle = '#475569';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Logo ini tampil di sidebar & header laporan.', mcX + 92, bodyY + 206);
    ctx.fillText('Halaman Login tetap memakai logo permanen MAS.T3R.', mcX + 92, bodyY + 224);
    drawButton(ctx, mcX + 92, bodyY + 240, 148, 30, 'Unggah Logo Baru', '#ffffff', '#0f766e', '#99f6e4', 10);
    drawButton(ctx, mcX + 248, bodyY + 240, 144, 30, 'Gunakan Bawaan', '#f1f5f9', '#475569', '#cbd5e1', 10);
    drawBadge(ctx, mcX + 16, bodyY + 148, '2');

    const rX = mcX + halfW + 14;
    roundRect(ctx, rX, bodyY + 148, halfW, 172, 12, '#f0fdfa', '#99f6e4', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.fillText('Default Kode Aset & Kode Ruangan', rX + 16, bodyY + 172);

    roundRect(ctx, rX + 16, bodyY + 184, halfW - 32, 54, 9, '#ffffff', '#99f6e4', 1);
    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Prefix Aset: INV-SKL  →  INV-SKL-0037', rX + 26, bodyY + 204);
    drawButton(ctx, rX + 16, bodyY + 212, halfW - 32, 24, 'Sesuaikan Kode Aset (Deteksi Tertinggi)', '#f0fdfa', '#0f766e', '#5eead4', 9.5);

    roundRect(ctx, rX + 16, bodyY + 248, halfW - 32, 54, 9, '#ffffff', '#99f6e4', 1);
    ctx.fillStyle = '#0f766e';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Prefix Ruangan: R  →  R-0019 (Sinkron)', rX + 26, bodyY + 268);
    drawButton(ctx, rX + 26, bodyY + 276, 194, 22, 'Reset Nomor Ruangan ke 0000', '#fff1f2', '#be123c', '#fda4af', 9.5);

    roundRect(ctx, mcX, bodyY + 332, mcW, 138, 12, '#fffbeb', '#fde68a', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13.5px Inter, system-ui, sans-serif';
    ctx.fillText('Kelola Kategori Aset & Ruangan (Google Sheet ada di Sub-Menu Kelola Database)', mcX + 16, bodyY + 358);
    ['Elektronik & TI', 'Furnitur', 'Alat Laboratorium', 'Ruang Kelas', 'Perpustakaan'].forEach((t, i) => {
      drawButton(ctx, mcX + 16 + i * 164, bodyY + 378, 152, 30, t, '#ffffff', '#92400e', '#fcd34d', 10);
    });
    ctx.fillStyle = '#475569';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(
      'Sub-menu Pengaturan di sidebar: Pengaturan Umum, Pejabat & TTD, Kelola Database, Backup & Restore, Pengguna & Role.',
      mcX + 16,
      bodyY + 438
    );
    drawBadge(ctx, mcX + 16, bodyY + 332, '3');
  } else if (sectionId === 'akun-sync') {
    roundRect(ctx, mcX, bodyY, mcW, 474, 13, '#ffffff', '#f5d0fe', 1.2);
    roundRect(ctx, mcX, bodyY, mcW, 124, 13, '#fdf4ff', '#f5d0fe', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Manajemen Pengguna, Nomor WhatsApp & RBAC Reset Password', mcX + 16, bodyY + 26);
    drawButton(ctx, mcX + mcW - 208, bodyY + 9, 192, 28, 'Kirim Pengguna ke Sheets', '#0d9488', '#ffffff', undefined, 10);

    const roleCards = [
      { title: 'Admin', desc: 'Kelola Akun + WA + Reset Pass', bg: '#ffe4e6', fg: '#be123c' },
      { title: 'Wakasek Sarpras (WKS)', desc: 'Reset Password Pengguna + TTD', bg: '#ede9fe', fg: '#6d28d9' },
      { title: 'Petugas Sarpras', desc: 'Input Aset/Servis (Pass Sendiri)', bg: '#e0e7ff', fg: '#3730a3' },
      { title: 'Kepala Sekolah', desc: 'Pantau & Laporan (Pass Sendiri)', bg: '#d1fae5', fg: '#047857' },
    ];
    const rcW = (mcW - 56) / 4;
    roleCards.forEach((rc, i) => {
      const rx = mcX + 16 + i * (rcW + 8);
      roundRect(ctx, rx, bodyY + 44, rcW, 68, 9, '#ffffff', '#e2e8f0', 1);
      roundRect(ctx, rx + 8, bodyY + 52, rcW - 16, 20, 5, rc.bg);
      ctx.fillStyle = rc.fg;
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.fillText(rc.title, rx + 14, bodyY + 66);
      ctx.fillStyle = '#475569';
      ctx.font = '500 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(rc.desc, rx + 8, bodyY + 95);
    });
    drawBadge(ctx, mcX + 18, bodyY + 44, '1');

    roundRect(ctx, mcX + 16, bodyY + 136, mcW - 32, 184, 11, '#f8fafc', '#cbd5e1', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Tambah / Edit Akun (+ Cek Penulisan Password & No. WA Angka 0 Terjaga) — 9 Kolom', mcX + 32, bodyY + 158);
    roundRect(ctx, mcX + 32, bodyY + 170, 194, 32, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('sarpras@sekolah.sch.id', mcX + 42, bodyY + 190);
    roundRect(ctx, mcX + 234, bodyY + 170, 152, 32, 8, '#ffffff', '#6ee7b7', 1);
    ctx.fillStyle = '#065f46';
    ctx.fillText('WA: 081234567890', mcX + 244, bodyY + 190);
    roundRect(ctx, mcX + 394, bodyY + 170, 174, 32, 8, '#ffffff', '#a21caf', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Petugas Sarpras ▾', mcX + 404, bodyY + 190);
    drawButton(ctx, mcX + 576, bodyY + 170, 148, 32, '+ Simpan Pengguna', '#a21caf', '#ffffff', undefined, 10.5);
    drawButton(ctx, mcX + 732, bodyY + 170, 134, 32, 'Edit Nama/Email/WA', '#eef2ff', '#3730a3', '#c7d2fe', 10);

    roundRect(ctx, mcX + 32, bodyY + 214, mcW - 64, 32, 8, '#ecfdf5', '#6ee7b7', 1);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('✓ Minimal 6 karakter   ·   ✓ Penulisan password cocok   ·   ✓ Kolom WA disimpan Teks (@) menjaga angka 0', mcX + 46, bodyY + 234);

    roundRect(ctx, mcX + 32, bodyY + 256, mcW - 64, 48, 8, '#ffffff', '#e2e8f0', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Petugas Sarpras  ·  sarpras@sekolah.sch.id  ·  WA: 081234567890', mcX + 46, bodyY + 276);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Status: Aktif · Klik badge WA untuk membuka chat langsung via wa.me', mcX + 46, bodyY + 294);
    drawButton(ctx, mcX + mcW - 266, bodyY + 267, 108, 25, 'Reset Password', '#fffbeb', '#b45309', '#fcd34d', 9.5);
    drawButton(ctx, mcX + mcW - 150, bodyY + 267, 98, 25, 'Edit Akun', '#eef2ff', '#3730a3', '#c7d2fe', 9.5);
    drawBadge(ctx, mcX + 26, bodyY + 136, '2');

    roundRect(ctx, mcX + 16, bodyY + 332, mcW - 32, 128, 11, '#f0fdfa', '#99f6e4', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12.5px Inter, system-ui, sans-serif';
    ctx.fillText('Menu Ikon Pengguna: Edit Profil, Nomor WhatsApp (Buka Chat) & Ubah Password', mcX + 32, bodyY + 356);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Klik ikon Pengguna di pojok kanan atas untuk mengedit Nama, Email & Nomor WhatsApp pribadi.', mcX + 32, bodyY + 380);
    ctx.fillText('• Identitas Email & Nomor WA profil dipakai sebagai pengirim saat mengirim laporan via Apps Script.', mcX + 32, bodyY + 400);
    drawButton(ctx, mcX + 32, bodyY + 414, 152, 28, 'Edit Profil & WA', '#0d9488', '#ffffff', undefined, 10);
    drawButton(ctx, mcX + 194, bodyY + 414, 138, 28, 'Buka Chat WA ↗', '#ecfdf5', '#065f46', '#6ee7b7', 10);
    drawButton(ctx, mcX + 342, bodyY + 414, 174, 28, 'Ubah Password Pribadi', '#ffffff', '#0f766e', '#99f6e4', 10);
    drawButton(ctx, mcX + 526, bodyY + 414, 136, 28, 'Keluar Aplikasi', '#fff1f2', '#be123c', '#fecdd3', 10);
    drawBadge(ctx, mcX + 26, bodyY + 332, '3');
  } else if (sectionId === 'backup') {
    roundRect(ctx, mcX, bodyY, mcW, 156, 13, '#f0f9ff', '#bae6fd', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15.5px Inter, system-ui, sans-serif';
    ctx.fillText('Backup & Restore Data Inventaris (.json & Pulihkan Excel 5-Tab .xlsx)', mcX + 16, bodyY + 28);
    drawButton(ctx, mcX + mcW - 234, bodyY + 10, 218, 30, 'Sinkron Google Drive / Sheets', '#ffffff', '#0369a1', '#bae6fd', 10);

    const stats = [
      { label: 'Ruangan', val: '18', bg: '#fffbeb', bd: '#fde68a' },
      { label: 'Aset', val: '142', bg: '#eef2ff', bd: '#c7d2fe' },
      { label: 'Log Servis', val: '29', bg: '#f5f3ff', bd: '#ddd6fe' },
      { label: 'Estimasi File', val: '1.2 MB', bg: '#ecfdf5', bd: '#a7f3d0' },
    ];
    const sw = (mcW - 68) / 4;
    stats.forEach((s, i) => {
      const sx = mcX + 16 + i * (sw + 12);
      roundRect(ctx, sx, bodyY + 50, sw, 82, 10, s.bg, s.bd, 1.1);
      ctx.fillStyle = '#475569';
      ctx.font = '600 11.5px Inter, system-ui, sans-serif';
      ctx.fillText(s.label, sx + 14, bodyY + 74);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 19px Inter, system-ui, sans-serif';
      ctx.fillText(s.val, sx + 14, bodyY + 106);
    });
    drawBadge(ctx, mcX + 18, bodyY + 48, '1');

    const cW = (mcW - 16) / 2;
    roundRect(ctx, mcX, bodyY + 170, cW, 298, 13, '#f0f9ff', '#bae6fd', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.fillText('1. Buat Backup Data Lengkap (.json)', mcX + 18, bodyY + 204);
    ctx.fillStyle = '#475569';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText('• Backup .json: ruangan, aset, foto penuh, TTD & akun (+WA)', mcX + 18, bodyY + 236);
    ctx.fillText('• Ekspor Excel 5-Tab tersedia di Pengaturan → Kelola Database', mcX + 18, bodyY + 258);
    drawButton(ctx, mcX + 18, bodyY + 372, cW - 36, 40, 'Unduh Backup JSON Lengkap (.json)', '#0284c7', '#ffffff', undefined, 11);
    drawBadge(ctx, mcX + 18, bodyY + 170, '2');

    const rX = mcX + cW + 16;
    roundRect(ctx, rX, bodyY + 170, cW, 298, 13, '#ffffff', '#cbd5e1', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.fillText('2. Restore / Pulihkan Data (.json / .xlsx)', rX + 18, bodyY + 204);
    roundRect(ctx, rX + 18, bodyY + 232, cW - 36, 120, 11, '#fffbeb', '#f59e0b', 1.2);
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Pilih File Backup (.json) atau Excel 5-Tab (.xlsx)', rX + 54, bodyY + 294);
    ctx.fillStyle = '#475569';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText('Pilih Mode: Timpa Semua Data atau Gabung (Merge)', rX + 18, bodyY + 398);
    drawBadge(ctx, rX + 18, bodyY + 170, '3');
  } else if (sectionId === 'laporan') {
    roundRect(ctx, mcX, bodyY, mcW, 476, 13, '#ffffff', '#ddd6fe', 1.2);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mcX + 1, bodyY + 1, mcW - 2, 82, [12, 12, 0, 0]);
    ctx.fillStyle = '#f5f3ff';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Ekspor Laporan Otomatis & Kirim Email / WhatsApp (Apps Script)', mcX + 16, bodyY + 22);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText(
      'Kolom Nama Barang & Merek terpisah · Cetak Normal / Buat 1 Lembar · Kirim PDF ke Email / WhatsApp tujuan.',
      mcX + 16,
      bodyY + 39
    );
    drawButton(ctx, mcX + 16, bodyY + 47, 196, 28, 'Cetak Rekap Per Ruangan (PDF)', '#0d9488', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 218, bodyY + 47, 158, 28, 'Cetak Barcode (T&J 121)', '#ffffff', '#6d28d9', '#ddd6fe', 9.5);
    drawButton(ctx, mcX + 382, bodyY + 47, 134, 28, 'Kirim Email / WA', '#059669', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 522, bodyY + 47, 166, 28, 'Atur Nama & TTD Pejabat', '#7c3aed', '#ffffff', undefined, 9.5);
    drawBadge(ctx, mcX + 16, bodyY + 47, '1');

    const modes = [
      'Laporan Per Ruangan',
      'Cetak Rekap Per Ruangan',
      'Laporan Per Kategori Aset',
      'Laporan Per Tanggal Input',
      'Laporan Semua Aset',
      'Laporan Perawatan Rutin',
    ];
    modes.forEach((m, i) => {
      const mx = mcX + 16 + (i % 3) * 296;
      const my = bodyY + 89 + Math.floor(i / 3) * 29;
      drawButton(
        ctx,
        mx,
        my,
        282,
        25,
        m,
        i === 0 ? '#f5f3ff' : '#ffffff',
        i === 0 ? '#6d28d9' : '#334155',
        i === 0 ? '#7c3aed' : '#cbd5e1',
        10
      );
    });

    roundRect(ctx, mcX + 16, bodyY + 152, mcW - 32, 64, 9, '#f8fafc', '#e2e8f0', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Pilih Kolom Laporan (Nama Barang & Merek Terpisah):', mcX + 28, bodyY + 170);
    drawButton(ctx, mcX + mcW - 330, bodyY + 158, 100, 22, 'Ringkas Portrait', '#ffffff', '#334155', '#cbd5e1', 9.5);
    drawButton(ctx, mcX + mcW - 222, bodyY + 158, 72, 22, 'Standar', '#ffffff', '#334155', '#cbd5e1', 9.5);
    drawButton(ctx, mcX + mcW - 142, bodyY + 158, 94, 22, 'Semua Kolom', '#ffffff', '#334155', '#cbd5e1', 9.5);

    ['No', 'Kode', 'Nama Barang', 'Merek / Tipe', 'Jumlah', 'Kondisi', 'Total Nilai'].forEach((col, i) => {
      drawButton(ctx, mcX + 28 + i * 120, bodyY + 186, 112, 23, col, '#7c3aed', '#ffffff', undefined, 9.5);
    });
    drawBadge(ctx, mcX + 24, bodyY + 150, '2');

    roundRect(ctx, mcX + 16, bodyY + 223, 444, 38, 9, '#f5f3ff', '#ddd6fe', 1);
    ctx.fillStyle = '#5b21b6';
    ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('FORMAT PDF:', mcX + 26, bodyY + 246);
    drawButton(ctx, mcX + 100, bodyY + 229, 138, 26, 'Cetak Normal (Multi)', '#ffffff', '#334155', '#cbd5e1', 9.5);
    drawButton(ctx, mcX + 244, bodyY + 229, 206, 26, 'Buat 1 Lembar (Siap Bingkai)', '#7c3aed', '#ffffff', undefined, 9.5);

    drawButton(ctx, mcX + 470, bodyY + 225, 136, 34, 'Unduh PDF (1 Lbr)', '#7c3aed', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 612, bodyY + 225, 128, 34, 'Unduh Excel (.xlsx)', '#ecfdf5', '#065f46', '#059669', 9.5);
    drawButton(ctx, mcX + 746, bodyY + 225, 68, 34, 'Email', '#0d9488', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 820, bodyY + 225, 62, 34, 'WA', '#16a34a', '#ffffff', undefined, 9.5);

    roundRect(ctx, mcX + 16, bodyY + 268, mcW - 32, 198, 11, '#ffffff', '#cbd5e1', 1.1);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mcX + 17, bodyY + 269, mcW - 34, 30);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Pratinjau Laporan — Lab Komputer 1', mcX + 30, bodyY + 288);
    drawButton(ctx, mcX + 358, bodyY + 273, 96, 21, 'Total: 28 unit', '#f1f5f9', '#334155', '#cbd5e1', 9);
    drawButton(ctx, mcX + 462, bodyY + 273, 84, 21, 'Baik: 26', '#ecfdf5', '#065f46', '#a7f3d0', 9);
    drawButton(ctx, mcX + 554, bodyY + 273, 106, 21, 'Perhatian: 2', '#fffbeb', '#92400e', '#fde68a', 9);
    drawButton(ctx, mcX + 668, bodyY + 273, 174, 21, 'Nilai: Rp 142.500.000', '#eef2ff', '#3730a3', '#c7d2fe', 9);
    drawBadge(ctx, mcX + 26, bodyY + 266, '3');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(mcX + 17, bodyY + 299, mcW - 34, 22);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('No', mcX + 32, bodyY + 313);
    ctx.fillText('Kode Aset', mcX + 64, bodyY + 313);
    ctx.fillText('Nama Barang', mcX + 180, bodyY + 313);
    ctx.fillText('Merek / Tipe', mcX + 356, bodyY + 313);
    ctx.fillText('Jumlah', mcX + 480, bodyY + 313);
    ctx.fillText('Kondisi', mcX + 554, bodyY + 313);
    ctx.fillText('Total Nilai', mcX + 704, bodyY + 313);

    const repRows = [
      { no: '1', code: 'INV-SKL-0002', name: 'Komputer All-in-One', brand: 'Lenovo ThinkCentre', qty: '24 unit', cond: 'Baik', val: 'Rp 120.000.000' },
      { no: '2', code: 'INV-SKL-0008', name: 'Switch Gigabit 24P', brand: 'TP-Link TL-SG1024', qty: '2 unit', cond: 'Baik', val: 'Rp 8.500.000' },
      { no: '3', code: 'INV-SKL-0011', name: 'AC Split 2 PK', brand: 'Daikin Inverter', qty: '2 unit', cond: 'Perlu Perawatan', val: 'Aset Lama (Rp 0)' },
    ];
    repRows.forEach((rw, idx) => {
      const ry = bodyY + 327 + idx * 32;
      ctx.fillStyle = '#475569';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillText(rw.no, mcX + 32, ry + 14);
      ctx.fillStyle = '#4338ca';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(rw.code, mcX + 64, ry + 14);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(rw.name, mcX + 180, ry + 14);
      ctx.fillStyle = '#475569';
      ctx.font = '500 10px Inter, system-ui, sans-serif';
      ctx.fillText(rw.brand, mcX + 356, ry + 14);
      ctx.fillStyle = '#334155';
      ctx.font = '500 10px Inter, system-ui, sans-serif';
      ctx.fillText(rw.qty, mcX + 480, ry + 14);
      ctx.fillStyle = rw.cond === 'Baik' ? '#059669' : '#d97706';
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.fillText(rw.cond, mcX + 554, ry + 14);
      ctx.fillStyle = rw.val.includes('Aset Lama') ? '#92400e' : '#0f172a';
      ctx.fillText(rw.val, mcX + 704, ry + 14);
    });

    ctx.fillStyle = '#eef2ff';
    ctx.fillRect(mcX + 17, bodyY + 428, mcW - 34, 37);
    ctx.fillStyle = '#1e1b4b';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('TOTAL KESELURUHAN (Siap Bingkai 1 Lembar A4 + 3 TTD Pejabat)', mcX + 32, bodyY + 450);
    ctx.fillText('28 unit', mcX + 480, bodyY + 450);
    ctx.fillStyle = '#4338ca';
    ctx.fillText('Rp 128.500.000', mcX + 704, bodyY + 450);
  }

  return canvas.toDataURL('image/png');
}

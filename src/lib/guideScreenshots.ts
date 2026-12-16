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
    title: 'Tangkapan Layar: Login (/mast3r/ & Port 8520), Short Link (s.id) & Konfirmasi Keluar HP',
    caption:
      'Layar Login berjalan di http://tarakanita.ddns.net/mast3r/ maupun server lokal port 8520, menampilkan ikon resmi MAS.T3R di atas tab Masuk & Daftar Akun (+ No. WA angka 0 terjaga) untuk seluruh 4 role. Tab Link Sheet mendukung short link (s.id/..., bit.ly/...) & otomatis menutup saat terhubung.',
    callouts: [
      '[1] Panel Kiri: Status Koneksi Database & WA Gateway HTTPS + Tombol Buka Ulang Pengaturan',
      '[2] Panel Kanan: Ikon Baru MAS.T3R & Tab Link Sheet (Short Link s.id/bit.ly) Auto-Hide Saat Aktif',
      '[3] Pengaturan Link Sheet, WA Gateway HTTPS & Konfirmasi Keluar Aplikasi saat Tekan Kembali di HP',
    ],
  },
  beranda: {
    title: 'Tangkapan Layar: Beranda Ringkas (Banner & Grafik Diminimize), Navigasi 5-Tombol & Semua Role',
    caption:
      'Banner atas otomatis diminimize menjadi bilah ringkas agar KPI langsung terlihat (bisa dibuka via "Tampilkan Banner"), dan seluruh grafik dapat diminimize per kartu maupun serentak via "Minimize Semua Grafik". Buku Panduan & Tentang Aplikasi tersedia untuk semua 4 role.',
    callouts: [
      '[1] Sidebar: Logo Seimbang Teks + Kartu Sinkronisasi Sheet + Menu Sesuai Role (Panduan untuk Semua Role)',
      '[2] Banner Atas Ringkas (Minimize Default) + Tombol Tampilkan/Minimize Banner & 4 Kartu KPI Utama',
      '[3] Grafik Kesehatan & Sebaran Nilai (Bisa Diminimize Serentak) + Navigasi Bawah 5-Tombol HP',
    ],
  },
  lokasi: {
    title: 'Tangkapan Layar: Lokasi, Edit Massal Checklist Bulanan (28–31 Hari) & Auto-Prefix',
    caption:
      'Seluruh aksi ruangan diringkas dalam 1 tombol Action ▾ (44px di HP). Melalui Edit Massal, Anda dapat langsung mencetak Form Checklist Kebersihan A4 untuk ruangan terpilih maupun semua ruangan sekaligus dengan pemilih Bulan agar kolom tanggal otomatis 28/29/30/31 hari serta Impor Excel auto-prefix konflik.',
    callouts: [
      '[1] Bilah Cari + Pindai QR, Checklist Kebersihan Bulanan (28–31 Hari) & Edit Massal',
      '[2] 1 Tombol "Action ▾" + Bilah Edit Massal: Cetak Checklist Terpilih / Semua Ruangan',
      '[3] Penanda "Baru", Impor Excel Auto-Prefix Konflik & 11 Template Jenis Ruang Otomatis',
    ],
  },
  aset: {
    title: 'Tangkapan Layar: Daftar Aset, Kolom Kode Yayasan, Edit Massal & Ekspor/Impor Excel',
    caption:
      'Menu Aset mendukung input manual & edit massal "Kode Yayasan (Opsional)" di samping Kode Aset otomatis, Filter Kategori Ruangan, Auto-Kompres foto kamera HP (25 MB -> maks. 5 MB), "Catat Servis", Kartu Servis Massal, serta Ekspor/Impor Excel Referensi_Input.',
    callouts: [
      '[1] Header: Edit Massal (+ Kode Yayasan & Kategori Baru), Barcode 121, Kartu Servis, Ekspor Excel & Tambah Aset',
      '[2] Filter Berlapis: Kategori Ruangan, Ruangan, Kategori Aset, Filter Lanjutan Lipat, Kondisi & Servis',
      '[3] Tabel Kolom Kode Aset + Kode Yayasan Terurut, 1 Tombol "Action ▾" & Impor Auto-Prefix',
    ],
  },
  'qr-tj121': {
    title: 'Tangkapan Layar: Pindai QR (Kode Aset/Yayasan) & Stiker T&J No. 121 + Kode Yayasan',
    caption:
      'Pemindai QR (kamera/galeri) mencocokkan Kode Aset maupun Kode Yayasan secara otomatis, serta pencetakan stiker Tom & Jerry No. 121 / A4 mendukung opsi "Tampilkan Kode Yayasan" dengan hasil PDF/PNG stabil di HP maupun desktop.',
    callouts: [
      '[1] Pilih Data Barcode, Format (T&J 121 / A4), Opsi Tampilkan Kode Yayasan & Pindai QR',
      '[2] Pratinjau Grid 10 Stiker Tom & Jerry No. 121 (Kode Aset + YYS) dengan Slot Awal 1–10',
      '[3] Unduh PDF Multi-Lembar Anti-Tumpuk & PNG 254 DPI (Stabil HP/Desktop) & Cetak',
    ],
  },
  spreadsheet: {
    title: 'Tangkapan Layar: Kelola Database (Short Link s.id), Foto Drive & Apps Script v3.5',
    caption:
      'Kelola Database full layar mendukung short link (s.id/..., bit.ly/...) untuk Spreadsheet & Apps Script v3.5, interval auto-kirim bebas, 6 tab inti (Aset 23 kolom incl. Kode Yayasan & Log_Aktivitas 10 kolom) + 2 tab rekap, Foto Drive Foto_Aset, & Excel 6-Tab/8-Tab.',
    callouts: [
      '[1] Pengaturan Interval Auto-Kirim Bebas (Menit / Jam / 0 = Manual)',
      '[2] Link Spreadsheet & Apps Script v3.5 (Short Link s.id/bit.ly) + Foto Drive Terpadu',
      '[3] Unduh Excel Kosongan 6-Tab & Excel Database 8-Tab (Aset 23 Kolom incl. Kode Yayasan)',
    ],
  },
  pengaturan: {
    title: 'Tangkapan Layar: Pengaturan Umum Responsif, Tema Biru Tarakanita & Upload TTD',
    caption:
      'Dropdown Pengaturan dengan tata letak full 1 layar & responsif hingga layar ponsel 375px, warna dasar Biru ciri khas Tarakanita (#00529B) di Tema Terang maupun Tema Gelap, serta Upload Barcode TTD (PNG/JPG) atau QR otomatis.',
    callouts: [
      '[1] Pengaturan Umum Ringkas, Identitas Sekolah, Tema Gelap & Notifikasi Push PWA',
      '[2] Logo Kustom (Setelah Login) & Prefix Kode Responsif 375px (Deteksi Nomor Tertinggi)',
      '[3] Pejabat & TTD Laporan: Mode Barcode TTD Bisa Upload Gambar PNG/JPG atau QR Otomatis',
    ],
  },
  'akun-sync': {
    title: 'Tangkapan Layar: Pengguna, Dialog Laci Bawah HP, Hapus 1-Klik & Konfirmasi Keluar Akun',
    caption:
      'Tambah/Edit akun dan Reset Password tampil nyaman sebagai dialog laci bawah (bottom-sheet) 44px di HP dengan Cek Password & WA 08 terjaga. Hapus akun selesai 1 klik, sementara tombol Keluar Akun di handphone menampilkan dialog konfirmasi agar tidak keluar tidak sengaja.',
    callouts: [
      '[1] 4 Peran RBAC & Sinkron 9 Kolom Pengguna Spreadsheet/AppSheet (WA Format Teks)',
      '[2] Modal Laci Bawah HP (44px) + Cek Password + Hapus Akun Langsung 1-Klik',
      '[3] Menu Ikon Pengguna: Edit Profil, WA, Ubah Password & Keluar Akun (Konfirmasi di HP)',
    ],
  },
  backup: {
    title: 'Tangkapan Layar: Backup & Restore (.json / Excel 6-Tab) & Riwayat Aktivitas',
    caption:
      'Menampilkan 5 kartu statistik data langsung termasuk Log_Aktivitas, status foto aset ("Siap dikirim X foto · N di Drive"), riwayat waktu backup antar sesi, Restore .json/.xlsx, serta panel Riwayat Aktivitas Aplikasi yang dapat dicari dan difilter.',
    callouts: [
      '[1] Statistik 5 Kartu (Ruangan, Aset, Log Servis, Pengguna, Log_Aktivitas) & Antrean Foto',
      '[2] Buat Backup JSON Lengkap (Termasuk Foto Asli, TTD & Seluruh Log_Aktivitas)',
      '[3] Restore (.json / .xlsx 6-Tab) Timpa/Gabung + Pencarian Riwayat Aktivitas Aplikasi',
    ],
  },
  'detail-servis': {
    title: 'Tangkapan Layar: Detail Aset (+ Kode Yayasan), Kamera HP, Drive & Kartu Servis',
    caption:
      'Jendela Detail Aset menampilkan Kode Aset maupun Kode Yayasan, menerima jepretan kamera HP langsung (mentah s.d. 25 MB -> maks. 5 MB) ke Google Drive Foto_Aset, riwayat servis lengkap, serta cetak Kartu Servis PDF A4.',
    callouts: [
      '[1] Detail Aset (Kode Aset & Kode Yayasan), Auto-Kompres Foto Kamera & Kirim Drive Foto_Aset',
      '[2] Form Catat Perawatan: Tanggal, Jenis (Rutin/Perbaikan/Inspeksi), Teknisi & Biaya (Rp)',
      '[3] Riwayat Log Servis Kronologis & Tombol Cetak Kartu Servis PDF A4 Siap Tempel',
    ],
  },
  'pejabat-ttd': {
    title: 'Tangkapan Layar: Pejabat Penandatangan Laporan, Upload Barcode TTD & Mode QR Otomatis',
    caption:
      'Pengaturan 3 Pejabat Resmi Laporan (Kepala Sekolah, Wakasek Sarpras, dan Admin Inventaris) lengkap dengan NIP/NIK, Kota Penandatanganan, serta pilihan TTD Basah, Upload Gambar TTD, atau Barcode QR TTD (otomatis/kustom).',
    callouts: [
      '[1] Identitas 3 Pejabat Resmi (Kepala Sekolah, Wakasek Sarpras & Admin) + NIP/NIK',
      '[2] 3 Mode Tanda Tangan: Kolom Kosong (TTD Basah), Upload Gambar TTD, & Barcode QR TTD',
      '[3] Upload Barcode TTD Pribadi/Instansi (PNG/JPG) atau Pakai QR Verifikasi Otomatis MAS.T3R',
    ],
  },
  laporan: {
    title: 'Tangkapan Layar: 11 Mode Laporan A4 PDF (+ Kode Yayasan), Pratinjau PDF, Checklist & WA',
    caption:
      'Menampilkan 11 Mode Laporan Terpadu (termasuk Rekap Kategori & Stock Opname Audit), opsi kolom Kode Yayasan, Pratinjau PDF A4, Checklist Kebersihan Bulanan (28–31 hari), Simpan Rekap_Laporan via Apps Script v3.5 / OAuth, & WA HTTPS.',
    callouts: [
      '[1] Tombol Aksi Rata Kanan (Kartu Servis, Rekap Ruang, Barcode 121, Checklist) + 11 Mode Laporan',
      '[2] Pilih Kolom (incl. Kd. Yayasan), Pratinjau PDF, Excel Rapi & Simpan Rekap_Laporan (v3.5)',
      '[3] Pratinjau Tabel Laporan (Kode Aset + Kd. Yayasan) & Link Buka Tab Rekap_Laporan (#gid)',
    ],
  },
  aktivitas: {
    title: 'Tangkapan Layar: Rekam Jejak Aktivitas (Log_Aktivitas) & Sinkron Dua Arah Spreadsheet',
    caption:
      'Seluruh aktivitas operasional pengguna terekam otomatis ke IndexedDB lokal (v3), dapat dicari, disaring, dan dibersihkan di menu Backup & Restore, serta tersinkron dua arah ke tab Log_Aktivitas (10 kolom) di Google Spreadsheet via Apps Script v3.5 maupun Excel 6-Tab.',
    callouts: [
      '[1] Pencatatan Otomatis: Login, Aset, Ruangan, Checklist, Perawatan, Laporan, Pengaturan & Backup',
      '[2] Filter Kategori & Pencarian Cepat Riwayat Aktivitas di Menu Backup & Restore',
      '[3] Sinkronisasi 2 Arah Tab Log_Aktivitas (10 Kolom, 2.500 Baris) Apps Script v3.5 & Excel',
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
  { id: 'beranda', label: 'Beranda', accent: '#00529B', bgActive: '#eff6ff' },
  { id: 'aset', label: 'Aset', accent: '#4f46e5', bgActive: '#eef2ff' },
  { id: 'lokasi', label: 'Lokasi', accent: '#d97706', bgActive: '#fffbeb' },
  { id: 'laporan', label: 'Laporan', accent: '#7c3aed', bgActive: '#f5f3ff' },
  { id: 'pengaturan', label: 'Pengaturan ▾', accent: '#e11d48', bgActive: '#fff1f2' },
  { id: 'signatures', label: 'Pejabat & TTD', accent: '#9333ea', bgActive: '#faf5ff', indent: true },
  { id: 'spreadsheet', label: 'Kelola Database', accent: '#059669', bgActive: '#ecfdf5', indent: true },
  { id: 'backup', label: 'Backup & Restore', accent: '#0284c7', bgActive: '#f0f9ff', indent: true },
  { id: 'akun-sync', label: 'Pengguna & Role', accent: '#c026d3', bgActive: '#fdf4ff', indent: true },
  { id: 'guide', label: 'Buku Panduan', accent: '#0d9488', bgActive: '#f0fdfa' },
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
  const displaySchool = settings.schoolName || 'Sekolah Tarakanita';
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
    bgGrad.addColorStop(0, '#eff6ff');
    bgGrad.addColorStop(0.5, '#f8fafc');
    bgGrad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.restore();

    const cardX = 76;
    const cardY = 74;
    const cardW = W - 152;
    const cardH = H - 110;
    roundRect(ctx, cardX, cardY, cardW, cardH, 20, '#ffffff', '#cbd5e1', 1.4);

    // Left Tarakanita Blue Panel
    const leftW = 440;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, leftW, cardH, [20, 0, 0, 20]);
    const leftGrad = ctx.createLinearGradient(cardX, cardY, cardX + leftW, cardY + cardH);
    leftGrad.addColorStop(0, '#00529B');
    leftGrad.addColorStop(0.55, '#004482');
    leftGrad.addColorStop(1, '#002E5C');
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
    ctx.fillStyle = '#bae6fd';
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
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(APP_EXPANSION, cardX + 42, cardY + 150);
    ctx.fillText('Mendukung label QR Tom & Jerry 121, simpan foto Drive,', cardX + 42, cardY + 168);
    ctx.fillText('checklist bulanan, Log_Aktivitas & Spreadsheet v3.5.', cardX + 42, cardY + 185);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(`Instansi aktif: ${displaySchool}`, cardX + 42, cardY + 212);

    // Status Koneksi Database Card
    roundRect(ctx, cardX + 28, cardY + 244, leftW - 56, 158, 12, 'rgba(15,23,42,0.24)', 'rgba(167,243,208,0.4)', 1.2);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('STATUS KONEKSI DATABASE & GATEWAY', cardX + 44, cardY + 266);
    roundRect(ctx, cardX + 44, cardY + 278, leftW - 88, 28, 8, 'rgba(16,185,129,0.24)', 'rgba(110,231,183,0.45)', 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText(`● Terhubung · ${syncMin > 0 ? `Auto-Sync ${syncLabel}` : 'Sync Manual'}`, cardX + 56, cardY + 296);
    ctx.fillStyle = '#d1fae5';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.fillText('● WA Gateway HTTPS Aktif · Tab Otomatis Ditutup', cardX + 44, cardY + 324);
    const btnHalfW = (leftW - 96) / 2;
    drawButton(
      ctx,
      cardX + 44,
      cardY + 338,
      btnHalfW,
      36,
      'Kelola Link Sheet',
      '#ffffff',
      '#00529B',
      undefined,
      10.5
    );
    drawButton(
      ctx,
      cardX + 52 + btnHalfW,
      cardY + 338,
      btnHalfW,
      36,
      'Ubah WA Gateway',
      '#ecfdf5',
      '#065f46',
      '#6ee7b7',
      10.5
    );
    ctx.fillStyle = '#dbeafe';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Endpoint HTTPS tervalidasi aman oleh proxy server · Klik untuk buka ulang.', cardX + 44, cardY + 390);
    drawBadge(ctx, cardX + 34, cardY + 244, '1');

    // Developer & Version card at bottom of left panel
    roundRect(ctx, cardX + 28, cardY + 414, leftW - 56, 74, 12, 'rgba(255,255,255,0.1)', 'rgba(255,255,255,0.18)', 1);
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.fillText('PENGEMBANG & VERSI', cardX + 44, cardY + 435);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12.5px Inter, system-ui, sans-serif';
    ctx.fillText('Antonius Seno Pratomo, S.Kom  ·  v1.0 (2026)', cardX + 44, cardY + 458);
    ctx.fillStyle = '#dbeafe';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Database Google Spreadsheet / Drive Foto_Aset / AppSheet', cardX + 44, cardY + 477);

    // Right White Panel — Large Permanent MAS.T3R Logo Above Tabs
    const rx = cardX + leftW + 32;
    const rw = cardW - leftW - 64;

    const loginBoxX = rx + rw / 2 - 42;
    roundRect(ctx, loginBoxX, cardY + 14, 84, 84, 20, '#ffffff', '#93c5fd', 2);
    if (loginLogoImg) {
      ctx.drawImage(loginLogoImg, loginBoxX + 9, cardY + 23, 66, 66);
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(APP_NAME, rx + rw / 2, cardY + 116);
    ctx.textAlign = 'left';

    roundRect(ctx, rx, cardY + 126, rw, 38, 10, '#f1f5f9', '#e2e8f0', 1);
    const tabW = (rw - 15) / 2;
    drawButton(ctx, rx + 5, cardY + 130, tabW, 30, 'Masuk', '#00529B', '#ffffff', undefined, 11);
    drawButton(ctx, rx + 10 + tabW, cardY + 130, tabW, 30, 'Daftar Akun (+WA)', '#ffffff', '#475569', '#e2e8f0', 10.5);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15.5px Inter, system-ui, sans-serif';
    ctx.fillText('Masuk ke Aplikasi', rx, cardY + 188);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Tab Link Sheet & WA Gateway otomatis tertutup saat sudah aktif.', rx, cardY + 206);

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

    drawButton(ctx, rx, cardY + 338, rw - 170, 36, 'Masuk Aplikasi', '#00529B', '#ffffff', undefined, 12);
    drawButton(ctx, rx + rw - 160, cardY + 338, 160, 36, 'Muat Ulang Akun', '#eff6ff', '#00529B', '#bfdbfe', 11);
    drawBadge(ctx, rx + rw - 12, cardY + 128, '2');

    roundRect(ctx, rx, cardY + 386, rw, 156, 14, '#ecfdf5', '#6ee7b7', 1.3);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Link Sheet (Short Link s.id), WA Gateway & Konfirmasi Keluar HP', rx + 16, cardY + 410);
    ctx.fillStyle = '#334155';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Tab Link Sheet mendukung short link (s.id/db-mast3r, s.id/gs-mast3r) & auto-hide saat aktif.', rx + 16, cardY + 430);
    ctx.fillText('• Ikon resmi baru MAS.T3R + konfirmasi keluar saat tombol Kembali ditekan di HP/APK.', rx + 16, cardY + 448);

    roundRect(ctx, rx + 16, cardY + 460, rw - 32, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px monospace';
    ctx.fillText('✓ Short Link s.id/db-mast3r Terhubung · ✓ WA Gateway HTTPS · ✓ Guard Back HP', rx + 26, cardY + 479);

    drawButton(ctx, rx + 16, cardY + 498, 206, 32, 'Buka Ulang Link Sheet', '#ffffff', '#00529B', '#93c5fd', 10.5);
    drawButton(ctx, rx + 230, cardY + 498, 206, 32, 'Buka Ulang WA Gateway', '#059669', '#ffffff', undefined, 10.5);
    drawButton(ctx, rx + 444, cardY + 498, 92, 32, 'Tata Cara', '#eff6ff', '#003B73', '#bfdbfe', 10.5);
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

  // Sidebar Logo + Brand (enlarged logo matching wrapped brand text height)
  roundRect(ctx, sbX + 12, sbY + 12, 52, 52, 11, '#f1f5f9', '#e2e8f0', 1);
  if (logoImg) {
    ctx.drawImage(logoImg, sbX + 16, sbY + 16, 44, 44);
  }
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 14px Inter, system-ui, sans-serif';
  ctx.fillText(brandName, sbX + 70, sbY + 25);
  ctx.fillStyle = '#00529B';
  ctx.font = '600 8.5px Inter, system-ui, sans-serif';
  ctx.fillText('Manajemen Aset Sekolah:', sbX + 70, sbY + 38);
  ctx.fillText('Terdata, Terpantau,', sbX + 70, sbY + 49);
  ctx.fillText('Terawat, dan Rinci.', sbX + 70, sbY + 60);

  // Sidebar Sinkronisasi Sheet Card right above Pindai QR
  const sbSyncY = sbY + 72;
  roundRect(ctx, sbX + 12, sbSyncY, sbW - 24, 56, 10, '#eff6ff', '#bfdbfe', 1.1);
  ctx.fillStyle = '#003B73';
  ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
  ctx.fillText('Sinkronisasi Sheet', sbX + 20, sbSyncY + 16);
  roundRect(ctx, sbX + sbW - 68, sbSyncY + 6, 48, 15, 5, '#dbeafe');
  ctx.fillStyle = '#00529B';
  ctx.font = 'bold 8.5px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(syncMin > 0 ? `Auto ${syncMin}m` : 'Manual', sbX + sbW - 44, sbSyncY + 16.5);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#00529B';
  ctx.font = '500 8px Inter, system-ui, sans-serif';
  ctx.fillText('● Terhubung · Siap kirim 2 foto', sbX + 20, sbSyncY + 31);
  drawButton(ctx, sbX + 20, sbSyncY + 36, sbW - 40, 16, 'Kelola Link Sheet', '#ffffff', '#00529B', '#93c5fd', 8.5);

  // Sidebar Pindai QR Button directly below Sinkronisasi Sheet card
  drawButton(ctx, sbX + 12, sbY + 134, sbW - 24, 30, 'Pindai QR', '#faf5ff', '#6b21a8', '#e9d5ff', 11);

  const activeMenuId =
    sectionId === 'qr-tj121' || sectionId === 'detail-servis'
      ? 'aset'
      : sectionId === 'pejabat-ttd'
      ? 'signatures'
      : sectionId === 'aktivitas'
      ? 'backup'
      : sectionId;
  APP_SIDEBAR_MENUS.forEach((m, idx) => {
    const my = sbY + 172 + idx * 27;
    const isAct = m.id === activeMenuId;
    const leftPad = m.indent ? 24 : 12;
    if (isAct) {
      roundRect(ctx, sbX + leftPad, my, sbW - leftPad - 12, 24, 7, m.bgActive, m.accent, 1.2);
    }
    ctx.beginPath();
    ctx.arc(sbX + leftPad + 12, my + 12, m.indent ? 3 : 4, 0, Math.PI * 2);
    ctx.fillStyle = m.accent;
    ctx.fill();
    ctx.fillStyle = isAct ? '#0f172a' : '#475569';
    ctx.font = isAct
      ? `bold ${m.indent ? 10.5 : 11.5}px Inter, system-ui, sans-serif`
      : `500 ${m.indent ? 10.5 : 11.5}px Inter, system-ui, sans-serif`;
    ctx.fillText(m.label, sbX + leftPad + 23, my + 16);
  });
  drawButton(ctx, sbX + 12, sbY + sbH - 42, sbW - 24, 30, 'Tentang Aplikasi', '#ecfeff', '#0e7490', '#a5f3fc', 11);

  // Main Canvas Content Area
  const mcX = sbX + sbW + 18;
  const mcY = sbY + 10;
  const mcW = W - 16 - mcX - 18;

  // Compact Sticky Top Header Bar
  roundRect(ctx, mcX, mcY, mcW, 42, 10, '#ffffff', '#e2e8f0', 1);
  drawButton(ctx, mcX + 10, mcY + 7, 28, 28, '☰', '#f8fafc', '#475569', '#e2e8f0', 12);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px Inter, system-ui, sans-serif';
  ctx.fillText(`${displaySchool} (klik → Beranda)`, mcX + 46, mcY + 25);

  drawButton(ctx, mcX + mcW - 368, mcY + 6, 98, 30, 'Kirim ke Sheets', '#00529B', '#ffffff', undefined, 10);
  drawButton(ctx, mcX + mcW - 264, mcY + 6, 102, 30, 'Tarik dari Sheets', '#ffffff', '#00529B', '#bfdbfe', 10);
  // Icon-only Notifikasi Servis
  drawButton(ctx, mcX + mcW - 156, mcY + 6, 34, 30, '🔔', '#fffbeb', '#b45309', '#fde68a', 12);
  roundRect(ctx, mcX + mcW - 132, mcY + 3, 15, 15, 8, '#f43f5e');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('3', mcX + mcW - 124.5, mcY + 13);
  ctx.textAlign = 'left';
  // Theme toggle
  drawButton(ctx, mcX + mcW - 114, mcY + 6, 30, 30, '☾', '#f8fafc', '#00529B', '#e2e8f0', 12);
  // Icon-only Pengaturan dropdown trigger
  drawButton(ctx, mcX + mcW - 78, mcY + 6, 30, 30, '⚙', '#fff1f2', '#be123c', '#fda4af', 12);
  // Icon-only User trigger
  drawButton(ctx, mcX + mcW - 42, mcY + 6, 32, 30, '👤', '#eff6ff', '#00529B', '#bfdbfe', 12);

  const bodyY = mcY + 52;

  // ==================== CHAPTERS ====================
  if (sectionId === 'beranda') {
    drawBadge(ctx, sbX + sbW - 8, sbSyncY + 10, '1');

    // 1. Compact Minimized Top Banner Strip (default state matching DashboardView.tsx)
    roundRect(ctx, mcX, bodyY, mcW, 48, 11, '#00529B', '#003B73', 1.2);
    roundRect(ctx, mcX + 10, bodyY + 9, 30, 30, 8, '#ffffff');
    if (logoImg) {
      ctx.drawImage(logoImg, mcX + 13, bodyY + 12, 24, 24);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText(`${brandName} — ${displaySchool}`, mcX + 48, bodyY + 21);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('142 unit fisik · 36 jenis aset · 18/18 ruangan terisi · 8 aset lama', mcX + 48, bodyY + 37);

    drawButton(ctx, mcX + mcW - 294, bodyY + 11, 86, 26, 'Semua Aset', 'rgba(255,255,255,0.16)', '#ffffff', 'rgba(255,255,255,0.3)', 9.5);
    drawButton(ctx, mcX + mcW - 202, bodyY + 11, 74, 26, 'Ruangan', 'rgba(255,255,255,0.16)', '#ffffff', 'rgba(255,255,255,0.3)', 9.5);
    drawButton(ctx, mcX + mcW - 122, bodyY + 11, 110, 26, 'Tampilkan Banner ▾', '#fbbf24', '#451a03', undefined, 9.5);
    drawBadge(ctx, mcX + mcW - 126, bodyY + 8, '2');

    // 2. 4 Multi-Color KPI Cards (Indigo, Rose, Amber, Teal)
    const kpiY = bodyY + 56;
    const kpis = [
      { title: 'Total Nilai Aset', val: 'Rp 485.750.000', sub: '142 unit · 8 aset lama', border: '#a5b4fc', bg: '#eef2ff', accent: '#3730a3', strip: '#4f46e5' },
      { title: 'Aset Kategori Rusak', val: '4 jenis', sub: 'Ringan: 3 · Berat: 1', border: '#fecdd3', bg: '#fff1f2', accent: '#881337', strip: '#e11d48' },
      { title: 'Perlu Perawatan', val: '5 item', sub: 'Overdue: 2 · Due Soon: 3', border: '#fde68a', bg: '#fffbeb', accent: '#78350f', strip: '#d97706' },
      { title: 'Lokasi & Ruangan', val: '18 ruangan', sub: 'Kondisi baik 89%', border: '#99f6e4', bg: '#f0fdfa', accent: '#115e59', strip: '#0d9488' },
    ];
    const kpiW = (mcW - 36) / 4;
    kpis.forEach((k, idx) => {
      const kx = mcX + idx * (kpiW + 12);
      roundRect(ctx, kx, kpiY, kpiW, 66, 11, k.bg, k.border, 1.2);
      ctx.fillStyle = k.strip;
      ctx.fillRect(kx + 12, kpiY + 1, kpiW - 24, 3.5);
      ctx.fillStyle = k.accent;
      ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
      ctx.fillText(k.title, kx + 12, kpiY + 20);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
      ctx.fillText(k.val, kx + 12, kpiY + 40);
      ctx.fillStyle = '#475569';
      ctx.font = '500 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(k.sub, kx + 12, kpiY + 57);
    });

    // Global Chart Minimize Toggle Strip + Ringkasan Kondisi Kesehatan Aset (Emerald)
    const minBarY = kpiY + 74;
    roundRect(ctx, mcX, minBarY, mcW, 28, 8, '#f8fafc', '#cbd5e1', 1);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.fillText('Bagian Grafik & Ringkasan Beranda (Status tersimpan otomatis di browser)', mcX + 12, minBarY + 18);
    drawButton(ctx, mcX + mcW - 166, minBarY + 3, 154, 22, 'Minimize Semua Grafik ▴', '#eff6ff', '#00529B', '#93c5fd', 9.2);

    const hY = minBarY + 34;
    roundRect(ctx, mcX, hY, mcW, 76, 11, '#ecfdf5', '#a7f3d0', 1.1);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('Ringkasan Kondisi Kesehatan Aset', mcX + 14, hY + 19);
    drawButton(ctx, mcX + mcW - 194, hY + 5, 72, 19, 'Minimize ▴', '#ffffff', '#065f46', '#a7f3d0', 8.5);
    ctx.fillStyle = '#047857';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Lihat Daftar Aset →', mcX + mcW - 114, hY + 18);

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

    // 3. Charts row (Donut Violet + Sebaran Nilai Blue)
    const chY = hY + 80;
    const chH = 186;
    roundRect(ctx, mcX, chY, 340, chH, 12, '#f5f3ff', '#ddd6fe', 1.2);
    ctx.fillStyle = '#5b21b6';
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
    roundRect(ctx, bX, chY, bW, chH, 12, '#eff6ff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Sebaran Nilai & Jumlah Aset', bX + 14, chY + 21);

    // Stacked atas-bawah toggle rows!
    roundRect(ctx, bX + bW - 180, chY + 7, 166, 22, 6, '#f1f5f9', '#e2e8f0', 1);
    drawButton(ctx, bX + bW - 177, chY + 9, 80, 18, 'Kategori', '#ffffff', '#00529B', '#93c5fd', 9.5);
    drawButton(ctx, bX + bW - 95, chY + 9, 78, 18, 'Ruangan', '#f1f5f9', '#64748b', undefined, 9.5);

    roundRect(ctx, bX + bW - 180, chY + 32, 166, 22, 6, '#f1f5f9', '#e2e8f0', 1);
    drawButton(ctx, bX + bW - 177, chY + 34, 80, 18, 'Nilai (Rp)', '#ffffff', '#003B73', '#93c5fd', 9.5);
    drawButton(ctx, bX + bW - 95, chY + 34, 78, 18, 'Jumlah Unit', '#f1f5f9', '#64748b', undefined, 9.5);

    const bars = [
      { name: 'Elektronik & TI Lengkap', pct: 0.85, col: '#00529B', val: 'Rp 240 Jt · 42 unit' },
      { name: 'Furnitur & Mebel Kelas', pct: 0.62, col: '#0284c7', val: 'Rp 128 Jt · 64 unit' },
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

    // Mobile 5-Button Bottom Navigation & Exit Confirmation Preview Strip
    const mobY = chY + chH + 14;
    roundRect(ctx, mcX, mobY, mcW, 74, 12, '#eff6ff', '#93c5fd', 1.2);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Mode HP / APK: Navigasi 5-Tombol, Laci Bawah & Konfirmasi Keluar Aplikasi/Akun', mcX + 14, mobY + 21);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Ikon APK/PWA baru MAS.T3R + dialog bottom-sheet 44px mudah dijangkau jempol di layar ponsel.', mcX + 14, mobY + 39);
    ctx.fillText('• Tombol Kembali (Back) -> dialog "Keluar dari Aplikasi?" & tombol Keluar Akun -> "Keluar dari Akun?".', mcX + 14, mobY + 56);

    const navX = mcX + mcW - 344;
    const navY = mobY + 13;
    roundRect(ctx, navX, navY, 330, 48, 10, '#ffffff', '#93c5fd', 1.2);
    const mobTabs = ['Beranda', 'Aset', 'Lokasi', 'Laporan', 'Menu ☰'];
    mobTabs.forEach((lbl, idx) => {
      const tx = navX + 8 + idx * 63;
      const isActive = idx === 0;
      drawButton(
        ctx,
        tx,
        navY + 8,
        58,
        32,
        lbl,
        isActive ? '#00529B' : '#f8fafc',
        isActive ? '#ffffff' : '#475569',
        isActive ? undefined : '#e2e8f0',
        9
      );
    });
  } else if (sectionId === 'lokasi') {
    // Top Search Bar Card
    roundRect(ctx, mcX, bodyY, mcW, 62, 11, '#ffffff', '#e2e8f0', 1.1);
    roundRect(ctx, mcX + 12, bodyY + 8, mcW - 24, 26, 7, '#f8fafc', '#cbd5e1', 1);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('🔍  Cari nama ruangan, kode ruangan, atau PIC...', mcX + 22, bodyY + 25);
    drawButton(ctx, mcX + mcW - 96, bodyY + 10, 76, 22, 'Pindai QR', '#eff6ff', '#00529B', '#bfdbfe', 10);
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
        i === 0 ? '#00529B' : '#f1f5f9',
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
    ctx.fillText('Action', mcX + 762, tY + 19);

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

      drawButton(ctx, mcX + 748, ry + 1, 96, 24, 'Action ▾', '#fffbeb', '#b45309', '#f59e0b', 10);
      if (idx === 0) drawBadge(ctx, mcX + 854, ry + 12, '2');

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

    // Mobile HP Card + Checklist Massal Bulanan Highlight Strip (y = 568..656, h = 88)
    const locFootY = tY + 258;
    const halfLocW = (mcW - 12) / 2;
    roundRect(ctx, mcX, locFootY, halfLocW, 88, 11, '#fffbeb', '#fcd34d', 1.2);
    ctx.fillStyle = '#78350f';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Edit Massal: Checklist Terpilih / Semua Ruangan & Aksi HP', mcX + 14, locFootY + 20);
    ctx.fillStyle = '#92400e';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Centang beberapa ruang lalu cetak Checklist Terpilih atau langsung cetak Semua Ruangan.', mcX + 14, locFootY + 37);
    drawButton(ctx, mcX + 14, locFootY + 49, 138, 28, 'Checklist Terpilih (3)', '#0d9488', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 160, locFootY + 49, 148, 28, 'Cetak Semua Ruang (18)', '#f0fdfa', '#115e59', '#5eead4', 9.5);

    const exLocX = mcX + halfLocW + 12;
    roundRect(ctx, exLocX, locFootY, halfLocW, 88, 11, '#eff6ff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Pemilih Bulan (28–31 Hari), 11 Template & Impor Auto-Prefix', exLocX + 14, locFootY + 20);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Pilih Bulan (Feb 28/29, 30, atau 31 hr): Tabel 2 otomatis menyesuaikan lebar 182 mm.', exLocX + 14, locFootY + 40);
    ctx.fillText('• 11 Template jenis ruang (Kelas, Lab, UKS, Toilet, dll.) aktif otomatis pada cetak massal.', exLocX + 14, locFootY + 58);
    ctx.fillText('• Impor Excel deteksi konflik kode otomatis (R -> R-IMP) & counter turun saat hapus.', exLocX + 14, locFootY + 75);
  } else if (sectionId === 'aset') {
    // Top Search Bar
    roundRect(ctx, mcX, bodyY, mcW, 58, 11, '#ffffff', '#e2e8f0', 1.1);
    roundRect(ctx, mcX + 12, bodyY + 7, mcW - 24, 25, 7, '#f8fafc', '#cbd5e1', 1);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('🔍  Cari nama aset, kode aset, kode yayasan, merek, atau ruangan...', mcX + 22, bodyY + 23);
    drawButton(ctx, mcX + mcW - 96, bodyY + 9, 76, 21, 'Pindai QR', '#eff6ff', '#00529B', '#bfdbfe', 9.5);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Filter cari:', mcX + 14, bodyY + 47);
    ['Semua', 'Nama Aset', 'Kode Aset / Yayasan', 'Nama Ruangan'].forEach((t, i) => {
      drawButton(
        ctx,
        mcX + 74 + i * 116,
        bodyY + 36,
        108,
        18,
        t,
        i === 0 ? '#00529B' : '#f1f5f9',
        i === 0 ? '#ffffff' : '#475569',
        undefined,
        9.2
      );
    });

    // Tarakanita Blue Header matching InventoryView.tsx
    const hY = bodyY + 62;
    roundRect(ctx, mcX, hY, mcW, 134, 12, '#eff6ff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Daftar Aset Inventaris · Siap dikirim 2 foto', mcX + 14, hY + 21);
    ctx.fillStyle = '#475569';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Kode Aset + Kode Yayasan (Opsional) · Ekspor/Impor Excel · Kamera HP Auto-Kompres', mcX + 14, hY + 36);

    drawButton(ctx, mcX + mcW - 500, hY + 9, 86, 27, 'Edit Massal', '#ffffff', '#00529B', '#bfdbfe', 9.5);
    drawButton(ctx, mcX + mcW - 408, hY + 9, 88, 27, 'Barcode 121', '#ffffff', '#00529B', '#bfdbfe', 9.5);
    drawButton(ctx, mcX + mcW - 314, hY + 9, 92, 27, 'Input Cepat', '#fffbeb', '#78350f', '#fcd34d', 9.5);
    drawButton(ctx, mcX + mcW - 216, hY + 9, 96, 27, 'Catat Servis', '#ecfdf5', '#065f46', '#6ee7b7', 9.5);
    drawButton(ctx, mcX + mcW - 114, hY + 9, 102, 27, '+ Tambah Aset', '#00529B', '#ffffff', undefined, 9.5);
    drawBadge(ctx, mcX + mcW - 456, hY + 7, '1');

    // 4-column top filter row matching InventoryView.tsx
    const fW4 = (mcW - 58) / 4;
    ['Semua Kategori Ruangan (8) ▾', 'Semua Ruangan (18) ▾', 'Semua Kategori Aset (6) ▾', 'Urutkan: Kode Yayasan ▾'].forEach((lb, idx) => {
      const fx = mcX + 14 + idx * (fW4 + 10);
      roundRect(ctx, fx, hY + 44, fW4, 24, 7, '#ffffff', idx === 0 ? '#00529B' : '#cbd5e1', idx === 0 ? 1.3 : 1);
      ctx.fillStyle = idx === 0 ? '#003B73' : '#1e293b';
      ctx.font = '600 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(lb, fx + 9, hY + 59.5);
    });

    // Row 2: Tahun/Nilai + Kondisi
    drawButton(ctx, mcX + 14, hY + 75, 174, 22, 'Filter Lanjutan (Lipat) ▾', '#ffffff', '#1e293b', '#cbd5e1', 9.2);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Kondisi:', mcX + 198, hY + 89);
    ['Semua', 'Baik', 'Jadwal Servis', 'Perlu Perawatan', 'Rusak'].forEach((t, i) => {
      drawButton(
        ctx,
        mcX + 246 + i * 96,
        hY + 75,
        88,
        22,
        t,
        i === 0 ? '#00529B' : '#f1f5f9',
        i === 0 ? '#ffffff' : '#475569',
        undefined,
        9.2
      );
    });

    // Row 3: Status Perawatan
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Status Perawatan:', mcX + 14, hY + 118);
    [
      { label: 'Semua Status 36', bg: '#00529B', fg: '#ffffff', bd: '#00529B' },
      { label: 'Overdue 2', bg: '#fff1f2', fg: '#9f1239', bd: '#fecdd3' },
      { label: 'Due Soon 3', bg: '#fffbeb', fg: '#78350f', bd: '#fde68a' },
      { label: 'Aman 31', bg: '#ecfdf5', fg: '#065f46', bd: '#a7f3d0' },
    ].forEach((b, i) => {
      drawButton(ctx, mcX + 118 + i * 112, hY + 104, 104, 22, b.label, b.bg, b.fg, b.bd, 9.2);
    });
    drawBadge(ctx, mcX + 18, hY + 46, '2');

    // Items Table
    const tY = hY + 140;
    roundRect(ctx, mcX, tY, mcW, 228, 12, '#ffffff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#eff6ff';
    ctx.fillRect(mcX + 1, tY + 1, mcW - 2, 25);
    ctx.fillStyle = '#002E5C';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Aset ↕', mcX + 14, tY + 17);
    ctx.fillText('Kode Aset ↕', mcX + 236, tY + 17);
    ctx.fillText('Kode Yayasan ↕', mcX + 340, tY + 17);
    ctx.fillText('Lokasi ↕', mcX + 462, tY + 17);
    ctx.fillText('Kondisi & Servis ↕', mcX + 592, tY + 17);
    ctx.fillText('Action', mcX + 762, tY + 17);

    const rows = [
      { name: 'Proyektor LCD Epson', code: 'INV-SKL-0036', yys: '012/YYS-TAR/26', room: 'Ruang Kelas X-A', cond: 'Baik · 180h', cCol: '#059669', tag: 'Baru' },
      { name: 'Panel Listrik Utama', code: 'INV-SKL-0035', yys: '008/YYS-TAR/25', room: 'Ruang Panel', cond: 'Baik · 3 Thn (1095h)', cCol: '#059669', tag: '' },
      { name: 'AC Split Daikin 2 PK', code: 'INV-SKL-0034', yys: '-', room: 'Ruang Kelas XI-B', cond: 'Perlu Perawatan', cCol: '#d97706', tag: 'Aset Lama' },
    ];
    rows.forEach((rw, idx) => {
      const ry = tY + 31 + idx * 46;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
      ctx.fillText(rw.name, mcX + 14, ry + 16);
      if (rw.tag) {
        const isLegacy = rw.tag === 'Aset Lama';
        roundRect(ctx, mcX + 168, ry + 4, isLegacy ? 60 : 36, 16, 5, isLegacy ? '#fef3c7' : '#dcfce7', isLegacy ? '#fcd34d' : '#86efac', 1);
        ctx.fillStyle = isLegacy ? '#92400e' : '#15803d';
        ctx.font = 'bold 8.8px Inter, system-ui, sans-serif';
        ctx.fillText(rw.tag, mcX + 174, ry + 15);
      }
      ctx.fillStyle = '#00529B';
      ctx.font = 'bold 10.2px monospace';
      ctx.fillText(rw.code, mcX + 236, ry + 16);
      ctx.fillStyle = rw.yys === '-' ? '#94a3b8' : '#4338ca';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(rw.yys, mcX + 340, ry + 16);
      ctx.fillStyle = '#475569';
      ctx.font = '500 10.2px Inter, system-ui, sans-serif';
      ctx.fillText(rw.room, mcX + 462, ry + 16);
      ctx.fillStyle = rw.cCol;
      ctx.font = 'bold 10.2px Inter, system-ui, sans-serif';
      ctx.fillText(rw.cond, mcX + 592, ry + 16);

      drawButton(ctx, mcX + 748, ry + 2, 96, 24, 'Action ▾', '#eff6ff', '#00529B', '#93c5fd', 10);
      if (idx === 0) drawBadge(ctx, mcX + 854, ry + 13, '3');

      ctx.strokeStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(mcX, ry + 33);
      ctx.lineTo(mcX + mcW, ry + 33);
      ctx.stroke();
    });

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mcX + 1, tY + 188, mcW - 2, 38);
    ctx.fillStyle = '#475569';
    ctx.font = '600 9.8px Inter, system-ui, sans-serif';
    ctx.fillText('Edit Massal ubah Kode Yayasan & Kategori Aset (+ baru) · Filter Kategori Ruangan · Ekspor/Impor Excel', mcX + 14, tY + 211);
    drawButton(ctx, mcX + mcW - 208, tY + 195, 96, 24, 'Tampil: 10 ▾', '#ffffff', '#0f172a', '#cbd5e1', 10);
    drawButton(ctx, mcX + mcW - 104, tY + 195, 88, 24, 'Hal 1 / 4 ›', '#ffffff', '#00529B', '#bfdbfe', 10);

    // Mobile HP Card 44px + Bulk Category/Foundation Code Edit + Camera Compression Highlight Strip
    const astFootY = tY + 236;
    const halfAstW = (mcW - 12) / 2;
    roundRect(ctx, mcX, astFootY, halfAstW, 96, 11, '#eff6ff', '#93c5fd', 1.2);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 10.8px Inter, system-ui, sans-serif';
    ctx.fillText('Kode Yayasan, Edit Massal & Auto-Kompres Foto Kamera HP', mcX + 14, astFootY + 20);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 9.3px Inter, system-ui, sans-serif';
    ctx.fillText('• Edit Massal: ubah Kode Yayasan, Kategori Aset (+ Ketik baru), lokasi, kondisi & jadwal.', mcX + 14, astFootY + 38);
    ctx.fillText('• Kamera HP: foto mentah s.d. 25 MB otomatis dikompresi (maks. 800px) ke batas 5 MB.', mcX + 14, astFootY + 54);
    drawButton(ctx, mcX + 14, astFootY + 63, 160, 24, 'Ubah Kode Yayasan/Kategori', '#00529B', '#ffffff', undefined, 9.0);
    drawButton(ctx, mcX + 182, astFootY + 63, 158, 24, 'Kamera HP (25MB -> 5MB)', '#ecfdf5', '#065f46', '#6ee7b7', 9.0);

    const exAstX = mcX + halfAstW + 12;
    roundRect(ctx, exAstX, astFootY, halfAstW, 96, 11, '#ecfdf5', '#6ee7b7', 1.2);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 10.8px Inter, system-ui, sans-serif';
    ctx.fillText('Ekspor/Impor Excel (Referensi_Input), Kartu Servis & Mode Gelap', exAstX + 14, astFootY + 20);
    ctx.fillStyle = '#047857';
    ctx.font = '500 9.3px Inter, system-ui, sans-serif';
    ctx.fillText('• Ekspor/Impor menyertakan kolom Kode Yayasan (Opsional) + deteksi konflik kode otomatis.', exAstX + 14, astFootY + 40);
    ctx.fillText('• Kompatibel round-trip Laporan/Aset & validasi dropdown Referensi_Input bersih.', exAstX + 14, astFootY + 58);
    ctx.fillText('• Kartu Servis PDF A4 (satuan/massal) + arsip foto Drive (Foto_Aset).', exAstX + 14, astFootY + 76);
  } else if (sectionId === 'qr-tj121') {
    roundRect(ctx, mcX, bodyY, mcW, 474, 13, '#ffffff', '#cbd5e1', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15px Inter, system-ui, sans-serif';
    ctx.fillText('Pindai QR Kamera & Cetak Massal Barcode QR (Tom & Jerry No. 121 / A4)', mcX + 18, bodyY + 26);

    roundRect(ctx, mcX + 18, bodyY + 42, 360, 416, 12, '#f8fafc', '#e2e8f0', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('1. Pilih Data Barcode', mcX + 34, bodyY + 66);
    drawButton(ctx, mcX + 34, bodyY + 78, 102, 28, 'Aset', '#00529B', '#ffffff');
    drawButton(ctx, mcX + 142, bodyY + 78, 102, 28, 'Ruangan', '#ffffff', '#475569', '#cbd5e1');
    drawButton(ctx, mcX + 250, bodyY + 78, 110, 28, 'Keduanya', '#ffffff', '#475569', '#cbd5e1');

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('2. Format Kertas & Posisi Awal', mcX + 34, bodyY + 132);
    drawButton(ctx, mcX + 34, bodyY + 144, 158, 28, 'Tom & Jerry No. 121', '#eff6ff', '#00529B', '#00529B', 10.5);
    drawButton(ctx, mcX + 200, bodyY + 144, 160, 28, 'Kertas A4', '#ffffff', '#475569', '#cbd5e1', 10.5);

    ctx.fillStyle = '#475569';
    ctx.font = '600 10.2px Inter, system-ui, sans-serif';
    ctx.fillText('Mulai dari Posisi Label ke: Slot 1 (Kiri Atas)', mcX + 34, bodyY + 192);
    ctx.fillText('☑ Cetak garis batas  ·  ☑ Sertakan Kode Yayasan', mcX + 34, bodyY + 214);
    drawButton(ctx, mcX + 34, bodyY + 236, 326, 32, '📷 Buka Pemindai QR Kamera / Gambar', '#faf5ff', '#6b21a8', '#d8b4fe', 10.5);
    drawBadge(ctx, mcX + 34, bodyY + 46, '1');

    drawButton(ctx, mcX + 34, bodyY + 324, 326, 34, 'Unduh PDF Multi-Lembar', '#00529B', '#ffffff');
    drawButton(ctx, mcX + 34, bodyY + 366, 326, 34, 'Unduh PNG (254 DPI)', '#ffffff', '#00529B', '#00529B');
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
        ctx.font = 'bold 9.5px monospace';
        ctx.fillText(`INV-SKL-000${r * 2 + c + 1}`, lx + 60, ly + 19);
        ctx.fillStyle = '#4338ca';
        ctx.font = 'bold 8.5px Inter, system-ui, sans-serif';
        ctx.fillText(`Kd. Yayasan: 00${r * 2 + c + 1}/YYS/2026`, lx + 60, ly + 33);
        ctx.fillStyle = '#475569';
        ctx.font = '500 9px Inter, system-ui, sans-serif';
        ctx.fillText(displaySchool, lx + 60, ly + 47);
      }
    }
    drawBadge(ctx, shX + 40, bodyY + 58, '2');

    // Gallery QR error reporting & mobile reliable binary downloads strip (y = 598..656, h = 58)
    const qrFootY = bodyY + 482;
    roundRect(ctx, mcX, qrFootY, mcW, 58, 11, '#faf5ff', '#d8b4fe', 1.2);
    ctx.fillStyle = '#581c87';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Keandalan Pindai Galeri & Unduhan di Perangkat Seluler (HP)', mcX + 14, qrFootY + 21);
    ctx.fillStyle = '#6b21a8';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Unggah Foto QR Galeri: Menampilkan pesan error jelas jika foto buram / tanpa kode QR.   ·   • Unduh PDF & PNG 254 DPI: Penyimpanan biner stabil di browser HP & desktop.', mcX + 14, qrFootY + 42);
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
    drawButton(ctx, mcX + 264, bodyY + 64, 118, 26, 'Simpan Interval', '#00529B', '#ffffff', undefined, 10);
    ['Manual (0)', '5 mnt', '15 mnt', '30 mnt', '1 jam', '6 jam', '24 jam'].forEach((p, idx) => {
      drawButton(ctx, mcX + 32 + idx * 96, bodyY + 97, 88, 24, p, '#ffffff', '#065f46', '#a7f3d0', 9.5);
    });
    drawBadge(ctx, mcX + 28, bodyY + 34, '1');

    // Link & Apps Script v3.5 Card (Unified Drive Photo Sync + Log_Aktivitas + Kode Yayasan + Short Link)
    roundRect(ctx, mcX + 18, bodyY + 140, mcW - 36, 198, 11, '#eff6ff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('1. Link Google Spreadsheet & 2. URL Apps Script v3.5 (Mendukung Short Link s.id / bit.ly)', mcX + 34, bodyY + 160);
    roundRect(ctx, mcX + 34, bodyY + 168, mcW - 208, 26, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px monospace';
    ctx.fillText('s.id/db-mast3r   atau   https://docs.google.com/spreadsheets/d/.../edit', mcX + 44, bodyY + 185);
    drawButton(ctx, mcX + mcW - 164, bodyY + 168, 128, 26, 'Simpan Link', '#00529B', '#ffffff', undefined, 10);

    roundRect(ctx, mcX + 34, bodyY + 201, mcW - 208, 26, 8, '#ffffff', '#93c5fd', 1);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px monospace';
    ctx.fillText('s.id/gs-mast3r   atau   https://script.google.com/macros/s/.../exec  (v3.5)', mcX + 44, bodyY + 218);
    drawButton(ctx, mcX + mcW - 164, bodyY + 201, 128, 26, 'Simpan URL Script', '#eff6ff', '#003B73', '#bfdbfe', 10);

    drawButton(ctx, mcX + 34, bodyY + 236, 236, 30, 'Kirim ke Spreadsheet (+2 Foto)', '#00529B', '#ffffff', undefined, 10);
    drawButton(ctx, mcX + 280, bodyY + 236, 198, 30, 'Tarik dari Spreadsheet', '#eff6ff', '#003B73', '#bfdbfe', 10);
    drawButton(ctx, mcX + 488, bodyY + 236, 126, 30, 'Cek Koneksi', '#ffffff', '#00529B', '#93c5fd', 10);

    roundRect(ctx, mcX + 34, bodyY + 275, mcW - 70, 50, 8, '#ecfdf5', '#6ee7b7', 1);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('✓ Short link otomatis ditelusuri · Apps Script v3.5 aktif! · Siap kirim 2 foto ke Drive.', mcX + 46, bodyY + 296);
    ctx.fillStyle = '#047857';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Aset 23 kolom (incl. Kode Yayasan) + Log_Aktivitas + foto Drive · Peringatan otomatis bila < v3.5', mcX + 46, bodyY + 314);
    drawBadge(ctx, mcX + 28, bodyY + 140, '2');

    // Excel Kosongan & Database Card
    roundRect(ctx, mcX + 18, bodyY + 346, mcW - 36, 118, 11, '#ecfdf5', '#a7f3d0', 1.2);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('Unduh File Excel Database (8-Tab) & Kosongan 6-Tab (.xlsx) — MAS.T3R', mcX + 34, bodyY + 368);
    ctx.fillStyle = '#334155';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('• Excel Database: 6 tab inti (Aset 23 kolom incl. Kode Yayasan & Log_Aktivitas) + Rekap_Nama_Aset & Jadwal_Servis (@).', mcX + 34, bodyY + 390);
    drawButton(ctx, mcX + 34, bodyY + 410, 200, 34, 'Unduh Excel Kosongan', '#ffffff', '#065f46', '#6ee7b7', 10.5);
    drawButton(ctx, mcX + 244, bodyY + 410, 212, 34, 'Unduh Excel Database (.xlsx)', '#059669', '#ffffff', undefined, 10.5);
    drawBadge(ctx, mcX + 28, bodyY + 346, '3');

    // Bottom reliability strip
    const spFootY = bodyY + 482;
    roundRect(ctx, mcX, spFootY, mcW, 58, 11, '#eff6ff', '#93c5fd', 1.2);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Dukungan Short Link (s.id / bit.ly), Apps Script v3.5, Kode Yayasan, Log_Aktivitas & Foto Drive', mcX + 14, spFootY + 21);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Short link otomatis diselesaikan di server · Update script: Terapkan -> Kelola deployment -> Edit -> Versi baru.', mcX + 14, spFootY + 42);
  } else if (sectionId === 'pengaturan') {
    roundRect(ctx, mcX, bodyY, mcW, 136, 12, '#fff1f2', '#fecdd3', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.fillText('Pengaturan Umum (Ringkas — Tema Biru Ciri Khas Tarakanita)', mcX + 16, bodyY + 24);
    roundRect(ctx, mcX + 16, bodyY + 38, 190, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(`Nama App: ${brandName}`, mcX + 26, bodyY + 57);
    roundRect(ctx, mcX + 216, bodyY + 38, 234, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillText(displaySchool, mcX + 228, bodyY + 57);
    roundRect(ctx, mcX + 460, bodyY + 38, 174, 30, 8, '#ffffff', '#cbd5e1', 1);
    ctx.fillText('Pengingat Servis: 14 Hari', mcX + 470, bodyY + 57);
    drawButton(ctx, mcX + 644, bodyY + 38, 114, 30, 'Tema Terang', '#ffffff', '#00529B', '#93c5fd', 10);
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
    drawButton(ctx, mcX + 92, bodyY + 240, 148, 30, 'Unggah Logo Baru', '#ffffff', '#00529B', '#bfdbfe', 10);
    drawButton(ctx, mcX + 248, bodyY + 240, 144, 30, 'Gunakan Bawaan', '#f1f5f9', '#475569', '#cbd5e1', 10);
    drawBadge(ctx, mcX + 16, bodyY + 148, '2');

    const rX = mcX + halfW + 14;
    roundRect(ctx, rX, bodyY + 148, halfW, 172, 12, '#eff6ff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.fillText('Default Kode Aset & Kode Ruangan', rX + 16, bodyY + 172);

    roundRect(ctx, rX + 16, bodyY + 184, halfW - 32, 54, 9, '#ffffff', '#bfdbfe', 1);
    ctx.fillStyle = '#00529B';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Prefix Aset: INV-SKL  →  INV-SKL-0037', rX + 26, bodyY + 204);
    drawButton(ctx, rX + 16, bodyY + 212, halfW - 32, 24, 'Sesuaikan Kode Aset (Deteksi Tertinggi)', '#eff6ff', '#00529B', '#93c5fd', 9.5);

    roundRect(ctx, rX + 16, bodyY + 248, halfW - 32, 54, 9, '#ffffff', '#bfdbfe', 1);
    ctx.fillStyle = '#00529B';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Prefix Ruangan: R  →  R-0019 (Sinkron)', rX + 26, bodyY + 268);
    drawButton(ctx, rX + 26, bodyY + 276, 194, 22, 'Reset Nomor Ruangan ke 0000', '#fff1f2', '#be123c', '#fda4af', 9.5);

    roundRect(ctx, mcX, bodyY + 332, mcW, 138, 12, '#eff6ff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.fillText('Pejabat & TTD Laporan: Upload Gambar Barcode TTD (PNG/JPG) atau QR Otomatis', mcX + 16, bodyY + 356);
    roundRect(ctx, mcX + 16, bodyY + 368, 72, 72, 9, '#ffffff', '#60a5fa', 1.1);
    roundRect(ctx, mcX + 26, bodyY + 378, 52, 52, 5, '#0f172a');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mcX + 32, bodyY + 384, 14, 14);
    ctx.fillRect(mcX + 58, bodyY + 384, 14, 14);
    ctx.fillRect(mcX + 32, bodyY + 410, 14, 14);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Mode Aktif: Barcode QR TTD (Kepala Sekolah · Wakasek Sarpras · Admin)', mcX + 102, bodyY + 384);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Unggah gambar Barcode/QR TTD pribadi tiap pejabat atau pakai QR verifikasi otomatis.', mcX + 102, bodyY + 402);
    drawButton(ctx, mcX + 102, bodyY + 414, 212, 28, 'Upload Barcode TTD (PNG/JPG)', '#003B73', '#ffffff', undefined, 10);
    drawButton(ctx, mcX + 322, bodyY + 414, 168, 28, 'Pakai QR Otomatis', '#ffffff', '#00529B', '#bfdbfe', 10);
    drawButton(ctx, mcX + 498, bodyY + 414, 198, 28, 'Simpan Nama & TTD Pejabat', '#00529B', '#ffffff', undefined, 10);
    drawBadge(ctx, mcX + 16, bodyY + 332, '3');

    // 375px responsive layout & dark mode highlight strip (y = 594..656, h = 62)
    const setFootY = bodyY + 478;
    roundRect(ctx, mcX, setFootY, mcW, 62, 11, '#fff1f2', '#fda4af', 1.2);
    ctx.fillStyle = '#881337';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Tata Letak Responsif Ponsel (375px) & Tema Gelap Menyeluruh', mcX + 14, setFootY + 22);
    ctx.fillStyle = '#be123c';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Kolom Prefix & Nomor Urut tersusun vertikal rapi di layar HP sempit (375px) tanpa bertumpukan atau melebar keluar layar.', mcX + 14, setFootY + 40);
    ctx.fillText('• Tema Gelap otomatis menyesuaikan seluruh kartu, tabel, dialog laci bawah, dan tombol agar kontras tetap nyaman.', mcX + 14, setFootY + 54);
  } else if (sectionId === 'akun-sync') {
    roundRect(ctx, mcX, bodyY, mcW, 474, 13, '#ffffff', '#f5d0fe', 1.2);
    roundRect(ctx, mcX, bodyY, mcW, 124, 13, '#fdf4ff', '#f5d0fe', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Manajemen Pengguna, Nomor WhatsApp & Hapus Akun 1-Klik', mcX + 16, bodyY + 26);
    drawButton(ctx, mcX + mcW - 208, bodyY + 9, 192, 28, 'Kirim Pengguna ke Sheets', '#00529B', '#ffffff', undefined, 10);

    const roleCards = [
      { title: 'Admin', desc: 'Penuh + Kelola User + Panduan', bg: '#ffe4e6', fg: '#be123c' },
      { title: 'Wakasek Sarpras (WKS)', desc: 'Reset Pass + DB + Panduan', bg: '#ede9fe', fg: '#6d28d9' },
      { title: 'Petugas Sarpras', desc: 'Aset/Servis + Drive + Panduan', bg: '#dbeafe', fg: '#00529B' },
      { title: 'Kepala Sekolah', desc: 'Beranda + Laporan + Panduan', bg: '#d1fae5', fg: '#047857' },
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
    ctx.fillText('Tambah / Edit Akun (+ Cek Password, No. WA & Hapus Akun 1-Klik) — 9 Kolom', mcX + 32, bodyY + 158);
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
    drawButton(ctx, mcX + 732, bodyY + 170, 134, 32, 'Edit Nama/Email/WA', '#eff6ff', '#00529B', '#bfdbfe', 10);

    roundRect(ctx, mcX + 32, bodyY + 214, mcW - 64, 32, 8, '#ecfdf5', '#6ee7b7', 1);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('✓ Minimal 6 karakter   ·   ✓ Cek password cocok   ·   ✓ Konfirmasi hapus akun langsung selesai 1-klik', mcX + 46, bodyY + 234);

    roundRect(ctx, mcX + 32, bodyY + 256, mcW - 64, 48, 8, '#ffffff', '#e2e8f0', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Petugas Sarpras  ·  sarpras@sekolah.sch.id  ·  WA: 081234567890', mcX + 46, bodyY + 276);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Status: Aktif · Klik "Hapus Akun" cukup 1 klik (modal langsung tertutup)', mcX + 46, bodyY + 294);
    drawButton(ctx, mcX + mcW - 358, bodyY + 267, 106, 25, 'Reset Password', '#fffbeb', '#b45309', '#fcd34d', 9.5);
    drawButton(ctx, mcX + mcW - 244, bodyY + 267, 88, 25, 'Edit Akun', '#eff6ff', '#00529B', '#bfdbfe', 9.5);
    drawButton(ctx, mcX + mcW - 148, bodyY + 267, 100, 25, 'Hapus (1-Klik)', '#fff1f2', '#be123c', '#fda4af', 9.5);
    drawBadge(ctx, mcX + 26, bodyY + 136, '2');

    roundRect(ctx, mcX + 16, bodyY + 332, mcW - 32, 128, 11, '#eff6ff', '#bfdbfe', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12.5px Inter, system-ui, sans-serif';
    ctx.fillText('Menu Ikon Pengguna: Edit Profil, Nomor WhatsApp (Buka Chat) & Ubah Password', mcX + 32, bodyY + 356);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Klik ikon Pengguna di pojok kanan atas untuk mengedit Nama, Email & Nomor WhatsApp pribadi.', mcX + 32, bodyY + 380);
    ctx.fillText('• Identitas Email & Nomor WA profil dipakai sebagai pengirim saat mengirim laporan via Apps Script.', mcX + 32, bodyY + 400);
    drawButton(ctx, mcX + 32, bodyY + 414, 152, 28, 'Edit Profil & WA', '#00529B', '#ffffff', undefined, 10);
    drawButton(ctx, mcX + 194, bodyY + 414, 138, 28, 'Buka Chat WA ↗', '#ecfdf5', '#065f46', '#6ee7b7', 10);
    drawButton(ctx, mcX + 342, bodyY + 414, 174, 28, 'Ubah Password Pribadi', '#ffffff', '#00529B', '#bfdbfe', 10);
    drawButton(ctx, mcX + 526, bodyY + 414, 186, 28, 'Keluar Akun (Konfirmasi HP)', '#fff1f2', '#be123c', '#fecdd3', 9.5);
    drawBadge(ctx, mcX + 26, bodyY + 332, '3');

    // Mobile bottom-sheet dialog 44px, 1-click deletion & mobile logout/exit confirmation strip (y = 598..656, h = 58)
    const akFootY = bodyY + 482;
    roundRect(ctx, mcX, akFootY, mcW, 58, 11, '#fdf4ff', '#e879f9', 1.2);
    ctx.fillStyle = '#701a75';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Dialog Laci Bawah HP (≥44px), Hapus 1-Klik & Konfirmasi Keluar Akun / Aplikasi', mcX + 14, akFootY + 21);
    ctx.fillStyle = '#86198f';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Modal akun bergaya bottom-sheet 44px di HP. · • Menekan "Keluar Akun" maupun Back di HP memunculkan konfirmasi keluar.', mcX + 14, akFootY + 42);
  } else if (sectionId === 'backup') {
    roundRect(ctx, mcX, bodyY, mcW, 156, 13, '#f0f9ff', '#bae6fd', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 15.5px Inter, system-ui, sans-serif';
    ctx.fillText('Backup & Restore Data (.json / Excel 6-Tab) & Riwayat Aktivitas', mcX + 16, bodyY + 28);
    drawButton(ctx, mcX + mcW - 234, bodyY + 10, 218, 28, '14 foto tersimpan di Drive', '#ecfdf5', '#065f46', '#6ee7b7', 10);

    const stats = [
      { label: 'Ruangan', val: '18', bg: '#fffbeb', bd: '#fde68a' },
      { label: 'Aset', val: '142', bg: '#eff6ff', bd: '#bfdbfe' },
      { label: 'Log Servis', val: '24', bg: '#f5f3ff', bd: '#ddd6fe' },
      { label: 'Aktivitas', val: '128', bg: '#ecfdf5', bd: '#a7f3d0' },
      { label: 'Estimasi File', val: '1.2 MB', bg: '#ffffff', bd: '#bae6fd' },
    ];
    const sw = (mcW - 80) / 5;
    stats.forEach((s, i) => {
      const sx = mcX + 16 + i * (sw + 12);
      roundRect(ctx, sx, bodyY + 50, sw, 82, 10, s.bg, s.bd, 1.1);
      ctx.fillStyle = '#475569';
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.fillText(s.label, sx + 12, bodyY + 74);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px Inter, system-ui, sans-serif';
      ctx.fillText(s.val, sx + 12, bodyY + 106);
    });
    drawBadge(ctx, mcX + 18, bodyY + 48, '1');

    const cW = (mcW - 16) / 2;
    roundRect(ctx, mcX, bodyY + 170, cW, 298, 13, '#f0f9ff', '#bae6fd', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.fillText('1. Buat Backup Data Lengkap (.json)', mcX + 18, bodyY + 204);
    ctx.fillStyle = '#475569';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText('• Backup .json: ruangan, aset, foto penuh, TTD, akun & Log_Aktivitas', mcX + 18, bodyY + 236);
    ctx.fillText('• Riwayat waktu backup terakhir tersimpan permanen antar sesi', mcX + 18, bodyY + 258);
    ctx.fillText('• Ekspor Excel 6-Tab/8-Tab tersedia di Kelola Database', mcX + 18, bodyY + 280);
    roundRect(ctx, mcX + 18, bodyY + 300, cW - 36, 36, 8, '#ffffff', '#7dd3fc', 1);
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.fillText('Terakhir Backup: 30 Nov 2026, 09:15 (Tersimpan Antar Sesi)', mcX + 30, bodyY + 322);
    drawButton(ctx, mcX + 18, bodyY + 372, cW - 36, 40, 'Unduh Backup JSON Lengkap (.json)', '#0284c7', '#ffffff', undefined, 11);
    drawBadge(ctx, mcX + 18, bodyY + 170, '2');

    const rX = mcX + cW + 16;
    roundRect(ctx, rX, bodyY + 170, cW, 298, 13, '#ffffff', '#cbd5e1', 1.2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.fillText('2. Restore / Pulihkan Data (.json / .xlsx / .XLSX)', rX + 18, bodyY + 204);
    roundRect(ctx, rX + 18, bodyY + 232, cW - 36, 120, 11, '#fffbeb', '#f59e0b', 1.2);
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 11.5px Inter, system-ui, sans-serif';
    ctx.fillText('Pilih File Backup (.json) atau Excel 6-Tab (.xlsx/.XLSX)', rX + 42, bodyY + 294);
    ctx.fillStyle = '#475569';
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillText('Pilih Mode: Timpa Semua Data atau Gabung (Merge)', rX + 18, bodyY + 398);
    drawBadge(ctx, rX + 18, bodyY + 170, '3');

    // Bottom Log_Aktivitas & case-insensitive restore strip (y = 592..656, h = 64)
    const bkFootY = bodyY + 476;
    roundRect(ctx, mcX, bkFootY, mcW, 64, 11, '#f0f9ff', '#7dd3fc', 1.2);
    ctx.fillStyle = '#0c4a6e';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Riwayat Aktivitas Aplikasi (Log_Aktivitas) & Restore Aman Case-Insensitive', mcX + 14, bkFootY + 22);
    ctx.fillStyle = '#0369a1';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Panel Riwayat Aktivitas di bawah halaman memuat pencarian & filter 10 kategori untuk jejak tindakan pengguna.', mcX + 14, bkFootY + 40);
    ctx.fillText('• Restore mendeteksi .json/.xlsx/.XLSX termasuk tab Log_Aktivitas serta menjaga log lokal pada backup versi lama.', mcX + 14, bkFootY + 55);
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
    ctx.fillText('Ekspor 11 Mode Laporan & Kirim Email / WhatsApp (Apps Script v3.5)', mcX + 16, bodyY + 22);
    ctx.fillStyle = '#475569';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText(
      'Kolom Kode Yayasan, Nama Barang & Merek terpisah · Pratinjau PDF / Buat 1 Lembar · Kartu Servis Massal.',
      mcX + 16,
      bodyY + 39
    );
    drawButton(ctx, mcX + 16, bodyY + 47, 196, 28, 'Cetak Rekap Per Ruangan (PDF)', '#00529B', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 218, bodyY + 47, 158, 28, 'Cetak Barcode (T&J 121)', '#ffffff', '#6d28d9', '#ddd6fe', 9.5);
    drawButton(ctx, mcX + 382, bodyY + 47, 134, 28, 'Kartu Servis Massal', '#059669', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 522, bodyY + 47, 166, 28, 'Atur Nama & TTD Pejabat', '#7c3aed', '#ffffff', undefined, 9.5);
    drawBadge(ctx, mcX + 16, bodyY + 47, '1');

    const modes = [
      '1. Laporan Per Ruangan',
      '2. Cetak Rekap Per Ruangan',
      '3. Semua Aset & Kategori',
      '4. Rekap Per Kategori Aset',
      '5. Per Tanggal & 6. Rekap Nama',
      '7. Stock Opname Audit (11 Mode)',
      '8. Laporan Perawatan Rutin',
      '9. Riwayat & Biaya Servis',
      '10. Rusak · 11. Aset Lama (Rp 0)',
    ];
    const modeColW = Math.floor((mcW - 48) / 3);
    modes.forEach((m, i) => {
      const mx = mcX + 16 + (i % 3) * (modeColW + 8);
      const my = bodyY + 87 + Math.floor(i / 3) * 22;
      drawButton(
        ctx,
        mx,
        my,
        modeColW,
        19,
        m,
        i === 0 ? '#f5f3ff' : '#ffffff',
        i === 0 ? '#6d28d9' : '#334155',
        i === 0 ? '#7c3aed' : '#cbd5e1',
        9
      );
    });

    roundRect(ctx, mcX + 16, bodyY + 154, mcW - 32, 62, 9, '#f8fafc', '#e2e8f0', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Pilih Kolom Laporan (Kode Aset, Kd. Yayasan, Nama & Merek Terpisah):', mcX + 28, bodyY + 170);
    drawButton(ctx, mcX + mcW - 330, bodyY + 158, 100, 22, 'Ringkas Portrait', '#ffffff', '#334155', '#cbd5e1', 9.5);
    drawButton(ctx, mcX + mcW - 222, bodyY + 158, 72, 22, 'Standar', '#ffffff', '#334155', '#cbd5e1', 9.5);
    drawButton(ctx, mcX + mcW - 142, bodyY + 158, 94, 22, 'Semua Kolom', '#ffffff', '#334155', '#cbd5e1', 9.5);

    ['No', 'Kode Aset', 'Kd. Yayasan', 'Nama Barang', 'Merek / Tipe', 'Jumlah', 'Kondisi', 'Total Nilai'].forEach((col, i) => {
      drawButton(ctx, mcX + 28 + i * 106, bodyY + 186, 98, 23, col, '#7c3aed', '#ffffff', undefined, 9.0);
    });
    drawBadge(ctx, mcX + 24, bodyY + 150, '2');

    roundRect(ctx, mcX + 16, bodyY + 221, 456, 71, 10, '#f5f3ff', '#ddd6fe', 1);
    ctx.fillStyle = '#5b21b6';
    ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('FORMAT PDF HALAMAN (A4 PORTRAIT):', mcX + 28, bodyY + 240);
    drawButton(ctx, mcX + 28, bodyY + 250, 126, 29, 'Pratinjau PDF', '#ffffff', '#5b21b6', '#c4b5fd', 9.3);
    drawButton(ctx, mcX + 160, bodyY + 250, 134, 29, 'Cetak Normal', '#ffffff', '#334155', '#cbd5e1', 9.3);
    drawButton(ctx, mcX + 300, bodyY + 250, 158, 29, 'Buat 1 Lembar', '#7c3aed', '#ffffff', undefined, 9.3);

    // 2 rows × 2 columns right-aligned action buttons + full-width Simpan Rekap ke Tab Sheet
    const rColW = (mcW - 498) / 2;
    const rColX1 = mcX + 482;
    const rColX2 = rColX1 + rColW + 8;
    drawButton(ctx, rColX1, bodyY + 221, rColW, 22, 'Unduh PDF (1 Lbr)', '#7c3aed', '#ffffff', undefined, 9.5);
    drawButton(ctx, rColX2, bodyY + 221, rColW, 22, 'Unduh Excel (.xlsx)', '#ecfdf5', '#065f46', '#059669', 9.5);
    drawButton(ctx, rColX1, bodyY + 246, rColW, 22, 'Kirim Email', '#00529B', '#ffffff', undefined, 9.5);
    drawButton(ctx, rColX2, bodyY + 246, rColW, 22, 'Kirim WhatsApp', '#16a34a', '#ffffff', undefined, 9.5);
    drawButton(ctx, rColX1, bodyY + 271, rColW * 2 + 8, 21, 'Simpan Rekap ke Tab Sheet (Rekap_Laporan)', '#eff6ff', '#00529B', '#00529B', 9.5);
    drawBadge(ctx, rColX2 + rColW - 10, bodyY + 221, '2');

    roundRect(ctx, mcX + 16, bodyY + 298, mcW - 32, 166, 11, '#ffffff', '#cbd5e1', 1.1);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(mcX + 17, bodyY + 299, mcW - 34, 28);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Pratinjau Laporan — Lab Komputer 1', mcX + 30, bodyY + 317);
    drawButton(ctx, mcX + 358, bodyY + 302, 96, 21, 'Total: 28 unit', '#f1f5f9', '#334155', '#cbd5e1', 9);
    drawButton(ctx, mcX + 462, bodyY + 302, 84, 21, 'Baik: 26', '#ecfdf5', '#065f46', '#a7f3d0', 9);
    drawButton(ctx, mcX + 554, bodyY + 302, 106, 21, 'Perhatian: 2', '#fffbeb', '#92400e', '#fde68a', 9);
    drawButton(ctx, mcX + 668, bodyY + 302, 174, 21, 'Buka Sheet (#gid Rekap)', '#00529B', '#ffffff', undefined, 9);
    drawBadge(ctx, mcX + 26, bodyY + 296, '3');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(mcX + 17, bodyY + 327, mcW - 34, 21);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 9.3px Inter, system-ui, sans-serif';
    ctx.fillText('No', mcX + 30, bodyY + 341);
    ctx.fillText('Kode Aset', mcX + 58, bodyY + 341);
    ctx.fillText('Kd. Yayasan', mcX + 158, bodyY + 341);
    ctx.fillText('Nama Barang', mcX + 264, bodyY + 341);
    ctx.fillText('Merek / Tipe', mcX + 414, bodyY + 341);
    ctx.fillText('Jumlah', mcX + 540, bodyY + 341);
    ctx.fillText('Kondisi', mcX + 610, bodyY + 341);
    ctx.fillText('Total Nilai', mcX + 716, bodyY + 341);

    const repRows = [
      { no: '1', code: 'INV-SKL-0002', yys: '012/YYS/26', name: 'Komputer All-in-One', brand: 'Lenovo ThinkCentre', qty: '24 unit', cond: 'Baik', val: 'Rp 120.000.000' },
      { no: '2', code: 'INV-SKL-0008', yys: '008/YYS/26', name: 'Switch Gigabit 24P', brand: 'TP-Link TL-SG1024', qty: '2 unit', cond: 'Baik', val: 'Rp 8.500.000' },
    ];
    repRows.forEach((rw, idx) => {
      const ry = bodyY + 353 + idx * 27;
      ctx.fillStyle = '#475569';
      ctx.font = '600 9.8px Inter, system-ui, sans-serif';
      ctx.fillText(rw.no, mcX + 30, ry + 14);
      ctx.fillStyle = '#00529B';
      ctx.font = 'bold 9.8px monospace';
      ctx.fillText(rw.code, mcX + 58, ry + 14);
      ctx.fillStyle = '#4338ca';
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText(rw.yys, mcX + 158, ry + 14);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.fillText(rw.name, mcX + 264, ry + 14);
      ctx.fillStyle = '#475569';
      ctx.font = '500 9.8px Inter, system-ui, sans-serif';
      ctx.fillText(rw.brand, mcX + 414, ry + 14);
      ctx.fillStyle = '#334155';
      ctx.font = '500 9.8px Inter, system-ui, sans-serif';
      ctx.fillText(rw.qty, mcX + 540, ry + 14);
      ctx.fillStyle = rw.cond === 'Baik' ? '#059669' : '#d97706';
      ctx.font = 'bold 9.8px Inter, system-ui, sans-serif';
      ctx.fillText(rw.cond, mcX + 610, ry + 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(rw.val, mcX + 716, ry + 14);
    });

    // Confirmation prompt preview strip at bottom of reports card
    roundRect(ctx, mcX + 26, bodyY + 414, mcW - 52, 39, 9, '#f5f3ff', '#7c3aed', 1.3);
    ctx.fillStyle = '#4c1d95';
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.fillText('Konfirmasi & Verifikasi: Simpan Rekap_Laporan memvalidasi Apps Script v3.5 / OAuth + tautan #gid tab.', mcX + 40, bodyY + 437);
    drawButton(ctx, mcX + mcW - 210, bodyY + 422, 74, 24, 'Batal', '#ffffff', '#475569', '#cbd5e1', 9.5);
    drawButton(ctx, mcX + mcW - 128, bodyY + 422, 94, 24, 'Ya, Simpan', '#00529B', '#ffffff', undefined, 9.5);

    // Bottom mobile bottom-sheet confirmation & checklist/HTTPS WA proxy strip
    const repFootY = bodyY + 482;
    roundRect(ctx, mcX, repFootY, mcW, 58, 11, '#f5f3ff', '#c4b5fd', 1.2);
    ctx.fillStyle = '#4c1d95';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('PDF A4 Anti-Tumpuk, Checklist Bulanan (28–31 Hari) & Tab Rekap_Laporan', mcX + 14, repFootY + 21);
    ctx.fillStyle = '#5b21b6';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Form Checklist A4 (satuan/terpilih/semua ruang + pilih Bulan 28–31 hr) & Simpan Rekap_Laporan (#gid).   ·   • Kop, tabel & 3 TTD anti-tumpuk.', mcX + 14, repFootY + 42);
  } else if (sectionId === 'detail-servis') {
    roundRect(ctx, mcX, bodyY, mcW, 476, 13, '#ffffff', '#bfdbfe', 1.2);

    // Header
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mcX + 1, bodyY + 1, mcW - 2, 54, [12, 12, 0, 0]);
    ctx.fillStyle = '#eff6ff';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Detail Aset & Kartu Servis — Proyektor LCD Epson EB-X500', mcX + 16, bodyY + 24);
    ctx.fillStyle = '#00529B';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.fillText('INV-SKL-0036 · YYS: 012/YYS-TAR/2026 · Ruang Kelas X-A (R-0017) · Servis: 15 Mar 2027', mcX + 16, bodyY + 42);
    drawButton(ctx, mcX + mcW - 280, bodyY + 13, 132, 28, 'Kartu Servis PDF', '#003B73', '#ffffff', undefined, 10);
    drawButton(ctx, mcX + mcW - 140, bodyY + 13, 124, 28, 'Label QR Aset', '#ffffff', '#00529B', '#93c5fd', 10);

    // Left column: Photo & Specs
    const dLeftW = 350;
    roundRect(ctx, mcX + 16, bodyY + 66, dLeftW, 396, 11, '#f8fafc', '#e2e8f0', 1.1);
    roundRect(ctx, mcX + 30, bodyY + 80, dLeftW - 28, 152, 10, '#ffffff', '#cbd5e1', 1);
    roundRect(ctx, mcX + 46, bodyY + 98, dLeftW - 60, 96, 8, '#eff6ff');
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Kamera HP Auto-Kompres (25MB -> 5MB)', mcX + 30 + (dLeftW - 28) / 2, bodyY + 140);
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('Tersimpan di Drive Foto_Aset · Siap dikirim 1 foto', mcX + 30 + (dLeftW - 28) / 2, bodyY + 160);
    ctx.textAlign = 'left';
    drawButton(ctx, mcX + 44, bodyY + 200, 140, 24, 'Kamera / Galeri Foto', '#00529B', '#ffffff', undefined, 9.5);
    drawButton(ctx, mcX + 192, bodyY + 200, 126, 24, 'Kirim ke Drive', '#d97706', '#ffffff', undefined, 9.5);
    drawBadge(ctx, mcX + 26, bodyY + 76, '1');

    const specs = [
      ['Merek / Tipe', 'Epson EB-X500 XGA'],
      ['Jumlah & Satuan', '1 Unit'],
      ['Harga / Nilai', 'Rp 6.850.000'],
      ['Interval Servis', '180 Hari (6 Bulan)'],
      ['Kondisi Saat Ini', 'Baik (Terawat)'],
    ];
    specs.forEach((sp, i) => {
      const sy = bodyY + 252 + i * 38;
      roundRect(ctx, mcX + 30, sy, dLeftW - 28, 32, 7, '#ffffff', '#e2e8f0', 1);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(sp[0], mcX + 42, sy + 20);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(sp[1], mcX + dLeftW - 10, sy + 20);
      ctx.textAlign = 'left';
    });

    // Right column: Quick Maintenance Form & History Table
    const dRightX = mcX + dLeftW + 28;
    const dRightW = mcW - dLeftW - 44;

    roundRect(ctx, dRightX, bodyY + 66, dRightW, 168, 11, '#ecfdf5', '#a7f3d0', 1.1);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Catat Servis / Perawatan Baru (Teknisi Internal / Pihak Ke-3)', dRightX + 16, bodyY + 88);
    drawBadge(ctx, dRightX + dRightW - 16, bodyY + 74, '2');

    const fHalf = (dRightW - 44) / 2;
    roundRect(ctx, dRightX + 16, bodyY + 100, fHalf, 28, 7, '#ffffff', '#cbd5e1', 1);
    ctx.fillStyle = '#334155';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Tanggal: 01 Des 2026  ·  Jenis: Rutin ▾', dRightX + 26, bodyY + 118);

    roundRect(ctx, dRightX + 28 + fHalf, bodyY + 100, fHalf, 28, 7, '#ffffff', '#cbd5e1', 1);
    ctx.fillText('Teknisi: CV Mitra Proyektor (Pihak Ke-3)', dRightX + 38 + fHalf, bodyY + 118);

    roundRect(ctx, dRightX + 16, bodyY + 136, fHalf, 28, 7, '#ffffff', '#cbd5e1', 1);
    ctx.fillText('Biaya Servis: Rp 175.000', dRightX + 26, bodyY + 154);

    roundRect(ctx, dRightX + 28 + fHalf, bodyY + 136, fHalf, 28, 7, '#ffffff', '#cbd5e1', 1);
    ctx.fillText('Kondisi Hasil: Baik ▾', dRightX + 38 + fHalf, bodyY + 154);

    roundRect(ctx, dRightX + 16, bodyY + 172, dRightW - 196, 46, 7, '#ffffff', '#cbd5e1', 1);
    ctx.fillText('Catatan: Pembersihan filter debu, kalibrasi fokus & cek lampu (240 jam).', dRightX + 26, bodyY + 199);
    drawButton(ctx, dRightX + dRightW - 170, bodyY + 177, 154, 36, 'Simpan Log Servis', '#059669', '#ffffff', undefined, 10.5);

    // Log History List
    roundRect(ctx, dRightX, bodyY + 244, dRightW, 218, 11, '#ffffff', '#cbd5e1', 1.1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillText('Riwayat Perawatan & Log Servis Kronologis', dRightX + 16, bodyY + 266);
    drawBadge(ctx, dRightX + 12, bodyY + 244, '3');

    const logsDemo = [
      { dt: '01 Des 2026', tp: 'Rutin', tech: 'CV Mitra Proyektor', cost: 'Rp 175.000', res: 'Baik', note: 'Pembersihan filter & kalibrasi fokus' },
      { dt: '04 Jun 2026', tp: 'Inspeksi', tech: 'Tim Sarpras Sekolah', cost: 'Rp 0', res: 'Baik', note: 'Pengecekan kabel HDMI & bracket plafon' },
      { dt: '12 Jan 2026', tp: 'Perbaikan', tech: 'Service Center Epson', cost: 'Rp 450.000', res: 'Baik', note: 'Penggantian kipas pendingin internal' },
    ];
    logsDemo.forEach((lg, i) => {
      const ly = bodyY + 280 + i * 56;
      roundRect(ctx, dRightX + 14, ly, dRightW - 28, 48, 8, '#f8fafc', '#e2e8f0', 1);
      ctx.fillStyle = '#00529B';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(lg.dt, dRightX + 24, ly + 18);
      roundRect(ctx, dRightX + 112, ly + 6, 64, 17, 5, '#eff6ff', '#bfdbfe', 1);
      ctx.fillStyle = '#003B73';
      ctx.font = 'bold 9px Inter, system-ui, sans-serif';
      ctx.fillText(lg.tp, dRightX + 122, ly + 18);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px Inter, system-ui, sans-serif';
      ctx.fillText(`${lg.tech}  ·  ${lg.cost}`, dRightX + 188, ly + 18);
      ctx.fillStyle = '#475569';
      ctx.font = '500 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(lg.note, dRightX + 24, ly + 37);
      drawButton(ctx, dRightX + dRightW - 102, ly + 12, 74, 22, lg.res, '#ecfdf5', '#065f46', '#a7f3d0', 9.5);
    });

    const dtFootY = bodyY + 482;
    roundRect(ctx, mcX, dtFootY, mcW, 58, 11, '#eff6ff', '#93c5fd', 1.2);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Kamera HP Auto-Kompres (25 MB -> ≤ 5 MB), Drive Foto_Aset & Kartu Servis A4', mcX + 14, dtFootY + 21);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Foto kamera langsung s.d. 25 MB otomatis dikecilkan ke maks. 5 MB sebelum dikirim ke Drive Foto_Aset. · • Kartu Servis PDF A4.', mcX + 14, dtFootY + 42);
  } else if (sectionId === 'pejabat-ttd') {
    roundRect(ctx, mcX, bodyY, mcW, 476, 13, '#ffffff', '#bfdbfe', 1.2);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mcX + 1, bodyY + 1, mcW - 2, 54, [12, 12, 0, 0]);
    ctx.fillStyle = '#eff6ff';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Pejabat Penandatangan Laporan & Pengaturan Tanda Tangan (TTD)', mcX + 16, bodyY + 24);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Muncul di kaki seluruh laporan PDF A4 resmi · Kota Penandatanganan: Semarang / Jakarta / Sesuai Sekolah', mcX + 16, bodyY + 42);
    drawButton(ctx, mcX + mcW - 216, bodyY + 13, 200, 28, 'Simpan Nama & TTD Pejabat', '#00529B', '#ffffff', undefined, 10);

    const officials = [
      {
        title: '1. Kepala Sekolah',
        name: 'Drs. Yohanes Budi Santoso, M.Pd',
        nip: 'NIP. 19720412 199802 1 003',
        mode: 'Barcode QR TTD (Upload Gambar Kustom)',
        modeTag: 'QR Upload',
        bg: '#eff6ff',
        bd: '#bfdbfe',
      },
      {
        title: '2. Wakil Kepala Sekolah Sarpras',
        name: 'Maria Clara Indrawati, S.T',
        nip: 'NIP. 19810918 200604 2 011',
        mode: 'Barcode QR TTD (QR Verifikasi Otomatis)',
        modeTag: 'QR Otomatis',
        bg: '#f0f9ff',
        bd: '#bae6fd',
      },
      {
        title: '3. Admin / Petugas Inventaris',
        name: 'Antonius Seno Pratomo, S.Kom',
        nip: 'NIK. 2019.04.018',
        mode: 'Upload Gambar TTD (PNG Transparan)',
        modeTag: 'Gambar TTD',
        bg: '#f8fafc',
        bd: '#cbd5e1',
      },
    ];

    const colW = (mcW - 56) / 3;
    officials.forEach((ofc, idx) => {
      const ox = mcX + 16 + idx * (colW + 12);
      const oy = bodyY + 68;
      roundRect(ctx, ox, oy, colW, 336, 11, ofc.bg, ofc.bd, 1.2);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px Inter, system-ui, sans-serif';
      ctx.fillText(ofc.title, ox + 14, oy + 24);

      roundRect(ctx, ox + 14, oy + 36, colW - 28, 30, 7, '#ffffff', '#cbd5e1', 1);
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillText(ofc.name, ox + 22, oy + 55);

      roundRect(ctx, ox + 14, oy + 74, colW - 28, 28, 7, '#ffffff', '#cbd5e1', 1);
      ctx.fillStyle = '#475569';
      ctx.font = '500 9.5px monospace';
      ctx.fillText(ofc.nip, ox + 22, oy + 92);

      ctx.fillStyle = '#334155';
      ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
      ctx.fillText('Pilih Jenis Tanda Tangan:', ox + 14, oy + 120);

      const mBtnW = (colW - 36) / 3;
      drawButton(ctx, ox + 14, oy + 128, mBtnW, 24, 'TTD Basah', '#ffffff', '#475569', '#cbd5e1', 8.5);
      drawButton(ctx, ox + 18 + mBtnW, oy + 128, mBtnW, 24, 'Gambar TTD', idx === 2 ? '#003B73' : '#ffffff', idx === 2 ? '#ffffff' : '#475569', idx === 2 ? undefined : '#cbd5e1', 8.5);
      drawButton(ctx, ox + 22 + mBtnW * 2, oy + 128, mBtnW, 24, 'Barcode QR', idx < 2 ? '#00529B' : '#ffffff', idx < 2 ? '#ffffff' : '#475569', idx < 2 ? undefined : '#cbd5e1', 8.5);

      roundRect(ctx, ox + 14, oy + 162, colW - 28, 124, 9, '#ffffff', '#cbd5e1', 1);
      if (idx < 2) {
        roundRect(ctx, ox + colW / 2 - 34, oy + 174, 68, 68, 6, '#0f172a');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + colW / 2 - 26, oy + 182, 16, 16);
        ctx.fillRect(ox + colW / 2 + 10, oy + 182, 16, 16);
        ctx.fillRect(ox + colW / 2 - 26, oy + 218, 16, 16);
        ctx.fillRect(ox + colW / 2 - 2, oy + 204, 12, 12);
      } else {
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox + 56, oy + 222);
        ctx.bezierCurveTo(ox + 92, oy + 178, ox + 132, oy + 242, ox + 184, oy + 196);
        ctx.stroke();
      }
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 9.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ofc.modeTag, ox + colW / 2, oy + 266);
      ctx.textAlign = 'left';

      drawButton(ctx, ox + 14, oy + 294, colW - 28, 28, idx === 0 ? 'Upload Barcode TTD (PNG/JPG)' : idx === 1 ? 'Pakai QR Otomatis / Upload QR' : 'Unggah Gambar TTD (PNG)', '#00529B', '#ffffff', undefined, 9.5);
    });
    drawBadge(ctx, mcX + 20, bodyY + 68, '1');
    drawBadge(ctx, mcX + 16 + colW + 12 + 20, bodyY + 196, '2');
    drawBadge(ctx, mcX + 16 + (colW + 12) * 2 + 20, bodyY + 362, '3');

    roundRect(ctx, mcX + 16, bodyY + 414, mcW - 32, 48, 9, '#f8fafc', '#e2e8f0', 1);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Kota & Format Pengesahan:  "Semarang, 01 Desember 2026"   ·   Susunan Kolom PDF: Kiri (Kepsek) · Tengah (Wakasek) · Kanan (Admin)', mcX + 30, bodyY + 442);

    const ttdFootY = bodyY + 482;
    roundRect(ctx, mcX, ttdFootY, mcW, 58, 11, '#eff6ff', '#bfdbfe', 1.2);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Fleksibel Untuk Tanda Tangan Basah, Stempel PNG, maupun Verifikasi QR Elektronik', mcX + 14, ttdFootY + 21);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Setiap pejabat bisa memakai jenis TTD berbeda.   ·   • Barcode TTD tersimpan di Backup JSON dan ikut tampil rapi di semua 11 mode laporan PDF.', mcX + 14, ttdFootY + 42);
  } else if (sectionId === 'aktivitas') {
    roundRect(ctx, mcX, bodyY, mcW, 476, 13, '#ffffff', '#a7f3d0', 1.2);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mcX + 1, bodyY + 1, mcW - 2, 58, [12, 12, 0, 0]);
    ctx.fillStyle = '#ecfdf5';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 14.5px Inter, system-ui, sans-serif';
    ctx.fillText('Riwayat Aktivitas Aplikasi (Log_Aktivitas) & Sinkron 2 Arah Spreadsheet', mcX + 16, bodyY + 24);
    ctx.fillStyle = '#047857';
    ctx.font = '500 10px Inter, system-ui, sans-serif';
    ctx.fillText('Tersimpan di IndexedDB v3 lokal · Disinkronkan ke Tab Log_Aktivitas (10 Kolom) Apps Script v3.5 & Excel 6-Tab', mcX + 16, bodyY + 42);
    drawButton(ctx, mcX + mcW - 196, bodyY + 14, 180, 28, '128 Aktivitas Tersimpan', '#059669', '#ffffff', undefined, 10);

    // Search + Filter Category Chips
    roundRect(ctx, mcX + 16, bodyY + 68, mcW - 32, 32, 8, '#f8fafc', '#cbd5e1', 1);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('🔍  Cari aktivitas berdasarkan pengguna, aksi, target ruangan/aset, atau detail...', mcX + 28, bodyY + 88);
    drawBadge(ctx, mcX + 24, bodyY + 66, '1');

    const cats = ['Semua', 'Akses', 'Aset', 'Ruangan', 'Checklist', 'Perawatan', 'Laporan', 'Pengguna', 'Backup', 'Sinkronisasi'];
    cats.forEach((cat, idx) => {
      const cx = mcX + 16 + idx * 89;
      drawButton(
        ctx,
        cx,
        bodyY + 108,
        83,
        24,
        cat,
        idx === 0 || idx === 4 ? '#00529B' : '#f1f5f9',
        idx === 0 || idx === 4 ? '#ffffff' : '#475569',
        idx === 0 || idx === 4 ? undefined : '#cbd5e1',
        9.2
      );
    });
    drawBadge(ctx, mcX + 16 + 4 * 89 + 41, bodyY + 108, '2');

    // Activity Rows
    const acts = [
      {
        cat: 'Checklist',
        catBg: '#ccfbf1',
        catFg: '#0f766e',
        action: 'Cetak Checklist Kebersihan Massal',
        target: '18 Ruangan · Desember 2026',
        detail: 'Mengunduh PDF A4 Checklist Kebersihan (Semua Ruangan, 31 kolom tanggal) dengan template otomatis per jenis ruang.',
        actor: 'Antonius Seno · Admin · 10:24',
      },
      {
        cat: 'Aset',
        catBg: '#e0e7ff',
        catFg: '#3730a3',
        action: 'Impor Batch Excel Aset (Auto-Prefix)',
        target: '24 Aset Baru',
        detail: '2 kode bentrok otomatis diberi prefix baru INV-SKL-IMP agar bebas tabrakan nomor di database lokal.',
        actor: 'Sari Wijaya · WKS · 09:50',
      },
      {
        cat: 'Laporan',
        catBg: '#ede9fe',
        catFg: '#5b21b6',
        action: 'Simpan Rekap ke Tab Sheet',
        target: 'Rekap_Laporan (#gid)',
        detail: 'Menulis rekap Laporan Per Ruangan ke tab Rekap_Laporan via Apps Script v3.5.',
        actor: 'Budi Santoso · Sarpras · 09:18',
      },
      {
        cat: 'Sinkronisasi',
        catBg: '#dcfce7',
        catFg: '#166534',
        action: 'Kirim ke Spreadsheet (+2 Foto Drive)',
        target: 'MAS.T3R Cloud Sheet',
        detail: 'Menyinkronkan 6 tab inti (Aset 23 kol & Log_Aktivitas) + 2 tab rekap & mengunggah 2 foto ke Drive Foto_Aset.',
        actor: 'Antonius Seno · Admin · 09:02',
      },
    ];

    acts.forEach((a, idx) => {
      const ay = bodyY + 144 + idx * 64;
      roundRect(ctx, mcX + 16, ay, mcW - 32, 56, 9, idx % 2 === 0 ? '#ffffff' : '#f8fafc', '#e2e8f0', 1);
      roundRect(ctx, mcX + 28, ay + 9, 76, 18, 5, a.catBg);
      ctx.fillStyle = a.catFg;
      ctx.font = 'bold 9px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(a.cat, mcX + 66, ay + 21);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px Inter, system-ui, sans-serif';
      ctx.fillText(a.action, mcX + 114, ay + 21);

      roundRect(ctx, mcX + 332, ay + 9, 178, 18, 5, '#eff6ff', '#bfdbfe', 1);
      ctx.fillStyle = '#00529B';
      ctx.font = 'bold 9px Inter, system-ui, sans-serif';
      ctx.fillText(a.target, mcX + 340, ay + 21);

      ctx.fillStyle = '#475569';
      ctx.font = '600 9.5px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(a.actor, mcX + mcW - 28, ay + 21);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#64748b';
      ctx.font = '500 9.5px Inter, system-ui, sans-serif';
      ctx.fillText(a.detail, mcX + 28, ay + 43);
    });

    // Sync Architecture Diagram Strip inside Card
    roundRect(ctx, mcX + 16, bodyY + 404, mcW - 32, 58, 10, '#eff6ff', '#93c5fd', 1.1);
    ctx.fillStyle = '#003B73';
    ctx.font = 'bold 11px Inter, system-ui, sans-serif';
    ctx.fillText('Alur Sinkronisasi Dua Arah Tab Log_Aktivitas (10 Kolom · Maks. 2.500 Entri Terbaru)', mcX + 30, bodyY + 425);
    ctx.fillStyle = '#00529B';
    ctx.font = '500 9.8px Inter, system-ui, sans-serif';
    ctx.fillText('IndexedDB v3 (activityLogs)  ⇄  Apps Script v3.5 / OAuth (Tab Log_Aktivitas)  ⇄  Backup JSON (.json) & Excel 6-Tab (.xlsx)', mcX + 30, bodyY + 445);
    drawBadge(ctx, mcX + mcW - 36, bodyY + 404, '3');

    const actFootY = bodyY + 482;
    roundRect(ctx, mcX, actFootY, mcW, 58, 11, '#ecfdf5', '#6ee7b7', 1.2);
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 10.5px Inter, system-ui, sans-serif';
    ctx.fillText('Tahan Offline, Bebas Duplikasi ID & Siap Tarik Ulang Lintas Perangkat', mcX + 14, actFootY + 21);
    ctx.fillStyle = '#047857';
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.fillText('• Menarik data dari Spreadsheet menggabungkan Log_Aktivitas cloud & lokal tanpa kehilangan riwayat.   ·   • Tidak memicu loop auto-sync.', mcX + 14, actFootY + 42);
  }

  return canvas.toDataURL('image/png');
}

import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  Code2,
  Download,
  FileSpreadsheet,
  Package,
  QrCode,
  Search,
  Sheet,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { AppSettings } from '../types/inventory';
import { APP_EXPANSION, APP_TAGLINE, DEFAULT_LOGO_PATH } from '../data/seedData';
import { GUIDE_FAQ_ITEMS, USER_GUIDE_SECTIONS } from '../data/userGuideData';
import { exportUserGuidePDF } from '../lib/guidePdf';

interface AboutViewProps {
  settings: AppSettings;
  onOpenGuide?: () => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ settings, onOpenGuide }) => {
  const [downloadingGuide, setDownloadingGuide] = useState(false);

  const features = [
    {
      icon: Package,
      title: 'Daftar Aset, Filter Kategori Ruangan, Edit Massal Kategori & Foto Kamera Auto-Kompres',
      desc: 'Dilengkapi Filter Kategori Ruangan berjenjang dengan Ruangan, Kategori Aset & Tahun/Nilai, Edit Massal lengkap (termasuk Kategori Aset Baru / ketik kategori baru, lokasi, kondisi, harga & jadwal servis), kompresi otomatis foto kamera HP (mentah s.d. 25 MB -> maks. 5 MB), Deteksi Konflik Penomoran impor batch Excel/Merge (prefix baru misal INV-SKL-IMP), tombol cepat "Catat Servis", Rekap Nama Sama, & Input Cepat 3 tahun.',
      badgeClass: 'bg-blue-100 text-[#00529B] border-blue-200',
    },
    {
      icon: Building2,
      title: 'Lokasi, Edit Massal Checklist Bulanan (28–31 Hari) & 11 Template Jenis Ruang',
      desc: 'Seluruh aksi ruangan terpadu dalam 1 tombol Action ▾. Dari Edit Massal maupun modal Checklist Kebersihan A4, cetak checklist satuan, ruangan terpilih, atau semua ruangan sekaligus dengan pemilih Bulan/Tahun agar kolom tanggal otomatis menyesuaikan 28/29/30/31 hari di lebar 182 mm (11 template jenis ruang + edit poin inline + impor auto-prefix).',
      badgeClass: 'bg-amber-100 text-amber-700 border-amber-200',
    },
    {
      icon: Smartphone,
      title: 'Beranda Multi-Warna, Ikon APK Baru & Konfirmasi Keluar di Handphone',
      desc: 'Setiap bagian Beranda tampil dengan aksen warna berbeda serta navigasi 11 menu desktop & 5-tombol handphone. Dilengkapi ikon launcher MAS.T3R baru (Web, PWA & APK Android) serta dialog konfirmasi keluar di handphone — baik saat menekan tombol Kembali perangkat untuk keluar aplikasi maupun saat menekan tombol Keluar Akun.',
      badgeClass: 'bg-sky-100 text-[#00529B] border-sky-200',
    },
    {
      icon: Wrench,
      title: 'Menu Navigasi Berbeda Warna, Kartu Sinkronisasi & Pejabat Barcode TTD',
      desc: 'Setiap menu di bilah samping & sub-pengaturan memiliki identitas warna tersendiri (Beranda Biru, Aset Indigo, Lokasi Amber, Laporan Violet, Pengaturan Rose, Pejabat TTD Ungu, Pengguna Fuchsia, Database Emerald, Backup Sky, Panduan Teal, Tentang Cyan), info sinkronisasi Sheet terpusat, & upload Barcode TTD kustom.',
      badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
    },
    {
      icon: QrCode,
      title: 'Pindai QR Kamera/Galeri & Stiker Barcode Tom & Jerry No. 121 / A4',
      desc: 'Pemindaian stiker QR langsung lewat kamera perangkat maupun unggah gambar galeri dengan deteksi error jelas, serta cetak massal label QR di kertas stiker T&J No. 121 maupun A4 tanpa teks terpotong atau bertumpuk.',
      badgeClass: 'bg-purple-100 text-purple-700 border-purple-200',
    },
    {
      icon: Search,
      title: 'Login Short Link (s.id), Auto-Hide Tab, WA Gateway HTTPS & Log_Aktivitas',
      desc: 'Input Link Google Spreadsheet & Apps Script kini mendukung short link (seperti s.id/... atau bit.ly/...) di Login maupun Kelola Database. Tab Link Sheet & WA Gateway otomatis tersembunyi saat aktif, hapus akun 1 klik, serta rekam jejak seluruh aktivitas di IndexedDB (v3) yang dapat dicari dan difilter di Backup & Restore.',
      badgeClass: 'bg-sky-100 text-sky-700 border-sky-200',
    },
    {
      icon: FileSpreadsheet,
      title: 'Ekspor PDF & Excel Rapi (9 Mode + Aset Rusak, Aset Lama, Riwayat Servis & Simpan ke Tab Sheet)',
      desc: 'Menyediakan 9 mode laporan terpadu (Semua Aset & Per Kategori, Rekap Nama Aset, Aset Rusak & Perlu Perbaikan, Daftar Aset Lama Rp 0, serta Riwayat & Biaya Servis) dalam PDF A4 Normal/1 Lembar & Excel .xlsx, Kartu Servis, tombol "Simpan Rekap ke Tab Sheet" (Rekap_Laporan via Apps Script v3.0 / OAuth dengan verifikasi ketat & tautan #gid), Barcode TTD, serta kirim Email/WA.',
      badgeClass: 'bg-violet-100 text-violet-700 border-violet-200',
    },
    {
      icon: Sheet,
      title: 'Spreadsheet Apps Script v3.0 (6 Tab Inti + Log_Aktivitas) & Foto Drive Terpadu',
      desc: 'Sinkronisasi dua arah Google Spreadsheet via Apps Script v3.0 (mendukung URL penuh maupun short link s.id/bit.ly) mencakup 6 tab inti (Ruangan, Aset 22 kolom, Riwayat_Perawatan, Pengaturan, Pengguna, Log_Aktivitas 10 kolom) + 2 tab rekap otomatis, Excel 6-Tab/8-Tab, deteksi versi (< v3.0), trigger AppSheet, serta simpan & tarik foto Drive Foto_Aset dalam 1 tombol.',
      badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div className="space-y-6 w-full pb-10">
      {/* Executive Hero Banner — Tarakanita Blue */}
      <section className="rounded-2xl border border-[#003B73]/30 bg-gradient-to-br from-[#00529B] via-[#004482] to-[#002E5C] p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="rounded-2xl bg-white p-2.5 shadow-md shrink-0 flex items-center justify-center overflow-hidden">
            <img
              src={DEFAULT_LOGO_PATH}
              alt="MAS.T3R Logo"
              className="h-16 w-16 sm:h-20 sm:w-20 object-contain"
            />
          </div>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold tracking-wide text-sky-100 border border-white/20">
                <span>{settings.appName}</span>
                <span aria-hidden="true">·</span>
                <span>{APP_EXPANSION}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-bold text-amber-950">
                Versi 1.0 (2026) · Tarakanita Blue
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              {settings.appName}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-amber-200">
              &ldquo;{APP_TAGLINE}&rdquo;
            </p>
            <p className="text-xs sm:text-sm text-sky-50/90 leading-relaxed">
              {APP_EXPANSION} Aplikasi manajemen inventaris sarana dan prasarana sekolah bernuansa Biru ciri khas Tarakanita dengan bilah menu dan bagian Beranda multi-warna yang jelas di Mode Terang &amp; Gelap, berjalan di server lokal (port default 8520) maupun subpath publik (<code>http://tarakanita.ddns.net/mast3r/</code>) &amp; PWA / Android APK berikon baru yang ergonomis (navigasi bawah 5-tombol, laci bawah, serta konfirmasi keluar saat menekan tombol Kembali maupun Keluar Akun di handphone), dukungan input short link (<code>s.id/...</code>) untuk Spreadsheet &amp; Apps Script, kompresi otomatis foto kamera HP hingga 25 MB ke batas akhir 5 MB, Filter Kategori Ruangan pada halaman Aset, Edit Massal kategori aset &amp; atribut, deteksi konflik kode impor Excel, Form Checklist Kebersihan A4 (satuan/terpilih/semua + pemilih Bulan 28–31 hari), simpan &amp; tarik foto Drive (<code>Foto_Aset</code>), rekam jejak <code>Log_Aktivitas</code> 2 arah, Barcode TTD pejabat, 9 mode Laporan A4, Buku Panduan {USER_GUIDE_SECTIONS.length} bab ber-Cover &amp; Daftar Isi PDF untuk seluruh role, serta sinkronisasi Apps Script v3.0.
            </p>
          </div>
        </div>
      </section>

      {/* Buku Panduan Quick Banner */}
      <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/80 via-white to-sky-50/60 p-6 sm:p-8 text-center space-y-4">
        <div className="flex flex-col items-center justify-center space-y-3.5">
          <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl bg-white border-2 border-blue-300 shadow-md overflow-hidden p-2">
            <img
              src={DEFAULT_LOGO_PATH}
              alt="MAS.T3R Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-1 max-w-3xl">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Buku Panduan Pengguna Lengkap ({settings.appName})
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Panduan {USER_GUIDE_SECTIONS.length} bab lengkap interaktif dari Halaman Login hingga Pencetakan Stiker QR, Laporan Resmi A4 &amp; Rekam Jejak Aktivitas (<code>Log_Aktivitas</code>) (termasuk dukungan short link <code>s.id/...</code>, Filter Kategori Ruangan, Edit Massal kategori aset, auto-kompres foto kamera HP hingga 25 MB mentah ke maks. 5 MB hasil, konfirmasi keluar saat tombol Kembali atau Keluar Akun ditekan di handphone/APK, deteksi konflik impor batch Excel, cetak Checklist Kebersihan A4 + pemilih Bulan dinamis 28–31 hari, serta simpan &amp; tarik foto Drive <code>Foto_Aset</code>), dilengkapi Halaman Cover (Hal. 1), Daftar Isi PDF bernomor halaman (Hal. 2) &amp; Daftar Isi interaktif 3-kolom di web ({USER_GUIDE_SECTIONS.length + 3} bagian utama), Checklist Mulai Cepat, Matriks Hak Akses RBAC, {GUIDE_FAQ_ITEMS.length} Tanya Jawab (FAQ) termasuk Apps Script v3.0, tangkapan layar beranotasi, serta ekspor PDF A4 rapi.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row w-full sm:w-auto items-center justify-center gap-2.5 mt-1">
            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#00529B] bg-white px-4 text-xs font-bold text-[#00529B] hover:bg-blue-50 transition-colors shadow-xs whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" />
                <span>Buka Buku Panduan</span>
              </button>
            )}
            <button
              type="button"
              disabled={downloadingGuide}
              onClick={async () => {
                setDownloadingGuide(true);
                try {
                  await exportUserGuidePDF(settings);
                } finally {
                  setDownloadingGuide(false);
                }
              }}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-xs font-bold text-white hover:bg-[#003B73] disabled:opacity-60 transition-colors shadow-xs whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{downloadingGuide ? 'Menyiapkan PDF...' : 'Unduh Buku Panduan PDF'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Creator & Developer Profile Card */}
      <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/60 via-white to-white p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4.5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#00529B] text-white shrink-0 shadow-sm">
            <UserCheck className="h-7 w-7" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#00529B] bg-blue-100 border border-blue-200 px-2.5 py-0.5 rounded-md">
                Pembuat &amp; Pengembang Utama
              </span>
              <span className="text-xs text-slate-500 font-mono-tabular">Tahun 2026</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Antonius Seno Pratomo, S.Kom
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Dirancang dan dikembangkan secara khusus untuk mendigitalisasi pengelolaan inventaris sarana dan prasarana sekolah secara terdata, terpantau, terawat, dan rinci — mulai dari pendataan ruang, arsip foto aset di Google Drive, kartu servis aset, penjadwalan perawatan berkala, hingga penyusunan laporan resmi sekolah.
            </p>
          </div>
        </div>
      </section>

      {/* Features & Capabilities Grid */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Code2 className="h-5 w-5 text-[#00529B]" />
          <h2 className="text-base font-bold text-slate-900">
            Fitur &amp; Keunggulan Sistem {settings.appName}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="flex items-start gap-3.5 rounded-xl border border-slate-100 bg-slate-50/80 p-4 transition-all hover:bg-slate-50 hover:shadow-xs"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border shrink-0 ${feat.badgeClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture & Offline PWA Compliance Note */}
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 sm:p-6 flex items-start gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shrink-0 mt-0.5">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="space-y-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <p className="font-bold text-slate-900">
            Arsitektur Full 1 Layar, Responsif Web &amp; Handphone (PWA &amp; Google AppSheet)
          </p>
          <p>
            {settings.appName} dirancang responsif penuh memenuhi 1 layar browser Web Desktop (tabel lengkap berkontras jelas di Mode Terang &amp; Gelap tanpa terpotong) maupun Handphone / Android APK (navigasi bawah 5-tombol dengan tombol Menu, ikon aplikasi baru, konfirmasi keluar aplikasi/akun saat tombol Kembali atau Keluar ditekan, daftar vertikal rapi, dialog laci bawah sentuh 44px, serta pengunduhan PDF anti-tumpuk yang andal), dilengkapi IndexedDB v3 (termasuk store <code>activityLogs</code>), Service Worker cache offline, proxy server lokal Node/Express untuk WA Gateway HTTPS &amp; short link (<code>s.id</code> / <code>bit.ly</code>) tervalidasi (port lokal default <code>8520</code> serta subpath <code>/mast3r/</code> untuk domain <code>http://tarakanita.ddns.net/mast3r/</code>), kompresi foto kamera otomatis (input mentah s.d. 25 MB -&gt; hasil maks. 5 MB), &amp; notifikasi push jadwal perawatan. Seluruh 6 tab inti (termasuk <code>Log_Aktivitas</code> 2 arah), foto aset Google Drive (<code>Foto_Aset</code> kirim &amp; tarik), log servis, akun pengguna (mendukung seluruh 4 role RBAC), pengaturan, hingga tab rekap (<code>Rekap_Nama_Aset</code>, <code>Jadwal_Servis</code>, &amp; <code>Rekap_Laporan</code>) disinkronkan ke Google Spreadsheet / Google AppSheet melalui Apps Script v3.0.
          </p>
        </div>
      </section>
    </div>
  );
};

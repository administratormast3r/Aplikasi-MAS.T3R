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
  UserCheck,
  Wrench,
} from 'lucide-react';
import { AppSettings } from '../types/inventory';
import { APP_EXPANSION, APP_TAGLINE } from '../data/seedData';
import { exportUserGuidePDF } from '../lib/guidePdf';
import { BrandLogo } from './BrandLogo';

interface AboutViewProps {
  settings: AppSettings;
  onOpenGuide?: () => void;
}

export const AboutView: React.FC<AboutViewProps> = ({ settings, onOpenGuide }) => {
  const [downloadingGuide, setDownloadingGuide] = useState(false);

  const features = [
    {
      icon: Package,
      title: 'Aset Lama, Input Cepat, Salin & Counter Otomatis Saat Hapus',
      desc: 'Pilihan Aset Lama (tanpa wajib harga beli), Input Cepat berjadwal s.d. 3 tahun, Salin kode berurutan, serta nomor urut counter kode aset & ruangan yang otomatis menyesuaikan kembali setiap kali data dihapus.',
      badgeClass: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    },
    {
      icon: Building2,
      title: 'Lokasi, Tombol Pengaturan Header, Aksi Massal & Impor Validasi',
      desc: 'Tabel desktop penuh & daftar HP rapi, header kolom klik-urut, tombol Pengaturan dropdown langsung di bilah atas sebelah Pengguna, Aksi Massal (Bulk Edit & Bulk Delete), dan impor Excel anti-duplikat bervalidasi.',
      badgeClass: 'bg-amber-100 text-amber-700 border-amber-200',
    },
    {
      icon: Wrench,
      title: 'Jadwal Servis Hingga 3 Tahun, Kartu Gantung & Push PWA',
      desc: 'Interval perawatan rutin fleksibel hingga 3 tahun (1095 hari), cetak PDF Kartu Monitoring Perbaikan/Servis siap gantung, serta pengingat notifikasi push Service Worker PWA berkala.',
      badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
    },
    {
      icon: QrCode,
      title: 'Pindai QR Kamera & Stiker Barcode Tom & Jerry No. 121 / A4',
      desc: 'Pemindaian stiker QR langsung dari kamera perangkat atau gambar galeri untuk membuka detail aset/ruangan, serta cetak massal label QR di kertas stiker T&J No. 121 maupun A4.',
      badgeClass: 'bg-purple-100 text-purple-700 border-purple-200',
    },
    {
      icon: Search,
      title: 'Pencarian Global & Filter Tanggal/Nilai Perolehan',
      desc: 'Pencarian instan lintas ruangan serta penyaringan detail berdasarkan rentang tanggal perolehan, nilai perolehan, kondisi aset, dan status jadwal perawatan.',
      badgeClass: 'bg-sky-100 text-sky-700 border-sky-200',
    },
    {
      icon: FileSpreadsheet,
      title: 'Laporan A4 (Normal / 1 Lembar), Kirim Email & WhatsApp',
      desc: 'Laporan PDF A4 Portrait (Normal atau 1 Lembar siap bingkai), Nama & Merek terpisah, TTD 3 Pejabat, serta kirim langsung via Email (PDF) atau WhatsApp (62... + Drive PDF) dengan modal otomatis tertutup setelah terkirim.',
      badgeClass: 'bg-violet-100 text-violet-700 border-violet-200',
    },
    {
      icon: Sheet,
      title: 'Spreadsheet MAS.T3R 5-Tab, Apps Script v2.2, Cek Password & WA 08',
      desc: 'Sinkron Google Spreadsheet MAS.T3R via Apps Script v2.2, hasil Cek Koneksi tepat di bawah tombol, kolom No. WhatsApp tersimpan sebagai teks menjaga angka 0 di depan, serta cek penulisan password di Daftar Akun & Manajemen Pengguna.',
      badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      {/* Executive Hero Banner */}
      <section className="rounded-2xl border border-teal-700/20 bg-gradient-to-br from-teal-700 via-teal-600 to-cyan-700 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="rounded-2xl bg-white p-2.5 shadow-md shrink-0">
            <BrandLogo
              logoDataUrl="/assets/aistudio/Untitled_design_6a23ca98.png"
              appName={settings.appName}
              size="lg"
            />
          </div>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-800/60 px-2.5 py-1 text-xs font-bold tracking-wide text-teal-100 border border-teal-500/30">
                <span>{settings.appName}</span>
                <span aria-hidden="true">·</span>
                <span>{APP_EXPANSION}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-bold text-amber-950">
                Versi 1.0 (2026)
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white">
              {settings.appName}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-amber-200">
              &ldquo;{APP_TAGLINE}&rdquo;
            </p>
            <p className="text-xs sm:text-sm text-cyan-50/90 leading-relaxed">
              {APP_EXPANSION} Aplikasi manajemen inventaris sarana dan prasarana sekolah berbasis Web &amp; PWA Android dengan kartu monitoring servis hingga interval 3 tahun, stiker QR T&amp;J 121, dan integrasi Google Spreadsheet / AppSheet No-Code.
            </p>
          </div>
        </div>
      </section>

      {/* Buku Panduan Quick Banner */}
      <section className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/75 via-white to-teal-50/50 p-6 sm:p-8 text-center space-y-4">
        <div className="flex flex-col items-center justify-center space-y-3.5">
          <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl bg-white border-2 border-cyan-300 shadow-md overflow-hidden p-2">
            <img
              src="/assets/aistudio/Untitled_design_6a23ca98.png"
              alt="MAS.T3R Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Buku Panduan Pengguna Lengkap ({settings.appName})
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Panduan 10 bab interaktif dari Halaman Login hingga Pencetakan Stiker QR &amp; Laporan Resmi A4, lengkap dengan tangkapan layar terbaru dan ekspor PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-cyan-600 bg-white px-4 text-xs font-bold text-cyan-800 hover:bg-cyan-50 transition-colors shadow-xs whitespace-nowrap"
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
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 text-xs font-bold text-white hover:bg-cyan-700 disabled:opacity-60 transition-colors shadow-xs whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{downloadingGuide ? 'Menyiapkan PDF...' : 'Unduh Buku Panduan PDF'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Creator & Developer Profile Card */}
      <section className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/60 via-white to-white p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4.5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white shrink-0 shadow-sm">
            <UserCheck className="h-7 w-7" />
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-100 border border-teal-200 px-2.5 py-0.5 rounded-md">
                Pembuat &amp; Pengembang Utama
              </span>
              <span className="text-xs text-slate-500 font-mono-tabular">Tahun 2026</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Antonius Seno Pratomo, S.Kom
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Dirancang dan dikembangkan secara khusus untuk mendigitalisasi pengelolaan inventaris sarana dan prasarana sekolah secara terdata, terpantau, terawat, dan rinci — mulai dari pendataan ruang, kartu servis aset, penjadwalan perawatan berkala, hingga penyusunan laporan resmi sekolah.
            </p>
          </div>
        </div>
      </section>

      {/* Features & Capabilities Grid */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Code2 className="h-5 w-5 text-teal-700" />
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
            Arsitektur Responsif Web &amp; Handphone (PWA Service Worker &amp; Cloud No-Code)
          </p>
          <p>
            {settings.appName} dirancang responsif penuh agar nyaman dibuka melalui browser Web Desktop (tampilan tabel lengkap &amp; klik-urut tanpa terpotong) maupun Handphone (tampilan daftar vertikal rapi, navigasi bawah, dan modal sheet), serta dilengkapi Service Worker cache offline &amp; pengingat notifikasi push jadwal perawatan. Seluruh data, foto ringan, log servis, akun pengguna, dan pengaturan otomatis disinkronkan ke Google Spreadsheet / AppSheet melalui Apps Script sesuai interval waktu pilihan Anda.
          </p>
        </div>
      </section>
    </div>
  );
};

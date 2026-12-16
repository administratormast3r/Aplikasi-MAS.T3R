export interface GuideStep {
  title: string;
  description: string;
}

export interface GuideSection {
  id: string;
  chapter: string;
  title: string;
  summary: string;
  accentColor:
    | 'cyan'
    | 'teal'
    | 'amber'
    | 'indigo'
    | 'purple'
    | 'violet'
    | 'emerald'
    | 'sky'
    | 'rose'
    | 'fuchsia';
  steps: GuideStep[];
  tips: string[];
  importantNote?: string;
}

export interface QuickStartItem {
  id: string;
  stepNo: number;
  title: string;
  description: string;
  menuPath: string;
}

export interface RoleMatrixRow {
  feature: string;
  admin: string;
  wakasek: string;
  petugas: string;
  kepsek: string;
}

export interface GuideFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export const QUICK_START_CHECKLIST: QuickStartItem[] = [
  {
    id: 'qs-1',
    stepNo: 1,
    title: 'Buka Aplikasi (/mast3r/ atau Port 8520), Buat Admin Pertama atau Hubungkan Spreadsheet',
    description:
      'Buka MAS.T3R melalui alamat publik http://tarakanita.ddns.net/mast3r/ atau server lokal http://localhost:8520. Jika server lokal sudah terhubung ke database Google Spreadsheet, komputer/perangkat lain di jaringan yang sama otomatis mengadopsi database tersebut saat dibuka. Bila baru pertama kali tanpa database/pengguna, buat Admin Pertama pada tab "Setup Admin" atau tempel Link Google Spreadsheet + URL Apps Script v3.5 (mendukung short link s.id/... atau bit.ly/...) melalui tab "Link Sheet" lalu klik "Muat Ulang Akun".',
    menuPath: 'Halaman Login -> Setup Admin / Link Sheet',
  },
  {
    id: 'qs-2',
    stepNo: 2,
    title: 'Pasang & Uji Google Apps Script v3.5 untuk Seluruh Role (Direkomendasikan)',
    description:
      'Salin kode Apps Script v3.5 di menu Kelola Database, pasang di Google Spreadsheet (Ekstensi -> Apps Script), deploy sebagai Web App ("Jalankan sebagai: Saya", akses "Siapa saja", izinkan akses Drive/Spreadsheet/MailApp), lalu tekan "Cek Koneksi" untuk mengaktifkan sinkron real-time 6 tab inti (Aset 23 kolom incl. Kode Yayasan & Log_Aktivitas), Drive Foto_Aset, cek status Database Online/Offline tiap 1 menit, layar kunci beranimasi saat kirim/tarik data, normalisasi 4 role RBAC (Admin, WKS, Petugas Sarpras, Kepala Sekolah), serta kirim laporan Email/WA.',
    menuPath: 'Pengaturan -> Kelola Database',
  },
  {
    id: 'qs-3',
    stepNo: 3,
    title: 'Atur Identitas Sekolah, Logo, Prefix Kode & Tema',
    description:
      'Isi Nama Sekolah, Subjudul/Alamat, unggah logo sekolah (tampil di sidebar & kop laporan PDF), atur awalan kode (misal INV-SKL & R), serta aktifkan notifikasi pengingat perawatan (default 14 hari sebelum jatuh tempo).',
    menuPath: 'Pengaturan -> Pengaturan Umum',
  },
  {
    id: 'qs-4',
    stepNo: 4,
    title: 'Lengkapi Nama & Tanda Tangan 3 Pejabat Laporan',
    description:
      'Masukkan Nama & NIP/NIK Kepala Sekolah, Wakasek Sarpras, dan Admin/Petugas Inventaris. Pilih mode tanda tangan: TTD Basah, Upload Gambar TTD, atau Barcode QR TTD (otomatis maupun upload gambar QR).',
    menuPath: 'Pengaturan -> Pejabat & TTD Laporan',
  },
  {
    id: 'qs-5',
    stepNo: 5,
    title: 'Daftarkan Lokasi Ruangan lalu Input atau Impor Aset (Auto-Prefix Konflik & Foto Kamera Auto-Kompres)',
    description:
      'Tambahkan ruangan secara manual atau lewat Impor Excel template 6-tab (jika ada kode bentrok dengan database lokal, sistem otomatis memberi prefix baru misal R-IMP / INV-SKL-IMP). Anda juga dapat langsung mengunduh Form Checklist Kebersihan Ruangan A4 per ruangan, ruangan terpilih via Edit Massal, maupun seluruh ruangan sekaligus sesuai jumlah hari pada bulan pilihan (28/29/30/31 hari). Setelah ruangan tersedia, input aset menggunakan "+ Tambah Aset", "Input Cepat" (multi-item per ruangan sekaligus dengan foto kamera/galeri yang otomatis dikompresi ke batas akhir 5 MB lalu dikirim ke Google Drive), atau Impor Excel massal dengan pemilih cakupan ruangan, template bersih tanpa baris contoh, sheet Referensi_Input ber-Data Validation dropdown, serta pemilih Ruangan Tujuan saat upload.',
    menuPath: 'Lokasi & Aset',
  },
  {
    id: 'qs-6',
    stepNo: 6,
    title: 'Cetak Stiker Barcode QR (T&J 121), Checklist Kebersihan Bulanan & 11 Mode Laporan Resmi',
    description:
      'Cetak label barcode QR pada kertas stiker Tom & Jerry No. 121 atau A4 untuk ditempel di tiap ruangan dan perangkat. Cetak Form Checklist Kebersihan A4 (satuan atau massal) dengan memilih Bulan & Tahun agar kolom tanggal otomatis menyesuaikan 28/29/30/31 hari, uji pemindaian lewat "Pindai QR", tinjau Pratinjau PDF atau unduh 11 mode laporan PDF A4 / Excel bergaya resmi pertama Anda (termasuk Rekap Kategori & Lembar Stock Opname), dan tinjau Riwayat Aktivitas Aplikasi (Log_Aktivitas) di menu Backup & Restore.',
    menuPath: 'Aset / Lokasi / Laporan / Pengaturan -> Backup & Restore',
  },
];

export const ROLE_PERMISSION_MATRIX: RoleMatrixRow[] = [
  {
    feature: 'Lihat Beranda Eksekutif & Sebaran Nilai',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Ya',
    kepsek: 'Ya',
  },
  {
    feature: 'Lihat, Cari & Pindai QR Aset / Ruangan',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Ya',
    kepsek: 'Tidak (Hanya Beranda & Laporan)',
  },
  {
    feature: 'Tambah, Edit, Salin, Input Cepat & Impor Excel',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Ya',
    kepsek: 'Tidak',
  },
  {
    feature: 'Catat Servis / Perawatan & Tandai Selesai Servis',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Ya',
    kepsek: 'Tidak',
  },
  {
    feature: 'Hapus Satuan, Hapus Massal (Bulk Delete) & Edit Massal Hapus',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Tidak (Khusus Admin & WKS)',
    kepsek: 'Tidak',
  },
  {
    feature: 'Lihat, Cetak PDF, Unduh Excel & Kirim Email/WA Laporan',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Ya',
    kepsek: 'Ya',
  },
  {
    feature: 'Cetak Form Checklist Kebersihan A4 (Satuan / Edit Massal / Semua Ruangan & Bulan Dinamis)',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Ya',
    kepsek: 'Ya',
  },
  {
    feature: 'Buka Buku Panduan Lengkap, Unduh Panduan PDF & Tentang Aplikasi',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Ya',
    kepsek: 'Ya',
  },
  {
    feature: 'Ubah Pengaturan Umum, Kategori, Prefix & Pejabat TTD',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Tidak',
    kepsek: 'Tidak',
  },
  {
    feature: 'Kelola Database Google Spreadsheet, Server Terpusat & Apps Script v3.5',
    admin: 'Ya (Penuh + Auto-Push Langsung Beranimasi)',
    wakasek: 'Ya (Penuh + Auto-Push Langsung Beranimasi)',
    petugas: 'Auto-Sync Langsung Beranimasi & Unggah Foto Drive (v3.5)',
    kepsek: 'Status DB Real-Time 1 Menit, Tarik Akun & Simpan Rekap via Apps Script v3.5',
  },
  {
    feature: 'Backup & Restore (.json / .xlsx 6-Tab), Lihat & Bersihkan Log_Aktivitas, Reset Data',
    admin: 'Ya (Penuh + Bersihkan Log)',
    wakasek: 'Ya (Penuh + Bersihkan Log)',
    petugas: 'Tidak (Aktivitas Tetap Tercatat & Auto-Sync)',
    kepsek: 'Tidak (Aktivitas Tetap Tercatat & Auto-Sync)',
  },
  {
    feature: 'Kelola Akun Pengguna (Tambah, Ubah Role, Setujui Pending, Hapus)',
    admin: 'Ya (Penuh)',
    wakasek: 'Hanya Reset Password Pengguna Lain',
    petugas: 'Tidak (Hanya Ubah Profil/Pass Sendiri)',
    kepsek: 'Tidak (Hanya Ubah Profil/Pass Sendiri)',
  },
];

export const USER_GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'login',
    chapter: 'Bab 1',
    title: 'Halaman Login, Akses Subpath (/mast3r/ & Port 8520), Pendaftaran Akun & Link Sheet',
    summary:
      'Langkah pertama membuka MAS.T3R via http://tarakanita.ddns.net/mast3r/ maupun server lokal port 8520: setup Admin pertama, login seluruh role, pendaftaran akun baru beserta Nomor WhatsApp (angka 0 terjaga), dukungan input short link (s.id/..., bit.ly/...) pada Link Sheet & Apps Script, serta tab Link Sheet & WA Gateway yang otomatis tersembunyi saat aktif.',
    accentColor: 'cyan',
    steps: [
      {
        title: 'Akses Subpath /mast3r/ atau Server Lokal Port 8520 & Panel Informasi MAS.T3R',
        description:
          'Buka aplikasi lewat domain sekolah http://tarakanita.ddns.net/mast3r/ atau secara lokal di http://localhost:8520 (maupun http://localhost:8520/mast3r/). Panel kiri layar Login menampilkan identitas resmi MAS.T3R (Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.), tagline "Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil.", kartu Status Koneksi Database Google Spreadsheet & status WA Gateway lengkap dengan tombol buka ulang pengaturan bila tab ditutup, serta informasi pengembang (Antonius Seno Pratomo, S.Kom).',
      },
      {
        title: 'Setup Admin Pertama atau Masuk ke Akun (Admin, WKS, Petugas Sarpras, Kepala Sekolah)',
        description:
          'Jika aplikasi baru pertama kali dipakai (belum ada pengguna dan belum tersambung ke Google Sheet), layar otomatis membuka tab "Setup Admin" untuk membuat akun Administrator utama (Nama Lengkap, Email, No. WhatsApp opsional, dan Password minimal 6 karakter). Jika akun sekolah sudah tersimpan di Google Spreadsheet, seluruh role (Admin, Wakasek Sarpras, Petugas Sarpras, dan Kepala Sekolah) bisa langsung menautkan Link Sheet (termasuk short link s.id/...) lalu menekan "Muat Ulang Akun" dan masuk.',
      },
      {
        title: 'Daftar Akun Baru (+ Nomor WhatsApp Terjaga & Cek Kecocokan Password)',
        description:
          'Pada tab "Daftar Akun", calon pengguna (Petugas Sarpras, Wakasek, atau Kepala Sekolah) mengisi Nama, Email, Nomor WhatsApp (format 08... dijaga tetap bertipe teks agar angka 0 di depan tidak hilang), dan Password + Konfirmasi Password. Akun baru berstatus "Pending" (Menunggu Persetujuan) hingga Admin menetapkan perannya.',
      },
      {
        title: 'Dukungan Short Link (s.id / bit.ly) & Auto-Hide Tab Link Sheet / WA Gateway',
        description:
          'Panel kanan menampilkan ikon/logo resmi terbaru MAS.T3R tepat di atas tab navigasi. Pada tab "Link Sheet", Anda dapat menempel tautan panjang Google Spreadsheet & Apps Script maupun short link yang mudah diingat (misal s.id/db-mast3r dan s.id/gs-mast3r) — sistem otomatis menelusuri alamat tujuan aslinya. Ketika database sudah terhubung dan WA Gateway aktif tersimpan, tab "Link Sheet" dan "WA Gateway" otomatis disembunyikan agar layar login tetap ringkas dan dapat dibuka kembali kapan saja dari panel Status di sebelah kiri.',
      },
      {
        title: 'Konfigurasi Tab WA Gateway (Fonnte, Wablas, atau Webhook HTTPS)',
        description:
          'Saat belum aktif (atau ketika dibuka kembali dari panel Status), buka tab "WA Gateway" untuk memilih layanan (Fonnte, Wablas, atau Webhook HTTPS lainnya), mengisi URL Endpoint wajib HTTPS dan Token API Device, serta membaca tata cara menautkan WhatsApp agar laporan dapat dikirim langsung tanpa membuka aplikasi WA.',
      },
    ],
    tips: [
      'Gunakan tombol "Muat Ulang Akun" di sebelah tombol Masuk jika Admin baru saja menyetujui akun Anda dari perangkat lain agar status terbaru langsung tertarik dari Spreadsheet.',
      'Halaman Login selalu menampilkan ikon resmi permanen MAS.T3R, sementara pada handphone/APK Android menekan tombol Kembali di halaman Login akan memunculkan pesan konfirmasi sebelum keluar dari aplikasi.',
    ],
    importantNote:
      'Akun berstatus "Pending" tidak dapat mengakses menu inventaris sebelum disetujui dan diberi role oleh Admin melalui menu Pengaturan -> Pengguna & Role.',
  },
  {
    id: 'beranda',
    chapter: 'Bab 2',
    title: 'Navigasi Aplikasi, Beranda Eksekutif, Jadwal Servis & Notifikasi Laci',
    summary:
      'Mengenal tata letak penuh 1 layar Desktop & Mobile (navigasi bawah 5-tombol + Menu), bilah atas ringkas, banner Total Aset, 4 kartu KPI, daftar Jadwal Servis lengkap, Sebaran Nilai/Unit, dan Laci Notifikasi Perawatan.',
    accentColor: 'teal',
    steps: [
      {
        title: 'Bilah Samping (Sidebar) Multi-Warna, Kartu Sinkronisasi & Menu di Seluruh Role',
        description:
          'Di Desktop/Tablet, bilah samping kiri menampilkan logo sekolah sejajar tinggi teks MAS.T3R, kartu ringkas "Sinkronisasi Sheet" (menunjukkan status koneksi, mode Auto/Manual, indikator "Siap dikirim X foto" dengan tombol unggah foto ke Drive bagi Admin, WKS, maupun Petugas Sarpras, serta tombol "Kelola Link Sheet" bagi Admin/WKS) tepat di atas tombol "Pindai QR", lalu daftar menu dengan warna berbeda sesuai role. Menu "Buku Panduan" (Teal) dan "Tentang Aplikasi" (Cyan) kini tersedia di bilah samping maupun menu HP untuk seluruh 4 peran (Admin, Wakasek Sarpras, Petugas Sarpras, dan Kepala Sekolah).',
      },
      {
        title: 'Bilah Atas (Top Bar), Indikator Database Online/Offline, Sinkron Ikon & Layar Kunci Beranimasi',
        description:
          'Bilah atas menampilkan nama sekolah (klik untuk kembali ke Beranda), indikator status "Database Online / Database Offline" (diperbarui otomatis setiap 1 menit), tombol ikon cepat "Kirim ke Database" & "Tarik dari Database" bagi Admin/WKS, ikon Lonceng Notifikasi Servis, tombol Tema Terang/Gelap, ikon Pengaturan cepat, dan ikon Profil Pengguna. Setiap perubahan data di seluruh 4 role langsung dikirim otomatis ke database tanpa banner pengingat tertunda; saat proses kirim atau tarik berlangsung, layar menampilkan penguncian penuh dengan animasi transfer data (cincin berdenyut, alur perangkat ke database, dan bilah progres berjalan) hingga selesai, dan seluruh notifikasi hasil proses menutup otomatis dalam 5 detik. Di handphone, bilah bawah menampilkan 5 tombol ergonomis (Beranda, Aset, Lokasi, Laporan, Menu) dilengkapi konfirmasi tombol Kembali & Keluar Akun.',
      },
      {
        title: 'Banner Beranda Ringkas (Minimize Default), Tombol Tampilkan/Minimize & 4 KPI Multi-Warna',
        description:
          'Agar data operasional dan KPI langsung terlihat tanpa perlu menggulir layar, Hero Banner Biru Tarakanita dan Banner Total Semua Aset di bagian atas Beranda otomatis ditampilkan dalam mode ringkas (minimized) berupa 1 bilah ringkasan berisi nama sekolah, peran, total unit/jenis aset, ruangan terisi, serta tombol cepat "Semua Aset" dan "Ruangan". Klik "Tampilkan Banner" kapan saja untuk membuka kedua banner penuh secara lengkap (dan tekan "Minimize Banner" untuk melipatnya kembali). Di bawahnya tampil 4 kartu KPI dengan aksen warna berbeda (Total Nilai Aset Indigo, Aset Kategori Rusak Rose, Jadwal Perawatan Amber, Lokasi & Ruangan Teal), serta kartu Ringkasan Kondisi Kesehatan Aset bernuansa Emerald.',
      },
      {
        title: 'Daftar Jadwal Servis, Ringkasan Ruangan, Pemantauan Perawatan & Minimize Grafik',
        description:
          'Setiap blok lanjutan di Beranda dibedakan dengan aksen warna lembut yang kontras di Mode Terang & Gelap: Ringkasan Kondisi Kesehatan Aset (Emerald), Grafik Proporsi Kondisi Fisik (Violet), Sebaran Nilai & Jumlah Aset (Biru Tarakanita), Jadwal Servis / Aset Rusak (Amber/Rose) lengkap dengan tab filter "Semua Terjadwal", "Mendesak", dan "Terjadwal Aman", Ringkasan Aset per Ruangan (Teal), serta tabel Pemantauan Jadwal Perawatan (Indigo). Seluruh grafik di Beranda (Kesehatan Aset, Proporsi Kondisi Fisik, maupun Sebaran Nilai & Jumlah Aset) dilengkapi tombol Minimize/Tampilkan masing-masing maupun tombol serentak "Minimize Semua Grafik" / "Tampilkan Semua Grafik" yang tersimpan di browser.',
      },
      {
        title: 'Grafik Sebaran Nilai & Jumlah Aset (Kategori / Ruangan / Nama Barang)',
        description:
          'Kartu "Sebaran Nilai & Jumlah Aset" memungkinkan Anda beralih pengelompokan (Kategori / Ruangan / Nama Barang yang sama) dan satuan tampilan (Nilai Rupiah / Jumlah Unit Fisik), serta dapat diminimize kapan saja bila hanya ingin fokus pada KPI dan tabel operasional. Label ditampilkan utuh tanpa terpotong sehingga memudahkan analisis aset bernilai atau berjumlah tertinggi.',
      },
      {
        title: 'Panel Laci Notifikasi Perawatan & "Tandai Selesai Servis" 1-Klik',
        description:
          'Klik ikon Lonceng di bilah atas untuk membuka laci Notifikasi Perawatan Rutin yang mengurutkan aset paling mendesak (Overdue di atas, lalu Due Soon sesuai ambang hari pengingat). Petugas dapat mengklik "Lihat Detail" atau langsung menekan "Tandai Selesai Servis" untuk mencatat servis rutin hari ini secara instan.',
      },
    ],
    tips: [
      'Di layar handphone, Anda dapat melakukan "Pull to Refresh" (tarik layar ke bawah di area paling atas) untuk menyegarkan data lokal & sinkronisasi, serta terlindung oleh dialog konfirmasi saat menekan tombol Kembali agar aplikasi tidak tertutup mendadak.',
      'Gunakan mode "Nama Barang" pada kartu Sebaran Nilai di Beranda untuk mengetahui jenis perangkat apa yang paling banyak menyerap anggaran sekolah.',
    ],
  },
  {
    id: 'lokasi',
    chapter: 'Bab 3',
    title: 'Manajemen Lokasi, Edit Massal Checklist Kebersihan Bulanan (28–31 Hari) & Impor Auto-Prefix',
    summary:
      'Mengelola daftar ruang kelas, laboratorium, kantor, Penanggung Jawab (PIC), tombol Action ▾ terpadu, pengurutan kolom, Edit Massal (ubah atribut, hapus massal, maupun cetak Checklist Kebersihan untuk ruangan terpilih / semua ruangan), Impor Excel auto-prefix konflik, serta pemilih Bulan agar kolom tanggal otomatis 28/29/30/31 hari.',
    accentColor: 'amber',
    steps: [
      {
        title: 'Tambah Ruangan Manual, Prefix Kode Otomatis & Salin / Duplikat Ruangan',
        description:
          'Klik "+ Tambah Ruangan" untuk mengisi Kode Ruangan (otomatis terisi berurutan misal R-0019, namun dapat diedit), Nama Ruangan, Kategori, Lantai/Gedung, Kapasitas/Luas, Penanggung Jawab (PIC), dan Catatan. Jika ingin membuat beberapa ruang kelas paralel yang mirip (misal X-A, X-B, X-C), klik "Action ▾ -> Salin / Duplikat Ruangan" agar detailnya langsung terisi.',
      },
      {
        title: '1 Tombol "Action ▾" Terpadu di Tabel Desktop & Kartu Handphone',
        description:
          'Agar tampilan tabel tetap lapang, seluruh tindakan tiap ruangan—Lihat Aset di Ruangan, Edit Ruangan, Salin/Duplikat, Cetak Label QR Ruangan, Cetak Checklist Kebersihan A4, Unduh PDF Daftar Aset Ruangan, hingga Hapus Ruangan—diringkas ke dalam 1 tombol "Action ▾" di ujung baris (atau tombol penuh lebar 44px di kartu HP).',
      },
      {
        title: 'Urutan Ruangan Numerik, Bilah Pencarian di Atas Tabel & Filter Lanjutan Lipat',
        description:
          'Seluruh dropdown pemilihan ruangan di aplikasi otomatis diurutkan secara numerik berdasarkan nomor ruangan. Pada halaman Lokasi, Filter Lanjutan (Kategori Ruangan, Lantai, dan tab kategori cepat) dapat dilipat/minimize agar layar tetap ringkas, sementara bilah pencarian ruangan diletakkan tepat di atas tabel/daftar ruangan dan tombol aksi utama tersusun rapi di sebelah kanan. Di tabel desktop, klik header kolom (Ruangan, Kode, Kategori, PIC, Total Aset, Nilai Aset) untuk mengurutkan naik/turun.',
      },
      {
        title: 'Edit Massal Lokasi: Ubah Atribut, Cetak Checklist Terpilih/Semua & Hapus Massal',
        description:
          'Klik "Edit Massal" di menu Lokasi untuk mencentang beberapa ruangan sekaligus. Pada bilah Edit Massal (di pita seleksi atas maupun bilah mengambang bawah), Anda dapat mengubah Kategori/Lantai/PIC serentak, menghapus beberapa ruangan sekaligus (Bulk Delete bagi Admin/WKS), atau langsung menekan "Checklist (N)" untuk mencetak Form Checklist Kebersihan hanya bagi ruangan yang dicentang maupun "Cetak Checklist Semua (Total)" untuk mencetak seluruh ruangan sekolah dalam satu file PDF multi-halaman. Setiap kali ruangan dihapus, counter nomor urut kode otomatis menyesuaikan angka tertinggi yang tersisa.',
      },
      {
        title: 'Impor Excel (.xlsx) Lokasi dengan Validasi Dropdown & Deteksi Konflik Prefix Otomatis',
        description:
          'Pada modal "+ Tambah Ruangan -> tab Impor Excel", unduh template Excel yang dilengkapi sheet "Referensi_Input" ber-dropdown Kategori & Lantai. Pembacaan kolom memprioritaskan judul persis (sehingga "Nama Ruangan"/"Kode Ruangan" tidak tertukar "ID Ruangan"). Apabila kode ruangan dari file Excel sudah terpakai di database lokal, sistem deteksi konflik penomoran otomatis langsung memberi prefix baru (misal R -> R-IMP, R-IMP2) beserta lencana "Prefix Baru" di pratinjau tanpa menggagalkan impor.',
      },
      {
        title: 'Cetak Checklist Kebersihan A4 per Jenis Ruang & Pemilih Bulan Dinamis (28/29/30/31 Hari)',
        description:
          'Modal Checklist Kebersihan A4 (terbuka dari header Lokasi, Action ▾, Edit Massal, maupun menu Laporan) mendukung 3 cakupan cetak: 1 Ruangan, Ruangan Terpilih (daftar centang dengan pencarian cepat), dan Semua Ruangan (1 halaman per ruangan dalam 1 PDF). Pilih Bulan & Tahun lewat pemilih bulan agar jumlah kolom tanggal pada Tabel 2 otomatis menyesuaikan kalender bulan tersebut: Februari 28 hari (kolom 16–28) atau kabisat 29 hari (16–29), bulan 30 hari (16–30), hingga 31 hari (16–31) dengan lebar presisi 182 mm sejajar Tabel 1 (tanggal 1–15). Pada mode massal dengan template "Deteksi Otomatis per Jenis Ruang", tiap halaman otomatis memakai salah satu dari 11 template khusus (Kelas, Lab Komputer, Lab IPA, Perpustakaan, Kantor, UKS, Toilet, Ruang Ibadah, Aula, Gudang, Umum).',
      },
    ],
    tips: [
      'Gunakan "Edit Massal -> Cetak Checklist Semua" setiap menjelang awal bulan, lalu pilih bulan berikutnya pada pemilih bulan agar seluruh kelas, lab, UKS, dan toilet mendapat jumlah kolom tanggal yang persis sesuai kalender bulan tersebut.',
      'Menghapus ruangan tidak akan langsung membuang barang inventaris di dalamnya tanpa peringatan; sistem akan menampilkan konfirmasi jumlah aset yang terdampak di ruangan tersebut.',
      'Penanda "Baru" otomatis tampil pada ruangan yang baru saja ditambahkan pada sesi atau hari terkait agar mudah ditemukan di baris teratas.',
    ],
  },
  {
    id: 'aset',
    chapter: 'Bab 4',
    title: 'Manajemen Aset, Kode Yayasan, Input Cepat, Catat Servis & Impor Auto-Prefix',
    summary:
      'Mengelola inventaris barang baru maupun Aset Lama (Rp 0), pengisian opsional Kode Yayasan di samping Kode Aset otomatis, filter & urutkan Kode Yayasan, Input Cepat per ruangan, Catat Servis cepat (header & Action ▾), tab Rekap Nama Sama, Edit Massal lengkap, foto kamera otomatis terkompresi, & Impor Excel Rupiah dengan deteksi konflik kode.',
    accentColor: 'indigo',
    steps: [
      {
        title: 'Tambah Aset Baru (+ Kode Yayasan Opsional, Auto-Kompres Foto) & Interval 3 Tahun',
        description:
          'Klik "+ Tambah Aset" untuk mencatat Kode Aset otomatis, Kode Yayasan (opsional—isi manual sesuai penomoran yayasan/lembaga tanpa diubah huruf maupun tanda bacanya), Nama Barang, Merek/Tipe, Kategori, Lokasi Ruangan, Jumlah & Satuan, Kondisi, Tanggal Perolehan, Harga Satuan (atau centang "Barang Lama / Aset Lama" untuk Rp 0), Foto Perangkat, dan Interval Servis Rutin s.d. 3 tahun (1095 hari). Foto langsung dari kamera HP beresolusi tinggi (mentah hingga 25 MB) otomatis dikecilkan dan dikompresi sebelum pengecekan batas akhir 5 MB, lalu diunggah ke Google Drive ("Foto_Aset").',
      },
      {
        title: 'Fitur "Input Cepat" untuk Mendata Banyak Barang + Kode Yayasan di 1 Ruangan Sekaligus',
        description:
          'Saat mendata ulang 1 ruang kelas atau laboratorium, klik tombol "Input Cepat" di header Aset. Pilih ruangan tujuan satu kali, lalu masukkan barang berturut-turut beserta Kode Yayasan (opsional tiap item), foto aset, dan jadwal servis—setiap kali menekan "Simpan & Lanjut Input", ruangan dan kategori terjaga, Kode Aset otomatis naik, kolom Kode Yayasan dikosongkan siap untuk barang berikutnya, dan foto barang langsung dikompresi lalu dikirim ke Google Drive.',
      },
      {
        title: 'Catat Servis Cepat via Header ("Catat Servis") maupun "Action ▾ -> Catat Servis"',
        description:
          'Untuk mencatat servis tanpa masuk ke Detail Aset, klik tombol hijau "Catat Servis" di header (bisa mencari/memfilter aset Mendesak terlebih dahulu) atau klik "Action ▾ -> Catat Servis / Perawatan" pada baris aset terkait. Kolom Petugas/Teknisi sengaja dikosongkan agar mudah diisi nama teknisi internal maupun vendor pihak ke-3, lengkap dengan pilihan Jenis (Rutin/Perbaikan/Inspeksi), Biaya (Rp), Kondisi Hasil, dan pembaruan jadwal servis berikutnya otomatis.',
      },
      {
        title: 'Tabel Aset, Pencarian Kode Yayasan, Urutkan "Kode Yayasan" & Tab Rekap Nama Sama',
        description:
          'Tabel dan kartu aset kini menampilkan kolom terpisah "Kode Aset" dan "Kode Yayasan". Kolom pencarian cepat mendukung Kode Aset maupun Kode Yayasan, dan menu Urutkan menyediakan opsi "Kode Yayasan". Anda juga dapat beralih antara tab "Daftar Entri" dan "Jumlah per Nama Sama" (atau klik "Rekap Nama Aset") untuk mengelompokkan barang bernama sama lintas ruangan beserta Edit Massal (termasuk memperbarui/mengosongkan Kode Yayasan banyak aset sekaligus).',
      },
      {
        title: 'Tombol Aksi Rata Kanan, Ekspor Excel (Format Impor), Kartu Servis Massal & Filter Lipat',
        description:
          'Seluruh tombol aksi halaman Aset (Rekap Nama Aset, Edit Massal, Cetak Barcode, Kartu Servis, Ekspor Excel, Input Cepat Ruang, Catat Servis, dan Tambah Aset) tersusun berbaris rapi di sebelah kanan. Tombol "Ekspor Excel" mengunduh data aset langsung ke dalam format template impor (.xlsx) 13/14 kolom (termasuk kolom "Kode Yayasan (Opsional)") lengkap dengan sheet "Referensi_Input" dan dropdown validasi. Tersedia pula cetak Kartu Servis PDF A4 massal, bagian "Filter Lanjutan" lipat/minimize, serta bilah pencarian di atas tabel.',
      },
      {
        title: 'Impor Batch Excel (.xlsx) & Round-Trip dari Ekspor Aset / Laporan / Database',
        description:
          'Pada "+ Tambah Aset -> tab Impor Excel", tersedia dua tahap rapi: (1) Unduh Format Excel — pilih cakupan ruangan (Semua Ruangan 1 sheet/ruangan, Hanya 1 Ruangan Tertentu, Pilih Beberapa Ruangan, atau 1 Sheet Gabungan "Import_Aset") lengkap dengan kolom "Kode Yayasan (Opsional)" berformat Teks dan sheet "Referensi_Input"; (2) Upload File Excel — Anda dapat mengunggah kembali file dari Unduh Format, file hasil "Ekspor Excel" Daftar Aset, maupun file Excel dari menu Laporan (otomatis melewati baris TOTAL & blok TTD). Sistem juga menjalankan Deteksi Konflik Penomoran Otomatis (INV-SKL-IMP) bila ada Kode Aset duplikat.',
      },
    ],
    tips: [
      'Gunakan Filter Lanjutan dengan Status Perawatan "Overdue" atau "Due Soon" untuk melihat daftar prioritas servis minggu ini, lalu cetak Kartu Servis massal dalam 1 klik.',
      'Isikan Kode Yayasan pada aset yang sudah memiliki nomor inventaris yayasan/lembaga pusat agar pencarian cepat, QR label Tom & Jerry 121, Kartu Servis, maupun seluruh mode Laporan selalu menampilkan dua kode secara bersamaan.',
    ],
  },
  {
    id: 'detail-servis',
    chapter: 'Bab 5',
    title: 'Detail Aset, Foto Perangkat, Riwayat Perawatan & Kartu Servis PDF A4',
    summary:
      'Melihat informasi lengkap satu unit aset, mengunggah/kompresi foto perangkat otomatis, mencatat log servis, memantau riwayat servis terdahulu, dan mencetak Kartu Pemeliharaan / Kartu Servis resmi PDF A4.',
    accentColor: 'teal',
    steps: [
      {
        title: 'Membuka Kartu Detail Aset (Klik Nama Aset, Action ▾ -> Detail, atau Pindai QR)',
        description:
          'Klik langsung nama barang pada tabel/kartu aset, pilih "Action ▾ -> Lihat Detail", klik aset pada kartu Jadwal Servis Beranda, atau pindai stiker QR aset. Jendela Detail menampilkan Kode Aset maupun Kode Yayasan (jika terisi), lokasi ruangan + kode ruangan, merek/tipe, jumlah, total nilai, status jadwal perawatan (Overdue/Due Soon/Aman), dan catatan aset.',
      },
      {
        title: 'Unggah & Auto-Kompres Foto Kamera/Galeri -> Simpan Otomatis ke Google Drive',
        description:
          'Pada area foto di jendela Detail Aset (maupun Tambah/Edit Aset & Input Cepat), ambil foto langsung lewat tombol Kamera HP atau pilih dari Galeri. Aplikasi menerima file mentah hingga 25 MB lalu otomatis mengecilkan dimensi (maks. lebar 800px) dan menyesuaikan kualitas kompresi sebelum memvalidasi batas akhir 5 MB, sehingga foto kamera smartphone beresolusi tinggi langsung masuk tanpa error kapasitas. Gambar otomatis diunggah ke subfolder Google Drive "MAS.T3R - Database Sekolah / Foto_Aset" bila Apps Script v3.5 atau Google OAuth terhubung—atau masuk antrean "Siap dikirim X foto" saat offline.',
      },
      {
        title: 'Catat Riwayat Perawatan & Hitung Jadwal Servis Berikutnya Otomatis',
        description:
          'Klik "+ Catat Servis / Perawatan" di dalam Detail Aset untuk mencatat tanggal pengerjaan, jenis servis (Rutin, Perbaikan, atau Inspeksi), nama teknisi/vendor, biaya servis (Rp), kondisi barang setelah servis, dan catatan pekerjaan. Sistem otomatis menyimpan riwayat log, memperbarui tanggal servis terakhir, kondisi aset, serta menghitung tanggal Jadwal Servis Berikutnya sesuai interval aset.',
      },
      {
        title: 'Cetak Kartu Pemeliharaan / Kartu Servis PDF A4 (Satuan maupun Massal)',
        description:
          'Klik tombol "Kartu Servis PDF" di dalam Detail Aset (atau melalui "Action ▾ -> Cetak Kartu Servis PDF A4"), maupun gunakan tombol "Kartu Servis" di header Aset / Edit Massal untuk mencetak beberapa aset atau satu ruangan sekaligus dalam 1 PDF A4. Dokumen PDF A4 berisi kop identitas sekolah, informasi lengkap aset (termasuk Kode Aset & Kode Yayasan), posisi ruangan, seluruh tabel riwayat perawatan beserta biaya dan teknisi, serta kolom tanda tangan siap tempel di map arsip atau di samping unit mesin/AC/komputer.',
      },
    ],
    tips: [
      'Menempelkan Kartu Servis PDF atau stiker QR di dekat mesin (seperti AC, genset, printer, atau komputer lab) membantu teknisi pihak ke-3 mengetahui riwayat perbaikan sebelumnya.',
    ],
  },
  {
    id: 'qr-tj121',
    chapter: 'Bab 6',
    title: 'Pindai QR (Kamera & Galeri) dan Cetak Stiker Barcode T&J No. 121 / A4',
    summary:
      'Memindai kode QR aset (cocok berdasarkan Kode Aset maupun Kode Yayasan) atau ruangan menggunakan kamera perangkat maupun foto galeri, serta mencetak massal stiker barcode QR format Tom & Jerry No. 121 (10 label/lembar) atau kertas A4.',
    accentColor: 'purple',
    steps: [
      {
        title: 'Pindai QR via Kamera Langsung atau Unggah Gambar Galeri (Kode Aset & Kode Yayasan)',
        description:
          'Klik tombol "Pindai QR" di bilah samping atau bilah pencarian Aset/Lokasi. Anda dapat mengaktifkan kamera belakang/depan secara langsung atau mengunggah foto kode QR dari galeri HP/komputer (dilengkapi pesan error yang jelas jika foto buram atau tidak mengandung kode QR). Pemindaian QR otomatis mencocokkan baik Kode Aset maupun Kode Yayasan untuk langsung membuka Detail Aset, sedangkan QR Ruangan otomatis memfilter daftar aset pada ruangan tersebut.',
      },
      {
        title: 'Cetak Label QR Satuan maupun Cetak Massal Barcode (T&J 121 / A4) + Kode Yayasan',
        description:
          'Untuk 1 label saja, klik "Action ▾ -> Label QR" pada aset atau ruangan (menyematkan kodeYayasan pada data QR serta menampilkan baris "Kd. Yayasan: ..." di pratinjau, cetak langsung, maupun PNG apabila terisi). Untuk banyak stiker sekaligus, klik "Cetak Barcode (T&J 121)" di menu Aset, Lokasi, atau Laporan—atau centang aset tertentu di "Edit Massal" lalu klik "Barcode (N)". Di modal Cetak Barcode, gunakan pencarian nama/kode, centang "Sertakan Kode Yayasan pada label & data QR", serta opsional "Hanya cetak aset yang punya Kode Yayasan" sehingga hasil PDF, PNG 254 DPI, maupun cetak langsung menampilkan baris "Kd. Yayasan: ..." tepat di bawah Kode Aset.',
      },
      {
        title: 'Pilih Format Kertas Tom & Jerry No. 121 (162 × 205 mm) atau Kertas A4 Standar',
        description:
          'Pilih "Tom & Jerry No. 121" jika Anda mencetak langsung di lembar stiker T&J No. 121 yang berisi 10 slot stiker (2 kolom × 5 baris). Jika mencetak di kertas stiker utuh atau HVS A4 biasa untuk dipotong manual, pilih format "Kertas A4" dan centang opsi garis bantu potong bila diperlukan.',
      },
      {
        title: 'Atur Posisi Slot Awal (1–10) & Unduh PDF Multi-Lembar / PNG 254 DPI',
        description:
          'Jika lembar stiker T&J No. 121 sebelumnya sudah terpakai sebagian (misal slot 1–3 sudah habis), pilih "Mulai dari Posisi Label ke: 4" agar pencetakan dimulai tepat dari slot kosong ke-4 tanpa membuang sisa stiker. Unduh hasil sebagai "PDF Multi-Lembar", gambar "PNG (254 DPI)" yang stabil di HP maupun desktop, atau tekan "Cetak Langsung".',
      },
    ],
    tips: [
      'Pastikan pengaturan skala cetak (Print Scale) di dialog printer diatur ke "100% / Actual Size" (bukan Fit to Page) saat mencetak ke kertas stiker Tom & Jerry No. 121 agar posisi stiker tepat di dalam kotak potongan.',
    ],
  },
  {
    id: 'spreadsheet',
    chapter: 'Bab 7',
    title: 'Kelola Database MAS.T3R Terpusat, Sinkron Beranimasi, Foto Drive & Apps Script v3.5',
    summary:
      'Pusat sinkronisasi cloud di Pengaturan -> Kelola Database: konfigurasi database server lokal terbagi otomatis antar komputer/perangkat, sinkron langsung dengan layar kunci beranimasi setelah setiap perubahan, indikator Database Online/Offline tiap 1 menit, serta Google Apps Script v3.5 (6 tab inti incl. Aset 23 kolom dengan Kode Yayasan & Log_Aktivitas, Foto_Aset Drive, & Rekap_Laporan).',
    accentColor: 'emerald',
    steps: [
      {
        title: 'Koneksi Database Terpusat Lintas Perangkat & Layar Kunci Beranimasi Selama Sync',
        description:
          'Buka "Pengaturan -> Kelola Database" (atau klik "Kelola Link Sheet" pada kartu Sinkronisasi di bilah samping). Ketika server lokal sudah tersambung dengan Google Spreadsheet & Apps Script, komputer atau handphone lain yang membuka aplikasi di jaringan/server yang sama otomatis menggunakan konfigurasi database yang sama tanpa perlu menautkan ulang. Setiap perubahan data di menu mana pun langsung dikirim otomatis ke database, bilah atas memantau status Database Online/Offline tiap 1 menit, dan selama proses kirim atau tarik data berlangsung antarmuka menampilkan overlay animasi transfer data dan terkunci aman hingga sinkronisasi selesai.',
      },
      {
        title: 'Cara Memasang atau Memperbarui Google Apps Script v3.5 di Spreadsheet Sekolah',
        description:
          'Buka Google Spreadsheet sekolah -> klik menu Ekstensi -> Apps Script -> hapus kode lama dan tempel seluruh kode yang disalin dari tombol "Salin Kode Script" -> Simpan (Ctrl+S). Untuk pemasangan pertama: klik Terapkan -> Deployment baru -> Jenis: Aplikasi web ("Jalankan sebagai": Saya, "Yang memiliki akses": Siapa saja / Anyone). Bila memperbarui dari script lama (< v3.5): wajib pilih Terapkan -> Kelola deployment -> ikon Pensil (Edit) -> pilih "Versi baru" -> Terapkan agar URL .../exec menjalankan v3.5 beserta format teks Kode Yayasan (kolom W / col 23), Log_Aktivitas, uploadAssetPhoto, dan getDrivePhotos.',
      },
      {
        title: 'Sinkronisasi Foto Google Drive ("Foto_Aset") Terpadu di Kirim & Tarik Spreadsheet',
        description:
          'Informasi jumlah foto aset di Google Drive dan antrean lokal ("siap dikirim X foto ke Drive") digabung langsung di blok aksi "Kirim ke Spreadsheet" & "Tarik dari Spreadsheet" (tanpa kartu terpisah). Setiap foto dari Tambah/Edit Aset, Detail Aset, atau Input Cepat otomatis diunggah ke subfolder "MAS.T3R - Database Sekolah / Foto_Aset". Foto yang belum terkirim ikut terunggah otomatis dalam 1 klik tombol "Kirim ke Spreadsheet (+X Foto)", sedangkan tombol "Tarik dari Spreadsheet" (Apps Script v3.5 atau OAuth) ikut menarik foto aset dari Drive langsung ke aplikasi.',
      },
      {
        title: 'Struktur 8 Tab Spreadsheet (6 Tab Inti + 2 Tab Rekap Otomatis)',
        description:
          'Setiap kali menyimpan ke Spreadsheet, Apps Script v3.5 menulis 6 tab database utama: (1) Ruangan, (2) Aset (23 kolom termasuk Nama Ruangan, Kode Yayasan pada kolom W berformat teks "@", ID Foto Drive, Link Foto Drive, dan Harga 0 untuk Aset Lama), (3) Riwayat_Perawatan, (4) Pengaturan, (5) Pengguna (9 kolom termasuk No. WhatsApp berformat teks "@" menjaga angka 0), dan (6) Log_Aktivitas (10 kolom berisi rekam jejak aktivitas operasional aplikasi hingga 2.500 entri terbaru siap ditarik ulang atau dibersihkan antar perangkat), ditambah 2 tab rekap otomatis: (7) Rekap_Nama_Aset dan (8) Jadwal_Servis (10 kolom incl. Kode Yayasan).',
      },
      {
        title: 'Cek Koneksi & Pemantauan Status Online/Offline 1 Menit',
        description:
          'Gunakan tombol "Cek Koneksi" untuk menguji sambungan—aplikasi langsung mengecek versi Apps Script (menampilkan info v3.5 beserta daftar 4 role RBAC yang didukung atau peringatan bila masih versi lama < v3.5) serta jumlah aset, ruangan, pengguna, dan aktivitas. Bilah atas juga terus memeriksa status koneksi database setiap 1 menit secara otomatis. Saat perubahan terjadi dari peran Petugas Sarpras, auto-kirim aset/perawatan & unggah foto Drive langsung dikirim ke database secara real-time dengan tampilan animasi proses kirim.',
      },
      {
        title: 'Integrasi Google AppSheet & Normalisasi Seluruh 4 Role di Tab "Pengguna"',
        description:
          'Jika sekolah mengedit data langsung dari Google AppSheet atau Google Sheets, buka Apps Script -> menu Pemicu (Triggers) -> Tambah Pemicu -> pilih fungsi "onSpreadsheetChangeForAppSheet", jenis peristiwa "Pada perubahan (On change)". Trigger ini otomatis mengisi ID unik, menyinkronkan ID Ruangan <-> Nama Ruangan, menjaga format teks "@" pada tanggal/kode aset/kode yayasan/nomor WA 08, menormalisasi waktu tab Log_Aktivitas, menghitung Jadwal Servis Berikutnya (s.d. 1095 hari), serta menormalisasi label role di tab Pengguna ke 4 role resmi (admin, wakasek_sarpras, petugas_sarpras, kepala_sekolah) beserta status "active" otomatis.',
      },
      {
        title: 'Unduh File Excel Kosongan (6-Tab) & Excel Database Lengkap (8-Tab .xlsx)',
        description:
          'Di bagian bawah halaman Kelola Database tersedia tombol "Unduh Excel Kosongan" (template 6-tab inti bersih siap isi offline termasuk Aset 23 kolom & Log_Aktivitas) dan "Unduh Excel Database (.xlsx)" (berisi seluruh data aktif 6 tab inti + Rekap_Nama_Aset + Jadwal_Servis = 8 tab dengan format Teks menjaga angka 0, Kode Aset & Kode Yayasan).',
      },
    ],
    tips: [
      'Setiap kali menempelkan kode Apps Script terbaru di editor Google Sheets, menekan Ctrl+S saja tidak cukup: Anda wajib klik Terapkan -> Kelola deployment -> Edit (ikon pensil) -> pilih "Versi baru" -> Terapkan agar URL Web App menjalankan versi terbaru v3.5 (mendukung format Kode Yayasan, sinkron langsung, pembersihan Log_Aktivitas, serta upload & tarik foto Google Drive).',
    ],
    importantNote:
      'Tombol "Tarik dari Spreadsheet" (ikon awan panah bawah di bilah atas atau tombol di Kelola Database) akan menyelaraskan data lokal browser dengan isi Spreadsheet dan mengunci UI sementara hingga proses tuntas.',
  },
  {
    id: 'pengaturan',
    chapter: 'Bab 8',
    title: 'Pengaturan Umum, Prefix & Nomor Urut Otomatis, Tema Gelap & Push PWA',
    summary:
      'Mengelola identitas sekolah, logo kustom setelah login, kategori ruangan & aset, format prefix dan counter kode otomatis, tema Terang/Gelap menyeluruh, serta pengingat Notifikasi Push PWA.',
    accentColor: 'rose',
    steps: [
      {
        title: 'Akses Dropdown Pengaturan (Sidebar & Ikon Gear Bilah Atas)',
        description:
          'Menu Pengaturan terbagi menjadi 5 sub-halaman rapi yang dapat diakses dari dropdown bilah samping maupun ikon Gear di pojok kanan atas: (1) Pengaturan Umum, (2) Pejabat & TTD Laporan, (3) Pengguna & Role, (4) Kelola Database, dan (5) Backup & Restore.',
      },
      {
        title: 'Identitas Sekolah, Logo Kustom, Warna Biru Tarakanita & Tema Terang / Gelap',
        description:
          'Ubah Nama Aplikasi, Nama Sekolah, dan Subjudul/Alamat Sekolah (tampil pada header dan kop surat laporan PDF). Anda dapat mengunggah Logo Sekolah kustom yang otomatis muncul di bilah samping dan laporan (sementara Halaman Login tetap memakai ikon permanen MAS.T3R). Warna dasar aplikasi menggunakan Biru ciri khas Tarakanita (#00529B / #003B73) yang dapat dipadukan dengan Tema Terang atau Tema Gelap kapan saja.',
      },
      {
        title: 'Kelola Kategori Ruangan & Kategori Aset Secara Dinamis',
        description:
          'Tambah atau hapus daftar kategori Ruangan (misal Ruang Kelas, Laboratorium, Perpustakaan, UKS) dan kategori Aset (misal Elektronik & TI, Furnitur, Alat Lab, Olahraga) agar sesuai dengan struktur sekolah Anda. Kategori baru otomatis muncul di form tambah/edit dan filter.',
      },
      {
        title: 'Prefix Kode & Sinkronisasi Nomor Urut Otomatis (Naik & Turun Saat Hapus)',
        description:
          'Atur awalan kode Aset (default "INV-SKL" -> INV-SKL-0001) dan kode Ruangan (default "R" -> R-0001). Nomor urut counter otomatis menyelaraskan dengan angka tertinggi yang ada di daftar aktif—baik ketika menambah, mengimpor Excel, menarik Spreadsheet, maupun ketika barang/ruangan dihapus (counter otomatis turun menyesuaikan sisa tertinggi atau dapat di-reset ke 0000).',
      },
      {
        title: 'Aktifkan Notifikasi Perangkat (Push PWA) & Uji Pengingat Servis',
        description:
          'Atur ambang hari pengingat sebelum jatuh tempo (default 14 hari). Tekan "Aktifkan Notifikasi Perangkat" untuk mengizinkan browser/Android mengirim pengingat rutin melalui Service Worker PWA, dan tekan "Uji Pengingat Jadwal Servis" untuk melihat simulasi notifikasi aset yang sedang mendekati/melewati jadwal.',
      },
    ],
    tips: [
      'Seluruh tata letak Pengaturan Umum sudah dirancang responsif hingga layar ponsel sempit (375px) sehingga kolom prefix dan tombol counter tidak tumpang-tindih.',
    ],
  },
  {
    id: 'pejabat-ttd',
    chapter: 'Bab 9',
    title: 'Pejabat Penandatangan Laporan, Barcode QR TTD Kustom & Pengaturan TTD',
    summary:
      'Mengatur nama, jabatan, NIP/NIK, serta 3 jenis tanda tangan resmi (TTD Basah, Upload Gambar TTD, atau Barcode QR TTD otomatis/kustom) untuk Kepala Sekolah, Wakasek Sarpras, dan Admin Inventaris pada semua laporan PDF.',
    accentColor: 'indigo',
    steps: [
      {
        title: 'Buka Pengaturan Pejabat & TTD (Menu Pengaturan atau Tombol di Laporan)',
        description:
          'Buka "Pengaturan -> Pejabat & TTD Laporan" (atau klik tombol "Atur Nama & TTD Pejabat" langsung di halaman Laporan). Di sini terdapat 3 blok pejabat resmi yang muncul di kaki setiap laporan PDF A4: (1) Kepala Sekolah, (2) Wakil Kepala Sekolah Bidang Sarana & Prasarana, dan (3) Admin / Petugas Inventaris.',
      },
      {
        title: 'Isi Nama Lengkap, Gelar & NIP / NIK Tiap Pejabat',
        description:
          'Masukkan nama lengkap beserta gelar dan NIP/NIK (opsional—jika tidak diisi, baris NIP otomatis dirapikan agar tidak menyisakan ruang kosong). Anda juga dapat mengatur Kota/Kabupaten tempat penandatanganan serta label tanggal di kop pengesahan laporan.',
      },
      {
        title: 'Pilih Jenis Tanda Tangan: TTD Basah, Gambar TTD, atau Barcode QR TTD',
        description:
          'Setiap pejabat bisa memilih jenis TTD secara terpisah: (a) "Kolom Kosong (TTD Basah)" untuk ditandatangani manual dengan pulpen setelah cetak; (b) "Upload Gambar TTD" untuk mengunggah gambar tanda tangan/stempel PNG/JPG transparan; atau (c) "Barcode QR TTD" untuk verifikasi digital modern.',
      },
      {
        title: 'Mode Barcode QR TTD: Pakai QR Otomatis vs Upload Barcode TTD Pribadi/Instansi',
        description:
          'Pada mode "Barcode QR TTD", sistem secara default membuat QR verifikasi resmi berisi identitas pejabat, nama sekolah, dan keterangan pengesahan MAS.T3R. Jika sekolah/pejabat sudah memiliki QR tanda tangan elektronik pribadi (misal QR BSrE/TTE atau QR instansi), klik "Upload Barcode TTD (PNG/JPG)" di blok pejabat tersebut—atau klik "Pakai QR Otomatis" untuk kembali ke QR bawaan sistem.',
      },
    ],
    tips: [
      'Gunakan gambar tanda tangan berlatar putih bersih atau PNG transparan agar hasil cetak PDF A4 terlihat rapi dan profesional.',
    ],
  },
  {
    id: 'akun-sync',
    chapter: 'Bab 10',
    title: 'Manajemen Pengguna (RBAC), Nomor WhatsApp, Profil Pribadi & Hapus Akun',
    summary:
      'Mengelola akun pengguna sekolah dengan 4 peran RBAC, menjaga angka 0 pada Nomor WhatsApp, menyetujui akun Pending, membatasi hak reset password (Admin & WKS), menghapus akun 1-klik, mengatur Profil Pribadi, serta konfirmasi Keluar Akun & keluar aplikasi di handphone.',
    accentColor: 'fuchsia',
    steps: [
      {
        title: 'Pahami 4 Peran RBAC, Akses Buku Panduan & Persetujuan Akun "Pending"',
        description:
          'Di menu "Pengaturan -> Pengguna & Role", Admin dapat memantau seluruh akun termasuk pendaftar baru berstatus "Pending". Tetapkan salah satu dari 4 peran: Admin (akses penuh), Wakil Kepala Sekolah (WKS — akses penuh termasuk kelola database & reset password pengguna lain, kecuali hapus/ubah role user lain), Petugas Sarpras (input/edit aset, ruangan, catat servis, cetak QR, unggah foto Drive & auto-sync perubahan, laporan, serta Buku Panduan), atau Kepala Sekolah (Beranda eksekutif, lihat/unduh/kirim Laporan termasuk Simpan ke Tab Sheet/Email/WA, serta Buku Panduan & Tentang Aplikasi).',
      },
      {
        title: 'Tambah / Edit Pengguna (+ Cek Kecocokan Password & No. WA Angka 0 Terjaga)',
        description:
          'Klik "+ Tambah Pengguna" atau "Edit" pada baris akun (tampil ergonomis sebagai dialog laci bawah di HP). Isi Nama Lengkap, Email, Nomor WhatsApp (disimpan bertipe teks agar angka "08..." tidak berubah menjadi "8..."), Role, serta Password minimal 6 karakter dengan kolom Konfirmasi Password untuk mencegah salah ketik.',
      },
      {
        title: 'Hapus Akun Instan 1-Klik & Sinkron Tab Pengguna (9 Kolom) ke Spreadsheet',
        description:
          'Admin dapat menghapus akun pengguna lain (selain akun dirinya sendiri yang sedang aktif) cukup dengan 1 kali klik konfirmasi "Hapus Akun"—dialog langsung tertutup seketika sementara sinkronisasi berjalan di latar belakang. Klik "Kirim Pengguna ke Sheets" bila ingin mendorong perubahan daftar pengguna secara manual.',
      },
      {
        title: 'Hak Khusus Reset Password Pengguna Lain (Hanya Admin & Wakasek Sarpras)',
        description:
          'Demi keamanan, tombol "Reset Password" untuk mengganti kata sandi milik akun pengguna lain hanya tersedia bagi role Admin dan Wakil Kepala Sekolah (WKS) lengkap dengan verifikasi kecocokan password baru. Petugas Sarpras dan Kepala Sekolah hanya dapat mengubah password miliknya sendiri.',
      },
      {
        title: 'Menu Ikon Pengguna, Ubah Password & Konfirmasi Keluar Akun di Handphone',
        description:
          'Klik ikon Pengguna di pojok kanan atas bilah aplikasi lalu buka "Profil Pengguna" untuk memperbarui Nama Lengkap, Email, dan Nomor WhatsApp pribadi (lengkap dengan tombol "Buka Chat WA"), atau klik "Ubah Password" untuk mengganti sandi Anda sendiri. Email dan Nomor WA profil ini otomatis dicantumkan sebagai identitas pengirim saat mengirim laporan. Khusus di handphone / PWA / Android APK, menekan tombol "Keluar Akun" akan menampilkan dialog konfirmasi "Keluar dari Akun?" terlebih dahulu (sebagaimana menekan tombol Kembali perangkat menampilkan konfirmasi "Keluar dari Aplikasi?") agar sesi tidak terputus tanpa sengaja.',
      },
    ],
    tips: [
      'Selalu pastikan minimal ada 1 akun Admin aktif agar sekolah tidak kehilangan akses pengelolaan peran pengguna.',
      'Di handphone / APK Android, dialog konfirmasi saat menekan "Keluar Akun" maupun tombol Kembali (Back) membantu mencegah keluar akun atau menutup aplikasi akibat sentuhan tidak sengaja.',
    ],
  },
  {
    id: 'backup',
    chapter: 'Bab 11',
    title: 'Backup & Restore Data (.json / Excel 6-Tab), Riwayat Aktivitas & Reset Data Aman',
    summary:
      'Mencadangkan seluruh database lokal beserta foto resolusi penuh & Log_Aktivitas ke file .json, memantau riwayat backup terakhir antar sesi, memulihkan dari .json maupun Excel (.xlsx/.XLSX), meninjau Riwayat Aktivitas Aplikasi, serta opsi Reset Data Contoh atau Kosongkan ke 0.',
    accentColor: 'sky',
    steps: [
      {
        title: 'Pantau Statistik Data Langsung (5 Kartu), Antrean Foto Drive & Riwayat Backup Terakhir',
        description:
          'Buka "Pengaturan -> Backup & Restore" untuk melihat jumlah Ruangan, Aset, Log Perawatan, Pengguna, dan Riwayat Aktivitas (Log_Aktivitas), status sinkronisasi foto aset ("Siap dikirim X foto · N di Drive"), estimasi ukuran file, serta tanggal & jam Backup Terakhir yang tersimpan permanen antar sesi browser.',
      },
      {
        title: 'Buat Backup Lengkap (.json) dengan Foto Resolusi Asli, TTD & Log_Aktivitas',
        description:
          'Klik "Unduh Backup JSON Lengkap (.json)" untuk menyimpan arsip utuh seluruh data aplikasi—mencakup pengaturan sekolah, gambar logo & barcode TTD pejabat, foto tiap aset, log servis, daftar akun pengguna, hingga seluruh riwayat aktivitas aplikasi (activityLogs). File JSON merupakan cadangan offline paling lengkap.',
      },
      {
        title: 'Restore / Pulihkan Data dari File .json maupun Excel 6-Tab (.xlsx / .XLSX)',
        description:
          'Seret atau pilih file cadangan .json maupun file Excel (.xlsx/.XLSX) yang dihasilkan oleh menu Kelola Database (mendukung 6 tab inti termasuk Log_Aktivitas dengan pencocokan nama tab fleksibel dan tidak sensitif huruf besar/kecil, seperti Aset/Barang atau Pengguna/Users). Tinjau ringkasan isi file pada pratinjau sebelum menjalankan pemulihan.',
      },
      {
        title: 'Tinjau & Bersihkan Riwayat Aktivitas Aplikasi, Pilih Mode Restore & Opsi Reset Aman',
        description:
          'Di halaman Backup & Restore tersedia panel "Riwayat Aktivitas Aplikasi (Log_Aktivitas)" yang dapat dicari serta disaring per kategori (Akses, Pengguna, Aset, Ruangan, Checklist, Perawatan, Laporan, Pengaturan, Backup, Sinkronisasi) lengkap dengan nama pelaku, peran, dan waktunya. Tersedia pula tombol "Bersihkan Log Aktivitas" (dengan konfirmasi aman di halaman) untuk menghapus seluruh riwayat log aktivitas secara instan sekaligus menyinkronkan ke database. Untuk restore, pilih "Timpa Semua Data" atau "Gabung Data (Merge)" (dilengkapi deteksi konflik penomoran otomatis misal R-IMP / INV-SKL-IMP), sementara zona paling bawah menyediakan konfirmasi ganda "Reset ke Data Contoh" atau "Kosongkan Semua ke 0".',
      },
    ],
    tips: [
      'Lakukan unduh Backup JSON secara rutin (misalnya sebelum membersihkan Log Aktivitas atau sebelum pembersihan data massal) dan simpan di komputer atau Google Drive arsip sekolah.',
    ],
    importantNote:
      'File cadangan Excel (.xlsx) tidak memuat foto perangkat beresolusi besar atau gambar TTD; untuk mencadangkan foto dan TTD secara lengkap tanpa Google Drive, gunakan Backup JSON (.json).',
  },
  {
    id: 'laporan',
    chapter: 'Bab 12',
    title: '11 Mode Laporan Resmi A4 PDF, Pratinjau PDF, Excel Rapi, Kartu Servis Massal, Email & WA',
    summary:
      'Mencetak 11 mode laporan terpadu (termasuk Rekap Per Kategori Aset & Lembar Stock Opname Audit) dengan filter ruangan lintas mode, preset rentang tanggal cepat, filter urgensi perawatan, Pratinjau PDF A4 langsung di layar, Kartu Servis Massal, Form Checklist Kebersihan A4 (28–31 hari), Excel (.xlsx) bergaya tabel & TTD resmi, simpan ke Rekap_Laporan, serta kirim Email & WhatsApp.',
    accentColor: 'violet',
    steps: [
      {
        title: 'Pilih Salah Satu dari 11 Mode Laporan Terpadu & Tombol Ekspor Rata Kanan',
        description:
          'Di menu "Laporan", seluruh tombol aksi ekspor cepat ("Kartu Servis Massal", "Cetak Rekap Per Ruangan", "Cetak Barcode (T&J 121)", dan "Checklist Kebersihan A4" untuk cetak 1 ruangan, ruangan terpilih, maupun semua ruangan sekaligus dengan pemilih Bulan otomatis 28–31 hari) tersusun berbaris rapi di sebelah kanan judul. Tersedia 11 mode laporan: (1) Laporan Per Ruangan (dropdown urut nomor ruangan), (2) Rekap Per Ruangan, (3) Semua Aset & Per Kategori, (4) Rekap Per Kategori Aset, (5) Laporan Per Tanggal Input / Perolehan, (6) Rekap Jumlah Berdasarkan Nama Aset, (7) Lembar Stock Opname Audit (kolom Fisik Ada, Selisih, Kondisi Aktual, & Paraf petugas untuk cek fisik lapangan), (8) Laporan Perawatan Rutin, (9) Riwayat & Biaya Servis, (10) Aset Rusak & Perlu Perbaikan, serta (11) Daftar Aset Lama (Rp 0).',
      },
      {
        title: 'Filter Ruangan Lintas Mode, Preset Rentang Tanggal Cepat & Filter Urgensi Perawatan',
        description:
          'Selain mode Laporan Per Ruangan, mode lintas ruangan (Semua Aset, Tanggal, Stock Opname, Perawatan Rutin, Riwayat Servis, Aset Rusak, dan Aset Lama) kini dilengkapi pemilih filter Ruangan ("Semua Ruangan" atau 1 ruangan tertentu). Pada mode Per Tanggal & Riwayat Servis tersedia tombol preset rentang tanggal cepat (Hari Ini, 7 Hari, 30 Hari, Bulan Ini, Tahun Ini), dan pada mode Perawatan Rutin tersedia filter status urgensi (Semua Terjadwal, Overdue, Due Soon, atau Aman).',
      },
      {
        title: 'Atur Pilihan Kolom (incl. Kode Yayasan), Format A4 Portrait & Pratinjau PDF',
        description:
          'Sesuaikan kolom tabel yang ingin ditampilkan melalui preset "Ringkas Portrait", "Standar", atau "Semua Kolom"—termasuk kolom opsional "Kode Yayasan" ("Kd. Yayasan") yang juga otomatis disertakan pada lembar Stock Opname Audit serta PDF/Excel terkait. Pilih "Cetak Normal (Multi-Halaman)" atau "Buat 1 Lembar (Siap Bingkai & Pajang)", lalu tekan "Pratinjau PDF" untuk memeriksa langsung hasil render A4 sebelum mengunduh.',
      },
      {
        title: 'Unduh PDF, Unduh Excel Bergaya Resmi (.xlsx) & Simpan Rekap ke Tab Sheet ("Rekap_Laporan")',
        description:
          'Tekan "Unduh PDF", "Unduh Excel (.xlsx)" (dibuat dengan ExcelJS lengkap dengan kop sekolah, judul laporan, header biru Tarakanita #00529B, kolom Kode Aset & Kode Yayasan berformat teks "@", baris zebra, format Rupiah #,##0, baris TOTAL disorot, dan blok tanda tangan 3 pejabat), atau "Simpan Rekap ke Tab Sheet" (menulis ringkasan laporan ke tab Rekap_Laporan Spreadsheet via Apps Script v3.5 / Google OAuth disertai tautan langsung #gid).',
      },
      {
        title: 'Kirim Laporan Langsung ke Email (Lampiran PDF) & WhatsApp (wa.me / Gateway HTTPS)',
        description:
          'Klik "Kirim Email" untuk mengirimkan file PDF laporan langsung sebagai lampiran ke email Kepala Sekolah/pihak terkait melalui Apps Script (MailApp) dengan mencantumkan nama, email, dan WA pengirim dari Profil Anda. Klik "Kirim WhatsApp" untuk mengirim lewat tautan resmi wa.me (tanpa token, opsional menyertakan link PDF Google Drive) atau kirim otomatis via proxy server WA Gateway HTTPS (Fonnte/Wablas/Webhook tervalidasi domain publik). Nomor 08... maupun +628... otomatis dinormalisasi ke 628....',
      },
    ],
    tips: [
      'Buku Panduan Pengguna ini juga dapat diunduh sebagai PDF A4 lengkap melalui tombol "Unduh Buku Panduan Lengkap (PDF)"—berisi Halaman Cover sampul penuh di halaman 1, Daftar Isi bernomor halaman otomatis tanpa ruang kosong di halaman 2, lalu Bagian A (Mulai Cepat), Bagian B (Matriks RBAC), Bab 1–13 bergambar, dan Bagian C (FAQ) mulai halaman 3.',
      'Untuk menempel daftar inventaris di dinding tiap ruang kelas/lab, gunakan Mode 1 (Laporan Per Ruangan) dengan opsi "Buat 1 Lembar (Siap Bingkai)", dan gunakan Mode 7 (Lembar Stock Opname Audit) saat melakukan sensus fisik barang per semester/tahun.',
    ],
  },
  {
    id: 'aktivitas',
    chapter: 'Bab 13',
    title: 'Rekam Jejak Aktivitas Aplikasi (Log_Aktivitas), Pembersihan Log & Sinkronisasi Dua Arah',
    summary:
      'Setiap tindakan operasional di MAS.T3R otomatis tercatat ke database lokal IndexedDB (v3), dapat ditinjau, dicari, atau dibersihkan di Backup & Restore, disinkronkan langsung dua arah ke tab Log_Aktivitas Google Spreadsheet via Apps Script v3.5 / OAuth, serta disertakan pada cadangan JSON dan Excel 6-Tab.',
    accentColor: 'emerald',
    steps: [
      {
        title: 'Pencatatan Otomatis Seluruh Aktivitas Operasional Aplikasi',
        description:
          'Setiap aktivitas penting pengguna—mulai dari Masuk/Keluar akun, pendaftaran & pengelolaan Pengguna, tambah/edit/hapus/salin/edit massal/impor Aset & Ruangan, cetak Checklist Kebersihan A4 (satuan, terpilih, maupun semua), catat Servis perawatan, unduh/kirim Laporan (PDF, Excel, Email, WhatsApp, Rekap_Laporan), perubahan Pengaturan/Pejabat TTD, Backup/Restore/Reset, hingga Kirim & Tarik Spreadsheet—otomatis dicatat sebagai entri kronologis lengkap dengan pelaku, peran, kategori, target objek, dan detail.',
      },
      {
        title: 'Penyimpanan Lokal IndexedDB (v3) yang Tahan Offline & Muat Ulang Halaman',
        description:
          'Seluruh catatan aktivitas disimpan secara lokal pada store activityLogs di IndexedDB browser (versi 3). Bahkan saat perangkat sedang offline atau halaman dimuat ulang, jejak aktivitas tetap tersimpan aman dan langsung disinkronkan ke cloud saat perubahan terjadi.',
      },
      {
        title: 'Telusuri, Cari, Filter & Bersihkan Riwayat Aktivitas di Backup & Restore',
        description:
          'Buka "Pengaturan -> Backup & Restore" lalu gulir ke bagian "Riwayat Aktivitas Aplikasi (Log_Aktivitas)". Gunakan kotak pencarian untuk melacak berdasarkan nama pengguna, aksi, nama barang/ruangan, atau detail aktivitas, klik chip filter kategori, atau gunakan tombol "Bersihkan Log Aktivitas" (dengan konfirmasi aman) bila ingin mengosongkan seluruh log aktivitas di perangkat maupun database.',
      },
      {
        title: 'Sinkronisasi Dua Arah dengan Tab "Log_Aktivitas" Google Spreadsheet (Apps Script v3.5)',
        description:
          'Saat sinkronisasi ke Spreadsheet berjalan, hingga 2.500 entri Log_Aktivitas terbaru otomatis dikirim ke tab Log_Aktivitas (10 kolom: ID, Waktu, Pengguna, Role, Kategori, Aksi, Jenis Objek, Nama Target, ID Target, Detail Aktivitas). Sebaliknya, saat menekan "Tarik dari Spreadsheet" (atau membuka aplikasi di perangkat baru dengan database server terpusat), MAS.T3R otomatis menarik dan menggabungkan entri Log_Aktivitas dari Spreadsheet tanpa duplikasi ID.',
      },
      {
        title: 'Ekspor & Pemulihan Lewat Backup JSON (.json) serta Excel Database (6-Tab / 8-Tab .xlsx)',
        description:
          'Cadangan Backup JSON (.json) menyertakan penuh daftar activityLogs, sementara "Unduh Excel Database" maupun "Unduh Excel Kosongan" di Kelola Database menyertakan sheet Log_Aktivitas. Saat melakukan Restore (.json maupun .xlsx), sistem meninjau tab Log_Aktivitas di pratinjau dan memulihkan atau menggabungkannya secara cerdas (cadangan versi lama tanpa tab Log_Aktivitas tetap aman karena riwayat lokal perangkat tidak hilang).',
      },
    ],
    tips: [
      'Gunakan filter kategori "Checklist" atau "Laporan" di Riwayat Aktivitas untuk menelusuri siapa yang terakhir mencetak Checklist Kebersihan bulanan atau mengirim laporan PDF ke Kepala Sekolah.',
      'Pastikan Google Apps Script sudah diperbarui ke versi v3.5 (Terapkan -> Kelola deployment -> Edit -> Versi baru -> Terapkan) agar format Kode Yayasan, sinkronisasi langsung beranimasi, cek status 1 menit, & pembersihan Log_Aktivitas berjalan penuh.',
    ],
    importantNote:
      'Aktivitas sinkronisasi latar belakang yang baru selesai tidak kembali menandai data sebagai "belum disinkron" agar tidak memicu pengulangan pengiriman otomatis secara terus-menerus.',
  },
];

export const GUIDE_FAQ_ITEMS: GuideFaqItem[] = [
  {
    id: 'faq-1',
    category: 'Login & Koneksi',
    question: 'Mengapa tab "Link Sheet" atau "WA Gateway" hilang di halaman Login?',
    answer:
      'Secara otomatis, aplikasi menyembunyikan tab "Link Sheet" dan "WA Gateway" ketika koneksi Google Spreadsheet dan konfigurasi WA Gateway sudah terhubung/aktif agar layar login tetap ringkas. Untuk membukanya kembali kapan saja, klik tombol "Kelola Link Sheet" atau "Ubah WA Gateway" pada kartu Status Koneksi Database di panel kiri layar Login.',
  },
  {
    id: 'faq-2',
    category: 'Spreadsheet & Apps Script',
    question:
      'Muncul pesan "Apps Script mengembalikan halaman HTML bukan JSON" saat Kirim/Tarik/Cek Koneksi?',
    answer:
      'Penyebabnya adalah hak akses deployment Web App di Google Apps Script belum dibuka untuk publik. Buka editor Apps Script -> Terapkan -> Kelola deployment -> Edit -> pastikan "Jalankan sebagai" dipilih Saya dan "Yang memiliki akses" dipilih Siapa saja (Anyone), lalu salin ulang URL .../exec.',
  },
  {
    id: 'faq-3',
    category: 'Pengguna & Excel',
    question:
      'Bagaimana cara agar angka 0 di depan Nomor WhatsApp (0812...) tidak hilang di Spreadsheet/Excel?',
    answer:
      'MAS.T3R sudah otomatis memformat kolom Nomor WhatsApp sebagai Teks Biasa ("@") dan mengirim nilai dengan mode RAW sehingga angka 0 tetap terjaga. Jika Anda mengetik langsung di Google Sheets/AppSheet, pastikan fungsi trigger "onSpreadsheetChangeForAppSheet" aktif atau format kolom D pada tab Pengguna sebagai Teks Biasa.',
  },
  {
    id: 'faq-4',
    category: 'Aset & Impor Excel',
    question:
      'Bagaimana cara menginput barang inventaris lama sekolah yang tidak diketahui harganya?',
    answer:
      'Pada form Tambah/Edit Aset maupun Edit Massal, centang opsi "Barang Lama / Aset Lama". Harga satuan otomatis diset ke Rp 0 dan item tersebut akan ikut terhitung dalam indikator "Aset Lama" di Beranda serta dapat dicetak terpisah pada Laporan Mode Daftar Aset Lama (Rp 0).',
  },
  {
    id: 'faq-5',
    category: 'Aset & Impor Excel',
    question:
      'Apakah hasil Ekspor Excel aset sudah sesuai dengan format impor yang ada dan bisa langsung diimpor kembali?',
    answer:
      'Ya. Tombol "Ekspor Excel" di halaman Daftar Aset langsung menghasilkan file .xlsx dengan struktur kolom, sheet "Referensi_Input", dan Data Validation dropdown yang persis sama dengan format di "+ Tambah Aset -> Impor Excel" (Per Ruangan, Ruangan Terpilih, atau 1 Sheet Gabungan "Import_Aset"). Selain itu, fitur Impor Excel kini juga mendukung impor balik (round-trip) dari file Excel menu Laporan maupun Kelola Database secara otomatis tanpa mengimpor baris TOTAL atau tanda tangan.',
  },
  {
    id: 'faq-6',
    category: 'QR & Printer',
    question:
      'Posisi cetak stiker barcode Tom & Jerry No. 121 meleset atau ukuran label mengecil saat dicetak?',
    answer:
      'Pastikan di jendela Print browser/sistem operasi Anda memilih ukuran kertas yang sesuai (atau cetak dari file "PDF Multi-Lembar" yang diunduh) dan atur Skala/Scale menjadi "100% / Actual Size" (matikan opsi "Fit to printable area" atau "Shrink to fit"). Gunakan pengaturan "Mulai dari Posisi Label ke" (1–10) jika lembar stiker T&J 121 masih memiliki sisa slot.',
  },
  {
    id: 'faq-7',
    category: 'QR & Kamera',
    question:
      'Mengapa foto QR dari galeri HP gagal terbaca saat diunggah ke menu Pindai QR?',
    answer:
      'Pastikan kode QR di dalam foto terlihat utuh (tidak terpotong tepinya), cukup terang, tidak terlalu miring/buram, dan memiliki kontras jelas antara kotak hitam dan latar putih. Anda juga dapat memotong (crop) foto agar lebih fokus ke area QR sebelum mengunggah ulang.',
  },
  {
    id: 'faq-8',
    category: 'Laporan & WhatsApp',
    question:
      'Apa perbedaan kirim WhatsApp lewat "wa.me (Tanpa Token)" dengan "WA Gateway HTTPS"?',
    answer:
      'Mode wa.me tidak membutuhkan token API berbayar—aplikasi membuka aplikasi WhatsApp/WA Web dengan teks laporan & link PDF Google Drive (jika Apps Script terhubung) yang sudah terisi otomatis, Anda tinggal menekan Send. Mode WA Gateway HTTPS (misal Fonnte/Wablas) mengirim pesan langsung secara otomatis di latar belakang melalui proxy server aman tanpa perlu membuka tab WhatsApp.',
  },
  {
    id: 'faq-9',
    category: 'Perangkat, APK & Offline',
    question:
      'Apakah MAS.T3R bisa diinstal di HP Android / Desktop, bagaimana ikon barunya, dan apa fungsi konfirmasi saat keluar?',
    answer:
      'Ya. MAS.T3R mendukung Progressive Web App (PWA) maupun aplikasi Android APK dengan ikon resmi MAS.T3R berlatar putih bersih, Service Worker cache offline, dan database lokal browser (IndexedDB). Anda bisa memasangnya ke layar utama HP atau menginstal APK Android. Di handphone, menekan tombol Kembali (Back) terlebih dahulu menutup modal atau kembali ke Beranda; saat di Beranda/Login, muncul pesan konfirmasi "Keluar dari Aplikasi?" agar tidak tertutup secara tidak sengaja, begitu juga tombol "Keluar Akun" di HP dilengkapi dialog konfirmasi.',
  },
  {
    id: 'faq-10',
    category: 'Keamanan & Hak Akses',
    question:
      'Mengapa tombol Hapus Aset/Ruangan atau menu Pengaturan tidak muncul di akun saya, dan siapa saja yang dapat membuka Buku Panduan atau memakai Apps Script?',
    answer:
      'Tampilan menu disesuaikan dengan Role akun Anda. Petugas Sarpras tidak memiliki akses hapus data atau mengubah pengaturan sistem, namun tetap dapat menginput aset/ruangan, mencatat servis, mengunggah foto ke Drive, menyinkronkan perubahan, dan mengirim laporan. Kepala Sekolah melihat Beranda Eksekutif serta dapat mencetak/mengirim Laporan (PDF, Excel, Email, WhatsApp, dan Simpan Rekap ke Tab Sheet). Seluruh 4 peran aktif (Admin, Wakasek Sarpras, Petugas Sarpras, dan Kepala Sekolah) dapat membuka Buku Panduan Lengkap (web maupun unduh PDF) serta halaman Tentang Aplikasi.',
  },
  {
    id: 'faq-11',
    category: 'Spreadsheet & Apps Script',
    question:
      'Mengapa tombol "Simpan Rekap ke Tab Sheet" atau "Log_Aktivitas" menampilkan peringatan versi lama di Spreadsheet?',
    answer:
      'Fitur tulis tab "Rekap_Laporan", sinkronisasi langsung 2 arah tab "Log_Aktivitas", format kolom Kode Yayasan, cek status Database Online/Offline, unggah foto aset, serta tarik foto aset dari Google Drive memerlukan Apps Script v3.5 (atau koneksi Google OAuth untuk tab Spreadsheet). Jika kode di Google Apps Script masih versi lama (< v3.5) atau baru ditempel lalu hanya menekan Simpan, URL Web App tetap menjalankan kode lama. Solusinya: salin kode Apps Script v3.5 dari menu Pengaturan -> Kelola Database, tempel di Ekstensi -> Apps Script, Simpan, lalu klik Terapkan -> Kelola deployment -> ikon Pensil (Edit) -> pada kolom Versi pilih "Versi baru" -> Terapkan. Pastikan juga Link Google Spreadsheet di Kelola Database mengarah ke file Spreadsheet yang sama.',
  },
  {
    id: 'faq-12',
    category: 'Foto Aset & Google Drive',
    question:
      'Bagaimana cara kerja simpan & tarik foto aset Google Drive serta arti indikator "Siap dikirim X foto"?',
    answer:
      'Setiap kali Anda menambahkan foto barang lewat form Tambah/Edit Aset, Detail Aset, maupun Input Cepat per Ruangan, aplikasi otomatis mengunggah foto ke folder Google Drive "MAS.T3R - Database Sekolah / Foto_Aset" apabila Apps Script v3.5 (atau Google OAuth) sudah aktif. Jika perangkat sedang offline atau koneksi belum diatur, foto disimpan aman secara lokal dan dihitung pada penghitung real-time "Siap dikirim X foto". Setelah terhubung, perubahan langsung tersinkronisasi atau dapat dipicu lewat ikon Kirim ke Database—dan sebaliknya saat menekan ikon Tarik dari Database, foto aset dari Google Drive otomatis ikut diunduh ke aplikasi.',
  },
  {
    id: 'faq-13',
    category: 'Kebersihan & Lokasi',
    question:
      'Bagaimana cara mencetak Form Checklist Kebersihan sekaligus untuk beberapa/semua ruangan dan menyesuaikan jumlah kolom tanggal tiap bulan?',
    answer:
      'Ada dua cara praktis: (1) Dari menu Lokasi -> klik "Edit Massal", lalu centang ruangan yang diinginkan dan tekan "Checklist (N)" atau langsung tekan "Cetak Checklist Semua (Total)"; atau (2) Klik "Checklist Kebersihan A4" di header menu Lokasi/Laporan lalu pilih cakupan "Ruangan Terpilih" atau "Semua Ruangan". Di dalam modal, pilih Bulan & Tahun melalui pemilih bulan sehingga Tabel 2 otomatis menyesuaikan jumlah hari kalender bulan tersebut (16–28, 16–29 kabisat, 16–30, atau 16–31) dengan lebar presisi 182 mm sejajar Tabel 1, sementara mode "Deteksi Otomatis" menyesuaikan 11 template jenis ruangan untuk tiap halaman dalam 1 file PDF.',
  },
  {
    id: 'faq-14',
    category: 'Foto Aset & Media',
    question:
      'Mengapa foto langsung dari kamera HP beresolusi tinggi aman diunggah dan berapa batas ukuran akhirnya?',
    answer:
      'Aplikasi menerima file foto mentah hasil kamera langsung maupun galeri hingga ukuran 25 MB, lalu otomatis mengecilkan dimensi (maks. lebar 800px) dan menyesuaikan tingkat kompresi gambar sebelum memvalidasi batas akhir maksimal 5 MB per foto. Dengan cara ini, jepretan langsung kamera smartphone (> 5 MB mentah) otomatis diproses agar muat dan ringan saat diunggah ke Google Drive. Penolakan hanya terjadi apabila file mentah sangat ekstrem (> 25 MB) atau hasil kompresi tetap melebihi 5 MB.',
  },
  {
    id: 'faq-15',
    category: 'Aktivitas & Sinkronisasi',
    question:
      'Apakah seluruh aktivitas di aplikasi tercatat, bisa ditarik antar perangkat/komputer, atau dibersihkan?',
    answer:
      'Ya. Mulai versi Apps Script v3.5, seluruh aktivitas operasional tercatat otomatis di IndexedDB lokal, langsung dikirim ke tab Log_Aktivitas (10 kolom) dengan layar kunci animasi transfer data saat terjadi perubahan, serta dibagikan otomatis jika server lokal sudah terhubung ke database untuk dibuka dari komputer/perangkat berbeda. Anda juga dapat membersihkan seluruh log aktivitas melalui tombol "Bersihkan Log Aktivitas" di menu Pengaturan -> Backup & Restore.',
  },
  {
    id: 'faq-16',
    category: 'Login & Koneksi',
    question:
      'Apakah Link Google Spreadsheet dan URL Apps Script bisa diisi menggunakan short link seperti s.id atau bit.ly?',
    answer:
      'Ya. Baik pada tab "Link Sheet" di Halaman Login maupun di menu Pengaturan -> Kelola Database, Anda dapat mengetik atau menempelkan short link (misalnya s.id/db-mast3r, s.id/gs-mast3r, atau bit.ly/...) baik dengan maupun tanpa awalan https://. Saat Anda menekan Simpan, Hubungkan, Cek Koneksi, atau Sinkronisasi, server aplikasi otomatis menelusuri short link tersebut menuju URL resmi docs.google.com/spreadsheets atau script.google.com/macros/s/.',
  },
  {
    id: 'faq-17',
    category: 'Akses & Hosting',
    question:
      'Bagaimana cara mengakses MAS.T3R melalui domain sekolah (/mast3r/) maupun server lokal (port 8520)?',
    answer:
      'MAS.T3R mendukung akses langsung di server lokal http://localhost:8520 (maupun http://localhost:8520/mast3r/) serta di balik reverse proxy subpath publik http://tarakanita.ddns.net/mast3r/. Seluruh aset antarmuka, ikon PWA, Service Worker, dan rute API otomatis menyesuaikan jalur dasar (/mast3r/ atau /) sehingga short link maupun WA Gateway tetap berfungsi normal di kedua alamat tersebut.',
  },
  {
    id: 'faq-18',
    category: 'Laporan & Ekspor',
    question:
      'Apa saja mode laporan terbaru di menu Laporan dan bagaimana cara melihat pratinjau PDF sebelum mengunduh?',
    answer:
      'Menu Laporan kini menyediakan 11 mode laporan terpadu, termasuk 2 mode baru: "Rekap Per Kategori Aset" (total entri, unit, kondisi, & nilai per kategori) dan "Lembar Stock Opname Audit" (PDF/Excel lengkap dengan kolom kosong Fisik Ada, Selisih, Kondisi Aktual, & Paraf untuk sensus fisik di lapangan). Anda juga dapat menyaring ruangan pada mode lintas ruangan, memakai preset rentang tanggal cepat, menekan "Pratinjau PDF" untuk mengecek tampilan A4 langsung di layar sebelum mengunduh, serta mencetak "Kartu Servis Massal" langsung dari header Laporan.',
  },
  {
    id: 'faq-19',
    category: 'Beranda & Tampilan',
    question:
      'Mengapa banner atas Beranda tampil ringkas saat dibuka dan apakah semua grafik juga bisa diminimize?',
    answer:
      'Secara bawaan, Hero Banner Biru Tarakanita dan Banner Total Semua Aset di Beranda diminimize menjadi 1 bilah informasi agar KPI langsung terlihat, dan bisa dibuka kapan saja via tombol "Tampilkan Banner". Selain itu, seluruh grafik Beranda (Ringkasan Kondisi Kesehatan Aset, Proporsi Kondisi Fisik, dan Sebaran Nilai & Jumlah Aset) masing-masing memiliki tombol Minimize/Tampilkan tersendiri serta tombol cepat "Minimize Semua Grafik" / "Tampilkan Semua Grafik" yang statusnya tersimpan otomatis di browser.',
  },
  {
    id: 'faq-20',
    category: 'Aset, QR & Laporan',
    question:
      'Bagaimana cara mengisi, mencari, dan mencetak "Kode Yayasan" di samping Kode Aset otomatis?',
    answer:
      'Setiap barang memiliki kolom tambahan "Kode Yayasan (Opsional)" yang dapat diketik manual (misal 012/YYS-TAR/2026) melalui Tambah/Edit Aset, Input Cepat per Ruangan, Edit Massal, maupun Impor/Ekspor Excel. Kode Yayasan juga ikut terindeks saat mencari atau memindai QR, tampil pada Detail Aset, Kartu Servis PDF A4 (kotak QR & tabel data), Label QR satuan maupun hasil Cetak Barcode Tom & Jerry No. 121/A4 (baris "Kd. Yayasan: ..." + data QR beserta filter "Hanya cetak aset yang punya Kode Yayasan" dan tombol "Barcode (N)" dari Edit Massal), Laporan PDF/Excel/Stock Opname, serta tersimpan pada kolom W tab Aset di Google Spreadsheet (Apps Script v3.5).',
  },
];

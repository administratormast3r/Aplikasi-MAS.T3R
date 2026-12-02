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
    title: 'Buat Akun Admin Pertama atau Hubungkan Database Spreadsheet',
    description:
      'Saat pertama kali membuka MAS.T3R tanpa pengguna, buat Admin Pertama pada tab "Setup Admin" atau tempel Link Google Spreadsheet + URL Apps Script v2.9 melalui tab "Link Sheet" lalu klik "Muat Ulang Akun".',
    menuPath: 'Halaman Login -> Setup Admin / Link Sheet',
  },
  {
    id: 'qs-2',
    stepNo: 2,
    title: 'Pasang & Uji Google Apps Script v2.9 (Opsional namun Direkomendasikan)',
    description:
      'Salin kode Apps Script v2.9 di menu Kelola Database, pasang di Google Spreadsheet (Ekstensi -> Apps Script), deploy sebagai Web App ("Jalankan sebagai: Saya", akses "Siapa saja", izinkan akses Drive/Spreadsheet/MailApp), lalu tekan "Cek Koneksi".',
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
    title: 'Daftarkan Lokasi Ruangan lalu Input atau Impor Aset (Foto Maks. 5 MB)',
    description:
      'Tambahkan ruangan secara manual atau lewat Impor Excel template 5-tab. Anda juga dapat langsung mengunduh Form Checklist Kebersihan Ruangan A4 siap bingkai dari menu Lokasi atau Laporan. Setelah ruangan tersedia, input aset menggunakan "+ Tambah Aset", "Input Cepat" (multi-item per ruangan sekaligus dengan foto otomatis ke Google Drive maks. 5 MB), atau Impor Excel massal.',
    menuPath: 'Lokasi & Aset',
  },
  {
    id: 'qs-6',
    stepNo: 6,
    title: 'Cetak Stiker Barcode QR (T&J 121), Checklist Kebersihan A4 & Laporan',
    description:
      'Cetak label barcode QR pada kertas stiker Tom & Jerry No. 121 atau A4 untuk ditempel di tiap ruangan dan perangkat. Cetak Form Checklist Kebersihan A4 untuk ditaruh di bingkai dinding kelas/lab, uji pemindaian lewat "Pindai QR", dan cetak laporan PDF A4 pertama Anda.',
    menuPath: 'Aset / Lokasi / Laporan -> Cetak Barcode (T&J 121)',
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
    feature: 'Cetak Form Checklist Kebersihan Ruangan A4 Siap Bingkai',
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
    feature: 'Kelola Database Google Spreadsheet & Apps Script',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Tidak',
    kepsek: 'Tidak',
  },
  {
    feature: 'Backup & Restore (.json / .xlsx) & Reset / Nol-kan Data',
    admin: 'Ya',
    wakasek: 'Ya',
    petugas: 'Tidak',
    kepsek: 'Tidak',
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
    title: 'Halaman Login, Pendaftaran Akun, Link Sheet & WA Gateway HTTPS',
    summary:
      'Langkah pertama membuka MAS.T3R: setup Admin pertama, login, pendaftaran akun baru beserta Nomor WhatsApp (angka 0 terjaga), serta pengaturan Link Sheet & WA Gateway yang otomatis menutup tab saat sudah terhubung/aktif.',
    accentColor: 'cyan',
    steps: [
      {
        title: 'Kenali Panel Informasi MAS.T3R, Status Koneksi & Identitas Pengembang',
        description:
          'Panel kiri layar Login menampilkan identitas resmi MAS.T3R (Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.), tagline "Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil.", kartu Status Koneksi Database Google Spreadsheet & status WA Gateway lengkap dengan tombol buka ulang pengaturan bila tab ditutup, serta informasi pengembang (Antonius Seno Pratomo, S.Kom).',
      },
      {
        title: 'Setup Admin Pertama atau Masuk ke Akun yang Sudah Ada',
        description:
          'Jika aplikasi baru pertama kali dipakai (belum ada pengguna dan belum tersambung ke Google Sheet), layar otomatis membuka tab "Setup Admin" untuk membuat akun Administrator utama (Nama Lengkap, Email, No. WhatsApp opsional, dan Password minimal 6 karakter). Jika akun sekolah sudah tersimpan di Google Spreadsheet, Anda bisa langsung menautkan Link Sheet lalu menekan "Muat Ulang Akun".',
      },
      {
        title: 'Daftar Akun Baru (+ Nomor WhatsApp Terjaga & Cek Kecocokan Password)',
        description:
          'Pada tab "Daftar Akun", calon pengguna (Petugas Sarpras, Wakasek, atau Kepala Sekolah) mengisi Nama, Email, Nomor WhatsApp (format 08... dijaga tetap bertipe teks agar angka 0 di depan tidak hilang), dan Password + Konfirmasi Password. Akun baru berstatus "Pending" (Menunggu Persetujuan) hingga Admin menetapkan perannya.',
      },
      {
        title: 'Auto-Hide Tab Link Sheet & WA Gateway Saat Sudah Terhubung / Aktif',
        description:
          'Panel kanan menampilkan logo permanen MAS.T3R tepat di atas tab navigasi. Ketika database Google Spreadsheet sudah terhubung dan WA Gateway sudah aktif tersimpan, tab "Link Sheet" dan tab "WA Gateway" otomatis disembunyikan agar layar login tetap ringkas dan bersih bagi pengguna biasa. Keduanya tetap dapat dibuka kembali kapan saja lewat tombol "Kelola Link Sheet" / "Ubah WA Gateway" di kartu Status Koneksi Database pada panel kiri.',
      },
      {
        title: 'Konfigurasi Tab WA Gateway (Fonnte, Wablas, atau Webhook HTTPS)',
        description:
          'Saat belum aktif (atau ketika dibuka kembali dari panel Status), buka tab "WA Gateway" untuk memilih layanan (Fonnte, Wablas, atau Webhook HTTPS lainnya), mengisi URL Endpoint wajib HTTPS dan Token API Device, serta membaca tata cara menautkan WhatsApp agar laporan dapat dikirim langsung tanpa membuka aplikasi WA.',
      },
    ],
    tips: [
      'Gunakan tombol "Muat Ulang Akun" di sebelah tombol Masuk jika Admin baru saja menyetujui akun Anda dari perangkat lain agar status terbaru langsung tertarik dari Spreadsheet.',
      'Halaman Login selalu menampilkan logo resmi permanen MAS.T3R, meskipun Anda mengganti logo sekolah di Pengaturan Umum (logo sekolah tampil setelah login di sidebar dan kop laporan).',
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
        title: 'Bilah Samping (Sidebar) Multi-Warna, Kartu Sinkronisasi & Status Foto Drive',
        description:
          'Di Desktop/Tablet, bilah samping kiri menampilkan logo sekolah sejajar tinggi teks MAS.T3R, kartu ringkas "Sinkronisasi Sheet" (menunjukkan status koneksi, mode Auto/Manual, indikator "Siap dikirim X foto" jika ada foto menunggu unggah ke Drive, dan tombol "Kelola Link Sheet") tepat di atas tombol "Pindai QR", lalu daftar menu dengan warna ikon dan aksen aktif yang berbeda-beda tiap menu (Beranda Biru Tarakanita, Aset Indigo, Lokasi Amber, Laporan Violet, Pengaturan Rose, Pejabat & TTD Ungu, Kelola Database Emerald, Backup & Restore Sky, Pengguna & Role Fuchsia, Buku Panduan Teal, Tentang Aplikasi Cyan).',
      },
      {
        title: 'Bilah Atas (Top Bar), Pencarian, Sinkron Cepat & Navigasi Mobile 5-Tombol',
        description:
          'Bilah atas menampilkan nama sekolah (klik untuk kembali ke Beranda), tombol cepat "Kirim ke Sheets" (sekaligus mengunggah antrean foto ke Drive) dan "Tarik dari Sheets" (ikut menarik foto aset dari Drive) bagi Admin/WKS, ikon Lonceng Notifikasi Servis dengan angka pengingat, tombol ganti Tema Terang/Gelap, ikon Pengaturan cepat, dan ikon Profil Pengguna. Di handphone, bilah bawah menampilkan 5 tombol ergonomis dengan warna aktif berbeda-beda (Beranda Biru, Aset Indigo, Lokasi Amber, Laporan Violet, Menu ☰).',
      },
      {
        title: 'Hero Biru Tarakanita, Banner Total Aset & 4 KPI Multi-Warna',
        description:
          'Bagian atas Beranda menampilkan Hero Banner Biru ciri khas Tarakanita, Banner Total Semua Aset bernuansa Sky/Cyan, 4 kartu KPI dengan aksen warna berbeda (Total Nilai Aset Indigo, Aset Kategori Rusak Rose, Jadwal Perawatan Amber, Lokasi & Ruangan Teal), serta kartu Ringkasan Kondisi Kesehatan Aset bernuansa Emerald.',
      },
      {
        title: 'Daftar Jadwal Servis, Ringkasan Ruangan & Pemantauan Jadwal Perawatan',
        description:
          'Setiap blok lanjutan di Beranda dibedakan dengan aksen warna lembut yang kontras di Mode Terang & Gelap: Grafik Proporsi Kondisi Fisik (Violet), Sebaran Nilai & Jumlah Aset (Biru Tarakanita), Jadwal Servis / Aset Rusak (Amber/Rose) lengkap dengan tab filter "Semua Terjadwal", "Mendesak", dan "Terjadwal Aman", Ringkasan Aset per Ruangan (Teal), serta tabel Pemantauan Jadwal Perawatan (Indigo).',
      },
      {
        title: 'Grafik Sebaran Nilai & Jumlah Aset (Kategori / Ruangan / Nama Barang)',
        description:
          'Kartu "Sebaran Nilai & Jumlah Aset" memungkinkan Anda beralih pengelompokan (Kategori / Ruangan / Nama Barang yang sama) dan satuan tampilan (Nilai Rupiah / Jumlah Unit Fisik). Label ditampilkan utuh tanpa terpotong sehingga memudahkan analisis aset bernilai atau berjumlah tertinggi.',
      },
      {
        title: 'Panel Laci Notifikasi Perawatan & "Tandai Selesai Servis" 1-Klik',
        description:
          'Klik ikon Lonceng di bilah atas untuk membuka laci Notifikasi Perawatan Rutin yang mengurutkan aset paling mendesak (Overdue di atas, lalu Due Soon sesuai ambang hari pengingat). Petugas dapat mengklik "Lihat Detail" atau langsung menekan "Tandai Selesai Servis" untuk mencatat servis rutin hari ini secara instan.',
      },
    ],
    tips: [
      'Di layar handphone, Anda dapat melakukan "Pull to Refresh" (tarik layar ke bawah di area paling atas) untuk menyegarkan data lokal & sinkronisasi.',
      'Gunakan mode "Nama Barang" pada kartu Sebaran Nilai di Beranda untuk mengetahui jenis perangkat apa yang paling banyak menyerap anggaran sekolah.',
    ],
  },
  {
    id: 'lokasi',
    chapter: 'Bab 3',
    title: 'Manajemen Lokasi & Ruangan, Action ▾ Terpadu, Aksi Massal & Impor Excel',
    summary:
      'Mengelola daftar ruang kelas, laboratorium, kantor, Penanggung Jawab (PIC), tombol Action ▾ terpadu, pengurutan kolom tabel, penyalinan ruangan, aksi massal/hapus massal, serta Impor Excel (.xlsx) dengan dropdown validasi.',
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
          'Agar tampilan tabel tetap lapang, seluruh tindakan tiap ruangan—Lihat Aset di Ruangan, Edit Ruangan, Salin/Duplikat, Cetak Label QR Ruangan, Unduh PDF Daftar Aset Ruangan, hingga Hapus Ruangan—diringkas ke dalam 1 tombol "Action ▾" di ujung baris (atau tombol penuh lebar 44px di kartu HP).',
      },
      {
        title: 'Filter Kategori, Lantai, Pencarian PIC & Pengurutan Header Kolom',
        description:
          'Gunakan bilah pencarian adaptif di atas halaman untuk mencari berdasarkan Semua, Nama Ruangan, Kode Ruangan, atau Nama PIC, serta tombol "Pindai QR" untuk membuka ruangan langsung dari stikernya. Di tabel desktop, klik header kolom (Ruangan, Kode, Kategori, PIC, Total Aset, Nilai Aset) untuk mengurutkan naik/turun.',
      },
      {
        title: 'Pilih / Aksi Massal (Edit Massal Lokasi & Bulk Delete) + Penyesuaian Counter',
        description:
          'Klik "Pilih / Aksi Massal" untuk mencentang beberapa ruangan sekaligus. Anda dapat mengubah kategori/lantai/PIC secara massal atau menghapus beberapa ruangan sekaligus (Bulk Delete bagi Admin/WKS). Setiap kali ruangan dihapus, counter nomor urut kode ruangan otomatis menyesuaikan nomor tertinggi yang tersisa.',
      },
      {
        title: 'Impor Excel (.xlsx) Lokasi dengan Validasi Dropdown & Aman Pasca Hapus',
        description:
          'Pada modal "+ Tambah Ruangan -> tab Impor Excel", unduh template Excel yang sudah dilengkapi sheet "Referensi_Input" ber-dropdown Kategori & Lantai. Pembacaan kolom memprioritaskan judul persis (sehingga "Nama Ruangan"/"Kode Ruangan" tidak tertukar "ID Ruangan"). Cek duplikat hanya membandingkan terhadap ruangan aktif sehingga aman mengunggah ulang file pasca penghapusan (atau centang "Abaikan cek duplikat").',
      },
      {
        title: 'Cetak Form Checklist Kebersihan Ruangan A4 (Siap Bingkai & Diisi Manual Setiap Hari)',
        description:
          'Klik tombol "Checklist Kebersihan A4" di header menu Lokasi (atau dari tombol "Action ▾ -> Cetak Checklist Kebersihan A4" pada baris ruangan terkait, atau dari menu Laporan). Form ini dicetak dalam ukuran kertas A4 Portrait berbingkai ganda yang dirancang khusus untuk ditaruh di dalam bingkai kaca dinding ruangan. Form dilengkapi kop sekolah, nama ruangan & PIC, tabel checklist harian tanggal 1 s.d. 31 (menyapu/mengepel, kaca/pintu, meja/kursi/papan, tempat sampah, filter AC/ventilasi, kabel proyektor, dan penguncian/keamanan), catatan instruksi, serta 3 kolom tanda tangan (Petugas Piket/Kebersihan, PIC Ruangan, dan Wakasek/Kepala Sekolah) yang siap diisi paraf/centang manual setiap hari.',
      },
    ],
    tips: [
      'Cetak Form Checklist Kebersihan A4 setiap awal bulan, masukkan ke dalam bingkai kaca di dinding ruangan kelas atau laboratorium, dan minta petugas piket memberi centang atau paraf setiap selesai membersihkan ruangan.',
      'Menghapus ruangan tidak akan langsung membuang barang inventaris di dalamnya tanpa peringatan; sistem akan menampilkan konfirmasi jumlah aset yang terdampak di ruangan tersebut.',
      'Penanda "Baru" otomatis tampil pada ruangan yang baru saja ditambahkan pada sesi atau hari terkait agar mudah ditemukan di baris teratas.',
    ],
  },
  {
    id: 'aset',
    chapter: 'Bab 4',
    title: 'Manajemen Aset, Input Cepat Ruangan, Catat Servis & Edit Massal',
    summary:
      'Mengelola inventaris barang baru maupun Aset Lama (Rp 0), Input Cepat per ruangan, Catat Servis cepat (header & Action ▾), tab Rekap Nama Sama, Edit Massal (lokasi, kondisi, harga, jadwal servis), & Impor Excel Rupiah.',
    accentColor: 'indigo',
    steps: [
      {
        title: 'Tambah Aset Baru (+ Auto-Simpan Foto Drive), Batas Foto 5 MB, "Barang Lama" & Interval Servis 3 Tahun',
        description:
          'Klik "+ Tambah Aset" untuk mencatat Kode Aset, Nama Barang, Merek/Tipe, Kategori, Lokasi Ruangan, Jumlah & Satuan, Kondisi, Tanggal Perolehan, Harga Satuan (atau centang "Barang Lama / Aset Lama" untuk Rp 0), Foto Perangkat (maksimal 5 MB per foto dengan peringatan otomatis jika ukuran melebihi batas), dan Interval Servis Rutin s.d. 3 tahun (1095 hari). Setiap foto yang diunggah lewat modal Tambah/Edit Aset otomatis dikirim ke Google Drive ("Foto_Aset") saat koneksi aktif—atau masuk antrean "Siap dikirim X foto" bila masih offline.',
      },
      {
        title: 'Fitur "Input Cepat" untuk Mendata Banyak Barang + Foto di 1 Ruangan Sekaligus',
        description:
          'Saat mendata ulang 1 ruang kelas atau laboratorium, klik tombol "Input Cepat" di header Aset. Pilih ruangan tujuan satu kali, lalu masukkan barang berturut-turut beserta foto aset dan jadwal servis—setiap kali menekan "Simpan & Lanjut Input", ruangan dan kategori terjaga, nomor kode otomatis naik, dan foto barang langsung dikirim ke Google Drive (atau dihitung pada indikator "Siap dikirim X foto" di menu Aset).',
      },
      {
        title: 'Catat Servis Cepat via Header ("Catat Servis") maupun "Action ▾ -> Catat Servis"',
        description:
          'Untuk mencatat servis tanpa masuk ke Detail Aset, klik tombol hijau "Catat Servis" di header (bisa mencari/memfilter aset Mendesak terlebih dahulu) atau klik "Action ▾ -> Catat Servis / Perawatan" pada baris aset terkait. Kolom Petugas/Teknisi sengaja dikosongkan agar mudah diisi nama teknisi internal maupun vendor pihak ke-3, lengkap dengan pilihan Jenis (Rutin/Perbaikan/Inspeksi), Biaya (Rp), Kondisi Hasil, dan pembaruan jadwal servis berikutnya otomatis.',
      },
      {
        title: 'Mode "Daftar Entri" vs "Jumlah per Nama Sama" (Rekap Nama Aset)',
        description:
          'Beralihlah antara tab "Daftar Entri" dan "Jumlah per Nama Sama" (atau klik tombol "Rekap Nama Aset"). Mode rekap otomatis mengelompokkan barang bernama sama lintas ruangan, menghitung jumlah entri, daftar ruangan penyebarannya, total unit fisik, rincian kondisi (Baik/Perawatan/Rusak), dan total nilai aset—lengkap dengan sakelar cakupan (Sesuai Filter / Semua Aset) dan tombol "Lihat Entri".',
      },
      {
        title: 'Filter Berlapis, Pencarian Global & Edit Massal (Termasuk Harga & Jadwal Servis)',
        description:
          'Saring daftar aset berdasarkan Ruangan, Kondisi, Status Perawatan (Semua / Overdue / Due Soon / Aman), maupun rentang Tanggal & Nilai Perolehan. Klik "Edit Massal" untuk mencentang banyak barang dan memperbarui Lokasi, Kondisi, Merek/Tipe, Harga Satuan (atau tandai Aset Lama Rp 0), serta Jadwal Servis (interval s.d. 1095 hari, Servis Terakhir & Berikutnya) secara serentak, atau lakukan Bulk Delete.',
      },
      {
        title: 'Impor Excel (.xlsx) Aset dengan Parsing Rupiah Akurat & Ruangan Cadangan',
        description:
          'Pada "+ Tambah Aset -> tab Impor Excel", sistem mengenali format harga Rupiah Indonesia seperti "Rp 1.500.000,-" secara akurat, memprioritaskan kolom "Ruangan" (mendukung pencocokan nama maupun kode ruangan), menyediakan pilihan "Ruangan Cadangan" jika kolom ruangan kosong/tidak ditemukan, serta menampilkan rincian pratinjau baris valid dan baris dilewati (duplikat) sebelum disimpan.',
      },
    ],
    tips: [
      'Gunakan filter Status Perawatan "Overdue" atau "Due Soon" untuk melihat daftar prioritas servis minggu ini.',
      'Pada daftar tabel Aset, kolom dan baris dirancang kontras tinggi baik untuk Mode Terang maupun Mode Gelap tanpa teks silau.',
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
          'Klik langsung nama barang pada tabel/kartu aset, pilih "Action ▾ -> Lihat Detail", klik aset pada kartu Jadwal Servis Beranda, atau pindai stiker QR aset. Jendela Detail menampilkan kode aset, lokasi ruangan + kode ruangan, merek/tipe, jumlah, total nilai, status jadwal perawatan (Overdue/Due Soon/Aman), dan catatan aset.',
      },
      {
        title: 'Unggah Foto Perangkat (Batas Maksimal 5 MB) -> Simpan Otomatis ke Google Drive',
        description:
          'Pada area foto di jendela Detail Aset (maupun Tambah/Edit Aset & Input Cepat), unggah foto kondisi nyata perangkat dari kamera atau galeri dengan ukuran maksimal 5 MB (sistem otomatis memberi peringatan jika foto melebihi 5 MB). Gambar otomatis dikompresi (maks. lebar 800px) dan langsung diunggah ke subfolder Google Drive "MAS.T3R - Database Sekolah / Foto_Aset" bila Apps Script v2.9 atau Google OAuth terhubung. Bila koneksi belum aktif atau offline, status lencana menampilkan "Siap dikirim 1 foto ke Google Drive" dan seluruh antrean ("Siap dikirim X foto") langsung ikut terkirim lewat tombol terpadu "Kirim ke Spreadsheet (+X Foto)" (serta terunduh otomatis ketika menjalankan "Tarik dari Spreadsheet").',
      },
      {
        title: 'Catat Riwayat Perawatan & Hitung Jadwal Servis Berikutnya Otomatis',
        description:
          'Klik "+ Catat Servis / Perawatan" di dalam Detail Aset untuk mencatat tanggal pengerjaan, jenis servis (Rutin, Perbaikan, atau Inspeksi), nama teknisi/vendor, biaya servis (Rp), kondisi barang setelah servis, dan catatan pekerjaan. Sistem otomatis menyimpan riwayat log, memperbarui tanggal servis terakhir, kondisi aset, serta menghitung tanggal Jadwal Servis Berikutnya sesuai interval aset.',
      },
      {
        title: 'Cetak Kartu Pemeliharaan / Kartu Servis PDF A4 Resmi',
        description:
          'Klik tombol "Kartu Servis PDF" di dalam Detail Aset (atau melalui "Action ▾ -> Cetak Kartu Servis PDF A4" langsung dari tabel Aset). Dokumen PDF A4 berisi kop identitas sekolah, informasi lengkap aset, posisi ruangan, seluruh tabel riwayat perawatan beserta biaya dan teknisi, serta kolom tanda tangan siap tempel di map arsip atau di samping unit mesin/AC/komputer.',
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
      'Memindai kode QR aset atau ruangan menggunakan kamera perangkat maupun foto galeri dengan validasi jelas, serta mencetak massal stiker barcode QR format Tom & Jerry No. 121 (10 label/lembar) atau kertas A4.',
    accentColor: 'purple',
    steps: [
      {
        title: 'Pindai QR via Kamera Langsung atau Unggah Gambar Galeri',
        description:
          'Klik tombol "Pindai QR" di bilah samping atau bilah pencarian Aset/Lokasi. Anda dapat mengaktifkan kamera belakang/depan secara langsung atau mengunggah foto kode QR dari galeri HP/komputer (dilengkapi pesan error yang jelas jika foto buram atau tidak mengandung kode QR). QR Aset otomatis membuka Detail Aset, sedangkan QR Ruangan otomatis memfilter daftar aset pada ruangan tersebut.',
      },
      {
        title: 'Cetak Label QR Satuan maupun Cetak Massal Barcode (T&J 121 / A4)',
        description:
          'Untuk 1 label saja, klik "Action ▾ -> Label QR" pada aset atau ruangan (tersedia tombol unduh gambar QR PNG atau cetak). Untuk banyak stiker sekaligus, klik "Cetak Barcode (T&J 121)" di menu Aset, Lokasi, atau Laporan, lalu pilih cakupan data: Aset saja, Ruangan saja, atau Keduanya (bisa juga saring ruangan atau centang pilihan tertentu).',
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
    title: 'Kelola Database MAS.T3R, Foto Google Drive, Apps Script v2.9 & AppSheet',
    summary:
      'Pusat sinkronisasi cloud di Pengaturan -> Kelola Database: koneksi Link Spreadsheet & Apps Script v2.9 (5 tab inti + Aset 22 kolom + Rekap_Nama_Aset & Jadwal_Servis), simpan & tarik foto otomatis Google Drive (Foto_Aset) terpadu di tombol "Kirim ke Spreadsheet (+X Foto)" dan "Tarik dari Spreadsheet", interval auto-kirim bebas, & ekspor Excel.',
    accentColor: 'emerald',
    steps: [
      {
        title: 'Buka Kelola Database & Pahami 2 Mode Koneksi (Apps Script vs Google OAuth)',
        description:
          'Buka "Pengaturan -> Kelola Database" (atau klik "Kelola Link Sheet" pada kartu Sinkronisasi di bilah samping). Mode yang paling mudah dan direkomendasikan adalah menggunakan URL Apps Script Web App v2.9 (tanpa perlu login OAuth berulang, mendukung Kirim/Tarik database beserta foto aset Google Drive, tulis tab Rekap_Laporan, Email & WA). Aplikasi juga mendukung akses Drive/Sheets melalui Google OAuth.',
      },
      {
        title: 'Cara Memasang atau Memperbarui Google Apps Script v2.9 di Spreadsheet Sekolah',
        description:
          'Buka Google Spreadsheet sekolah -> klik menu Ekstensi -> Apps Script -> hapus kode lama dan tempel seluruh kode yang disalin dari tombol "Salin Kode Script" -> Simpan (Ctrl+S). Untuk pemasangan pertama: klik Terapkan -> Deployment baru -> Jenis: Aplikasi web ("Jalankan sebagai": Saya, "Yang memiliki akses": Siapa saja / Anyone). Bila memperbarui dari script lama: wajib pilih Terapkan -> Kelola deployment -> ikon Pensil (Edit) -> pilih "Versi baru" -> Terapkan agar URL .../exec menjalankan v2.9 beserta aksi uploadAssetPhoto dan getDrivePhotos.',
      },
      {
        title: 'Sinkronisasi Foto Google Drive ("Foto_Aset") Terpadu di Kirim & Tarik Spreadsheet',
        description:
          'Informasi jumlah foto aset di Google Drive dan antrean lokal ("siap dikirim X foto ke Drive") digabung langsung di blok aksi "Kirim ke Spreadsheet" & "Tarik dari Spreadsheet" (tanpa kartu terpisah). Setiap foto dari Tambah/Edit Aset, Detail Aset, atau Input Cepat otomatis diunggah ke subfolder "MAS.T3R - Database Sekolah / Foto_Aset". Foto yang belum terkirim ikut terunggah otomatis dalam 1 klik tombol "Kirim ke Spreadsheet (+X Foto)", sedangkan tombol "Tarik dari Spreadsheet" (Apps Script v2.9 atau OAuth) ikut menarik foto aset dari Drive langsung ke aplikasi.',
      },
      {
        title: 'Struktur 7 Tab Spreadsheet (5 Tab Inti + 2 Tab Rekap Otomatis)',
        description:
          'Setiap kali menekan "Kirim ke Spreadsheet", Apps Script v2.9 menulis 5 tab database utama: (1) Ruangan, (2) Aset (22 kolom termasuk Nama Ruangan, ID Foto Drive, Link Foto Drive, dan Harga 0 untuk Aset Lama), (3) Riwayat_Perawatan, (4) Pengaturan, dan (5) Pengguna (9 kolom termasuk No. WhatsApp berformat teks "@" menjaga angka 0), ditambah 2 tab rekap otomatis yang selalu diperbarui: (6) Rekap_Nama_Aset dan (7) Jadwal_Servis.',
      },
      {
        title: 'Atur Interval Auto-Kirim Bebas & Uji Versi Skrip dengan "Cek Koneksi"',
        description:
          'Ketik angka interval sinkronisasi otomatis sesuai kebutuhan (satuan Menit atau Jam, maksimal 7 hari / 10.080 menit), atau isi 0 untuk Mode Manual. Gunakan tombol "Cek Koneksi" untuk menguji sambungan—aplikasi langsung mengecek versi Apps Script (menampilkan info v2.9 atau peringatan bila masih versi lama < v2.9) beserta jumlah aset, ruangan, dan pengguna.',
      },
      {
        title: 'Integrasi Google AppSheet dengan Trigger "onSpreadsheetChangeForAppSheet"',
        description:
          'Jika sekolah mengedit data langsung dari Google AppSheet atau Google Sheets, buka Apps Script -> menu Pemicu (Triggers) -> Tambah Pemicu -> pilih fungsi "onSpreadsheetChangeForAppSheet", jenis peristiwa "Pada perubahan (On change)". Trigger ini otomatis mengisi ID unik, menyinkronkan ID Ruangan <-> Nama Ruangan, menjaga format teks "@" pada tanggal/kode/nomor WA 08, dan menghitung Jadwal Servis Berikutnya (s.d. 1095 hari).',
      },
      {
        title: 'Unduh File Excel Kosongan (5-Tab) & Excel Database Lengkap (7-Tab .xlsx)',
        description:
          'Di bagian bawah halaman Kelola Database tersedia tombol "Unduh Excel Kosongan" (template 5-tab bersih siap isi offline) dan "Unduh Excel Database (.xlsx)" (berisi seluruh data aktif 5 tab inti + Rekap_Nama_Aset + Jadwal_Servis dengan format Teks menjaga angka 0 & kode inventaris).',
      },
    ],
    tips: [
      'Setiap kali menempelkan kode Apps Script terbaru di editor Google Sheets, menekan Ctrl+S saja tidak cukup: Anda wajib klik Terapkan -> Kelola deployment -> Edit (ikon pensil) -> pilih "Versi baru" -> Terapkan agar URL Web App menjalankan versi terbaru v2.9 (termasuk upload & tarik foto langsung dari Google Drive).',
    ],
    importantNote:
      'Tombol "Tarik dari Spreadsheet" akan menimpa data lokal browser saat ini dengan isi Spreadsheet beserta foto aset dari Google Drive ("Foto_Aset"). Pastikan Anda sudah menekan "Kirim ke Spreadsheet" atau membuat Backup JSON jika ada perubahan lokal yang belum tersimpan di cloud.',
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
      'Mengelola akun pengguna sekolah dengan 4 peran RBAC, menjaga angka 0 pada Nomor WhatsApp, menyetujui akun Pending, membatasi hak reset password (Admin & WKS), menghapus akun 1-klik, dan mengatur Profil Pribadi.',
    accentColor: 'fuchsia',
    steps: [
      {
        title: 'Pahami 4 Peran RBAC & Persetujuan Akun "Pending"',
        description:
          'Di menu "Pengaturan -> Pengguna & Role", Admin dapat memantau seluruh akun termasuk pendaftar baru berstatus "Pending". Tetapkan salah satu dari 4 peran: Admin (akses penuh), Wakil Kepala Sekolah (WKS — akses penuh kecuali kelola/hapus role pengguna lain), Petugas Sarpras (input/edit aset, ruangan, catat servis, cetak QR & laporan), atau Kepala Sekolah (eksekutif lihat Beranda & Laporan).',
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
        title: 'Menu Ikon Pengguna: Edit Profil, Nomor WhatsApp & Ubah Password Pribadi',
        description:
          'Klik ikon Pengguna di pojok kanan atas bilah aplikasi lalu buka "Profil Pengguna" untuk memperbarui Nama Lengkap, Email, dan Nomor WhatsApp pribadi (lengkap dengan tombol "Buka Chat WA"), atau klik "Ubah Password" untuk mengganti sandi Anda sendiri. Email dan Nomor WA profil ini otomatis dicantumkan sebagai identitas pengirim saat mengirim laporan dari menu Laporan.',
      },
    ],
    tips: [
      'Selalu pastikan minimal ada 1 akun Admin aktif agar sekolah tidak kehilangan akses pengelolaan peran pengguna.',
    ],
  },
  {
    id: 'backup',
    chapter: 'Bab 11',
    title: 'Backup & Restore Data (.json & Pulihkan Excel 5-Tab) serta Reset Data Aman',
    summary:
      'Mencadangkan seluruh database lokal beserta foto resolusi penuh ke file .json, memantau riwayat backup terakhir antar sesi, memulihkan dari .json maupun Excel (.xlsx/.XLSX), serta opsi Reset ke Data Contoh atau Kosongkan ke 0.',
    accentColor: 'sky',
    steps: [
      {
        title: 'Pantau Statistik Data Langsung, Antrean Foto Drive & Riwayat Backup Terakhir',
        description:
          'Buka "Pengaturan -> Backup & Restore" untuk melihat jumlah Ruangan, Aset, Log Perawatan, Pengguna, status sinkronisasi foto aset ("Siap dikirim X foto · N di Drive"), estimasi ukuran file, serta tanggal & jam Backup Terakhir yang tersimpan permanen antar sesi browser.',
      },
      {
        title: 'Buat Backup Lengkap (.json) dengan Foto Resolusi Asli & Tanda Tangan',
        description:
          'Klik "Unduh Backup JSON Lengkap (.json)" untuk menyimpan arsip utuh seluruh data aplikasi—mencakup pengaturan sekolah, gambar logo & barcode TTD pejabat, foto tiap aset, log servis, hingga daftar akun pengguna. File JSON merupakan cadangan offline paling lengkap.',
      },
      {
        title: 'Restore / Pulihkan Data dari File .json maupun Excel 5-Tab (.xlsx / .XLSX)',
        description:
          'Seret atau pilih file cadangan .json maupun file Excel (.xlsx/.XLSX) yang dihasilkan oleh menu Kelola Database (mendukung pencocokan nama tab secara fleksibel dan tidak sensitif huruf besar/kecil, seperti Aset/Barang atau Pengguna/Users). Tinjau ringkasan isi file pada pratinjau sebelum menjalankan pemulihan.',
      },
      {
        title: 'Pilih Mode "Timpa Semua Data" vs "Gabung Data (Merge)" & Opsi Reset Aman',
        description:
          'Pilih "Timpa Semua Data" jika ingin mengembalikan kondisi persis seperti isi file cadangan, atau "Gabung Data (Merge)" untuk menambahkan entri yang belum ada tanpa menghapus data aktif. Di bagian paling bawah tersedia zona Reset dengan konfirmasi ganda: "Reset ke Data Contoh" (template demo) atau "Kosongkan Semua ke 0" (bersih total untuk mulai pendataan dari nol).',
      },
    ],
    tips: [
      'Lakukan unduh Backup JSON secara rutin (misalnya setiap akhir bulan atau sebelum pembersihan data massal) dan simpan di komputer atau Google Drive arsip sekolah.',
    ],
    importantNote:
      'File cadangan Excel (.xlsx) tidak memuat foto perangkat beresolusi besar atau gambar TTD; untuk mencadangkan foto dan TTD secara lengkap tanpa Google Drive, gunakan Backup JSON (.json).',
  },
  {
    id: 'laporan',
    chapter: 'Bab 12',
    title: '9 Mode Laporan Resmi A4 PDF, Ekspor Excel, Simpan ke Sheet, Email & WA',
    summary:
      'Mencetak 9 mode laporan terpadu dalam grid 3x3 (Normal multi-halaman atau 1 Lembar Siap Bingkai anti-tumpuk), memilih kolom laporan, menyimpan rekap ke tab Rekap_Laporan Spreadsheet, serta mengirim laporan via Email & WhatsApp.',
    accentColor: 'violet',
    steps: [
      {
        title: 'Pilih Salah Satu dari 9 Mode Laporan Terpadu (Grid 3×3) & Filter Khusus',
        description:
          'Di menu "Laporan", tersedia tombol aksi cepat "Cetak Rekap Per Ruangan", "Cetak Barcode (T&J 121)", dan "Checklist Kebersihan A4" (untuk mengunduh form checklist kebersihan harian siap bingkai), serta 9 mode laporan: (1) Laporan Per Ruangan, (2) Rekap Per Ruangan, (3) Semua Aset & Per Kategori (bisa tampilkan seluruh aset atau saring 1 kategori), (4) Laporan Per Tanggal Input / Perolehan, (5) Rekap Jumlah Berdasarkan Nama Aset, (6) Laporan Perawatan Rutin, (7) Riwayat & Biaya Servis (filter jenis servis & rentang tanggal), (8) Aset Rusak & Perlu Perbaikan, serta (9) Daftar Aset Lama (Rp 0).',
      },
      {
        title: 'Atur Pilihan Kolom Laporan (Preset Ringkas / Standar / Semua Kolom)',
        description:
          'Sesuaikan kolom tabel yang ingin ditampilkan pada pratinjau dan PDF/Excel—seperti Kode, Nama Barang, Merek/Tipe (terpisah rapi), Ruangan, Jumlah, Kondisi, Harga Satuan, Total Nilai, hingga Jadwal Servis. Gunakan preset cepat "Ringkas Portrait", "Standar", atau "Semua Kolom" agar lebar kolom ideal di kertas A4.',
      },
      {
        title: 'Pilih Format PDF A4 Portrait: "Cetak Normal" vs "Buat 1 Lembar (Siap Bingkai)"',
        description:
          'Pilih "Cetak Normal (Multi-Halaman)" untuk daftar panjang dengan nomor halaman otomatis, atau pilih "Buat 1 Lembar (Siap Bingkai & Pajang)" untuk memadatkan daftar inventaris ruangan ke dalam 1 lembar A4 utuh yang cocok dibingkai/ditempel di pintu ruang kelas atau laboratorium. Tinggi kop surat, tabel, baris ringkasan, dan blok 3 tanda tangan dihitung dinamis agar bersih tanpa teks bertumpuk.',
      },
      {
        title: 'Unduh PDF, Unduh Excel & Simpan Rekap ke Tab Sheet ("Rekap_Laporan")',
        description:
          'Tekan "Unduh PDF", "Unduh Excel (.xlsx)", atau "Simpan Rekap ke Tab Sheet" (tersedia bila Apps Script v2.9 maupun Google OAuth aktif untuk menulis langsung ringkasan laporan ke tab Rekap_Laporan di Google Spreadsheet). Aplikasi memverifikasi langsung konfirmasi penulisan dari Apps Script serta menampilkan nama Spreadsheet tujuan dan tombol "Buka Google Sheet" yang langsung membuka tab Rekap_Laporan (#gid). Setiap aksi dilengkapi dialog konfirmasi laci bawah agar tidak salah tekan.',
      },
      {
        title: 'Kirim Laporan Langsung ke Email (Lampiran PDF) & WhatsApp (wa.me / Gateway HTTPS)',
        description:
          'Klik "Kirim Email" untuk mengirimkan file PDF laporan langsung sebagai lampiran ke email Kepala Sekolah/pihak terkait melalui Apps Script (MailApp) dengan mencantumkan nama, email, dan WA pengirim dari Profil Anda. Klik "Kirim WhatsApp" untuk mengirim lewat tautan resmi wa.me (tanpa token, opsional menyertakan link PDF Google Drive) atau kirim otomatis via proxy server WA Gateway HTTPS (Fonnte/Wablas/Webhook tervalidasi domain publik). Nomor 08... maupun +628... otomatis dinormalisasi ke 628....',
      },
    ],
    tips: [
      'Buku Panduan Pengguna ini juga dapat diunduh sebagai PDF A4 lengkap melalui tombol "Unduh Buku Panduan Lengkap (PDF)"—berisi Halaman Cover sampul penuh di halaman 1, Daftar Isi bernomor halaman otomatis tanpa ruang kosong di halaman 2, lalu Bagian A (Mulai Cepat), Bagian B (Matriks RBAC), Bab 1–12 bergambar, dan Bagian C (FAQ) mulai halaman 3.',
      'Untuk menempel daftar inventaris di dinding tiap ruang kelas/lab, gunakan Mode 1 (Laporan Per Ruangan) dengan opsi "Buat 1 Lembar (Siap Bingkai)" lalu pilih preset kolom "Ringkas Portrait".',
    ],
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
      'MAS.T3R v2.9 sudah otomatis memformat kolom Nomor WhatsApp sebagai Teks Biasa ("@") dan mengirim nilai dengan mode RAW sehingga angka 0 tetap terjaga. Jika Anda mengetik langsung di Google Sheets/AppSheet, pastikan fungsi trigger "onSpreadsheetChangeForAppSheet" aktif atau format kolom D pada tab Pengguna sebagai Teks Biasa.',
  },
  {
    id: 'faq-4',
    category: 'Aset & Impor Excel',
    question:
      'Bagaimana cara menginput barang inventaris lama sekolah yang tidak diketahui harganya?',
    answer:
      'Pada form Tambah/Edit Aset maupun Edit Massal, centang opsi "Barang Lama / Aset Lama". Harga satuan otomatis diset ke Rp 0 dan item tersebut akan ikut terhitung dalam indikator "Aset Lama" di Beranda serta dapat dicetak terpisah pada Laporan Mode 9 (Daftar Aset Lama Rp 0).',
  },
  {
    id: 'faq-5',
    category: 'Aset & Impor Excel',
    question:
      'Saya menghapus ruangan/aset lalu mengunggah ulang file Excel yang sama, apakah akan ditolak sebagai duplikat?',
    answer:
      'Tidak. Pengecekan duplikat saat Impor Excel hanya membandingkan dengan daftar ruangan atau aset yang saat ini aktif di database, sehingga data yang sudah dihapus aman diunggah ulang. Anda juga dapat mencentang opsi "Abaikan cek duplikat" jika memang sengaja ingin menambahkan item dengan nama serupa.',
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
    category: 'Perangkat & Offline',
    question:
      'Apakah MAS.T3R bisa diinstal di HP Android / Desktop dan dipakai saat internet lambat atau offline?',
    answer:
      'Ya. MAS.T3R mendukung Progressive Web App (PWA) dengan Service Worker cache offline dan database lokal browser (IndexedDB). Anda bisa memasangnya ke layar utama HP ("Tambahkan ke Layar Utama / Install App"), tetap melihat atau menginput data saat offline, lalu menekan "Kirim ke Spreadsheet" ketika internet kembali terhubung.',
  },
  {
    id: 'faq-10',
    category: 'Keamanan & Hak Akses',
    question:
      'Mengapa tombol Hapus Aset/Ruangan atau menu Pengaturan tidak muncul di akun saya?',
    answer:
      'Tampilan menu disesuaikan dengan Role akun Anda. Petugas Sarpras tidak memiliki akses hapus data atau mengubah pengaturan sistem, sedangkan Kepala Sekolah khusus melihat Beranda Eksekutif dan Laporan. Jika Anda membutuhkan akses tambahan, hubungi Admin sekolah untuk memperbarui peran Anda.',
  },
  {
    id: 'faq-11',
    category: 'Spreadsheet & Apps Script',
    question:
      'Mengapa tombol "Simpan Rekap ke Tab Sheet" menampilkan error versi lama atau tab Rekap_Laporan belum muncul di Spreadsheet?',
    answer:
      'Fitur tulis tab "Rekap_Laporan", unggah foto aset, serta tarik foto aset dari Google Drive memerlukan Apps Script v2.9 (atau koneksi Google OAuth). Jika kode di Google Apps Script masih versi lama atau baru ditempel lalu hanya menekan Simpan, URL Web App tetap menjalankan kode lama. Solusinya: salin kode Apps Script v2.9 dari menu Pengaturan -> Kelola Database, tempel di Ekstensi -> Apps Script, Simpan, lalu klik Terapkan -> Kelola deployment -> ikon Pensil (Edit) -> pada kolom Versi pilih "Versi baru" -> Terapkan. Pastikan juga Link Google Spreadsheet di Kelola Database mengarah ke file Spreadsheet yang sama, atau klik tombol "Buka Google Sheet" pada pesan sukses untuk langsung membuka tab Rekap_Laporan.',
  },
  {
    id: 'faq-12',
    category: 'Foto Aset & Google Drive',
    question:
      'Bagaimana cara kerja simpan & tarik foto aset Google Drive serta arti indikator "Siap dikirim X foto"?',
    answer:
      'Setiap kali Anda menambahkan foto barang lewat form Tambah/Edit Aset, Detail Aset, maupun Input Cepat per Ruangan, aplikasi otomatis mengunggah foto ke folder Google Drive "MAS.T3R - Database Sekolah / Foto_Aset" apabila Apps Script v2.9 (atau Google OAuth) sudah aktif. Jika perangkat sedang offline atau koneksi belum diatur, foto disimpan aman secara lokal dan dihitung pada penghitung real-time "Siap dikirim X foto" (tampil di sidebar, header, Daftar Aset, Detail Aset, & Kelola Database). Setelah terhubung, cukup klik tombol terpadu "Kirim ke Spreadsheet (+X Foto)" untuk mengirim seluruh data beserta foto tertunda—dan sebaliknya saat menekan "Tarik dari Spreadsheet", foto aset dari Google Drive otomatis ikut diunduh ke aplikasi.',
  },
  {
    id: 'faq-13',
    category: 'Kebersihan & Lokasi',
    question:
      'Bagaimana cara mencetak dan menggunakan Form Checklist Kebersihan Ruangan A4 Siap Bingkai?',
    answer:
      'Klik tombol "Checklist Kebersihan A4" di header menu Lokasi atau Laporan (atau lewat tombol Action ▾ -> "Cetak Checklist Kebersihan A4" pada salah satu baris ruangan). Pilih ruangan dan bulan/periode pemeriksaan, lalu klik "Unduh Checklist A4 (PDF)". File PDF dirancang dengan bingkai ganda elegan ukuran A4 Portrait siap cetak untuk ditaruh di dalam bingkai kaca dinding kelas/laboratorium. Tabel mencakup 31 kolom tanggal harian untuk 7 item kebersihan utama (lantai, kaca/kusen, meja/kursi/papan, tempat sampah, filter AC & ventilasi, kerapian kabel, dan keamanan/penguncian alat) yang siap diparaf atau dicentang manual oleh petugas kebersihan/piket setiap hari, serta 3 kolom tanda tangan resmi (Petugas Kebersihan, PIC Ruangan, dan Wakasek/Kepala Sekolah).',
  },
  {
    id: 'faq-14',
    category: 'Foto Aset & Media',
    question:
      'Berapa batas ukuran foto aset yang dapat diunggah dan apa yang terjadi jika melebihi batas?',
    answer:
      'Batas maksimal ukuran foto aset yang dapat diunggah adalah 5 MB per foto (baik dari kamera langsung maupun unggah galeri pada form Tambah/Edit Aset, Input Cepat per Ruang, dan Detail Aset). Jika file foto yang Anda pilih melebihi batas 5 MB, sistem akan langsung menolak file tersebut dan memunculkan notifikasi peringatan jelas yang menampilkan ukuran file foto yang Anda pilih, lalu meminta Anda memilih foto yang berukuran maksimal 5 MB sebelum dikompresi otomatis (lebar maks. 800px) dan diunggah ke Google Drive.',
  },
];

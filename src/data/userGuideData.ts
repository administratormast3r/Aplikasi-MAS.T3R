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
}

export const USER_GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'login',
    chapter: 'Bab 1',
    title: 'Halaman Login, Auto-Hide Tab Link Sheet & WA Gateway (+ Tata Cara)',
    summary:
      'Langkah pertama membuka MAS.T3R: logo tetap MAS.T3R berukuran besar di atas tab Masuk / Daftar Akun, pengaturan Link Sheet & WA Gateway beserta tata caranya yang otomatis menutup tab saat sudah terhubung/aktif, serta input Nomor WhatsApp saat mendaftar.',
    accentColor: 'cyan',
    steps: [
      {
        title: 'Kenali Panel Informasi MAS.T3R, Status Koneksi & Pengembang',
        description:
          'Panel kiri layar Login menampilkan identitas MAS.T3R (Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.), tagline "Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil.", kartu Status Koneksi Database Google Spreadsheet & status WA Gateway lengkap dengan tombol buka ulang pengaturan bila tab ditutup, serta informasi pengembang (Antonius Seno Pratomo, S.Kom).',
      },
      {
        title: 'Auto-Hide Tab Link Sheet & WA Gateway Saat Sudah Terhubung / Aktif',
        description:
          'Panel kanan menampilkan logo resmi MAS.T3R tepat di atas tab Masuk dan Daftar Akun (+ Nomor WhatsApp angka 0 terjaga & cek kecocokan password). Ketika database Google Spreadsheet sudah terhubung dan WA Gateway sudah aktif tersimpan, tab "Link Sheet" dan tab "WA Gateway" otomatis disembunyikan agar layar login tetap ringkas; keduanya tetap dapat dibuka kembali kapan saja lewat kartu Status Koneksi Database di panel kiri.',
      },
      {
        title: 'Tab WA Gateway: Input Konfigurasi, Tata Cara & Validasi HTTPS',
        description:
          'Saat belum aktif (atau ketika dibuka kembali dari panel Status), buka tab "WA Gateway" untuk memilih layanan (Fonnte, Wablas, atau Webhook HTTPS lainnya), mengisi URL Endpoint HTTPS dan Token API Device, serta membaca tata cara langkah demi langkah menautkan nomor WhatsApp hingga siap dikirim aman lewat proxy server di menu Laporan.',
      },
    ],
    tips: [
      'Jika tab Link Sheet atau WA Gateway otomatis menutup karena sudah terhubung/aktif, klik tombol "Buka Pengaturan Link Sheet" atau "Ubah WA Gateway" pada kartu Status Koneksi Database di sebelah kiri kapan saja Anda ingin memperbaruinya.',
    ],
  },
  {
    id: 'beranda',
    chapter: 'Bab 2',
    title: 'Beranda, Logo Sidebar Besar, Kartu Sinkron & Navigasi Mobile 5-Tombol',
    summary:
      'Ringkasan eksekutif MAS.T3R dengan logo bilah samping besar sejajar batas teks, kartu Informasi Sinkronisasi Spreadsheet khusus di sidebar di atas tombol Pindai QR, navigasi bawah mobile 5-tombol (+ tombol Menu), header ringkas, dan Sebaran Nilai.',
    accentColor: 'teal',
    steps: [
      {
        title: 'Logo Sidebar Proporsional & Kartu Info Sinkronisasi di Atas Pindai QR',
        description:
          'Di bilah samping (sidebar), logo aplikasi tampil lebih besar seimbang setinggi batas tulisan MAS.T3R dan kepanjangannya di sebelahnya. Tepat di bawah identitas brand dan persis di atas tombol "Pindai QR", tampil kartu Informasi Sinkronisasi Spreadsheet (status aktif/manual & pintasan Kelola Link Sheet), sementara di layar utama kartu tersebut dihapus agar area kerja lebih lapang.',
      },
      {
        title: 'Navigasi Mobile 5-Tombol (+ Menu), Header Ringkas & Pengaturan Dropdown',
        description:
          'Saat dibuka di handphone, bilah navigasi bawah menampilkan 5 tombol proporsional yang mudah dijangkau jempol (Beranda, Aset, Lokasi, Laporan, dan tombol Menu untuk membuka laci samping), didukung header ringkas 56px anti-tumpang-tindih serta dialog bergaya laci bawah (bottom-sheet). Di bilah atas kanan tersedia tombol Pengaturan (dropdown Pengaturan Umum, Pejabat & TTD, Pengguna, Kelola Database, Backup & Restore) di samping ikon Pengguna.',
      },
      {
        title: 'Banner Total Semua Aset di Semua Ruangan & 4 Kartu KPI Utama',
        description:
          'Banner MAS.T3R di Beranda menampilkan informasi "Total Semua Aset di Semua Ruangan" (total unit fisik lintas seluruh ruangan, jumlah jenis barang, ruangan terisi, dan Aset Lama), diikuti 4 kartu KPI utama (Total Nilai Aset, Aset Kategori Rusak, Perlu Perawatan, serta Lokasi & Ruangan).',
      },
      {
        title: 'Card Sebaran Nilai Anti-Terpotong dengan Tombol Atas-Bawah',
        description:
          'Pada kartu "Sebaran Nilai & Jumlah Aset", seluruh teks kategori maupun nama ruangan ditampilkan utuh tanpa terpotong. Pengaturan tampilan disusun atas-bawah: pilihan pengelompokan (Kategori / Ruangan) di baris atas dan satuan tampilan (Nilai (Rp) / Jumlah Unit) tepat di bawahnya.',
      },
    ],
    tips: [
      'Di handphone, ketuk tombol "Menu" di pojok kanan navigasi bawah untuk berpindah cepat ke Pengaturan, Kelola Database, Backup & Restore, Pindai QR, maupun Buku Panduan.',
    ],
  },
  {
    id: 'lokasi',
    chapter: 'Bab 3',
    title: 'Manajemen Lokasi: Tombol Action ▾ Terpadu, Daftar HP Rapi & Aksi Massal',
    summary:
      'Mengelola ruang kelas, laboratorium, Penanggung Jawab (PIC), tabel desktop lengkap dengan 1 tombol Action ▾ terpadu per baris, tampilan daftar rapi khusus handphone, Edit Massal & Bulk Delete, Salin ruangan, serta Impor Excel ber-validasi anti-duplikat.',
    accentColor: 'amber',
    steps: [
      {
        title: '1 Tombol "Action ▾" Terpadu di Tabel Desktop & Kartu Handphone',
        description:
          'Agar kolom aksi tetap rapi dan tidak memenuhi layar, seluruh tombol tiap ruangan (Lihat Aset di Ruangan, Edit Ruangan, Salin / Duplikat, Label QR Ruangan, Unduh PDF Ruangan, serta Hapus Ruangan) kini digabung ke dalam 1 tombol "Action ▾". Klik tombol tersebut pada baris tabel desktop atau kartu HP untuk memilih tindakan yang diinginkan.',
      },
      {
        title: 'Tambah Ruangan Manual atau Impor Ulang Excel (.xlsx) Akurat & Dropdown',
        description:
          'Template Excel Lokasi memiliki sheet "Referensi_Input" dengan Data Validation List (dropdown) pada kolom Kategori dan Lantai. Pembacaan kolom memprioritaskan judul persis (Nama/Kode Ruangan tidak tertukar ID Ruangan). Jika ruangan sebelumnya dihapus lalu file Excel yang sama diunggah ulang, duplikat hanya dicocokkan ke daftar aktif sehingga aman diunggah ulang tanpa tertolak.',
      },
      {
        title: 'Klik Header Kolom untuk Mengurutkan, Grid Mobile & Aksi Massal',
        description:
          'Klik langsung judul kolom tabel desktop (Ruangan, Kode, Kategori, PIC, Total Aset, Nilai Aset) untuk mengurutkan naik/turun. Di tampilan HP, tombol utama tertata dalam grid 2-kolom yang lega, sedangkan tombol "Pilih / Aksi Massal" membuka bar aksi mengambang dan laci konfirmasi hapus massal (Bulk Delete).',
      },
      {
        title: 'Pencarian PIC, Pindai QR & Counter Otomatis Saat Hapus',
        description:
          'Cari ruangan berdasarkan nama, kode, atau PIC lewat bilah cari adaptif dan pindai label QR ruangan. Setiap kali ruangan dihapus (satuan lewat menu Action ▾ maupun Bulk Delete), counter nomor urut kode ruangan otomatis menyesuaikan nomor tertinggi yang tersisa.',
      },
    ],
    tips: [
      'Jika ada ruangan yang sengaja ingin diunggah ulang atau punya nama mirip setelah penghapusan, centang opsi "Abaikan cek duplikat" pada tab Impor Excel Tambah Ruangan dan tinjau daftar pratinjaunya.',
    ],
  },
  {
    id: 'aset',
    chapter: 'Bab 4',
    title: 'Manajemen Aset, Tombol Action ▾ Terpadu, Interval 3 Tahun & Kartu Servis',
    summary:
      'Input aset baru atau Aset Lama (tanpa harga beli), Input Cepat per Ruang berjadwal hingga 3 tahun (1095 hari), tabel desktop & daftar HP dengan 1 tombol Action ▾ terpadu per barang, impor Excel Rupiah akurat, serta Bulk Edit & Bulk Delete.',
    accentColor: 'indigo',
    steps: [
      {
        title: 'Pilihan "Aset Lama" & Interval Perawatan hingga 3 Tahun (1095 Hari)',
        description:
          'Aktifkan opsi "Barang Lama / Aset Lama" pada Tambah Aset atau Input Cepat jika harga pembelian tidak perlu diisi (otomatis Rp 0). Interval perawatan rutin pada form Tambah/Edit Aset maupun Input Cepat mendukung rentang hingga 3 tahun (1095 hari), cocok untuk pengecekan jangka menengah maupun tahunan.',
      },
      {
        title: 'Input Cepat per Ruang Lengkap dengan Jadwal Perawatan Rutin (s.d. 3 Tahun)',
        description:
          'Pada menu "Input Cepat per Ruang", tersedia input Interval Perawatan Rutin (30 hari hingga 3 tahun / 1095 hari), Tanggal Servis Terakhir, preview otomatis Tanggal Servis Berikutnya, serta opsi "Aset Lama" agar pendataan banyak barang dalam 1 ruangan langsung terjadwal rapi.',
      },
      {
        title: '1 Tombol "Action ▾" per Aset di Tabel Desktop & Tampilan Daftar HP',
        description:
          'Seluruh tindakan pada setiap aset — Detail Aset, Salin / Duplikat Aset (kode otomatis lanjut nomor terakhir), Cetak Kartu Servis, hingga Label QR Aset — masuk ke dalam 1 tombol "Action ▾" di ujung kanan baris tabel atau penuh lebar di kartu HP (tinggi sentuh 44px) agar nyaman diketuk.',
      },
      {
        title: 'Aksi Massal & Impor Ulang Excel Bersih (Format Rupiah & Ruangan Cadangan)',
        description:
          'Klik "Pilih / Aksi Massal" untuk memindah lokasi, ubah kondisi, Edit Merek Massal, atau Bulk Delete; counter kode otomatis menyesuaikan nomor tertinggi tersisa. Pada tab "Impor Excel" di Tambah Aset, angka harga Rupiah (seperti "Rp 1.500.000,-" atau desimal koma), pencocokan kolom "Ruangan" (tidak tertukar "ID Ruangan"), Ruangan Cadangan, serta pengecekan duplikat ke aset aktif bekerja akurat dan menampilkan rincian baris dilewati.',
      },
    ],
    tips: [
      'Bila aset hasil impor Excel sebelumnya telah dihapus dan Anda ingin mengunggah ulang file Excel yang sama, pastikan ruangan tujuan sudah ada (atau pilih Ruangan Cadangan) agar semua baris terbaca utuh tanpa dilewati.',
    ],
  },
  {
    id: 'qr-tj121',
    chapter: 'Bab 5',
    title: 'Pindai QR Kamera/Galeri & Cetak Massal Barcode Stiker T&J No. 121 / A4',
    summary:
      'Memindai label QR aset atau ruangan menggunakan kamera / unggah gambar galeri dengan deteksi error jelas, serta mencetak massal stiker barcode QR berformat Tom & Jerry No. 121 atau kertas A4.',
    accentColor: 'purple',
    steps: [
      {
        title: 'Pindai QR Aset maupun QR Ruangan via Kamera atau Gambar Galeri',
        description:
          'Klik tombol "Pindai QR" di bilah samping atau bilah pencarian Aset & Lokasi untuk membuka pemindai kamera langsung maupun membaca file foto QR dari galeri HP (dilengkapi pesan umpan balik bila gambar tidak terbaca atau tidak berisi kode QR). Hasil pindai langsung membuka Detail Aset terkait atau memfilter daftar aset ruangan tersebut.',
      },
      {
        title: 'Pilih Cakupan Data Barcode & Format Kertas (T&J No. 121 atau A4)',
        description:
          'Klik "Cetak Barcode (T&J 121)" di menu Aset, Lokasi, atau Laporan. Pilih data yang akan dicetak (Aset saja, Ruangan saja, atau Keduanya), lalu pilih format stiker Tom & Jerry No. 121 (162 × 205 mm, isi 10 stiker per lembar) atau kertas A4 standar.',
      },
      {
        title: 'Tentukan Slot Awal Stiker & Unduh PDF Multi-Lembar / PNG 254 DPI Stabil',
        description:
          'Apabila sisa stiker Tom & Jerry No. 121 di lembar lama masih ada, tentukan posisi slot awal mulai dari 1 hingga 10 agar tidak ada stiker terbuang. Unduh hasil siap cetak sebagai PDF Multi-Lembar atau gambar PNG 254 DPI (dengan mekanisme simpan biner yang stabil di browser HP maupun desktop), atau cetak langsung ke printer.',
      },
    ],
    tips: [
      'Tempelkan stiker QR hasil cetak pada bagian rangka aset yang mudah terlihat agar siapapun dapat memindai kondisi dan riwayat servis unit dengan cepat.',
    ],
  },
  {
    id: 'spreadsheet',
    chapter: 'Bab 6',
    title: 'Kelola Database MAS.T3R, Apps Script v2.3 & Unduh Excel Kosongan 5-Tab',
    summary:
      'Dikelola terpusat di Pengaturan → Kelola Database dengan interval auto-kirim bebas (Menit / Jam atau 0 = Manual), kirim database langsung via Apps Script v2.3 (format teks @ pada Kode, Tanggal & No. WA 08), hasil Cek Koneksi di bawah tombol, serta Unduh Excel Kosongan 5-Tab bersih.',
    accentColor: 'emerald',
    steps: [
      {
        title: 'Buka Kelola Database dari Sidebar, Bilah Atas, atau Kartu Sinkron Sidebar',
        description:
          'Buka "Kelola Database" melalui dropdown Pengaturan di sidebar/bilah atas atau klik tombol "Kelola Link Sheet" pada kartu Sinkronisasi Sheet di sidebar tepat di atas tombol Pindai QR. Anda dapat menempel Link Google Spreadsheet serta URL Apps Script Web App lalu langsung menekan "Kirim ke Spreadsheet".',
      },
      {
        title: 'Atur Interval Auto-Kirim Bebas & Lihat Hasil Cek Koneksi di Bawah Tombol',
        description:
          'Ketikkan angka interval auto-kirim sesuai keinginan dan pilih satuan Menit atau Jam (maksimal 7 hari / 10.080 menit), atau isi 0 untuk Mode Manual. Ketika Anda menekan tombol "Cek Koneksi", status berhasil/gagal beserta rincian jumlah data tampil langsung tepat di bawah baris tombol tersebut.',
      },
      {
        title: 'Pasang Apps Script v2.3 & Unduh Excel Kosongan vs Excel Database (.xlsx)',
        description:
          'Salin kode Apps Script v2.3 (menyimpan stempel waktu sinkronisasi akurat & memformat kolom Kode, Tanggal, dan Nomor WhatsApp sebagai Teks "@" agar angka 0 di depan serta tanggal ISO tidak berubah; mendukung pembacaan angka Rupiah & pencocokan header persis). Di bagian bawah tersedia tombol "Unduh Excel Kosongan" (5-tab header bersih siap isi) dan "Unduh Excel Database" (berisi data aktif saat ini).',
      },
    ],
    tips: [
      'Gunakan "Unduh Excel Kosongan" saat menyiapkan database Google Spreadsheet baru dari nol agar tidak ada data contoh dummy yang ikut terbawa.',
    ],
  },
  {
    id: 'pengaturan',
    chapter: 'Bab 7',
    title: 'Pengaturan Umum Ringkas, Pejabat TTD, Nomor Urut Otomatis & Push PWA',
    summary:
      'Menu Pengaturan dikemas sebagai dropdown (Pengaturan Umum, Pejabat & TTD Laporan, Kelola Database, Backup & Restore, Pengguna & Role) dengan tata letak responsif hingga layar ponsel 375px tanpa tumpang-tindih.',
    accentColor: 'rose',
    steps: [
      {
        title: 'Dropdown Pengaturan di Bilah Samping & Tombol Pengaturan di Bilah Atas',
        description:
          'Klik "Pengaturan" di bilah samping atau ikon Pengaturan di sebelah ikon Pengguna pada bilah atas untuk membuka dropdown: (1) Pengaturan Umum, (2) Pejabat & TTD Laporan, (3) Pengguna & Role, (4) Kelola Database, dan (5) Backup & Restore. Seluruh kolom pengaturan prefix kode, kategori, dan pilihan tema Terang/Gelap tersusun rapi mengikuti lebar layar ponsel maupun desktop.',
      },
      {
        title: 'Sinkronisasi Nomor Urut Kode (Otomatis Naik & Turun Saat Hapus)',
        description:
          'Nomor urut kode Aset dan Ruangan di Pengaturan Umum otomatis menyesuaikan nomor tertinggi yang ada di daftar aset/ruangan — baik saat impor Excel/tarik Spreadsheet maupun ketika barang atau ruangan dihapus.',
      },
      {
        title: 'Integrasi PWA Service Worker & Pengingat Notifikasi Push',
        description:
          'Aktifkan notifikasi perangkat di Pengaturan Umum agar Service Worker mengirimkan pengingat push harian berkala untuk aset yang mendekati atau melewati jadwal perawatan rutin.',
      },
      {
        title: 'Pejabat & TTD Laporan (Upload Gambar Barcode TTD Kustom / QR Otomatis)',
        description:
          'Buka "Pengaturan → Pejabat & TTD Laporan" untuk mengisi nama dan NIP/NIK Kepala Sekolah, Wakasek Sarpras, dan Admin. Pada mode "Barcode QR TTD", tersedia tombol "Upload Barcode TTD (PNG/JPG)" di tiap pejabat untuk mengunggah gambar barcode/QR tanda tangan resmi milik pribadi/instansi — atau pilih "Pakai QR Otomatis" agar sistem tetap mencetak QR verifikasi MAS.T3R secara otomatis.',
      },
    ],
    tips: [
      'Untuk mengelola tautan Google Spreadsheet, Apps Script, maupun interval auto-kirim, buka langsung sub-menu "Pengaturan → Kelola Database".',
    ],
  },
  {
    id: 'akun-sync',
    chapter: 'Bab 8',
    title: 'Pengguna, Nomor WhatsApp (0 Terjaga), Cek Password & Hapus Akun 1-Klik',
    summary:
      'Mengelola akun beserta Nomor WhatsApp (tersimpan sebagai teks menjaga angka 0 di depan), fitur cek penulisan password di Tambah Pengguna & Reset Password, hapus akun instan 1 klik, edit Profil Pengguna, serta pembatasan reset password khusus Admin & WKS.',
    accentColor: 'fuchsia',
    steps: [
      {
        title: 'Tambah/Edit Akun, Cek Password, No. WA & Hapus Akun 1-Klik',
        description:
          'Pada "Pengaturan → Pengguna & Role" (skema 9 kolom tab Pengguna Spreadsheet MAS.T3R), Admin dapat menambah akun lewat dialog laci bawah ramah HP lengkap dengan kolom Konfirmasi Password, Nomor WhatsApp berformat Teks (@) menjaga angka 0 di depan, serta menghapus akun dengan 1 kali klik konfirmasi "Hapus Akun" (dialog langsung tertutup seketika sementara sinkronisasi berjalan di latar belakang).',
      },
      {
        title: 'Pembatasan Hak Reset Password (Hanya Admin & WKS)',
        description:
          'Tombol "Reset Password" untuk akun pengguna lain hanya tersedia dan diizinkan bagi role Admin dan Wakil Kepala Sekolah (WKS) dengan pengecekan kecocokan password baru. Pengguna lainnya hanya dapat mereset password miliknya sendiri.',
      },
      {
        title: 'Menu Ikon Pengguna: Edit Profil, Nomor WhatsApp & Ubah Password',
        description:
          'Klik ikon Pengguna di pojok kanan atas (tepat di sebelah ikon Pengaturan) lalu buka "Profil Pengguna" untuk memperbarui Nama Lengkap, Email, Nomor WhatsApp (beserta tombol Buka Chat WA), atau mengubah password pribadi Anda. Nomor Email & WhatsApp ini otomatis digunakan sebagai pengirim di menu Laporan.',
      },
    ],
    tips: [
      'Pastikan Email dan Nomor WhatsApp pada Profil Pengguna selalu terisi dengan benar agar saat mengirim laporan via Apps Script identitas pengirim tercantum otomatis.',
    ],
  },
  {
    id: 'backup',
    chapter: 'Bab 9',
    title: 'Backup & Restore Data Lokal (.json & Pulihkan Excel 5-Tab)',
    summary:
      'Diakses melalui dropdown "Pengaturan → Backup & Restore" (sidebar maupun bilah atas) untuk mencadangkan data lengkap ke JSON (dengan riwayat waktu backup tersimpan antar sesi) dan memulihkan file .json atau Excel 5-Tab (.xlsx / .XLSX).',
    accentColor: 'sky',
    steps: [
      {
        title: 'Tinjau Statistik Data, Riwayat Waktu Backup & Buat Backup Lengkap (.json)',
        description:
          'Buka "Pengaturan → Backup & Restore" untuk memeriksa jumlah ruangan, aset, log servis, tanggal backup terakhir yang tersimpan antar sesi, serta mengunduh file cadangan .json lengkap termasuk foto resolusi penuh, tanda tangan pejabat, dan daftar pengguna.',
      },
      {
        title: 'Pratinjau File Cadangan (.json / .xlsx / .XLSX) & Pilih Mode Pulihkan',
        description:
          'Pilih atau seret file .json maupun .xlsx/.XLSX Database 5-Tab (mendukung variasi nama sheet seperti Aset/Barang & Users) untuk melihat pratinjau isinya sebelum dipulihkan dengan mode "Timpa Semua Data" atau "Gabung Data (Merge)".',
      },
    ],
    tips: [
      'Simpan file backup .json berkala sebagai cadangan offline lengkap termasuk foto resolusi asli, dan gunakan Pengaturan → Kelola Database untuk mengunduh Database Excel 5-Tab (.xlsx).',
    ],
  },
  {
    id: 'laporan',
    chapter: 'Bab 10',
    title: 'Laporan A4 (2 Baris Tombol Kanan), Konfirmasi Cetak & Kirim Email / WA',
    summary:
      'Mencetak laporan resmi PDF A4 Portrait (Normal atau 1 Lembar Bingkai), Barcode TTD kustom, tata letak 2 baris tombol sebelah kanan, dialog konfirmasi laci bawah sebelum setiap proses cetak/unduh/kirim, serta proxy WA Gateway HTTPS yang tervalidasi.',
    accentColor: 'violet',
    steps: [
      {
        title: 'Pilih 6 Mode Laporan, Kolom Terpisah, Harga Kondisional & Barcode TTD Upload',
        description:
          'Gunakan tombol cepat "Cetak Rekap Per Ruangan" atau pilih 6 mode laporan yang tersedia. Kolom "Nama Barang" dan "Merek / Tipe" berdiri di kolom berbeda, sementara blok 3 Pejabat penandatangan mendukung Barcode TTD gambar hasil unggah maupun QR otomatis.',
      },
      {
        title: 'Format PDF (Normal vs 1 Lembar) & Dialog Konfirmasi Sebelum Cetak / Unduh',
        description:
          'Tersedia pilihan Cetak Normal (Multi-Halaman) dan Buat 1 Lembar (Siap Bingkai & Pajang) dengan tombol "Unduh PDF", "Unduh Excel", "Kirim Email", dan "Kirim WhatsApp" tertata 2 baris di kanan. Setiap kali Anda menekan tombol cetak, unduh, maupun kirim, sistem menampilkan dialog konfirmasi bergaya laci bawah di HP lengkap dengan ringkasan judul laporan, ruangan, dan jumlah data.',
      },
      {
        title: 'Kirim Email / WhatsApp (wa.me Tanpa Token atau WA Gateway HTTPS Aman)',
        description:
          'Klik "Kirim Email" atau "Kirim WhatsApp" lalu konfirmasi terlebih dahulu. Nomor tujuan 08... maupun +628... otomatis dinormalisasi ke 628.... Email mengirim lampiran PDF lewat Apps Script/MailApp, sedangkan WhatsApp mendukung opsi Pakai wa.me (Tanpa Token) atau Kirim Langsung via proxy server HTTPS WA Gateway yang memvalidasi domain publik.',
      },
    ],
    tips: [
      'Periksa judul laporan, ruangan, format PDF (Normal / 1 Lembar), serta status TTD pejabat di dialog konfirmasi sebelum menekan tombol lanjut agar hasil cetak selalu tepat.',
    ],
  },
];

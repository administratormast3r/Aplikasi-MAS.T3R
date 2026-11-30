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
    title: 'Halaman Login, Logo Permanen MAS.T3R, WhatsApp Akun & Link Sheet',
    summary:
      'Langkah pertama membuka MAS.T3R (Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.): logo tetap MAS.T3R berukuran besar di atas tab Masuk/Daftar Akun, input Nomor WhatsApp saat mendaftar, memeriksa status koneksi Spreadsheet, dan mengatur Link Sheet.',
    accentColor: 'cyan',
    steps: [
      {
        title: 'Kenali Panel Informasi MAS.T3R, Status Koneksi & Pengembang',
        description:
          'Panel kiri layar Login menampilkan identitas MAS.T3R (Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.), tagline "Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil.", kartu Status Koneksi Database Google Spreadsheet, serta informasi pengembang (Antonius Seno Pratomo, S.Kom) dan versi aplikasi.',
      },
      {
        title: 'Logo Tetap MAS.T3R di Atas Tab Masuk / Daftar Akun, Cek Password & WhatsApp',
        description:
          'Panel kanan selalu menampilkan logo resmi MAS.T3R berukuran lebih besar secara bersih tepat di atas tab Masuk / Daftar Akun (tidak mengikuti logo kustom instansi di Pengaturan). Saat mendaftar akun baru atau membuat Admin Awal, tersedia kolom Nomor WhatsApp (angka 0 di depan tetap terjaga) serta fitur cek penulisan kata sandi (konfirmasi password, tombol lihat/sembunyi, dan indikator kecocokan real-time).',
      },
      {
        title: 'Buka Pengaturan Link Sheet dari Kartu Status Koneksi Database',
        description:
          'Jika database Google Spreadsheet / Apps Script belum terhubung, tab "Link Sheet" tampil otomatis. Saat sudah terhubung, tab "Link Sheet" disembunyikan agar layar tetap ringkas dan dapat dibuka kapan saja lewat tombol di kartu "Status Koneksi Database" pada panel kiri.',
      },
    ],
    tips: [
      'Gunakan tombol "Tarik Daftar Pengguna Terbaru dari Spreadsheet" di layar Masuk bila Admin baru saja menambahkan atau mengubah akun Anda di Google Spreadsheet.',
    ],
  },
  {
    id: 'beranda',
    chapter: 'Bab 2',
    title: 'Beranda, Sidebar Anti-Terpotong, Info Sinkron Global & Sebaran Nilai',
    summary:
      'Ringkasan eksekutif MAS.T3R lengkap dengan teks sidebar responsif anti-terpotong (membungkus rapi di semua ukuran layar), Kartu Informasi Sinkronisasi Global, header ringkas, Total Semua Aset, dan Sebaran Nilai.',
    accentColor: 'teal',
    steps: [
      {
        title: 'Sidebar & Header Responsif + Tombol Pengaturan Dropdown di Bilah Atas',
        description:
          'Nama aplikasi dan seluruh label menu di sidebar maupun header menggunakan pembungkusan teks adaptif (whitespace-normal / break-words) sehingga tidak pernah terpotong. Di bilah atas sebelah kanan tepat di samping ikon Pengguna, tersedia tombol Pengaturan (ikon roda gigi) yang menampilkan menu dropdown Pengaturan Umum, Pejabat & TTD Laporan, Pengguna & Role, Kelola Database, dan Backup & Restore. Mengklik logo, judul MAS.T3R, atau nama unit sekolah akan langsung membawa Anda ke Beranda.',
      },
      {
        title: 'Kartu Informasi Sinkronisasi Global & Header Ringkas',
        description:
          'Kartu informasi sinkronisasi (tanggal aktif, status koneksi Spreadsheet, interval auto-kirim atau mode Manual, serta tombol "Kelola Link Sheet" menuju sub-menu Kelola Database) tampil di menu utama agar kondisi sinkronisasi selalu terpantau (disembunyikan di dalam Pengaturan Umum & Kelola Database agar fokus).',
      },
      {
        title: 'Banner Total Semua Aset di Semua Ruangan & 4 Kartu KPI Utama',
        description:
          'Banner MAS.T3R di Beranda menampilkan informasi "Total Semua Aset di Semua Ruangan" (total unit fisik lintas seluruh ruangan, jumlah jenis barang, ruangan terisi, dan Aset Lama), diikuti 4 kartu KPI utama (Total Nilai Aset, Aset Kategori Rusak, Perlu Perawatan, serta Lokasi & Ruangan).',
      },
      {
        title: 'Card Sebaran Nilai Anti-Terpotong dengan Tombol Atas-Bawah',
        description:
          'Pada kartu "Sebaran Nilai & Jumlah Aset", seluruh teks kategori maupun nama ruangan ditampilkan utuh tanpa terpotong. Pengaturan tampilan disusun atas-bawah: pilihan pengelompokan (Kategori / Ruangan) di baris atas dan satuan tampilan (Nilai (Rp) / Jumlah Unit) tepat di bawahnya, termasuk di layar ponsel.',
      },
    ],
    tips: [
      'Aset berstatus "Aset Lama" tetap dihitung pada Total Semua Aset di Semua Ruangan (unit & jenis), sementara nilai pembeliannya tidak membebani Total Nilai Aset baru.',
    ],
  },
  {
    id: 'lokasi',
    chapter: 'Bab 3',
    title: 'Manajemen Lokasi: Tabel Penuh, Daftar HP Rapi, Aksi Massal & Impor Excel',
    summary:
      'Mengelola ruang kelas, laboratorium, Penanggung Jawab (PIC), tabel desktop lengkap tanpa terpotong, tampilan daftar rapi khusus handphone, Edit Massal & Bulk Delete, Salin ruangan, serta Impor Excel ber-validasi anti-duplikat.',
    accentColor: 'amber',
    steps: [
      {
        title: 'Tabel Desktop Lengkap & Tampilan Daftar Vertikal Khusus Handphone',
        description:
          'Di layar web desktop, tabel Daftar Lokasi & Ruangan menampilkan seluruh kolom dan tombol aksi secara penuh tanpa terpotong. Saat dibuka dari handphone, tampilan otomatis berubah menjadi daftar vertikal terstruktur dengan seluruh informasi (Nama Ruangan, Kode, Kategori, Lantai, PIC, Total Aset & Nilai, serta tombol aksi) tampil utuh dan nyaman disentuh.',
      },
      {
        title: 'Tambah Ruangan Manual atau Impor Excel (.xlsx) Anti-Duplikat & Dropdown',
        description:
          'Template Excel Lokasi memiliki sheet "Referensi_Input" dengan Data Validation List (dropdown) pada kolom Kategori dan Lantai. Saat diunggah ulang berisi data lama + ruangan baru, sistem otomatis melewati ruangan yang sudah terdaftar di aplikasi agar tidak terjadi duplikasi.',
      },
      {
        title: 'Klik Header Kolom untuk Mengurutkan, Aksi Massal & Salin Ruangan',
        description:
          'Klik langsung judul kolom tabel desktop (Ruangan, Kode, Kategori, PIC, Total Aset, Nilai Aset) untuk mengurutkan naik/turun. Gunakan tombol "Pilih / Aksi Massal" untuk mengubah Kategori/Lantai/PIC atau menghapus banyak ruangan sekaligus (Bulk Delete), dan ikon "Salin" untuk duplikasi ruangan dengan nomor kode berurutan.',
      },
      {
        title: 'Pencarian PIC, Pindai QR, Cetak PDF & Counter Otomatis Saat Hapus',
        description:
          'Cari ruangan berdasarkan nama, kode, atau PIC, pindai label QR ruangan, atau klik tombol PDF pada masing-masing baris untuk mengunduh rekap aset ruangan terkait. Setiap kali ruangan dihapus (satuan maupun Bulk Delete), counter nomor urut kode ruangan otomatis menyesuaikan nomor tertinggi yang tersisa.',
      },
    ],
    tips: [
      'Anda cukup menambahkan baris ruangan baru pada file Excel impor yang sama tanpa perlu menghapus baris ruangan yang sudah diinput sebelumnya.',
    ],
  },
  {
    id: 'aset',
    chapter: 'Bab 4',
    title: 'Manajemen Aset, Interval 3 Tahun, Daftar HP Rapi, Kartu Servis & Aksi Massal',
    summary:
      'Input aset baru atau Aset Lama (tanpa harga beli), Input Cepat per Ruang berjadwal hingga 3 tahun (1095 hari), tabel desktop tanpa terpotong & daftar vertikal rapi di HP, Salin nomor terakhir, Bulk Edit Merek & Bulk Delete, serta Cetak Kartu Servis.',
    accentColor: 'indigo',
    steps: [
      {
        title: 'Pilihan "Aset Lama", Interval Perawatan hingga 3 Tahun & Salin Nomor Terakhir',
        description:
          'Aktifkan opsi "Barang Lama / Aset Lama" pada Tambah Aset atau Input Cepat jika harga pembelian tidak perlu diisi (otomatis Rp 0). Interval perawatan rutin pada form Tambah/Edit Aset maupun Input Cepat kini mendukung rentang hingga 3 tahun (1095 hari), cocok untuk pengecekan jangka menengah maupun tahunan. Saat menyalin aset ("Salin"), kode aset otomatis melanjutkan nomor tertinggi terakhir.',
      },
      {
        title: 'Input Cepat per Ruang Lengkap dengan Jadwal Perawatan Rutin (s.d. 3 Tahun)',
        description:
          'Pada menu "Input Cepat per Ruang", tersedia input Interval Perawatan Rutin (30 hari hingga 3 tahun / 1095 hari), Tanggal Servis Terakhir, preview otomatis Tanggal Servis Berikutnya, serta opsi "Aset Lama" agar pendataan banyak barang dalam 1 ruangan langsung terjadwal rapi.',
      },
      {
        title: 'Tabel Desktop Anti-Terpotong & Tampilan Daftar Vertikal di Handphone',
        description:
          'Di web desktop, seluruh kolom tabel Aset (Nama Barang, Kode, Lokasi, Jumlah, Kondisi, Jadwal Servis, Nilai, Aksi) ditata proporsional agar tidak terpotong ke samping. Saat dibuka di ponsel, data ditampilkan sebagai daftar vertikal terpisah garis yang memuat detail lengkap dan tombol aksi membungkus rapi tanpa satu kata pun terpotong.',
      },
      {
        title: 'Cetak Kartu Monitoring Servis, Aksi Massal, Impor Excel & Counter Otomatis',
        description:
          'Klik tombol "Kartu Servis" pada baris atau Detail Aset untuk mengunduh PDF A4 kartu gantung peralatan (dilengkapi lubang gantung, QR code aset, jadwal rutin, riwayat servis, dan tabel catatan teknisi). Klik "Pilih / Aksi Massal" untuk memindah lokasi, ubah kondisi, Edit Merek Massal, atau Bulk Delete; setiap penghapusan aset otomatis menyesuaikan kembali counter kode aset.',
      },
    ],
    tips: [
      'Untuk perangkat berdurasi servis tahunan seperti panel listrik atau instalasi jaringan, pilih interval 1 Tahun (365 hari), 2 Tahun (730 hari), hingga 3 Tahun (1095 hari).',
    ],
  },
  {
    id: 'qr-tj121',
    chapter: 'Bab 5',
    title: 'Pindai QR Kamera & Cetak Massal Barcode Stiker T&J No. 121 / A4',
    summary:
      'Memindai label QR aset atau ruangan menggunakan kamera / unggah gambar QR, serta mencetak massal stiker barcode QR berformat Tom & Jerry No. 121 atau kertas A4.',
    accentColor: 'purple',
    steps: [
      {
        title: 'Pindai QR Aset maupun QR Ruangan Secara Instan',
        description:
          'Klik tombol "Pindai QR" di bilah samping atau bilah pencarian Aset & Lokasi untuk membuka pemindai kamera langsung maupun membaca gambar QR dari galeri. Hasil pindai langsung membuka Detail Aset terkait atau memfilter daftar aset berdasarkan ruangan hasil pindai.',
      },
      {
        title: 'Pilih Cakupan Data Barcode & Format Kertas (T&J No. 121 atau A4)',
        description:
          'Klik "Cetak Barcode (T&J 121)" di menu Aset, Lokasi, atau Laporan. Pilih data yang akan dicetak (Aset saja, Ruangan saja, atau Keduanya), lalu pilih format stiker Tom & Jerry No. 121 (162 × 205 mm, isi 10 stiker per lembar) atau kertas A4 standar.',
      },
      {
        title: 'Tentukan Slot Awal Stiker & Unduh PDF Multi-Lembar / PNG 254 DPI',
        description:
          'Apabila sisa stiker Tom & Jerry No. 121 di lembar lama masih ada, tentukan posisi slot awal mulai dari 1 hingga 10 agar tidak ada stiker terbuang. Unduh hasil siap cetak sebagai PDF Multi-Lembar, gambar PNG beresolusi 254 DPI, atau cetak langsung ke printer.',
      },
    ],
    tips: [
      'Tempelkan stiker QR hasil cetak pada bagian rangka aset yang mudah terlihat agar siapapun dapat memindai kondisi dan riwayat servis unit dengan cepat.',
    ],
  },
  {
    id: 'spreadsheet',
    chapter: 'Bab 6',
    title: 'Kelola Database Google Sheet MAS.T3R, Interval Auto-Kirim & Apps Script v2.2',
    summary:
      'Dikelola terpusat di Pengaturan → Kelola Database (Spreadsheet MAS.T3R) dengan interval auto-kirim bebas sesuai kebutuhan (Menit / Jam atau 0 = Manual), hasil Cek Koneksi tepat di bawah tombol, Apps Script v2.2 (Sync 5-Tab + No. WA berformat teks + Kirim Laporan Email/WA), dan Template Excel 5-Tab terbaru.',
    accentColor: 'emerald',
    steps: [
      {
        title: 'Buka Kelola Database dari Sidebar atau Tombol Pengaturan Bilah Atas',
        description:
          'Buka "Kelola Database" melalui menu Pengaturan di sidebar atau ikon Pengaturan di sebelah ikon Pengguna pada bilah atas (card Kelola Google Sheet di Pengaturan Umum telah dihapus agar lebih ringkas). Di halaman ini Anda menempel Link Google Spreadsheet MAS.T3R serta URL Google Apps Script Web App.',
      },
      {
        title: 'Atur Interval Auto-Kirim Bebas & Lihat Hasil Cek Koneksi di Bawah Tombol',
        description:
          'Ketikkan angka interval auto-kirim sesuai keinginan dan pilih satuan Menit atau Jam (maksimal 7 hari / 10.080 menit), atau isi 0 untuk Mode Manual. Ketika Anda menekan tombol "Cek Koneksi", status berhasil/gagal beserta rincian jumlah data tampil langsung tepat di bawah baris tombol tersebut.',
      },
      {
        title: 'Pasang Apps Script v2.2 & Unduh File/Template Excel Database MAS.T3R (.xlsx)',
        description:
          'Salin kode Apps Script v2.2 (mendukung Sync 5-Tab MAS.T3R, format kolom Nomor WhatsApp sebagai Teks agar angka 0 di depan tidak hilang, onSpreadsheetChangeForAppSheet, serta kirim laporan Email PDF & WhatsApp), lalu unduh File/Template Excel Database MAS.T3R (.xlsx) di halaman ini.',
      },
    ],
    tips: [
      'Anda juga dapat mengklik tombol "Kelola Link Sheet" pada Kartu Info Sinkronisasi Global di menu Beranda, Aset, Lokasi, atau Laporan.',
    ],
  },
  {
    id: 'pengaturan',
    chapter: 'Bab 7',
    title: 'Pengaturan Umum Ringkas, Pejabat TTD, Nomor Urut Otomatis & Push PWA',
    summary:
      'Menu Pengaturan dikemas sebagai dropdown (Pengaturan Umum, Pejabat & TTD Laporan, Kelola Database, Backup & Restore, Pengguna & Role). Pengaturan Umum difokuskan pada identitas/logo instansi, pengingat servis, nomor urut kode, kategori, dan tema.',
    accentColor: 'rose',
    steps: [
      {
        title: 'Dropdown Pengaturan di Bilah Samping & Tombol Pengaturan di Bilah Atas',
        description:
          'Klik "Pengaturan" di bilah samping atau ikon Pengaturan di sebelah ikon Pengguna pada bilah atas untuk membuka dropdown: (1) Pengaturan Umum, (2) Pejabat & TTD Laporan, (3) Pengguna & Role, (4) Kelola Database, dan (5) Backup & Restore. Kartu Kelola Google Sheet tidak lagi ditampilkan di Pengaturan Umum.',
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
        title: 'Pejabat Penandatangan & Tanda Tangan Laporan',
        description:
          'Buka "Pengaturan → Pejabat & TTD Laporan" untuk mengisi nama, NIP/NIK, serta memilih TTD untuk Kepala Sekolah, Wakasek Sarpras, dan Admin.',
      },
    ],
    tips: [
      'Untuk mengelola tautan Google Spreadsheet, Apps Script, maupun interval auto-kirim, buka langsung sub-menu "Pengaturan → Kelola Database".',
    ],
  },
  {
    id: 'akun-sync',
    chapter: 'Bab 8',
    title: 'Pengguna, Nomor WhatsApp (0 Terjaga), Cek Password & Reset Password',
    summary:
      'Mengelola akun beserta Nomor WhatsApp (tersimpan sebagai teks menjaga angka 0 di depan), fitur cek penulisan password di Tambah Pengguna & Reset Password, edit Profil Pengguna, serta pembatasan reset password pengguna lain khusus Admin & WKS.',
    accentColor: 'fuchsia',
    steps: [
      {
        title: 'Tambah/Edit Akun, Cek Penulisan Password & Nomor WhatsApp (Angka 0 Terjaga)',
        description:
          'Pada "Pengaturan → Pengguna & Role" (skema 9 kolom tab Pengguna Spreadsheet MAS.T3R), Admin dapat menambah akun lengkap dengan kolom Konfirmasi Password (cek penulisan kata sandi real-time + tombol lihat/sembunyi) serta Nomor WhatsApp yang diformat Teks (@) agar angka 0 di depan (mis. 0812...) tidak hilang di Excel maupun Google Sheets.',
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
      'Diakses melalui dropdown "Pengaturan → Backup & Restore" (sidebar maupun bilah atas) untuk membuat cadangan penuh ke file JSON dan memulihkan data dari file .json atau Excel 5-Tab (.xlsx).',
    accentColor: 'sky',
    steps: [
      {
        title: 'Tinjau Statistik Data & Buat Backup Data Lengkap (.json)',
        description:
          'Buka "Pengaturan → Backup & Restore" untuk memeriksa jumlah ruangan, aset, log servis, serta mengunduh file cadangan .json lengkap termasuk foto resolusi penuh, tanda tangan pejabat, dan daftar pengguna. (Untuk ekspor/template Database Excel 5-Tab MAS.T3R tersedia terpusat di Pengaturan → Kelola Database.)',
      },
      {
        title: 'Pratinjau File Cadangan (.json / .xlsx) & Pilih Mode Pulihkan',
        description:
          'Pilih file .json atau .xlsx Database 5-Tab untuk melihat pratinjau isinya sebelum dipulihkan dengan mode "Timpa Semua Data" atau "Gabung Data (Merge)".',
      },
    ],
    tips: [
      'Simpan file backup .json berkala sebagai cadangan offline lengkap termasuk foto resolusi asli, dan gunakan Pengaturan → Kelola Database untuk mengunduh Database Excel 5-Tab (.xlsx).',
    ],
  },
  {
    id: 'laporan',
    chapter: 'Bab 10',
    title: 'Laporan Resmi A4 (Normal / 1 Lembar) & Kirim Email / WhatsApp via Apps Script',
    summary:
      'Mencetak laporan resmi PDF A4 Portrait (Normal atau 1 Lembar Bingkai), kolom Nama & Merek terpisah, serta mengirim laporan langsung lewat Email (lampiran PDF) maupun WhatsApp (format 62...) yang otomatis menutup tampilan kirim setelah berhasil.',
    accentColor: 'violet',
    steps: [
      {
        title: 'Pilih 6 Mode Laporan, Kolom Nama Barang & Merek Terpisah, dan Harga Kondisional',
        description:
          'Gunakan tombol cepat "Cetak Rekap Per Ruangan" atau pilih 6 mode laporan yang tersedia. Kolom "Nama Barang" dan "Merek / Tipe" berdiri di kolom berbeda. Jika "Harga Satuan" dan "Total Nilai" tidak dicentang, seluruh nominal harga otomatis disembunyikan.',
      },
      {
        title: 'Pilih Format Halaman PDF: Cetak Normal atau Buat 1 Lembar (Siap Bingkai & Pajang)',
        description:
          'Tersedia 2 pilihan format PDF: (1) Cetak Normal (Multi-Halaman) dan (2) Buat 1 Lembar (Siap Bingkai & Pajang) yang otomatis memadatkan tabel dan tanda tangan ke dalam tepat 1 halaman A4 Portrait berbingkai garis ganda.',
      },
      {
        title: 'Kirim Email / WhatsApp (Pilih Pakai wa.me Tanpa Token atau Gateway Langsung)',
        description:
          'Klik "Kirim Email" atau "Kirim WhatsApp". Nomor tujuan 08... maupun +628... otomatis dinormalisasi ke 628.... Email mengirim lampiran PDF lewat MailApp. Untuk WhatsApp tersedia 2 pilihan: (1) Pakai wa.me (Tanpa Token) yang langsung membuka WhatsApp siap kirim beserta tautan PDF Drive (jika Apps Script terhubung), atau (2) Langsung Tanpa Buka WA dengan menempelkan Token Fonnte/Wablas. Begitu berhasil, jendela kirim otomatis tertutup.',
      },
    ],
    tips: [
      'Belum punya token Fonnte/Wablas? Pilih opsi "Pakai wa.me (Tanpa Token)" agar tetap bisa mengirim laporan langsung lewat aplikasi atau Web WhatsApp Anda.',
    ],
  },
];

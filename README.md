# MAS.T3R — Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci

> *"Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil."*

**APLIKASI MAS.T3R** adalah aplikasi manajemen aset & sarana prasarana sekolah bernuansa **Biru ciri khas Tarakanita (`#00529B` / `#003B73`)** yang berjalan di server lokal Node.js/Express pada port bawaan **`8520`** (`http://localhost:8520`) maupun subpath publik **`http://tarakanita.ddns.net/mast3r/`** (`/mast3r/`). Responsif penuh untuk **Web Desktop maupun Handphone** (tabel penuh tanpa terpotong di desktop, sidebar membungkus rapi anti-terpotong di semua ukuran layar, & tampilan daftar vertikal terstruktur di handphone), berbasis **PWA Service Worker** (notifikasi pengingat perawatan push) serta mendukung build APK **Android (Capacitor / GitHub Actions)**, terintegrasi dengan database, penyimpanan foto Google Drive (`Foto_Aset`), & autentikasi **No-Code / Low-Code berbasis Google Spreadsheet & Google AppSheet** dengan interval auto-kirim bebas diatur sesuai kebutuhan (**Menit / Jam hingga 7 hari / 10.080 menit**, atau **0 = Mode Manual**, bawaan **5 menit**).

- **Alamat Akses Utama**:
  - **Publik / Subpath Domain**: `http://tarakanita.ddns.net/mast3r/` (base path `/mast3r/`)
  - **Server Lokal Bawaan**: `http://localhost:8520` (atau `http://localhost:8520/mast3r/`)
- **Warna Dasar**: Biru ciri khas Tarakanita (`#00529B` primer, `#003B73` aksen gelap, `#004482` / `#002E5C` gradasi) pada Mode Terang & Mode Gelap.
- **Ikon Aplikasi**: `/public/assets/aistudio/Gemini_Generated_Image_u2bncbu2bncbu2bn_f7a1d51b.jpg`

---

## Fitur Utama

- **Halaman Login, Logo Permanen MAS.T3R, Cek Password & Nomor WhatsApp**:
  - Menampilkan **logo permanen MAS.T3R berukuran lebih besar** secara bersih di atas tab **Masuk / Daftar Akun** (tanpa lencana blok hijau di bawah logo, dan tidak mengikuti logo kustom instansi yang diatur di Pengaturan Umum).
  - Panel kiri menampilkan nama **MAS.T3R** beserta kepanjangan (**Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.**), tagline, kartu **Status Koneksi Database**, serta informasi pengembang (**Antonius Seno Pratomo, S.Kom**) dan versi aplikasi.
  - Formulir **Daftar Akun** & **Admin Awal** dilengkapi input **Nomor WhatsApp** serta fitur **Cek Penulisan Password** (kolom Ulangi/Konfirmasi Kata Sandi, tombol tampil/sembunyikan, dan indikator kecocokan real-time).
  - Saat database Spreadsheet / Apps Script sudah terhubung, tab **Link Sheet** di layar login otomatis disembunyikan dan dapat dibuka/ditutup lewat kartu **Status Koneksi Database** di panel sebelah kiri. Tab **Admin Awal** otomatis disembunyikan apabila Spreadsheet sudah memiliki akun pengguna.
- **Navigasi Sidebar Anti-Terpotong, Tombol Pengaturan Bilah Atas & Info Sinkron Global**:
  - Nama/singkatan aplikasi maupun seluruh item menu di bilah samping dan header menggunakan `whitespace-normal break-words` sehingga tidak terpotong di berbagai ukuran layar.
  - Pada bilah atas tepat di sebelah ikon **Pengguna**, tersedia tombol **Pengaturan** (`⚙`) untuk membuka dropdown sub-menu Pengaturan secara cepat di Desktop maupun HP.
  - **Kartu Informasi Sinkronisasi & Tanggal Global** tampil di bagian atas menu utama (status koneksi, jadwal auto-kirim atau mode Manual, tanggal aktif, dan tombol **Kelola Link Sheet** yang mengarah ke sub-menu *Kelola Database*; disembunyikan saat membuka *Pengaturan Umum* dan *Kelola Database*).
  - Mengklik **logo**, **judul MAS.T3R**, atau **nama unit sekolah** pada bilah atas maupun bilah samping langsung membawa pengguna ke halaman **Dashboard / Beranda**.
- **Dashboard Eksekutif**:
  - Menampilkan banner **MAS.T3R** (nama dan kepanjangan instansi tanpa terpotong), ringkasan **Total Semua Aset di Semua Ruangan** (total unit fisik, jenis barang, ruangan terisi, serta jumlah Aset Lama), 4 kartu KPI utama (termasuk KPI Jadwal Perawatan yang merangkum mendesak vs total terjadwal), Ringkasan Kondisi Kesehatan Aset interaktif, dan grafik donat kondisi.
  - **Daftar Jadwal Servis Lengkap di Beranda**: menampilkan seluruh aset yang memiliki jadwal perawatan (tidak hanya yang mendesak), dilengkapi filter cepat **Semua Terjadwal**, **Mendesak**, dan **Terjadwal Aman** beserta informasi interval hari servis dan tombol perluasan daftar.
  - **Card Sebaran Nilai & Jumlah Aset**: seluruh label kategori, ruangan, maupun nama barang tampil utuh tanpa terpotong dengan tombol pengubah tampilan tersusun **atas-bawah** (**Kategori / Ruangan / Nama Barang** di atas, **Nilai (Rp) / Jumlah Unit** di bawah).
- **Manajemen Aset, Rekap Nama Sama, Input Cepat Berjadwal s.d. 3 Tahun & Kartu Servis**:
  - **Rekap Jumlah Aset Berdasarkan Nama yang Sama**: di menu **Aset**, tersedia tombol **Rekap Nama Aset** serta tab pemilih (**Daftar Entri** vs **Jumlah per Nama Sama**) untuk melihat akumulasi entri, sebaran ruangan, total unit fisik, rincian kondisi, dan total estimasi nilai untuk aset dengan nama yang sama (mendukung cakupan *Sesuai Filter* maupun *Semua Aset* serta tombol cepat **Lihat Entri**).
  - **Interval Perawatan hingga 3 Tahun**: dukungan interval perawatan rutin dari **30 hari** hingga **3 Tahun (1095 hari)** pada form Tambah/Edit Aset maupun Input Cepat per Ruang.
  - **Barang Lama / Aset Lama**: pilihan aset lama pada Input Aset & Input Cepat sehingga harga perolehan tidak wajib diisi (`Rp 0`), tercermin di Dashboard, Detail, Laporan, Excel, dan Spreadsheet.
  - **Input Cepat per Ruang + Foto Aset**: pilih 1 ruangan lalu input banyak barang beruntun dilengkapi input foto perangkat (langsung tersimpan/siap kirim ke Google Drive), **Jadwal Perawatan Rutin** (30 hari s.d. 3 tahun & tanggal servis terakhir) dan pilihan **Aset Lama**.
  - **Sinkronisasi Foto Aset Google Drive (`Foto_Aset`) Terpadu + `"Siap dikirim X foto"`**: setiap foto yang diinput dari **Tambah/Edit Aset**, **Detail Aset**, maupun **Input Cepat per Ruang** otomatis diunggah ke folder Google Drive **`MAS.T3R - Database Sekolah / Foto_Aset`** saat koneksi Apps Script v3.0 atau Google OAuth aktif (sekaligus menulis `ID Foto Drive` & `Link Foto Drive` ke state lokal & tab `Aset`). Bila masih offline/belum terhubung, foto disimpan aman di perangkat dan dihitung real-time oleh indikator **`Siap dikirim X foto`** di sidebar, header, Daftar Aset, Detail Aset, Kelola Database, & Backup. Di Kelola Database dan Header, pengiriman foto digabung langsung dalam 1 tombol terpadu **`Kirim ke Spreadsheet (+X Foto)`** (tanpa panel status foto terpisah), dan tombol **`Tarik dari Spreadsheet`** ikut mengunduh foto aset dari Google Drive ke aplikasi.
  - **Cetak Kartu Monitoring Perbaikan / Servis**: unduh PDF A4 kartu gantung peralatan (mis. untuk AC/mesin) lengkap dengan lubang gantung, QR code aset, jadwal perawatan rutin terintegrasi, riwayat servis, dan tabel isian manual lapangan.
  - **Input Cepat Perawatan di Header (`Catat Servis`) & Menu `Action ▾`**: catat pekerjaan servis/perbaikan tanpa harus membuka Detail Aset lewat tombol **`Catat Servis`** di header menu Aset atau pilihan **`Catat Servis / Perawatan`** di dalam tombol **`Action ▾`** tiap baris/kartu aset. Kolom **Petugas / Teknisi** sengaja dikosongkan secara bawaan agar fleksibel diisi oleh teknisi internal maupun pihak ke-3.
  - **Header Tabel Klik-Urut, Salin Aset, Bulk Edit Lengkap & Bulk Delete**: klik judul kolom tabel untuk mengurutkan data naik/turun, salin aset dengan kode berurutan melanjutkan nomor terakhir, ubah secara massal lewat **Edit Massal** (lokasi, kondisi, merek, **harga satuan / Aset Lama `Rp 0`**, dan **jadwal servis** dengan interval preset s.d. 3 tahun beserta tanggal servis terakhir/berikutnya), serta hapus banyak aset sekaligus (**Bulk Delete**).
  - **Impor Excel Validasi, Anti-Duplikat & Deteksi Konflik Penomoran Otomatis (Prefix Baru)**: template `.xlsx` multi-sheet per ruangan dilengkapi sheet `Referensi_Input` dengan **Data Validation Dropdown List** dan deduplikasi otomatis. Selain itu, saat melakukan **impor batch Excel** (aset maupun ruangan) atau **Restore mode Gabung (Merge)**, aplikasi otomatis mendeteksi apabila kode aset/ruangan sudah terpakai di database lokal dan secara cerdas menetapkan **prefix baru yang bebas konflik** (misal `INV-SKL` → `INV-SKL-IMP`, `INV-SKL-IMP2` atau `R` → `R-IMP`), lengkap dengan banner ringkasan & lencana `Prefix Baru` di pratinjau sebelum disimpan.
- **Manajemen Lokasi & Ruangan (PIC), Checklist Kebersihan Massal & Pemilih Bulan Dinamis (28–31 Hari)**:
  - Pendataan ruangan lengkap dengan **Penanggung Jawab (PIC)**, header kolom tabel klik-urut, **Edit Massal (ubah atribut, cetak checklist massal, & Bulk Delete)**, **Salin** ruangan, PDF per ruangan, serta template impor Excel ber-**Data Validation Dropdown**, deduplikasi otomatis, dan **deteksi konflik kode otomatis (`R-IMP`)**.
  - **Form Checklist Kebersihan A4 Sesuai Jenis Ruang, Cetak Massal (Terpilih / Semua) & Kolom Tanggal Dinamis 28–31 Hari**: tombol **Checklist Kebersihan A4** di menu Lokasi (dan dari **Edit Massal → `Checklist (N)` / `Cetak Checklist Semua`**, menu **Laporan**, serta **`Action ▾ -> Cetak Checklist Kebersihan A4`** tiap baris ruangan) mendukung **3 cakupan cetak**: **1 Ruangan**, **Ruangan Terpilih** (centang/cari ruangan), dan **Semua Ruangan** (1 halaman A4 per ruangan dalam 1 file PDF multi-halaman). Pemilih **Bulan & Tahun** (`<input type="month">`) otomatis menyesuaikan jumlah kolom tanggal pada Tabel 2 sesuai kalender bulan tersebut (**`16–28`**, **`16–29` kabisat**, **`16–30`**, atau **`16–31` + Paraf**) pada lebar presisi **`182 mm`** sejajar Tabel 1 (`1–15`). Pada mode deteksi otomatis, setiap ruangan memakai salah satu dari **11 template khusus** (**Ruang Kelas**, **Lab Komputer**, **Lab IPA**, **Perpustakaan**, **Ruang Kantor / Guru / TU**, **UKS**, **Toilet / Sanitasi**, **Ruang Ibadah / Kapel**, **Aula / GOR**, **Gudang / Arsip**, dan **Umum**) dengan opsi edit 7 poin inline sebelum unduh PDF berbingkai ganda bebas tumpuk logo.
- **Proteksi Batas Ukuran Upload Foto (Maksimal 5 MB)**:
  - Setiap pengunggahan foto aset melalui **Tambah/Edit Aset**, **Input Cepat Ruang**, maupun **Detail Aset** dilengkapi validasi ketat batas ukuran maksimal **5 MB**. Apabila file foto yang dipilih melebihi 5 MB, aplikasi langsung memberikan peringatan ukuran file secara transparan dan meminta pengguna memilih foto dengan ukuran maksimal 5 MB sebelum dikompresi otomatis.
- **Tampilan Full-Screen 1 Layar, Tabel Kontras Mode Gelap & Daftar Vertikal Khusus Handphone**:
  - Seluruh halaman aplikasi menyesuaikan **lebar penuh 1 layar** (desktop hingga layar lebar tanpa terpusat sempit), dengan tabel Daftar Aset, Daftar Lokasi, dan Pratinjau Laporan yang mendukung **Mode Terang & Mode Gelap (Dark Mode)** berkontras tinggi tanpa latar putih menyilaukan.
  - Saat dibuka melalui **handphone**, Daftar Aset dan Daftar Lokasi otomatis tampil sebagai **daftar vertikal terstruktur** yang rapi dengan 1 tombol **`Action ▾`** terpadu per baris tanpa tulisan maupun tombol yang terpotong.
- **Pindai QR Kamera & Cetak Massal Barcode Stiker (Tom & Jerry No. 121 / A4)**:
  - Pemindai QR kamera/gambar untuk mencari aset & ruangan instan serta pencetakan massal stiker label **Tom & Jerry No. 121** (slot awal 1–10) maupun kertas **A4** dalam format PDF Multi-Lembar dan PNG 254 DPI.
- **Menu Pengaturan Dropdown, Kelola Database MAS.T3R & Interval Auto-Kirim Bebas**:
  - Sub-menu **Pengaturan** dapat diakses lewat dropdown bilah samping maupun tombol **Pengaturan** di bilah atas sebelah ikon Pengguna: (1) **Pengaturan Umum** *(card Kelola Google Sheet telah dihilangkan agar lebih fokus)*, (2) **Pejabat & TTD Laporan**, (3) **Pengguna & Role**, (4) **Kelola Database**, dan (5) **Backup & Restore** (ekspor penuh `.json`, pulihkan dari `.json` / `.xlsx` 6-Tab dengan auto-prefix konflik pada mode Gabung/Merge, serta penampil **Riwayat Aktivitas Aplikasi (`Log_Aktivitas`)** dengan pencarian & filter 10 kategori).
  - **Rekam Jejak Aktivitas Aplikasi (`Log_Aktivitas`) Lokal & Cloud**: seluruh aktivitas operasional (Login/Logout, Aset, Ruangan, Checklist Kebersihan, Perawatan, Laporan, Pengguna, Pengaturan, Backup, dan Sinkronisasi) tercatat otomatis di IndexedDB v3 lokal (`activityLogs`), tetap aman offline, serta tersinkron dua arah ke tab **`Log_Aktivitas`** di Google Spreadsheet & Excel sehingga dapat ditarik kembali antar perangkat.
  - **Interval Auto-Kirim Bebas, Deteksi Versi Skrip & Sinkron Foto Terpadu**: pada **Pengaturan → Kelola Database**, pengguna bebas menentukan interval pengiriman otomatis dalam satuan **Menit** atau **Jam** (maksimal 7 hari / 10.080 menit), atau `0` untuk **Mode Manual**. Informasi jumlah foto tersimpan di Drive vs **`siap dikirim X foto ke Drive`** disatukan langsung di bagian **`Kirim ke Spreadsheet`** (tanpa card status terpisah) dan **`Tarik dari Spreadsheet`** ikut menarik foto aset Google Drive (`Foto_Aset`) serta `Log_Aktivitas`. Menekan **Cek Koneksi** langsung menampilkan kartu hasil status koneksi tepat di bawah tombol serta mendeteksi versi Apps Script (`v3.0` vs `< v3.0` dengan peringatan wajib **Kelola deployment → Edit → Versi baru**).
  - **Nomor Urut Otomatis Tersinkronisasi**: counter kode aset & ruangan otomatis menyesuaikan nomor tertinggi dari daftar — baik saat unggah/impor data maupun **otomatis menyesuaikan turun setiap kali barang atau ruangan dihapus** (satuan maupun *Bulk Delete*).
  - **PWA Service Worker Push Reminders**: pengingat jadwal perawatan rutin dikirim periodik melalui Service Worker PWA + tombol uji pengingat manual di Pengaturan.
- **Laporan Resmi A4 Portrait, Kartu Servis, Buku Panduan PDF Rapi (Cover + Daftar Isi) & Kirim Email / WhatsApp (Apps Script v3.0)**:
  - Seluruh ekspor PDF (**Buku Panduan** bernuansa Biru Tarakanita lengkap dengan **Halaman Cover** di halaman 1, **Daftar Isi bernomor halaman tanpa ruang kosong** di halaman 2, Bagian A Mulai Cepat, Bagian B Matriks RBAC, **Bab 1–13** beserta tangkapan layar beranotasi terbaru, dan Bagian C **15 FAQ**; serta **Form Checklist Kebersihan Ruangan A4 Sesuai Jenis Ruang & Bulan Dinamis 28–31 Hari**, **Kartu Monitoring Servis**, **Rekap Per Ruangan**, **Laporan A4 Normal / 1 Lembar**, dan **Stiker Barcode T&J 121 / A4**) dilengkapi sanitasi teks WinAnsi & pengukuran tinggi dinamis sehingga bebas simbol rusak maupun teks bertumpuk. Menu web **Buku Panduan** juga dilengkapi **Daftar Isi interaktif 3-kolom** (**16 bagian utama**).
  - **9 mode laporan terpadu** (**Per Ruangan**, **Cetak Rekap Per Ruangan**, **Semua Aset & Per Kategori** dengan filter kategori atau semua aset, **Per Tanggal**, **Rekap Jumlah Berdasarkan Nama Aset**, **Perawatan Rutin**, **Riwayat & Biaya Servis**, **Aset Rusak & Perlu Perbaikan**, serta **Daftar Aset Lama (Rp 0)** dalam format pratinjau tabel/kartu, PDF A4 Normal/1 Lembar, Excel `.xlsx`, serta tombol **Simpan Rekap ke Tab Sheet** `Rekap_Laporan` yang mendukung **Apps Script v3.0** maupun **Google OAuth** dengan verifikasi ketat & tautan langsung `#gid`) lengkap dengan kop sekolah, pemilih kolom A4 Portrait, baris **TOTAL**, dan blok tanda tangan 3 pejabat (TTD Basah, QR Otomatis, atau Upload Barcode TTD).
  - **Kirim Laporan via Email atau WhatsApp (Opsi `wa.me` Tanpa Token atau Gateway Langsung)**: langsung dari menu **Laporan** (**Kirim Email**, **Kirim WhatsApp**), pengguna dapat memasukkan email atau nomor WhatsApp tujuan (`08...` maupun `+628...` otomatis dinormalisasi ke `628...`). Email mengirim lampiran **PDF A4** lewat `MailApp`. Untuk **WhatsApp**, tersedia pilihan **Pakai `wa.me` (Tanpa Token)** maupun **Langsung Tanpa Buka WA (Fonnte / Wablas / Webhook HTTPS)** yang tervalidasi aman.
- **Pengguna, Cek Password, Nomor WhatsApp (Angka 0 Terjaga) & RBAC**:
  - Input **Nomor WhatsApp** tersedia di menu **Pengguna & Role**, **Profil Pengguna** (lengkap dengan tautan **Buka Chat WA**), dan formulir **Daftar Akun / Admin Awal** pada halaman Login, dengan pemformatan Teks (`@`) di Google Sheets & Excel agar **angka `0` di depan (`0812...`) tetap terjaga**.
  - Formulir **Tambah Pengguna Baru** maupun **Reset Password** dilengkapi fitur **Cek Penulisan Password** (Konfirmasi Kata Sandi, ikon tampil/sembunyi, dan indikator kecocokan real-time).
  - Admin dapat mengedit akun terdaftar (nama lengkap, email, nomor WhatsApp, role, status). Hak **Reset Password pengguna lain** dibatasi eksklusif hanya untuk role **Admin** dan **Wakil Kepala Sekolah (WKS)**.

---

## Hak Akses Role Pengguna

Seluruh 4 peran aktif (**Admin**, **Wakasek Sarpras**, **Petugas Sarpras**, dan **Kepala Sekolah**) dapat mengakses **Buku Panduan** (web & unduh PDF) serta halaman **Tentang Aplikasi**, dan terintegrasi dengan **Google Apps Script v3.0**:

| Role | Hak Akses Aplikasi, Panduan & Sinkronisasi Apps Script |
| --- | --- |
| **Admin** | Akses penuh seluruh menu (termasuk **Buku Panduan** & **Tentang Aplikasi**), tambah/edit/hapus akun + nomor WhatsApp, **reset password pengguna lain**, pengaturan umum, kelola database & Apps Script v3.0, pejabat TTD, backup/restore (`.json`/`.xlsx`), laporan + kirim Email/WA/Simpan `Rekap_Laporan`, serta auto-sync penuh ke Spreadsheet & Drive `Foto_Aset`. |
| **Wakil Kepala Sekolah (WKS)** | Input/kelola/hapus aset & ruangan, **Buku Panduan** & **Tentang Aplikasi**, laporan + kirim Email/WA/Simpan `Rekap_Laporan`, pengaturan umum, kelola database & Apps Script v3.0, pejabat TTD, backup/restore, **reset password pengguna lain**, dan auto-sync penuh ke Spreadsheet & Drive `Foto_Aset`. |
| **Petugas Sarpras** | Input/perbarui aset (termasuk Input Cepat, Aset Lama & upload foto kamera), ruangan, cetak QR & kartu servis, catat perawatan, buat/kirim laporan (PDF, Excel, Email, WA, Simpan `Rekap_Laporan`), **Buku Panduan** & **Tentang Aplikasi**, serta auto-sync perubahan aset/perawatan & unggah foto ke Google Drive `Foto_Aset` via Apps Script v3.0. *(Tidak dapat menghapus data/ubah pengaturan; hanya ganti password sendiri.)* |
| **Kepala Sekolah** | Melihat ringkasan Beranda eksekutif (*read-only*), melihat/mengunduh/mengirim Laporan (PDF, Excel, Email, WhatsApp, Simpan `Rekap_Laporan` via Apps Script v3.0), serta mengakses **Buku Panduan** & **Tentang Aplikasi**. *(Hanya dapat mengganti password miliknya sendiri.)* |

---

## Skema Database Google Spreadsheet, Excel & Google AppSheet (6 Tab Inti + 2 Tab Rekap Otomatis = 8 Tab)

Gunakan tombol **Unduh Excel Database** (8 tab lengkap dengan rekap) atau **Unduh Excel Kosongan** (template 6 tab inti bersih `MAS.T3R`) dari menu **Pengaturan → Kelola Database**, lalu simpan sebagai Google Spreadsheet **`MAS.T3R`** dan hubungkan ke **Google AppSheet** sebagai Data Source:

1. **`Ruangan`** *(9 Kolom)*: `ID` *(Key)*, `Kode Ruangan` *(format Teks `@`)*, `Nama Ruangan` *(Label)*, `Kategori`, `Lantai`, `Penanggung Jawab (PIC)`, `Catatan`, `Dibuat`, `Diperbarui`
2. **`Aset`** *(22 Kolom)*: `ID` *(Key)*, `Kode Aset` *(format Teks `@`)*, `Nama Aset` *(Label)*, `Merek / Tipe`, `Kategori`, `ID Ruangan`, `Jumlah`, `Satuan`, `Kondisi`, `Tanggal Perolehan` *(format Teks `@`)*, `Harga Satuan` *(otomatis `0` jika Aset Lama)*, `Interval Servis (Hari)`, `Servis Terakhir` *(format Teks `@`)*, `Jadwal Servis Berikutnya` *(format Teks `@`)*, `Catatan`, `ID Foto Drive`, `Link Foto Drive`, `Dibuat`, `Diperbarui`, `Foto Lokal (Base64)`, `Aset Lama` (`Ya`/`Tidak`), `Nama Ruangan` *(sinkron otomatis dari tab `Ruangan`)*
3. **`Riwayat_Perawatan`** *(9 Kolom)*: `ID` *(Key)*, `ID Aset`, `Tanggal` *(format Teks `@`)*, `Jenis Perawatan`, `Petugas / Teknisi`, `Biaya (Rp)`, `Kondisi Hasil`, `Catatan`, `Dibuat`
4. **`Pengaturan`** *(2 Kolom)*: `Kunci` *(Key)*, `Nilai` *(menyimpan identitas sekolah, prefix nomor urut, interval sync, ID/judul spreadsheet, dan JSON `reportSignatures`)*
5. **`Pengguna`** *(9 Kolom)*: `UID` *(Key)*, `Email`, `Nama Lengkap` *(Label)*, `Nomor WhatsApp` *(format Teks `@` menjaga angka `0` di depan)*, `Role`, `Status`, `Password_Hash`, `Dibuat`, `Diperbarui`
6. **`Log_Aktivitas`** *(10 Kolom)*: `ID` *(Key)*, `Waktu` *(format Teks `@` ISO timestamp)*, `Pengguna`, `Role`, `Kategori`, `Aksi`, `Jenis Objek`, `Nama Target`, `ID Target`, `Detail Aktivitas` *(menyimpan hingga 2.500 rekam jejak aktivitas operasional terbaru untuk sinkronisasi 2 arah lintas perangkat)*
7. **`Rekap_Nama_Aset`** *(Tab Rekap Otomatis — 9 Kolom)*: `Nama Barang`, `Kategori`, `Jumlah Entri`, `Sebaran Ruangan`, `Total Unit`, `Kondisi Baik`, `Perlu Perawatan`, `Rusak`, `Total Nilai (Rp)`
8. **`Jadwal_Servis`** *(Tab Rekap Otomatis — 9 Kolom)*: `Kode Aset`, `Nama Aset`, `Ruangan`, `Kondisi`, `Interval (Hari)`, `Servis Terakhir`, `Jadwal Berikutnya`, `Status Jadwal`, `Prioritas`

### Script Google Apps Script (`Code.gs` v3.2) untuk Sync Aplikasi MAS.T3R, `Log_Aktivitas`, Foto Google Drive, AppSheet & Kirim Laporan

Tempelkan kode terbaru pada Google Spreadsheet (**Ekstensi → Apps Script**), simpan, lalu **Terapkan → Deployment baru → Aplikasi web** (*Jalankan sebagai: Saya*, *Akses: Siapa saja*). Jika memperbarui skrip dari versi sebelumnya (`< v3.2`), wajib pilih **Terapkan → Kelola deployment → Edit (ikon pensil) → Versi: Versi baru → Terapkan** agar sinkronisasi `Log_Aktivitas`, `writeReportSheet`, `uploadAssetPhoto`, dan `getDrivePhotos` aktif. Jika memakai Google AppSheet, tambahkan juga pemicu (*Trigger*) **On change** untuk fungsi `onSpreadsheetChangeForAppSheet`:

- Sumber kode lengkap & terbaru (`v3.2`) tersedia langsung di dalam aplikasi (di menu **Pengaturan → Kelola Database** bagi Admin/WKS) dan didefinisikan di `src/lib/appsScriptTemplate.ts`.
- Endpoint `doGet` mendukung `?action=ping` untuk cek koneksi sekaligus pelaporan versi skrip (`version: '3.2'`), `rolesSupported` (`['admin', 'wakasek_sarpras', 'petugas_sarpras', 'kepala_sekolah']`), & jumlah data; `?action=pull` untuk menarik seluruh 6 tab inti (`Ruangan`, `Aset` 22 kolom, `Riwayat_Perawatan`, `Pengaturan`, `Pengguna` 9 kolom termasuk `Nomor WhatsApp` dengan pemulihan angka `0` di depan, serta `Log_Aktivitas` 10 kolom); dan `?action=getDrivePhotos&fileIds=...` untuk mengunduh foto aset Google Drive.
- Endpoint `doPost` mendukung:
  - `action: 'push'`: simpan penuh 6 tab inti (termasuk `Log_Aktivitas`) + 2 tab rekap otomatis (`Rekap_Nama_Aset` & `Jadwal_Servis`) secara atomik, termasuk unggah otomatis foto base64 lokal ke subfolder Google Drive **`MAS.T3R - Database Sekolah / Foto_Aset`** serta format Teks (`@`) pada kode/tanggal/Nomor WhatsApp/waktu log dan format angka `#,##0` pada nominal.
  - `action: 'uploadAssetPhoto'`: unggah langsung 1 foto aset (dari form **Tambah/Edit Aset**, **Detail Aset**, **Input Cepat**, maupun tombol unggah foto di **Sidebar / Header** untuk Admin, WKS, & Petugas Sarpras) ke folder Google Drive **`MAS.T3R - Database Sekolah / Foto_Aset`** dan mengembalikan `driveFileId` + `driveFileUrl` sekaligus memperbarui kolom `ID Foto Drive` & `Link Foto Drive` di tab `Aset`.
  - `action: 'getDrivePhotos'`: mengunduh gambar foto aset berdasarkan daftar `fileIds` dari Google Drive (`Foto_Aset`) dalam format data URL Base64 sehingga tombol **Tarik dari Spreadsheet** ikut memulihkan foto aset ke perangkat lokal & PDF.
  - `action: 'writeReportSheet'`: menulis rekap cepat laporan aktif dari menu **Laporan** (tersedia bagi seluruh 4 role: Admin, WKS, Petugas Sarpras, & Kepala Sekolah) langsung ke tab `Rekap_Laporan` (`replace` atau `append`) dan mengembalikan verifikasi eksplisit (`written: true`, `sheetId` untuk tautan langsung `#gid=...`, `spreadsheetId`, serta pengecekan kecocokan target Spreadsheet). Juga didukung melalui **Google OAuth** jika login menggunakan akun Google Spreadsheet.
  - `action: 'sendReportEmail'`: mengirim laporan PDF A4 resmi + ringkasan HTML melalui `MailApp.sendEmail` dengan `replyTo` email pengguna pengirim (tersedia bagi seluruh 4 role).
  - `action: 'sendReportWhatsApp'`: menormalisasi nomor tujuan ke format `62...`, menyimpan lampiran PDF ke folder Drive `'MAS.T3R - Laporan Terkirim'`, mengembalikan status transparan `gatewayConfigured` + tautan `wa.me/62...` untuk diluncurkan langsung oleh aplikasi, atau mengirim langsung melalui `WA_GATEWAY_URL` di Script Properties (tersedia bagi seluruh 4 role).
- Fungsi `onSpreadsheetChangeForAppSheet(e)` otomatis melengkapi kolom `ID`/`UID`, format teks (`@`) pada kode/tanggal/Nomor WhatsApp/role/status/waktu `Log_Aktivitas`, **menormalisasi input role manusiawi pada tab `Pengguna`** (`Admin`, `Wakasek` / `WKS`, `Petugas Sarpras`, `Kepala Sekolah` / `Kepsek` → `admin`, `wakasek_sarpras`, `petugas_sarpras`, `kepala_sekolah` + `Status = 'active'`), menyinkronkan **`ID Ruangan` ↔ `Nama Ruangan`** lewat tab `Ruangan`, memaksa `Harga Satuan = 0` jika `Aset Lama = 'Ya'`, menghitung `Jadwal Servis Berikutnya` otomatis bila `Interval Servis (Hari) > 0` (hingga 1095 hari), normalisasi tanggal `YYYY-MM-DD`, timestamp ISO, serta nilai default apabila ada baris baru yang ditambahkan dari antarmuka **Google AppSheet** maupun edit langsung di Spreadsheet.

---

## Tangkapan Layar Aplikasi

| Halaman Masuk & Admin Awal | Dashboard Eksekutif (Light Mode) |
| :---: | :---: |
| ![Halaman Login](docs/screenshots/01-login.png) | ![Dashboard Light](docs/screenshots/02-dashboard-light.png) |

| Dashboard Eksekutif (Dark Mode) | Manajemen Lokasi & Ruangan |
| :---: | :---: |
| ![Dashboard Dark](docs/screenshots/03-dashboard-dark.png) | ![Lokasi & Ruangan](docs/screenshots/05-lokasi.png) |

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Backend Lokal & Subpath**: Express (`server.ts`) berjalan di port bawaan `8520` dengan middleware subpath `APP_BASE_PATH` (`/mast3r`) dan aset relatif Vite (`base: './'`) sehingga dapat diakses baik di `http://localhost:8520/`, `http://localhost:8520/mast3r/`, maupun domain reverse proxy `http://tarakanita.ddns.net/mast3r/` (endpoint `/api/health`, `/api/resolve-short-link`, `/api/wa-gateway`, `/api/wa-gateway/status` otomatis tersedia di `/` maupun `/mast3r/`).
- **Database & Auth Sync**: Google Spreadsheet **MAS.T3R** (6 Tab Inti termasuk `Log_Aktivitas` + Tab Rekap `Rekap_Nama_Aset`, `Jadwal_Servis`, & `Rekap_Laporan`), Google Drive (`MAS.T3R - Database Sekolah / Foto_Aset`), Google AppSheet, Google Apps Script Web App v3.0 (`doGet` / `doPost` JSON + normalisasi 4 role RBAC + `uploadAssetPhoto` + `getDrivePhotos` + `writeReportSheet` + `MailApp` / Drive PDF) & Google OAuth
- **Offline Cache & Push**: IndexedDB v3 (`idb` termasuk store `activityLogs`), PWA Service Worker (`vite-plugin-pwa`)
- **Dokumen, Excel & QR**: `jspdf`, `jspdf-autotable`, `exceljs`, `xlsx`, `qrcode`, `jsqr`
- **Mobile**: Capacitor Android (`@capacitor/android`, build APK otomatis via `.github/workflows/build-android-apk.yml`)

---

## Menjalankan Proyek Secara Lokal (Port 8520) & Subpath `http://tarakanita.ddns.net/mast3r/`

1. **Instal dependensi**:
   ```bash
   npm install --legacy-peer-deps
   ```
2. **Konfigurasi lingkungan opsional (`.env`)**:
   Salin `.env.example` menjadi `.env` bila ingin menyesuaikan variabel berikut:
   ```env
   PORT=8520
   APP_BASE_PATH=/mast3r
   WA_GATEWAY_TOKEN=
   WA_GATEWAY_URL=
   ```
3. **Jalankan server pengembangan** (`http://localhost:8520/` & `http://localhost:8520/mast3r/`):
   ```bash
   npm run dev
   ```
4. **Cek TypeScript, build produksi, & jalankan server lokal** (`http://localhost:8520/` & `http://localhost:8520/mast3r/`):
   ```bash
   npm run lint
   npm run build
   NODE_ENV=production npm start
   ```
5. **Contoh Reverse Proxy Nginx untuk Subpath `http://tarakanita.ddns.net/mast3r/`**:
   Arahkan `/mast3r/` ke server lokal `http://127.0.0.1:8520`:
   ```nginx
   location = /mast3r {
       return 301 /mast3r/;
   }

   location /mast3r/ {
       proxy_pass http://127.0.0.1:8520;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_set_header X-Forwarded-Prefix /mast3r;
   }
   ```
   *(Server Express `server.ts` sudah mendukung baik Nginx yang meneruskan prefix `/mast3r/...` secara utuh maupun yang memotong prefix dengan `proxy_pass http://127.0.0.1:8520/;`.)*
6. **Sinkronisasi build ke proyek Android Capacitor**:
   ```bash
   npm run android:sync
   ```

---

## Pembuat

Dikembangkan oleh **Antonius Seno Pratomo, S.Kom.** · **MAS.T3R** (Versi 1.0 · Tahun 2026).

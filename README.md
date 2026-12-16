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
- **Koneksi Database Server Terpusat, Status Online/Offline 1 Menit, Auto-Push Langsung & Layar Kunci Beranimasi**:
  - Konfigurasi database Google Spreadsheet & Apps Script disimpan terpusat di server lokal (`mast3r-server-config.json` via `/api/server-config`) sehingga komputer atau perangkat lain yang mengakses server yang sama otomatis terhubung ke database yang sama.
  - Bilah atas menampilkan indikator **Database Online / Offline** (`DB On / DB Off` di mobile) yang otomatis memeriksa endpoint `/api/db-status` setiap **1 menit**, serta tombol **Kirim ke Database** & **Tarik dari Database** dalam format **ikon ringkas**.
  - Setiap perubahan data di seluruh fitur/menu langsung disinkronkan secara otomatis ke database (tanpa banner pengingat kirim tertunda). Selama proses kirim/tarik data berlangsung, layar menampilkan **animasi transfer data** (halo berdenyut, alur *Perangkat → Database*, & bilah progres berjalan) sekaligus mengunci antarmuka hingga proses tuntas, dan seluruh notifikasi hasil proses tertutup otomatis setelah **5 detik**.
- **Dashboard Eksekutif (Banner & Grafik Bisa Diminimize)**:
  - Secara bawaan, banner atas **MAS.T3R** dan ringkasan **Total Semua Aset di Semua Ruangan** diminimize menjadi 1 bilah ringkas berisi nama sekolah, peran, total unit/jenis, jumlah ruangan terisi, serta tombol **Tampilkan Banner** / **Minimize Banner** agar 4 kartu KPI dan data operasional langsung terlihat tanpa gulir panjang.
  - Seluruh grafik Beranda (**Ringkasan Kondisi Kesehatan Aset**, **Proporsi Kondisi Fisik**, dan **Sebaran Nilai & Jumlah Aset**) dapat diminimize dan dibuka kembali secara **satuan per kartu** maupun **serentak** lewat tombol **Minimize Semua Grafik / Tampilkan Semua Grafik** (tersimpan otomatis di browser).
  - Menampilkan 4 kartu KPI utama (termasuk KPI Jadwal Perawatan yang merangkum mendesak vs total terjadwal), Ringkasan Kondisi Kesehatan Aset interaktif, dan grafik donat kondisi.
  - **Daftar Jadwal Servis Lengkap di Beranda**: menampilkan seluruh aset yang memiliki jadwal perawatan (tidak hanya yang mendesak), dilengkapi filter cepat **Semua Terjadwal**, **Mendesak**, dan **Terjadwal Aman** beserta informasi interval hari servis dan tombol perluasan daftar.
  - **Card Sebaran Nilai & Jumlah Aset**: seluruh label kategori, ruangan, maupun nama barang tampil utuh tanpa terpotong dengan tombol pengubah tampilan tersusun **atas-bawah** (**Kategori / Ruangan / Nama Barang** di atas, **Nilai (Rp) / Jumlah Unit** di bawah).
- **Manajemen Aset, Rekap Nama Sama, Input Cepat Berjadwal s.d. 3 Tahun & Kartu Servis Massal**:
  - **Tombol Aksi Rata Kanan, Filter Lanjutan Lipat & Bilah Pencarian di Atas Tabel**: tombol aksi di header halaman Aset (*Rekap Nama Aset, Edit Massal, Cetak Barcode, Kartu Servis, Input Cepat Ruang, Catat Servis, Tambah Aset*) berbaris rapi di sebelah kanan. Filter **Tanggal, Nilai, Kondisi & Status Perawatan** terlipat rapi di dalam panel **Filter Lanjutan** (*minimize*), dropdown ruangan otomatis urut berdasarkan **nomor ruangan**, dan bilah pencarian aset ditempatkan tepat di atas tabel aset.
  - **Cetak Kartu Monitoring Perbaikan / Servis (Satuan & Massal + Kontras Mode Gelap)**: selain unduh PDF A4 satuan per aset, kini tersedia cetak **Kartu Servis Massal** baik lewat tombol **Kartu Servis** di header (pilih *Sesuai Filter / Per Ruangan / Semua Aset*) maupun tombol **Kartu Servis (N)** di bilah **Edit Massal** — dengan warna tombol yang disesuaikan lembut agar tetap nyaman dilihat pada Mode Terang maupun Mode Gelap.
  - **Rekap Jumlah Aset Berdasarkan Nama yang Sama**: di menu **Aset**, tersedia tombol **Rekap Nama Aset** serta tab pemilih (**Daftar Entri** vs **Jumlah per Nama Sama**) untuk melihat akumulasi entri, sebaran ruangan, total unit fisik, rincian kondisi, dan total estimasi nilai untuk aset dengan nama yang sama.
  - **Interval Perawatan hingga 3 Tahun & Barang Lama / Aset Lama (`Rp 0`)**: dukungan interval perawatan rutin dari **30 hari** hingga **3 Tahun (1095 hari)** serta opsi **Aset Lama (`Rp 0`)** pada Input Aset, Input Cepat, dan Edit Massal.
  - **Kolom `Kode Yayasan (Opsional)` Terpadu**: selain `Kode Aset` otomatis, tersedia kolom manual `Kode Yayasan` di **Tambah/Edit Aset**, **Input Cepat per Ruang**, **Edit Massal**, **Detail Aset**, **Pencarian/Filter** (`Kode Aset / Yayasan`), pengurutan tabel, **Kartu Servis PDF A4**, **Label QR & Barcode T&J 121**, **11 Mode Laporan** (termasuk **Stock Opname Audit**), **Ekspor/Impor Excel**, & tab `Aset` Google Spreadsheet.
  - **Sinkronisasi Foto Aset Google Drive (`Foto_Aset`) Terpadu + `"Siap dikirim X foto"`**: setiap foto yang diinput dari **Tambah/Edit Aset**, **Detail Aset**, maupun **Input Cepat per Ruang** otomatis dikompresi ke maks. 5 MB dan diunggah ke folder Google Drive **`MAS.T3R - Database Sekolah / Foto_Aset`** saat Apps Script v3.5 atau Google OAuth aktif.
  - **Input Cepat Perawatan di Header (`Catat Servis`) & Menu `Action ▾`**: catat pekerjaan servis/perbaikan cepat lengkap dengan teknisi internal/eksternal, biaya, dan pembaruan jadwal servis berikutnya.
  - **Header Tabel Klik-Urut, Salin Aset, Bulk Edit Lengkap & Bulk Delete**: klik judul kolom tabel untuk mengurutkan naik/turun (termasuk **Kode Yayasan**), salin aset, edit massal (`Kode Yayasan`, lokasi, kategori baru, kondisi, merek, harga / Aset Lama `Rp 0`, jadwal servis), serta hapus banyak aset sekaligus (**Bulk Delete**).
  - **Ekspor & Impor Excel Satu Format (`Referensi_Input` + Validasi Dropdown + Round-Trip)**: tersedia tombol **Ekspor Excel** di Daftar Aset yang mengekspor data aset (Semua / Sesuai Filter, disusun Per Ruangan, Ruangan Terpilih, atau 1 Sheet Gabungan `Import_Aset`) langsung dalam struktur yang sama persis dengan template di *Tambah Aset → Impor Excel* lengkap dengan kolom `Kode Yayasan (Opsional)`, sheet `Referensi_Input`, & dropdown validasi. Impor Excel juga bersih tanpa baris contoh dummy dan mendukung *round-trip* dari hasil Ekspor Aset, file Excel Laporan (otomatis mengabaikan baris `TOTAL`/TTD serta membaca satuan jumlah & tanggal Indonesia), maupun Database Excel — dilengkapi deteksi konflik penomoran otomatis (`INV-SKL-IMP` / `R-IMP`).
- **Manajemen Lokasi & Ruangan (PIC), Filter Lanjutan Lipat & Checklist Kebersihan Massal (28–31 Hari)**:
  - Pendataan ruangan lengkap dengan **Penanggung Jawab (PIC)**, dropdown/urut ruangan berdasarkan **nomor ruangan**, **Filter Lanjutan** (*Kategori, Lantai & tab kategori cepat*) yang dapat di-minimize, bilah pencarian ruangan tepat di atas tabel/daftar lokasi, serta tombol aksi rata kanan.
  - **Edit Massal**, **Salin** ruangan, PDF per ruangan, impor Excel ber-**Data Validation Dropdown**, serta **Form Checklist Kebersihan A4** (satuan, ruangan terpilih, maupun semua ruangan dengan kolom tanggal dinamis 28–31 hari dan 11 template jenis ruangan).
- **Proteksi Batas Ukuran Upload Foto (Maksimal 5 MB) & Tampilan Full-Screen Adaptif**:
  - Kompresi otomatis foto kamera mentah hingga 25 MB ke batas akhir maks. 5 MB; tampilan full-screen Light & Dark Mode berkontras tinggi serta navigasi bawah 5-tombol khusus handphone/APK Android.
- **Pindai QR Kamera & Cetak Massal Barcode Stiker (Tom & Jerry No. 121 / A4)**:
  - Pemindai QR kamera/gambar (cocok otomatis terhadap `Kode Aset` maupun `Kode Yayasan`) serta cetak massal stiker label **Tom & Jerry No. 121** (slot awal 1–10 + opsi **Tampilkan Kode Yayasan**) maupun **A4** dalam format PDF Multi-Lembar dan PNG 254 DPI.
- **Menu Pengaturan Dropdown, Backup & Restore & Pembersihan Log Aktivitas (`Log_Aktivitas`)**:
  - Sub-menu **Pengaturan**: (1) **Pengaturan Umum**, (2) **Pejabat & TTD Laporan**, (3) **Pengguna & Role**, (4) **Kelola Database**, dan (5) **Backup & Restore** (ekspor/pulihkan `.json` & `.xlsx` 6-Tab, penampil **Riwayat Aktivitas Aplikasi (`Log_Aktivitas`)** lengkap dengan tombol **Bersihkan Log Aktivitas** berkonfirmasi aman untuk menghapus seluruh riwayat log & menyinkronkan ke database, serta opsi reset).
  - **Nomor Urut Otomatis Tersinkronisasi** & **PWA Service Worker Push Reminders**.
- **Laporan Resmi A4 Portrait (11 Mode), Pratinjau PDF, Excel Rapi, Buku Panduan PDF & Kirim Email / WhatsApp (Apps Script v3.5)**:
  - Pada halaman **Laporan**, tombol ekspor di samping judul *Ekspor Laporan* tersusun rapi berbaris di sebelah kanan (*Kartu Servis Massal*, *Cetak Rekap Per Ruangan*, *Cetak Barcode T&J 121*, *Checklist Kebersihan A4*).
  - **11 mode laporan terpadu** (Laporan Per Ruangan, Rekap Per Ruangan, Semua Aset & Per Kategori, **Rekap Per Kategori Aset**, Laporan Per Tanggal Input/Perolehan, Rekap Nama Aset, **Lembar Stock Opname Audit**, Laporan Perawatan Rutin, Riwayat & Biaya Servis, Aset Rusak & Perlu Perbaikan, serta Daftar Aset Lama Rp 0) lengkap dengan kolom opsional **Kode Yayasan**, filter ruangan lintas mode, preset rentang tanggal cepat, filter urgensi perawatan, **Pratinjau PDF A4** di modal viewer, ekspor **Excel (`.xlsx`)** bergaya resmi via ExcelJS (kop instansi, header Tarakanita Blue, baris zebra, format Rupiah, baris **TOTAL**, & blok TTD 3 pejabat), TTD 3 pejabat (TTD Basah, QR Otomatis, atau Upload Barcode TTD), **Simpan Rekap ke Tab Sheet (`Rekap_Laporan`)**, serta kirim **Email (PDF)** dan **WhatsApp (`wa.me` / Gateway HTTPS)**.
  - **Buku Panduan Pengguna Lengkap** (diperbarui untuk seluruh 4 role: Admin, Wakasek Sarpras, Petugas Sarpras, & Kepala Sekolah) lengkap dengan Cover, Daftar Isi, Quick Start, Matriks RBAC, 13 Bab, & 20 FAQ dalam tampilan web dan ekspor PDF A4.
- **Pengguna, Cek Password, Nomor WhatsApp (Angka 0 Terjaga) & RBAC**:
  - Input **Nomor WhatsApp** berformat Teks (`@`) menjaga angka `0` di depan, konfirmasi kecocokan kata sandi, serta hak **Reset Password pengguna lain** eksklusif bagi **Admin** dan **Wakil Kepala Sekolah (WKS)**.

---

## Hak Akses Role Pengguna

Seluruh 4 peran aktif (**Admin**, **Wakasek Sarpras**, **Petugas Sarpras**, dan **Kepala Sekolah**) dapat mengakses **Buku Panduan** (web & unduh PDF) serta halaman **Tentang Aplikasi**, dan terintegrasi dengan **Google Apps Script v3.5**:

| Role | Hak Akses Aplikasi, Panduan & Sinkronisasi Apps Script |
| --- | --- |
| **Admin** | Akses penuh seluruh menu (termasuk **Buku Panduan**, **Tentang Aplikasi**, & **Bersihkan Log Aktivitas**), tambah/edit/hapus akun + nomor WhatsApp, **reset password pengguna lain**, pengaturan umum, kelola database server terpusat & Apps Script v3.5, pejabat TTD, backup/restore (`.json`/`.xlsx`), laporan + cetak Kartu Servis massal + kirim Email/WA/Simpan `Rekap_Laporan`, serta sinkronisasi langsung beranimasi ke Spreadsheet & Drive `Foto_Aset`. |
| **Wakil Kepala Sekolah (WKS)** | Input/kelola/hapus aset & ruangan, **Buku Panduan**, **Tentang Aplikasi**, & **Bersihkan Log Aktivitas**, laporan + cetak Kartu Servis massal + kirim Email/WA/Simpan `Rekap_Laporan`, pengaturan umum, kelola database server terpusat & Apps Script v3.5, pejabat TTD, backup/restore, **reset password pengguna lain**, dan sinkronisasi langsung beranimasi ke Spreadsheet & Drive `Foto_Aset`. |
| **Petugas Sarpras** | Input/perbarui aset (termasuk `Kode Yayasan`, Input Cepat, Aset Lama & upload foto kamera), ruangan, cetak QR & Kartu Servis (satuan/massal berkontras nyaman di Mode Gelap), catat perawatan, buat/kirim laporan (PDF, Excel, Email, WA, Simpan `Rekap_Laporan`), **Buku Panduan** & **Tentang Aplikasi**, serta auto-sync langsung beranimasi perubahan aset/perawatan & unggah foto ke Google Drive `Foto_Aset` via Apps Script v3.5. *(Tidak dapat menghapus data/ubah pengaturan; hanya ganti password sendiri.)* |
| **Kepala Sekolah** | Melihat ringkasan Beranda eksekutif (*read-only*), memantau status Database Online/Offline 1 menit, melihat/mengunduh/mengirim Laporan (PDF, Excel, Email, WhatsApp, Simpan `Rekap_Laporan` via Apps Script v3.5), serta mengakses **Buku Panduan** & **Tentang Aplikasi**. *(Hanya dapat mengganti password miliknya sendiri.)* |

---

## Skema Database Google Spreadsheet, Excel & Google AppSheet (6 Tab Inti + 2 Tab Rekap Otomatis = 8 Tab)

Gunakan tombol **Unduh Excel Database** (8 tab lengkap dengan rekap) atau **Unduh Excel Kosongan** (template 6 tab inti bersih `MAS.T3R`) dari menu **Pengaturan → Kelola Database**, lalu simpan sebagai Google Spreadsheet **`MAS.T3R`** dan hubungkan ke **Google AppSheet** sebagai Data Source:

1. **`Ruangan`** *(9 Kolom)*: `ID` *(Key)*, `Kode Ruangan` *(format Teks `@`)*, `Nama Ruangan` *(Label)*, `Kategori`, `Lantai`, `Penanggung Jawab (PIC)`, `Catatan`, `Dibuat`, `Diperbarui`
2. **`Aset`** *(23 Kolom)*: `ID` *(Key)*, `Kode Aset` *(format Teks `@`)*, `Nama Aset` *(Label)*, `Merek / Tipe`, `Kategori`, `ID Ruangan`, `Jumlah`, `Satuan`, `Kondisi`, `Tanggal Perolehan` *(format Teks `@`)*, `Harga Satuan` *(otomatis `0` jika Aset Lama)*, `Interval Servis (Hari)`, `Servis Terakhir` *(format Teks `@`)*, `Jadwal Servis Berikutnya` *(format Teks `@`)*, `Catatan`, `ID Foto Drive`, `Link Foto Drive`, `Dibuat`, `Diperbarui`, `Foto Lokal (Base64)`, `Aset Lama` (`Ya`/`Tidak`), `Nama Ruangan` *(sinkron otomatis dari tab `Ruangan`)*, `Kode Yayasan` *(format Teks `@`, opsional)*
3. **`Riwayat_Perawatan`** *(9 Kolom)*: `ID` *(Key)*, `ID Aset`, `Tanggal` *(format Teks `@`)*, `Jenis Perawatan`, `Petugas / Teknisi`, `Biaya (Rp)`, `Kondisi Hasil`, `Catatan`, `Dibuat`
4. **`Pengaturan`** *(2 Kolom)*: `Kunci` *(Key)*, `Nilai` *(menyimpan identitas sekolah, prefix nomor urut, interval sync, ID/judul spreadsheet, dan JSON `reportSignatures`)*
5. **`Pengguna`** *(9 Kolom)*: `UID` *(Key)*, `Email`, `Nama Lengkap` *(Label)*, `Nomor WhatsApp` *(format Teks `@` menjaga angka `0` di depan)*, `Role`, `Status`, `Password_Hash`, `Dibuat`, `Diperbarui`
6. **`Log_Aktivitas`** *(10 Kolom)*: `ID` *(Key)*, `Waktu` *(format Teks `@` ISO timestamp)*, `Pengguna`, `Role`, `Kategori`, `Aksi`, `Jenis Objek`, `Nama Target`, `ID Target`, `Detail Aktivitas` *(menyimpan hingga 2.500 rekam jejak aktivitas operasional terbaru untuk sinkronisasi 2 arah lintas perangkat dan dapat dibersihkan dari Backup & Restore)*
7. **`Rekap_Nama_Aset`** *(Tab Rekap Otomatis — 9 Kolom)*: `Nama Barang`, `Kategori`, `Jumlah Entri`, `Sebaran Ruangan`, `Total Unit`, `Kondisi Baik`, `Perlu Perawatan`, `Rusak`, `Total Nilai (Rp)`
8. **`Jadwal_Servis`** *(Tab Rekap Otomatis — 10 Kolom)*: `Kode Aset`, `Kode Yayasan` *(format Teks `@`)*, `Nama Aset`, `Merek / Tipe`, `Ruangan`, `Kondisi`, `Interval Servis (Hari)`, `Servis Terakhir`, `Jadwal Servis Berikutnya`, `Status Perawatan`

### Script Google Apps Script (`Code.gs` v3.5) untuk Sync Langsung MAS.T3R, Cek Status DB, `Log_Aktivitas`, Foto Drive & AppSheet

Tempelkan kode terbaru pada Google Spreadsheet (**Ekstensi → Apps Script**), simpan, lalu **Terapkan → Deployment baru → Aplikasi web** (*Jalankan sebagai: Saya*, *Akses: Siapa saja*). Jika memperbarui skrip dari versi sebelumnya (`< v3.5`), wajib pilih **Terapkan → Kelola deployment → Edit (ikon pensil) → Versi: Versi baru → Terapkan** agar dukungan kolom `Kode Yayasan`, sinkron langsung real-time, pengecekan status database 1 menit, pembersihan `Log_Aktivitas`, `writeReportSheet`, `uploadAssetPhoto`, dan `getDrivePhotos` aktif:

- Sumber kode lengkap & terbaru (`v3.5`) tersedia langsung di dalam aplikasi (di menu **Pengaturan → Kelola Database** bagi Admin/WKS) dan didefinisikan di `src/lib/appsScriptTemplate.ts`.
- Endpoint `doGet` mendukung `?action=ping` untuk cek koneksi/status Database Online tiap 1 menit sekaligus pelaporan versi skrip (`version: '3.5'`), `rolesSupported` (`['admin', 'wakasek_sarpras', 'petugas_sarpras', 'kepala_sekolah']`), & jumlah data; `?action=pull` untuk menarik seluruh 6 tab inti (`Ruangan`, `Aset` 23 kolom incl. `Kode Yayasan`, `Riwayat_Perawatan`, `Pengaturan`, `Pengguna` 9 kolom termasuk `Nomor WhatsApp` dengan pemulihan angka `0` di depan, serta `Log_Aktivitas` 10 kolom); dan `?action=getDrivePhotos&fileIds=...` untuk mengunduh foto aset Google Drive.
- Endpoint `doPost` mendukung:
  - `action: 'push'`: simpan penuh 6 tab inti (termasuk `Kode Yayasan` kolom W & pembaruan/pembersihan `Log_Aktivitas`) + 2 tab rekap otomatis (`Rekap_Nama_Aset` & `Jadwal_Servis`) secara atomik, termasuk unggah otomatis foto base64 lokal ke subfolder Google Drive **`MAS.T3R - Database Sekolah / Foto_Aset`** serta format Teks (`@`) pada kode aset/yayasan/tanggal/Nomor WhatsApp/waktu log dan format angka `#,##0` pada nominal.
  - `action: 'uploadAssetPhoto'`: unggah langsung 1 foto aset ke folder Google Drive **`MAS.T3R - Database Sekolah / Foto_Aset`** dan mengembalikan `driveFileId` + `driveFileUrl` sekaligus memperbarui tab `Aset`.
  - `action: 'getDrivePhotos'`: mengunduh gambar foto aset berdasarkan daftar `fileIds` dari Google Drive (`Foto_Aset`) dalam format data URL Base64.
  - `action: 'writeReportSheet'`: menulis rekap cepat laporan aktif dari menu **Laporan** langsung ke tab `Rekap_Laporan`.
  - `action: 'sendReportEmail'`: mengirim laporan PDF A4 resmi + ringkasan HTML melalui `MailApp.sendEmail` dengan `replyTo` email pengguna pengirim.
  - `action: 'sendReportWhatsApp'`: menormalisasi nomor tujuan ke format `62...`, menyimpan lampiran PDF ke folder Drive `'MAS.T3R - Laporan Terkirim'`, dan mengirim lewat WA Gateway HTTPS atau tautan `wa.me/62...`.
- Fungsi `onSpreadsheetChangeForAppSheet(e)` otomatis melengkapi kolom `ID`/`UID`, format teks (`@`), normalisasi role manusiawi pada tab `Pengguna`, sinkronisasi `ID Ruangan` ↔ `Nama Ruangan`, `Harga Satuan = 0` jika `Aset Lama = 'Ya'`, serta menghitung `Jadwal Servis Berikutnya` otomatis (hingga 1095 hari).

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
- **Backend Lokal & Subpath**: Express (`server.ts`) berjalan di port bawaan `8520` dengan middleware subpath `APP_BASE_PATH` (`/mast3r`) dan aset relatif Vite (`base: './'`) sehingga dapat diakses baik di `http://localhost:8520/`, `http://localhost:8520/mast3r/`, maupun domain reverse proxy `http://tarakanita.ddns.net/mast3r/` (endpoint `/api/health`, `/api/server-config`, `/api/db-status`, `/api/resolve-short-link`, `/api/wa-gateway`, `/api/wa-gateway/status` otomatis tersedia di `/` maupun `/mast3r/`).
- **Database & Auth Sync**: Google Spreadsheet **MAS.T3R** (6 Tab Inti termasuk `Aset` 23 kolom & `Log_Aktivitas` + Tab Rekap `Rekap_Nama_Aset`, `Jadwal_Servis`, & `Rekap_Laporan`), Google Drive (`MAS.T3R - Database Sekolah / Foto_Aset`), Google AppSheet, Google Apps Script Web App v3.5 (`doGet` / `doPost` JSON + normalisasi 4 role RBAC + `uploadAssetPhoto` + `getDrivePhotos` + `writeReportSheet` + `MailApp` / Drive PDF) & Google OAuth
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
   Salin `.env.example` menjadi `.env` bila ingin menyesuaikan variabel berikut (bawaan server lokal menggunakan port `8520`):
   ```env
   PORT=8520
   HOST=0.0.0.0
   APP_BASE_PATH=/mast3r
   SCHOOL_NAME=
   SCHOOL_SUBTITLE=
   SPREADSHEET_ID=
   SPREADSHEET_TITLE=
   APPS_SCRIPT_URL=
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

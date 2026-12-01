# MAS.T3R — Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci

> *"Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil."*

**MAS.T3R** adalah aplikasi manajemen aset & sarana prasarana sekolah yang responsif penuh untuk **Web Desktop maupun Handphone** (tabel penuh tanpa terpotong di desktop, sidebar membungkus rapi anti-terpotong di semua ukuran layar, & tampilan daftar vertikal terstruktur di handphone), berbasis **PWA Service Worker** (notifikasi pengingat perawatan push) serta Android (**Capacitor**), terintegrasi dengan database & autentikasi **No-Code / Low-Code berbasis Google Spreadsheet & Google AppSheet** dengan interval auto-kirim bebas diatur sesuai kebutuhan (**Menit / Jam hingga 7 hari / 10.080 menit**, atau **0 = Mode Manual**, bawaan **5 menit**).

- **Ikon Aplikasi**: `/public/assets/aistudio/Gemini_Generated_Image_u2bncbu2bncbu2bn_f7a1d51b.jpg`
- **Panduan Penulisan Artikel / Paper Pengenalan**: lihat [`paper.md`](./paper.md)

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
  - Menampilkan banner **MAS.T3R** (nama dan kepanjangan instansi tanpa terpotong), ringkasan **Total Semua Aset di Semua Ruangan** (total unit fisik, jenis barang, ruangan terisi, serta jumlah Aset Lama), 4 kartu KPI utama, Ringkasan Kondisi Kesehatan Aset interaktif, grafik donat kondisi, dan monitor jadwal perawatan (**Overdue**, **Due Soon**, **Aman**).
  - **Card Sebaran Nilai & Jumlah Aset**: seluruh label kategori/ruangan tampil utuh tanpa terpotong dengan tombol pengubah tampilan tersusun **atas-bawah** (**Kategori / Ruangan** di atas, **Nilai (Rp) / Jumlah Unit** di bawah).
- **Manajemen Aset, Input Cepat Berjadwal s.d. 3 Tahun & Kartu Servis**:
  - **Interval Perawatan hingga 3 Tahun**: dukungan interval perawatan rutin dari **30 hari** hingga **3 Tahun (1095 hari)** pada form Tambah/Edit Aset maupun Input Cepat per Ruang.
  - **Barang Lama / Aset Lama**: pilihan aset lama pada Input Aset & Input Cepat sehingga harga perolehan tidak wajib diisi (`Rp 0`), tercermin di Dashboard, Detail, Laporan, Excel, dan Spreadsheet.
  - **Input Cepat per Ruang**: pilih 1 ruangan lalu input banyak barang beruntun dilengkapi input **Jadwal Perawatan Rutin** (30 hari s.d. 3 tahun & tanggal servis terakhir) dan pilihan **Aset Lama**.
  - **Cetak Kartu Monitoring Perbaikan / Servis**: unduh PDF A4 kartu gantung peralatan (mis. untuk AC/mesin) lengkap dengan lubang gantung, QR code aset, jadwal perawatan rutin terintegrasi, riwayat servis, dan tabel isian manual lapangan.
  - **Header Tabel Klik-Urut, Salin Aset, Bulk Edit Merek & Bulk Delete**: klik judul kolom tabel untuk mengurutkan data naik/turun, salin aset dengan kode berurutan melanjutkan nomor terakhir, ubah lokasi/kondisi/merek secara massal, serta hapus banyak aset sekaligus (**Bulk Delete**).
  - **Impor Excel Validasi & Anti-Duplikat**: template `.xlsx` multi-sheet per ruangan dilengkapi sheet `Referensi_Input` dengan **Data Validation Dropdown List** dan deduplikasi otomatis sehingga unggah ulang file berisi data lama + baru hanya memasukkan baris yang belum ada.
- **Manajemen Lokasi & Ruangan (PIC)**:
  - Pendataan ruangan lengkap dengan **Penanggung Jawab (PIC)**, header kolom tabel klik-urut, **Aksi Massal (Edit Massal & Bulk Delete)**, **Salin** ruangan, PDF per ruangan, serta template impor Excel ber-**Data Validation Dropdown** dan deduplikasi otomatis.
- **Tabel Desktop Penuh & Tampilan Daftar Vertikal Khusus Handphone**:
  - Pada browser desktop, tabel Daftar Aset maupun Daftar Lokasi ditata agar tidak terpotong ke samping.
  - Saat dibuka melalui **handphone**, Daftar Aset dan Daftar Lokasi otomatis tampil sebagai **daftar vertikal terstruktur** yang rapi tanpa tulisan maupun tombol yang terpotong.
- **Pindai QR Kamera & Cetak Massal Barcode Stiker (Tom & Jerry No. 121 / A4)**:
  - Pemindai QR kamera/gambar untuk mencari aset & ruangan instan serta pencetakan massal stiker label **Tom & Jerry No. 121** (slot awal 1–10) maupun kertas **A4** dalam format PDF Multi-Lembar dan PNG 254 DPI.
- **Menu Pengaturan Dropdown, Kelola Database MAS.T3R & Interval Auto-Kirim Bebas**:
  - Sub-menu **Pengaturan** dapat diakses lewat dropdown bilah samping maupun tombol **Pengaturan** di bilah atas sebelah ikon Pengguna: (1) **Pengaturan Umum** *(card Kelola Google Sheet telah dihilangkan agar lebih fokus)*, (2) **Pejabat & TTD Laporan**, (3) **Pengguna & Role**, (4) **Kelola Database**, dan (5) **Backup & Restore** (ekspor penuh `.json` & pulihkan dari `.json` / `.xlsx`; kartu ekspor Database Excel 5-Tab di Backup & Restore dihilangkan karena sudah terpusat di **Kelola Database**).
  - **Interval Auto-Kirim Bebas & Hasil Cek Koneksi**: pada **Pengaturan → Kelola Database**, pengguna bebas menentukan interval pengiriman otomatis dalam satuan **Menit** atau **Jam** (maksimal 7 hari / 10.080 menit), atau `0` untuk **Mode Manual**. Menekan tombol **Cek Koneksi** langsung menampilkan kartu hasil status koneksi tepat di bawah tombol.
  - **Nomor Urut Otomatis Tersinkronisasi**: counter kode aset & ruangan otomatis menyesuaikan nomor tertinggi dari daftar — baik saat unggah/impor data maupun **otomatis menyesuaikan turun setiap kali barang atau ruangan dihapus** (satuan maupun *Bulk Delete*).
  - **PWA Service Worker Push Reminders**: pengingat jadwal perawatan rutin dikirim periodik melalui Service Worker PWA + tombol uji pengingat manual di Pengaturan.
- **Laporan Resmi A4 Portrait & Kirim Langsung ke Email / WhatsApp via Apps Script v2.2**:
  - 6 mode laporan (**Per Ruangan**, **Cetak Rekap Per Ruangan**, **Per Kategori**, **Per Tanggal**, **Semua Aset**, **Perawatan Rutin**) lengkap dengan kop sekolah, pemilih kolom A4 Portrait, baris **TOTAL**, dan blok tanda tangan 3 pejabat.
  - **Kolom Nama Barang & Merek / Tipe Terpisah**, pilihan **Cetak Normal vs Buat 1 Lembar (Siap Bingkai & Pajang)**, serta **Visibilitas Harga Kondisional** (nominal harga disembunyikan bila kolom harga tidak dicentang).
  - **Kirim Laporan via Email atau WhatsApp (Opsi `wa.me` Tanpa Token atau Gateway Langsung)**: langsung dari menu **Laporan** (**Kirim Email**, **Kirim WhatsApp**), pengguna dapat memasukkan email atau nomor WhatsApp tujuan (`08...` maupun `+628...` otomatis dinormalisasi ke `628...`). Email mengirim lampiran **PDF A4** lewat `MailApp`. Untuk **WhatsApp**, tersedia pilihan **Pakai `wa.me` (Tanpa Token)** bagi yang belum memiliki token gateway (berjalan baik dengan maupun tanpa Apps Script) serta **Langsung Tanpa Buka WA (Fonnte / Wablas)** dengan menyimpan Token Gateway secara lokal di perangkat. Begitu notifikasi berhasil muncul, modal kirim otomatis tertutup.
- **Pengguna, Cek Password, Nomor WhatsApp (Angka 0 Terjaga) & RBAC**:
  - Input **Nomor WhatsApp** tersedia di menu **Pengguna & Role**, **Profil Pengguna** (lengkap dengan tautan **Buka Chat WA**), dan formulir **Daftar Akun / Admin Awal** pada halaman Login, dengan pemformatan Teks (`@`) di Google Sheets & Excel agar **angka `0` di depan (`0812...`) tetap terjaga**.
  - Formulir **Tambah Pengguna Baru** maupun **Reset Password** dilengkapi fitur **Cek Penulisan Password** (Konfirmasi Kata Sandi, ikon tampil/sembunyi, dan indikator kecocokan real-time).
  - Admin dapat mengedit akun terdaftar (nama lengkap, email, nomor WhatsApp, role, status). Hak **Reset Password pengguna lain** dibatasi eksklusif hanya untuk role **Admin** dan **Wakil Kepala Sekolah (WKS)**.

---

## Hak Akses Role Pengguna

| Role | Hak Akses & Sinkronisasi |
| --- | --- |
| **Admin** | Akses penuh seluruh menu, tambah/edit/hapus akun + nomor WhatsApp, **reset password pengguna lain**, pengaturan umum, kelola database & Apps Script, pejabat TTD, backup/restore (`.json`/`.xlsx`), laporan + kirim Email/WA, dan auto-save ke Spreadsheet. |
| **Wakil Kepala Sekolah (WKS)** | Input/kelola aset & ruangan, laporan + kirim Email/WA, pengaturan, kelola database, pejabat TTD, backup/restore, **reset password pengguna lain**, dan auto-save ke Spreadsheet. |
| **Petugas Sarpras** | Input/perbarui aset (termasuk Input Cepat & Aset Lama), ruangan, cetak QR & kartu servis, catat perawatan, buat laporan + kirim Email/WA, dan auto-save ke Spreadsheet. *(Hanya dapat mengganti password miliknya sendiri.)* |
| **Kepala Sekolah** | Melihat ringkasan Beranda eksekutif dan melihat/mengunduh/mengirim Laporan (*read-only*). *(Hanya dapat mengganti password miliknya sendiri.)* |

---

## Skema Database Google Spreadsheet, Excel & Google AppSheet (5 Tab)

Gunakan tombol **Unduh File Excel Database** atau **Unduh Template 5-Tab** (`MAS.T3R`) dari menu **Pengaturan → Kelola Database**, lalu simpan sebagai Google Spreadsheet **`MAS.T3R`** dan hubungkan ke **Google AppSheet** sebagai Data Source:

1. **`Ruangan`** *(9 Kolom)*: `ID` *(Key)*, `Kode Ruangan`, `Nama Ruangan` *(Label)*, `Kategori`, `Lantai`, `Penanggung Jawab (PIC)`, `Keterangan`, `Dibuat`, `Diperbarui`
2. **`Aset`** *(21 Kolom)*: `ID` *(Key)*, `Kode Aset`, `Nama Aset` *(Label)*, `ID Ruangan`, `Nama Ruangan`, `Kategori`, `Merek / Tipe`, `Jumlah`, `Satuan`, `Kondisi`, `Tanggal Perolehan`, `Harga Satuan`, `Total Nilai`, `Interval Servis (Hari)`, `Servis Terakhir`, `Servis Berikutnya`, `Catatan`, `Drive Photo ID`, `Foto Lokal (Base64)`, `Diperbarui`, `Aset Lama` (`Ya`/`Tidak`)
3. **`Riwayat_Perawatan`** *(9 Kolom)*: `ID` *(Key)*, `ID Aset`, `Tanggal`, `Jenis`, `Teknisi`, `Biaya`, `Kondisi Hasil`, `Catatan`, `Dibuat`
4. **`Pengaturan`** *(2 Kolom)*: `Kunci` *(Key)*, `Nilai`
5. **`Pengguna`** *(9 Kolom)*: `UID` *(Key)*, `Email`, `Nama Lengkap` *(Label)*, `Nomor WhatsApp` *(format Teks `@` menjaga angka `0` di depan)*, `Role`, `Status`, `Password_Hash`, `Dibuat`, `Diperbarui`

### Script Google Apps Script (`Code.gs` v2.2) untuk Sync Aplikasi MAS.T3R, AppSheet & Kirim Laporan

Tempelkan kode terbaru pada Google Spreadsheet (**Ekstensi → Apps Script**), simpan, lalu **Terapkan → Deployment baru → Aplikasi web** (*Jalankan sebagai: Saya*, *Akses: Siapa saja*). Jika memakai Google AppSheet, tambahkan juga pemicu (*Trigger*) **On change** untuk fungsi `onSpreadsheetChangeForAppSheet`:

- Sumber kode lengkap & terbaru (`v2.2`) tersedia langsung di dalam aplikasi (di menu **Pengaturan → Kelola Database**) dan didefinisikan di `src/lib/appsScriptTemplate.ts`.
- Endpoint `doGet` mendukung `?action=ping` untuk cek koneksi dan `?action=pull` untuk menarik seluruh 5 tab (`Ruangan`, `Aset` 21 kolom, `Riwayat_Perawatan`, `Pengaturan`, `Pengguna` 9 kolom termasuk `Nomor WhatsApp` dengan pemulihan angka `0` di depan).
- Endpoint `doPost` mendukung:
  - Simpan penuh seluruh 5 tab secara atomik dengan format Teks (`@`) pada kolom `Nomor WhatsApp` agar angka `0` di depan tetap tersimpan utuh, sekaligus menjaga penamaan spreadsheet menjadi **`MAS.T3R`**.
  - `action: 'sendReportEmail'`: mengirim laporan PDF A4 resmi + ringkasan HTML melalui `MailApp.sendEmail` dengan `replyTo` email pengguna pengirim.
  - `action: 'sendReportWhatsApp'`: menormalisasi nomor tujuan ke format `62...`, menyimpan lampiran PDF ke folder Drive `'MAS.T3R - Laporan Terkirim'`, mengembalikan status transparan `gatewayConfigured` + tautan `wa.me/62...` untuk diluncurkan langsung oleh aplikasi, atau mengirim langsung melalui `WA_GATEWAY_URL` di Script Properties.
- Fungsi `onSpreadsheetChangeForAppSheet(e)` otomatis mengisi kolom `ID`/`UID`, memformat kolom `Nomor WhatsApp` sebagai teks (`@`), nilai default (`Aset Lama = Tidak`), dan timestamp ISO apabila ada baris baru yang ditambahkan dari antarmuka **Google AppSheet** maupun edit langsung di Spreadsheet.

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Database & Auth Sync**: Google Spreadsheet **MAS.T3R** 5-Tab, Google AppSheet, Google Apps Script Web App v2.2 (`doGet` / `doPost` JSON + `MailApp` / Drive PDF)
- **Offline Cache & Push**: IndexedDB (`idb`), PWA Service Worker (`vite-plugin-pwa`)
- **Dokumen, Excel & QR**: `jspdf`, `jspdf-autotable`, `exceljs`, `xlsx`, `qrcode`, `jsqr`
- **Mobile**: Capacitor Android (`@capacitor/android`, `@capacitor/local-notifications`)

---

## Menjalankan Proyek Secara Lokal

1. **Instal dependensi**:
   ```bash
   npm install
   ```
2. **Jalankan server pengembangan** (port `3000`):
   ```bash
   npm run dev
   ```
3. **Cek TypeScript & build produksi**:
   ```bash
   npm run lint
   npm run build
   ```
4. **Sinkronisasi build ke proyek Android Capacitor**:
   ```bash
   npm run android:sync
   ```

---

## Pembuat

Dikembangkan oleh **Antonius Seno Pratomo, S.Kom.** · **MAS.T3R** (Versi 1.0 · Tahun 2026).

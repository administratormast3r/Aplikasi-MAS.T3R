# Panduan Penulisan Paper / Artikel Ilmiah Pengenalan Aplikasi MAS.T3R

Dokumen ini disusun sebagai kerangka panduan penulisan artikel ilmiah, makalah konferensi, atau laporan inovasi teknologi pendidikan untuk memperkenalkan aplikasi **MAS.T3R (*Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.*)** dengan tagline *"Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil."*

---

## 1. Informasi Identitas Aplikasi (Acuan Penulisan)

| Atribut | Nilai Acuan |
| --- | --- |
| **Nama Aplikasi** | **MAS.T3R** |
| **Kepanjangan** | *Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.* |
| **Tagline** | *"Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil."* |
| **Pengembang** | Antonius Seno Pratomo, S.Kom |
| **Platform** | Progressive Web App (Web Desktop & Mobile Browser) + Android (Capacitor) |
| **Arsitektur Data** | Offline-First IndexedDB + Sinkronisasi Google Spreadsheet 5-Tab & Google AppSheet (Apps Script Web App) |
| **Fitur Kunci** | Pelacakan Aset & Ruangan (PIC), Interval Servis Preventif 30–1095 Hari (s.d. 3 Tahun), Kartu Monitoring Servis Gantung (PDF + QR), Label Stiker Tom & Jerry No. 121, Impor Excel Validasi Anti-Duplikat, RBAC 4 Peran, Laporan A4 Normal & Mode 1 Lembar Bingkai |

---

## 2. Rekomendasi Pilihan Judul Paper

Pilih atau modifikasi salah satu judul sesuai fokus jurnal/konferensi tujuan (Sistem Informasi, Teknologi Pendidikan, atau Rekayasa Perangkat Lunak):

1. **Rancang Bangun MAS.T3R: Aplikasi Manajemen Aset Sekolah Berbasis Progressive Web App dengan Sinkronisasi Google Spreadsheet dan AppSheet** *(Fokus Rekayasa Perangkat Lunak & Integrasi Cloud Low-Code)*
2. **Optimalisasi Pendataan dan Pemeliharaan Sarana Prasarana Sekolah Menggunakan Sistem Inventaris Terpadu MAS.T3R** *(Fokus Manajemen Pendidikan & Sarpras)*
3. **Implementasi QR Code Asset Tagging dan Penjadwalan Perawatan Preventif Jangka Panjang pada Aplikasi Inventaris Sekolah MAS.T3R** *(Fokus Otomasi QR & Maintenance Tracking)*
4. **Pengembangan Sistem Informasi Aset Sekolah Offline-First Menggunakan IndexedDB dan Google Apps Script pada MAS.T3R** *(Fokus Arsitektur Offline-First & Efisiensi Biaya Sekolah)*

---

## 3. Struktur Lengkap & Panduan Isi Setiap Bab

### A. Judul, Penulis & Afiliasi
- Cantumkan nama penulis utama, rekan kolaborator (mis. Kepala Sekolah / Wakasek Sarpras bila penelitian tindakan sekolah), nama institusi/sekolah, dan email korespondensi.

### B. Abstrak (150–250 Kata) & Kata Kunci
Susun abstrak dalam satu paragraf terstruktur menggunakan pola **IMRAD** (*Introduction, Method, Results, and Discussion*):
1. **Latar Belakang**: Pengelolaan sarana prasarana sekolah sering terkendala pencatatan spreadsheet manual yang terpisah, sulitnya memantau jadwal servis rutin peralatan (AC, proyektor, laboratorium), serta kebutuhan pelaporan resmi dan pelabelan fisik ruangan yang konsisten.
2. **Tujuan & Solusi**: Memperkenalkan **MAS.T3R**, aplikasi manajemen aset sekolah berbasis PWA dan Android yang mengutamakan pendataan terpadu hingga level detail ruangan, kondisi, nilai perolehan (termasuk Aset Lama), serta jadwal perawatan preventif hingga 3 tahun.
3. **Metode**: Dikembangkan dengan pendekatan *Rapid Application Development* (RAD) atau *Agile Prototyping* berbasis React, TypeScript, penyimpanan lokal IndexedDB, serta endpoint sinkronisasi dua arah Google Apps Script ke Google Spreadsheet 5-Tab yang kompatibel dengan Google AppSheet.
4. **Hasil**: Sistem berhasil menyederhanakan pencatatan inventaris per ruangan, menghasilkan stiker QR Tom & Jerry No. 121, mencetak Kartu Monitoring Servis fisik beserta jadwal rutin, menghasilkan laporan resmi A4 (mode Normal maupun 1 Lembar siap bingkai), serta beroperasi responsif di desktop maupun ponsel.
5. **Kata Kunci**: *Manajemen Aset Sekolah, Sarana Prasarana, Progressive Web App, Google Spreadsheet, AppSheet, QR Code, Perawatan Preventif.*

*(Sertakan versi Bahasa Inggris / `Abstract` apabila jurnal mewajibkan dwibahasa.)*

---

### Bab 1. Pendahuluan
Tulis 3–4 sub-poin utama berikut:
1. **Latar Belakang Masalah**:
   - Pencatatan manual di buku induk atau spreadsheet terpisah kerap menyebabkan duplikasi kode barang, ketidaksesuaian jumlah antar ruangan, serta hilangnya riwayat perbaikan unit seperti AC atau komputer.
   - Banyak aset lama sekolah tidak lagi memiliki harga beli historis, namun tetap harus terdata jumlah fisik dan kelayakannya secara rinci.
   - Kebutuhan praktis di ruang kelas membutuhkan daftar inventaris pajangan tepat **1 lembar berbingkai** dan kartu servis gantung pada mesin/peralatan.
2. **Rumusan Masalah**:
   - Bagaimana merancang sistem manajemen aset sekolah yang dapat diakses secara luring maupun daring tanpa biaya sewa server database berbayar?
   - Bagaimana mengintegrasikan penjadwalan perawatan rutin jangka pendek hingga jangka panjang (3 tahun) dengan pelacakan QR Code fisik dan pelaporan resmi sekolah?
3. **Tujuan & Kontribusi**:
   - Menghadirkan aplikasi **MAS.T3R** yang ringan, berbiaya operasional nol rupiah (memanfaatkan Google Workspace/Spreadsheet sekolah), serta menjembatani antarmuka web/Android modern dengan fleksibilitas ekosistem Google AppSheet.
4. **Batasan Masalah**:
   - Lingkup aset meliputi barang bergerak dan perlengkapan ruangan sekolah, kontrol akses 4 peran (Admin, Wakil Kepala Sekolah/WKS, Petugas Sarpras, Kepala Sekolah), serta format pelaporan mengacu pada standar cetak A4 Portrait dan label stiker Tom & Jerry No. 121.

---

### Bab 2. Tinjauan Pustaka & Landasan Teori
Rangkum konsep kunci beserta poin yang dapat dihubungkan ke fitur nyata aplikasi:
1. **Manajemen Aset & Sarana Prasarana Pendidikan**: siklus hidup aset sekolah (perolehan/aset lama, distribusi ruangan & PIC, pemantauan kondisi, perawatan preventif/korektif, hingga pelaporan nilai).
2. **Arsitektur *Offline-First* & Progressive Web App (PWA)**: penggunaan `IndexedDB` sebagai basis data klien persisten yang responsif dan *Service Worker* untuk penjadwalan notifikasi pengingat perawatan (*local/push reminders*).
3. **Cloud No-Code/Low-Code (Google Spreadsheet & AppSheet)**: pemanfaatan Google Apps Script (`doGet`/`doPost` + trigger `onChange`) sebagai lapisan API JSON ringan tanpa server backend khusus, serta struktur skema relasional berbasis `ID` (*Key Column*) untuk interoperabilitas dengan AppSheet.
4. **QR Code Tagging & Kartu Monitoring Fisik**: identifikasi cepat aset/ruangan lewat kamera dan penyatuan data digital dengan catatan teknisi lapangan pada Kartu Servis gantung.

---

### Bab 3. Metodologi & Perancangan Sistem
Jelaskan metode pengembangan sistem (misalnya *Waterfall* atau *Prototype/RAD*) lalu sertakan diagram-diagram berikut di paper Anda:

1. **Diagram Arsitektur Sistem & Sinkronisasi**:
   - Klien (Browser Desktop / Browser HP / Capacitor Android) ⇄ `IndexedDB` lokal ⇄ Auto-Sync bebas diatur (Menit / Jam hingga 7 hari, atau Manual 0) / Manual Push & Pull ⇄ Google Apps Script Web App (`Code.gs` v2.2) ⇄ Google Spreadsheet **MAS.T3R** 5-Tab ⇄ Google AppSheet + Pengiriman Laporan PDF via Email (`MailApp`) & WhatsApp (`wa.me/62...` / Drive PDF / Gateway).
2. **Skema Basis Data 5-Tab (Entity-Relationship)**:
   - `Ruangan` (1, 9 atribut) ──< `Aset` (N, 21 atribut termasuk `Foto Lokal (Base64)` & `Aset Lama`) ──< `Riwayat_Perawatan` (N, 9 atribut)
   - `Pengaturan` (Key-Value konfigurasi aplikasi, prefix kode, interval auto-sync fleksibel, pejabat penandatangan)
   - `Pengguna` (9 atribut: `UID`, `Email`, `Nama Lengkap`, `Nomor WhatsApp` berformat Teks `@`, `Role`, `Status`, `Password_Hash`, `Dibuat`, `Diperbarui`)
3. **Matriks Hak Akses Pengguna (RBAC)**:
   - **Admin**: penuh seluruh menu, kelola & edit akun (termasuk Nomor WhatsApp), reset password pengguna lain.
   - **Wakil Kepala Sekolah (WKS)**: kelola aset, ruangan, laporan + kirim Email/WA, pengaturan, Kelola Database, pejabat TTD, serta reset password pengguna lain.
   - **Petugas Sarpras**: input/ubah aset & ruangan, input cepat, cetak label/kartu servis, catat perawatan, buat laporan + kirim Email/WA (hanya reset password pribadi).
   - **Kepala Sekolah**: pemantauan dashboard eksekutif & unduh/kirim laporan (*read-only*, hanya reset password pribadi).

---

### Bab 4. Implementasi & Fitur Unggulan MAS.T3R
Kelompokkan pembahasan implementasi mengikuti filosofi akronim **MAS.T3R** agar paper memiliki alur narasi yang kuat dan mudah diingat reviewer:

1. **Terdata (Pendataan Terstruktur & Anti-Duplikat)**:
   - Input Aset Lengkap & *Input Cepat per Ruang* untuk input massal cepat.
   - Dukungan *Barang Lama / Aset Lama* (nilai perolehan tidak memaksa input harga beli baru namun unit tetap terhitung pada *Total Semua Aset di Semua Ruangan*).
   - Impor Excel (`.xlsx`) dilengkapi sheet `Referensi_Input` (*Data Validation Dropdown List*) dan mekanisme deduplikasi otomatis saat unggah ulang, serta unduh/template Database Excel 5-Tab **MAS.T3R** terpusat di menu *Kelola Database*.
   - Sinkronisasi nomor urut kode otomatis menyesuaikan nomor tertinggi di daftar — baik saat bertambah maupun **otomatis menyesuaikan turun saat aset/ruangan dihapus** — serta fitur Salin Aset/Ruangan yang melanjutkan nomor urut terakhir.
2. **Terpantau (Dashboard Eksekutif, Navigasi Responsif & QR Tagging)**:
   - Sidebar & header responsif dengan pembungkusan teks adaptif (`whitespace-normal break-words`), tombol **Pengaturan** dropdown di bilah atas sebelah ikon Pengguna, serta logo permanen **MAS.T3R** bersih di atas tab Login/Daftar Akun (dilengkapi cek penulisan password).
   - *Kartu Informasi Sinkronisasi Global* di atas menu utama, hasil **Cek Koneksi** langsung di bawah tombol, serta grafik kondisi aset dan kartu *Sebaran Nilai & Jumlah Aset* (dikelompokkan per Kategori maupun per Ruangan berdasarkan Nilai Rupiah maupun Jumlah Unit).
   - Pemindai QR kamera/gambar dan pencetakan stiker massal Tom & Jerry No. 121 (pemilihan slot awal 1–10 agar hemat stiker) maupun A4.
   - Desain adaptif **Web Desktop vs Daftar HP**: tabel penuh anti-terpotong di desktop berubah otomatis menjadi daftar vertikal bersih dan mudah dibaca di ponsel.
3. **Terawat (Penjadwalan Preventif hingga 3 Tahun & Kartu Servis)**:
   - Interval perawatan rutin fleksibel mulai **30 hari** hingga **3 Tahun (1095 hari)**.
   - Klasifikasi otomatis status servis (*Overdue*, *Due Soon*, *Aman*) serta pengingat notifikasi PWA Service Worker / Capacitor.
   - Pencetakan **Kartu Monitoring Perbaikan / Servis** (PDF A4 lengkap dengan lubang gantung, QR code aset, jadwal rutin terintegrasi, dan tabel riwayat manual teknisi lapangan).
4. **Rinci (Pelaporan Resmi A4, Kirim Email/WhatsApp & Keamanan Konfigurasi)**:
   - 6 mode laporan dengan kolom **Nama Barang** dan **Merek / Tipe** terpisah serta penyembunyian nominal harga secara kondisional apabila kolom harga tidak dipilih.
   - Pilihan format cetak **Normal (Multi-Halaman)** dan **Buat 1 Lembar (Siap Bingkai & Pajang)** berbingkai garis ganda untuk kebutuhan pajangan inventaris ruang kelas/lab.
   - Pengiriman laporan langsung dari menu **Laporan** melalui **Email** (lampiran PDF A4 via `MailApp` Apps Script) maupun **WhatsApp** (normalisasi `0`/`+62` ke `62...`, tautan PDF Drive + `wa.me` / Gateway opsional, dan penutupan modal kirim otomatis saat sukses) dengan identitas pengirim dari Email dan Nomor WhatsApp pengguna aktif.
   - Halaman khusus **Pejabat & TTD Laporan** (TTD basah, gambar tanda tangan, atau QR verifikasi), interval auto-kirim bebas di **Kelola Database**, serta fitur Backup/Restore lokal berformat `.json` (dan restore dari `.xlsx` 5-Tab).

---

### Bab 5. Rancangan Pengujian & Evaluasi
Untuk memperkuat validitas ilmiah paper, lakukan evaluasi berikut sebelum publikasi:

1. **Pengujian Fungsional (*Black-Box Testing*)**:
   Buat tabel skenario pengujian berisi: ID Uji, Fitur (Login & Link Sheet, Impor Excel Anti-Duplikat, Input Cepat 3 Tahun, Sinkron Push/Pull 5-Tab, Kirim Laporan Email/WhatsApp via Apps Script, Cetak Laporan 1 Lembar, RBAC Reset Password, Responsivitas Daftar HP), Input, Hasil yang Diharapkan, dan Status (*Valid/Berhasil*).
2. **Pengujian Efisiensi Operasional (Pra-Implementasi vs Pasca-Implementasi)**:
   Ukur dan bandingkan waktu yang dibutuhkan petugas sarpras untuk:
   - Mendata 1 kelas lengkap (sebelum: input manual spreadsheet vs sesudah: *Input Cepat* / Impor Excel Validasi).
   - Menyiapkan dokumen pajangan inventaris ruangan siap bingkai (sebelum: atur margin Excel manual vs sesudah: 1 klik *Buat 1 Lembar*).
   - Melacak riwayat perbaikan AC/unit (sebelum: mencari arsip nota vs sesudah: pindai QR pada Kartu Monitoring Servis).
3. **Pengujian Kebergunaan (*System Usability Scale / SUS*)**:
   Bagikan kuesioner SUS 10 pernyataan (skala Likert 1–5) kepada 5–15 responden sekolah (Admin, WKS, Petugas Sarpras, Kepala Sekolah / Wali Kelas), lalu hitung skor rata-rata SUS ($0\text{–}100$).

---

### Bab 6. Kesimpulan & Saran Pengembangan
- **Kesimpulan**: Ringkas capaian nyata MAS.T3R dalam menjawab rumusan masalah di Bab 1 (pendataan terdata, terpantau, terawat, dan rinci; berjalan optimal di Web & HP; zero-cost cloud database & pengiriman laporan Email/WhatsApp via Google Spreadsheet **MAS.T3R** / Apps Script v2.2 & AppSheet).
- **Saran Pengembangan Masa Depan**:
  - Integrasi mutasi penghapusan/hibah aset terstandar aset yayasan/pemerintah (mis. KIB/KIR).
  - Pengingat servis otomatis terjadwal (*time-driven trigger*) langsung di sisi Google Apps Script ke WhatsApp Gateway / Email.
  - Pelacakan nilai penyusutan (*depreciation*) aset tahunan secara otomatis.

---

## 4. Tips Lampiran Visual untuk Paper

- Gunakan tangkapan layar asli dari menu **Buku Panduan** atau jalankan aplikasi pada ukuran layar Desktop (`1280×800`) dan Ponsel (`390×844`) untuk memperlihatkan perbedaan **Tabel Penuh Desktop** dan **Daftar Vertikal HP** secara berdampingan (*side-by-side figure*).
- Sertakan 1 gambar hasil ekspor **PDF Mode 1 Lembar (Siap Bingkai)** dan 1 gambar **Kartu Monitoring Perbaikan / Servis** sebagai bukti keluaran dokumen fisik siap pakai di sekolah.

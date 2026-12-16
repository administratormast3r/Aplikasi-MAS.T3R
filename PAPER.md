# MAS.T3R: Sistem Manajemen Aset Sekolah Berbasis Web, PWA, Android, dan Sinkronisasi Google Spreadsheet / Drive Terpadu

**Penulis:** Antonius Seno Pratomo, S.Kom.  
**Instansi:** Yayasan Tarakanita & Sekolah Mitra  
**Tahun:** 2026  

---

## Abstrak
Manajemen sarana dan prasarana pendidikan memerlukan ketelitian tinggi, keterpaduan data, serta fleksibilitas akses lintas perangkat (Desktop, PWA, dan Android). **MAS.T3R** (*Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci*) hadir sebagai solusi komprehensif yang memadukan antarmuka modern bernuansa Biru Tarakanita dengan arsitektur penyimpanan hibrida (penyimpanan lokal IndexedDB v3 dan sinkronisasi real-time ke Google Spreadsheet & Google Drive `Foto_Aset`). Paper ini membahas rancangan sistem, skema database multi-tab (`6 Tab Inti` + tab rekap otomatis), arsitektur Google Apps Script v3.5, integrasi foto Google Drive terpadu, mekanisme kontrol akses peran (RBAC 4 peran), serta hasil pengujian fungsional end-to-end.

---

## 1. Pendahuluan
Pengelolaan aset sekolah sering kali menghadapi kendala seperti inkonsistensi pencatatan kondisi barang, keterlambatan jadwal pemeliharaan berkala, kesulitan pelacakan foto fisik, serta minimnya integrasi laporan resmi yang siap cetak dan siap bingkai. MAS.T3R dikembangkan untuk menjawab tantangan tersebut dengan prinsip:
1. **Terdata**: Setiap unit aset dan ruangan tercatat dengan kode aset otomatis maupun `Kode Yayasan` opsional yang dapat diisi manual, kategori, lantai, penanggung jawab (PIC), harga perolehan, opsi barang lama (`Rp 0`), foto fisik berbatas maksimal 5 MB dengan kompresi otomatis, hingga interval servis hingga 3 tahun (1095 hari).
2. **Terpantau**: Dashboard eksekutif interaktif multi-warna dengan banner atas ringkas (*minimized by default* beserta tombol perluas/lipat) dan grafik yang dapat diminimize per kartu maupun serentak langsung menyorot 4 kartu KPI, kondisi kesehatan aset, grafik donat, ringkasan per ruangan, dan daftar jadwal servis lengkap dengan filter mendesak (*overdue* / *due-soon*) dan aman.
3. **Terawat**: Fitur pencatatan servis cepat (*Quick Maintenance*), cetak kartu gantung monitoring servis (incl. `Kode Yayasan`), form Checklist Kebersihan Ruangan A4 siap bingkai (diisi manual setiap hari), serta pengingat rutin melalui Service Worker PWA dan Capacitor Local Notifications.
4. **Rinci**: 11 mode laporan resmi A4 Portrait (termasuk Rekap Kategori & Stock Opname Audit, Pratinjau PDF, kolom opsional `Kode Yayasan`, & mode 1 lembar siap bingkai), ekspor Excel `.xlsx` bergaya resmi via ExcelJS, ekspor & impor Excel satu format (`Referensi_Input` + Data Validation dropdown & *round-trip* Laporan/Aset), pencetakan massal barcode stiker Tom & Jerry No. 121 (opsional + `Kode Yayasan`), serta sinkronisasi foto Google Drive secara transparan.

---

## 2. Arsitektur Sistem & Sinkronisasi Google Apps Script v3.5
Sistem menggunakan pola arsitektur *Client-Serverless* plus server lokal Express (port default `8520` & subpath `/mast3r/`) di mana antarmuka React 19 berjalan secara responsif di klien (browser/PWA/Android) dan terhubung ke layanan cloud **Google Apps Script Web App (v3.5)** serta **Google Spreadsheet & Google Drive**:

```
[ Klien React / PWA / Android ] <---> [ REST API / Google Apps Script v3.5 ]
                                            |
         +----------------------------------+----------------------------------+
         |                                  |                                  |
         v                                  v                                  v
[ 6 Tab Inti Spreadsheet ]         [ Google Drive: Foto_Aset ]         [ Tab Rekap & Laporan ]
(Ruangan, Aset, Riwayat, Log)      (Penyimpanan & Sinkron Foto)        (Rekap_Nama_Aset, Jadwal, Rekap_Laporan)
```

- **Sinkronisasi Foto Terpadu**: Foto yang diunggah pengguna dikirim otomatis ke folder Google Drive **`MAS.T3R - Database Sekolah / Foto_Aset`** dan direkam ID serta URL-nya ke dalam tab `Aset`. Tombol *Tarik dari Spreadsheet* mengunduh kembali foto tersebut ke perangkat lokal sehingga pratinjau offline tetap terjaga.
- **Interval Auto-Kirim Fleksibel**: Pengguna dapat mengatur pengiriman otomatis setiap beberapa menit/jam atau beralih ke mode manual.

---

## 3. Tangkapan Layar Aplikasi
Berikut adalah dokumentasi tangkapan layar dari sistem MAS.T3R yang diambil selama pengujian fungsional end-to-end:

### 3.1 Halaman Masuk & Pendaftaran Admin Awal
![Halaman Login & Admin Awal](docs/screenshots/01-login.png)
*Gambar 1: Antarmuka login aman dengan logo permanen MAS.T3R, pilihan akun Admin Awal, serta validasi nomor WhatsApp & konfirmasi password.*

### 3.2 Dashboard Eksekutif (Mode Terang)
![Dashboard Light Mode](docs/screenshots/02-dashboard-light.png)
*Gambar 2: Dashboard eksekutif dalam Mode Terang menampilkan banner Tarakanita Blue, kartu KPI utama, status kesehatan aset, dan tabel jadwal servis terpadu.*

### 3.3 Dashboard Eksekutif (Mode Gelap)
![Dashboard Dark Mode](docs/screenshots/03-dashboard-dark.png)
*Gambar 3: Tampilan Dashboard dalam Mode Gelap berkontras tinggi untuk kenyamanan operasional di ruangan minim cahaya.*

### 3.4 Manajemen Lokasi & Ruangan
![Manajemen Lokasi](docs/screenshots/05-lokasi.png)
*Gambar 4: Modul Manajemen Lokasi & Ruangan lengkap dengan informasi PIC, jumlah unit, estimasi nilai, tombol Edit Massal, Cetak Barcode T&J 121, Form Checklist Kebersihan A4, dan Impor Excel.*

---

## 4. Kesimpulan
MAS.T3R berhasil diimplementasikan sebagai platform manajemen aset sekolah yang andal, responsif, dan terintegrasi penuh dengan ekosistem Google Spreadsheet dan Google Drive. Dukungan multi-color navigation menus, laporan siap bingkai, serta sinkronisasi foto otomatis memberikan kemudahan operasional bagi satuan pendidikan dalam mewujudkan tata kelola sarana prasarana yang transparan dan akuntabel.

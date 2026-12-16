import {
  ActivityLog,
  AppSettings,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
} from '../types/inventory';
import {
  buildSpreadsheetRows,
  buildSpreadsheetSummaryTabs,
  parseTableData,
} from './googleSheetsSimple';
import { normalizeLegacyBrandTitle, normalizeWhatsAppInternational } from './utils';

export const APPS_SCRIPT_CODE_GS = `// =========================================================================
// MAS.T3R - Google Apps Script Web App v3.5
// (Database 6-Tab incl. Log_Aktivitas + Rekap_Nama_Aset + Jadwal_Servis,
//  AppSheet Multi-Role RBAC, Email/WA Laporan, & Sync Foto Google Drive)
//
// Pembaruan v3.5:
// - Dukungan penuh kolom "Kode Yayasan" opsional di tab Aset (kolom W / col 23), Jadwal_Servis, label QR, & ekspor/impor
// - Sinkronisasi real-time penuh langsung setelah perubahan & pembersihan Log_Aktivitas
// - Dukungan 11 mode laporan (termasuk Rekap Kategori, Stock Opname Audit, & Rekap_Laporan)
// - Ekspor & Impor Excel satu format (Referensi_Input + Data Validation & round-trip Laporan/Aset)
// - Endpoint ping/health untuk pemantauan status Database Online/Offline tiap 1 menit
// - Kompatibel penuh dengan server lokal port 8520 lintas perangkat, layar kunci animasi sync, & Tema Gelap
// =========================================================================
// Akses Aplikasi Web MAS.T3R:
// - Publik / Subpath Domain : http://tarakanita.ddns.net/mast3r/
// - Server Lokal Bawaan     : http://localhost:8520 (atau http://localhost:8520/mast3r/)
//
// Role Pengguna (RBAC) yang Didukung Penuh (Tab "Pengguna"):
// - admin           : Admin (akses penuh seluruh menu, user & database)
// - wakasek_sarpras : Wakil Kepala Sekolah / WKS (aset, lokasi, laporan, pengaturan, reset pass)
// - petugas_sarpras : Petugas Sarpras (input aset/ruangan, servis, QR, laporan & sync foto Drive)
// - kepala_sekolah  : Kepala Sekolah (Beranda eksekutif, laporan PDF/Email/WA, Buku Panduan)
// - pending         : Akun baru menunggu persetujuan Admin
//
// Tata Cara Memasang:
// 1. Buka Google Spreadsheet sekolah Anda -> klik menu Ekstensi -> Apps Script
// 2. Hapus kode bawaan, tempel seluruh script ini, lalu Simpan (Ctrl+S)
// 3. Klik Terapkan -> Deployment baru -> Jenis: Aplikasi web
//    (Jika memperbarui script lama: Kelola deployment -> Edit -> Versi baru -> Terapkan)
// 4. "Jalankan sebagai": Saya | "Yang memiliki akses": Siapa saja (Anyone)
// 5. Klik Terapkan, izinkan akses (Spreadsheet, MailApp, Drive), lalu salin URL Web App (.../exec)
//
// Integrasi Opsional Google AppSheet:
// - Di Apps Script, buka Pemicu (Triggers) -> Tambah Pemicu ->
//   Fungsi: onSpreadsheetChangeForAppSheet | Jenis peristiwa: Pada perubahan (On change)
//
// Integrasi Opsional WhatsApp Gateway Otomatis:
// - Di Apps Script, buka Setelan Proyek -> Properti Skrip, tambahkan:
//   WA_GATEWAY_URL   = URL endpoint gateway HTTPS (misal Fonnte/Wablas/webhook sendiri)
//   WA_GATEWAY_TOKEN = Token Authorization gateway (jika diperlukan)
// - Jika tidak diisi, aplikasi tetap menyiapkan tautan WhatsApp resmi & opsional link PDF Drive.
// =========================================================================

const SCRIPT_VERSION = '3.5';
const TAB_ROOMS = 'Ruangan';
const TAB_ITEMS = 'Aset';
const TAB_LOGS = 'Riwayat_Perawatan';
const TAB_SETTINGS = 'Pengaturan';
const TAB_USERS = 'Pengguna';
const TAB_ACTIVITIES = 'Log_Aktivitas';
const TAB_ITEM_SUMMARY = 'Rekap_Nama_Aset';
const TAB_SERVICE_SCHEDULE = 'Jadwal_Servis';
const REPORT_DRIVE_FOLDER = 'MAS.T3R - Laporan Terkirim';
const DATABASE_DRIVE_FOLDER = 'MAS.T3R - Database Sekolah';
const ASSETS_PHOTO_FOLDER = 'Foto_Aset';
const MAX_CELL_CHARS = 250000;

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function extractSheetId_(raw) {
  var s = raw ? String(raw).trim() : '';
  if (!s) return '';
  var match = s.match(/\\/spreadsheets\\/d\\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return s;
}

function openTargetSpreadsheet_(requestedId) {
  var active = null;
  try {
    active = SpreadsheetApp.getActiveSpreadsheet();
  } catch (err) {
    active = null;
  }

  var cleanId = extractSheetId_(requestedId);
  if (cleanId && (!active || active.getId() !== cleanId)) {
    try {
      return SpreadsheetApp.openById(cleanId);
    } catch (err2) {
      throw new Error(
        'Tidak dapat membuka Spreadsheet ID "' + cleanId + '". Pastikan script dibuat dari Ekstensi -> Apps Script di Spreadsheet tersebut atau akun memiliki akses edit.'
      );
    }
  }

  if (!active) {
    throw new Error(
      'Spreadsheet aktif tidak ditemukan. Pasang script melalui menu Ekstensi -> Apps Script di Google Spreadsheet Anda.'
    );
  }
  return active;
}

function findSheetByNames_(ss, candidates) {
  var sheets = ss.getSheets();
  for (var c = 0; c < candidates.length; c++) {
    var exact = ss.getSheetByName(candidates[c]);
    if (exact) return exact;
  }
  for (var c2 = 0; c2 < candidates.length; c2++) {
    var targetLower = String(candidates[c2] || '').replace(/\\u00A0/g, ' ').trim().toLowerCase();
    for (var i = 0; i < sheets.length; i++) {
      var sheetLower = String(sheets[i].getName() || '').replace(/\\u00A0/g, ' ').trim().toLowerCase();
      if (sheetLower === targetLower) {
        return sheets[i];
      }
    }
  }
  return null;
}

function ensureSheet_(ss, name) {
  var exact = ss.getSheetByName(name);
  if (exact) {
    try {
      if (typeof exact.isSheetHidden === 'function' && exact.isSheetHidden()) {
        exact.showSheet();
      }
    } catch (showExactErr) {
      // Abaikan jika gagal menampilkan tab
    }
    return exact;
  }

  var candidates = name === TAB_USERS
    ? [TAB_USERS, 'Users', 'User', 'Daftar Pengguna', 'Daftar_Pengguna']
    : (name === TAB_ITEMS ? [TAB_ITEMS, 'Barang', 'Inventaris'] : [name]);
  var sh = findSheetByNames_(ss, candidates);
  if (sh) {
    try {
      if (sh.getName() !== name) {
        sh.setName(name);
        SpreadsheetApp.flush();
      }
    } catch (renameTabErr) {
      // Jika rename gagal, gunakan tab yang ditemukan
    }
    var verified = ss.getSheetByName(name) || sh;
    if (verified) {
      try {
        if (typeof verified.isSheetHidden === 'function' && verified.isSheetHidden()) {
          verified.showSheet();
        }
      } catch (showVerifiedErr) {
        // Abaikan
      }
      return verified;
    }
  }

  var created = ss.insertSheet(name);
  SpreadsheetApp.flush();
  return created;
}

function readRows_(ss, name) {
  var candidates = name === TAB_USERS
    ? [TAB_USERS, 'Users', 'User', 'Daftar Pengguna', 'Daftar_Pengguna']
    : (name === TAB_ITEMS ? [TAB_ITEMS, 'Barang'] : [name]);
  var sh = findSheetByNames_(ss, candidates);
  if (!sh) return [];
  var lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  if (lastRow === 0 || lastCol === 0) return [];
  return sh.getRange(1, 1, lastRow, lastCol).getDisplayValues();
}

function sanitizeCellValue_(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  var str = String(val);
  if (str.length > MAX_CELL_CHARS) {
    return str.slice(0, MAX_CELL_CHARS);
  }
  return str;
}

function preserveLeadingZeroPhone_(val) {
  var s = String(val === null || val === undefined ? '' : val).replace(/^'+/, '').trim();
  if (!s) return '';
  if (/^8\\d{7,13}$/.test(s)) {
    return '0' + s;
  }
  return s;
}

function normalizeWaPhone_(val) {
  var digits = String(val === null || val === undefined ? '' : val).replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.indexOf('00') === 0) {
    digits = digits.replace(/^0+/, '');
  }
  if (digits.indexOf('0') === 0) {
    return '62' + digits.slice(1);
  }
  if (digits.indexOf('620') === 0) {
    return '62' + digits.slice(2).replace(/^0+/, '');
  }
  if (digits.indexOf('8') === 0) {
    return '62' + digits;
  }
  return digits;
}

function writeRows_(ss, name, rows) {
  var sh = ensureSheet_(ss, name);
  try {
    var existingFilter = sh.getFilter();
    if (existingFilter) {
      existingFilter.remove();
    }
  } catch (filterErr) {
    // Abaikan jika gagal menghapus filter
  }
  try {
    if (sh.getLastRow() > 0 && sh.getLastColumn() > 0) {
      sh.getDataRange().breakApart();
    }
  } catch (mergeErr) {
    // Abaikan jika gagal memisahkan merge
  }
  try {
    if (name === TAB_USERS) {
      sh.getRange(1, 1, Math.max(sh.getMaxRows(), 1), Math.max(sh.getMaxColumns(), 1)).clearDataValidations();
    }
  } catch (valErr) {
    // Abaikan jika gagal membersihkan validasi data lama
  }
  sh.clearContents();
  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    return 0;
  }

  var maxCols = 0;
  for (var r = 0; r < rows.length; r++) {
    if (Array.isArray(rows[r]) && rows[r].length > maxCols) {
      maxCols = rows[r].length;
    }
  }
  if (maxCols === 0) return 0;

  var normalized = [];
  for (var i = 0; i < rows.length; i++) {
    var srcRow = Array.isArray(rows[i]) ? rows[i] : [];
    var outRow = [];
    for (var c = 0; c < maxCols; c++) {
      var cellVal = sanitizeCellValue_(c < srcRow.length ? srcRow[c] : '');
      if (name === TAB_USERS && i >= 1 && c === 3) {
        cellVal = preserveLeadingZeroPhone_(cellVal);
      }
      outRow.push(cellVal);
    }
    normalized.push(outRow);
  }

  // Format kolom sensitif (Nomor WhatsApp, Kode, & Tanggal) sebagai Teks Biasa ('@')
  // SEBELUM setValues agar angka 0 di depan dan format tanggal ISO tidak berubah.
  try {
    var fmtRows = Math.max(normalized.length + 100, 500);
    if (name === TAB_USERS) {
      sh.getRange(1, 1, fmtRows, maxCols).setNumberFormat('@');
    } else if (name === TAB_ROOMS && maxCols >= 2) {
      sh.getRange(2, 2, fmtRows, 1).setNumberFormat('@');
    } else if (name === TAB_ITEMS && maxCols >= 14) {
      sh.getRange(2, 2, fmtRows, 1).setNumberFormat('@');
      sh.getRange(2, 10, fmtRows, 1).setNumberFormat('@');
      sh.getRange(2, 11, fmtRows, 1).setNumberFormat('#,##0');
      sh.getRange(2, 13, fmtRows, 2).setNumberFormat('@');
      if (maxCols >= 23) {
        sh.getRange(2, 23, fmtRows, 1).setNumberFormat('@');
      }
    } else if (name === TAB_LOGS && maxCols >= 6) {
      sh.getRange(2, 3, fmtRows, 1).setNumberFormat('@');
      sh.getRange(2, 6, fmtRows, 1).setNumberFormat('#,##0');
    } else if (name === TAB_ACTIVITIES && maxCols >= 9) {
      sh.getRange(2, 1, fmtRows, 2).setNumberFormat('@');
      sh.getRange(2, 9, fmtRows, 1).setNumberFormat('@');
    } else if (name === TAB_ITEM_SUMMARY && maxCols >= 9) {
      sh.getRange(2, 3, fmtRows, 7).setNumberFormat('#,##0');
    } else if (name === TAB_SERVICE_SCHEDULE && maxCols >= 9) {
      sh.getRange(2, 1, fmtRows, 2).setNumberFormat('@');
      sh.getRange(2, 8, fmtRows, 2).setNumberFormat('@');
    } else if (name === TAB_SERVICE_SCHEDULE && maxCols >= 8) {
      sh.getRange(2, 1, fmtRows, 1).setNumberFormat('@');
      sh.getRange(2, 7, fmtRows, 2).setNumberFormat('@');
    }
  } catch (fmtTextErr) {
    // Abaikan jika gagal memformat range
  }

  sh.getRange(1, 1, normalized.length, maxCols).setValues(normalized);

  if (name === TAB_USERS) {
    SpreadsheetApp.flush();
    if (normalized.length > 1 && sh.getLastRow() < normalized.length) {
      sh.clear();
      sh.getRange(1, 1, normalized.length, maxCols).setNumberFormat('@');
      sh.getRange(1, 1, normalized.length, maxCols).setValues(normalized);
      SpreadsheetApp.flush();
    }
  }

  try {
    var headerRange = sh.getRange(1, 1, 1, maxCols);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#f1f5f9');
    sh.setFrozenRows(1);
  } catch (formatErr) {
    // Abaikan error pemformatan minor agar penyimpanan data tetap sukses
  }

  return Math.max(0, normalized.length - 1);
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function decodePdfBlob_(pdfBase64, fileName) {
  if (!pdfBase64) return null;
  var cleanBase64 = String(pdfBase64).replace(/^data:[^,]+,/, '').trim();
  if (!cleanBase64) return null;
  var pdfBytes = Utilities.base64Decode(cleanBase64);
  return Utilities.newBlob(
    pdfBytes,
    'application/pdf',
    fileName || 'Laporan_Inventaris_MAS.T3R.pdf'
  );
}

function saveReportPdfToDrive_(pdfBlob) {
  if (!pdfBlob) return '';
  try {
    var folders = DriveApp.getFoldersByName(REPORT_DRIVE_FOLDER);
    var folder = folders.hasNext()
      ? folders.next()
      : DriveApp.createFolder(REPORT_DRIVE_FOLDER);
    var file = folder.createFile(pdfBlob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getUrl();
  } catch (err) {
    // Jika izin Drive belum aktif, lanjutkan tanpa gagal
    return '';
  }
}

function getOrCreateSubFolder_(parentFolder, name) {
  var subFolders = parentFolder.getFoldersByName(name);
  if (subFolders.hasNext()) {
    return subFolders.next();
  }
  return parentFolder.createFolder(name);
}

function uploadBase64ImageToDrive_(parentFolder, fileName, base64DataUrl, existingFileId) {
  try {
    if (!base64DataUrl || String(base64DataUrl).indexOf('data:image/') !== 0) {
      return '';
    }
    var cleanBase64 = String(base64DataUrl).replace(/^data:[^,]+,/, '').trim();
    if (!cleanBase64) return '';
    var bytes = Utilities.base64Decode(cleanBase64);
    var blob = Utilities.newBlob(bytes, 'image/jpeg', fileName + '.jpg');

    if (existingFileId) {
      try {
        var existingFile = DriveApp.getFileById(existingFileId);
        existingFile.setContent(blob);
        existingFile.setName(fileName + '.jpg');
        return existingFile.getId();
      } catch (updateErr) {
        // Jika file lama tidak ditemukan, buat file baru di bawah
      }
    }

    var photoFolder = getOrCreateSubFolder_(parentFolder, ASSETS_PHOTO_FOLDER);
    var newFile = photoFolder.createFile(blob);
    newFile.setName(fileName + '.jpg');
    newFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return newFile.getId();
  } catch (err) {
    return '';
  }
}

function resolveDatabaseFolderForSpreadsheet_(ss) {
  try {
    var ssFile = DriveApp.getFileById(ss.getId());
    var parents = ssFile.getParents();
    if (parents.hasNext()) {
      return parents.next();
    }
  } catch (err) {
    // Abaikan jika gagal membaca parent folder spreadsheet
  }
  return getOrCreateSubFolder_(DriveApp.getRootFolder(), DATABASE_DRIVE_FOLDER);
}

function readDriveImagesMap_(fileIds) {
  var photos = {};
  if (!fileIds || !Array.isArray(fileIds)) return photos;
  for (var i = 0; i < fileIds.length; i++) {
    var fid = String(fileIds[i] || '').trim();
    if (!fid || photos[fid]) continue;
    try {
      var file = DriveApp.getFileById(fid);
      var blob = file.getBlob();
      var mime = String(blob.getContentType() || 'image/jpeg').trim();
      if (mime.indexOf('image/') !== 0) {
        mime = 'image/jpeg';
      }
      var bytes = blob.getBytes();
      if (bytes && bytes.length > 0 && bytes.length <= 2 * 1024 * 1024) {
        photos[fid] = 'data:' + mime + ';base64,' + Utilities.base64Encode(bytes);
      }
    } catch (readImgErr) {
      // Abaikan jika file dihapus atau akses dibatasi
    }
  }
  return photos;
}

function processAssetPhotosForDrive_(ss, itemRows, pendingPhotos) {
  var uploadedPhotos = [];
  if (!itemRows || !Array.isArray(itemRows) || itemRows.length <= 1) {
    return { rows: itemRows, uploadedPhotos: uploadedPhotos };
  }
  try {
    var dbFolder = resolveDatabaseFolderForSpreadsheet_(ss);

    var headers = itemRows[0];
    var colCode = -1;
    var colId = -1;
    var colDriveId = -1;
    var colDriveLink = -1;
    var colLocalPhoto = -1;

    for (var h = 0; h < headers.length; h++) {
      var name = String(headers[h] || '').trim().toLowerCase();
      if (name === 'kode aset' || name === 'kode barang' || name === 'kode') colCode = h;
      else if (name === 'id' || name === 'uid') colId = h;
      else if (name === 'id foto drive' || name === 'drive photo id') colDriveId = h;
      else if (name === 'link foto drive' || name === 'drive photo link') colDriveLink = h;
      else if (name === 'foto lokal (base64)' || name === 'foto lokal' || name === 'photo base64') colLocalPhoto = h;
    }

    var pendingMap = {};
    if (Array.isArray(pendingPhotos)) {
      for (var p = 0; p < pendingPhotos.length; p++) {
        var pObj = pendingPhotos[p];
        if (pObj && pObj.itemId && pObj.photoDataUrl) {
          pendingMap[String(pObj.itemId).trim()] = pObj;
        }
      }
    }

    for (var r = 1; r < itemRows.length; r++) {
      var row = itemRows[r];
      if (!row) continue;
      var assetCode = colCode !== -1 ? String(row[colCode] || '').trim() : '';
      var assetId = colId !== -1 ? String(row[colId] || '').trim() : 'item-' + r;
      var pEntry = pendingMap[assetId];
      var localPhoto = colLocalPhoto !== -1 ? String(row[colLocalPhoto] || '').trim() : '';
      if ((!localPhoto || localPhoto.indexOf('data:image/') !== 0) && pEntry && pEntry.photoDataUrl) {
        localPhoto = String(pEntry.photoDataUrl || '').trim();
      }
      if (localPhoto && localPhoto.indexOf('data:image/') === 0) {
        var fileName = (assetCode ? assetCode : 'aset') + '-' + assetId;
        var existingDriveId =
          (colDriveId !== -1 ? String(row[colDriveId] || '').trim() : '') ||
          (pEntry && pEntry.existingDriveFileId ? String(pEntry.existingDriveFileId).trim() : '');

        var driveFileId = uploadBase64ImageToDrive_(dbFolder, fileName, localPhoto, existingDriveId);
        if (driveFileId) {
          var driveFileUrl = 'https://drive.google.com/file/d/' + driveFileId + '/view';
          if (colDriveId !== -1) row[colDriveId] = driveFileId;
          if (colDriveLink !== -1) row[colDriveLink] = driveFileUrl;
          if (colLocalPhoto !== -1) row[colLocalPhoto] = '';
          uploadedPhotos.push({
            itemId: assetId,
            code: assetCode,
            driveFileId: driveFileId,
            driveFileUrl: driveFileUrl
          });
        }
      }
    }
  } catch (driveSyncErr) {
    // Jika izin Drive belum aktif, biarkan baris data tetap terkirim tanpa gagal
  }
  return { rows: itemRows, uploadedPhotos: uploadedPhotos };
}

function updateItemDrivePhotoInSheet_(ss, itemId, itemCode, driveFileId, driveFileUrl) {
  try {
    var sh = findSheetByNames_(ss, [TAB_ITEMS, 'Barang']);
    if (!sh || sh.getLastRow() < 2) return false;
    var lastRow = sh.getLastRow();
    var lastCol = sh.getLastColumn();
    var headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0] || [];
    var colId = -1;
    var colCode = -1;
    var colDriveId = -1;
    var colDriveLink = -1;
    var colLocalPhoto = -1;
    for (var h = 0; h < headers.length; h++) {
      var name = String(headers[h] || '').trim().toLowerCase();
      if (name === 'id' || name === 'uid') colId = h + 1;
      else if (name === 'kode aset' || name === 'kode barang' || name === 'kode') colCode = h + 1;
      else if (name === 'id foto drive' || name === 'drive photo id') colDriveId = h + 1;
      else if (name === 'link foto drive' || name === 'drive photo link') colDriveLink = h + 1;
      else if (name === 'foto lokal (base64)' || name === 'foto lokal' || name === 'photo base64') colLocalPhoto = h + 1;
    }
    var vals = sh.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
    for (var r = 0; r < vals.length; r++) {
      var rowId = colId !== -1 ? String(vals[r][colId - 1] || '').trim() : '';
      var rowCode = colCode !== -1 ? String(vals[r][colCode - 1] || '').trim() : '';
      if ((itemId && rowId === itemId) || (!rowId && itemCode && rowCode === itemCode)) {
        var sheetRow = r + 2;
        if (colDriveId !== -1) sh.getRange(sheetRow, colDriveId).setValue(driveFileId);
        if (colDriveLink !== -1) sh.getRange(sheetRow, colDriveLink).setValue(driveFileUrl);
        if (colLocalPhoto !== -1) sh.getRange(sheetRow, colLocalPhoto).setValue('');
        return true;
      }
    }
  } catch (err) {
    // Abaikan jika baris belum tersimpan di sheet
  }
  return false;
}

// Opsional untuk pengguna Google AppSheet: pasang Installable Trigger "On change"
// pada fungsi onSpreadsheetChangeForAppSheet(e) untuk melengkapi ID, format teks (@),
// normalisasi tanggal YYYY-MM-DD, dan nilai default otomatis di 4 tab data utama.
function normalizeSheetDateCell_(cell) {
  if (!cell) return;
  var val = cell.getValue();
  if (!val) {
    cell.setNumberFormat('@');
    return;
  }
  var isoDate = '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    isoDate = Utilities.formatDate(val, Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd');
  } else {
    var disp = String(cell.getDisplayValue() || '').trim();
    if (/^\\d{4}-\\d{2}-\\d{2}/.test(disp)) {
      isoDate = disp.slice(0, 10);
    }
  }
  cell.setNumberFormat('@');
  if (isoDate && cell.getDisplayValue() !== isoDate) {
    cell.setValue(isoDate);
  }
}

function addDaysYmd_(baseYmd, days) {
  var m = String(baseYmd || '').match(/^(\\d{4})-(\\d{2})-(\\d{2})/);
  var d = m
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    : new Date();
  d.setDate(d.getDate() + Math.max(0, Math.round(Number(days) || 0)));
  return Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd');
}

function normalizeUserRole_(raw) {
  var s = String(raw === null || raw === undefined ? '' : raw).trim().toLowerCase();
  if (!s) return 'pending';
  if (s === 'admin' || s === 'administrator') return 'admin';
  if (s === 'wakasek_sarpras' || s.indexOf('wakasek') !== -1 || s.indexOf('wakil') !== -1 || s === 'wks') {
    return 'wakasek_sarpras';
  }
  if (s === 'kepala_sekolah' || s.indexOf('kepala') !== -1 || s.indexOf('kepsek') !== -1) {
    return 'kepala_sekolah';
  }
  if (
    s === 'petugas_sarpras' ||
    s.indexOf('petugas') !== -1 ||
    s.indexOf('sarpras') !== -1 ||
    s.indexOf('staff') !== -1
  ) {
    return 'petugas_sarpras';
  }
  return 'pending';
}

function normalizeUserStatus_(raw, normalizedRole) {
  var s = String(raw === null || raw === undefined ? '' : raw).trim().toLowerCase();
  if (s === 'suspended' || s === 'nonaktif' || s === 'inactive') return 'suspended';
  if (s === 'pending' || s === 'menunggu') {
    return normalizedRole === 'pending' ? 'pending' : 'active';
  }
  if (s === 'active' || s === 'aktif') {
    return normalizedRole === 'pending' ? 'pending' : 'active';
  }
  return normalizedRole === 'pending' ? 'pending' : 'active';
}

function onSpreadsheetChangeForAppSheet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return;
    var nowIso = new Date().toISOString();
    var todayYmd = nowIso.slice(0, 10);

    // Bangun kamus lookup Ruangan (ID <-> Nama/Kode) agar ID Ruangan & Nama Ruangan sinkron
    var roomNameById = {};
    var roomIdByKey = {};
    var shRooms = ss.getSheetByName(TAB_ROOMS);
    if (shRooms && shRooms.getLastRow() >= 2) {
      var rVals = shRooms.getRange(2, 1, shRooms.getLastRow() - 1, Math.min(3, shRooms.getLastColumn())).getDisplayValues();
      for (var ri = 0; ri < rVals.length; ri++) {
        var rId = String(rVals[ri][0] || '').trim();
        var rCode = String(rVals[ri][1] || '').trim();
        var rName = String(rVals[ri][2] || '').trim();
        if (rId && rName) roomNameById[rId] = rName;
        if (rId && rName) roomIdByKey[rName.toLowerCase()] = rId;
        if (rId && rCode) roomIdByKey[rCode.toLowerCase()] = rId;
      }
    }

    var targetTabs = [
      { name: TAB_ROOMS, prefix: 'loc-', createdCol: 8, updatedCol: 9 },
      { name: TAB_ITEMS, prefix: 'itm-', createdCol: 18, updatedCol: 19, legacyCol: 21, roomNameCol: 22 },
      { name: TAB_LOGS, prefix: 'log-', createdCol: 9, updatedCol: 0 },
      { name: TAB_USERS, prefix: 'usr-', createdCol: 8, updatedCol: 9 },
      { name: TAB_ACTIVITIES, prefix: 'act-', createdCol: 2, updatedCol: 0 }
    ];
    for (var t = 0; t < targetTabs.length; t++) {
      var cfg = targetTabs[t];
      var sh = ss.getSheetByName(cfg.name);
      if (!sh || sh.getLastRow() < 2) continue;
      var lastRow = sh.getLastRow();
      var ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var r = 0; r < ids.length; r++) {
        var rowNum = r + 2;
        if (!ids[r][0]) {
          sh.getRange(rowNum, 1).setValue(cfg.prefix + Utilities.getUuid().slice(0, 8));
        }
        if (cfg.createdCol > 0 && !sh.getRange(rowNum, cfg.createdCol).getValue()) {
          sh.getRange(rowNum, cfg.createdCol).setValue(nowIso);
        }
        if (cfg.updatedCol > 0 && !sh.getRange(rowNum, cfg.updatedCol).getValue()) {
          sh.getRange(rowNum, cfg.updatedCol).setValue(nowIso);
        }

        if (cfg.name === TAB_ROOMS) {
          sh.getRange(rowNum, 2).setNumberFormat('@');
          if (!sh.getRange(rowNum, 4).getValue()) {
            sh.getRange(rowNum, 4).setValue('Ruang Kelas');
          }
          if (!sh.getRange(rowNum, 5).getValue()) {
            sh.getRange(rowNum, 5).setValue('Lantai 1');
          }
        } else if (cfg.name === TAB_ITEMS) {
          sh.getRange(rowNum, 2).setNumberFormat('@');
          if (sh.getLastColumn() >= 23) {
            sh.getRange(rowNum, 23).setNumberFormat('@');
          }
          if (!sh.getRange(rowNum, 5).getValue()) {
            sh.getRange(rowNum, 5).setValue('Lainnya');
          }
          // Sinkronkan ID Ruangan (col 6) & Nama Ruangan (col 22)
          var itemRoomId = String(sh.getRange(rowNum, 6).getDisplayValue() || '').trim();
          var itemRoomName = cfg.roomNameCol ? String(sh.getRange(rowNum, cfg.roomNameCol).getDisplayValue() || '').trim() : '';
          if (!itemRoomId && itemRoomName) {
            var resolvedId = roomIdByKey[itemRoomName.toLowerCase()];
            if (resolvedId) {
              itemRoomId = resolvedId;
              sh.getRange(rowNum, 6).setValue(resolvedId);
            }
          }
          if (itemRoomId && cfg.roomNameCol && roomNameById[itemRoomId] && itemRoomName !== roomNameById[itemRoomId]) {
            sh.getRange(rowNum, cfg.roomNameCol).setValue(roomNameById[itemRoomId]);
          }
          if (!sh.getRange(rowNum, 7).getValue()) {
            sh.getRange(rowNum, 7).setValue(1);
          }
          if (!sh.getRange(rowNum, 8).getValue()) {
            sh.getRange(rowNum, 8).setValue('Unit');
          }
          if (!sh.getRange(rowNum, 9).getValue()) {
            sh.getRange(rowNum, 9).setValue('Baik');
          }
          if (!sh.getRange(rowNum, 10).getValue()) {
            sh.getRange(rowNum, 10).setNumberFormat('@').setValue(todayYmd);
          } else {
            normalizeSheetDateCell_(sh.getRange(rowNum, 10));
          }
          var legacyFlagVal = cfg.legacyCol ? String(sh.getRange(rowNum, cfg.legacyCol).getDisplayValue() || '').trim() : '';
          if (cfg.legacyCol && !legacyFlagVal) {
            sh.getRange(rowNum, cfg.legacyCol).setValue('Tidak');
          }
          if (legacyFlagVal.toLowerCase() === 'ya') {
            sh.getRange(rowNum, 11).setValue(0);
          } else if (sh.getRange(rowNum, 11).getValue() === '') {
            sh.getRange(rowNum, 11).setValue(0);
          }
          var intervalVal = Number(sh.getRange(rowNum, 12).getValue());
          if (sh.getRange(rowNum, 12).getValue() === '' || isNaN(intervalVal)) {
            intervalVal = 0;
            sh.getRange(rowNum, 12).setValue(0);
          }
          normalizeSheetDateCell_(sh.getRange(rowNum, 13));
          normalizeSheetDateCell_(sh.getRange(rowNum, 14));
          if (intervalVal > 0 && !sh.getRange(rowNum, 14).getDisplayValue()) {
            var lastSvcDisp = String(sh.getRange(rowNum, 13).getDisplayValue() || '').trim();
            var acqDisp = String(sh.getRange(rowNum, 10).getDisplayValue() || '').trim();
            var baseSvc = /^\\d{4}-\\d{2}-\\d{2}$/.test(lastSvcDisp) ? lastSvcDisp : (/^\\d{4}-\\d{2}-\\d{2}$/.test(acqDisp) ? acqDisp : todayYmd);
            sh.getRange(rowNum, 14).setNumberFormat('@').setValue(addDaysYmd_(baseSvc, intervalVal));
          }
        } else if (cfg.name === TAB_LOGS) {
          if (!sh.getRange(rowNum, 3).getValue()) {
            sh.getRange(rowNum, 3).setNumberFormat('@').setValue(todayYmd);
          } else {
            normalizeSheetDateCell_(sh.getRange(rowNum, 3));
          }
          if (sh.getRange(rowNum, 6).getValue() === '') {
            sh.getRange(rowNum, 6).setValue(0);
          }
          if (!sh.getRange(rowNum, 7).getValue()) {
            sh.getRange(rowNum, 7).setValue('Baik');
          }
        } else if (cfg.name === TAB_USERS) {
          var phoneCell = sh.getRange(rowNum, 4);
          var rawPhone = phoneCell.getDisplayValue();
          var fixedPhone = preserveLeadingZeroPhone_(rawPhone);
          phoneCell.setNumberFormat('@');
          if (fixedPhone && fixedPhone !== rawPhone) {
            phoneCell.setValue(fixedPhone);
          }
          var roleCell = sh.getRange(rowNum, 5);
          var rawRoleVal = String(roleCell.getDisplayValue() || roleCell.getValue() || '').trim();
          var normalizedRole = normalizeUserRole_(rawRoleVal);
          roleCell.setNumberFormat('@');
          if (rawRoleVal !== normalizedRole) {
            roleCell.setValue(normalizedRole);
          }
          var statusCell = sh.getRange(rowNum, 6);
          var rawStatusVal = String(statusCell.getDisplayValue() || statusCell.getValue() || '').trim();
          var normalizedStatus = normalizeUserStatus_(rawStatusVal, normalizedRole);
          statusCell.setNumberFormat('@');
          if (rawStatusVal !== normalizedStatus) {
            statusCell.setValue(normalizedStatus);
          }
        } else if (cfg.name === TAB_ACTIVITIES) {
          sh.getRange(rowNum, 1).setNumberFormat('@');
          sh.getRange(rowNum, 2).setNumberFormat('@');
          if (!sh.getRange(rowNum, 5).getValue()) {
            sh.getRange(rowNum, 5).setValue('settings');
          }
        }
      }
    }
  } catch (err) {
    // Abaikan error trigger latar belakang
  }
}

function doGet(e) {
  try {
    var requestedId = e && e.parameter ? e.parameter.spreadsheetId : '';
    var action = e && e.parameter ? e.parameter.action : 'pull';

    if (action === 'getDrivePhotos') {
      var rawIds = e && e.parameter ? String(e.parameter.fileIds || '') : '';
      var idList = rawIds
        ? rawIds.split(',').map(function(s) { return String(s || '').trim(); }).filter(Boolean)
        : [];
      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        action: 'getDrivePhotos',
        photos: readDriveImagesMap_(idList),
        pulledAt: new Date().toISOString()
      });
    }

    var ss = openTargetSpreadsheet_(requestedId);

    if (action === 'ping' || action === 'health') {
      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        title: ss.getName(),
        spreadsheetId: ss.getId(),
        rolesSupported: ['admin', 'wakasek_sarpras', 'petugas_sarpras', 'kepala_sekolah'],
        serverTime: new Date().toISOString()
      });
    }

    var payload = {
      ok: true,
      version: SCRIPT_VERSION,
      title: ss.getName(),
      spreadsheetId: ss.getId(),
      rooms: readRows_(ss, TAB_ROOMS),
      items: readRows_(ss, TAB_ITEMS),
      logs: readRows_(ss, TAB_LOGS),
      settings: readRows_(ss, TAB_SETTINGS),
      users: readRows_(ss, TAB_USERS),
      activities: readRows_(ss, TAB_ACTIVITIES),
      pulledAt: new Date().toISOString()
    };
    return jsonResponse_(payload);
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err)
    });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    lock.waitLock(20000);
    lockAcquired = true;

    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(rawBody);

    if (body.action === 'getDrivePhotos') {
      var reqIds = Array.isArray(body.fileIds) ? body.fileIds : [];
      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        action: 'getDrivePhotos',
        photos: readDriveImagesMap_(reqIds),
        pulledAt: new Date().toISOString()
      });
    }

    // 1. Fitur Pengiriman Laporan via Email (MailApp Google Apps Script)
    if (body.action === 'sendReportEmail') {
      var targetEmail = String(body.targetEmail || '').trim();
      if (!targetEmail) {
        throw new Error('Alamat email tujuan tidak boleh kosong.');
      }
      var subject = String(body.subject || 'Laporan Inventaris MAS.T3R').trim();
      var senderName = String(body.senderName || 'MAS.T3R Sarpras').trim();
      var senderEmail = String(body.senderEmail || '').trim();
      var senderPhone = String(body.senderPhone || '').trim();
      var rawMessage = String(
        body.messageText || 'Terlampir dokumen laporan resmi sarana dan prasarana MAS.T3R.'
      ).trim();

      var senderMetaLine = 'Pengirim: ' + senderName +
        (senderEmail ? ' | Email: ' + senderEmail : '') +
        (senderPhone ? ' | WhatsApp: ' + senderPhone : '');
      var fullPlainBody = rawMessage + '\\n\\n---\\n' + senderMetaLine + '\\nDikirim otomatis melalui Google Apps Script MAS.T3R v' + SCRIPT_VERSION;

      var customHtml = String(body.htmlBody || '').trim();
      var fullHtmlBody = customHtml || (
        '<div style="font-family:Arial,sans-serif;font-size:13px;color:#0f172a;line-height:1.6;">' +
        '<p style="white-space:pre-line;">' + escapeHtml_(rawMessage) + '</p>' +
        '<hr style="border:none;border-top:1px solid #cbd5e1;margin:16px 0;" />' +
        '<p style="font-size:12px;color:#475569;margin:0;"><strong>' + escapeHtml_(senderMetaLine) + '</strong><br />' +
        'Dikirim dari aplikasi <strong>MAS.T3R</strong> melalui Google Apps Script.</p>' +
        '</div>'
      );

      var attachments = [];
      var pdfBlob = decodePdfBlob_(body.pdfBase64, body.fileName || 'Laporan_Inventaris_MAS.T3R.pdf');
      if (pdfBlob) {
        attachments.push(pdfBlob);
      }

      MailApp.sendEmail({
        to: targetEmail,
        subject: subject,
        body: fullPlainBody,
        htmlBody: fullHtmlBody,
        name: senderName,
        replyTo: senderEmail || undefined,
        attachments: attachments
      });

      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        message: 'Email laporan berhasil dikirim ke ' + targetEmail + ' (atas nama ' + senderName + ')!',
        sentAt: new Date().toISOString()
      });
    }

    // 2. Fitur Pengiriman Laporan via WhatsApp Apps Script (Link Resmi + Opsional Drive PDF & Gateway)
    if (body.action === 'sendReportWhatsApp') {
      var cleanPhone = normalizeWaPhone_(body.targetPhone || '');
      if (!cleanPhone || cleanPhone.length < 8) {
        throw new Error('Nomor WhatsApp tujuan tidak valid.');
      }
      var senderWaName = String(body.senderName || 'Petugas Sarpras').trim();
      var senderWaPhone = String(body.senderPhone || '').trim();
      var senderWaEmail = String(body.senderEmail || '').trim();
      var baseText = String(body.textMessage || 'Laporan Inventaris MAS.T3R').trim();

      var driveFileUrl = '';
      if (body.pdfBase64) {
        var waPdfBlob = decodePdfBlob_(body.pdfBase64, body.fileName || 'Laporan_Inventaris_MAS.T3R.pdf');
        driveFileUrl = saveReportPdfToDrive_(waPdfBlob);
      }

      var senderFooter = '\\n\\nDari: ' + senderWaName +
        (senderWaPhone ? ' (WA: ' + senderWaPhone + ')' : '') +
        (senderWaEmail ? ' | Email: ' + senderWaEmail : '');
      var composedText = baseText +
        (driveFileUrl ? '\\n\\nUnduh PDF Laporan: ' + driveFileUrl : '') +
        senderFooter;

      var gatewaySent = false;
      var gatewayConfigured = false;
      var gatewayNote = '';
      try {
        var scriptProps = PropertiesService.getScriptProperties();
        var gwUrl = String(scriptProps.getProperty('WA_GATEWAY_URL') || body.gatewayUrl || '').trim();
        var gwToken = String(scriptProps.getProperty('WA_GATEWAY_TOKEN') || body.gatewayToken || '').trim();
        if (!body.skipGateway && gwUrl && gwUrl.toLowerCase().indexOf('https://') === 0) {
          gatewayConfigured = true;
          var gwHeaders = gwToken ? { Authorization: gwToken } : {};
          var gwUrlLower = gwUrl.toLowerCase();
          var gwHost = gwUrlLower.indexOf('https://') === 0
            ? gwUrlLower.slice(8).split('/')[0].split(':')[0]
            : '';
          var isFonnteGw = gwHost === 'fonnte.com' || gwHost.slice(-11) === '.fonnte.com';
          var isWablasGw = gwHost === 'wablas.com' || gwHost.slice(-11) === '.wablas.com';
          var fetchOpts = isFonnteGw
            ? {
                method: 'post',
                headers: gwHeaders,
                payload: {
                  target: cleanPhone,
                  countryCode: '62',
                  message: composedText
                },
                muteHttpExceptions: true
              }
            : isWablasGw
            ? {
                method: 'post',
                headers: gwHeaders,
                payload: {
                  phone: cleanPhone,
                  message: composedText,
                  url: driveFileUrl || ''
                },
                muteHttpExceptions: true
              }
            : {
                method: 'post',
                contentType: 'application/json',
                headers: gwHeaders,
                payload: JSON.stringify({
                  target: cleanPhone,
                  phone: cleanPhone,
                  message: composedText,
                  senderName: senderWaName,
                  senderPhone: senderWaPhone,
                  senderEmail: senderWaEmail,
                  fileUrl: driveFileUrl
                }),
                muteHttpExceptions: true
              };

          var gwRes = UrlFetchApp.fetch(gwUrl, fetchOpts);
          var gwCode = gwRes.getResponseCode();
          var gwBodyText = gwRes.getContentText() || '';
          var gwOk = gwCode >= 200 && gwCode < 300;
          if (gwOk && gwBodyText) {
            try {
              var gwParsed = JSON.parse(gwBodyText);
              if (gwParsed && (gwParsed.status === false || gwParsed.ok === false || gwParsed.success === false)) {
                gwOk = false;
                gatewayNote = String(gwParsed.reason || gwParsed.message || gwParsed.error || 'Gateway menolak pengiriman.');
              }
            } catch (jsonErr) {
              // Non-JSON 2xx response dianggap diterima oleh gateway
            }
          } else if (!gwOk) {
            gatewayNote = 'HTTP ' + gwCode;
          }
          gatewaySent = gwOk;
        }
      } catch (gwErr) {
        gatewaySent = false;
        gatewayNote = String(gwErr && gwErr.message ? gwErr.message : gwErr);
      }

      var waDirectUrl = 'https://wa.me/' + cleanPhone + '?text=' + encodeURIComponent(composedText);

      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        message: gatewaySent
          ? 'Laporan WhatsApp berhasil dikirim langsung via Gateway ke +' + cleanPhone + '!'
          : gatewayConfigured
          ? 'WA Gateway gagal (' + (gatewayNote || 'periksa URL & Token') + '). Tautan WhatsApp (wa.me/' + cleanPhone + ') siap dibuka.'
          : 'Pesan WhatsApp siap dikirim via wa.me/' + cleanPhone + (driveFileUrl ? ' (tautan PDF Google Drive disertakan).' : '.'),
        waLink: waDirectUrl,
        targetPhone: cleanPhone,
        driveFileUrl: driveFileUrl || null,
        gatewaySent: gatewaySent,
        gatewayConfigured: gatewayConfigured,
        gatewayNote: gatewayNote || null,
        sentAt: new Date().toISOString()
      });
    }

    var ss = openTargetSpreadsheet_(body.spreadsheetId);

    if (body.action === 'writeReportSheet') {
      var targetTab = String(body.sheetName || 'Rekap_Laporan').replace(/[\\\\/?*\\[\\]:]/g, ' ').trim().slice(0, 60) || 'Rekap_Laporan';
      var reportRows = Array.isArray(body.rows) ? body.rows : [];
      var writeMode = body.writeMode === 'append' ? 'append' : 'replace';
      var shReport = ensureSheet_(ss, targetTab);
      try {
        if (typeof shReport.isSheetHidden === 'function' && shReport.isSheetHidden()) {
          shReport.showSheet();
        }
      } catch (showErr) {
        // Abaikan jika gagal menampilkan tab
      }
      if (writeMode === 'append' && shReport.getLastRow() > 0) {
        var maxReportCols = 0;
        for (var rr = 0; rr < reportRows.length; rr++) {
          if (Array.isArray(reportRows[rr]) && reportRows[rr].length > maxReportCols) {
            maxReportCols = reportRows[rr].length;
          }
        }
        if (maxReportCols > 0 && reportRows.length > 0) {
          var padded = [];
          for (var rp = 0; rp < reportRows.length; rp++) {
            var srcRp = Array.isArray(reportRows[rp]) ? reportRows[rp] : [];
            var outRp = [];
            for (var cp = 0; cp < maxReportCols; cp++) {
              outRp.push(sanitizeCellValue_(cp < srcRp.length ? srcRp[cp] : ''));
            }
            padded.push(outRp);
          }
          shReport.getRange(shReport.getLastRow() + 2, 1, padded.length, maxReportCols).setValues(padded);
        }
      } else {
        writeRows_(ss, targetTab, reportRows);
      }
      SpreadsheetApp.flush();
      var reportSheetId = null;
      try {
        reportSheetId = shReport.getSheetId();
      } catch (gidErr) {
        reportSheetId = null;
      }
      var baseSheetUrl = ss.getUrl();
      return jsonResponse_({
        ok: true,
        action: 'writeReportSheet',
        written: true,
        version: SCRIPT_VERSION,
        title: ss.getName(),
        spreadsheetId: ss.getId(),
        requestedSpreadsheetId: body.spreadsheetId ? String(body.spreadsheetId).trim() : '',
        sheetName: targetTab,
        sheetId: reportSheetId,
        spreadsheetUrl: reportSheetId !== null ? baseSheetUrl + '#gid=' + reportSheetId : baseSheetUrl,
        writtenRowCount: reportRows.length,
        syncedAt: new Date().toISOString()
      });
    }

    if (body.action === 'uploadAssetPhoto') {
      var photoDataUrl = String(body.photoDataUrl || '').trim();
      if (!photoDataUrl || photoDataUrl.indexOf('data:image/') !== 0) {
        return jsonResponse_({
          ok: false,
          version: SCRIPT_VERSION,
          action: 'uploadAssetPhoto',
          error: 'Data gambar base64 tidak valid untuk diunggah ke Google Drive.'
        });
      }
      var assetId = String(body.itemId || '').trim() || ('item-' + Date.now());
      var assetCode = String(body.itemCode || '').trim();
      var existingDriveFileId = String(body.existingDriveFileId || '').trim();
      var safeName = ((assetCode ? assetCode : 'aset') + '-' + assetId).replace(/[^a-zA-Z0-9._-]/g, '_');
      var dbFolder = resolveDatabaseFolderForSpreadsheet_(ss);
      var uploadedId = uploadBase64ImageToDrive_(dbFolder, safeName, photoDataUrl, existingDriveFileId);
      if (!uploadedId) {
        return jsonResponse_({
          ok: false,
          version: SCRIPT_VERSION,
          action: 'uploadAssetPhoto',
          error: 'Gagal menyimpan foto ke folder Google Drive Foto_Aset. Pastikan izin Drive sudah diotorisasi di Apps Script.'
        });
      }
      var uploadedUrl = 'https://drive.google.com/file/d/' + uploadedId + '/view';
      var sheetUpdated = updateItemDrivePhotoInSheet_(ss, assetId, assetCode, uploadedId, uploadedUrl);
      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        action: 'uploadAssetPhoto',
        itemId: assetId,
        driveFileId: uploadedId,
        driveFileUrl: uploadedUrl,
        sheetUpdated: sheetUpdated,
        spreadsheetId: ss.getId(),
        syncedAt: new Date().toISOString()
      });
    }

    if (body.action === 'push') {
      try {
        var currentTitle = String(ss.getName() || '').trim();
        if (/^(database[\\s._-]*)?(mas[\\s._-]*t3r|mast3r)$/i.test(currentTitle)) {
          ss.rename('MAS.T3R');
        }
      } catch (renameErr) {
        // Abaikan jika gagal mengubah nama spreadsheet
      }

      // Proses foto base64 lokal untuk diunggah otomatis ke Google Drive (subfolder Foto_Aset)
      var drivePhotoResult = Array.isArray(body.itemRows)
        ? processAssetPhotosForDrive_(ss, body.itemRows, body.pendingPhotos)
        : { rows: [], uploadedPhotos: [] };
      var processedItemRows = drivePhotoResult.rows;

      // Tulis tab Pengguna terlebih dahulu agar selalu tersimpan cepat sebelum data aset/gambar besar
      var usersWrittenCount = Array.isArray(body.userRows)
        ? writeRows_(ss, TAB_USERS, body.userRows)
        : 0;
      var counts = {
        users: usersWrittenCount,
        rooms: Array.isArray(body.roomRows) ? writeRows_(ss, TAB_ROOMS, body.roomRows) : 0,
        items: processedItemRows.length > 0 ? writeRows_(ss, TAB_ITEMS, processedItemRows) : 0,
        logs: Array.isArray(body.logRows) ? writeRows_(ss, TAB_LOGS, body.logRows) : 0,
        settings: Array.isArray(body.settingsRows) ? writeRows_(ss, TAB_SETTINGS, body.settingsRows) : 0,
        activities: Array.isArray(body.activityRows) ? writeRows_(ss, TAB_ACTIVITIES, body.activityRows) : 0,
        itemNameSummary: Array.isArray(body.itemNameSummaryRows)
          ? writeRows_(ss, TAB_ITEM_SUMMARY, body.itemNameSummaryRows)
          : 0,
        serviceSchedule: Array.isArray(body.serviceScheduleRows)
          ? writeRows_(ss, TAB_SERVICE_SCHEDULE, body.serviceScheduleRows)
          : 0
      };

      SpreadsheetApp.flush();

      var usersSheetCheck = ss.getSheetByName(TAB_USERS) || findSheetByNames_(ss, [TAB_USERS, 'Users']);
      if (
        Array.isArray(body.userRows) &&
        body.userRows.length > 1 &&
        (!usersSheetCheck || usersSheetCheck.getLastRow() < body.userRows.length)
      ) {
        counts.users = writeRows_(ss, TAB_USERS, body.userRows);
        SpreadsheetApp.flush();
        usersSheetCheck = ss.getSheetByName(TAB_USERS) || findSheetByNames_(ss, [TAB_USERS, 'Users']);
      }

      var allTabs = [];
      try {
        var sheetList = ss.getSheets();
        for (var si = 0; si < sheetList.length; si++) {
          allTabs.push(sheetList[si].getName() + '(' + sheetList[si].getLastRow() + ')');
        }
      } catch (tabsErr) {
        // Ignore
      }

      return jsonResponse_({
        ok: true,
        version: SCRIPT_VERSION,
        title: ss.getName(),
        spreadsheetId: ss.getId(),
        spreadsheetUrl: ss.getUrl(),
        counts: counts,
        uploadedPhotos: drivePhotoResult.uploadedPhotos,
        usersTabName: usersSheetCheck ? usersSheetCheck.getName() : '',
        usersSheetRowCount: usersSheetCheck ? usersSheetCheck.getLastRow() : 0,
        sheetNames: allTabs,
        syncedAt: new Date().toISOString()
      });
    }

    if (!body.action || body.action === 'pull' || body.action === 'ping' || body.action === 'health') {
      return doGet({
        parameter: {
          action: body.action || 'pull',
          spreadsheetId: body.spreadsheetId || ''
        }
      });
    }

    return jsonResponse_({
      ok: false,
      version: SCRIPT_VERSION,
      error: 'Aksi "' + String(body.action) + '" tidak dikenali oleh Apps Script v' + SCRIPT_VERSION + '.'
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err)
    });
  } finally {
    if (lockAcquired) {
      try {
        lock.releaseLock();
      } catch (releaseErr) {
        // Ignore release error
      }
    }
  }
}`;

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' ||
        parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

async function parseAppsScriptJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    if (
      text.includes('<!DOCTYPE html') ||
      text.includes('<html') ||
      text.toLowerCase().includes('accounts.google.com')
    ) {
      throw new Error(
        'Apps Script mengembalikan halaman HTML bukan JSON. Pastikan pengaturan Deployment Web App memilih "Yang memiliki akses: Siapa saja (Anyone)".'
      );
    }
    throw new Error('Respons dari Google Apps Script tidak valid (bukan format JSON).');
  }
}

export async function fetchDrivePhotosViaAppsScript(
  appsScriptUrl: string,
  fileIds: string[]
): Promise<{ photos: Record<string, string>; unsupported: boolean }> {
  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    return { photos: {}, unsupported: false };
  }
  const uniqueIds = Array.from(
    new Set(fileIds.map((id) => String(id ?? '').trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    return { photos: {}, unsupported: false };
  }

  const photos: Record<string, string> = {};
  let unsupported = false;

  for (let i = 0; i < uniqueIds.length; i += 6) {
    const chunk = uniqueIds.slice(i, i + 6);
    try {
      const res = await fetch(appsScriptUrl.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'getDrivePhotos',
          fileIds: chunk,
        }),
      });
      if (!res.ok) continue;
      const data = await parseAppsScriptJsonResponse<{
        ok?: boolean;
        action?: string;
        photos?: Record<string, string>;
      }>(res);
      if (data.action !== 'getDrivePhotos' || !data.photos) {
        unsupported = true;
        break;
      }
      for (const [fid, val] of Object.entries(data.photos)) {
        if (typeof val === 'string' && val.startsWith('data:image/')) {
          photos[fid] = val;
        }
      }
    } catch {
      // Abaikan kegagalan per batch agar tarik database tabel tetap sukses
    }
  }

  return { photos, unsupported };
}

export async function pullDatabaseViaAppsScript(
  appsScriptUrl: string,
  currentItems: InventoryItem[],
  spreadsheetId?: string | null,
  options?: { includePhotos?: boolean }
): Promise<{
  scriptVersion?: string;
  spreadsheetId?: string;
  spreadsheetTitle: string;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  settingsPatch: Partial<AppSettings>;
  users: StoredUserRecord[];
  activityLogs: ActivityLog[];
  hasActivitiesTab: boolean;
  downloadedPhotoCount: number;
  photoPullUnsupported?: boolean;
}> {
  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    throw new Error(
      'URL Google Apps Script tidak valid. Harus diawali https://script.google.com/...'
    );
  }

  const sep = appsScriptUrl.includes('?') ? '&' : '?';
  const idParam = spreadsheetId
    ? `&spreadsheetId=${encodeURIComponent(spreadsheetId.trim())}`
    : '';
  const res = await fetch(
    `${appsScriptUrl.trim()}${sep}action=pull${idParam}&t=${Date.now()}`,
    {
      method: 'GET',
    }
  );
  if (!res.ok) {
    throw new Error(`Apps Script Web App mengembalikan HTTP ${res.status}.`);
  }
  const data = await parseAppsScriptJsonResponse<{
    ok?: boolean;
    error?: string;
    version?: string;
    title?: string;
    spreadsheetId?: string;
    rooms?: string[][];
    items?: string[][];
    logs?: string[][];
    settings?: string[][];
    users?: string[][];
    activities?: string[][];
  }>(res);

  if (data.ok === false) {
    throw new Error(data.error || 'Apps Script gagal membaca database.');
  }

  const parsed = parseTableData(
    data.rooms ?? [],
    data.items ?? [],
    data.logs ?? [],
    data.settings ?? [],
    currentItems,
    data.users ?? [],
    data.activities ?? []
  );

  let downloadedPhotoCount = 0;
  let photoPullUnsupported = false;

  if (options?.includePhotos) {
    const neededFileIds: string[] = [];
    for (const itm of parsed.items) {
      if (!itm.photoDataUrl && itm.drivePhotoFileId) {
        neededFileIds.push(itm.drivePhotoFileId);
      }
    }
    if (parsed.settingsPatch.driveLogoFileId && !parsed.settingsPatch.customLogo) {
      neededFileIds.push(parsed.settingsPatch.driveLogoFileId);
    }

    if (neededFileIds.length > 0) {
      const { photos, unsupported } = await fetchDrivePhotosViaAppsScript(
        appsScriptUrl,
        neededFileIds
      );
      photoPullUnsupported = unsupported;

      if (
        parsed.settingsPatch.driveLogoFileId &&
        !parsed.settingsPatch.customLogo &&
        photos[parsed.settingsPatch.driveLogoFileId]
      ) {
        parsed.settingsPatch.customLogo = photos[parsed.settingsPatch.driveLogoFileId];
      }

      parsed.items = parsed.items.map((itm) => {
        if (!itm.photoDataUrl && itm.drivePhotoFileId && photos[itm.drivePhotoFileId]) {
          downloadedPhotoCount += 1;
          return { ...itm, photoDataUrl: photos[itm.drivePhotoFileId] };
        }
        return itm;
      });
    }
  }

  return {
    scriptVersion: data.version,
    spreadsheetId: data.spreadsheetId,
    spreadsheetTitle: normalizeLegacyBrandTitle(data.title, 'MAS.T3R'),
    ...parsed,
    hasActivitiesTab: Array.isArray(data.activities),
    downloadedPhotoCount,
    photoPullUnsupported,
  };
}

export async function pushDatabaseViaAppsScript(
  appsScriptUrl: string,
  payload: {
    settings: AppSettings;
    locations: LocationRoom[];
    items: InventoryItem[];
    maintenanceLogs: MaintenanceLog[];
    users: StoredUserRecord[];
    activityLogs?: ActivityLog[];
  }
): Promise<{
  spreadsheetTitle: string;
  spreadsheetId?: string;
  syncedAt: string;
  counts?: {
    rooms?: number;
    items?: number;
    logs?: number;
    settings?: number;
    users?: number;
    activities?: number;
    itemNameSummary?: number;
    serviceSchedule?: number;
  };
  uploadedPhotos?: {
    itemId: string;
    code?: string;
    driveFileId: string;
    driveFileUrl: string;
  }[];
  targetMismatch?: boolean;
}> {
  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    throw new Error(
      'URL Google Apps Script tidak valid. Harus diawali https://script.google.com/...'
    );
  }

  // Unggah semua foto aset lokal yang belum tersimpan di Drive terlebih dahulu secara paralel (3 per batch)
  const preUploadedPhotos: {
    itemId: string;
    code?: string;
    driveFileId: string;
    driveFileUrl: string;
  }[] = [];
  let itemsForPush = payload.items;
  const pendingPhotoItems = payload.items.filter(
    (it) => Boolean(it.photoDataUrl && it.photoDataUrl.startsWith('data:image/') && !it.drivePhotoFileId)
  );

  if (pendingPhotoItems.length > 0) {
    const preUploadedMap = new Map<string, string>();
    for (let i = 0; i < pendingPhotoItems.length; i += 3) {
      const batch = pendingPhotoItems.slice(i, i + 3);
      await Promise.all(
        batch.map(async (item) => {
          try {
            const up = await uploadAssetPhotoViaAppsScript(appsScriptUrl, {
              spreadsheetId: payload.settings.spreadsheetId,
              itemId: item.id,
              itemCode: item.code,
              photoDataUrl: item.photoDataUrl!,
              existingDriveFileId: item.drivePhotoFileId,
            });
            preUploadedMap.set(item.id, up.driveFileId);
            preUploadedPhotos.push({
              itemId: item.id,
              code: item.code,
              driveFileId: up.driveFileId,
              driveFileUrl: up.driveFileUrl,
            });
          } catch {
            // Biarkan fallback pendingPhotos / push yang menangani bila belum terunggah
          }
        })
      );
    }
    if (preUploadedMap.size > 0) {
      itemsForPush = payload.items.map((it) => {
        const fid = preUploadedMap.get(it.id);
        return fid ? { ...it, drivePhotoFileId: fid } : it;
      });
    }
  }

  const remainingPendingPhotos = itemsForPush
    .filter((it) => Boolean(it.photoDataUrl && it.photoDataUrl.startsWith('data:image/') && !it.drivePhotoFileId))
    .slice(0, 12)
    .map((it) => ({
      itemId: it.id,
      code: it.code,
      photoDataUrl: it.photoDataUrl!,
      existingDriveFileId: it.drivePhotoFileId || '',
    }));

  const syncedSettings: AppSettings = {
    ...payload.settings,
    lastSyncedAt: new Date().toISOString(),
  };

  const { roomRows, itemRows, logRows, settingsRows, userRows, activityRows } =
    buildSpreadsheetRows({
      ...payload,
      items: itemsForPush,
      settings: syncedSettings,
    });
  const { itemNameSummaryRows, serviceScheduleRows } = buildSpreadsheetSummaryTabs({
    settings: syncedSettings,
    locations: payload.locations,
    items: itemsForPush,
  });

  // Use text/plain to prevent CORS preflight rejection by Google Apps Script Web App
  const res = await fetch(appsScriptUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'push',
      spreadsheetId: payload.settings.spreadsheetId || '',
      roomRows,
      itemRows,
      logRows,
      settingsRows,
      userRows,
      activityRows,
      itemNameSummaryRows,
      serviceScheduleRows,
      pendingPhotos: remainingPendingPhotos,
    }),
  });

  if (!res.ok) {
    throw new Error(`Apps Script Web App mengembalikan HTTP ${res.status}.`);
  }

  const data = await parseAppsScriptJsonResponse<{
    ok?: boolean;
    error?: string;
    version?: string;
    title?: string;
    spreadsheetId?: string;
    syncedAt?: string;
    counts?: {
      rooms?: number;
      items?: number;
      logs?: number;
      settings?: number;
      users?: number;
      activities?: number;
      itemNameSummary?: number;
      serviceSchedule?: number;
    };
    uploadedPhotos?: {
      itemId: string;
      code?: string;
      driveFileId: string;
      driveFileUrl: string;
    }[];
    usersTabName?: string;
    usersSheetRowCount?: number;
    sheetNames?: string[];
    spreadsheetUrl?: string;
    rooms?: unknown;
    items?: unknown;
    pulledAt?: string;
  }>(res);

  if (data.ok === false) {
    throw new Error(data.error || 'Apps Script gagal menyimpan data.');
  }

  const looksLikePullFallback =
    Array.isArray(data.rooms) ||
    Array.isArray(data.items) ||
    typeof data.pulledAt === 'string';
  if (looksLikePullFallback || !data.counts) {
    const detectedVer = data.version ? `v${data.version}` : 'versi lama';
    throw new Error(
      `Apps Script di Google Spreadsheet Anda masih ${detectedVer} (atau kode v3.5 belum dipublikasikan sebagai "Versi baru") sehingga pengiriman database, tab Pengguna, & Log Aktivitas tidak diproses. Buka Spreadsheet -> Ekstensi -> Apps Script, salin ulang kode Script v3.5 dari menu Kelola Database, Simpan, lalu klik Terapkan -> Kelola deployment -> ikon Pensil -> pilih "Versi baru" -> Terapkan.`
    );
  }

  if (payload.users.length > 0) {
    const confirmedEmptyUsersSheet =
      typeof data.usersSheetRowCount === 'number' && data.usersSheetRowCount <= 1;
    if (
      typeof data.counts.users !== 'number' ||
      data.counts.users <= 0 ||
      confirmedEmptyUsersSheet
    ) {
      const detectedVer = data.version ? `v${data.version}` : 'versi lama';
      const targetInfo = data.title
        ? ` Spreadsheet aktif script: "${data.title}" (${data.spreadsheetId || '-'})`
        : '';
      const tabInfo = data.usersTabName
        ? ` | Tab: "${data.usersTabName}" (${data.usersSheetRowCount ?? 0} baris)`
        : '';
      const allTabsInfo =
        Array.isArray(data.sheetNames) && data.sheetNames.length > 0
          ? ` | Daftar tab: ${data.sheetNames.join(', ')}`
          : '';
      throw new Error(
        `Tab "Pengguna" belum terisi di Google Spreadsheet (${payload.users.length} akun lokal, tertulis ${data.counts.users ?? 0}, script ${detectedVer}).${targetInfo}${tabInfo}${allTabsInfo}. Perbarui kode Apps Script ke v3.5 dan publikasikan ulang sebagai "Versi baru" melalui Terapkan -> Kelola deployment.`
      );
    }
  }

  const requestedId = (payload.settings.spreadsheetId || '').trim();
  const targetMismatch = Boolean(
    requestedId && data.spreadsheetId && data.spreadsheetId !== requestedId
  );

  const combinedUploadedMap = new Map<
    string,
    { itemId: string; code?: string; driveFileId: string; driveFileUrl: string }
  >();
  for (const p of preUploadedPhotos) {
    combinedUploadedMap.set(p.itemId, p);
  }
  if (Array.isArray(data.uploadedPhotos)) {
    for (const p of data.uploadedPhotos) {
      if (p?.itemId && p?.driveFileId) {
        combinedUploadedMap.set(p.itemId, p);
      }
    }
  }

  return {
    spreadsheetTitle: normalizeLegacyBrandTitle(
      data.title || payload.settings.spreadsheetTitle,
      'MAS.T3R'
    ),
    spreadsheetId: data.spreadsheetId,
    syncedAt: data.syncedAt || new Date().toISOString(),
    counts: data.counts,
    uploadedPhotos: Array.from(combinedUploadedMap.values()),
    targetMismatch,
  };
}

export async function uploadAssetPhotoViaAppsScript(
  appsScriptUrl: string,
  payload: {
    spreadsheetId?: string | null;
    itemId: string;
    itemCode?: string;
    photoDataUrl: string;
    existingDriveFileId?: string | null;
  }
): Promise<{
  ok: boolean;
  itemId: string;
  driveFileId: string;
  driveFileUrl: string;
  spreadsheetId?: string;
  syncedAt: string;
}> {
  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    throw new Error('URL Google Apps Script tidak valid.');
  }

  const res = await fetch(appsScriptUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'uploadAssetPhoto',
      spreadsheetId: payload.spreadsheetId || '',
      itemId: payload.itemId,
      itemCode: payload.itemCode || '',
      photoDataUrl: payload.photoDataUrl,
      existingDriveFileId: payload.existingDriveFileId || '',
    }),
  });

  if (!res.ok) {
    throw new Error(`Apps Script Web App mengembalikan HTTP ${res.status}.`);
  }

  const data = await parseAppsScriptJsonResponse<{
    ok?: boolean;
    error?: string;
    action?: string;
    version?: string;
    itemId?: string;
    driveFileId?: string;
    driveFileUrl?: string;
    spreadsheetId?: string;
    syncedAt?: string;
  }>(res);

  if (data.ok === false) {
    throw new Error(data.error || 'Apps Script gagal mengunggah foto ke Google Drive.');
  }

  if (data.action !== 'uploadAssetPhoto' || !data.driveFileId) {
    const detectedVer = data.version ? `v${data.version}` : 'versi lama';
    throw new Error(
      `Apps Script Anda (${detectedVer}) belum mendukung unggah foto langsung (memerlukan Script v3.5).`
    );
  }

  return {
    ok: true,
    itemId: data.itemId || payload.itemId,
    driveFileId: data.driveFileId,
    driveFileUrl:
      data.driveFileUrl || `https://drive.google.com/file/d/${data.driveFileId}/view`,
    spreadsheetId: data.spreadsheetId,
    syncedAt: data.syncedAt || new Date().toISOString(),
  };
}

export async function sendReportEmailViaAppsScript(
  appsScriptUrl: string,
  payload: {
    targetEmail: string;
    senderEmail?: string;
    senderName?: string;
    senderPhone?: string;
    subject?: string;
    messageText?: string;
    htmlBody?: string;
    pdfBase64?: string;
    fileName?: string;
  }
): Promise<{ ok: boolean; message: string }> {
  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    throw new Error('URL Google Apps Script tidak valid. Harus diawali https://script.google.com/...');
  }

  const res = await fetch(appsScriptUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'sendReportEmail',
      ...payload,
    }),
  });

  if (!res.ok) {
    throw new Error(`Apps Script Web App mengembalikan HTTP ${res.status}.`);
  }

  const data = await parseAppsScriptJsonResponse<{
    ok?: boolean;
    error?: string;
    message?: string;
  }>(res);

  if (data.ok === false) {
    throw new Error(data.error || 'Gagal mengirim email via Apps Script.');
  }

  return {
    ok: true,
    message: data.message || `Laporan berhasil dikirim ke ${payload.targetEmail}!`,
  };
}

export async function sendReportWhatsAppViaAppsScript(
  appsScriptUrl: string,
  payload: {
    targetPhone: string;
    textMessage: string;
    senderName?: string;
    senderPhone?: string;
    senderEmail?: string;
    pdfBase64?: string;
    fileName?: string;
    gatewayUrl?: string;
    gatewayToken?: string;
    skipGateway?: boolean;
  }
): Promise<{
  ok: boolean;
  message: string;
  waLink: string;
  targetPhone: string;
  driveFileUrl?: string | null;
  gatewaySent?: boolean;
  gatewayConfigured?: boolean;
  gatewayNote?: string | null;
}> {
  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    throw new Error('URL Google Apps Script tidak valid. Harus diawali https://script.google.com/...');
  }

  const normalizedPhone = normalizeWhatsAppInternational(payload.targetPhone);
  if (!normalizedPhone || normalizedPhone.length < 8) {
    throw new Error('Nomor WhatsApp tujuan tidak valid.');
  }
  const directWaLink = `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(payload.textMessage)}`;

  const res = await fetch(appsScriptUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'sendReportWhatsApp',
      targetPhone: normalizedPhone,
      textMessage: payload.textMessage,
      senderName: payload.senderName,
      senderPhone: payload.senderPhone,
      senderEmail: payload.senderEmail,
      pdfBase64: payload.pdfBase64,
      fileName: payload.fileName,
      gatewayUrl: payload.skipGateway ? undefined : payload.gatewayUrl?.trim() || undefined,
      gatewayToken: payload.skipGateway ? undefined : payload.gatewayToken?.trim() || undefined,
      skipGateway: Boolean(payload.skipGateway),
    }),
  });

  if (!res.ok) {
    throw new Error(`Apps Script Web App mengembalikan HTTP ${res.status}.`);
  }

  const data = await parseAppsScriptJsonResponse<{
    ok?: boolean;
    error?: string;
    message?: string;
    waLink?: string;
    targetPhone?: string;
    driveFileUrl?: string | null;
    gatewaySent?: boolean;
    gatewayConfigured?: boolean;
    gatewayNote?: string | null;
  }>(res);

  if (data.ok === false) {
    throw new Error(data.error || 'Gagal menyiapkan pesan WhatsApp via Apps Script.');
  }

  return {
    ok: true,
    message: data.message || `Pesan laporan WhatsApp siap untuk ${normalizedPhone}!`,
    waLink: data.waLink || directWaLink,
    targetPhone: data.targetPhone || normalizedPhone,
    driveFileUrl: data.driveFileUrl ?? null,
    gatewaySent: Boolean(data.gatewaySent),
    gatewayConfigured: Boolean(data.gatewayConfigured),
    gatewayNote: data.gatewayNote ?? null,
  };
}

export async function writeQuickRecapViaAppsScript(
  appsScriptUrl: string,
  payload: {
    spreadsheetId?: string | null;
    sheetName: string;
    rows: (string | number)[][];
    writeMode?: 'replace' | 'append';
  }
): Promise<{
  spreadsheetTitle: string;
  spreadsheetId?: string;
  sheetName: string;
  writtenRowCount: number;
  spreadsheetUrl: string;
  targetMismatch?: boolean;
}> {
  if (!isValidAppsScriptUrl(appsScriptUrl)) {
    throw new Error('URL Google Apps Script tidak valid. Harus diawali https://script.google.com/...');
  }

  const res = await fetch(appsScriptUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'writeReportSheet',
      spreadsheetId: payload.spreadsheetId || '',
      sheetName: payload.sheetName,
      rows: payload.rows,
      writeMode: payload.writeMode ?? 'replace',
    }),
  });

  if (!res.ok) {
    throw new Error(`Apps Script Web App mengembalikan HTTP ${res.status}.`);
  }

  const data = await parseAppsScriptJsonResponse<{
    ok?: boolean;
    error?: string;
    action?: string;
    written?: boolean;
    version?: string;
    title?: string;
    spreadsheetId?: string;
    sheetName?: string;
    sheetId?: number | null;
    spreadsheetUrl?: string;
    writtenRowCount?: number;
    rooms?: unknown;
    items?: unknown;
    pulledAt?: string;
  }>(res);

  if (data.ok === false) {
    throw new Error(data.error || 'Apps Script gagal menulis tab rekap laporan.');
  }

  const looksLikePullFallback =
    Array.isArray(data.rooms) ||
    Array.isArray(data.items) ||
    typeof data.pulledAt === 'string';
  const confirmedWrite =
    data.action === 'writeReportSheet' ||
    data.written === true ||
    (!looksLikePullFallback &&
      typeof data.writtenRowCount === 'number' &&
      typeof data.sheetName === 'string');

  if (!confirmedWrite) {
    const detectedVer = data.version ? `v${data.version}` : 'versi lama';
    throw new Error(
      `Apps Script di Google Spreadsheet Anda masih ${detectedVer} (atau kode v3.5 belum dipublikasikan sebagai "Versi baru") sehingga aksi simpan ke tab "${payload.sheetName}" tidak dijalankan oleh Google Sheets. Buka Spreadsheet -> Ekstensi -> Apps Script, tempel kode Script v3.5 dari menu Kelola Database, Simpan, lalu klik Terapkan -> Kelola deployment -> ikon Pensil -> pilih "Versi baru" -> Terapkan.`
    );
  }

  const resolvedId = data.spreadsheetId || payload.spreadsheetId || '';
  const requestedId = (payload.spreadsheetId || '').trim();
  const targetMismatch = Boolean(
    requestedId && data.spreadsheetId && data.spreadsheetId !== requestedId
  );

  return {
    spreadsheetTitle: normalizeLegacyBrandTitle(data.title, 'MAS.T3R'),
    spreadsheetId: resolvedId || undefined,
    sheetName: data.sheetName || payload.sheetName,
    writtenRowCount: data.writtenRowCount ?? payload.rows.length,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      (resolvedId
        ? `https://docs.google.com/spreadsheets/d/${encodeURIComponent(resolvedId)}/edit${
            typeof data.sheetId === 'number' ? `#gid=${data.sheetId}` : ''
          }`
        : ''),
    targetMismatch,
  };
}

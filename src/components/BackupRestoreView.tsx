import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileJson,
  HardDriveDownload,
  HardDriveUpload,
  Package,
  RotateCcw,
  Sheet,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  AppSettings,
  FullBackupData,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
} from '../types/inventory';
import { parseFullDatabaseFromExcelFile } from '../lib/excelImportExport';
import { getPhotoSyncStats } from '../lib/googleSheetsSimple';

interface BackupRestoreViewProps {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users?: StoredUserRecord[];
  lastBackupAt: string | null;
  onExportBackup: () => void;
  onImportBackup: (data: FullBackupData, mode: 'replace' | 'merge') => Promise<void>;
  onClearAllToZero: () => Promise<void>;
  onResetTemplate: () => Promise<void>;
  onOpenGoogleSheets: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export const BackupRestoreView: React.FC<BackupRestoreViewProps> = ({
  settings,
  locations,
  items,
  maintenanceLogs,
  users = [],
  lastBackupAt,
  onExportBackup,
  onImportBackup,
  onClearAllToZero,
  onResetTemplate,
  onOpenGoogleSheets,
}) => {
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string;
    data: FullBackupData;
  } | null>(null);
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('replace');
  const [isRestoring, setIsRestoring] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<'zero' | 'sample' | null>(null);

  const totalUnits = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const photoStats = useMemo(() => getPhotoSyncStats(items), [items]);

  const estimatedSize = useMemo(() => {
    try {
      const payload: FullBackupData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        settings,
        locations,
        items,
        maintenanceLogs,
        users,
      };
      return formatBytes(new Blob([JSON.stringify(payload)]).size);
    } catch {
      return '-';
    }
  }, [settings, locations, items, maintenanceLogs, users]);

  const parseBackupFile = async (file: File) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const lowerName = file.name.toLowerCase();
      const lowerType = (file.type || '').toLowerCase();
      const isExcel =
        lowerName.endsWith('.xlsx') ||
        lowerName.endsWith('.xls') ||
        lowerType.includes('spreadsheetml') ||
        lowerType.includes('ms-excel');

      if (isExcel) {
        const parsed = await parseFullDatabaseFromExcelFile(file, settings, items);
        setPendingBackup({
          fileName: file.name,
          data: {
            version: 1,
            exportedAt: new Date().toISOString(),
            settings: parsed.settings,
            locations: parsed.locations,
            items: parsed.items,
            maintenanceLogs: parsed.maintenanceLogs,
            users: parsed.users,
          },
        });
        return;
      }

      const text = await file.text();
      const parsed = JSON.parse(text) as FullBackupData;
      if (!parsed || !Array.isArray(parsed.locations) || !Array.isArray(parsed.items)) {
        throw new Error(
          'Format file backup tidak valid. Pastikan file berasal dari ekspor JSON atau Excel MAS.T3R.'
        );
      }
      setPendingBackup({
        fileName: file.name,
        data: {
          ...parsed,
          maintenanceLogs: Array.isArray(parsed.maintenanceLogs)
            ? parsed.maintenanceLogs
            : [],
        },
      });
    } catch (err) {
      setPendingBackup(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membaca file backup (JSON / Excel).'
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await parseBackupFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await parseBackupFile(file);
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    setIsRestoring(true);
    setErrorMsg(null);
    try {
      await onImportBackup(pendingBackup.data, restoreMode);
      setFeedback(
        restoreMode === 'replace'
          ? `Restore penuh berhasil dari "${pendingBackup.fileName}". Seluruh data telah dipulihkan.`
          : `Gabung data berhasil dari "${pendingBackup.fileName}". Data baru telah ditambahkan tanpa menghapus data lama.`
      );
      setPendingBackup(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memulihkan data dari file backup.'
      );
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="space-y-5 w-full">
      {/* Header Banner */}
      <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/80 via-white to-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#00529B] text-white shrink-0">
              <DatabaseBackup className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Backup &amp; Restore Data Inventaris
              </h1>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Amankan seluruh data ruangan, aset, foto aset, jadwal perawatan, logo, dan tanda tangan laporan ke dalam satu file cadangan (.json) atau pulihkan ke perangkat baru.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenGoogleSheets}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-semibold text-[#00529B] hover:bg-blue-100 whitespace-nowrap shrink-0"
          >
            <Sheet className="h-4 w-4 text-[#00529B]" />
            <span>Sinkron Google Drive / Sheets</span>
          </button>
        </div>

        {/* Live Data Snapshot */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <Building2 className="h-3.5 w-3.5 text-amber-600" />
              <span>Ruangan</span>
            </div>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
              {locations.length}
            </p>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-blue-900">
              <Package className="h-3.5 w-3.5 text-[#00529B]" />
              <span>Aset ({totalUnits} unit)</span>
            </div>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
              {items.length}
            </p>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-sky-900">
              <Wrench className="h-3.5 w-3.5 text-sky-700" />
              <span>Log Servis</span>
            </div>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
              {maintenanceLogs.length}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <FileJson className="h-3.5 w-3.5 text-emerald-600" />
              <span>Estimasi File</span>
            </div>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
              {estimatedSize}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              Backup terakhir:{' '}
              <strong className="text-slate-900">
                {lastBackupAt
                  ? new Date(lastBackupAt).toLocaleString('id-ID')
                  : 'Belum pernah dicadangkan di sesi ini'}
              </strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px]">
            <Camera className="h-3.5 w-3.5 text-[#00529B]" />
            <span>
              Foto Aset:{' '}
              <strong className={photoStats.readyToSendCount > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                Siap dikirim {photoStats.readyToSendCount} foto
              </strong>{' '}
              · <strong>{photoStats.syncedDriveCount} di Drive</strong>
            </span>
          </span>
        </div>
      </section>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Backup & Restore Two-Column Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* BACKUP CARD */}
        <section className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/60 via-white to-white p-5 sm:p-6 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00529B] text-white shrink-0">
                <HardDriveDownload className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  1. Buat Backup Data (.json)
                </h2>
                <p className="text-xs text-slate-500">
                  Unduh salinan lengkap database lokal perangkat.
                </p>
              </div>
            </div>

            <ul className="space-y-1.5 rounded-xl border border-blue-100 bg-white p-3.5 text-xs text-slate-600">
              <li>• Seluruh daftar ruangan &amp; penanggung jawab</li>
              <li>• Seluruh data aset, foto aset, &amp; nilai aset</li>
              <li>• Riwayat perawatan &amp; jadwal servis rutin</li>
              <li>• Identitas sekolah, logo, kategori, serta nama &amp; TTD pejabat</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => {
              onExportBackup();
              setErrorMsg(null);
              setFeedback('File backup lengkap (.json) berhasil dibuat dan diunduh.');
            }}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#00529B] px-5 text-sm font-semibold text-white hover:bg-[#003B73] transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Unduh File Backup Sekarang</span>
          </button>
        </section>

        {/* RESTORE CARD */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0">
                <HardDriveUpload className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  2. Restore / Pulihkan Data
                </h2>
                <p className="text-xs text-slate-500">
                  Muat kembali file backup JSON dengan pratinjau aman.
                </p>
              </div>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                isDragging
                  ? 'border-[#00529B] bg-blue-50'
                  : 'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-slate-100/70'
              }`}
            >
              <Upload className="h-6 w-6 text-[#00529B]" />
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-800">
                  Pilih atau Seret File Backup (.json / .xlsx) ke Sini
                </p>
                <p className="text-[11px] text-slate-500">
                  Mendukung file backup JSON maupun Spreadsheet Excel (.xlsx) 5-Tab. Pratinjau data tampil sebelum disimpan.
                </p>
              </div>
              <input
                type="file"
                accept="application/json,.json,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Pending Restore Preview & Confirmation */}
      {pendingBackup && (
        <section className="rounded-2xl border-2 border-[#00529B] bg-white p-5 sm:p-6 space-y-4 shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#00529B] uppercase tracking-wide">
                Pratinjau File Backup Siap Dipulihkan
              </p>
              <h3 className="mt-0.5 text-base font-bold text-slate-900">
                {pendingBackup.fileName}
              </h3>
              <p className="text-xs text-slate-500">
                Sekolah: {pendingBackup.data.settings?.schoolName || '-'} · Tanggal backup:{' '}
                {pendingBackup.data.exportedAt
                  ? new Date(pendingBackup.data.exportedAt).toLocaleString('id-ID')
                  : '-'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendingBackup(null)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
              aria-label="Batalkan pratinjau restore"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-mono-tabular text-lg font-bold text-slate-900">
                {pendingBackup.data.locations.length}
              </p>
              <p className="text-[11px] text-slate-500">Ruangan</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-mono-tabular text-lg font-bold text-slate-900">
                {pendingBackup.data.items.length}
              </p>
              <p className="text-[11px] text-slate-500">Aset</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-mono-tabular text-lg font-bold text-slate-900">
                {pendingBackup.data.maintenanceLogs.length}
              </p>
              <p className="text-[11px] text-slate-500">Log Servis</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Pilih Mode Restore:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRestoreMode('replace')}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  restoreMode === 'replace'
                    ? 'border-[#00529B] bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-slate-900">
                  Timpa Semua Data (Full Restore)
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Mengganti seluruh data saat ini dengan isi file backup (termasuk pengaturan, logo, &amp; tanda tangan).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRestoreMode('merge')}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  restoreMode === 'merge'
                    ? 'border-[#00529B] bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-slate-900">
                  Gabung Data Baru (Merge Aman)
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Menambahkan ruangan, aset, dan log servis yang belum ada tanpa menghapus data Anda saat ini.
                </p>
              </button>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setPendingBackup(null)}
              className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isRestoring}
              onClick={handleConfirmRestore}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#00529B] px-5 text-xs font-semibold text-white hover:bg-[#003B73] disabled:opacity-60"
            >
              <HardDriveUpload className="h-4 w-4" />
              <span>
                {isRestoring
                  ? 'Memulihkan Data...'
                  : restoreMode === 'replace'
                  ? 'Jalankan Full Restore'
                  : 'Gabungkan Data Backup'}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Danger / Reset Zone */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Pengosongan &amp; Contoh Data Awal
          </h2>
          <p className="text-xs text-slate-500">
            Disarankan mengunduh file backup terlebih dahulu sebelum mengosongkan atau mengganti seluruh data.
          </p>
        </div>

        {!confirmReset ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmReset('zero')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-100/70"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Kosongkan Semua Data (Reset ke 0)</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset('sample')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Isi Contoh Data Sekolah</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs">
            <span className="font-semibold text-rose-800">
              {confirmReset === 'zero'
                ? 'Yakin hapus seluruh aset, ruangan, & log menjadi 0?'
                : 'Yakin muat contoh data sekolah (menimpa data saat ini)?'}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  if (confirmReset === 'zero') {
                    await onClearAllToZero();
                    setFeedback('Seluruh data inventaris berhasil dikosongkan ke 0.');
                  } else {
                    await onResetTemplate();
                    setFeedback('Contoh data sekolah berhasil dimuat.');
                  }
                  setConfirmReset(null);
                }}
                className="min-h-[40px] flex-1 sm:flex-initial rounded-xl bg-rose-600 px-4 font-semibold text-white hover:bg-rose-700"
              >
                {confirmReset === 'zero' ? 'Ya, Kosongkan' : 'Ya, Muat Contoh'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(null)}
                className="min-h-[40px] flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-white px-4 font-semibold text-slate-700"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

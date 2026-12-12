import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  DatabaseBackup,
  Download,
  FileJson,
  HardDriveDownload,
  HardDriveUpload,
  Package,
  RotateCcw,
  Search,
  Sheet,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import {
  ActivityCategory,
  ActivityLog,
  AppSettings,
  FullBackupData,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
  UserRole,
} from '../types/inventory';
import { parseFullDatabaseFromExcelFile } from '../lib/excelImportExport';
import { getPhotoSyncStats } from '../lib/googleSheetsSimple';
import { ROLE_META } from '../lib/roles';

interface BackupRestoreViewProps {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  activityLogs?: ActivityLog[];
  users?: StoredUserRecord[];
  lastBackupAt: string | null;
  onExportBackup: () => void;
  onImportBackup: (data: FullBackupData, mode: 'replace' | 'merge') => Promise<void>;
  onClearAllToZero: () => Promise<void>;
  onResetTemplate: () => Promise<void>;
  onOpenGoogleSheets: () => void;
  onClearActivityLogs?: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

const ACTIVITY_CATEGORY_LABELS: {
  id: 'all' | ActivityCategory;
  label: string;
  badgeClass: string;
}[] = [
  { id: 'all', label: 'Semua', badgeClass: 'bg-slate-100 text-slate-700' },
  { id: 'item', label: 'Aset', badgeClass: 'bg-indigo-100 text-indigo-800' },
  { id: 'room', label: 'Ruangan', badgeClass: 'bg-amber-100 text-amber-800' },
  { id: 'checklist', label: 'Checklist', badgeClass: 'bg-teal-100 text-teal-800' },
  { id: 'maintenance', label: 'Perawatan', badgeClass: 'bg-sky-100 text-sky-800' },
  { id: 'report', label: 'Laporan', badgeClass: 'bg-violet-100 text-violet-800' },
  { id: 'sync', label: 'Sinkronisasi', badgeClass: 'bg-emerald-100 text-emerald-800' },
  { id: 'user', label: 'Pengguna', badgeClass: 'bg-fuchsia-100 text-fuchsia-800' },
  { id: 'backup', label: 'Backup', badgeClass: 'bg-blue-100 text-blue-800' },
  { id: 'settings', label: 'Pengaturan', badgeClass: 'bg-rose-100 text-rose-800' },
  { id: 'auth', label: 'Akun Masuk', badgeClass: 'bg-slate-200 text-slate-800' },
];

export const BackupRestoreView: React.FC<BackupRestoreViewProps> = ({
  settings,
  locations,
  items,
  maintenanceLogs,
  activityLogs = [],
  users = [],
  lastBackupAt,
  onExportBackup,
  onImportBackup,
  onClearAllToZero,
  onResetTemplate,
  onOpenGoogleSheets,
  onClearActivityLogs,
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
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);
  const [clearingLogs, setClearingLogs] = useState(false);
  const [activitySearch, setActivitySearch] = useState('');
  const [activityCategory, setActivityCategory] = useState<'all' | ActivityCategory>('all');
  const [activityPage, setActivityPage] = useState(1);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = window.setTimeout(() => setErrorMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [errorMsg]);

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return activityLogs.filter((entry) => {
      if (activityCategory !== 'all' && entry.category !== activityCategory) return false;
      if (!q) return true;
      return (
        entry.userName.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        (entry.targetName || '').toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q)
      );
    });
  }, [activityLogs, activitySearch, activityCategory]);

  const PAGE_SIZE = 15;
  const totalActivityPages = Math.max(1, Math.ceil(filteredActivities.length / PAGE_SIZE));
  const safeActivityPage = Math.min(activityPage, totalActivityPages);
  const pagedActivities = useMemo(() => {
    const start = (safeActivityPage - 1) * PAGE_SIZE;
    return filteredActivities.slice(start, start + PAGE_SIZE);
  }, [filteredActivities, safeActivityPage]);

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
        activityLogs,
        users,
      };
      return formatBytes(new Blob([JSON.stringify(payload)]).size);
    } catch {
      return '-';
    }
  }, [settings, locations, items, maintenanceLogs, activityLogs, users]);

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
            activityLogs: parsed.hasActivitiesTab ? parsed.activityLogs : undefined,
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
          activityLogs: Array.isArray(parsed.activityLogs)
            ? parsed.activityLogs
            : undefined,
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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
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

          <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-teal-900">
              <ClipboardList className="h-3.5 w-3.5 text-teal-700" />
              <span>Log Aktivitas</span>
            </div>
            <p className="mt-1 font-mono-tabular text-xl font-bold text-slate-900">
              {activityLogs.length}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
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
              <li>• Rekam jejak aktivitas operasional (<code>Log_Aktivitas</code>)</li>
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
                  Mendukung file backup JSON maupun Spreadsheet Excel (.xlsx) 6-Tab (termasuk Log_Aktivitas). Pratinjau data tampil sebelum disimpan.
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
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
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-mono-tabular text-lg font-bold text-slate-900">
                {pendingBackup.data.activityLogs?.length ?? 0}
              </p>
              <p className="text-[11px] text-slate-500">Log Aktivitas</p>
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

      {/* Riwayat Aktivitas Aplikasi (Log_Aktivitas) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 shrink-0">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Riwayat Aktivitas Aplikasi (<code>Log_Aktivitas</code>)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Jejak audit operasional pengguna yang tersimpan lokal dan ikut tersinkron ke tab <code>Log_Aktivitas</code> Google Spreadsheet.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tabular rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 px-2.5 py-1 text-xs font-bold text-teal-800 dark:text-teal-200 whitespace-nowrap">
              {filteredActivities.length} dari {activityLogs.length} catatan
            </span>
            {onClearActivityLogs && activityLogs.length > 0 && !confirmClearLogs && (
              <button
                type="button"
                disabled={clearingLogs}
                onClick={() => setConfirmClearLogs(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan Log Aktivitas</span>
              </button>
            )}
          </div>
        </div>

        {confirmClearLogs && onClearActivityLogs && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 p-3.5 text-xs">
            <span className="font-semibold text-rose-800 dark:text-rose-200">
              Yakin ingin menghapus seluruh {activityLogs.length} catatan log aktivitas aplikasi (termasuk sinkronisasi ke database)?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={clearingLogs}
                onClick={async () => {
                  setClearingLogs(true);
                  setErrorMsg(null);
                  try {
                    await onClearActivityLogs();
                    setConfirmClearLogs(false);
                    setFeedback('Seluruh riwayat log aktivitas aplikasi berhasil dibersihkan.');
                  } catch (err) {
                    setErrorMsg(
                      err instanceof Error ? err.message : 'Gagal membersihkan log aktivitas.'
                    );
                  } finally {
                    setClearingLogs(false);
                  }
                }}
                className="min-h-[36px] rounded-lg bg-rose-600 px-3.5 font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {clearingLogs ? 'Menghapus...' : 'Ya, Hapus Semua Log'}
              </button>
              <button
                type="button"
                disabled={clearingLogs}
                onClick={() => setConfirmClearLogs(false)}
                className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3.5 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={activitySearch}
              onChange={(e) => {
                setActivitySearch(e.target.value);
                setActivityPage(1);
              }}
              placeholder="Cari nama pengguna, aksi, target aset/ruangan, atau detail..."
              className="min-h-[40px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ACTIVITY_CATEGORY_LABELS.map((cat) => {
            const active = activityCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActivityCategory(cat.id);
                  setActivityPage(1);
                }}
                className={`min-h-[32px] rounded-lg border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#00529B] bg-[#00529B] text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {pagedActivities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {activityLogs.length === 0
              ? 'Belum ada catatan aktivitas tersimpan pada perangkat ini.'
              : 'Tidak ada aktivitas yang cocok dengan filter pencarian.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            {pagedActivities.map((entry) => {
              const catMeta =
                ACTIVITY_CATEGORY_LABELS.find((c) => c.id === entry.category) ??
                ACTIVITY_CATEGORY_LABELS[0];
              const roleMeta = ROLE_META[entry.userRole as UserRole];
              return (
                <div
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-800/60"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${catMeta.badgeClass}`}
                      >
                        {catMeta.label}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {entry.action}
                      </span>
                      {entry.targetName && (
                        <span className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                          {entry.targetName}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                      {entry.details}
                    </p>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 text-[10px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                      <UserCheck className="h-3 w-3 text-[#00529B]" />
                      <span>{entry.userName}</span>
                      {roleMeta && (
                        <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${roleMeta.badgeClass}`}>
                          {roleMeta.shortLabel}
                        </span>
                      )}
                    </span>
                    <span className="font-mono-tabular whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString('id-ID', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalActivityPages > 1 && (
          <div className="flex items-center justify-between gap-2 pt-1 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-mono-tabular">
              Halaman {safeActivityPage} / {totalActivityPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeActivityPage <= 1}
                onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={safeActivityPage >= totalActivityPages}
                onClick={() => setActivityPage((p) => Math.min(totalActivityPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                aria-label="Halaman berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>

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

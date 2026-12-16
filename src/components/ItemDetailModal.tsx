import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Copy,
  Edit3,
  ExternalLink,
  ImagePlus,
  Package,
  QrCode,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  InventoryItem,
  ItemCondition,
  LocationRoom,
  MaintenanceLog,
  MaintenanceType,
} from '../types/inventory';
import {
  compressImageFile,
  formatDateID,
  formatRupiah,
  generateId,
  getMaintenanceStatus,
  parseNominalInput,
  todayISO,
} from '../lib/utils';
import { resolveAssetPhotoSrc } from '../lib/googleSheetsSimple';

interface ItemDetailModalProps {
  item: InventoryItem | null;
  room: LocationRoom | undefined;
  logs: MaintenanceLog[];
  reminderDaysBefore: number;
  onClose: () => void;
  onEdit: (item: InventoryItem) => void;
  onCopy: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
  onShowQR: (item: InventoryItem) => void;
  onPrintMaintenanceCard?: (item: InventoryItem) => Promise<void> | void;
  onUpdateItemPhoto: (item: InventoryItem, photoDataUrl: string | null) => Promise<void>;
  onRecordMaintenance: (log: MaintenanceLog, updatedItem: InventoryItem) => Promise<void>;
  canEdit?: boolean;
  canDelete?: boolean;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  room,
  logs,
  reminderDaysBefore,
  onClose,
  onEdit,
  onCopy,
  onDelete,
  onShowQR,
  onPrintMaintenanceCard,
  onUpdateItemPhoto,
  onRecordMaintenance,
  canEdit = true,
  canDelete = true,
}) => {
  const [showLogForm, setShowLogForm] = useState(false);
  const [logDate, setLogDate] = useState(todayISO());
  const [logType, setLogType] = useState<MaintenanceType>('Rutin');
  const [technician, setTechnician] = useState('');
  const [costText, setCostText] = useState('');
  const [costNum, setCostNum] = useState(0);
  const [resultCondition, setResultCondition] = useState<ItemCondition>('Baik');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  useEffect(() => {
    if (!photoError) return;
    const t = window.setTimeout(() => setPhotoError(null), 5000);
    return () => window.clearTimeout(t);
  }, [photoError]);

  if (!item) return null;

  const resolvedPhotoSrc = resolveAssetPhotoSrc(item);

  const itemLogs = logs
    .filter((l) => l.itemId === item.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const mStatus = getMaintenanceStatus(item, reminderDaysBefore);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const compressed = await compressImageFile(file, 800, 0.78);
      await onUpdateItemPhoto(item, compressed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal memperbarui foto aset.');
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      await onUpdateItemPhoto(item, null);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Gagal menghapus foto aset.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const log: MaintenanceLog = {
        id: generateId('log'),
        itemId: item.id,
        date: logDate || todayISO(),
        type: logType,
        technician: technician.trim() || '-',
        cost: costNum,
        resultCondition,
        notes: notes.trim() || 'Perawatan rutin selesai dilaksanakan.',
        createdAt: new Date().toISOString(),
      };

      const baseDate = new Date(`${log.date}T00:00:00`);
      let nextDate: string | null = item.nextMaintenanceDate;
      if (item.maintenanceIntervalDays > 0) {
        baseDate.setDate(baseDate.getDate() + item.maintenanceIntervalDays);
        const y = baseDate.getFullYear();
        const m = String(baseDate.getMonth() + 1).padStart(2, '0');
        const d = String(baseDate.getDate()).padStart(2, '0');
        nextDate = `${y}-${m}-${d}`;
      }

      const updatedItem: InventoryItem = {
        ...item,
        condition: resultCondition,
        lastMaintenanceDate: log.date,
        nextMaintenanceDate: nextDate,
        updatedAt: new Date().toISOString(),
      };

      await onRecordMaintenance(log, updatedItem);
      setShowLogForm(false);
      setTechnician('');
      setCostText('');
      setCostNum(0);
      setNotes('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono-tabular text-xs font-semibold text-[#00529B]">
                {item.code}
              </p>
              {item.foundationCode && (
                <span className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-indigo-700">
                  Kode Yayasan: {item.foundationCode}
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900 truncate">
              {item.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup detail aset"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-6">
          {/* Top Summary & Photo */}
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="w-full sm:w-48 shrink-0 space-y-2">
              {resolvedPhotoSrc ? (
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <img
                    src={resolvedPhotoSrc}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-44 w-full object-cover"
                  />
                  {canEdit && (
                    <button
                      type="button"
                      disabled={photoBusy}
                      onClick={() => void handleRemovePhoto()}
                      className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/75 text-white hover:bg-slate-900"
                      aria-label="Hapus foto aset"
                      title="Hapus foto"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                  <Package className="h-9 w-9 text-[#00529B]/60" />
                  <span className="text-xs font-medium text-slate-500 px-3 text-center">
                    {photoBusy ? 'Menyimpan foto...' : 'Belum ada foto aset'}
                  </span>
                </div>
              )}

              {item.drivePhotoFileId ? (
                <div className="flex items-center justify-between gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-800">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                    <span>Tersimpan di Drive</span>
                  </span>
                  <a
                    href={`https://drive.google.com/file/d/${item.drivePhotoFileId}/view`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[#00529B] hover:underline shrink-0"
                  >
                    <span>Buka</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              ) : item.photoDataUrl ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-900 text-center">
                  Siap dikirim 1 foto ke Google Drive
                </div>
              ) : null}

              {canEdit && (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                      <Camera className="h-3.5 w-3.5 text-[#00529B] shrink-0" />
                      <span>Kamera</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        disabled={photoBusy}
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                    </label>
                    <label className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                      <ImagePlus className="h-3.5 w-3.5 text-[#00529B] shrink-0" />
                      <span>Galeri</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={photoBusy}
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <span className="text-[10px] text-slate-400 block text-center mt-1">
                    Maksimal 5 MB per foto
                  </span>
                </>
              )}
              {photoError && (
                <p className="text-[11px] font-medium text-rose-600">{photoError}</p>
              )}
            </div>

            <div className="flex-1 space-y-3">
              <div className="text-sm text-slate-600">
                <span className="font-semibold text-slate-900">{item.brandModel || 'Tanpa keterangan merek'}</span>
                <span className="mx-1.5 text-slate-300">·</span>
                <span>{item.category}</span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm border-y border-slate-100 py-3">
                <div>
                  <p className="text-xs text-slate-500">Kode Inventaris</p>
                  <p className="font-semibold font-mono-tabular text-[#00529B]">
                    {item.code}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kode Yayasan</p>
                  <p className="font-semibold font-mono-tabular text-slate-900">
                    {item.foundationCode?.trim() || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Lokasi Ruangan</p>
                  <p className="font-semibold text-slate-900">
                    {room ? room.name : 'Tidak diketahui'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Jumlah</p>
                  <p className="font-semibold font-mono-tabular text-slate-900">
                    {item.quantity} {item.unit}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kondisi</p>
                  <p
                    className={`font-semibold ${
                      item.condition === 'Baik'
                        ? 'text-emerald-700'
                        : item.condition === 'Perlu Perawatan'
                        ? 'text-amber-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {item.condition}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total Nilai Aset</p>
                  <p className="font-semibold font-mono-tabular text-slate-900">
                    {item.isLegacyAsset && item.unitPrice === 0
                      ? 'Aset Lama (Rp 0)'
                      : formatRupiah(item.quantity * item.unitPrice)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>Perolehan: {formatDateID(item.acquiredDate)}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Jadwal Servis:{' '}
                  <strong
                    className={
                      mStatus.urgency === 'overdue'
                        ? 'text-rose-700'
                        : mStatus.urgency === 'due-soon'
                        ? 'text-amber-700'
                        : 'text-slate-900'
                    }
                  >
                    {item.nextMaintenanceDate
                      ? `${formatDateID(item.nextMaintenanceDate)} (${mStatus.label})`
                      : 'Tidak dijadwalkan'}
                  </strong>
                </span>
              </div>

              {item.notes && (
                <p className="text-xs leading-relaxed text-slate-600">
                  {item.notes}
                </p>
              )}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowLogForm((v) => !v)}
                className="flex-1 min-w-[120px] inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#00529B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#003B73] transition-colors"
              >
                <Wrench className="h-4 w-4 shrink-0" />
                <span>Perawatan</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onShowQR(item)}
              className="flex-1 min-w-[100px] inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <QrCode className="h-4 w-4 text-[#00529B] shrink-0" />
              <span>Label QR</span>
            </button>
            {onPrintMaintenanceCard && (
              <button
                type="button"
                onClick={() => void onPrintMaintenanceCard(item)}
                className="flex-1 min-w-[115px] inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 dark:!border-amber-800/70 dark:!bg-amber-950/55 px-3 py-2 text-xs font-semibold text-amber-800 dark:!text-amber-200 hover:bg-amber-100 dark:hover:!bg-amber-900/60"
              >
                <ClipboardList className="h-4 w-4 text-amber-700 dark:!text-amber-300 shrink-0" />
                <span>Kartu Servis</span>
              </button>
            )}
            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onCopy(item);
                  }}
                  className="flex-1 min-w-[100px] inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-[#00529B] hover:bg-blue-100"
                >
                  <Copy className="h-4 w-4 shrink-0" />
                  <span>Salin</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(item);
                  }}
                  className="flex-1 min-w-[90px] inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-4 w-4 text-slate-600 shrink-0" />
                  <span>Edit</span>
                </button>
              </>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(item)}
                className="flex-1 min-w-[90px] inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span>Hapus</span>
              </button>
            )}
          </div>

          {/* Record Maintenance Inline Form */}
          {canEdit && showLogForm && (
            <form
              onSubmit={handleSaveMaintenance}
              className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900">
                Catat Pelaksanaan Perawatan / Servis
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Servis
                  </label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Tindakan
                  </label>
                  <select
                    value={logType}
                    onChange={(e) => setLogType(e.target.value as MaintenanceType)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="Rutin">Perawatan Rutin</option>
                    <option value="Perbaikan">Perbaikan</option>
                    <option value="Inspeksi">Inspeksi Kondisi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kondisi Setelah Servis
                  </label>
                  <select
                    value={resultCondition}
                    onChange={(e) => setResultCondition(e.target.value as ItemCondition)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="Baik">Baik</option>
                    <option value="Perlu Perawatan">Perlu Perawatan</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Petugas / Teknisi
                  </label>
                  <input
                    type="text"
                    value={technician}
                    onChange={(e) => setTechnician(e.target.value)}
                    placeholder="Nama petugas atau vendor servis"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Biaya Perawatan (Rp)
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 text-xs font-semibold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={costText}
                      onChange={(e) => {
                        const parsed = parseNominalInput(e.target.value);
                        setCostText(parsed.display);
                        setCostNum(parsed.numeric);
                      }}
                      placeholder="0"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm font-mono-tabular"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Hasil Tindakan
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Filter AC sudah dicuci dan dingin kembali"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowLogForm(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] rounded-xl bg-[#00529B] px-4 text-xs font-semibold text-white hover:bg-[#003B73]"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Log & Perbarui Jadwal'}
                </button>
              </div>
            </form>
          )}

          {/* Maintenance History Timeline */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Riwayat Perawatan ({itemLogs.length})
              </h3>
            </div>
            {itemLogs.length === 0 ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
                Belum ada riwayat perawatan tercatat untuk aset ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {itemLogs.map((log) => (
                  <div key={log.id} className="p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                        <Calendar className="h-3.5 w-3.5 text-[#00529B]" />
                        <span>{formatDateID(log.date)}</span>
                        <span className="text-slate-300">·</span>
                        <span>{log.type}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-emerald-700">{log.resultCondition}</span>
                      </div>
                      <span className="font-mono-tabular text-xs text-slate-600">
                        {log.cost > 0 ? formatRupiah(log.cost) : 'Rp 0'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{log.notes}</p>
                    <p className="text-[11px] text-slate-400">
                      Petugas: {log.technician}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

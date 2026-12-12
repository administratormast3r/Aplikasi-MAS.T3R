import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  MapPin,
  Search,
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
  addDaysISO,
  formatDateID,
  formatRupiah,
  generateId,
  getMaintenanceStatus,
  parseNominalInput,
  todayISO,
} from '../lib/utils';

interface QuickMaintenanceModalProps {
  isOpen: boolean;
  items: InventoryItem[];
  locations: LocationRoom[];
  reminderDaysBefore: number;
  initialItem: InventoryItem | null;
  defaultTechnician?: string;
  onClose: () => void;
  onSave: (log: MaintenanceLog, updatedItem: InventoryItem) => Promise<void>;
}

const MAINTENANCE_TYPES: MaintenanceType[] = ['Rutin', 'Perbaikan', 'Inspeksi'];
const RESULT_CONDITIONS: ItemCondition[] = [
  'Baik',
  'Perlu Perawatan',
  'Rusak Ringan',
  'Rusak Berat',
];

export const QuickMaintenanceModal: React.FC<QuickMaintenanceModalProps> = ({
  isOpen,
  items,
  locations,
  reminderDaysBefore,
  initialItem,
  defaultTechnician,
  onClose,
  onSave,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [pickingAsset, setPickingAsset] = useState<boolean>(true);
  const [assetQuery, setAssetQuery] = useState<string>('');
  const [urgencyScope, setUrgencyScope] = useState<'ALL' | 'URGENT'>('ALL');

  const [logDate, setLogDate] = useState<string>(() => todayISO());
  const [logType, setLogType] = useState<MaintenanceType>('Rutin');
  const [resultCondition, setResultCondition] = useState<ItemCondition>('Baik');
  const [technician, setTechnician] = useState<string>('');
  const [costText, setCostText] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );

  const sortedAssets = useMemo(() => {
    const rank: Record<string, number> = {
      overdue: 0,
      'due-soon': 1,
      scheduled: 2,
      none: 3,
    };
    return [...items].sort((a, b) => {
      const sa = getMaintenanceStatus(a, reminderDaysBefore);
      const sb = getMaintenanceStatus(b, reminderDaysBefore);
      const diff = (rank[sa.urgency] ?? 9) - (rank[sb.urgency] ?? 9);
      if (diff !== 0) return diff;
      const da = a.nextMaintenanceDate ?? '9999-12-31';
      const db = b.nextMaintenanceDate ?? '9999-12-31';
      return da.localeCompare(db) || a.name.localeCompare(b.name, 'id');
    });
  }, [items, reminderDaysBefore]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setAssetQuery('');
    setUrgencyScope('ALL');
    setLogDate(todayISO());
    setLogType('Rutin');
    setTechnician('');
    setCostText('');
    setNotes('');

    if (initialItem) {
      setSelectedItemId(initialItem.id);
      setResultCondition(
        initialItem.condition === 'Baik' ? 'Baik' : initialItem.condition
      );
      setPickingAsset(false);
    } else {
      const firstId = sortedAssets[0]?.id ?? '';
      setSelectedItemId(firstId);
      setResultCondition('Baik');
      setPickingAsset(true);
    }
  }, [isOpen, initialItem, defaultTechnician, sortedAssets]);

  const filteredAssets = useMemo(() => {
    const q = assetQuery.trim().toLowerCase();
    return sortedAssets.filter((item) => {
      const status = getMaintenanceStatus(item, reminderDaysBefore);
      if (
        urgencyScope === 'URGENT' &&
        status.urgency !== 'overdue' &&
        status.urgency !== 'due-soon' &&
        item.condition === 'Baik'
      ) {
        return false;
      }
      if (!q) return true;
      const roomName = locationMap.get(item.locationId)?.name.toLowerCase() ?? '';
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.brandModel.toLowerCase().includes(q) ||
        roomName.includes(q)
      );
    });
  }, [sortedAssets, assetQuery, urgencyScope, reminderDaysBefore, locationMap]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  useEffect(() => {
    if (!errorMsg) return;
    const t = window.setTimeout(() => setErrorMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [errorMsg]);

  if (!isOpen) return null;

  const selectedRoom = selectedItem ? locationMap.get(selectedItem.locationId) : undefined;
  const parsedCost = parseNominalInput(costText).numeric;
  const previewNextDate =
    selectedItem && selectedItem.maintenanceIntervalDays > 0
      ? addDaysISO(logDate || todayISO(), selectedItem.maintenanceIntervalDays)
      : selectedItem?.nextMaintenanceDate ?? null;

  const handleSelectAsset = (asset: InventoryItem) => {
    setSelectedItemId(asset.id);
    setPickingAsset(false);
    setResultCondition('Baik');
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) {
      setErrorMsg('Pilih aset yang akan dicatat perawatannya terlebih dahulu.');
      setPickingAsset(true);
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const cleanDate = logDate || todayISO();
      const nextDate =
        selectedItem.maintenanceIntervalDays > 0
          ? addDaysISO(cleanDate, selectedItem.maintenanceIntervalDays)
          : selectedItem.nextMaintenanceDate;

      const log: MaintenanceLog = {
        id: generateId('log'),
        itemId: selectedItem.id,
        date: cleanDate,
        type: logType,
        technician: technician.trim() || '-',
        cost: parsedCost,
        resultCondition,
        notes: notes.trim() || `Perawatan (${logType}) dicatat cepat dari menu Aset.`,
        createdAt: new Date().toISOString(),
      };

      const updatedItem: InventoryItem = {
        ...selectedItem,
        condition: resultCondition,
        lastMaintenanceDate: cleanDate,
        nextMaintenanceDate: nextDate,
        updatedAt: new Date().toISOString(),
      };

      await onSave(log, updatedItem);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan catatan perawatan aset.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-xl rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[92dvh] flex flex-col pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 sm:hidden shrink-0">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-emerald-100 dark:border-slate-800 bg-emerald-50/80 dark:bg-slate-800/80 px-5 py-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Wrench className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                Input Cepat Perawatan / Servis Aset
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                Catat pekerjaan servis &amp; perbarui jadwal langsung (teknisi internal maupun pihak ke-3)
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup dialog catat servis"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-100 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* Selected Asset Banner or Asset Picker */}
          {selectedItem && !pickingAsset ? (
            <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 p-3.5 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono-tabular text-[11px] font-bold text-[#00529B] dark:text-blue-300 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-md border border-blue-200 dark:border-blue-700">
                    {selectedItem.code}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      selectedItem.condition === 'Baik'
                        ? 'bg-emerald-100 text-emerald-800'
                        : selectedItem.condition === 'Perlu Perawatan'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    Kondisi Saat Ini: {selectedItem.condition}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 break-words">
                  {selectedItem.name}
                  {selectedItem.brandModel ? ` (${selectedItem.brandModel})` : ''}
                </p>
                <p className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <MapPin className="h-3 w-3 shrink-0 text-[#00529B]" />
                  <span>{selectedRoom?.name ?? 'Tanpa Ruangan'}</span>
                  <span>·</span>
                  <span>
                    {selectedItem.maintenanceIntervalDays > 0
                      ? `Interval: ${selectedItem.maintenanceIntervalDays} hari`
                      : 'Tanpa jadwal rutin'}
                  </span>
                </p>
              </div>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPickingAsset(true)}
                  className="shrink-0 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-[#00529B] dark:text-blue-300 hover:bg-blue-100"
                >
                  Ganti Aset
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Pilih Aset yang Diservis ({filteredAssets.length})
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setUrgencyScope('ALL')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                      urgencyScope === 'ALL'
                        ? 'border-[#00529B] bg-[#00529B] text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Semua Aset
                  </button>
                  <button
                    type="button"
                    onClick={() => setUrgencyScope('URGENT')}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                      urgencyScope === 'URGENT'
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Mendesak / Rusak
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={assetQuery}
                  onChange={(e) => setAssetQuery(e.target.value)}
                  placeholder="Cari nama barang, kode aset, merek, atau ruangan..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                {filteredAssets.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-slate-500">
                    Tidak ada aset yang cocok.
                  </p>
                ) : (
                  filteredAssets.slice(0, 50).map((asset) => {
                    const rm = locationMap.get(asset.locationId);
                    const st = getMaintenanceStatus(asset, reminderDaysBefore);
                    const active = asset.id === selectedItemId;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => handleSelectAsset(asset)}
                        className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-emerald-50/70 dark:hover:bg-slate-800 transition-colors ${
                          active ? 'bg-emerald-50 dark:bg-emerald-950/40' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {asset.name}{' '}
                            <span className="font-mono-tabular font-semibold text-[#00529B] dark:text-blue-300">
                              ({asset.code})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {rm?.name ?? 'Tanpa Ruangan'} · {asset.condition}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            st.urgency === 'overdue'
                              ? 'bg-rose-100 text-rose-800'
                              : st.urgency === 'due-soon'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {st.urgency === 'overdue'
                            ? 'Overdue'
                            : st.urgency === 'due-soon'
                            ? 'Due Soon'
                            : 'Aman'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Form Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Tanggal Perawatan / Servis
              </label>
              <input
                type="date"
                required
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Jenis Tindakan
              </label>
              <select
                value={logType}
                onChange={(e) => setLogType(e.target.value as MaintenanceType)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {MAINTENANCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Kondisi Setelah Servis
              </label>
              <select
                value={resultCondition}
                onChange={(e) => setResultCondition(e.target.value as ItemCondition)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {RESULT_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Petugas / Teknisi
              </label>
              <input
                type="text"
                value={technician}
                onChange={(e) => setTechnician(e.target.value)}
                placeholder="Nama teknisi / vendor pihak ke-3 (opsional)"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Biaya Perawatan (Rp){' '}
                <span className="font-normal text-slate-400">(opsional, 0 jika swakelola)</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={costText}
                onChange={(e) => setCostText(e.target.value)}
                placeholder="Contoh: 150000"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
              {parsedCost > 0 && (
                <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 font-mono-tabular">
                  Terbaca: {formatRupiah(parsedCost)}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Catatan Pekerjaan / Hasil Servis
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Pembersihan filter AC, penggantian lampu proyektor, atau pengecekan rutin..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Schedule Info Preview */}
          {selectedItem && (
            <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3.5 py-2.5 text-[11px] text-blue-900 dark:text-blue-200">
              <CalendarClock className="h-4 w-4 shrink-0 text-[#00529B] mt-0.5" />
              <div>
                {selectedItem.maintenanceIntervalDays > 0 && previewNextDate ? (
                  <span>
                    Jadwal servis berikutnya otomatis diperbarui menjadi{' '}
                    <strong className="font-mono-tabular">
                      {formatDateID(previewNextDate)}
                    </strong>{' '}
                    (+{selectedItem.maintenanceIntervalDays} hari dari tanggal servis).
                  </span>
                ) : (
                  <span>
                    Aset ini belum memiliki interval servis rutin; tanggal servis terakhir &amp; kondisi tetap tercatat di riwayat perawatan.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedItem}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{submitting ? 'Menyimpan...' : 'Simpan Perawatan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

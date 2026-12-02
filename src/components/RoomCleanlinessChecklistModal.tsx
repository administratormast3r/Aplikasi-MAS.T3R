import React, { useState } from 'react';
import { ClipboardCheck, Download, X } from 'lucide-react';
import { AppSettings, LocationRoom } from '../types/inventory';
import { exportRoomCleanlinessChecklistPDF } from '../lib/cleanlinessChecklist';

interface RoomCleanlinessChecklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  locations: LocationRoom[];
  settings: AppSettings;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const RoomCleanlinessChecklistModal: React.FC<RoomCleanlinessChecklistModalProps> = ({
  isOpen,
  onClose,
  locations,
  settings,
  onNotify,
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState<string>(locations[0]?.id || '');
  const [monthTitle, setMonthTitle] = useState<string>(() => {
    const d = new Date();
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `Bulan: ${months[d.getMonth()]} ${d.getFullYear()}`;
  });
  const [generating, setGenerating] = useState(false);

  if (!isOpen) return null;

  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    const room = locations.find((l) => l.id === selectedRoomId);
    if (!room) {
      onNotify('Pilih ruangan terlebih dahulu.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const filename = await exportRoomCleanlinessChecklistPDF(room, settings, monthTitle.trim() || 'Bulan: ................................. 2026');
      onNotify(`Form Checklist Kebersihan PDF berhasil diunduh: ${filename}`, 'success');
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat PDF checklist kebersihan.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 sm:hidden">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-teal-100 dark:border-slate-800 bg-teal-50/80 dark:bg-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Cetak Form Checklist Kebersihan Ruangan A4
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Siap bingkai &amp; diisi manual setiap hari oleh petugas piket
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-teal-100 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleDownload} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Pilih Ruangan *
            </label>
            <select
              required
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            >
              {locations.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} ({room.code}) - {room.category} ({room.floor})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Keterangan Bulan / Periode (Tampil di Header Form) *
            </label>
            <input
              type="text"
              required
              value={monthTitle}
              onChange={(e) => setMonthTitle(e.target.value)}
              placeholder="Contoh: Bulan: Desember 2026"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/40 p-3 text-[11px] text-teal-900 dark:text-teal-200 space-y-1">
            <p className="font-bold">Informasi Cetak:</p>
            <p>
              Dokumen dicetak dalam orientasi <strong>A4 Portrait</strong> dengan bingkai tepi ganda, mencakup tabel pengecekan kebersihan harian tanggal 1 s.d. 31, instruksi pengisian manual, serta kotak tanda tangan petugas piket, PIC ruangan, dan Kepala Sekolah/Wakasek Sarpras.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              disabled={generating}
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={generating || locations.length === 0}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>{generating ? 'Membuat PDF...' : 'Unduh PDF Checklist A4'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

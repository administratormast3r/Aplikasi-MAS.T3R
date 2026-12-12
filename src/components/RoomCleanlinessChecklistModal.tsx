import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  Check,
  ClipboardCheck,
  Download,
  Edit3,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AppSettings, LocationRoom } from '../types/inventory';
import {
  exportBatchRoomCleanlinessChecklistPDF,
  exportRoomCleanlinessChecklistPDF,
  formatMonthYearHeaderLabel,
  getCurrentYearMonthValue,
  getDaysInMonthFromYYYYMM,
} from '../lib/cleanlinessChecklist';
import {
  CLEANLINESS_TEMPLATES,
  CleanlinessTemplateId,
  detectChecklistTemplateForRoom,
  getCleanlinessTemplateById,
} from '../lib/cleanlinessTemplates';
import { sortLocationsByNumber } from '../lib/utils';

export type ChecklistPrintScope = 'single' | 'selected' | 'all';

interface RoomCleanlinessChecklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  locations: LocationRoom[];
  settings: AppSettings;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  initialScope?: ChecklistPrintScope;
  initialSelectedRoomIds?: string[];
  onPrinted?: (info: {
    scope: ChecklistPrintScope;
    rooms: LocationRoom[];
    monthValue: string;
    monthTitle: string;
    daysInMonth: number;
    filename: string;
    templateLabel: string;
  }) => void;
}

export const RoomCleanlinessChecklistModal: React.FC<RoomCleanlinessChecklistModalProps> = ({
  isOpen,
  onClose,
  locations,
  settings,
  onNotify,
  initialScope = 'single',
  initialSelectedRoomIds = [],
  onPrinted,
}) => {
  const sortedLocations = useMemo(
    () => sortLocationsByNumber(locations),
    [locations]
  );

  const [scope, setScope] = useState<ChecklistPrintScope>(initialScope);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(sortedLocations[0]?.id || '');
  const [selectedMultiRoomIds, setSelectedMultiRoomIds] = useState<Set<string>>(() => new Set());
  const [multiSearch, setMultiSearch] = useState('');
  const [selectedTemplateMode, setSelectedTemplateMode] = useState<'auto' | CleanlinessTemplateId>('auto');
  const [monthValue, setMonthValue] = useState<string>(() => getCurrentYearMonthValue());
  const [monthTitle, setMonthTitle] = useState<string>(() =>
    formatMonthYearHeaderLabel(getCurrentYearMonthValue())
  );
  const [showEditor, setShowEditor] = useState(false);
  const [draftItems, setDraftItems] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  // Sync incoming scope & selection whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    const validIds = new Set(sortedLocations.map((l) => l.id));
    const filteredInitial = initialSelectedRoomIds.filter((id) => validIds.has(id));

    setScope(initialScope);
    if (filteredInitial.length > 0) {
      setSelectedRoomId(filteredInitial[0]);
      setSelectedMultiRoomIds(new Set(filteredInitial));
    } else if (sortedLocations.length > 0) {
      if (!selectedRoomId || !validIds.has(selectedRoomId)) {
        setSelectedRoomId(sortedLocations[0].id);
      }
      setSelectedMultiRoomIds((prev) => {
        const kept = Array.from(prev).filter((id) => validIds.has(id));
        return kept.length > 0 ? new Set(kept) : new Set([sortedLocations[0].id]);
      });
    }
    setMultiSearch('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialScope, initialSelectedRoomIds.join(','), sortedLocations.length]);

  const daysInMonth = useMemo(() => getDaysInMonthFromYYYYMM(monthValue), [monthValue]);

  const selectedRoom = useMemo(
    () => sortedLocations.find((l) => l.id === selectedRoomId) ?? sortedLocations[0],
    [sortedLocations, selectedRoomId]
  );

  const detectedTemplate = useMemo(
    () => detectChecklistTemplateForRoom(selectedRoom),
    [selectedRoom]
  );

  const activeTemplate = useMemo(
    () =>
      selectedTemplateMode === 'auto'
        ? detectedTemplate
        : getCleanlinessTemplateById(selectedTemplateMode),
    [selectedTemplateMode, detectedTemplate]
  );

  useEffect(() => {
    setDraftItems([...activeTemplate.items]);
  }, [activeTemplate]);

  const targetRooms = useMemo(() => {
    if (scope === 'all') return sortedLocations;
    if (scope === 'selected') {
      return sortedLocations.filter((room) => selectedMultiRoomIds.has(room.id));
    }
    return selectedRoom ? [selectedRoom] : [];
  }, [scope, sortedLocations, selectedMultiRoomIds, selectedRoom]);

  const filteredMultiRooms = useMemo(() => {
    const q = multiSearch.trim().toLowerCase();
    if (!q) return sortedLocations;
    return sortedLocations.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [sortedLocations, multiSearch]);

  if (!isOpen) return null;

  const isEditedFromTemplate =
    draftItems.length !== activeTemplate.items.length ||
    draftItems.some((item, idx) => item.trim() !== activeTemplate.items[idx]?.trim());

  const handleMonthPickerChange = (nextMonthVal: string) => {
    setMonthValue(nextMonthVal);
    if (nextMonthVal) {
      setMonthTitle(formatMonthYearHeaderLabel(nextMonthVal));
    }
  };

  const toggleMultiRoom = (roomId: string) => {
    setSelectedMultiRoomIds((prev) => {
      const next = new Set(prev);
      if (next.has(roomId)) next.delete(roomId);
      else next.add(roomId);
      return next;
    });
  };

  const handleItemChange = (index: number, value: string) => {
    setDraftItems((prev) => prev.map((it, i) => (i === index ? value : it)));
  };

  const handleResetItems = () => {
    setDraftItems([...activeTemplate.items]);
  };

  const isBatchAutoMode = targetRooms.length > 1 && selectedTemplateMode === 'auto';

  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetRooms.length === 0) {
      onNotify('Pilih minimal 1 ruangan untuk mencetak checklist.', 'error');
      return;
    }

    const cleanCustomItems = draftItems.map((it) => it.trim()).filter(Boolean);
    const resolvedHeader =
      monthTitle.trim() || formatMonthYearHeaderLabel(monthValue);

    setGenerating(true);
    try {
      const pdfOptions = {
        templateId: selectedTemplateMode,
        customItems:
          !isBatchAutoMode && cleanCustomItems.length > 0
            ? cleanCustomItems
            : undefined,
        monthYearValue: monthValue,
        daysInMonth,
      };

      const filename =
        targetRooms.length === 1
          ? await exportRoomCleanlinessChecklistPDF(
              targetRooms[0],
              settings,
              resolvedHeader,
              pdfOptions
            )
          : await exportBatchRoomCleanlinessChecklistPDF(
              targetRooms,
              settings,
              resolvedHeader,
              pdfOptions
            );

      const templateLabel = isBatchAutoMode
        ? 'Otomatis Sesuai Jenis Masing-Masing Ruang'
        : activeTemplate.shortLabel;

      onNotify(
        targetRooms.length === 1
          ? `Form Checklist ${activeTemplate.shortLabel} (${targetRooms[0].name} · ${daysInMonth} Hari) berhasil diunduh: ${filename}`
          : `PDF Checklist Kebersihan ${targetRooms.length} ruangan (${daysInMonth} hari) berhasil diunduh: ${filename}`,
        'success'
      );

      onPrinted?.({
        scope,
        rooms: targetRooms,
        monthValue,
        monthTitle: resolvedHeader,
        daysInMonth,
        filename,
        templateLabel,
      });

      onClose();
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal membuat PDF checklist kebersihan.',
        'error'
      );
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
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 sm:hidden">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-teal-100 dark:border-slate-800 bg-teal-50/80 dark:bg-slate-800 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                Cetak Form Checklist Kebersihan Ruangan A4
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Cetak 1 ruangan, ruangan terpilih, atau semua ruangan · Kolom tanggal otomatis sesuai bulan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-teal-100 dark:hover:bg-slate-700"
            aria-label="Tutup modal checklist kebersihan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleDownload} className="overflow-y-auto p-5 space-y-4">
          {/* Print Scope Switcher */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              Cakupan Ruangan yang Dicetak
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setScope('single')}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                  scope === 'single'
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50'
                }`}
              >
                1 Ruangan
              </button>
              <button
                type="button"
                onClick={() => setScope('selected')}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                  scope === 'selected'
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50'
                }`}
              >
                Ruangan Terpilih ({selectedMultiRoomIds.size})
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                  scope === 'all'
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50'
                }`}
              >
                Semua Ruangan ({locations.length})
              </button>
            </div>
          </div>

          {/* Room Selection based on Scope */}
          {scope === 'single' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Pilih Ruangan *
                </label>
                <select
                  required
                  value={selectedRoomId}
                  onChange={(e) => {
                    setSelectedRoomId(e.target.value);
                    setSelectedTemplateMode('auto');
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                >
                  {sortedLocations.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name} ({room.code}) - {room.category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Jenis Form Checklist Ruangan
                </label>
                <select
                  value={selectedTemplateMode}
                  onChange={(e) =>
                    setSelectedTemplateMode(e.target.value as 'auto' | CleanlinessTemplateId)
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                >
                  <option value="auto">
                    Otomatis Sesuai Ruangan ({detectedTemplate.shortLabel})
                  </option>
                  {CLEANLINESS_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {scope === 'selected' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Pilih Ruangan untuk Dicetak ({selectedMultiRoomIds.size} dari {locations.length})
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMultiRoomIds(new Set(locations.map((l) => l.id)))}
                    className="rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-50"
                  >
                    Pilih Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMultiRoomIds(new Set())}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={multiSearch}
                  onChange={(e) => setMultiSearch(e.target.value)}
                  placeholder="Cari nama, kode, atau kategori ruangan..."
                  className="min-h-[38px] w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="max-h-44 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-700/70 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                {filteredMultiRooms.length === 0 ? (
                  <p className="p-3 text-center text-xs text-slate-500">
                    Tidak ada ruangan yang cocok.
                  </p>
                ) : (
                  filteredMultiRooms.map((room) => {
                    const checked = selectedMultiRoomIds.has(room.id);
                    const tpl = detectChecklistTemplateForRoom(room);
                    return (
                      <label
                        key={room.id}
                        className={`flex items-center justify-between gap-2.5 px-3 py-2 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-teal-50/70 dark:bg-teal-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? 'border-teal-600 bg-teal-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMultiRoom(room.id)}
                            className="sr-only"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {room.name}{' '}
                              <span className="font-mono-tabular text-[11px] text-amber-700 dark:text-amber-300">
                                ({room.code})
                              </span>
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {room.category} · {room.floor || 'Lt. 1'}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-teal-100/80 dark:bg-teal-900/60 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:text-teal-200">
                          {tpl.shortLabel}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {scope === 'all' && (
            <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/35 p-3 flex items-center gap-3">
              <Building2 className="h-5 w-5 text-teal-700 dark:text-teal-300 shrink-0" />
              <div className="text-xs text-teal-950 dark:text-teal-100">
                <p className="font-bold">
                  Cetak Massal Semua Ruangan ({locations.length} Halaman A4 dalam 1 File PDF)
                </p>
                <p className="text-[11px] text-teal-800 dark:text-teal-300">
                  Setiap ruangan otomatis mendapat halaman A4 tersendiri sesuai urutannya.
                </p>
              </div>
            </div>
          )}

          {scope !== 'single' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Template Form untuk Cetak Massal
              </label>
              <select
                value={selectedTemplateMode}
                onChange={(e) =>
                  setSelectedTemplateMode(e.target.value as 'auto' | CleanlinessTemplateId)
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              >
                <option value="auto">
                  Otomatis Sesuai Jenis Masing-Masing Ruangan (Disarankan)
                </option>
                {CLEANLINESS_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    Seragamkan Semua: {tpl.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Month & Year Picker -> dynamically updates table columns (28/29/30/31) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="checklist-month-picker"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
              >
                <CalendarDays className="h-3.5 w-3.5 text-teal-600" />
                <span>Pilih Bulan &amp; Tahun (Sesuaikan Kolom Tanggal) *</span>
              </label>
              <input
                id="checklist-month-picker"
                type="month"
                required
                value={monthValue}
                onChange={(e) => handleMonthPickerChange(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
              <p className="mt-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                Jumlah hari otomatis: <strong>{daysInMonth} hari</strong> (Tabel 1–15 &amp; 16–{daysInMonth})
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Teks Keterangan Bulan di Header Form *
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
          </div>

          {/* Template Preview / Inline Customization */}
          <div className="rounded-xl border border-teal-200 dark:border-teal-900 bg-teal-50/55 dark:bg-teal-950/35 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900 dark:text-teal-200">
                <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>
                  {isBatchAutoMode
                    ? 'Aspek Pengecekan: Otomatis Mengikuti Jenis Tiap Ruangan'
                    : `Aspek Pengecekan: ${activeTemplate.label}`}
                </span>
              </div>
              {!isBatchAutoMode && (
                <div className="flex items-center gap-2">
                  {isEditedFromTemplate && (
                    <button
                      type="button"
                      onClick={handleResetItems}
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset Standar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowEditor((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-50"
                  >
                    <Edit3 className="h-3 w-3" />
                    <span>{showEditor ? 'Tutup Edit Poin' : 'Sesuaikan Poin'}</span>
                  </button>
                </div>
              )}
            </div>

            {isBatchAutoMode ? (
              <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                Dalam mode <strong>Otomatis</strong> cetak massal ({targetRooms.length} ruangan), setiap halaman PDF otomatis memilih poin checklist khusus sesuai fungsi ruangannya (misal Ruang Kelas, Lab Komputer, Lab IPA, Toilet, UKS, Kantor, dll.).
              </p>
            ) : showEditor ? (
              <div className="space-y-2 pt-1">
                {draftItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="w-5 text-center font-mono-tabular text-[11px] font-bold text-teal-800 dark:text-teal-300">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => handleItemChange(idx, e.target.value)}
                      className="min-h-[36px] flex-1 rounded-lg border border-teal-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                {draftItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ol>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-bold text-slate-800 dark:text-slate-100">Informasi Cetak A4:</p>
            <p>
              PDF dicetak dalam orientasi <strong>A4 Portrait</strong> berbingkai ganda dengan kop sekolah anti-tumpuk, tabel presisi tanggal <strong>1–15</strong> dan <strong>16–{daysInMonth}</strong> + kolom paraf, instruksi pengisian, serta 3 kolom tanda tangan ({targetRooms.length} halaman).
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
              disabled={generating || targetRooms.length === 0}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>
                {generating
                  ? 'Membuat PDF...'
                  : targetRooms.length > 1
                  ? `Unduh PDF (${targetRooms.length} Ruangan · ${daysInMonth} Hari)`
                  : `Unduh PDF Checklist A4 (${daysInMonth} Hari)`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

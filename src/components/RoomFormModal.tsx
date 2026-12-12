import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { LocationRoom, RoomCategory } from '../types/inventory';
import { DEFAULT_ROOM_CATEGORIES, DEFAULT_ROOM_FLOORS } from '../data/seedData';
import {
  extractHighestSequentialNumber,
  generateId,
  generateRoomCode,
} from '../lib/utils';
import {
  downloadRoomImportTemplate,
  ImportAssignedPrefixSummary,
  ImportCodeConflictEntry,
  parseRoomsFromExcelFile,
} from '../lib/excelImportExport';

interface RoomFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (room: LocationRoom, nextCounter?: number) => Promise<void>;
  onImportRooms?: (
    rooms: LocationRoom[],
    newCategories: string[],
    newFloors: string[],
    nextCounter?: number,
    conflictSummary?: {
      resolvedCount: number;
      assignedPrefixes: ImportAssignedPrefixSummary[];
    }
  ) => Promise<void>;
  initialRoom?: LocationRoom | null;
  copyFromRoom?: LocationRoom | null;
  existingCodes: string[];
  existingLocations?: LocationRoom[];
  roomCategories?: string[];
  roomFloors?: string[];
  existingFloors?: string[];
  roomCodePrefix?: string;
  roomCodeCounter?: number;
  onAddRoomCategory?: (newCategory: string) => Promise<void>;
  onAddRoomFloor?: (newFloor: string) => Promise<void>;
}

export const RoomFormModal: React.FC<RoomFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onImportRooms,
  initialRoom,
  copyFromRoom,
  existingCodes,
  existingLocations = [],
  roomCategories,
  roomFloors,
  existingFloors = [],
  roomCodePrefix = 'R',
  roomCodeCounter = 0,
  onAddRoomCategory,
  onAddRoomFloor,
}) => {
  const effectiveBaseCounter = useMemo(
    () =>
      Math.max(
        roomCodeCounter,
        extractHighestSequentialNumber(existingCodes, roomCodePrefix)
      ),
    [roomCodeCounter, existingCodes, roomCodePrefix]
  );

  const [entryMode, setEntryMode] = useState<'manual' | 'excel'>('manual');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<RoomCategory>('Kelas');
  const [floor, setFloor] = useState('Lantai 1');
  const [picName, setPicName] = useState('');
  const [notes, setNotes] = useState('');
  const [addingCat, setAddingCat] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');
  const [addingFloor, setAddingFloor] = useState(false);
  const [newFloorInput, setNewFloorInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Excel import state
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importFileObj, setImportFileObj] = useState<File | null>(null);
  const [allowDuplicateImport, setAllowDuplicateImport] = useState(false);
  const [importPreview, setImportPreview] = useState<{
    rooms: LocationRoom[];
    skippedRows: { rowNumber: number; reason: string }[];
    duplicateCount: number;
    newCategories: string[];
    newFloors: string[];
    nextRoomCodeCounter: number;
    codeConflicts: ImportCodeConflictEntry[];
    assignedPrefixes: ImportAssignedPrefixSummary[];
  } | null>(null);
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [parsingExcel, setParsingExcel] = useState(false);
  const prevOpenSessionRef = useRef<string | null>(null);

  const availableCategories = useMemo(() => {
    const base =
      roomCategories && roomCategories.length > 0
        ? roomCategories
        : DEFAULT_ROOM_CATEGORIES;
    const set = new Set(base);
    if (initialRoom?.category) set.add(initialRoom.category);
    if (copyFromRoom?.category) set.add(copyFromRoom.category);
    if (category) set.add(category);
    return Array.from(set);
  }, [roomCategories, initialRoom?.category, copyFromRoom?.category, category]);

  const availableFloors = useMemo(() => {
    const base =
      roomFloors && roomFloors.length > 0 ? roomFloors : DEFAULT_ROOM_FLOORS;
    const set = new Set<string>(base);
    for (const f of existingFloors) {
      if (f && f.trim()) set.add(f.trim());
    }
    if (initialRoom?.floor?.trim()) set.add(initialRoom.floor.trim());
    if (copyFromRoom?.floor?.trim()) set.add(copyFromRoom.floor.trim());
    if (floor?.trim()) set.add(floor.trim());
    return Array.from(set);
  }, [
    roomFloors,
    existingFloors,
    initialRoom?.floor,
    copyFromRoom?.floor,
    floor,
  ]);

  useEffect(() => {
    if (!isOpen) {
      prevOpenSessionRef.current = null;
      return;
    }
    const sessionKey = initialRoom
      ? `edit:${initialRoom.id}`
      : copyFromRoom
      ? `copy:${copyFromRoom.id}`
      : 'create';
    if (prevOpenSessionRef.current === sessionKey) {
      return;
    }
    prevOpenSessionRef.current = sessionKey;

    setEntryMode('manual');
    setErrorMsg(null);
    setAddingCat(false);
    setNewCatInput('');
    setAddingFloor(false);
    setNewFloorInput('');
    setImportFileName(null);
    setImportFileObj(null);
    setAllowDuplicateImport(false);
    setImportPreview(null);
    setTemplateNotice(null);

    if (initialRoom) {
      setCode(initialRoom.code);
      setName(initialRoom.name);
      setCategory(initialRoom.category);
      setFloor(initialRoom.floor || roomFloors?.[0] || DEFAULT_ROOM_FLOORS[0]);
      setPicName(initialRoom.picName || '');
      setNotes(initialRoom.notes);
    } else if (copyFromRoom) {
      setCode(generateRoomCode(existingCodes, roomCodePrefix, effectiveBaseCounter));
      setName(`${copyFromRoom.name} (Salinan)`);
      setCategory(copyFromRoom.category);
      setFloor(copyFromRoom.floor || roomFloors?.[0] || DEFAULT_ROOM_FLOORS[0]);
      setPicName(copyFromRoom.picName || '');
      setNotes(copyFromRoom.notes);
    } else {
      setCode(generateRoomCode(existingCodes, roomCodePrefix, effectiveBaseCounter));
      setName('');
      setCategory(roomCategories?.[0] || 'Kelas');
      setFloor(roomFloors?.[0] || DEFAULT_ROOM_FLOORS[0]);
      setPicName('');
      setNotes('');
    }
  }, [
    isOpen,
    initialRoom,
    copyFromRoom,
    existingCodes,
    roomCategories,
    roomFloors,
    roomCodePrefix,
    effectiveBaseCounter,
  ]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = window.setTimeout(() => setErrorMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    if (!templateNotice) return;
    const t = window.setTimeout(() => setTemplateNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [templateNotice]);

  if (!isOpen) return null;

  const handleConfirmAddCategory = async () => {
    const trimmed = newCatInput.trim();
    if (!trimmed) return;
    if (onAddRoomCategory) {
      await onAddRoomCategory(trimmed);
    }
    setCategory(trimmed);
    setNewCatInput('');
    setAddingCat(false);
  };

  const handleConfirmAddFloor = async () => {
    const trimmed = newFloorInput.trim();
    if (!trimmed) return;
    if (onAddRoomFloor) {
      await onAddRoomFloor(trimmed);
    }
    setFloor(trimmed);
    setNewFloorInput('');
    setAddingFloor(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      setErrorMsg('Kode dan nama ruangan wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      let resolvedCategory = category.trim() || 'Lainnya';
      if (addingCat && newCatInput.trim()) {
        resolvedCategory = newCatInput.trim();
        if (onAddRoomCategory) {
          await onAddRoomCategory(resolvedCategory);
        }
      }

      let resolvedFloor = floor.trim() || 'Lantai 1';
      if (addingFloor && newFloorInput.trim()) {
        resolvedFloor = newFloorInput.trim();
        if (onAddRoomFloor) {
          await onAddRoomFloor(resolvedFloor);
        }
      }

      const nowIso = new Date().toISOString();
      const room: LocationRoom = {
        id: initialRoom?.id ?? generateId('loc'),
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category: resolvedCategory,
        building: '',
        floor: resolvedFloor,
        picName: picName.trim(),
        notes: notes.trim(),
        createdAt: initialRoom?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      const seqFromCode = extractHighestSequentialNumber(
        [room.code],
        roomCodePrefix
      );
      const nextCounter = initialRoom
        ? undefined
        : Math.max(effectiveBaseCounter + 1, seqFromCode);
      await onSave(room, nextCounter);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan data ruangan.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setErrorMsg(null);
    try {
      const filename = await downloadRoomImportTemplate(
        availableCategories,
        availableFloors
      );
      setTemplateNotice(
        `Format Import Ruangan (${filename}) dengan dropdown validasi Referensi_Input berhasil diunduh.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat file template Excel ruangan.'
      );
    }
  };

  const runParseRoomExcelFile = async (
    file: File,
    opts?: { allowDuplicates?: boolean }
  ) => {
    setParsingExcel(true);
    setErrorMsg(null);
    setTemplateNotice(null);
    try {
      const result = await parseRoomsFromExcelFile(file, {
        existingCodes,
        existingLocations,
        defaultCategories: availableCategories,
        defaultFloors: availableFloors,
        roomCodePrefix,
        roomCodeCounter: effectiveBaseCounter,
        allowDuplicates: opts?.allowDuplicates ?? allowDuplicateImport,
      });
      setImportFileName(file.name);
      setImportFileObj(file);
      setImportPreview(result);
    } catch (err) {
      setImportFileName(null);
      setImportFileObj(null);
      setImportPreview(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membaca file Excel ruangan.'
      );
    } finally {
      setParsingExcel(false);
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await runParseRoomExcelFile(file);
  };

  const handleConfirmImportExcel = async () => {
    if (!importPreview || importPreview.rooms.length === 0 || !onImportRooms) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await onImportRooms(
        importPreview.rooms,
        importPreview.newCategories,
        importPreview.newFloors,
        importPreview.nextRoomCodeCounter,
        importPreview.codeConflicts.length > 0
          ? {
              resolvedCount: importPreview.codeConflicts.length,
              assignedPrefixes: importPreview.assignedPrefixes,
            }
          : undefined
      );
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengimpor data ruangan.'
      );
    } finally {
      setSaving(false);
    }
  };

  const showModeTabs = !initialRoom && !copyFromRoom && Boolean(onImportRooms);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-center justify-between border-b border-amber-100 bg-gradient-to-r from-amber-50/80 via-white to-white px-6 py-4 rounded-t-3xl sm:rounded-t-2xl">
          <div className="flex items-center gap-3 min-w-0">
            {copyFromRoom && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Copy className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">
                {initialRoom
                  ? 'Edit Data Ruangan'
                  : copyFromRoom
                  ? 'Salin Lokasi / Ruangan'
                  : 'Tambah Lokasi / Ruangan'}
              </h2>
              <p className="text-xs text-slate-500">
                {copyFromRoom
                  ? `Membuat ruangan baru dari salinan "${copyFromRoom.name}" dengan kode baru otomatis.`
                  : 'Input manual satu ruangan atau impor massal ruangan dari Excel.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup form ruangan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {showModeTabs && (
          <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-2.5">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setEntryMode('manual');
                  setErrorMsg(null);
                }}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  entryMode === 'manual'
                    ? 'bg-white text-amber-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Input Manual
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryMode('excel');
                  setErrorMsg(null);
                }}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  entryMode === 'excel'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Import dari Excel (.xlsx)</span>
              </button>
            </div>
          </div>
        )}

        {entryMode === 'excel' && showModeTabs ? (
          <div className="overflow-y-auto px-6 py-5 space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                {errorMsg}
              </div>
            )}

            {templateNotice && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                <span>{templateNotice}</span>
              </div>
            )}

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
              <p className="text-xs font-bold text-emerald-900">
                1. Unduh Format Import Ruangan (.xlsx)
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Template berisi contoh baris dan daftar referensi Kategori &amp; Lantai. Jika Kode Ruangan dikosongkan, sistem membuatkan kode unik otomatis.
              </p>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Format Import Ruangan (.xlsx)</span>
              </button>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/30 px-4 py-6 text-center hover:border-amber-500 hover:bg-amber-50/60 transition-colors">
              <Upload className="h-6 w-6 text-amber-600" />
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {parsingExcel
                    ? 'Membaca file Excel...'
                    : importFileName
                    ? `File terpilih: ${importFileName}`
                    : '2. Pilih File Excel Ruangan (.xlsx / .xls)'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Klik untuk memilih file Excel ruangan yang sudah diisi.
                </p>
              </div>
              <input
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                onChange={handleExcelUpload}
                className="hidden"
              />
            </label>

            {importPreview && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    Pratinjau ({importPreview.rooms.length} ruangan siap impor)
                  </p>
                  {importPreview.skippedRows.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      <AlertTriangle className="h-3 w-3" />
                      <span>
                        {importPreview.duplicateCount > 0 &&
                        importPreview.duplicateCount === importPreview.skippedRows.length
                          ? `${importPreview.duplicateCount} sudah ada dilewati`
                          : `${importPreview.skippedRows.length} baris dilewati`}
                      </span>
                    </span>
                  )}
                </div>

                {importFileObj && (
                  <label className="flex items-center gap-2 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={allowDuplicateImport}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setAllowDuplicateImport(checked);
                        void runParseRoomExcelFile(importFileObj, {
                          allowDuplicates: checked,
                        });
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span>Abaikan cek duplikat (impor paksa semua baris ruangan)</span>
                  </label>
                )}

                {importPreview.codeConflicts.length > 0 && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-[#003B73]">
                        Deteksi Konflik Penomoran Otomatis ({importPreview.codeConflicts.length} kode diberi prefix baru)
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {importPreview.assignedPrefixes.map((ap) => (
                          <span
                            key={`${ap.originalPrefix}-${ap.newPrefix}`}
                            className="inline-flex items-center rounded-md border border-blue-200 bg-white px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-[#00529B]"
                          >
                            {ap.originalPrefix} -&gt; {ap.newPrefix} ({ap.count})
                          </span>
                        ))}
                      </div>
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#003B73] max-h-24 overflow-auto font-mono-tabular">
                      {importPreview.codeConflicts.slice(0, 10).map((cf, idx) => (
                        <li key={`${cf.rowNumber}-${idx}`}>
                          [Baris {cf.rowNumber}] {cf.originalCode} -&gt; <strong>{cf.resolvedCode}</strong> ({cf.itemName})
                        </li>
                      ))}
                      {importPreview.codeConflicts.length > 10 && (
                        <li className="font-sans font-semibold">
                          ...dan {importPreview.codeConflicts.length - 10} penyesuaian prefix lainnya.
                        </li>
                      )}
                    </ul>
                  </div>
                )}

                {importPreview.skippedRows.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 space-y-1.5">
                    <p className="text-[11px] font-bold text-amber-900">
                      Alasan {importPreview.skippedRows.length} baris dilewati:
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-800 max-h-28 overflow-auto">
                      {importPreview.skippedRows.slice(0, 12).map((sk, idx) => (
                        <li key={`${sk.rowNumber}-${idx}`}>{sk.reason}</li>
                      ))}
                      {importPreview.skippedRows.length > 12 && (
                        <li className="font-semibold">
                          ...dan {importPreview.skippedRows.length - 12} baris lainnya.
                        </li>
                      )}
                    </ul>
                  </div>
                )}

                {(importPreview.newCategories.length > 0 ||
                  importPreview.newFloors.length > 0) && (
                  <p className="text-[11px] text-amber-800 font-medium">
                    {importPreview.newCategories.length > 0 &&
                      `Kategori baru: ${importPreview.newCategories.join(', ')}. `}
                    {importPreview.newFloors.length > 0 &&
                      `Lantai baru: ${importPreview.newFloors.join(', ')}.`}
                  </p>
                )}

                {importPreview.rooms.length > 0 ? (
                  <div className="max-h-44 overflow-auto rounded-xl border border-slate-100">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-600 sticky top-0">
                        <tr>
                          <th className="px-2.5 py-2">Kode</th>
                          <th className="px-2.5 py-2">Nama Ruangan</th>
                          <th className="px-2.5 py-2">Kategori</th>
                          <th className="px-2.5 py-2">Lantai</th>
                          <th className="px-2.5 py-2">PIC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importPreview.rooms.slice(0, 20).map((r) => {
                          const conflict = importPreview.codeConflicts.find(
                            (c) => c.resolvedCode === r.code
                          );
                          return (
                            <tr key={r.id}>
                              <td className="px-2.5 py-1.5 font-mono-tabular font-semibold text-amber-700 whitespace-nowrap">
                                <span>{r.code}</span>
                                {conflict && (
                                  <span
                                    title={`Asli: ${conflict.originalCode}`}
                                    className="ml-1.5 inline-flex items-center rounded bg-blue-100 px-1.5 py-0.5 font-sans text-[9.5px] font-bold text-[#003B73]"
                                  >
                                    Prefix Baru
                                  </span>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 font-medium text-slate-900">
                                {r.name}
                              </td>
                              <td className="px-2.5 py-1.5 text-slate-600">{r.category}</td>
                              <td className="px-2.5 py-1.5 text-slate-600">{r.floor}</td>
                              <td className="px-2.5 py-1.5 text-slate-600">{r.picName || '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">
                    {importPreview.duplicateCount > 0
                      ? 'Semua baris ruangan di file Excel sudah terdaftar. Centang "Abaikan cek duplikat" di atas bila ingin tetap mengimpor.'
                      : 'Tidak ada baris ruangan valid yang dapat diimpor.'}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  saving || !importPreview || importPreview.rooms.length === 0
                }
                onClick={handleConfirmImportExcel}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50 transition-colors"
              >
                <Upload className="h-4 w-4" />
                <span>
                  {saving
                    ? 'Mengimpor...'
                    : `Impor ${importPreview?.rooms.length ?? 0} Ruangan`}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode Ruangan *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="R-LAB-01"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-amber-500 focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setCode(
                        generateRoomCode(
                          existingCodes,
                          roomCodePrefix,
                          effectiveBaseCounter
                        )
                      )
                    }
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    title="Buat kode otomatis"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Kategori Ruangan
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddingCat((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{addingCat ? 'Batal' : 'Tambah Kategori'}</span>
                  </button>
                </div>

                {addingCat ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCatInput}
                      onChange={(e) => setNewCatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleConfirmAddCategory();
                        }
                      }}
                      placeholder="Nama kategori baru..."
                      className="min-h-[44px] w-full rounded-xl border border-amber-400 bg-white px-3 text-sm text-slate-900 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => void handleConfirmAddCategory()}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-amber-600 text-white hover:bg-amber-700"
                      title="Simpan kategori baru"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RoomCategory)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Ruangan *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Ruang Lab Komputer 2"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Lantai
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddingFloor((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-800"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{addingFloor ? 'Batal' : 'Tambah Lantai'}</span>
                  </button>
                </div>

                {addingFloor ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newFloorInput}
                      onChange={(e) => setNewFloorInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleConfirmAddFloor();
                        }
                      }}
                      placeholder="Contoh: Lantai 5 / Mezanin"
                      className="min-h-[44px] w-full rounded-xl border border-amber-400 bg-white px-3 text-sm text-slate-900 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => void handleConfirmAddFloor()}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-amber-600 text-white hover:bg-amber-700"
                      title="Simpan lantai baru"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={floor}
                    onChange={(e) => {
                      if (e.target.value === '__OTHER__') {
                        setAddingFloor(true);
                        setNewFloorInput('');
                      } else {
                        setFloor(e.target.value);
                      }
                    }}
                    aria-label="Pilih lantai ruangan"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
                  >
                    {availableFloors.map((fl) => (
                      <option key={fl} value={fl}>
                        {fl}
                      </option>
                    ))}
                    <option value="__OTHER__">+ Lainnya (Isi Lantai Baru)...</option>
                  </select>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Penanggung Jawab / PIC (Opsional)
              </label>
              <input
                type="text"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                placeholder="Contoh: Bpk. Budi Santoso"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Keterangan Lokasi
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Deskripsi singkat fungsi ruangan..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 transition-colors"
              >
                {saving
                  ? 'Menyimpan...'
                  : initialRoom
                  ? 'Simpan Perubahan'
                  : copyFromRoom
                  ? 'Simpan Ruangan Salinan'
                  : 'Simpan Ruangan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

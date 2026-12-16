import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  ImagePlus,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  InventoryItem,
  ItemCategory,
  ItemCondition,
  LocationRoom,
} from '../types/inventory';
import { DEFAULT_ITEM_CATEGORIES } from '../data/seedData';
import {
  addDaysISO,
  compressImageFile,
  extractHighestSequentialNumber,
  formatRupiah,
  formatThousandsID,
  generateId,
  generateNextItemCode,
  parseNominalInput,
  sortLocationsByNumber,
  todayISO,
} from '../lib/utils';
import {
  downloadItemImportTemplate,
  ImportAssignedPrefixSummary,
  ImportCodeConflictEntry,
  ItemTemplateRoomScope,
  parseItemsFromExcelFile,
} from '../lib/excelImportExport';
import { resolveAssetPhotoSrc } from '../lib/googleSheetsSimple';

interface ItemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: InventoryItem, nextCounter?: number) => Promise<void>;
  onImportItems?: (
    items: InventoryItem[],
    newCategories: string[],
    nextCounter?: number,
    conflictSummary?: {
      resolvedCount: number;
      assignedPrefixes: ImportAssignedPrefixSummary[];
    }
  ) => Promise<void>;
  initialItem?: InventoryItem | null;
  copyFromItem?: InventoryItem | null;
  locations: LocationRoom[];
  existingCodes: string[];
  existingItems?: InventoryItem[];
  defaultLocationId?: string;
  itemCategories?: string[];
  itemCodePrefix?: string;
  itemCodeCounter?: number;
  onAddItemCategory?: (newCategory: string) => Promise<void>;
}

const ITEM_CONDITIONS: ItemCondition[] = [
  'Baik',
  'Perlu Perawatan',
  'Rusak Ringan',
  'Rusak Berat',
];

const INTERVAL_PRESETS = [
  { label: 'Tanpa Jadwal Rutin', days: 0 },
  { label: 'Setiap 1 Bulan (30 hari)', days: 30 },
  { label: 'Setiap 2 Bulan (60 hari)', days: 60 },
  { label: 'Setiap 3 Bulan (90 hari)', days: 90 },
  { label: 'Setiap 4 Bulan (120 hari)', days: 120 },
  { label: 'Setiap 6 Bulan (180 hari)', days: 180 },
  { label: 'Setiap 1 Tahun (365 hari)', days: 365 },
  { label: 'Setiap 18 Bulan (540 hari)', days: 540 },
  { label: 'Setiap 2 Tahun (730 hari)', days: 730 },
  { label: 'Setiap 3 Tahun (1095 hari)', days: 1095 },
];

export const ItemFormModal: React.FC<ItemFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onImportItems,
  initialItem,
  copyFromItem,
  locations,
  existingCodes,
  existingItems = [],
  defaultLocationId,
  itemCategories,
  itemCodePrefix = 'INV-SKL',
  itemCodeCounter = 0,
  onAddItemCategory,
}) => {
  const [entryMode, setEntryMode] = useState<'manual' | 'excel'>('manual');
  const [code, setCode] = useState('');
  const [foundationCode, setFoundationCode] = useState('');
  const [name, setName] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Elektronik & TI');
  const [addingCat, setAddingCat] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');
  const [locationId, setLocationId] = useState('');
  const [quantityText, setQuantityText] = useState('1');
  const [unit, setUnit] = useState('Unit');
  const [condition, setCondition] = useState<ItemCondition>('Baik');
  const [acquiredDate, setAcquiredDate] = useState(todayISO());
  const [isLegacyAsset, setIsLegacyAsset] = useState(false);
  const [unitPriceText, setUnitPriceText] = useState('');
  const [unitPriceNum, setUnitPriceNum] = useState(0);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoCleared, setPhotoCleared] = useState(false);
  const [intervalDays, setIntervalDays] = useState(90);
  const [lastMaintenanceDate, setLastMaintenanceDate] = useState<string>(todayISO());
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState<string>(
    addDaysISO(todayISO(), 90)
  );
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Excel import state
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importFileObj, setImportFileObj] = useState<File | null>(null);
  const [allowDuplicateImport, setAllowDuplicateImport] = useState(false);
  const [templateRoomScope, setTemplateRoomScope] = useState<
    'all-rooms' | 'single-room' | 'selected-rooms' | 'single-combined'
  >('all-rooms');
  const [templateRoomId, setTemplateRoomId] = useState('');
  const [templateSelectedRoomIds, setTemplateSelectedRoomIds] = useState<string[]>([]);
  const [uploadTargetRoomId, setUploadTargetRoomId] = useState('');
  const [fallbackRoomId, setFallbackRoomId] = useState('');
  const [importPreview, setImportPreview] = useState<{
    items: InventoryItem[];
    skippedRows: { rowNumber: number; reason: string }[];
    duplicateCount: number;
    unmatchedRoomCount: number;
    newCategories: string[];
    nextItemCodeCounter: number;
    codeConflicts: ImportCodeConflictEntry[];
    assignedPrefixes: ImportAssignedPrefixSummary[];
  } | null>(null);
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [parsingExcel, setParsingExcel] = useState(false);
  const prevOpenSessionRef = useRef<string | null>(null);

  const effectiveBaseCounter = useMemo(
    () =>
      Math.max(
        itemCodeCounter,
        extractHighestSequentialNumber(existingCodes, itemCodePrefix)
      ),
    [itemCodeCounter, existingCodes, itemCodePrefix]
  );

  const availableCategories = useMemo(() => {
    const base =
      itemCategories && itemCategories.length > 0
        ? itemCategories
        : DEFAULT_ITEM_CATEGORIES;
    const set = new Set(base);
    if (initialItem?.category) set.add(initialItem.category);
    if (copyFromItem?.category) set.add(copyFromItem.category);
    if (category) set.add(category);
    return Array.from(set);
  }, [itemCategories, initialItem?.category, copyFromItem?.category, category]);

  const sortedLocations = useMemo(
    () => sortLocationsByNumber(locations),
    [locations]
  );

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

  useEffect(() => {
    if (!isOpen) {
      prevOpenSessionRef.current = null;
      return;
    }
    const sessionKey = initialItem
      ? `edit:${initialItem.id}`
      : copyFromItem
      ? `copy:${copyFromItem.id}`
      : 'create';
    if (prevOpenSessionRef.current === sessionKey) {
      return;
    }
    prevOpenSessionRef.current = sessionKey;

    setEntryMode('manual');
    setErrorMsg(null);
    setAddingCat(false);
    setNewCatInput('');
    setImportFileName(null);
    setImportFileObj(null);
    setAllowDuplicateImport(false);
    const firstRoomId = defaultLocationId || sortedLocations[0]?.id || '';
    setTemplateRoomScope(
      sortedLocations.length === 0
        ? 'single-combined'
        : defaultLocationId
        ? 'single-room'
        : 'all-rooms'
    );
    setTemplateRoomId(firstRoomId);
    setTemplateSelectedRoomIds(firstRoomId ? [firstRoomId] : []);
    setUploadTargetRoomId('');
    setFallbackRoomId(defaultLocationId || '');
    setImportPreview(null);
    setTemplateNotice(null);

    if (initialItem) {
      setCode(initialItem.code);
      setFoundationCode(initialItem.foundationCode || '');
      setName(initialItem.name);
      setBrandModel(initialItem.brandModel);
      setCategory(initialItem.category);
      setLocationId(initialItem.locationId);
      setQuantityText(String(initialItem.quantity || 1));
      setUnit(initialItem.unit);
      setCondition(initialItem.condition);
      setAcquiredDate(initialItem.acquiredDate || todayISO());
      const legacy = Boolean(initialItem.isLegacyAsset);
      setIsLegacyAsset(legacy);
      const initPrice = legacy ? 0 : Number(initialItem.unitPrice) || 0;
      setUnitPriceNum(initPrice);
      setUnitPriceText(formatThousandsID(initPrice));
      setPhotoDataUrl(initialItem.photoDataUrl);
      setPhotoCleared(false);
      setIntervalDays(initialItem.maintenanceIntervalDays);
      setLastMaintenanceDate(initialItem.lastMaintenanceDate || todayISO());
      setNextMaintenanceDate(initialItem.nextMaintenanceDate || '');
      setNotes(initialItem.notes);
    } else if (copyFromItem) {
      const targetLocId =
        copyFromItem.locationId || defaultLocationId || sortedLocations[0]?.id || '';
      const today = todayISO();
      const ivDays = copyFromItem.maintenanceIntervalDays || 0;
      const nextGen = generateNextItemCode(
        existingCodes,
        itemCodePrefix,
        effectiveBaseCounter
      );
      setCode(nextGen.code);
      setFoundationCode(copyFromItem.foundationCode || '');
      setName(`${copyFromItem.name} (Salinan)`);
      setBrandModel(copyFromItem.brandModel);
      setCategory(copyFromItem.category);
      setLocationId(targetLocId);
      setQuantityText(String(copyFromItem.quantity || 1));
      setUnit(copyFromItem.unit || 'Unit');
      setCondition(copyFromItem.condition);
      setAcquiredDate(today);
      const legacy = Boolean(copyFromItem.isLegacyAsset);
      setIsLegacyAsset(legacy);
      const copyPrice = legacy ? 0 : Number(copyFromItem.unitPrice) || 0;
      setUnitPriceNum(copyPrice);
      setUnitPriceText(formatThousandsID(copyPrice));
      setPhotoDataUrl(copyFromItem.photoDataUrl);
      setPhotoCleared(false);
      setIntervalDays(ivDays);
      setLastMaintenanceDate(today);
      setNextMaintenanceDate(ivDays > 0 ? addDaysISO(today, ivDays) : '');
      setNotes(copyFromItem.notes);
    } else {
      const targetLocId = defaultLocationId || sortedLocations[0]?.id || '';
      const today = todayISO();
      const nextGen = generateNextItemCode(
        existingCodes,
        itemCodePrefix,
        effectiveBaseCounter
      );
      setCode(nextGen.code);
      setFoundationCode('');
      setName('');
      setBrandModel('');
      setCategory(itemCategories?.[0] || 'Elektronik & TI');
      setLocationId(targetLocId);
      setQuantityText('1');
      setUnit('Unit');
      setCondition('Baik');
      setAcquiredDate(today);
      setIsLegacyAsset(false);
      setUnitPriceNum(0);
      setUnitPriceText('');
      setPhotoDataUrl(null);
      setPhotoCleared(false);
      setIntervalDays(90);
      setLastMaintenanceDate(today);
      setNextMaintenanceDate(addDaysISO(today, 90));
      setNotes('');
    }
  }, [
    isOpen,
    initialItem,
    copyFromItem,
    sortedLocations,
    defaultLocationId,
    existingCodes,
    itemCategories,
    itemCodePrefix,
    effectiveBaseCounter,
  ]);

  if (!isOpen) return null;

  const parsedQty = Math.max(
    0,
    Number.parseInt(quantityText.replace(/\D/g, ''), 10) || 0
  );

  const locationMap = new Map(locations.map((l) => [l.id, l]));

  const handleConfirmAddCategory = async () => {
    const trimmed = newCatInput.trim();
    if (!trimmed) return;
    if (onAddItemCategory) {
      await onAddItemCategory(trimmed);
    }
    setCategory(trimmed);
    setNewCatInput('');
    setAddingCat(false);
  };

  const handleUnitPriceChange = (rawValue: string) => {
    const parsed = parseNominalInput(rawValue);
    setUnitPriceText(parsed.display);
    setUnitPriceNum(parsed.numeric);
  };

  const handleIntervalChange = (days: number) => {
    setIntervalDays(days);
    if (days <= 0) {
      setNextMaintenanceDate('');
    } else {
      const base = lastMaintenanceDate || todayISO();
      setNextMaintenanceDate(addDaysISO(base, days));
    }
  };

  const handleLastMaintenanceChange = (val: string) => {
    setLastMaintenanceDate(val);
    if (intervalDays > 0 && val) {
      setNextMaintenanceDate(addDaysISO(val, intervalDays));
    }
  };

  const handleRegenerateCode = () => {
    setCode(
      generateNextItemCode(existingCodes, itemCodePrefix, effectiveBaseCounter).code
    );
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 800, 0.78);
      setPhotoDataUrl(compressed);
      setPhotoCleared(false);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      e.target.value = '';
    }
  };

  const preservedDriveFileId =
    !photoCleared &&
    initialItem &&
    photoDataUrl === initialItem.photoDataUrl
      ? initialItem.drivePhotoFileId ?? null
      : null;

  const activePhotoPreviewSrc = photoCleared
    ? null
    : photoDataUrl ||
      (preservedDriveFileId
        ? resolveAssetPhotoSrc({
            photoDataUrl: null,
            drivePhotoFileId: preservedDriveFileId,
          })
        : null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Nama aset wajib diisi.');
      return;
    }
    if (!code.trim()) {
      setErrorMsg('Kode inventaris wajib diisi.');
      return;
    }
    if (!locationId) {
      setErrorMsg('Silakan pilih ruangan lokasi aset terlebih dahulu.');
      return;
    }
    if (parsedQty < 1) {
      setErrorMsg('Jumlah aset minimal 1.');
      return;
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const item: InventoryItem = {
        id: initialItem?.id ?? generateId('itm'),
        code: code.trim().toUpperCase(),
        foundationCode: foundationCode.trim(),
        name: name.trim(),
        brandModel: brandModel.trim(),
        category: category.trim() || 'Lainnya',
        locationId,
        quantity: parsedQty,
        unit: unit.trim() || 'Unit',
        condition,
        acquiredDate,
        unitPrice: isLegacyAsset ? 0 : unitPriceNum,
        isLegacyAsset,
        photoDataUrl: photoCleared ? null : photoDataUrl,
        drivePhotoFileId: preservedDriveFileId,
        maintenanceIntervalDays: intervalDays,
        lastMaintenanceDate: intervalDays > 0 ? lastMaintenanceDate || null : null,
        nextMaintenanceDate: intervalDays > 0 ? nextMaintenanceDate || null : null,
        notes: notes.trim(),
        createdAt: initialItem?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      const seqFromCode = extractHighestSequentialNumber(
        [item.code],
        itemCodePrefix
      );
      const nextCounter = initialItem
        ? undefined
        : Math.max(effectiveBaseCounter + 1, seqFromCode);
      await onSave(item, nextCounter);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan data aset.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setErrorMsg(null);
    setTemplateNotice(null);

    if (locations.length > 0) {
      if (templateRoomScope === 'single-room' && !templateRoomId) {
        setErrorMsg('Silakan pilih 1 ruangan target untuk format Excel.');
        return;
      }
      if (templateRoomScope === 'selected-rooms' && templateSelectedRoomIds.length === 0) {
        setErrorMsg('Centang minimal 1 ruangan untuk dibuatkan sheet format Excel.');
        return;
      }
    }

    let apiScope: ItemTemplateRoomScope = 'all-rooms';
    let selectedIds: string[] | undefined;

    if (locations.length === 0 || templateRoomScope === 'single-combined') {
      apiScope = 'single-combined';
    } else if (templateRoomScope === 'single-room') {
      apiScope = 'selected-rooms';
      selectedIds = [templateRoomId];
    } else if (templateRoomScope === 'selected-rooms') {
      apiScope = 'selected-rooms';
      selectedIds = templateSelectedRoomIds;
    }

    try {
      const filename = await downloadItemImportTemplate(locations, availableCategories, {
        scope: apiScope,
        selectedLocationIds: selectedIds,
      });
      const roomCountUsed =
        apiScope === 'single-combined'
          ? 1
          : selectedIds
          ? selectedIds.length
          : locations.length;
      setTemplateNotice(
        apiScope === 'single-combined'
          ? `Format 1 sheet gabungan (${filename}) bersih tanpa baris contoh dengan dropdown Ruangan & Referensi_Input berhasil diunduh.`
          : `Format Excel (${filename}) untuk ${roomCountUsed} ruangan (tanpa baris contoh, dilengkapi sheet Referensi_Input & dropdown validasi kolom) berhasil diunduh.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat file template Excel.'
      );
    }
  };

  const runParseExcelFile = async (
    file: File,
    opts?: {
      allowDuplicates?: boolean;
      fallbackLocationId?: string;
      overrideLocationId?: string;
    }
  ) => {
    setParsingExcel(true);
    setErrorMsg(null);
    setTemplateNotice(null);
    try {
      const resolvedOverride =
        opts?.overrideLocationId !== undefined
          ? opts.overrideLocationId
          : uploadTargetRoomId;
      const result = await parseItemsFromExcelFile(file, {
        locations,
        existingCodes,
        existingItems,
        defaultCategories: availableCategories,
        itemCodePrefix,
        itemCodeCounter: effectiveBaseCounter,
        allowDuplicates: opts?.allowDuplicates ?? allowDuplicateImport,
        fallbackLocationId:
          (opts?.fallbackLocationId ?? fallbackRoomId) || undefined,
        overrideLocationId: resolvedOverride || undefined,
      });
      setImportFileName(file.name);
      setImportFileObj(file);
      setImportPreview(result);
    } catch (err) {
      setImportFileName(null);
      setImportFileObj(null);
      setImportPreview(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membaca file Excel aset.'
      );
    } finally {
      setParsingExcel(false);
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (locations.length === 0) {
      setErrorMsg(
        'Belum ada ruangan terdaftar. Tambahkan minimal 1 ruangan terlebih dahulu sebelum impor aset.'
      );
      return;
    }
    await runParseExcelFile(file);
  };

  const handleConfirmImportExcel = async () => {
    if (!importPreview || importPreview.items.length === 0 || !onImportItems) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await onImportItems(
        importPreview.items,
        importPreview.newCategories,
        importPreview.nextItemCodeCounter,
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
        err instanceof Error ? err.message : 'Gagal mengimpor data aset.'
      );
    } finally {
      setSaving(false);
    }
  };

  const showModeTabs = !initialItem && !copyFromItem && Boolean(onImportItems);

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

        <div className="flex items-center justify-between border-b border-blue-100 bg-gradient-to-r from-blue-50/80 via-white to-white px-6 py-4 rounded-t-3xl sm:rounded-t-2xl">
          <div className="flex items-center gap-3 min-w-0">
            {copyFromItem && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#00529B]">
                <Copy className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">
                {initialItem
                  ? 'Edit Data Aset'
                  : copyFromItem
                  ? 'Salin Aset Inventaris'
                  : 'Input Aset Inventaris Baru'}
              </h2>
              <p className="text-xs text-slate-500">
                {copyFromItem
                  ? `Menyalin detail dari "${copyFromItem.name}" dengan kode inventaris baru otomatis.`
                  : 'Lengkapi detail aset sekolah secara manual atau impor massal dari file Excel.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup form aset"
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
                    ? 'bg-white text-[#00529B] shadow-xs'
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

            {/* Step 1: Download Clean Excel Format with Room Picker & Referensi_Input Validation */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-emerald-900">
                    1. Unduh Format Excel Input Aset (.xlsx)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 leading-relaxed">
                    Format bersih <strong>tanpa baris contoh</strong>, dilengkapi sheet <strong>Referensi_Input</strong> dan dropdown <em>Data Validation</em> otomatis pada kolom Kategori, Satuan, Kondisi, Status Aset Lama, &amp; Interval Servis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span>Unduh Format Excel</span>
                </button>
              </div>

              {locations.length > 0 && (
                <div className="rounded-xl border border-emerald-200/80 bg-white/90 p-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Pilih Cakupan Ruangan Format
                      </label>
                      <select
                        value={templateRoomScope}
                        onChange={(e) =>
                          setTemplateRoomScope(
                            e.target.value as
                              | 'all-rooms'
                              | 'single-room'
                              | 'selected-rooms'
                              | 'single-combined'
                          )
                        }
                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                      >
                        <option value="all-rooms">
                          Semua Ruangan ({locations.length} Sheet per Ruangan)
                        </option>
                        <option value="single-room">
                          Hanya 1 Ruangan Tertentu
                        </option>
                        <option value="selected-rooms">
                          Pilih Beberapa Ruangan (Centang)
                        </option>
                        <option value="single-combined">
                          1 Sheet Gabungan (Dropdown Ruangan di Kolom)
                        </option>
                      </select>
                    </div>

                    {templateRoomScope === 'single-room' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Ruangan Target Format
                        </label>
                        <select
                          value={templateRoomId}
                          onChange={(e) => setTemplateRoomId(e.target.value)}
                          className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                        >
                          {sortedLocations.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                              {loc.name} ({loc.code}) — {loc.floor || '-'}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {templateRoomScope === 'selected-rooms' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-700">
                          Centang ruangan yang ingin dibuatkan sheet ({templateSelectedRoomIds.length} dipilih):
                        </span>
                        <div className="flex items-center gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              setTemplateSelectedRoomIds(sortedLocations.map((l) => l.id))
                            }
                            className="font-semibold text-emerald-700 hover:underline"
                          >
                            Pilih Semua
                          </button>
                          <button
                            type="button"
                            onClick={() => setTemplateSelectedRoomIds([])}
                            className="font-semibold text-slate-500 hover:underline"
                          >
                            Kosongkan
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                        {sortedLocations.map((loc) => {
                          const checked = templateSelectedRoomIds.includes(loc.id);
                          return (
                            <label
                              key={loc.id}
                              className="flex items-center gap-2 rounded-md px-2 py-1 text-[11px] text-slate-800 hover:bg-white cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setTemplateSelectedRoomIds((prev) => [...prev, loc.id]);
                                  } else {
                                    setTemplateSelectedRoomIds((prev) =>
                                      prev.filter((id) => id !== loc.id)
                                    );
                                  }
                                }}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                              />
                              <span className="truncate">
                                {loc.name} ({loc.code})
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Choose Target Room & Upload Excel */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/30 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1">
                  <p className="text-xs font-bold text-slate-900">
                    2. Pilih Ruangan &amp; Unggah File Excel Aset
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Pilih ruangan tujuan di bawah jika ingin memasukkan seluruh isi file ke satu ruangan tertentu, atau biarkan otomatis membaca nama sheet / kolom Ruangan.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Ruangan Tujuan Upload Excel
                </label>
                <select
                  value={uploadTargetRoomId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setUploadTargetRoomId(nextId);
                    if (importFileObj) {
                      void runParseExcelFile(importFileObj, {
                        overrideLocationId: nextId,
                      });
                    }
                  }}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="">
                    Otomatis sesuai Nama Sheet / Kolom Ruangan di Excel
                  </option>
                  {sortedLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      Masukkan semua ke: {loc.name} ({loc.code}) — {loc.floor || '-'}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-blue-300 bg-white px-4 py-6 text-center hover:border-[#00529B] hover:bg-blue-50/40 transition-colors">
                <Upload className="h-6 w-6 text-[#00529B]" />
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    {parsingExcel
                      ? 'Membaca file Excel...'
                      : importFileName
                      ? `File terpilih: ${importFileName}`
                      : 'Pilih File Excel Aset (.xlsx / .xls)'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Klik untuk memilih file Excel yang sudah diisi.
                  </p>
                </div>
                <input
                  type="file"
                  accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={handleExcelUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Preview Imported Items */}
            {importPreview && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Pratinjau Hasil Pembacaan ({importPreview.items.length} aset siap impor)
                    </p>
                    {importPreview.newCategories.length > 0 && (
                      <p className="text-[11px] text-[#00529B] font-medium">
                        Kategori baru otomatis ditambahkan:{' '}
                        {importPreview.newCategories.join(', ')}
                      </p>
                    )}
                  </div>
                  {importPreview.skippedRows.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>
                        {importPreview.duplicateCount > 0 &&
                        importPreview.duplicateCount === importPreview.skippedRows.length
                          ? `${importPreview.duplicateCount} sudah ada dilewati`
                          : `${importPreview.skippedRows.length} baris dilewati`}
                      </span>
                    </span>
                  )}
                </div>

                {/* Fallback room selector & duplicate bypass controls */}
                {importFileObj && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Ruangan Cadangan (jika sheet/kolom tak cocok)
                      </label>
                      <select
                        value={fallbackRoomId}
                        disabled={Boolean(uploadTargetRoomId)}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setFallbackRoomId(nextId);
                          void runParseExcelFile(importFileObj, {
                            fallbackLocationId: nextId,
                          });
                        }}
                        className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#00529B] focus:outline-none disabled:opacity-60"
                      >
                        <option value="">-- Sesuai Sheet / Kolom Excel --</option>
                        {sortedLocations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name} ({loc.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer self-end min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={allowDuplicateImport}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setAllowDuplicateImport(checked);
                          void runParseExcelFile(importFileObj, {
                            allowDuplicates: checked,
                          });
                        }}
                        className="h-4 w-4 rounded border-slate-300 text-[#00529B] focus:ring-blue-600"
                      />
                      <span>Abaikan cek duplikat (impor paksa semua baris)</span>
                    </label>
                  </div>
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
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      Kode aset pada file Excel sudah terpakai di database lokal atau duplikat dalam berkas. Sistem otomatis menetapkan prefix baru agar seluruh baris tetap aman diimpor tanpa bentrok kode:
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#003B73] max-h-24 overflow-auto font-mono-tabular">
                      {importPreview.codeConflicts.slice(0, 10).map((cf, idx) => (
                        <li key={`${cf.rowNumber}-${idx}`}>
                          [{cf.sheetName} #{cf.rowNumber}] {cf.originalCode} -&gt; <strong>{cf.resolvedCode}</strong> ({cf.itemName})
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

                {importPreview.items.length > 0 ? (
                  <div className="max-h-52 overflow-auto rounded-xl border border-slate-100">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-600 sticky top-0">
                        <tr>
                          <th className="px-2.5 py-2">Kode Aset</th>
                          <th className="px-2.5 py-2">Kode Yayasan</th>
                          <th className="px-2.5 py-2">Nama Aset</th>
                          <th className="px-2.5 py-2">Ruangan</th>
                          <th className="px-2.5 py-2 text-right">Jml</th>
                          <th className="px-2.5 py-2">Kondisi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importPreview.items.slice(0, 20).map((it) => {
                          const conflict = importPreview.codeConflicts.find(
                            (c) => c.resolvedCode === it.code
                          );
                          return (
                            <tr key={it.id}>
                              <td className="px-2.5 py-1.5 font-mono-tabular font-semibold text-[#00529B] whitespace-nowrap">
                                <span>{it.code}</span>
                                {conflict && (
                                  <span
                                    title={`Asli: ${conflict.originalCode}`}
                                    className="ml-1.5 inline-flex items-center rounded bg-blue-100 px-1.5 py-0.5 font-sans text-[9.5px] font-bold text-[#003B73]"
                                  >
                                    Prefix Baru
                                  </span>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 font-mono-tabular text-indigo-700 whitespace-nowrap">
                                {it.foundationCode || '-'}
                              </td>
                              <td className="px-2.5 py-1.5 font-medium text-slate-900">
                                {it.name}
                              </td>
                              <td className="px-2.5 py-1.5 text-slate-600">
                                {locationMap.get(it.locationId)?.name ?? 'Tanpa Ruangan'}
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-mono-tabular">
                                {it.quantity} {it.unit}
                              </td>
                              <td className="px-2.5 py-1.5 text-slate-700">{it.condition}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {importPreview.items.length > 20 && (
                      <p className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
                        Menampilkan 20 dari {importPreview.items.length} aset...
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">
                    {importPreview.unmatchedRoomCount > 0
                      ? 'Nama sheet/kolom ruangan di Excel tidak cocok dengan ruangan terdaftar. Pilih Ruangan Cadangan di atas untuk langsung mengarahkan baris ke ruangan tersebut.'
                      : importPreview.duplicateCount > 0
                      ? 'Semua baris di file Excel ini sudah tercatat di daftar aset. Centang "Abaikan cek duplikat" di atas bila ingin tetap mengimpor ulang.'
                      : 'Tidak ada baris aset valid yang dapat diimpor.'}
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
                  saving || !importPreview || importPreview.items.length === 0
                }
                onClick={handleConfirmImportExcel}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#00529B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#003B73] disabled:opacity-50 transition-colors"
              >
                <Upload className="h-4 w-4" />
                <span>
                  {saving
                    ? 'Mengimpor...'
                    : `Impor ${importPreview?.items.length ?? 0} Aset`}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {errorMsg}
              </div>
            )}

            {/* Photo Upload */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Foto Aset (Kamera / Galeri &rarr; Otomatis Google Drive)
                </label>
                {activePhotoPreviewSrc ? (
                  preservedDriveFileId ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      <span>Tersimpan di Google Drive</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                      <span>1 foto siap dikirim ke Google Drive</span>
                    </span>
                  )
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Opsional, otomatis diunggah ke Google Drive (maks. 5 MB)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {activePhotoPreviewSrc ? (
                  <>
                    <div className="relative h-24 w-28 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shrink-0">
                      <img
                        src={activePhotoPreviewSrc}
                        alt="Pratinjau aset"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoDataUrl(null);
                          setPhotoCleared(true);
                        }}
                        className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/75 text-white hover:bg-slate-900"
                        aria-label="Hapus foto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <ImagePlus className="h-4 w-4 text-[#00529B]" />
                      <span>Ganti dari Galeri</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <Camera className="h-4 w-4 text-[#00529B]" />
                      <span>Ambil Kamera</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                  </>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                    <label className="flex min-h-[64px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-xs font-semibold text-slate-600 hover:border-[#00529B] hover:bg-blue-50/40 transition-colors">
                      <Camera className="h-4 w-4 text-[#00529B]" />
                      <span>Ambil Foto Kamera</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                    <label className="flex min-h-[64px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 text-xs font-semibold text-slate-600 hover:border-[#00529B] hover:bg-blue-50/40 transition-colors">
                      <ImagePlus className="h-4 w-4 text-[#00529B]" />
                      <span>Pilih dari Galeri</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode Inventaris *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="INV-LAB01-001"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleRegenerateCode}
                    title="Buat kode otomatis"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode Yayasan (Opsional)
                </label>
                <input
                  type="text"
                  value={foundationCode}
                  onChange={(e) => setFoundationCode(e.target.value)}
                  placeholder="Isi manual, mis. YYS-0012"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Lokasi Ruangan *
                </label>
                <select
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  required
                >
                  {sortedLocations.length === 0 && (
                    <option value="">Belum ada ruangan</option>
                  )}
                  {sortedLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Aset *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Proyektor LCD Kelas"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Merek / Tipe / Spesifikasi
                </label>
                <input
                  type="text"
                  value={brandModel}
                  onChange={(e) => setBrandModel(e.target.value)}
                  placeholder="Contoh: Epson EB-E500"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Kategori Aset
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddingCat((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00529B] hover:text-[#003B73]"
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
                      placeholder="Nama kategori aset baru..."
                      className="min-h-[44px] w-full rounded-xl border border-[#00529B] bg-white px-3 text-sm text-slate-900 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => void handleConfirmAddCategory()}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#00529B] text-white hover:bg-[#003B73]"
                      title="Simpan kategori baru"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ItemCategory)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jumlah
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={quantityText}
                  onChange={(e) => setQuantityText(e.target.value.replace(/\D/g, ''))}
                  onBlur={() => {
                    if (!quantityText || parsedQty < 1) setQuantityText('1');
                  }}
                  placeholder="1"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Satuan
                </label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Unit / Set"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kondisi Saat Ini
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ItemCondition)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {ITEM_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tanggal Perolehan
                </label>
                <input
                  type="date"
                  value={acquiredDate}
                  onChange={(e) => setAcquiredDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Harga Satuan (Rp)
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-amber-800">
                    <input
                      type="checkbox"
                      checked={isLegacyAsset}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIsLegacyAsset(checked);
                        if (checked) {
                          setUnitPriceNum(0);
                          setUnitPriceText('');
                        }
                      }}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span>Aset Lama</span>
                  </label>
                </div>
                {isLegacyAsset ? (
                  <div className="flex min-h-[44px] items-center rounded-xl border border-amber-200 bg-amber-50/70 px-3 text-xs font-semibold text-amber-900">
                    Barang Lama (Tanpa Harga Beli)
                  </div>
                ) : (
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3.5 text-xs font-semibold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={unitPriceText}
                      onChange={(e) => handleUnitPriceChange(e.target.value)}
                      placeholder="0"
                      className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                )}
                {!isLegacyAsset && unitPriceNum > 0 && parsedQty > 1 && (
                  <p className="mt-1 text-[11px] text-slate-500 font-mono-tabular">
                    Total: {formatRupiah(unitPriceNum * parsedQty)}
                  </p>
                )}
              </div>
            </div>

            {/* Maintenance Schedule Section */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Jadwal Perawatan Rutin
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Interval Perawatan
                  </label>
                  <select
                    value={intervalDays}
                    onChange={(e) => handleIntervalChange(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    {INTERVAL_PRESETS.map((preset) => (
                      <option key={preset.days} value={preset.days}>
                        {preset.label}
                      </option>
                    ))}
                    {!INTERVAL_PRESETS.some((p) => p.days === intervalDays) && intervalDays > 0 && (
                      <option value={intervalDays}>
                        Kustom ({intervalDays} hari)
                      </option>
                    )}
                  </select>
                </div>

                {intervalDays > 0 && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Perawatan Terakhir
                      </label>
                      <input
                        type="date"
                        value={lastMaintenanceDate}
                        onChange={(e) => handleLastMaintenanceChange(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Jadwal Berikutnya
                      </label>
                      <input
                        type="date"
                        value={nextMaintenanceDate}
                        onChange={(e) => setNextMaintenanceDate(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Catatan Tambahan
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan kondisi fisik, nomor seri, atau instruksi perawatan..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
                className="min-h-[44px] rounded-xl bg-[#00529B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#003B73] disabled:opacity-60 transition-colors"
              >
                {saving
                  ? 'Menyimpan...'
                  : initialItem
                  ? 'Simpan Perubahan'
                  : copyFromItem
                  ? 'Simpan Aset Salinan'
                  : 'Simpan Aset'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

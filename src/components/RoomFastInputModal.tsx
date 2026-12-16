import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Plus,
  RefreshCw,
  Trash2,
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

interface RoomFastInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRoom: LocationRoom | null;
  locations: LocationRoom[];
  existingCodes: string[];
  itemCategories: string[];
  itemCodePrefix: string;
  itemCodeCounter: number;
  onSaveSingleItem: (item: InventoryItem, nextCounter: number) => Promise<void>;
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
  { label: '1 Bulan (30 hari)', days: 30 },
  { label: '2 Bulan (60 hari)', days: 60 },
  { label: '3 Bulan (90 hari)', days: 90 },
  { label: '4 Bulan (120 hari)', days: 120 },
  { label: '6 Bulan (180 hari)', days: 180 },
  { label: '1 Tahun (365 hari)', days: 365 },
  { label: '18 Bulan (540 hari)', days: 540 },
  { label: '2 Tahun (730 hari)', days: 730 },
  { label: '3 Tahun (1095 hari)', days: 1095 },
];

export const RoomFastInputModal: React.FC<RoomFastInputModalProps> = ({
  isOpen,
  onClose,
  initialRoom,
  locations,
  existingCodes,
  itemCategories,
  itemCodePrefix,
  itemCodeCounter,
  onSaveSingleItem,
  onAddItemCategory,
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [counter, setCounter] = useState(itemCodeCounter);
  const [code, setCode] = useState('');
  const [foundationCode, setFoundationCode] = useState('');
  const [name, setName] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [category, setCategory] = useState<ItemCategory>(
    itemCategories[0] || DEFAULT_ITEM_CATEGORIES[0]
  );
  const [addingCat, setAddingCat] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');
  const [quantityText, setQuantityText] = useState('1');
  const [unit, setUnit] = useState('Unit');
  const [condition, setCondition] = useState<ItemCondition>('Baik');
  const [isLegacyAsset, setIsLegacyAsset] = useState(false);
  const [unitPriceText, setUnitPriceText] = useState('');
  const [unitPriceNum, setUnitPriceNum] = useState(0);
  const [intervalDays, setIntervalDays] = useState(90);
  const [lastMaintenanceDate, setLastMaintenanceDate] = useState(todayISO());
  const [nextMaintenanceDate, setNextMaintenanceDate] = useState(
    addDaysISO(todayISO(), 90)
  );
  const [notes, setNotes] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [sessionItems, setSessionItems] = useState<InventoryItem[]>([]);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const availableCategories = useMemo(() => {
    const base =
      itemCategories.length > 0 ? itemCategories : DEFAULT_ITEM_CATEGORIES;
    const set = new Set(base);
    if (category) set.add(category);
    return Array.from(set);
  }, [itemCategories, category]);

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
    if (!successBanner) return;
    const t = window.setTimeout(() => setSuccessBanner(null), 5000);
    return () => window.clearTimeout(t);
  }, [successBanner]);

  useEffect(() => {
    if (!isOpen) return;
    const today = todayISO();
    const targetRoomId = initialRoom?.id || sortedLocations[0]?.id || '';
    const startCounter = Math.max(
      0,
      itemCodeCounter,
      extractHighestSequentialNumber(existingCodes, itemCodePrefix)
    );
    const firstGen = generateNextItemCode(
      existingCodes,
      itemCodePrefix,
      startCounter
    );

    setSelectedRoomId(targetRoomId);
    setCounter(startCounter);
    setCode(firstGen.code);
    setFoundationCode('');
    setName('');
    setBrandModel('');
    setCategory(itemCategories[0] || DEFAULT_ITEM_CATEGORIES[0]);
    setAddingCat(false);
    setNewCatInput('');
    setQuantityText('1');
    setUnit('Unit');
    setCondition('Baik');
    setIsLegacyAsset(false);
    setUnitPriceText('');
    setUnitPriceNum(0);
    setIntervalDays(90);
    setLastMaintenanceDate(today);
    setNextMaintenanceDate(addDaysISO(today, 90));
    setNotes('');
    setPhotoDataUrl(null);
    setPhotoBusy(false);
    setErrorMsg(null);
    setSuccessBanner(null);
    setSessionItems([]);
    window.setTimeout(() => nameInputRef.current?.focus(), 60);
    // Initialize session only when modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialRoom?.id]);

  if (!isOpen) return null;

  const currentRoom = locations.find((l) => l.id === selectedRoomId) || null;
  const allKnownCodes = [
    ...existingCodes,
    ...sessionItems.map((it) => it.code),
  ];

  const handleRoomSwitch = (nextRoomId: string) => {
    setSelectedRoomId(nextRoomId);
    setSuccessBanner(null);
    setErrorMsg(null);
    window.setTimeout(() => nameInputRef.current?.focus(), 40);
  };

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

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 800, 0.78);
      setPhotoDataUrl(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses foto aset.');
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleSubmitAndStay = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessBanner(null);

    if (!selectedRoomId || !currentRoom) {
      setErrorMsg('Pilih ruangan tujuan terlebih dahulu.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('Nama barang wajib diisi.');
      nameInputRef.current?.focus();
      return;
    }

    const parsedQty = Math.max(
      1,
      Number.parseInt(quantityText.replace(/\D/g, ''), 10) || 1
    );
    const today = todayISO();
    const nowIso = new Date().toISOString();

    const gen = generateNextItemCode(allKnownCodes, itemCodePrefix, counter);
    const finalCode = code.trim().toUpperCase() || gen.code;
    const nextCounter = Math.max(counter + 1, gen.nextCounter);

    const newItem: InventoryItem = {
      id: generateId('itm'),
      code: finalCode,
      foundationCode: foundationCode.trim(),
      name: name.trim(),
      brandModel: brandModel.trim(),
      category: category.trim() || 'Lainnya',
      locationId: currentRoom.id,
      quantity: parsedQty,
      unit: unit.trim() || 'Unit',
      condition,
      acquiredDate: today,
      unitPrice: isLegacyAsset ? 0 : unitPriceNum,
      isLegacyAsset,
      photoDataUrl,
      drivePhotoFileId: null,
      maintenanceIntervalDays: intervalDays,
      lastMaintenanceDate: intervalDays > 0 ? lastMaintenanceDate || today : null,
      nextMaintenanceDate:
        intervalDays > 0
          ? nextMaintenanceDate || addDaysISO(lastMaintenanceDate || today, intervalDays)
          : null,
      notes: notes.trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setSaving(true);
    try {
      await onSaveSingleItem(newItem, nextCounter);
      const updatedSessionItems = [newItem, ...sessionItems];
      setSessionItems(updatedSessionItems);
      setCounter(nextCounter);

      const nextGen = generateNextItemCode(
        [...allKnownCodes, finalCode],
        itemCodePrefix,
        nextCounter
      );
      setCode(nextGen.code);

      // Clear only item-specific fields so rapid consecutive entry keeps room, category, condition, unit
      setFoundationCode('');
      setName('');
      setBrandModel('');
      setQuantityText('1');
      setUnitPriceText('');
      setUnitPriceNum(0);
      setNotes('');
      setPhotoDataUrl(null);
      setSuccessBanner(
        `Barang "${newItem.name}" (${newItem.code}) berhasil disimpan ke ruang ${currentRoom.name}${newItem.photoDataUrl ? ' beserta foto aset (otomatis disiapkan ke Google Drive)' : ''}. Silakan input barang berikutnya.`
      );
      window.setTimeout(() => nameInputRef.current?.focus(), 40);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan barang.'
      );
    } finally {
      setSaving(false);
    }
  };

  const roomSessionItems = sessionItems.filter(
    (it) => it.locationId === selectedRoomId
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-3xl flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 via-white to-sky-50/50 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00529B] text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                Mode Input Cepat per Ruangan
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Setelah simpan, halaman tetap di ruangan ini agar bisa langsung input barang berikutnya.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup mode input cepat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Active Room Selector */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="fast-room-select"
                className="text-xs font-bold text-blue-950"
              >
                Ruangan Aktif Saat Ini *
              </label>
              <span className="rounded-lg bg-[#00529B] px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold text-white">
                {roomSessionItems.length} barang ditambahkan di ruang ini
              </span>
            </div>
            <select
              id="fast-room-select"
              value={selectedRoomId}
              onChange={(e) => handleRoomSwitch(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-blue-300 bg-white px-3.5 text-sm font-semibold text-slate-900 focus:border-[#00529B] focus:outline-none"
            >
              {sortedLocations.length === 0 && (
                <option value="">Belum ada ruangan terdaftar</option>
              )}
              {sortedLocations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code}) — {loc.floor || 'Lt. 1'}
                  {loc.picName ? ` · PIC: ${loc.picName}` : ''}
                </option>
              ))}
            </select>
          </div>

          {successBanner && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{successBanner}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmitAndStay} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Aset Otomatis *
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:text-sm font-mono-tabular font-semibold text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = generateNextItemCode(
                        allKnownCodes,
                        itemCodePrefix,
                        counter
                      );
                      setCode(next.code);
                    }}
                    title="Buat ulang kode otomatis"
                    className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Yayasan (Opsional)
                </label>
                <input
                  type="text"
                  value={foundationCode}
                  onChange={(e) => setFoundationCode(e.target.value)}
                  placeholder="Isi manual, mis. YYS-0012"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Barang / Aset *
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Kursi Siswa Kayu / AC Split 1 PK..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-[#00529B]/20"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Merek / Tipe (Opsional)
                </label>
                <input
                  type="text"
                  value={brandModel}
                  onChange={(e) => setBrandModel(e.target.value)}
                  placeholder="Contoh: Panasonic / Olympic"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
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
                  <div className="flex gap-1.5">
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
                      placeholder="Kategori aset baru..."
                      className="min-h-[42px] w-full rounded-xl border border-blue-400 bg-white px-3 text-sm text-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleConfirmAddCategory()}
                      className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-[#00529B] text-white hover:bg-[#003B73]"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jumlah
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={quantityText}
                  onChange={(e) => setQuantityText(e.target.value.replace(/\D/g, ''))}
                  onBlur={() => {
                    if (!quantityText || Number(quantityText) < 1) setQuantityText('1');
                  }}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Satuan
                </label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Unit / Buah"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kondisi
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ItemCondition)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  {ITEM_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Harga (Rp)
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer text-[10px] font-bold text-amber-800">
                    <input
                      type="checkbox"
                      checked={isLegacyAsset}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIsLegacyAsset(checked);
                        if (checked) {
                          setUnitPriceText('');
                          setUnitPriceNum(0);
                        }
                      }}
                      className="h-3 w-3 rounded border-slate-300 text-amber-600"
                    />
                    <span>Aset Lama</span>
                  </label>
                </div>
                {isLegacyAsset ? (
                  <div className="flex min-h-[42px] items-center rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-semibold text-amber-900">
                    Tanpa Harga
                  </div>
                ) : (
                  <input
                    type="text"
                    inputMode="numeric"
                    value={unitPriceText}
                    onChange={(e) => {
                      const parsed = parseNominalInput(e.target.value);
                      setUnitPriceText(parsed.display || formatThousandsID(parsed.numeric));
                      setUnitPriceNum(parsed.numeric);
                    }}
                    placeholder="0"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-800">Jadwal Perawatan Rutin</p>
                <span className="text-[11px] text-slate-500">
                  {intervalDays > 0 ? `Aktif tiap ${intervalDays} hari` : 'Nonaktif'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Interval Rutin
                  </label>
                  <select
                    value={intervalDays}
                    onChange={(e) => {
                      const nextDays = Number(e.target.value);
                      setIntervalDays(nextDays);
                      if (nextDays <= 0) {
                        setNextMaintenanceDate('');
                      } else {
                        const base = lastMaintenanceDate || todayISO();
                        setNextMaintenanceDate(addDaysISO(base, nextDays));
                      }
                    }}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    {INTERVAL_PRESETS.map((p) => (
                      <option key={p.days} value={p.days}>
                        {p.label}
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
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Servis Terakhir
                      </label>
                      <input
                        type="date"
                        value={lastMaintenanceDate}
                        onChange={(e) => {
                          const v = e.target.value;
                          setLastMaintenanceDate(v);
                          if (v && intervalDays > 0) {
                            setNextMaintenanceDate(addDaysISO(v, intervalDays));
                          }
                        }}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Jadwal Berikutnya
                      </label>
                      <input
                        type="date"
                        value={nextMaintenanceDate}
                        onChange={(e) => setNextMaintenanceDate(e.target.value)}
                        className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Foto Aset (Opsional - Simpan ke Google Drive) */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/35 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  Foto Aset (Otomatis Disimpan ke Google Drive)
                </span>
                {photoDataUrl ? (
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    1 foto siap dikirim ke Drive
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-500">Opsional (maks. 5 MB)</span>
                )}
              </div>

              {photoDataUrl ? (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative h-20 w-24 overflow-hidden rounded-xl border border-slate-200 bg-white shrink-0">
                    <img
                      src={photoDataUrl}
                      alt="Pratinjau foto barang"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl(null)}
                      className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-md bg-slate-900/75 text-white hover:bg-slate-900"
                      aria-label="Hapus foto barang"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <Camera className="h-3.5 w-3.5 text-[#00529B]" />
                      <span>Kamera</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        disabled={photoBusy}
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <ImagePlus className="h-3.5 w-3.5 text-[#00529B]" />
                      <span>Galeri</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={photoBusy}
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-blue-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-[#00529B] hover:bg-blue-50/50 transition-colors">
                    <Camera className="h-4 w-4 text-[#00529B]" />
                    <span>{photoBusy ? 'Memproses...' : 'Ambil Kamera'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={photoBusy}
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-blue-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-[#00529B] hover:bg-blue-50/50 transition-colors">
                    <ImagePlus className="h-4 w-4 text-[#00529B]" />
                    <span>{photoBusy ? 'Memproses...' : 'Pilih dari Galeri'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={photoBusy}
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keterangan singkat..."
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Selesai / Tutup
              </button>

              <button
                type="submit"
                disabled={saving || photoBusy || locations.length === 0}
                className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-[#00529B] px-6 text-xs sm:text-sm font-bold text-white hover:bg-[#003B73] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {saving ? 'Menyimpan...' : 'Simpan & Input Barang Berikutnya'}
                </span>
              </button>
            </div>
          </form>

          {/* List of items added during this room session */}
          {roomSessionItems.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <p className="text-xs font-bold text-slate-800">
                Daftar Barang Baru Diinput di Ruangan Ini ({roomSessionItems.length})
              </p>
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-200/70 rounded-xl border border-slate-200 bg-white">
                {roomSessionItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      {item.photoDataUrl && (
                        <img
                          src={item.photoDataUrl}
                          alt={item.name}
                          className="h-7 w-7 rounded-md object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <span className="font-mono-tabular font-bold text-[#00529B] mr-1.5">
                          {item.code}
                        </span>
                        {item.foundationCode && (
                          <span className="inline-block rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-indigo-700 mr-1.5">
                            YYS: {item.foundationCode}
                          </span>
                        )}
                        <span className="font-semibold text-slate-900">
                          {item.name}
                        </span>
                        {item.brandModel && (
                          <span className="text-slate-500"> · {item.brandModel}</span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 font-mono-tabular text-[11px] font-semibold text-slate-600">
                      {item.quantity} {item.unit}
                      {item.unitPrice > 0 ? ` · ${formatRupiah(item.unitPrice)}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

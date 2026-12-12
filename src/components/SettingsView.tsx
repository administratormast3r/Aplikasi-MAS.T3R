import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Info,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { AppSettings } from '../types/inventory';
import {
  DEFAULT_ITEM_CATEGORIES,
  DEFAULT_ROOM_CATEGORIES,
} from '../data/seedData';
import {
  compressImageFile,
  extractHighestSequentialNumber,
  formatSequentialCode,
  requestBrowserNotificationPermission,
  sanitizeCodePrefix,
  sendMaintenanceNotification,
  syncNativeMaintenanceReminder,
} from '../lib/utils';
import { BrandLogo } from './BrandLogo';

interface SettingsViewProps {
  settings: AppSettings;
  itemCodes?: string[];
  roomCodes?: string[];
  onSaveSettings: (updated: AppSettings) => Promise<void>;
  dueMaintenanceCount: number;
  onRunMaintenancePushCheck?: () => { sent: boolean; dueCount: number; message: string };
  onOpenAbout: () => void;
  onOpenGuide: () => void;
  theme: 'light' | 'dark';
  onChangeTheme: (next: 'light' | 'dark') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  itemCodes = [],
  roomCodes = [],
  onSaveSettings,
  dueMaintenanceCount,
  onRunMaintenancePushCheck,
  onOpenAbout,
  onOpenGuide,
  theme,
  onChangeTheme,
}) => {
  const [appName, setAppName] = useState(settings.appName);
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [schoolSubtitle, setSchoolSubtitle] = useState(settings.schoolSubtitle);
  const [customLogo, setCustomLogo] = useState<string | null>(settings.customLogo);
  const [reminderDays, setReminderDays] = useState(settings.reminderDaysBefore);
  const [browserNotif, setBrowserNotif] = useState(settings.enableBrowserNotifications);
  const [newRoomCat, setNewRoomCat] = useState('');
  const [newItemCat, setNewItemCat] = useState('');
  const [itemPrefixInput, setItemPrefixInput] = useState(
    settings.itemCodePrefix || 'INV-SKL'
  );
  const [roomPrefixInput, setRoomPrefixInput] = useState(
    settings.roomCodePrefix || 'R'
  );
  const [confirmCounterReset, setConfirmCounterReset] = useState<
    'item' | 'room' | null
  >(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setAppName(settings.appName);
    setSchoolName(settings.schoolName);
    setSchoolSubtitle(settings.schoolSubtitle);
    setCustomLogo(settings.customLogo);
    setReminderDays(settings.reminderDaysBefore);
    setBrowserNotif(settings.enableBrowserNotifications);
    setItemPrefixInput(settings.itemCodePrefix || 'INV-SKL');
    setRoomPrefixInput(settings.roomCodePrefix || 'R');
  }, [settings]);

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

  const highestItemSeq = useMemo(
    () => extractHighestSequentialNumber(itemCodes, itemPrefixInput),
    [itemCodes, itemPrefixInput]
  );
  const highestRoomSeq = useMemo(
    () => extractHighestSequentialNumber(roomCodes, roomPrefixInput),
    [roomCodes, roomPrefixInput]
  );
  const effectiveItemCounter = Math.max(settings.itemCodeCounter ?? 0, highestItemSeq);
  const effectiveRoomCounter = Math.max(settings.roomCodeCounter ?? 0, highestRoomSeq);

  const roomCategories =
    settings.roomCategories?.length > 0
      ? settings.roomCategories
      : DEFAULT_ROOM_CATEGORIES;
  const itemCategories =
    settings.itemCategories?.length > 0
      ? settings.itemCategories
      : DEFAULT_ITEM_CATEGORIES;

  const handleAddCategory = async (kind: 'room' | 'item') => {
    const raw = kind === 'room' ? newRoomCat : newItemCat;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const current = kind === 'room' ? roomCategories : itemCategories;
    if (current.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg(`Kategori "${trimmed}" sudah ada.`);
      return;
    }
    const updatedList = [...current, trimmed];
    await onSaveSettings({
      ...settings,
      roomCategories: kind === 'room' ? updatedList : roomCategories,
      itemCategories: kind === 'item' ? updatedList : itemCategories,
      updatedAt: new Date().toISOString(),
    });
    if (kind === 'room') setNewRoomCat('');
    else setNewItemCat('');
    setErrorMsg(null);
    setFeedback(
      `Kategori ${kind === 'room' ? 'ruangan' : 'aset'} "${trimmed}" ditambahkan.`
    );
  };

  const handleRemoveCategory = async (kind: 'room' | 'item', catName: string) => {
    const current = kind === 'room' ? roomCategories : itemCategories;
    if (current.length <= 1) {
      setErrorMsg('Minimal harus tersisa 1 kategori.');
      return;
    }
    const updatedList = current.filter((c) => c !== catName);
    await onSaveSettings({
      ...settings,
      roomCategories: kind === 'room' ? updatedList : roomCategories,
      itemCategories: kind === 'item' ? updatedList : itemCategories,
      updatedAt: new Date().toISOString(),
    });
    setErrorMsg(null);
    setFeedback(`Kategori "${catName}" dihapus.`);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 360, 0.85);
      setCustomLogo(compressed);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat logo.');
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName.trim()) {
      setErrorMsg('Nama aplikasi tidak boleh kosong.');
      return;
    }
    const updated: AppSettings = {
      ...settings,
      appName: appName.trim(),
      schoolName: schoolName.trim() || appName.trim(),
      schoolSubtitle: schoolSubtitle.trim(),
      customLogo,
      driveLogoFileId:
        customLogo && customLogo === settings.customLogo
          ? settings.driveLogoFileId
          : null,
      reminderDaysBefore: Math.max(1, Math.min(90, Number(reminderDays) || 14)),
      enableBrowserNotifications: browserNotif,
      updatedAt: new Date().toISOString(),
    };
    await onSaveSettings(updated);
    setFeedback('Pengaturan identitas aplikasi dan notifikasi berhasil disimpan.');
    setErrorMsg(null);
  };

  const handleSaveCodePrefixes = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextItemPrefix = sanitizeCodePrefix(itemPrefixInput, 'INV-SKL');
    const nextRoomPrefix = sanitizeCodePrefix(roomPrefixInput, 'R');
    setItemPrefixInput(nextItemPrefix);
    setRoomPrefixInput(nextRoomPrefix);
    await onSaveSettings({
      ...settings,
      itemCodePrefix: nextItemPrefix,
      roomCodePrefix: nextRoomPrefix,
      itemCodeCounter: effectiveItemCounter,
      roomCodeCounter: effectiveRoomCounter,
      updatedAt: new Date().toISOString(),
    });
    setFeedback(
      `Prefix kode default diperbarui (${nextItemPrefix} & ${nextRoomPrefix}) dan nomor urut disinkronkan dengan data terunggah.`
    );
    setErrorMsg(null);
  };

  const handleSyncCounterFromData = async (target: 'item' | 'room') => {
    const nextVal = target === 'item' ? highestItemSeq : highestRoomSeq;
    if (target === 'item') {
      await onSaveSettings({
        ...settings,
        itemCodeCounter: nextVal,
        updatedAt: new Date().toISOString(),
      });
      setFeedback(
        `Nomor urut counter aset disesuaikan ke ${nextVal} (berdasarkan kode tertinggi terunggah: ${formatSequentialCode(
          itemPrefixInput,
          nextVal,
          4
        )}).`
      );
    } else {
      await onSaveSettings({
        ...settings,
        roomCodeCounter: nextVal,
        updatedAt: new Date().toISOString(),
      });
      setFeedback(
        `Nomor urut counter ruangan disesuaikan ke ${nextVal} (berdasarkan kode tertinggi terunggah: ${formatSequentialCode(
          roomPrefixInput,
          nextVal,
          4
        )}).`
      );
    }
    setConfirmCounterReset(null);
  };

  const handleTestNotifications = () => {
    if (onRunMaintenancePushCheck) {
      const res = onRunMaintenancePushCheck();
      setFeedback(res.message);
    } else {
      sendMaintenanceNotification(
        'Uji Coba Notifikasi MAS.T3R',
        `Terdapat ${dueMaintenanceCount} barang yang memerlukan perawatan/servis.`
      );
      setFeedback(
        `Uji coba notifikasi push dikirim! (${dueMaintenanceCount} barang perlu perawatan).`
      );
    }
  };

  return (
    <div className="space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Pengaturan Umum Aplikasi
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola identitas instansi, logo kustom, prefix kode urut otomatis, kategori ruangan/aset, dan notifikasi servis.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Identitas Instansi & Logo */}
      <form
        onSubmit={handleSaveBranding}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <h2 className="text-base font-bold text-slate-900">
          Identitas Aplikasi &amp; Sekolah
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Nama Aplikasi / Singkatan
            </label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              required
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Nama Instansi / Sekolah
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              required
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700">
            Subjudul / Keterangan Unit Kerja (Header Laporan)
          </label>
          <input
            type="text"
            value={schoolSubtitle}
            onChange={(e) => setSchoolSubtitle(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <BrandLogo logoDataUrl={customLogo} appName={appName} size="lg" />
            <div>
              <p className="text-xs font-bold text-slate-900">Logo Instansi</p>
              <p className="text-[11px] text-slate-500">
                Format PNG/JPG, ukuran disarankan 360×360 px.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <span>Unggah Logo Baru</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
            {customLogo && (
              <button
                type="button"
                onClick={() => setCustomLogo(null)}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Reset Logo
              </button>
            )}
          </div>
        </div>

        {/* Notifikasi Servis & Pengingat */}
        <div className="space-y-3 pt-3 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-900">
            Pengingat Servis &amp; Notifikasi Push Harian
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Peringatkan H- Sebelum Servis Rutin
              </label>
              <select
                value={reminderDays}
                onChange={(e) => setReminderDays(Number(e.target.value))}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value={7}>7 Hari Sebelumnya</option>
                <option value={14}>14 Hari Sebelumnya</option>
                <option value={30}>30 Hari Sebelumnya</option>
                <option value={60}>60 Hari Sebelumnya</option>
              </select>
            </div>

            <div className="flex flex-col justify-end space-y-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={browserNotif}
                  onChange={async (e) => {
                    const val = e.target.checked;
                    if (val) {
                      const granted = await requestBrowserNotificationPermission();
                      if (granted !== 'granted') {
                        setErrorMsg('Izin notifikasi browser belum diberikan.');
                        return;
                      }
                      syncNativeMaintenanceReminder(
                        true,
                        dueMaintenanceCount,
                        'Jadwal servis preventif aktif'
                      );
                    }
                    setBrowserNotif(val);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Aktifkan Notifikasi Push &amp; PWA Service Worker
                </span>
              </label>
              <button
                type="button"
                onClick={handleTestNotifications}
                className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-[#003B73] hover:bg-blue-100"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Uji Coba Kirim Notifikasi Servis Sekarang</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs"
          >
            Simpan Identitas &amp; Notifikasi
          </button>
        </div>
      </form>

      {/* Pengaturan Prefix Kode & Counter */}
      <form
        onSubmit={handleSaveCodePrefixes}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs"
      >
        <h2 className="text-base font-bold text-slate-900">
          Prefix Kode Urut Otomatis &amp; Sinkronisasi Nomor Urut
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Tentukan awalan (prefix) penomoran otomatis untuk Aset dan Ruangan. Anda dapat menyinkronkan counter secara instan dengan nomor urut tertinggi pada data yang sudah diunggah.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Prefix Kode Aset (Contoh: INV-SKL)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={itemPrefixInput}
                onChange={(e) => setItemPrefixInput(e.target.value)}
                required
                className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-mono-tabular font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setConfirmCounterReset('item')}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-[#003B73] hover:bg-blue-100 whitespace-nowrap"
                title="Sesuaikan nomor urut dengan data tertinggi yang sudah diupload"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Sesuaikan Counter ({effectiveItemCounter})</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 font-mono-tabular">
              Nomor urut selanjutnya:{' '}
              <strong>
                {formatSequentialCode(itemPrefixInput, effectiveItemCounter + 1, 4)}
              </strong>
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Prefix Kode Ruangan (Contoh: R)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={roomPrefixInput}
                onChange={(e) => setRoomPrefixInput(e.target.value)}
                required
                className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-mono-tabular font-bold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setConfirmCounterReset('room')}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-semibold text-[#003B73] hover:bg-blue-100 whitespace-nowrap"
                title="Sesuaikan nomor urut ruangan dengan data tertinggi yang sudah diupload"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Sesuaikan Counter ({effectiveRoomCounter})</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 font-mono-tabular">
              Nomor urut ruangan selanjutnya:{' '}
              <strong>
                {formatSequentialCode(roomPrefixInput, effectiveRoomCounter + 1, 4)}
              </strong>
            </p>
          </div>
        </div>

        {confirmCounterReset && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span>
              Sesuaikan counter {confirmCounterReset === 'item' ? 'Aset' : 'Ruangan'} ke nomor tertinggi terunggah (
              {confirmCounterReset === 'item' ? highestItemSeq : highestRoomSeq})?
            </span>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSyncCounterFromData(confirmCounterReset)}
                className="min-h-[38px] flex-1 sm:flex-initial rounded-lg bg-amber-600 px-3.5 font-bold text-white hover:bg-amber-700"
              >
                Ya, Sesuaikan
              </button>
              <button
                type="button"
                onClick={() => setConfirmCounterReset(null)}
                className="min-h-[38px] flex-1 sm:flex-initial rounded-lg border border-amber-300 bg-white px-3.5 font-semibold text-amber-800"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#00529B] px-5 text-xs font-bold text-white hover:bg-[#003B73] shadow-xs"
          >
            Simpan Prefix &amp; Sinkronisasi Counter
          </button>
        </div>
      </form>

      {/* Kategori Ruangan & Kategori Aset */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Kategori Ruangan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Tag className="h-4 w-4 text-emerald-600" />
            <span>Kategori Ruangan</span>
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={newRoomCat}
              onChange={(e) => setNewRoomCat(e.target.value)}
              placeholder="Tambah kategori baru..."
              className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleAddCategory('room')}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {roomCategories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                <span>{cat}</span>
                {roomCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory('room', cat)}
                    className="text-slate-400 hover:text-rose-600"
                    title={`Hapus kategori ${cat}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Kategori Aset */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#00529B]" />
            <span>Kategori Aset / Barang</span>
          </h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={newItemCat}
              onChange={(e) => setNewItemCat(e.target.value)}
              placeholder="Tambah kategori aset..."
              className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleAddCategory('item')}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#00529B] px-3.5 text-xs font-semibold text-white hover:bg-[#003B73] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {itemCategories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                <span>{cat}</span>
                {itemCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory('item', cat)}
                    className="text-slate-400 hover:text-rose-600"
                    title={`Hapus kategori ${cat}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Tema Tampilan Aplikasi (Terang / Gelap) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {theme === 'dark' ? (
              <Moon className="h-5 w-5 text-[#00529B]" />
            ) : (
              <Sun className="h-5 w-5 text-amber-500" />
            )}
            <h2 className="text-base font-bold text-slate-900">
              Tema Tampilan Aplikasi
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Pilih mode tampilan Putih (Terang) atau Gelap (Dark Mode) sesuai kenyamanan mata Anda.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-xl border border-slate-200 bg-slate-50 p-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors ${
              theme === 'light'
                ? 'bg-[#00529B] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Terang (Putih)</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors ${
              theme === 'dark'
                ? 'bg-[#003B73] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            <span>Gelap (Dark)</span>
          </button>
        </div>
      </section>

      {/* Tentang Aplikasi & Buku Panduan */}
      <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 via-white to-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-[#00529B]" />
            <h2 className="text-base font-bold text-slate-900">
              Buku Panduan &amp; Tentang Aplikasi
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Baca buku panduan bergambar, unduh PDF panduan, atau lihat profil pengembang (Antonius Seno Pratomo, S.Kom).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-xs font-semibold text-white hover:bg-[#003B73] whitespace-nowrap shadow-xs"
          >
            <BookOpen className="h-4 w-4" />
            <span>Buka Buku Panduan</span>
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
          >
            <Info className="h-4 w-4 text-emerald-600" />
            <span>Tentang Aplikasi</span>
          </button>
        </div>
      </section>
    </div>
  );
};

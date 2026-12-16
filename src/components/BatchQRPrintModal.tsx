import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  Printer,
  QrCode,
  X,
} from 'lucide-react';
import { AppSettings, InventoryItem, LocationRoom } from '../types/inventory';
import {
  buildLabelEntries,
  downloadSheetPng,
  exportBatchLabelsPDF,
  getSheetGeometry,
  LabelPaperFormat,
  LabelTargetScope,
  paginateLabelsForSheets,
  renderSheetToPngDataUrl,
} from '../lib/batchLabels';
import { sortLocationsByNumber } from '../lib/utils';

interface BatchQRPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialScope?: LabelTargetScope;
  initialRoomFilterId?: string;
  initialSelectedItemIds?: string[];
  items: InventoryItem[];
  locations: LocationRoom[];
  settings: AppSettings;
}

export const BatchQRPrintModal: React.FC<BatchQRPrintModalProps> = ({
  isOpen,
  onClose,
  initialScope = 'items',
  initialRoomFilterId = 'ALL',
  initialSelectedItemIds,
  items,
  locations,
  settings,
}) => {
  const [scope, setScope] = useState<LabelTargetScope>(initialScope);
  const [roomFilterId, setRoomFilterId] = useState<string>(initialRoomFilterId);
  const [selectedIdsFilter, setSelectedIdsFilter] = useState<string[]>(
    initialSelectedItemIds ?? []
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyWithFoundationCode, setOnlyWithFoundationCode] = useState<boolean>(false);
  const [paperFormat, setPaperFormat] = useState<LabelPaperFormat>('tj121');
  const [startSlot, setStartSlot] = useState<number>(1);
  const [multiplyByQty, setMultiplyByQty] = useState<boolean>(false);
  const [showFoundationCode, setShowFoundationCode] = useState<boolean>(true);
  const [showCutBorder, setShowCutBorder] = useState<boolean>(false);
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(0);

  const [previewPngUrl, setPreviewPngUrl] = useState<string>('');
  const [renderingPreview, setRenderingPreview] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setScope(initialScope);
    setRoomFilterId(initialRoomFilterId);
    setSelectedIdsFilter(initialSelectedItemIds ?? []);
    setSearchQuery('');
    setOnlyWithFoundationCode(false);
    setShowFoundationCode(true);
    setActiveSheetIdx(0);
    setFeedback(null);
    setErrorMsg(null);
  }, [isOpen, initialScope, initialRoomFilterId, initialSelectedItemIds]);

  const selectedItemIdSet = useMemo(
    () => (selectedIdsFilter.length > 0 ? new Set(selectedIdsFilter) : undefined),
    [selectedIdsFilter]
  );

  const labelEntries = useMemo(() => {
    return buildLabelEntries(scope, items, locations, {
      roomFilterId,
      selectedItemIds: selectedItemIdSet,
      multiplyByQuantity: multiplyByQty,
      includeFoundationCode: showFoundationCode,
      onlyWithFoundationCode,
      searchQuery,
    });
  }, [
    scope,
    items,
    locations,
    roomFilterId,
    selectedItemIdSet,
    multiplyByQty,
    showFoundationCode,
    onlyWithFoundationCode,
    searchQuery,
  ]);

  const foundationStats = useMemo(() => {
    const assetEntries = labelEntries.filter((e) => e.typeLabel === 'Aset');
    const withFoundation = assetEntries.filter((e) => Boolean(e.foundationCode?.trim())).length;
    const totalRoomItemsWithFoundation = items.filter((it) => {
      if (roomFilterId !== 'ALL' && it.locationId !== roomFilterId) return false;
      if (selectedItemIdSet && !selectedItemIdSet.has(it.id)) return false;
      return Boolean(it.foundationCode?.trim());
    }).length;
    return {
      totalAssetsInEntries: assetEntries.length,
      withFoundationInEntries: withFoundation,
      totalAvailableWithFoundation: totalRoomItemsWithFoundation,
    };
  }, [labelEntries, items, roomFilterId, selectedItemIdSet]);

  const sheets = useMemo(
    () => paginateLabelsForSheets(labelEntries, startSlot),
    [labelEntries, startSlot]
  );

  const safeSheetIdx = Math.min(activeSheetIdx, Math.max(0, sheets.length - 1));
  const currentSheetSlots = sheets[safeSheetIdx] ?? [];
  const geom = useMemo(() => getSheetGeometry(paperFormat), [paperFormat]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setRenderingPreview(true);

    renderSheetToPngDataUrl(
      currentSheetSlots,
      { schoolName: settings.schoolName || settings.appName },
      paperFormat,
      showCutBorder
    )
      .then((url) => {
        if (!cancelled) setPreviewPngUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewPngUrl('');
      })
      .finally(() => {
        if (!cancelled) setRenderingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    currentSheetSlots,
    settings.schoolName,
    settings.appName,
    paperFormat,
    showCutBorder,
  ]);

  const handlePaperFormatChange = (nextFormat: LabelPaperFormat) => {
    setPaperFormat(nextFormat);
    setShowCutBorder(nextFormat === 'a4');
  };

  const handleDownloadPDF = async () => {
    if (labelEntries.length === 0) {
      setErrorMsg('Belum ada data aset atau ruangan untuk dicetak.');
      return;
    }
    setExportingPdf(true);
    setErrorMsg(null);
    try {
      const res = await exportBatchLabelsPDF({
        entries: labelEntries,
        schoolName: settings.schoolName || settings.appName,
        paperFormat,
        startSlot,
        showCutBorder,
      });
      setFeedback(
        `Berhasil mengunduh ${res.filename} (${res.labelCount} label · ${res.pageCount} lembar Tom & Jerry No. 121).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat PDF label.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadCurrentPng = () => {
    if (!previewPngUrl || labelEntries.length === 0) {
      setErrorMsg('Pratinjau gambar lembar belum siap atau data masih kosong.');
      return;
    }
    downloadSheetPng(previewPngUrl, safeSheetIdx + 1, paperFormat);
    setFeedback(
      `Lembar ke-${safeSheetIdx + 1} berhasil diunduh sebagai gambar PNG siap cetak.`
    );
  };

  const sortedLocations = useMemo(
    () => sortLocationsByNumber(locations),
    [locations]
  );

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

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 print:static print:inset-auto print:block print:bg-transparent print:backdrop-blur-none print:p-0"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5 print:max-w-none print:max-h-none print:overflow-visible print:rounded-none print:p-0 print:shadow-none print:space-y-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 sm:hidden no-print" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 no-print">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#00529B] shrink-0">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Cetak &amp; Unduh Barcode Label Tom &amp; Jerry No. 121
              </h2>
              <p className="text-xs text-slate-500">
                Ukuran standar stiker Tom &amp; Jerry No. 121: 38 × 75 mm · 2 kolom × 5 baris (10 label per lembar).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup modal cetak label"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Split: Configuration & Live Sheet Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 no-print">
          {/* Left Controls */}
          <div className="lg:col-span-6 space-y-4">
            {/* Target Scope */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <p className="text-xs font-bold text-slate-800">
                1. Pilih Data Barcode yang Akan Diunduh/Dicetak
              </p>

              {selectedIdsFilter.length > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] font-semibold text-[#003B73]">
                  <span>
                    Menampilkan {selectedIdsFilter.length} aset terpilih dari daftar.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIdsFilter([]);
                      setActiveSheetIdx(0);
                    }}
                    className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-[#00529B] border border-blue-200 hover:bg-blue-100"
                  >
                    Tampilkan Semua
                  </button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'items', label: `Aset (${items.length})` },
                    { id: 'rooms', label: `Ruangan (${locations.length})` },
                    { id: 'both', label: 'Keduanya' },
                  ] as { id: LabelTargetScope; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setScope(opt.id);
                      setActiveSheetIdx(0);
                    }}
                    className={`min-h-[40px] rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                      scope === opt.id
                        ? 'border-[#00529B] bg-[#00529B] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Filter Ruangan (Opsional)
                  </label>
                  <select
                    value={roomFilterId}
                    onChange={(e) => {
                      setRoomFilterId(e.target.value);
                      setActiveSheetIdx(0);
                    }}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    <option value="ALL">Semua Ruangan ({sortedLocations.length})</option>
                    {sortedLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Cari Nama / Kode Aset / Yayasan
                  </label>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setActiveSheetIdx(0);
                    }}
                    placeholder="Ketik nama, kode aset, atau kode yayasan..."
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
              </div>

              {(scope === 'items' || scope === 'both') && (
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={multiplyByQty}
                      onChange={(e) => {
                        setMultiplyByQty(e.target.checked);
                        setActiveSheetIdx(0);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-[#00529B] focus:ring-[#00529B]"
                    />
                    <span>Cetak label sejumlah unit aset (maks. 50 label/aset)</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showFoundationCode}
                      onChange={(e) => {
                        setShowFoundationCode(e.target.checked);
                        setActiveSheetIdx(0);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <span>Sertakan Kode Yayasan pada label &amp; data QR (jika terisi)</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={onlyWithFoundationCode}
                      onChange={(e) => {
                        setOnlyWithFoundationCode(e.target.checked);
                        setActiveSheetIdx(0);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <span>
                      Hanya cetak aset yang punya Kode Yayasan ({foundationStats.totalAvailableWithFoundation})
                    </span>
                  </label>

                  {showFoundationCode && (
                    <p
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                        foundationStats.withFoundationInEntries > 0
                          ? 'bg-indigo-50 text-indigo-800 border border-indigo-200/80'
                          : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                      }`}
                    >
                      {foundationStats.withFoundationInEntries > 0
                        ? `${foundationStats.withFoundationInEntries} dari ${foundationStats.totalAssetsInEntries} label aset menampilkan baris "Kd. Yayasan: ..." & menyematkannya ke QR.`
                        : 'Belum ada aset pada filter saat ini yang diisi Kode Yayasan. Isi Kode Yayasan di menu Aset agar otomatis ikut tercetak pada label.'}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Paper & Sheet Options */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <p className="text-xs font-bold text-slate-800">
                2. Format Kertas &amp; Posisi Stiker (Tom &amp; Jerry No. 121)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePaperFormatChange('tj121')}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    paperFormat === 'tj121'
                      ? 'border-[#00529B] bg-blue-50'
                      : 'border-slate-200 bg-white hover:bg-slate-100'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">
                    Lembar Tom &amp; Jerry No. 121
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    162 × 205 mm · 10 stiker (38×75 mm)
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handlePaperFormatChange('a4')}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    paperFormat === 'a4'
                      ? 'border-[#00529B] bg-blue-50'
                      : 'border-slate-200 bg-white hover:bg-slate-100'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">
                    Kertas A4 (10 Label T&amp;J 121)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    210 × 297 mm · 10 label (38×75 mm)
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Mulai dari Posisi Label ke- (1–10)
                  </label>
                  <select
                    value={startSlot}
                    onChange={(e) => {
                      setStartSlot(Number(e.target.value));
                      setActiveSheetIdx(0);
                    }}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    {Array.from({ length: 10 }, (_, idx) => idx + 1).map((n) => (
                      <option key={n} value={n}>
                        Slot #{n} (Baris {Math.ceil(n / 2)}, Kolom {n % 2 === 1 ? 1 : 2})
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer sm:pt-4">
                  <input
                    type="checkbox"
                    checked={showCutBorder}
                    onChange={(e) => setShowCutBorder(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#00529B] focus:ring-[#00529B]"
                  />
                  <span>Cetak garis batas / potong label</span>
                </label>
              </div>
            </div>

            {/* Summary & Action Buttons */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Total Barcode Siap Cetak:</span>
                <span className="font-mono-tabular font-bold text-[#003B73]">
                  {labelEntries.length} label · {sheets.length} lembar
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={exportingPdf || labelEntries.length === 0}
                  onClick={handleDownloadPDF}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-xs font-semibold text-white hover:bg-[#003B73] disabled:opacity-60 transition-colors"
                >
                  <FileText className="h-4 w-4" />
                  <span>
                    {exportingPdf
                      ? 'Menyiapkan PDF...'
                      : `Unduh PDF (${sheets.length} Lembar)`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!previewPngUrl || labelEntries.length === 0}
                  onClick={handleDownloadCurrentPng}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#00529B] bg-white px-4 text-xs font-semibold text-[#00529B] hover:bg-blue-50 disabled:opacity-60 transition-colors"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>Unduh PNG Lembar #{safeSheetIdx + 1}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={!previewPngUrl || labelEntries.length === 0}
                onClick={() => window.print()}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <Printer className="h-4 w-4 text-slate-600" />
                <span>Cetak Lembar #{safeSheetIdx + 1} Langsung</span>
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {errorMsg}
              </div>
            )}

            {feedback && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{feedback}</span>
              </div>
            )}
          </div>

          {/* Right Live Sheet Preview */}
          <div className="lg:col-span-6 flex flex-col rounded-2xl border border-slate-200 bg-slate-100 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Pratinjau 1 Lembar Tom &amp; Jerry No. 121
                </p>
                <p className="text-[11px] text-slate-500">
                  Ukuran kertas: {geom.pageW} × {geom.pageH} mm (10 label @ 75×38 mm)
                </p>
              </div>

              {sheets.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeSheetIdx === 0}
                    onClick={() => setActiveSheetIdx((p) => Math.max(0, p - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
                    aria-label="Lembar sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono-tabular px-2 text-xs font-semibold text-slate-700">
                    {safeSheetIdx + 1} / {sheets.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeSheetIdx >= sheets.length - 1}
                    onClick={() =>
                      setActiveSheetIdx((p) => Math.min(sheets.length - 1, p + 1))
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
                    aria-label="Lembar berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-200/70 p-3 min-h-[340px]">
              {labelEntries.length === 0 ? (
                <div className="text-center text-xs text-slate-500 px-4">
                  Belum ada data aset atau ruangan yang sesuai filter.
                </div>
              ) : renderingPreview && !previewPngUrl ? (
                <div className="text-xs font-medium text-slate-500">
                  Menyiapkan pratinjau lembar stiker...
                </div>
              ) : previewPngUrl ? (
                <img
                  src={previewPngUrl}
                  alt={`Pratinjau Lembar ${safeSheetIdx + 1} Label Tom & Jerry No. 121`}
                  className="max-h-[440px] w-auto rounded-lg border border-slate-300 bg-white shadow-md object-contain"
                />
              ) : null}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Tip: Untuk stiker T&amp;J 121 asli, matikan garis batas saat cetak.</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#00529B]">
                <Download className="h-3 w-3" />
                <span>254 DPI PNG / PDF</span>
              </span>
            </div>
          </div>
        </div>

        {/* Dedicated Print-Only Sheet Container */}
        {previewPngUrl && (
          <div className="hidden print:block print:m-0 print:p-0">
            <img
              src={previewPngUrl}
              alt="Cetak Lembar Label Tom & Jerry No. 121"
              style={{
                width: `${geom.pageW}mm`,
                height: `${geom.pageH}mm`,
                objectFit: 'contain',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

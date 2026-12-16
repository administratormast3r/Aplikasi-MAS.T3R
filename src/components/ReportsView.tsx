import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Columns3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSignature,
  FileSpreadsheet,
  FileText,
  Frame,
  KeyRound,
  Layers,
  Mail,
  MessageSquare,
  Printer,
  QrCode,
  Send,
  Sheet,
  SlidersHorizontal,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { resolveAppPath } from '../lib/appUrl';
import {
  ActivityCategory,
  AppSettings,
  InventoryItem,
  ItemReportColumnKey,
  LocationRoom,
  MaintenanceLog,
  ReportMode,
  ReportSignatorySettings,
  RoomSummaryColumnKey,
  StoredUserRecord,
  UserProfile,
} from '../types/inventory';
import {
  buildQuickRecapSheetRows,
  DEFAULT_ROOM_SUMMARY_COLUMNS,
  exportReportToExcel,
  exportReportToPDF,
  filterItemsByDateRange,
  generateReportPDFBase64,
  generateReportPDFBlobUrl,
  getCategorySummaryRecords,
  getDefaultItemColumns,
  getFilteredMaintenanceLogs,
  getItemCellText,
  getItemNameSummaryRecords,
  getRoomCellText,
  ITEM_REPORT_COLUMNS,
  ROOM_SUMMARY_COLUMNS,
} from '../lib/reports';
import {
  addDaysISO,
  formatDateID,
  formatRupiah,
  getMaintenanceStatus,
  normalizePhonePreserveLeadingZero,
  normalizeWhatsAppInternational,
  sortLocationsByNumber,
  todayISO,
} from '../lib/utils';
import {
  isValidAppsScriptUrl,
  sendReportEmailViaAppsScript,
  sendReportWhatsAppViaAppsScript,
  writeQuickRecapViaAppsScript,
} from '../lib/appsScriptTemplate';
import { getAccessToken } from '../lib/googleAuth';
import { writeQuickRecapToSheet } from '../lib/googleSheets';
import {
  clearStoredWaGatewayConfig,
  getStoredWaGatewayConfig,
  isValidGatewayUrl,
  saveStoredWaGatewayConfig,
  sendViaWaGatewayDirect,
  WA_GATEWAY_PRESETS,
  WaGatewayProvider,
} from '../lib/waGatewayConfig';
import { createDefaultReportSignatures } from '../data/seedData';
import { ReportSignaturesEditor } from './ReportSignaturesEditor';

interface ReportsViewProps {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs?: MaintenanceLog[];
  onSaveSettings: (updated: AppSettings) => Promise<void>;
  onOpenBatchQR: () => void;
  canEditSignatures?: boolean;
  currentUser?: UserProfile;
  users?: StoredUserRecord[];
  onOpenSheetsSettings?: () => void;
  onOpenCleanlinessChecklistModal?: () => void;
  onPrintBulkMaintenanceCards?: (
    targetItems: InventoryItem[],
    scopeLabel: string
  ) => Promise<void>;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
  onRecordActivity?: (entry: {
    category: ActivityCategory;
    action: string;
    targetType?: string;
    targetId?: string;
    targetName?: string;
    details: string;
  }) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  settings,
  locations,
  items,
  maintenanceLogs = [],
  onSaveSettings,
  onOpenBatchQR,
  canEditSignatures = true,
  currentUser,
  users = [],
  onOpenSheetsSettings,
  onOpenCleanlinessChecklistModal,
  onPrintBulkMaintenanceCards,
  onNotify,
  onRecordActivity,
}) => {
  const REPORTS_PREFS_KEY = 'mast3r_reports_prefs_v1';
  const initialReportPrefs = useMemo(() => {
    try {
      const raw = window.localStorage.getItem(REPORTS_PREFS_KEY);
      return raw
        ? (JSON.parse(raw) as {
            mode?: ReportMode;
            selectedRoomId?: string;
            selectedCategory?: string;
            printLayout?: 'normal' | 'single-page';
          })
        : {};
    } catch {
      return {};
    }
  }, []);

  const [mode, setMode] = useState<ReportMode>(
    initialReportPrefs.mode === 'by-category'
      ? 'all-items'
      : initialReportPrefs.mode ?? 'by-room'
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    initialReportPrefs.selectedRoomId ?? locations[0]?.id ?? ''
  );
  const [filterRoomId, setFilterRoomId] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialReportPrefs.selectedCategory ?? 'ALL'
  );
  const [printLayout, setPrintLayout] = useState<'normal' | 'single-page'>(
    initialReportPrefs.printLayout === 'single-page' ? 'single-page' : 'normal'
  );
  const [startDate, setStartDate] = useState<string>(() => addDaysISO(todayISO(), -30));
  const [endDate, setEndDate] = useState<string>(() => todayISO());
  const [dateBasis, setDateBasis] = useState<'created' | 'acquired'>('created');
  const [selectedDamagedCondition, setSelectedDamagedCondition] = useState<
    'ALL' | 'Rusak Berat' | 'Rusak Ringan' | 'Perlu Perawatan'
  >('ALL');
  const [selectedMaintenanceType, setSelectedMaintenanceType] = useState<
    'ALL' | 'Rutin' | 'Perbaikan' | 'Inspeksi'
  >('ALL');
  const [selectedMaintenanceUrgency, setSelectedMaintenanceUrgency] = useState<
    'ALL' | 'overdue' | 'due-soon' | 'scheduled'
  >('ALL');
  const [pdfPreviewState, setPdfPreviewState] = useState<{
    blobUrl: string;
    filename: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const [printingBulkCards, setPrintingBulkCards] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        REPORTS_PREFS_KEY,
        JSON.stringify({ mode, selectedRoomId, selectedCategory, printLayout })
      );
    } catch {
      // Ignore storage error
    }
  }, [mode, selectedRoomId, selectedCategory, printLayout]);

  const [selectedItemCols, setSelectedItemCols] = useState<ItemReportColumnKey[]>(() =>
    getDefaultItemColumns('by-room')
  );
  const [selectedRoomCols, setSelectedRoomCols] = useState<RoomSummaryColumnKey[]>(
    () => [...DEFAULT_ROOM_SUMMARY_COLUMNS]
  );

  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [draftSignatures, setDraftSignatures] = useState<ReportSignatorySettings>(() => ({
    ...createDefaultReportSignatures(),
    ...(settings.reportSignatures ?? {}),
  }));
  const [sigError, setSigError] = useState<string | null>(null);
  const [savingSigs, setSavingSigs] = useState(false);

  const [lastExportMsg, setLastExportMsg] = useState<string | null>(null);
  const [lastSheetRecapUrl, setLastSheetRecapUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportingType, setExportingType] = useState<
    'pdf' | 'preview-pdf' | 'excel' | 'room-summary-pdf' | 'sheet-recap' | null
  >(null);

  // Send Report (Email / WhatsApp via Apps Script) state
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendChannel, setSendChannel] = useState<'email' | 'whatsapp'>('email');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetPhone, setTargetPhone] = useState('');
  const [senderNameInput, setSenderNameInput] = useState(currentUser?.displayName || '');
  const [senderEmailInput, setSenderEmailInput] = useState(currentUser?.email || '');
  const [senderPhoneInput, setSenderPhoneInput] = useState(
    currentUser?.phoneNumber || currentUser?.whatsappNumber || ''
  );
  const [emailSubject, setEmailSubject] = useState('');
  const [reportMessageBody, setReportMessageBody] = useState('');
  const [attachPdf, setAttachPdf] = useState(true);
  const [sendingReport, setSendingReport] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [waResult, setWaResult] = useState<{
    waLink: string;
    driveFileUrl?: string | null;
    gatewaySent?: boolean;
  } | null>(null);
  const [lastWaLaunch, setLastWaLaunch] = useState<{
    waLink: string;
    targetPhone: string;
    driveFileUrl?: string | null;
    gatewaySent?: boolean;
    message: string;
  } | null>(null);

  const initialGateway = useMemo(() => getStoredWaGatewayConfig(), []);
  const [waDeliveryMode, setWaDeliveryMode] = useState<'gateway' | 'wa_me'>(() =>
    isValidGatewayUrl(initialGateway.url) && initialGateway.token.trim().length > 0
      ? 'gateway'
      : 'wa_me'
  );
  const [waProvider, setWaProvider] = useState<WaGatewayProvider>(initialGateway.provider);
  const [waGatewayUrl, setWaGatewayUrl] = useState(initialGateway.url);
  const [waGatewayToken, setWaGatewayToken] = useState(initialGateway.token);
  const [showWaToken, setShowWaToken] = useState(false);
  const [showGatewayPanel, setShowGatewayPanel] = useState(!initialGateway.token);
  const [gatewayFeedback, setGatewayFeedback] = useState<string | null>(null);
  const [serverHasGateway, setServerHasGateway] = useState(false);
  const [pendingReportConfirm, setPendingReportConfirm] = useState<{
    kind: 'pdf' | 'room-summary-pdf' | 'excel' | 'sheet-recap' | 'send-email' | 'send-whatsapp';
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(resolveAppPath('api/wa-gateway/status'))
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { serverConfigured?: boolean } | null) => {
        if (active && data?.serverConfigured) {
          setServerHasGateway(true);
        }
      })
      .catch(() => {
        // Ignore when running offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!lastExportMsg) return;
    const t = window.setTimeout(() => setLastExportMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [lastExportMsg]);

  useEffect(() => {
    if (!exportError) return;
    const t = window.setTimeout(() => setExportError(null), 5000);
    return () => window.clearTimeout(t);
  }, [exportError]);

  useEffect(() => {
    if (!sigError) return;
    const t = window.setTimeout(() => setSigError(null), 5000);
    return () => window.clearTimeout(t);
  }, [sigError]);

  useEffect(() => {
    if (!sendError) return;
    const t = window.setTimeout(() => setSendError(null), 5000);
    return () => window.clearTimeout(t);
  }, [sendError]);

  useEffect(() => {
    if (!sendSuccess) return;
    const t = window.setTimeout(() => setSendSuccess(null), 5000);
    return () => window.clearTimeout(t);
  }, [sendSuccess]);

  useEffect(() => {
    if (!gatewayFeedback) return;
    const t = window.setTimeout(() => setGatewayFeedback(null), 5000);
    return () => window.clearTimeout(t);
  }, [gatewayFeedback]);

  useEffect(() => {
    const url = pdfPreviewState?.blobUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [pdfPreviewState?.blobUrl]);

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );

  const sortedLocations = useMemo(
    () => sortLocationsByNumber(locations),
    [locations]
  );

  const effectiveRoomId =
    selectedRoomId && sortedLocations.some((l) => l.id === selectedRoomId)
      ? selectedRoomId
      : (sortedLocations[0]?.id ?? '');

  const availableItemCategories = useMemo(() => {
    const set = new Set<string>(settings.itemCategories || []);
    for (const item of items) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set);
  }, [settings.itemCategories, items]);

  const handleChangeMode = (nextMode: ReportMode) => {
    setMode(nextMode);
    if (
      nextMode !== 'room-summary' &&
      nextMode !== 'category-summary' &&
      nextMode !== 'stock-opname' &&
      nextMode !== 'by-item-name' &&
      nextMode !== 'maintenance-history'
    ) {
      setSelectedItemCols(getDefaultItemColumns(nextMode));
    }
  };

  const toggleItemColumn = (colKey: ItemReportColumnKey) => {
    setSelectedItemCols((prev) => {
      if (prev.includes(colKey)) {
        if (prev.length <= 1) return prev;
        return prev.filter((k) => k !== colKey);
      }
      const order = ITEM_REPORT_COLUMNS.map((c) => c.key);
      const nextSet = new Set([...prev, colKey]);
      return order.filter((k) => nextSet.has(k));
    });
  };

  const toggleRoomColumn = (colKey: RoomSummaryColumnKey) => {
    setSelectedRoomCols((prev) => {
      if (prev.includes(colKey)) {
        if (prev.length <= 1) return prev;
        return prev.filter((k) => k !== colKey);
      }
      const order = ROOM_SUMMARY_COLUMNS.map((c) => c.key);
      const nextSet = new Set([...prev, colKey]);
      return order.filter((k) => nextSet.has(k));
    });
  };

  const applyPreset = (preset: 'compact' | 'standard' | 'all') => {
    if (mode === 'room-summary') {
      if (preset === 'compact') {
        setSelectedRoomCols(['no', 'code', 'name', 'itemTypes', 'totalUnits', 'totalValue']);
      } else if (preset === 'standard') {
        setSelectedRoomCols([...DEFAULT_ROOM_SUMMARY_COLUMNS]);
      } else {
        setSelectedRoomCols(ROOM_SUMMARY_COLUMNS.map((c) => c.key));
      }
    } else {
      if (preset === 'compact') {
        setSelectedItemCols(['no', 'code', 'foundationCode', 'name', 'brandModel', 'quantity', 'condition']);
      } else if (preset === 'standard') {
        setSelectedItemCols(getDefaultItemColumns(mode));
      } else {
        setSelectedItemCols(ITEM_REPORT_COLUMNS.map((c) => c.key));
      }
    }
  };

  const previewItems = useMemo(() => {
    const baseOptRoom =
      mode !== 'by-room' && filterRoomId !== 'ALL'
        ? items.filter((i) => i.locationId === filterRoomId)
        : items;

    if (mode === 'by-room') {
      return items
        .filter((i) => i.locationId === effectiveRoomId)
        .sort((a, b) => a.code.localeCompare(b.code, 'id'));
    }
    if (mode === 'category-summary') {
      return baseOptRoom;
    }
    if (mode === 'stock-opname') {
      return baseOptRoom
        .filter((i) => selectedCategory === 'ALL' || i.category === selectedCategory)
        .sort((a, b) => {
          const ra = locationMap.get(a.locationId)?.name || '';
          const rb = locationMap.get(b.locationId)?.name || '';
          return ra.localeCompare(rb, 'id') || a.code.localeCompare(b.code, 'id');
        });
    }
    if (mode === 'all-items' || mode === 'by-category') {
      if (selectedCategory === 'ALL') {
        return [...baseOptRoom].sort(
          (a, b) =>
            a.category.localeCompare(b.category, 'id') ||
            a.code.localeCompare(b.code, 'id')
        );
      }
      return baseOptRoom
        .filter((i) => i.category === selectedCategory)
        .sort((a, b) => a.code.localeCompare(b.code, 'id'));
    }
    if (mode === 'by-item-name') {
      return [...baseOptRoom]
        .filter((i) => selectedCategory === 'ALL' || i.category === selectedCategory)
        .sort((a, b) => a.name.localeCompare(b.name, 'id'));
    }
    if (mode === 'by-date-range') {
      return filterItemsByDateRange(baseOptRoom, startDate, endDate, dateBasis);
    }
    if (mode === 'maintenance') {
      const urgencyRank: Record<string, number> = {
        overdue: 0,
        'due-soon': 1,
        scheduled: 2,
        none: 3,
      };
      return baseOptRoom
        .filter((item) => {
          const st = getMaintenanceStatus(item, settings.reminderDaysBefore);
          if (selectedMaintenanceUrgency !== 'ALL') {
            return st.urgency === selectedMaintenanceUrgency;
          }
          return (
            st.urgency === 'overdue' ||
            st.urgency === 'due-soon' ||
            item.condition !== 'Baik' ||
            item.maintenanceIntervalDays > 0
          );
        })
        .sort((a, b) => {
          const sa = getMaintenanceStatus(a, settings.reminderDaysBefore);
          const sb = getMaintenanceStatus(b, settings.reminderDaysBefore);
          const rankDiff = (urgencyRank[sa.urgency] ?? 9) - (urgencyRank[sb.urgency] ?? 9);
          if (rankDiff !== 0) return rankDiff;
          const da = a.nextMaintenanceDate ?? '9999-12-31';
          const db = b.nextMaintenanceDate ?? '9999-12-31';
          return da.localeCompare(db) || a.code.localeCompare(b.code, 'id');
        });
    }
    if (mode === 'damaged-items') {
      const severityRank: Record<string, number> = {
        'Rusak Berat': 0,
        'Rusak Ringan': 1,
        'Perlu Perawatan': 2,
        Baik: 3,
      };
      return baseOptRoom
        .filter((item) =>
          selectedDamagedCondition === 'ALL'
            ? item.condition !== 'Baik'
            : item.condition === selectedDamagedCondition
        )
        .sort((a, b) => {
          const diff = (severityRank[a.condition] ?? 9) - (severityRank[b.condition] ?? 9);
          if (diff !== 0) return diff;
          return a.code.localeCompare(b.code, 'id');
        });
    }
    if (mode === 'legacy-assets') {
      return baseOptRoom
        .filter((item) => Boolean(item.isLegacyAsset))
        .sort((a, b) => a.code.localeCompare(b.code, 'id'));
    }
    return [...baseOptRoom].sort((a, b) => a.code.localeCompare(b.code, 'id'));
  }, [
    mode,
    items,
    locationMap,
    effectiveRoomId,
    filterRoomId,
    selectedCategory,
    selectedDamagedCondition,
    selectedMaintenanceUrgency,
    startDate,
    endDate,
    dateBasis,
    settings.reminderDaysBefore,
  ]);

  const filteredLogsPreview = useMemo(
    () =>
      mode === 'maintenance-history'
        ? getFilteredMaintenanceLogs(
            maintenanceLogs,
            startDate,
            endDate,
            selectedMaintenanceType,
            filterRoomId !== 'ALL' ? filterRoomId : undefined,
            items
          )
        : [],
    [mode, maintenanceLogs, startDate, endDate, selectedMaintenanceType, filterRoomId, items]
  );

  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const buildReportContext = () => ({
    mode,
    settings,
    locations,
    items,
    maintenanceLogs,
    selectedLocationId: mode === 'by-room' ? effectiveRoomId : filterRoomId,
    selectedCategory,
    selectedDamagedCondition,
    selectedMaintenanceType,
    selectedMaintenanceUrgency,
    startDate,
    endDate,
    dateBasis,
    selectedItemColumns: selectedItemCols,
    selectedRoomColumns: selectedRoomCols,
    printLayout,
  });

  const handleDownloadPDF = async () => {
    setExportError(null);
    setLastSheetRecapUrl(null);
    setExportingType('pdf');
    try {
      const filename = await exportReportToPDF(buildReportContext());
      setLastExportMsg(
        printLayout === 'single-page'
          ? `Laporan PDF 1 Lembar A4 (Siap Bingkai) berhasil dibuat: ${filename}`
          : `Laporan PDF (A4 Portrait) berhasil dibuat: ${filename}`
      );
      onRecordActivity?.({
        category: 'report',
        action: 'Unduh Laporan PDF',
        targetType: 'Laporan PDF',
        targetName: filename,
        details: `Mencetak laporan PDF mode "${mode}" (${printLayout === 'single-page' ? '1 Lembar' : 'Standar A4'}) -> ${filename}.`,
      });
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal membuat file PDF.');
    } finally {
      setExportingType(null);
    }
  };

  const handlePreviewPDF = async () => {
    setExportError(null);
    setExportingType('preview-pdf');
    try {
      const preview = await generateReportPDFBlobUrl(buildReportContext());
      setPdfPreviewState(preview);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal menyiapkan pratinjau PDF.');
    } finally {
      setExportingType(null);
    }
  };

  const handleQuickPrintRoomSummaryPDF = async () => {
    setExportError(null);
    setLastSheetRecapUrl(null);
    setExportingType('room-summary-pdf');
    try {
      const filename = await exportReportToPDF({
        mode: 'room-summary',
        settings,
        locations,
        items,
        selectedRoomColumns: selectedRoomCols,
        printLayout,
      });
      setLastExportMsg(
        printLayout === 'single-page'
          ? `PDF Rekap Per Ruangan (1 Lembar Siap Bingkai) berhasil diunduh: ${filename}`
          : `PDF Rekap Per Ruangan berhasil diunduh: ${filename}`
      );
      onRecordActivity?.({
        category: 'report',
        action: 'Cetak Rekap Per Ruangan PDF',
        targetType: 'Laporan PDF',
        targetName: filename,
        details: `Mencetak rekap semua ruangan (${locations.length} ruangan) -> ${filename}.`,
      });
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal membuat PDF Rekap Per Ruangan.');
    } finally {
      setExportingType(null);
    }
  };

  const handleDownloadExcel = async () => {
    setExportError(null);
    setLastSheetRecapUrl(null);
    setExportingType('excel');
    try {
      const filename = await exportReportToExcel(buildReportContext());
      setLastExportMsg(`Laporan Excel berhasil dibuat: ${filename}`);
      onRecordActivity?.({
        category: 'report',
        action: 'Unduh Laporan Excel',
        targetType: 'Laporan Excel',
        targetName: filename,
        details: `Mengunduh laporan Excel mode "${mode}" -> ${filename}.`,
      });
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal membuat file Excel.');
    } finally {
      setExportingType(null);
    }
  };

  const hasValidAppsScript = isValidAppsScriptUrl(settings.appsScriptUrl || '');
  const hasOAuthSpreadsheet = Boolean(settings.spreadsheetId && getAccessToken());
  const canWriteSheetRecap = hasValidAppsScript || hasOAuthSpreadsheet;

  const hasGatewayConfig =
    serverHasGateway ||
    (isValidGatewayUrl(waGatewayUrl) && waGatewayToken.trim().length > 0);

  const handleWriteQuickRecapToSheet = async () => {
    const scriptUrl = (settings.appsScriptUrl || '').trim();
    const oauthToken = getAccessToken();
    const canViaScript = isValidAppsScriptUrl(scriptUrl);
    const canViaOAuth = Boolean(settings.spreadsheetId && oauthToken);

    if (!canViaScript && !canViaOAuth) {
      setExportError(
        'URL Google Apps Script belum terhubung. Silakan atur URL Apps Script di menu Kelola Database terlebih dahulu.'
      );
      return;
    }

    setExportError(null);
    setLastExportMsg(null);
    setLastWaLaunch(null);
    setLastSheetRecapUrl(null);
    setExportingType('sheet-recap');
    try {
      const recap = buildQuickRecapSheetRows(buildReportContext());
      if (canViaScript) {
        const res = await writeQuickRecapViaAppsScript(scriptUrl, {
          spreadsheetId: settings.spreadsheetId,
          sheetName: 'Rekap_Laporan',
          rows: recap.rows,
          writeMode: 'replace',
        });
        setLastSheetRecapUrl(res.spreadsheetUrl || null);
        const mismatchNote = res.targetMismatch
          ? ` (Catatan: tertulis ke Spreadsheet "${res.spreadsheetTitle}" karena Link Spreadsheet ID di pengaturan berbeda/tidak dapat diakses — klik "Buka Google Sheet" di kanan untuk melihat tabnya).`
          : '';
        const msg = `Rekap "${recap.title}" (${res.writtenRowCount} baris) berhasil ditulis ke tab "${res.sheetName}" di Spreadsheet "${res.spreadsheetTitle}"!${mismatchNote}`;
        setLastExportMsg(msg);
        onNotify?.(msg, 'success');
        onRecordActivity?.({
          category: 'report',
          action: 'Simpan Rekap ke Google Sheets',
          targetType: res.sheetName,
          targetName: recap.title,
          details: `Menulis ${res.writtenRowCount} baris rekap ke tab ${res.sheetName} (${res.spreadsheetTitle}).`,
        });
      } else if (settings.spreadsheetId && oauthToken) {
        const res = await writeQuickRecapToSheet(oauthToken, settings.spreadsheetId, {
          sheetName: 'Rekap_Laporan',
          rows: recap.rows,
          writeMode: 'replace',
        });
        setLastSheetRecapUrl(res.spreadsheetUrl || null);
        const msg = `Rekap "${recap.title}" (${res.writtenRowCount} baris) berhasil ditulis ke tab "${res.sheetName}" di Spreadsheet "${res.spreadsheetTitle}"!`;
        setLastExportMsg(msg);
        onNotify?.(msg, 'success');
        onRecordActivity?.({
          category: 'report',
          action: 'Simpan Rekap ke Google Sheets',
          targetType: res.sheetName,
          targetName: recap.title,
          details: `Menulis ${res.writtenRowCount} baris rekap ke tab ${res.sheetName} (${res.spreadsheetTitle}).`,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menulis tab rekap laporan ke Spreadsheet.';
      setExportError(msg);
      onNotify?.(msg, 'error');
    } finally {
      setExportingType(null);
    }
  };

  const handleSaveWaGateway = () => {
    setSendError(null);
    setGatewayFeedback(null);
    const cleanUrl = waGatewayUrl.trim();
    const cleanToken = waGatewayToken.trim();
    if (!isValidGatewayUrl(cleanUrl)) {
      setSendError('URL WhatsApp Gateway harus diawali https:// yang valid.');
      return;
    }
    if (!cleanToken) {
      setSendError('Token API WhatsApp Gateway (Fonnte/Wablas) wajib diisi.');
      return;
    }
    saveStoredWaGatewayConfig({
      provider: waProvider,
      url: cleanUrl,
      token: cleanToken,
    });
    setWaDeliveryMode('gateway');
    setGatewayFeedback(
      'Konfigurasi WhatsApp Gateway tersimpan di perangkat ini. Pengiriman WA akan berjalan langsung tanpa membuka wa.me.'
    );
    setShowGatewayPanel(false);
  };

  const handleClearWaGateway = () => {
    clearStoredWaGatewayConfig();
    setWaProvider('fonnte');
    setWaGatewayUrl(WA_GATEWAY_PRESETS.fonnte.defaultUrl);
    setWaGatewayToken('');
    setGatewayFeedback(null);
    setShowGatewayPanel(true);
    if (!serverHasGateway) {
      setWaDeliveryMode('wa_me');
    }
  };

  const openSendReportModal = (defaultChannel: 'email' | 'whatsapp') => {
    const freshGw = getStoredWaGatewayConfig();
    const gwReady =
      serverHasGateway ||
      (isValidGatewayUrl(freshGw.url) && freshGw.token.trim().length > 0);
    setWaProvider(freshGw.provider);
    setWaGatewayUrl(freshGw.url);
    setWaGatewayToken(freshGw.token);
    setWaDeliveryMode(gwReady ? 'gateway' : 'wa_me');
    setShowGatewayPanel(!freshGw.token && !serverHasGateway);
    setGatewayFeedback(null);

    const modeLabel = reportModes.find((m) => m.id === mode)?.title || 'Laporan Inventaris';
    const roomDetail =
      mode === 'by-room' && selectedRoomObj
        ? ` (${selectedRoomObj.name} - ${selectedRoomObj.code})`
        : '';
    const defaultSubj = `[${settings.appName}] ${modeLabel}${roomDetail} - ${settings.schoolName}`;
    const valueText = showNominalPrices
      ? `\nEstimasi Total Nilai: ${formatRupiah(previewSummary.totalValue)}`
      : '';
    const defaultBody =
      mode === 'maintenance-history'
        ? `Yth. Bapak/Ibu,\n\nBerikut kami sampaikan ${modeLabel} untuk ${settings.schoolName}.\n\nRingkasan Servis:\n- Total Catatan Servis: ${filteredLogsPreview.length} riwayat\n- Total Biaya Perawatan: ${formatRupiah(previewSummary.totalServiceCost)}\n\nTerima kasih.`
        : `Yth. Bapak/Ibu,\n\nBerikut kami sampaikan ${modeLabel}${roomDetail} untuk ${settings.schoolName}.\n\nRingkasan Data:\n- Jumlah Ruangan: ${locations.length}\n- Total Entri / Jenis Aset: ${previewSummary.entryCount}\n- Total Unit Barang: ${previewSummary.totalUnits} unit\n- Kondisi Baik: ${previewSummary.goodUnits} unit | Perlu Perawatan/Rusak: ${previewSummary.attentionUnits} unit${valueText}\n\nTerima kasih.`;

    setSendChannel(defaultChannel);
    setSenderNameInput(currentUser?.displayName || settings.reportSignatures?.adminSarprasName || settings.appName);
    setSenderEmailInput(currentUser?.email || '');
    setSenderPhoneInput(currentUser?.phoneNumber || currentUser?.whatsappNumber || '');
    setEmailSubject(defaultSubj);
    setReportMessageBody(defaultBody);
    setAttachPdf(true);
    setSendError(null);
    setSendSuccess(null);
    setWaResult(null);
    setSendModalOpen(true);
  };

  const requestConfirmReportAction = (
    kind: 'pdf' | 'room-summary-pdf' | 'excel' | 'sheet-recap' | 'send-email' | 'send-whatsapp'
  ) => {
    setPendingReportConfirm({ kind });
  };

  const executeConfirmedReportAction = () => {
    if (!pendingReportConfirm) return;
    const action = pendingReportConfirm.kind;
    setPendingReportConfirm(null);
    if (action === 'pdf') {
      void handleDownloadPDF();
    } else if (action === 'room-summary-pdf') {
      void handleQuickPrintRoomSummaryPDF();
    } else if (action === 'excel') {
      void handleDownloadExcel();
    } else if (action === 'sheet-recap') {
      void handleWriteQuickRecapToSheet();
    } else if (action === 'send-email') {
      openSendReportModal('email');
    } else {
      openSendReportModal('whatsapp');
    }
  };

  const handleSubmitSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);
    setSendSuccess(null);
    setWaResult(null);

    const scriptUrl = (settings.appsScriptUrl || '').trim();
    const scriptReady = isValidAppsScriptUrl(scriptUrl);

    if (sendChannel === 'email' && !scriptReady) {
      setSendError(
        'URL Google Apps Script Web App belum diatur. Silakan isi URL Apps Script di menu Kelola Database terlebih dahulu.'
      );
      return;
    }

    const useGatewayMode = sendChannel === 'whatsapp' && waDeliveryMode === 'gateway';
    const cleanGatewayUrl = waGatewayUrl.trim();
    const cleanGatewayToken = waGatewayToken.trim();
    const clientGatewayReady =
      isValidGatewayUrl(cleanGatewayUrl) && cleanGatewayToken.length > 0;

    if (useGatewayMode && !clientGatewayReady && !serverHasGateway) {
      setSendError(
        'Token WhatsApp Gateway (Fonnte/Wablas) belum diisi. Tempel token Anda lalu simpan, atau pilih opsi "Pakai wa.me (Tanpa Token)".'
      );
      setShowGatewayPanel(true);
      return;
    }

    setSendingReport(true);
    try {
      let pdfBase64: string | undefined;
      let fileName: string | undefined;
      if (attachPdf && scriptReady) {
        const pdfPayload = await generateReportPDFBase64(buildReportContext());
        pdfBase64 = pdfPayload.pdfBase64;
        fileName = pdfPayload.filename;
      }

      if (sendChannel === 'email') {
        const cleanedTarget = targetEmail.trim();
        if (!cleanedTarget || !cleanedTarget.includes('@')) {
          throw new Error('Masukkan alamat email tujuan yang valid.');
        }
        const res = await sendReportEmailViaAppsScript(scriptUrl, {
          targetEmail: cleanedTarget,
          senderEmail: senderEmailInput.trim() || undefined,
          senderName: senderNameInput.trim() || settings.appName,
          senderPhone: normalizePhonePreserveLeadingZero(senderPhoneInput) || undefined,
          subject: emailSubject.trim() || `Laporan ${settings.appName}`,
          messageText: reportMessageBody.trim(),
          pdfBase64,
          fileName,
        });
        setLastWaLaunch(null);
        setSendModalOpen(false);
        setLastExportMsg(res.message);
        onNotify?.(res.message, 'success');
        onRecordActivity?.({
          category: 'report',
          action: 'Kirim Laporan via Email',
          targetType: 'Email',
          targetName: cleanedTarget,
          details: `Mengirim laporan (${emailSubject.trim() || settings.appName}) ke ${cleanedTarget}${attachPdf ? ' dengan lampiran PDF' : ''}.`,
        });
      } else {
        const normalizedTargetPhone = normalizeWhatsAppInternational(targetPhone);
        if (!normalizedTargetPhone || normalizedTargetPhone.length < 8) {
          throw new Error(
            'Masukkan nomor WhatsApp tujuan yang valid (misal: 081234567890 atau +6281234567890).'
          );
        }

        if (useGatewayMode && clientGatewayReady) {
          saveStoredWaGatewayConfig({
            provider: waProvider,
            url: cleanGatewayUrl,
            token: cleanGatewayToken,
          });
        }

        const cleanSenderName = senderNameInput.trim() || settings.appName;
        const cleanSenderPhone = normalizePhonePreserveLeadingZero(senderPhoneInput);
        const cleanSenderEmail = senderEmailInput.trim();
        const senderFooter = `\n\nDari: ${cleanSenderName}${
          cleanSenderPhone ? ` (WA: ${cleanSenderPhone})` : ''
        }${cleanSenderEmail ? ` | Email: ${cleanSenderEmail}` : ''}`;

        let driveFileUrl: string | null = null;
        let waLinkFallback = `https://wa.me/${normalizedTargetPhone}?text=${encodeURIComponent(
          `${reportMessageBody.trim()}${senderFooter}`
        )}`;

        if (scriptReady) {
          const res = await sendReportWhatsAppViaAppsScript(scriptUrl, {
            targetPhone: normalizedTargetPhone,
            textMessage: reportMessageBody.trim(),
            senderName: cleanSenderName,
            senderPhone: cleanSenderPhone || undefined,
            senderEmail: cleanSenderEmail || undefined,
            pdfBase64,
            fileName,
            gatewayUrl: useGatewayMode && clientGatewayReady ? cleanGatewayUrl : undefined,
            gatewayToken: useGatewayMode && clientGatewayReady ? cleanGatewayToken : undefined,
            skipGateway: !useGatewayMode,
          });
          driveFileUrl = res.driveFileUrl ?? null;
          waLinkFallback = res.waLink;

          if (useGatewayMode && res.gatewaySent) {
            setSendModalOpen(false);
            setLastWaLaunch({
              waLink: res.waLink,
              targetPhone: res.targetPhone,
              driveFileUrl,
              gatewaySent: true,
              message: res.message,
            });
            setLastExportMsg(res.message);
            onNotify?.(res.message, 'success');
            onRecordActivity?.({
              category: 'report',
              action: 'Kirim Laporan via WhatsApp',
              targetType: 'WhatsApp Gateway',
              targetName: res.targetPhone,
              details: `Mengirim laporan ke WhatsApp ${res.targetPhone} via Gateway.`,
            });
            return;
          }
        }

        // Direct Gateway mode (via local Express server proxy)
        if (useGatewayMode && (clientGatewayReady || serverHasGateway)) {
          const composedDirectText = `${reportMessageBody.trim()}${
            driveFileUrl ? `\n\nUnduh PDF Laporan: ${driveFileUrl}` : ''
          }${senderFooter}`;

          const directRes = await sendViaWaGatewayDirect({
            targetPhone: normalizedTargetPhone,
            message: composedDirectText,
            gatewayUrl: cleanGatewayUrl,
            gatewayToken: cleanGatewayToken,
            fileUrl: driveFileUrl,
          });

          setSendModalOpen(false);
          setLastWaLaunch({
            waLink: waLinkFallback,
            targetPhone: directRes.targetPhone,
            driveFileUrl,
            gatewaySent: true,
            message: directRes.message,
          });
          setLastExportMsg(directRes.message);
          onNotify?.(directRes.message, 'success');
          onRecordActivity?.({
            category: 'report',
            action: 'Kirim Laporan via WhatsApp',
            targetType: 'WhatsApp Gateway',
            targetName: directRes.targetPhone,
            details: `Mengirim laporan ke WhatsApp ${directRes.targetPhone} via Gateway.`,
          });
          return;
        }

        // Standard wa.me mode (no gateway token required; works with or without Apps Script)
        setSendModalOpen(false);
        const waFallbackMsg = `Pesan WhatsApp siap dikirim via wa.me/${normalizedTargetPhone}${
          driveFileUrl ? ' (tautan PDF Google Drive disertakan).' : '.'
        }`;
        setLastWaLaunch({
          waLink: waLinkFallback,
          targetPhone: normalizedTargetPhone,
          driveFileUrl,
          gatewaySent: false,
          message: waFallbackMsg,
        });
        setLastExportMsg(waFallbackMsg);
        onNotify?.(waFallbackMsg, 'success');
        onRecordActivity?.({
          category: 'report',
          action: 'Kirim Laporan via WhatsApp',
          targetType: 'WhatsApp',
          targetName: normalizedTargetPhone,
          details: `Membuka pengiriman laporan ke WhatsApp ${normalizedTargetPhone}.`,
        });

        if (waLinkFallback && typeof document !== 'undefined') {
          const anchor = document.createElement('a');
          anchor.href = waLinkFallback;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim laporan.';
      setSendError(msg);
      onNotify?.(msg, 'error');
    } finally {
      setSendingReport(false);
    }
  };

  const openSignaturesModal = () => {
    setDraftSignatures({
      ...createDefaultReportSignatures(),
      ...(settings.reportSignatures ?? {}),
    });
    setSigError(null);
    setSigModalOpen(true);
  };

  const handleSaveSignaturesModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSigs(true);
    try {
      await onSaveSettings({
        ...settings,
        reportSignatures: draftSignatures,
        updatedAt: new Date().toISOString(),
      });
      setSigModalOpen(false);
      setLastExportMsg('Data pejabat penandatangan & tanda tangan laporan berhasil disimpan.');
      onRecordActivity?.({
        category: 'settings',
        action: 'Simpan Pejabat & TTD Laporan',
        targetType: 'Pengaturan TTD',
        details: 'Memperbarui nama dan tanda tangan pejabat penandatangan laporan PDF.',
      });
    } catch (err) {
      setSigError(err instanceof Error ? err.message : 'Gagal menyimpan data penandatangan.');
    } finally {
      setSavingSigs(false);
    }
  };

  const itemNameRecords = useMemo(() => getItemNameSummaryRecords(previewItems), [previewItems]);

  const categorySummaryRecords = useMemo(
    () => getCategorySummaryRecords(previewItems),
    [previewItems]
  );

  const previewSummary = useMemo(() => {
    const sourceItems = mode === 'room-summary' ? items : previewItems;
    const totalUnits = sourceItems.reduce((acc, i) => acc + i.quantity, 0);
    const totalValue = sourceItems.reduce(
      (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
      0
    );
    const goodUnits = sourceItems
      .filter((i) => i.condition === 'Baik')
      .reduce((acc, i) => acc + i.quantity, 0);
    const careUnits = sourceItems
      .filter((i) => i.condition === 'Perlu Perawatan')
      .reduce((acc, i) => acc + i.quantity, 0);
    const brokenUnits = sourceItems
      .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
      .reduce((acc, i) => acc + i.quantity, 0);
    const totalServiceCost = filteredLogsPreview.reduce(
      (acc, l) => acc + Math.max(0, l.cost || 0),
      0
    );
    return {
      entryCount: sourceItems.length,
      totalUnits,
      totalValue,
      goodUnits,
      careUnits,
      brokenUnits,
      attentionUnits: careUnits + brokenUnits,
      totalServiceCost,
      logCount: filteredLogsPreview.length,
    };
  }, [mode, items, previewItems, filteredLogsPreview]);

  const selectedRoomObj =
    mode === 'by-room' && effectiveRoomId ? locationMap.get(effectiveRoomId) : undefined;

  const sigInfo = {
    ...createDefaultReportSignatures(),
    ...(settings.reportSignatures ?? {}),
  };

  const activeColCount =
    mode === 'maintenance-history'
      ? 8
      : mode === 'by-item-name'
      ? 7
      : mode === 'category-summary'
      ? 10
      : mode === 'stock-opname'
      ? 10
      : mode === 'room-summary'
      ? selectedRoomCols.length
      : selectedItemCols.length;

  const showNominalPrices =
    mode === 'by-item-name' || mode === 'category-summary' || mode === 'maintenance-history'
      ? true
      : mode === 'stock-opname'
      ? false
      : mode === 'room-summary'
      ? selectedRoomCols.includes('totalValue')
      : selectedItemCols.includes('unitPrice') || selectedItemCols.includes('totalValue');

  const applyDatePreset = (preset: 'today' | '7d' | '30d' | 'month' | 'year') => {
    const today = todayISO();
    setEndDate(today);
    if (preset === 'today') {
      setStartDate(today);
    } else if (preset === '7d') {
      setStartDate(addDaysISO(today, -6));
    } else if (preset === '30d') {
      setStartDate(addDaysISO(today, -29));
    } else if (preset === 'month') {
      setStartDate(`${today.slice(0, 7)}-01`);
    } else {
      setStartDate(`${today.slice(0, 4)}-01-01`);
    }
  };

  const handleBulkPrintCardsFromReports = async () => {
    if (!onPrintBulkMaintenanceCards || printingBulkCards) return;
    const targets = previewItems.length > 0 ? previewItems : items;
    if (targets.length === 0) {
      setExportError('Belum ada data aset untuk dicetak kartu servisnya.');
      return;
    }
    setPrintingBulkCards(true);
    setExportError(null);
    try {
      const modeTitle = reportModes.find((m) => m.id === mode)?.title || 'Daftar Aset';
      await onPrintBulkMaintenanceCards(targets, `${modeTitle} (${targets.length} aset)`);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal mencetak Kartu Servis Massal.'
      );
    } finally {
      setPrintingBulkCards(false);
    }
  };

  const reportModes: { id: ReportMode; title: string; desc: string }[] = [
    {
      id: 'by-room',
      title: 'Laporan Per Ruangan',
      desc: 'Daftar rinci seluruh aset dalam satu ruangan beserta kondisi dan nilainya.',
    },
    {
      id: 'room-summary',
      title: 'Rekapitulasi Per Ruangan',
      desc: 'Ringkasan jumlah jenis aset, total unit, kondisi fisik, dan total nilai tiap ruangan.',
    },
    {
      id: 'category-summary',
      title: 'Rekap Per Kategori Aset',
      desc: 'Ringkasan komposisi jumlah unit, kondisi fisik, total nilai, dan persentase porsi per kategori.',
    },
    {
      id: 'all-items',
      title: 'Semua Aset & Per Kategori',
      desc: 'Daftar lengkap seluruh aset lintas ruangan, dapat difilter menurut kategori maupun ruangan.',
    },
    {
      id: 'by-date-range',
      title: 'Laporan Periode Tanggal',
      desc: 'Rekap aset berdasarkan rentang tanggal input atau tanggal perolehan (dilengkapi preset cepat).',
    },
    {
      id: 'by-item-name',
      title: 'Rekap Berdasarkan Nama Aset',
      desc: 'Akumulasi jumlah unit, total entri, dan estimasi nilai dikelompokkan berdasarkan nama aset yang sama.',
    },
    {
      id: 'maintenance',
      title: 'Jadwal Perawatan Rutin',
      desc: 'Daftar aset dengan jadwal servis rutin, jatuh tempo, terlambat, atau butuh perhatian.',
    },
    {
      id: 'maintenance-history',
      title: 'Riwayat & Biaya Servis',
      desc: 'Laporan catatan pekerjaan servis/perbaikan, teknisi, kondisi hasil, dan akumulasi biaya perawatan.',
    },
    {
      id: 'damaged-items',
      title: 'Aset Rusak & Perlu Perbaikan',
      desc: 'Daftar aset kondisi Rusak Berat, Rusak Ringan, atau Perlu Perawatan untuk tindak lanjut.',
    },
    {
      id: 'legacy-assets',
      title: 'Daftar Aset Lama (Rp 0)',
      desc: 'Rekap inventaris barang lama tanpa nominal pembelian untuk verifikasi dan penilaian ulang aset.',
    },
    {
      id: 'stock-opname',
      title: 'Lembar Stock Opname (Audit)',
      desc: 'Formulir cetak verifikasi fisik tahunan lengkap dengan kolom Jumlah Nyata & checklist Sesuai/Selisih.',
    },
  ];

  const itemColMap = new Map(ITEM_REPORT_COLUMNS.map((c) => [c.key, c]));
  const roomColMap = new Map(ROOM_SUMMARY_COLUMNS.map((c) => [c.key, c]));

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/75 via-white to-white p-5 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 shrink-0 xl:max-w-lg">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                Ekspor Laporan Lengkap (A4 Portrait PDF &amp; Excel)
              </h1>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                11 jenis laporan resmi (termasuk Rekap Kategori, Stock Opname Audit, &amp; Riwayat Servis) dengan pratinjau PDF interaktif, kop sekolah, ringkasan total, nomor halaman, dan TTD pejabat.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center xl:justify-end gap-2 xl:flex-1">
            <button
              type="button"
              disabled={exportingType !== null}
              onClick={() => requestConfirmReportAction('room-summary-pdf')}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#00529B] px-3.5 text-xs font-semibold text-white hover:bg-[#003B73] disabled:opacity-60 whitespace-nowrap"
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span>
                {exportingType === 'room-summary-pdf'
                  ? 'Menyiapkan Rekap PDF...'
                  : 'Cetak Rekap Per Ruangan'}
              </span>
            </button>
            {onPrintBulkMaintenanceCards && (
              <button
                type="button"
                disabled={printingBulkCards || items.length === 0}
                onClick={() => void handleBulkPrintCardsFromReports()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-amber-200 bg-white px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50 whitespace-nowrap"
              >
                <Wrench className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  {printingBulkCards ? 'Menyiapkan Kartu...' : 'Kartu Servis Massal'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenBatchQR}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-3.5 text-xs font-semibold text-violet-800 hover:bg-violet-50 whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-violet-600 shrink-0" />
              <span>Cetak Barcode (T&amp;J 121)</span>
            </button>
            {onOpenCleanlinessChecklistModal && (
              <button
                type="button"
                onClick={onOpenCleanlinessChecklistModal}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-teal-200 bg-white px-3.5 text-xs font-semibold text-teal-900 hover:bg-teal-50 whitespace-nowrap"
              >
                <ClipboardCheck className="h-4 w-4 text-teal-600 shrink-0" />
                <span>Checklist Kebersihan A4</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => requestConfirmReportAction('send-email')}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 whitespace-nowrap"
            >
              <Send className="h-4 w-4 text-sky-600 shrink-0" />
              <span>Kirim Email / WA</span>
            </button>
            {canEditSignatures && (
              <button
                type="button"
                onClick={openSignaturesModal}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
              >
                <FileSignature className="h-4 w-4 shrink-0" />
                <span>Atur Nama &amp; TTD Pejabat</span>
              </button>
            )}
          </div>
        </div>

        {/* Report Type Selector (11 Mode Laporan) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {reportModes.map((rm) => {
            const active = mode === rm.id;
            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => handleChangeMode(rm.id)}
                className={`rounded-2xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-violet-600 bg-violet-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className={`text-sm font-bold leading-snug ${active ? 'text-violet-800' : 'text-slate-900'}`}>
                  {rm.title}
                </p>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">{rm.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Selectable Columns Builder */}
        {mode === 'category-summary' ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex items-start gap-3">
            <Layers className="h-4 w-4 text-[#00529B] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">
                Struktur Kolom Rekap Per Kategori Aset (10 Kolom Otomatis)
              </p>
              <p className="text-[11px] text-slate-600">
                Menampilkan ringkasan tiap kategori: <strong>No</strong>, <strong>Kategori Aset</strong>, <strong>Entri</strong>, <strong>Sebaran Ruangan</strong>, <strong>Total Unit</strong>, <strong>Baik</strong>, <strong>Perawatan</strong>, <strong>Rusak</strong>, <strong>Total Nilai (Rp)</strong>, dan <strong>Porsi Nilai (%)</strong>.
              </p>
            </div>
          </div>
        ) : mode === 'stock-opname' ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex items-start gap-3">
            <ClipboardCheck className="h-4 w-4 text-[#00529B] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">
                Struktur Lembar Stock Opname &amp; Verifikasi Fisik (10 Kolom PDF / 12 Kolom Excel)
              </p>
              <p className="text-[11px] text-slate-600">
                Dirancang khusus untuk audit lapangan tahunan Sarpras: menampilkan data sistem beserta kolom isian kosong <strong>Fisik Nyata</strong>, checklist <strong>[ ] Sesuai / [ ] Selisih</strong>, dan <strong>Catatan Audit</strong>.
              </p>
            </div>
          </div>
        ) : mode === 'by-item-name' ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex items-start gap-3">
            <Columns3 className="h-4 w-4 text-[#00529B] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">
                Struktur Kolom Rekap Berdasarkan Nama Aset (7 Kolom Otomatis)
              </p>
              <p className="text-[11px] text-slate-600">
                Mode ini otomatis mengelompokkan seluruh aset dengan nama sama dan menampilkan: <strong>No</strong>, <strong>Nama Barang (Sama)</strong>, <strong>Kategori</strong>, <strong>Jml Entri</strong>, <strong>Total Unit</strong>, <strong>Total Nilai</strong>, dan <strong>Kondisi Fisik</strong>.
              </p>
            </div>
          </div>
        ) : mode === 'maintenance-history' ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex items-start gap-3">
            <Columns3 className="h-4 w-4 text-[#00529B] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">
                Struktur Kolom Riwayat &amp; Biaya Servis (8 Kolom PDF / 10 Kolom Excel)
              </p>
              <p className="text-[11px] text-slate-600">
                Menampilkan catatan log perawatan: <strong>No</strong>, <strong>Tanggal</strong>, <strong>Kode &amp; Nama Aset</strong>, <strong>Ruangan</strong>, <strong>Jenis Perawatan</strong>, <strong>Teknisi</strong>, <strong>Kondisi Hasil</strong>, dan <strong>Biaya (Rp)</strong> beserta total pengeluaran perawatan.
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Columns3 className="h-4 w-4 text-[#00529B] shrink-0" />
                <div>
                  <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                    Pilih Kolom yang Masuk ke Laporan ({activeColCount} kolom dipilih)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Sesuaikan kolom agar tabel A4 Portrait tetap rapi dan mudah dibaca.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset('compact')}
                  className="min-h-[40px] sm:min-h-[32px] rounded-lg border border-slate-200 bg-white px-3 sm:px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Ringkas Portrait
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('standard')}
                  className="min-h-[40px] sm:min-h-[32px] rounded-lg border border-slate-200 bg-white px-3 sm:px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Standar
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('all')}
                  className="min-h-[40px] sm:min-h-[32px] rounded-lg border border-slate-200 bg-white px-3 sm:px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Semua Kolom
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {mode === 'room-summary'
                ? ROOM_SUMMARY_COLUMNS.map((col) => {
                    const active = selectedRoomCols.includes(col.key);
                    return (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() => toggleRoomColumn(col.key)}
                        className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span>{col.label}</span>
                      </button>
                    );
                  })
                : ITEM_REPORT_COLUMNS.map((col) => {
                    const active = selectedItemCols.includes(col.key);
                    return (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() => toggleItemColumn(col.key)}
                        className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span>{col.label}</span>
                      </button>
                    );
                  })}
            </div>

            {activeColCount > 8 && (
              <p className="text-[11px] font-medium text-amber-700">
                Catatan: Anda memilih {activeColCount} kolom. Untuk hasil A4 Portrait paling lega, disarankan 5–8 kolom.
              </p>
            )}
          </div>
        )}

        {/* Signatories Summary Strip */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#00529B]" />
              <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                Kolom Pengesahan &amp; Tanda Tangan di Laporan
              </h2>
            </div>
            {canEditSignatures && (
              <button
                type="button"
                onClick={openSignaturesModal}
                className="text-xs font-semibold text-[#00529B] hover:text-[#003B73]"
              >
                Ubah Nama / TTD
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">1. Kepala Sekolah</p>
              <p className="mt-0.5 font-bold text-slate-900 truncate">
                {sigInfo.principalName || 'Belum diisi'}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#00529B]">
                {sigInfo.principalSignatureMode === 'qr' && (
                  <>
                    <QrCode className="h-3 w-3" />
                    <span>
                      {sigInfo.principalQrImage
                        ? 'Barcode TTD (Gambar Diunggah)'
                        : 'Barcode QR TTD (Otomatis)'}
                    </span>
                  </>
                )}
                {sigInfo.principalSignatureMode === 'image' && (
                  <>
                    <FileSignature className="h-3 w-3" />
                    <span>
                      {sigInfo.principalSignatureImage
                        ? 'Gambar TTD Terpasang'
                        : 'Gambar TTD (Belum Unggah)'}
                    </span>
                  </>
                )}
                {sigInfo.principalSignatureMode === 'blank' && <span>Kolom TTD Basah</span>}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                2. Wakasek Bid. Sarpras
              </p>
              <p className="mt-0.5 font-bold text-slate-900 truncate">
                {sigInfo.vicePrincipalSarprasName || 'Belum diisi'}
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-600">
                {sigInfo.vicePrincipalSignatureMode === 'qr'
                  ? sigInfo.vicePrincipalQrImage
                    ? 'Barcode TTD (Gambar Diunggah)'
                    : 'Barcode QR TTD (Otomatis)'
                  : sigInfo.vicePrincipalSignatureMode === 'image' &&
                    sigInfo.vicePrincipalSignatureImage
                  ? 'Gambar TTD Terpasang'
                  : 'Kolom TTD Basah'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                3. Admin Input Sarpras
              </p>
              <p className="mt-0.5 font-bold text-slate-900 truncate">
                {sigInfo.adminSarprasName || 'Belum diisi'}
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-600">
                {sigInfo.adminSarprasSignatureMode === 'qr'
                  ? sigInfo.adminSarprasQrImage
                    ? 'Barcode TTD (Gambar Diunggah)'
                    : 'Barcode QR TTD (Otomatis)'
                  : sigInfo.adminSarprasSignatureMode === 'image' &&
                    sigInfo.adminSarprasSignatureImage
                  ? 'Gambar TTD Terpasang'
                  : 'Kolom TTD Basah'}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Controls & Download Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-t border-slate-100 pt-4">
          {mode === 'by-room' ? (
            <div className="flex-1 max-w-md space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Pilih Ruangan Target Laporan
              </label>
              <select
                value={effectiveRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
              >
                {sortedLocations.length === 0 && <option value="">Belum ada ruangan</option>}
                {sortedLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.code}) — {loc.floor || '-'}
                  </option>
                ))}
              </select>
              {selectedRoomObj && (
                <p className="text-[11px] text-slate-500">
                  Kategori: <strong>{selectedRoomObj.category}</strong> · PIC:{' '}
                  <strong>{selectedRoomObj.picName || 'Belum diisi'}</strong>
                </p>
              )}
            </div>
          ) : mode === 'room-summary' ? (
            <div className="text-xs text-slate-600 max-w-lg leading-relaxed">
              Merekap seluruh <strong>{sortedLocations.length} ruangan terdaftar</strong> termasuk jumlah jenis aset, total unit, rincian kondisi fisik, dan total estimasi nilainya.
            </div>
          ) : mode === 'category-summary' ? (
            <div className="flex-1 max-w-sm">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Filter Ruangan (Opsional)
              </label>
              <select
                value={filterRoomId}
                onChange={(e) => setFilterRoomId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
              >
                <option value="ALL">Semua Ruangan</option>
                {sortedLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.code})
                  </option>
                ))}
              </select>
            </div>
          ) : mode === 'all-items' || mode === 'by-category' || mode === 'stock-opname' || mode === 'by-item-name' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Filter Kategori Aset
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="ALL">Semua Kategori Aset</option>
                  {availableItemCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Filter Ruangan (Opsional)
                </label>
                <select
                  value={filterRoomId}
                  onChange={(e) => setFilterRoomId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="ALL">Semua Ruangan</option>
                  {sortedLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : mode === 'by-date-range' ? (
            <div className="flex-1 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Dari Tanggal
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Sampai Tanggal
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Acuan Tanggal
                  </label>
                  <select
                    value={dateBasis}
                    onChange={(e) => setDateBasis(e.target.value as 'created' | 'acquired')}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    <option value="created">Tanggal Input Aset</option>
                    <option value="acquired">Tanggal Perolehan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Filter Ruangan
                  </label>
                  <select
                    value={filterRoomId}
                    onChange={(e) => setFilterRoomId(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    <option value="ALL">Semua Ruangan</option>
                    {sortedLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">Preset Cepat:</span>
                {[
                  { id: 'today', label: 'Hari Ini' },
                  { id: '7d', label: '7 Hari' },
                  { id: '30d', label: '30 Hari' },
                  { id: 'month', label: 'Bulan Ini' },
                  { id: 'year', label: 'Tahun Ini' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyDatePreset(p.id as 'today' | '7d' | '30d' | 'month' | 'year')}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          ) : mode === 'maintenance' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Prioritas / Status Jadwal Servis
                </label>
                <select
                  value={selectedMaintenanceUrgency}
                  onChange={(e) =>
                    setSelectedMaintenanceUrgency(
                      e.target.value as 'ALL' | 'overdue' | 'due-soon' | 'scheduled'
                    )
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="ALL">Semua Jadwal &amp; Perlu Perhatian</option>
                  <option value="overdue">Terlambat (Overdue)</option>
                  <option value="due-soon">Segera Jatuh Tempo</option>
                  <option value="scheduled">Terjadwal Aman</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Filter Ruangan (Opsional)
                </label>
                <select
                  value={filterRoomId}
                  onChange={(e) => setFilterRoomId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="ALL">Semua Ruangan</option>
                  {sortedLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : mode === 'damaged-items' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Filter Kondisi Aset Bermasalah
                </label>
                <select
                  value={selectedDamagedCondition}
                  onChange={(e) =>
                    setSelectedDamagedCondition(
                      e.target.value as 'ALL' | 'Rusak Berat' | 'Rusak Ringan' | 'Perlu Perawatan'
                    )
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="ALL">Semua Kondisi Non-Baik (Rusak &amp; Perlu Perawatan)</option>
                  <option value="Rusak Berat">Rusak Berat Saja</option>
                  <option value="Rusak Ringan">Rusak Ringan Saja</option>
                  <option value="Perlu Perawatan">Perlu Perawatan Saja</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Filter Ruangan (Opsional)
                </label>
                <select
                  value={filterRoomId}
                  onChange={(e) => setFilterRoomId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="ALL">Semua Ruangan</option>
                  {sortedLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : mode === 'maintenance-history' ? (
            <div className="flex-1 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Dari Tanggal Servis
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Sampai Tanggal Servis
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis Perawatan
                  </label>
                  <select
                    value={selectedMaintenanceType}
                    onChange={(e) =>
                      setSelectedMaintenanceType(
                        e.target.value as 'ALL' | 'Rutin' | 'Perbaikan' | 'Inspeksi'
                      )
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    <option value="ALL">Semua Jenis Perawatan</option>
                    <option value="Rutin">Perawatan Rutin</option>
                    <option value="Perbaikan">Perbaikan</option>
                    <option value="Inspeksi">Inspeksi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Filter Ruangan
                  </label>
                  <select
                    value={filterRoomId}
                    onChange={(e) => setFilterRoomId(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                  >
                    <option value="ALL">Semua Ruangan</option>
                    {sortedLocations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">Preset Cepat:</span>
                {[
                  { id: 'today', label: 'Hari Ini' },
                  { id: '7d', label: '7 Hari' },
                  { id: '30d', label: '30 Hari' },
                  { id: 'month', label: 'Bulan Ini' },
                  { id: 'year', label: 'Tahun Ini' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyDatePreset(p.id as 'today' | '7d' | '30d' | 'month' | 'year')}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          ) : mode === 'legacy-assets' ? (
            <div className="flex-1 max-w-md space-y-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Filter Ruangan (Aset Lama Rp 0)
                </label>
                <select
                  value={filterRoomId}
                  onChange={(e) => setFilterRoomId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
                >
                  <option value="ALL">Semua Ruangan</option>
                  {sortedLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Laporan akan mencetak kolom pilihan Anda dalam format A4 Portrait.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full lg:w-auto lg:ml-auto shrink-0">
            <button
              type="button"
              disabled={exportingType !== null}
              onClick={() => void handlePreviewPDF()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-violet-600 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-violet-800 hover:bg-violet-50 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Eye className="h-4 w-4 shrink-0" />
              <span>
                {exportingType === 'preview-pdf' ? 'Memuat Pratinjau...' : 'Pratinjau PDF'}
              </span>
            </button>
            <button
              type="button"
              disabled={exportingType !== null}
              onClick={() => requestConfirmReportAction('pdf')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {printLayout === 'single-page' ? (
                <Frame className="h-4 w-4 shrink-0" />
              ) : (
                <FileText className="h-4 w-4 shrink-0" />
              )}
              <span>
                {exportingType === 'pdf'
                  ? 'Menyiapkan PDF...'
                  : printLayout === 'single-page'
                    ? 'Unduh PDF (1 Lembar)'
                    : 'Unduh PDF (A4)'}
              </span>
            </button>
            <button
              type="button"
              disabled={exportingType !== null}
              onClick={() => requestConfirmReportAction('excel')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>{exportingType === 'excel' ? 'Menyiapkan...' : 'Unduh Excel'}</span>
            </button>
            <button
              type="button"
              onClick={() => requestConfirmReportAction('send-email')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-sky-600 bg-sky-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-sky-800 hover:bg-sky-100 transition-colors whitespace-nowrap"
            >
              <Mail className="h-4 w-4 shrink-0" />
              <span>Kirim Email</span>
            </button>
            <button
              type="button"
              onClick={() => requestConfirmReportAction('send-whatsapp')}
              className="sm:col-span-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500 bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span>Kirim WhatsApp</span>
            </button>
            {canWriteSheetRecap && (
              <button
                type="button"
                disabled={exportingType !== null}
                onClick={() => requestConfirmReportAction('sheet-recap')}
                className="sm:col-span-2 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#00529B] bg-blue-50 px-4 py-2 text-xs sm:text-sm font-semibold text-[#003B73] hover:bg-blue-100 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Sheet className="h-4 w-4 shrink-0" />
                <span>
                  {exportingType === 'sheet-recap'
                    ? 'Mengirim Rekap ke Spreadsheet...'
                    : 'Simpan Rekap ke Tab Sheet'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* PDF Layout Mode Selector: Normal vs 1 Lembar (Untuk Bingkai & Pajang) */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <div className="flex items-center gap-2">
              <Frame className="h-4 w-4 text-violet-600 shrink-0" />
              <h2 className="text-xs sm:text-sm font-bold text-slate-900">
                Format Halaman Cetak PDF (A4 Portrait)
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              Pilih <strong>Buat 1 Lembar</strong> jika laporan akan dibingkai &amp; dipajang di ruangan.
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPrintLayout('normal')}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                printLayout === 'normal'
                  ? 'border-violet-600 bg-violet-50/70'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <FileText
                className={`h-4 w-4 mt-0.5 shrink-0 ${
                  printLayout === 'normal' ? 'text-violet-600' : 'text-slate-400'
                }`}
              />
              <div>
                <p
                  className={`text-xs font-bold ${
                    printLayout === 'normal' ? 'text-violet-900' : 'text-slate-900'
                  }`}
                >
                  Cetak Normal (Multi-Halaman)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                  Ukuran huruf standar dan otomatis berlanjut ke halaman berikutnya bila daftar panjang.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPrintLayout('single-page')}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                printLayout === 'single-page'
                  ? 'border-[#00529B] bg-blue-50/80'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <Frame
                className={`h-4 w-4 mt-0.5 shrink-0 ${
                  printLayout === 'single-page' ? 'text-[#00529B]' : 'text-slate-400'
                }`}
              />
              <div>
                <p
                  className={`text-xs font-bold ${
                    printLayout === 'single-page' ? 'text-[#003B73]' : 'text-slate-900'
                  }`}
                >
                  Buat 1 Lembar (Siap Bingkai &amp; Pajang)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                  Menyesuaikan skala tabel &amp; pengesahan secara otomatis agar muat utuh dalam 1 lembar A4 dengan bingkai rapi.
                </p>
              </div>
            </button>
          </div>
          {printLayout === 'single-page' &&
            (mode === 'room-summary'
              ? sortedLocations.length
              : mode === 'category-summary'
              ? categorySummaryRecords.length
              : mode === 'by-item-name'
              ? itemNameRecords.length
              : mode === 'maintenance-history'
              ? filteredLogsPreview.length
              : previewItems.length) > 55 && (
              <p className="text-[11px] font-medium text-amber-700">
                Catatan: Daftar memiliki{' '}
                {mode === 'room-summary'
                  ? sortedLocations.length
                  : mode === 'category-summary'
                  ? categorySummaryRecords.length
                  : mode === 'by-item-name'
                  ? itemNameRecords.length
                  : mode === 'maintenance-history'
                  ? filteredLogsPreview.length
                  : previewItems.length}{' '}
                baris; ukuran teks tabel akan diperkecil otomatis agar tetap muat dalam 1 lembar.
              </p>
            )}
        </div>

        {exportError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {exportError}
          </div>
        )}

        {lastExportMsg && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              <div className="space-y-1">
                <span>{lastExportMsg}</span>
                {lastWaLaunch && !lastWaLaunch.gatewaySent && (
                  <p className="text-[11px] font-normal text-emerald-800 leading-relaxed">
                    Google Apps Script tanpa <code>WA_GATEWAY_URL</code> membuka tautan resmi WhatsApp (<code>wa.me/{lastWaLaunch.targetPhone}</code>). Jika tab WhatsApp belum muncul otomatis (diblokir popup browser), klik tombol <strong>Buka WhatsApp Sekarang</strong>.
                  </p>
                )}
              </div>
            </div>
            {(lastSheetRecapUrl || (lastWaLaunch && (!lastWaLaunch.gatewaySent || lastWaLaunch.driveFileUrl))) && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {lastSheetRecapUrl && (
                  <a
                    href={lastSheetRecapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#00529B] px-3 text-xs font-bold text-white hover:bg-[#003B73] whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Buka Google Sheet</span>
                  </a>
                )}
                {lastWaLaunch && !lastWaLaunch.gatewaySent && (
                  <a
                    href={lastWaLaunch.waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Buka WhatsApp Sekarang</span>
                  </a>
                )}
                {lastWaLaunch?.driveFileUrl && (
                  <a
                    href={lastWaLaunch.driveFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>PDF Drive</span>
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Preview Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="border-b border-slate-100 dark:border-slate-800 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Pratinjau Data Laporan ({activeColCount} Kolom)
            </h2>
            {mode === 'maintenance-history' ? (
              <p className="text-[11px] text-slate-500">
                Total{' '}
                <strong className="font-mono-tabular text-slate-800">
                  {filteredLogsPreview.length} catatan servis
                </strong>{' '}
                · Total Biaya Perawatan{' '}
                <strong className="font-mono-tabular text-[#00529B]">
                  {formatRupiah(previewSummary.totalServiceCost)}
                </strong>
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">
                Total{' '}
                <strong className="font-mono-tabular text-slate-800">
                  {previewSummary.totalUnits} unit
                </strong>{' '}
                ({previewSummary.goodUnits} Baik · {previewSummary.attentionUnits} Perlu Perhatian/Rusak)
                {showNominalPrices && (
                  <>
                    {' '}
                    · Nilai{' '}
                    <strong className="font-mono-tabular text-[#00529B]">
                      {formatRupiah(previewSummary.totalValue)}
                    </strong>
                  </>
                )}
              </p>
            )}
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-slate-500 shrink-0">
            {mode === 'room-summary'
              ? `${locations.length} ruangan (${previewSummary.entryCount} jenis aset)`
              : mode === 'category-summary'
              ? `${categorySummaryRecords.length} kategori (${previewSummary.entryCount} entri)`
              : mode === 'by-item-name'
              ? `${itemNameRecords.length} nama aset (${previewSummary.entryCount} entri)`
              : mode === 'maintenance-history'
              ? `${filteredLogsPreview.length} catatan servis`
              : `${previewItems.length} entri aset`}
          </span>
        </div>

        {mode === 'room-summary' ? (
          sortedLocations.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              Belum ada ruangan terdaftar untuk direkap.
            </div>
          ) : (
            <>
              {/* Mobile Cards for Room Summary Preview */}
              <div className="divide-y divide-slate-100 md:hidden">
                {sortedLocations.map((loc, idx) => {
                  const rItems = items.filter((i) => i.locationId === loc.id);
                  const locUnits = rItems.reduce((acc, i) => acc + i.quantity, 0);
                  const locGood = rItems
                    .filter((i) => i.condition === 'Baik')
                    .reduce((acc, i) => acc + i.quantity, 0);
                  const locBroken = rItems
                    .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
                    .reduce((acc, i) => acc + i.quantity, 0);
                  const locValue = rItems.reduce(
                    (acc, i) => acc + (i.isLegacyAsset ? 0 : i.quantity * i.unitPrice),
                    0
                  );
                  return (
                    <div key={loc.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono-tabular text-[11px] font-bold text-[#00529B]">
                            #{idx + 1} · {loc.code}
                          </span>
                          <p className="text-sm font-bold text-slate-900 truncate">{loc.name}</p>
                          <p className="text-xs text-slate-500">
                            {loc.category} · {loc.floor || '-'}
                            {loc.picName ? ` · PIC: ${loc.picName}` : ''}
                          </p>
                        </div>
                        <span className="rounded-lg bg-blue-50 border border-blue-200 px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#003B73] shrink-0">
                          {locUnits} unit
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                        <span>
                          Jenis: <strong>{rItems.length}</strong> · Baik: <strong className="text-emerald-700">{locGood}</strong>
                          {locBroken > 0 && (
                            <>
                              {' '}
                              · Rusak: <strong className="text-rose-700">{locBroken}</strong>
                            </>
                          )}
                        </span>
                        {showNominalPrices && (
                          <span className="font-mono-tabular font-bold text-slate-900">
                            {formatRupiah(locValue)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table for Room Summary Preview */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-100">
                    <tr>
                      {selectedRoomCols.map((colKey) => {
                        const col = roomColMap.get(colKey);
                        return (
                          <th
                            key={colKey}
                            className={`px-4 py-3 whitespace-nowrap ${
                              col?.align === 'right' ? 'text-right' : ''
                            }`}
                          >
                            {col?.label || colKey}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                    {sortedLocations.map((room, index) => {
                      const rItems = items.filter((i) => i.locationId === room.id);
                      return (
                        <tr key={room.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                          {selectedRoomCols.map((colKey) => {
                            const col = roomColMap.get(colKey);
                            const rawVal = getRoomCellText(colKey, room, index, rItems, false);
                            const displayVal =
                              colKey === 'totalValue' ? formatRupiah(Number(rawVal)) : rawVal;
                            const isNumericRight = col?.align === 'right';
                            return (
                              <td
                                key={colKey}
                                className={`px-4 py-3 whitespace-nowrap ${
                                  isNumericRight ? 'text-right font-mono-tabular font-semibold' : ''
                                } ${
                                  colKey === 'code'
                                    ? 'font-mono-tabular font-bold text-[#00529B] dark:text-blue-300'
                                    : colKey === 'name'
                                    ? 'font-medium text-slate-900 dark:text-slate-100'
                                    : 'text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {displayVal}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-blue-50/80 dark:bg-blue-950/60 border-t-2 border-blue-200 dark:border-blue-800 text-xs sm:text-sm font-bold text-[#003B73] dark:text-blue-200">
                    <tr>
                      {selectedRoomCols.map((colKey, idx) => {
                        const col = roomColMap.get(colKey);
                        let cellContent: React.ReactNode = '';
                        if (colKey === 'name' || (idx === 1 && !selectedRoomCols.includes('name'))) {
                          cellContent = `TOTAL (${sortedLocations.length} Ruangan)`;
                        } else if (colKey === 'itemTypes') {
                          cellContent = previewSummary.entryCount;
                        } else if (colKey === 'totalUnits') {
                          cellContent = previewSummary.totalUnits;
                        } else if (colKey === 'goodUnits') {
                          cellContent = previewSummary.goodUnits;
                        } else if (colKey === 'careUnits') {
                          cellContent = previewSummary.careUnits;
                        } else if (colKey === 'brokenUnits') {
                          cellContent = previewSummary.brokenUnits;
                        } else if (colKey === 'totalValue') {
                          cellContent = formatRupiah(previewSummary.totalValue);
                        }
                        return (
                          <td
                            key={colKey}
                            className={`px-4 py-3 whitespace-nowrap ${
                              col?.align === 'right' ? 'text-right font-mono-tabular' : ''
                            }`}
                          >
                            {cellContent}
                          </td>
                        );
                      })}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )
        ) : mode === 'category-summary' ? (
          categorySummaryRecords.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              Belum ada data kategori aset untuk direkap.
            </div>
          ) : (
            <>
              {/* Mobile Cards for Category Summary */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
                {categorySummaryRecords.map((rec, idx) => (
                  <div key={rec.category} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-[11px] font-bold text-[#00529B] dark:text-blue-300">
                          #{idx + 1} · Porsi {rec.valueSharePct}%
                        </span>
                        <p className="text-sm font-bold text-slate-900 dark:text-white break-words">
                          {rec.category}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {rec.itemCount} entri · {rec.roomCount} ruangan
                        </p>
                      </div>
                      <span className="rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#003B73] dark:text-blue-200 shrink-0">
                        {rec.totalUnits} unit
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <span>
                        Baik: <strong className="text-emerald-700">{rec.goodUnits}</strong> · Rawat:{' '}
                        <strong className="text-amber-700">{rec.careUnits}</strong> · Rusak:{' '}
                        <strong className="text-rose-700">{rec.brokenUnits}</strong>
                      </span>
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                        {formatRupiah(rec.totalValue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table for Category Summary */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-100">
                    <tr>
                      <th className="px-4 py-3 w-12 text-center">No</th>
                      <th className="px-4 py-3">Kategori Aset</th>
                      <th className="px-4 py-3 text-right">Entri</th>
                      <th className="px-4 py-3 text-right">Ruang</th>
                      <th className="px-4 py-3 text-right">Total Unit</th>
                      <th className="px-4 py-3 text-right">Baik</th>
                      <th className="px-4 py-3 text-right">Perawatan</th>
                      <th className="px-4 py-3 text-right">Rusak</th>
                      <th className="px-4 py-3 text-right">Total Nilai</th>
                      <th className="px-4 py-3 text-right">Porsi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900">
                    {categorySummaryRecords.map((rec, idx) => (
                      <tr
                        key={rec.category}
                        className="even:bg-slate-50/60 hover:bg-slate-100/70 dark:even:bg-slate-800/40 dark:hover:bg-slate-800/70 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-center text-slate-500">{idx + 1}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          {rec.category}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular">{rec.itemCount}</td>
                        <td className="px-4 py-3 text-right font-mono-tabular">{rec.roomCount}</td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-bold text-[#00529B] dark:text-blue-400">
                          {rec.totalUnits}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-emerald-700 dark:text-emerald-400">
                          {rec.goodUnits}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-amber-700 dark:text-amber-400">
                          {rec.careUnits}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-rose-700 dark:text-rose-400">
                          {rec.brokenUnits}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                          {formatRupiah(rec.totalValue)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-slate-600 dark:text-slate-300">
                          {rec.valueSharePct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-blue-50/80 dark:bg-blue-950/60 border-t-2 border-blue-200 dark:border-blue-800 text-xs sm:text-sm font-bold text-[#003B73] dark:text-blue-200">
                    <tr>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3">TOTAL ({categorySummaryRecords.length} Kategori)</td>
                      <td className="px-4 py-3 text-right font-mono-tabular">{previewSummary.entryCount}</td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3 text-right font-mono-tabular">{previewSummary.totalUnits}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular">{previewSummary.goodUnits}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular">{previewSummary.careUnits}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular">{previewSummary.brokenUnits}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {formatRupiah(previewSummary.totalValue)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular">
                        {previewSummary.totalValue > 0 ? '100%' : '0%'}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )
        ) : mode === 'stock-opname' ? (
          previewItems.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              Belum ada aset yang sesuai filter untuk lembar Stock Opname.
            </div>
          ) : (
            <>
              {/* Mobile Cards for Stock Opname */}
              <div className="divide-y divide-slate-100 md:hidden">
                {previewItems.map((item, idx) => {
                  const room = locationMap.get(item.locationId);
                  return (
                    <div key={item.id} className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono-tabular text-[11px] font-bold text-[#00529B]">
                            #{idx + 1} · {item.code}
                            {item.foundationCode?.trim() ? ` · YYS: ${item.foundationCode.trim()}` : ''}
                          </span>
                          <p className="text-sm font-bold text-slate-900">
                            {item.name}
                            {item.brandModel ? ` (${item.brandModel})` : ''}
                          </p>
                          <p className="text-xs text-slate-500">
                            {room?.name ?? '-'} · Tercatat: <strong>{item.quantity} {item.unit}</strong> · {item.condition}
                          </p>
                        </div>
                        <span className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 shrink-0">
                          Siap Audit
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table for Stock Opname */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-100">
                    <tr>
                      <th className="px-4 py-3 w-12 text-center">No</th>
                      <th className="px-4 py-3 whitespace-nowrap">Kode Aset</th>
                      <th className="px-4 py-3 whitespace-nowrap">Kd. Yayasan</th>
                      <th className="px-4 py-3">Nama &amp; Merek Aset</th>
                      <th className="px-4 py-3">Ruangan</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Tercatat</th>
                      <th className="px-4 py-3">Kondisi Sistem</th>
                      <th className="px-4 py-3 text-center whitespace-nowrap">Fisik Nyata</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status Cek</th>
                      <th className="px-4 py-3">Catatan Audit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900">
                    {previewItems.map((item, idx) => {
                      const room = locationMap.get(item.locationId);
                      return (
                        <tr key={item.id} className="even:bg-slate-50/60 hover:bg-slate-100/70 dark:even:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-mono text-center text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-3 font-mono-tabular font-semibold text-[#00529B] whitespace-nowrap">
                            {item.code}
                          </td>
                          <td className="px-4 py-3 font-mono-tabular font-medium text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                            {item.foundationCode?.trim() || '-'}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                            {item.name}
                            {item.brandModel?.trim() ? (
                              <span className="text-slate-500 font-normal"> ({item.brandModel.trim()})</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {room?.name ?? '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular font-semibold whitespace-nowrap">
                            {item.quantity} {item.unit}
                          </td>
                          <td className="px-4 py-3">{item.condition}</td>
                          <td className="px-4 py-3 text-center font-mono text-slate-400">........</td>
                          <td className="px-4 py-3 whitespace-nowrap text-[11px] font-mono text-slate-600">
                            [ ] Sesuai &nbsp; [ ] Selisih
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-xs"></td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-blue-50/80 dark:bg-blue-950/60 border-t-2 border-blue-200 dark:border-blue-800 text-xs sm:text-sm font-bold text-[#003B73] dark:text-blue-200">
                    <tr>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3">TOTAL</td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3">{previewItems.length} entri aset</td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {previewSummary.totalUnits} unit
                      </td>
                      <td className="px-4 py-3" colSpan={4}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )
        ) : mode === 'by-item-name' ? (
          itemNameRecords.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              Belum ada data aset terdaftar untuk direkap.
            </div>
          ) : (
            <>
              {/* Mobile Cards for By-Item-Name Summary */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
                {itemNameRecords.map((rec, idx) => (
                  <div key={rec.name} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-[11px] font-bold text-[#00529B] dark:text-blue-300">
                          #{idx + 1} · {rec.category}
                        </span>
                        <p className="text-sm font-bold text-slate-900 dark:text-white break-words">
                          {rec.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {rec.itemCount} entri · {rec.roomCount} ruangan
                        </p>
                      </div>
                      <span className="rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#003B73] dark:text-blue-200 shrink-0">
                        {rec.totalUnits} unit
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <span>{rec.conditionsText}</span>
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                        {formatRupiah(rec.totalValue)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table for By-Item-Name Summary */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-100">
                    <tr>
                      <th className="px-4 py-3 w-12 text-center">No</th>
                      <th className="px-4 py-3">Nama Barang (Sama)</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3 text-right">Jml Entri</th>
                      <th className="px-4 py-3 text-right">Total Unit</th>
                      <th className="px-4 py-3 text-right">Total Nilai</th>
                      <th className="px-4 py-3">Kondisi Fisik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900">
                    {itemNameRecords.map((rec, idx) => (
                      <tr
                        key={rec.name}
                        className="even:bg-slate-50/60 hover:bg-slate-100/70 dark:even:bg-slate-800/40 dark:hover:bg-slate-800/70 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-center text-slate-500 dark:text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          <div>{rec.name}</div>
                          {rec.roomCount > 0 && (
                            <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                              Tersebar di {rec.roomCount} ruangan
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {rec.category}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular">
                          {rec.itemCount}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-bold text-[#00529B] dark:text-blue-400 whitespace-nowrap">
                          {rec.totalUnits} unit
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatRupiah(rec.totalValue)}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {rec.conditionsText}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-blue-50/80 dark:bg-blue-950/60 border-t-2 border-blue-200 dark:border-blue-800 text-xs sm:text-sm font-bold text-[#003B73] dark:text-blue-200">
                    <tr>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        TOTAL KESELURUHAN ({itemNameRecords.length} Nama Aset)
                      </td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3 text-right font-mono-tabular">
                        {previewSummary.entryCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {previewSummary.totalUnits} unit
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {formatRupiah(previewSummary.totalValue)}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        Baik: {previewSummary.goodUnits} · Perawatan: {previewSummary.careUnits} · Rusak: {previewSummary.brokenUnits}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )
        ) : mode === 'maintenance-history' ? (
          filteredLogsPreview.length === 0 ? (
            <div className="px-6 py-10 text-center text-xs text-slate-500">
              Belum ada catatan riwayat servis pada periode atau jenis perawatan ini.
            </div>
          ) : (
            <>
              {/* Mobile Cards for Maintenance History */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
                {filteredLogsPreview.map((log, idx) => {
                  const asset = itemMap.get(log.itemId);
                  const room = asset ? locationMap.get(asset.locationId) : undefined;
                  return (
                    <div key={log.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono-tabular text-[11px] font-bold text-[#00529B] dark:text-blue-300">
                            #{idx + 1} · {formatDateID(log.date)} · {log.type}
                          </span>
                          <p className="text-sm font-bold text-slate-900 dark:text-white break-words">
                            {asset ? `${asset.code} — ${asset.name}` : log.itemId || '-'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {room?.name ?? '-'} · Teknisi: {log.technician || '-'}
                          </p>
                        </div>
                        <span className="rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                          {log.resultCondition}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                        <span className="truncate max-w-[65%]">{log.notes || '-'}</span>
                        <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                          {formatRupiah(log.cost || 0)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table for Maintenance History */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-100">
                    <tr>
                      <th className="px-4 py-3 w-12 text-center">No</th>
                      <th className="px-4 py-3 whitespace-nowrap">Tanggal</th>
                      <th className="px-4 py-3">Aset</th>
                      <th className="px-4 py-3">Ruangan</th>
                      <th className="px-4 py-3">Jenis</th>
                      <th className="px-4 py-3">Teknisi</th>
                      <th className="px-4 py-3">Hasil</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Biaya (Rp)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900">
                    {filteredLogsPreview.map((log, idx) => {
                      const asset = itemMap.get(log.itemId);
                      const room = asset ? locationMap.get(asset.locationId) : undefined;
                      return (
                        <tr
                          key={log.id}
                          className="even:bg-slate-50/60 hover:bg-slate-100/70 dark:even:bg-slate-800/40 dark:hover:bg-slate-800/70 transition-colors"
                        >
                          <td className="px-4 py-3 font-mono text-center text-slate-500 dark:text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                            {formatDateID(log.date)}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                            <div>{asset ? `${asset.code} — ${asset.name}` : log.itemId || '-'}</div>
                            {log.notes && (
                              <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                {log.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {room?.name ?? '-'}
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-200">
                            {log.type}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {log.technician || '-'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                                log.resultCondition === 'Baik'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                  : log.resultCondition === 'Perlu Perawatan'
                                  ? 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                  : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              }`}
                            >
                              {log.resultCondition}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {formatRupiah(log.cost || 0)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-blue-50/80 dark:bg-blue-950/60 border-t-2 border-blue-200 dark:border-blue-800 text-xs sm:text-sm font-bold text-[#003B73] dark:text-blue-200">
                    <tr>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        TOTAL ({filteredLogsPreview.length} catatan servis)
                      </td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3"></td>
                      <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {formatRupiah(previewSummary.totalServiceCost)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )
        ) : previewItems.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            Belum ada aset yang sesuai dengan filter laporan ini.
          </div>
        ) : (
          <>
            {/* Mobile Cards for Item Report Preview */}
            <div className="divide-y divide-slate-100 md:hidden">
              {previewItems.map((item, idx) => {
                const room = locationMap.get(item.locationId);
                return (
                  <div key={item.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono-tabular text-[11px] font-bold text-[#00529B]">
                          #{idx + 1} · {item.code}
                        </span>
                        {item.foundationCode?.trim() && (
                          <span className="ml-1.5 rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-indigo-700">
                            YYS: {item.foundationCode.trim()}
                          </span>
                        )}
                        <p className="text-sm font-bold text-slate-900 leading-snug">
                          {item.name}
                        </p>
                        {item.brandModel && (
                          <p className="text-xs text-slate-500">{item.brandModel}</p>
                        )}
                      </div>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                          item.condition === 'Baik'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : item.condition === 'Perlu Perawatan'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {item.condition}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                      <span>
                        {room?.name ?? 'Tanpa Ruangan'} ·{' '}
                        <strong className="font-mono-tabular text-slate-800">
                          {item.quantity} {item.unit}
                        </strong>
                      </span>
                      {showNominalPrices && (
                        <span className="font-mono-tabular font-bold text-slate-900">
                          {item.isLegacyAsset && item.unitPrice === 0
                            ? 'Aset Lama'
                            : formatRupiah(item.quantity * item.unitPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table for Item Report Preview */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-100">
                  <tr>
                    {selectedItemCols.map((colKey) => {
                      const col = itemColMap.get(colKey);
                      return (
                        <th
                          key={colKey}
                          className={`px-4 py-3 whitespace-nowrap ${
                            col?.align === 'right' ? 'text-right' : ''
                          }`}
                        >
                          {col?.label ?? colKey}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {previewItems.map((item, idx) => {
                    const room = locationMap.get(item.locationId);
                    return (
                      <tr key={item.id} className="even:bg-slate-50/60 hover:bg-slate-100/70 dark:bg-slate-900 dark:even:bg-slate-800/40 dark:hover:bg-slate-800/80 transition-colors">
                        {selectedItemCols.map((colKey) => {
                          const col = itemColMap.get(colKey);
                          const rawVal = getItemCellText(
                            colKey,
                            item,
                            idx,
                            room,
                            settings.reminderDaysBefore,
                            false
                          );
                          const displayVal =
                            colKey === 'unitPrice' || colKey === 'totalValue'
                              ? item.isLegacyAsset && item.unitPrice === 0
                                ? 'Aset Lama'
                                : formatRupiah(Number(rawVal))
                              : rawVal;
                          const condBadge =
                            colKey === 'condition'
                              ? item.condition === 'Baik'
                                ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : item.condition === 'Perlu Perawatan'
                                ? 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              : null;
                          return (
                            <td
                              key={colKey}
                              className={`px-4 py-3 ${
                                col?.align === 'right'
                                  ? 'text-right font-mono-tabular font-semibold'
                                  : ''
                              } ${
                                colKey === 'code'
                                  ? 'font-mono-tabular font-semibold text-[#00529B] dark:text-blue-300 whitespace-nowrap'
                                  : colKey === 'foundationCode'
                                  ? 'font-mono-tabular font-medium text-indigo-700 dark:text-indigo-300 whitespace-nowrap'
                                  : colKey === 'name'
                                  ? 'font-medium text-slate-900 dark:text-slate-100'
                                  : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {condBadge ? (
                                <span
                                  className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${condBadge}`}
                                >
                                  {displayVal}
                                </span>
                              ) : (
                                displayVal
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-blue-50/80 dark:bg-blue-950/60 border-t-2 border-blue-200 dark:border-blue-800 text-xs sm:text-sm font-bold text-[#003B73] dark:text-blue-200">
                  <tr>
                    {selectedItemCols.map((colKey, idx) => {
                      const col = itemColMap.get(colKey);
                      let cellContent: React.ReactNode = '';
                      if (colKey === 'name' || (idx === 1 && !selectedItemCols.includes('name'))) {
                        cellContent = 'TOTAL';
                      } else if (colKey === 'quantity') {
                        cellContent = `${previewSummary.totalUnits} unit`;
                      } else if (colKey === 'totalValue') {
                        cellContent = formatRupiah(previewSummary.totalValue);
                      }
                      return (
                        <td
                          key={colKey}
                          className={`px-4 py-3 whitespace-nowrap ${
                            col?.align === 'right' ? 'text-right font-mono-tabular' : ''
                          }`}
                        >
                          {cellContent}
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Quick Signatories Modal */}
      {sigModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setSigModalOpen(false)}
        >
          <form
            onSubmit={handleSaveSignaturesModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5"
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Pejabat Penandatangan &amp; Tanda Tangan Laporan
                </h2>
                <p className="text-xs text-slate-500">
                  Atur nama Kepala Sekolah, Wakasek Bidang Sarpras, dan Admin Input Sarpras serta pilihan tanda tangan/barcode QR Kepsek.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {sigError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
                {sigError}
              </div>
            )}

            <ReportSignaturesEditor
              value={draftSignatures}
              schoolName={settings.schoolName}
              onChange={setDraftSignatures}
              onError={setSigError}
            />

            <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingSigs}
                className="min-h-[42px] rounded-xl bg-[#00529B] px-5 text-xs font-semibold text-white hover:bg-[#003B73] disabled:opacity-60"
              >
                {savingSigs ? 'Menyimpan...' : 'Simpan Pejabat & TTD'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Send Report Modal (Email & WhatsApp via Google Apps Script) */}
      {sendModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !sendingReport && setSendModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitSendReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Kirim Laporan via Google Apps Script
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kirim laporan resmi aktif melalui Email (MailApp) atau WhatsApp menggunakan identitas akun Anda.
                </p>
              </div>
              <button
                type="button"
                disabled={sendingReport}
                onClick={() => setSendModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!hasValidAppsScript && sendChannel === 'email' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <p>
                    <strong>URL Google Apps Script belum terhubung.</strong> Pengiriman Email membutuhkan URL Web App Apps Script (v2.9) yang aktif.
                  </p>
                </div>
                {onOpenSheetsSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      setSendModalOpen(false);
                      onOpenSheetsSettings();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700"
                  >
                    Buka Kelola Database &amp; Atur Apps Script
                  </button>
                )}
              </div>
            )}

            {/* Channel Tabs */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setSendChannel('email');
                  setSendError(null);
                  setSendSuccess(null);
                  setWaResult(null);
                }}
                className={`flex min-h-[38px] items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors ${
                  sendChannel === 'email'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Mail className="h-4 w-4" />
                <span>Kirim via Email</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSendChannel('whatsapp');
                  setSendError(null);
                  setSendSuccess(null);
                  setWaResult(null);
                }}
                className={`flex min-h-[38px] items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors ${
                  sendChannel === 'whatsapp'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                <span>Kirim via WhatsApp</span>
              </button>
            </div>

            {sendError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {sendError}
              </div>
            )}

            {sendSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 space-y-2">
                <div className="flex items-start gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{sendSuccess}</span>
                </div>
                {waResult && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={waResult.waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Buka WhatsApp Sekarang</span>
                    </a>
                    {waResult.driveFileUrl && (
                      <a
                        href={waResult.driveFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Lihat PDF di Drive</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Identitas Pengirim (Otomatis dari Profil Pengguna) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                Identitas Pengirim (Dari Akun Login Anda)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Nama Pengirim
                  </label>
                  <input
                    type="text"
                    value={senderNameInput}
                    onChange={(e) => setSenderNameInput(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Email Pengirim (Reply-To)
                  </label>
                  <input
                    type="email"
                    value={senderEmailInput}
                    onChange={(e) => setSenderEmailInput(e.target.value)}
                    placeholder="email@sekolah.sch.id"
                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    No. WA Pengirim
                  </label>
                  <input
                    type="tel"
                    value={senderPhoneInput}
                    onChange={(e) => setSenderPhoneInput(e.target.value)}
                    placeholder="081234567890"
                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono-tabular text-slate-900 focus:border-[#00529B] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Tujuan Pengiriman */}
            {sendChannel === 'email' ? (
              <div className="space-y-3">
                {users.some((u) => u.email) && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pilih Cepat Email Pengguna Terdaftar (Opsional)
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) setTargetEmail(e.target.value);
                      }}
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
                    >
                      <option value="">-- Pilih dari daftar pengguna atau ketik manual di bawah --</option>
                      {users.map((u) => (
                        <option key={u.uid} value={u.email}>
                          {u.displayName} ({u.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Email Tujuan *
                  </label>
                  <input
                    type="email"
                    required
                    value={targetEmail}
                    onChange={(e) => setTargetEmail(e.target.value)}
                    placeholder="kepala.sekolah@sekolah.sch.id"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subjek Email *
                  </label>
                  <input
                    type="text"
                    required
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {users.some((u) => u.phoneNumber || u.whatsappNumber) && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Pilih Cepat No. WhatsApp Pengguna Terdaftar (Opsional)
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) setTargetPhone(e.target.value);
                      }}
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    >
                      <option value="">-- Pilih dari daftar pengguna atau ketik manual di bawah --</option>
                      {users
                        .filter((u) => u.phoneNumber || u.whatsappNumber)
                        .map((u) => {
                          const wa = u.phoneNumber || u.whatsappNumber || '';
                          return (
                            <option key={u.uid} value={wa}>
                              {u.displayName} ({wa})
                            </option>
                          );
                        })}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor WhatsApp Tujuan *
                  </label>
                  <input
                    type="tel"
                    required
                    value={targetPhone}
                    onChange={(e) => setTargetPhone(e.target.value)}
                    placeholder="Contoh: 081234567890 atau +6281234567890"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed">
                    Ketik <code>08...</code>, <code>+628...</code>, atau <code>628...</code> — sistem otomatis mengonversinya menjadi format internasional <strong><code>62...</code></strong>.
                  </p>
                </div>

                {/* WhatsApp Delivery Mode Selector: wa.me (Tanpa Token) vs Gateway (Fonnte / Wablas) */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-900">
                      Metode Pengiriman WhatsApp
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWaDeliveryMode('wa_me');
                          setSendError(null);
                        }}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                          waDeliveryMode === 'wa_me'
                            ? 'border-emerald-600 bg-white ring-1 ring-emerald-600'
                            : 'border-slate-200 bg-white/70 hover:bg-white'
                        }`}
                      >
                        <ExternalLink
                          className={`h-4 w-4 mt-0.5 shrink-0 ${
                            waDeliveryMode === 'wa_me' ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <p
                            className={`text-xs font-bold ${
                              waDeliveryMode === 'wa_me' ? 'text-emerald-950' : 'text-slate-800'
                            }`}
                          >
                            Pakai wa.me (Tanpa Token)
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                            Tidak punya token gateway? Tetap kirim lewat aplikasi/Web WhatsApp siap kirim.
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setWaDeliveryMode('gateway');
                          setSendError(null);
                          if (!hasGatewayConfig) setShowGatewayPanel(true);
                        }}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                          waDeliveryMode === 'gateway'
                            ? 'border-emerald-600 bg-white ring-1 ring-emerald-600'
                            : 'border-slate-200 bg-white/70 hover:bg-white'
                        }`}
                      >
                        <KeyRound
                          className={`h-4 w-4 mt-0.5 shrink-0 ${
                            waDeliveryMode === 'gateway' ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <p
                            className={`text-xs font-bold ${
                              waDeliveryMode === 'gateway' ? 'text-emerald-950' : 'text-slate-800'
                            }`}
                          >
                            Langsung Tanpa Buka WA
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                            {hasGatewayConfig
                              ? `Gateway aktif (${WA_GATEWAY_PRESETS[waProvider].label}).`
                              : 'Otomatis di latar belakang via Token Fonnte / Wablas.'}
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {waDeliveryMode === 'gateway' && (
                    <div className="rounded-xl border border-emerald-200 bg-white p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-emerald-950">
                          Pengaturan Token Gateway (Fonnte / Wablas)
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setWaDeliveryMode('wa_me');
                              setSendError(null);
                            }}
                            className="text-[11px] font-semibold text-slate-600 underline hover:text-emerald-700"
                          >
                            Tidak punya token? Pakai wa.me
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowGatewayPanel((v) => !v)}
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                          >
                            {showGatewayPanel ? 'Sembunyikan' : hasGatewayConfig ? 'Ubah Token' : 'Atur Token'}
                          </button>
                        </div>
                      </div>

                      {gatewayFeedback && (
                        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">
                          {gatewayFeedback}
                        </div>
                      )}

                      {showGatewayPanel && (
                        <div className="space-y-2.5 pt-1 border-t border-emerald-100">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Layanan Gateway
                              </label>
                              <select
                                value={waProvider}
                                onChange={(e) => {
                                  const next = e.target.value as WaGatewayProvider;
                                  setWaProvider(next);
                                  if (WA_GATEWAY_PRESETS[next].defaultUrl) {
                                    setWaGatewayUrl(WA_GATEWAY_PRESETS[next].defaultUrl);
                                  }
                                }}
                                className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                              >
                                <option value="fonnte">{WA_GATEWAY_PRESETS.fonnte.label}</option>
                                <option value="wablas">{WA_GATEWAY_PRESETS.wablas.label}</option>
                                <option value="custom">{WA_GATEWAY_PRESETS.custom.label}</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                URL Endpoint Gateway
                              </label>
                              <input
                                type="url"
                                value={waGatewayUrl}
                                onChange={(e) => setWaGatewayUrl(e.target.value)}
                                placeholder="https://api.fonnte.com/send"
                                className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-mono-tabular text-slate-900 focus:border-emerald-500 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Token API Gateway (disimpan hanya di perangkat ini)
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <div className="relative flex-1">
                                <input
                                  type={showWaToken ? 'text' : 'password'}
                                  value={waGatewayToken}
                                  onChange={(e) => setWaGatewayToken(e.target.value)}
                                  placeholder="Tempel Token API Fonnte / Wablas Anda..."
                                  className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white pl-2.5 pr-9 text-xs font-mono-tabular text-slate-900 focus:border-emerald-500 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowWaToken((v) => !v)}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                                  aria-label={showWaToken ? 'Sembunyikan token' : 'Tampilkan token'}
                                >
                                  {showWaToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={handleSaveWaGateway}
                                  className="min-h-[38px] rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap"
                                >
                                  Simpan Token
                                </button>
                                {waGatewayToken && (
                                  <button
                                    type="button"
                                    onClick={handleClearWaGateway}
                                    className="min-h-[38px] rounded-lg border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                    title="Hapus token tersimpan"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-600">
                              {WA_GATEWAY_PRESETS[waProvider].hint}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Isi Pesan / Pengantar Laporan *
              </label>
              <textarea
                rows={5}
                required
                value={reportMessageBody}
                onChange={(e) => setReportMessageBody(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none leading-relaxed"
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer select-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={attachPdf}
                onChange={(e) => setAttachPdf(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#00529B] focus:ring-[#00529B]"
              />
              <span>
                <strong>Sertakan PDF Laporan Aktif</strong>{' '}
                {sendChannel === 'email'
                  ? '(dilampirkan langsung sebagai file PDF pada email).'
                  : hasValidAppsScript
                  ? '(diunggah ke folder Drive "MAS.T3R - Laporan Terkirim" oleh Apps Script dan tautannya disisipkan ke pesan WA).'
                  : '(opsional: hubungkan Apps Script di Kelola Database bila ingin tautan PDF Google Drive otomatis disertakan; tanpa Apps Script tetap mengirim teks laporan).'}
              </span>
            </label>

            <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={sendingReport}
                onClick={() => setSendModalOpen(false)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={
                  sendingReport ||
                  (sendChannel === 'email' && !hasValidAppsScript)
                }
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 text-xs font-bold text-white disabled:opacity-60 ${
                  sendChannel === 'email'
                    ? 'bg-sky-600 hover:bg-sky-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <Send className="h-4 w-4" />
                <span>
                  {sendingReport
                    ? 'Mengirim...'
                    : sendChannel === 'email'
                    ? 'Kirim Email Sekarang'
                    : waDeliveryMode === 'gateway'
                    ? 'Kirim WhatsApp Langsung'
                    : 'Kirim via wa.me'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal Before Downloading / Printing / Sending Any Report */}
      {pendingReportConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setPendingReportConfirm(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700 max-h-[92dvh] overflow-y-auto pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 sm:hidden">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-violet-100 dark:border-slate-800 bg-violet-50 dark:bg-slate-800/70 px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
                  {pendingReportConfirm.kind === 'excel' ? (
                    <FileSpreadsheet className="h-4 w-4" />
                  ) : pendingReportConfirm.kind === 'sheet-recap' ? (
                    <Sheet className="h-4 w-4" />
                  ) : pendingReportConfirm.kind === 'send-email' ? (
                    <Mail className="h-4 w-4" />
                  ) : pendingReportConfirm.kind === 'send-whatsapp' ? (
                    <MessageSquare className="h-4 w-4" />
                  ) : (
                    <Printer className="h-4 w-4" />
                  )}
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Konfirmasi Cetak / Unduh / Kirim Laporan
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingReportConfirm(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-violet-100"
                aria-label="Tutup konfirmasi laporan"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {pendingReportConfirm.kind === 'send-email'
                  ? 'Apakah Anda yakin ingin mencetak & mengirim laporan ini melalui Email?'
                  : pendingReportConfirm.kind === 'send-whatsapp'
                  ? 'Apakah Anda yakin ingin mencetak & mengirim laporan ini melalui WhatsApp?'
                  : pendingReportConfirm.kind === 'sheet-recap'
                  ? 'Apakah Anda yakin ingin menyimpan rekap laporan ini ke tab "Rekap_Laporan" di Google Spreadsheet?'
                  : pendingReportConfirm.kind === 'excel'
                  ? 'Apakah Anda yakin ingin mencetak & mengunduh laporan Excel ini?'
                  : 'Apakah Anda yakin ingin mencetak & mengunduh laporan PDF ini?'}
              </p>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <p>
                  <span className="text-slate-500 dark:text-slate-400">Jenis Laporan:</span>{' '}
                  <strong>
                    {pendingReportConfirm.kind === 'room-summary-pdf'
                      ? 'Rekap Per Ruangan'
                      : reportModes.find((m) => m.id === mode)?.title || 'Laporan Inventaris'}
                  </strong>
                </p>
                {pendingReportConfirm.kind !== 'room-summary-pdf' &&
                  mode === 'by-room' &&
                  selectedRoomObj && (
                    <p>
                      <span className="text-slate-500 dark:text-slate-400">Ruangan:</span>{' '}
                      <strong>
                        {selectedRoomObj.name} ({selectedRoomObj.code})
                      </strong>
                    </p>
                  )}
                {(pendingReportConfirm.kind === 'pdf' ||
                  pendingReportConfirm.kind === 'room-summary-pdf') && (
                  <p>
                    <span className="text-slate-500 dark:text-slate-400">Format Halaman PDF:</span>{' '}
                    <strong>
                      {printLayout === 'single-page'
                        ? 'Buat 1 Lembar (Siap Bingkai)'
                        : 'Cetak Normal (Multi-Halaman A4)'}
                    </strong>
                  </p>
                )}
                <p>
                  <span className="text-slate-500 dark:text-slate-400">Cakupan Data:</span>{' '}
                  <strong className="font-mono-tabular">
                    {pendingReportConfirm.kind === 'room-summary-pdf'
                      ? `${locations.length} ruangan (${items.reduce((acc, i) => acc + i.quantity, 0)} unit)`
                      : mode === 'room-summary'
                      ? `${locations.length} ruangan (${previewSummary.totalUnits} unit)`
                      : mode === 'by-item-name'
                      ? `${itemNameRecords.length} nama aset (${previewSummary.entryCount} entri, ${previewSummary.totalUnits} unit)`
                      : mode === 'maintenance-history'
                      ? `${filteredLogsPreview.length} catatan servis (${formatRupiah(previewSummary.totalServiceCost)})`
                      : `${previewSummary.entryCount} entri aset (${previewSummary.totalUnits} unit)`}
                  </strong>
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingReportConfirm(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={executeConfirmedReportAction}
                  className={`inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white transition-colors ${
                    pendingReportConfirm.kind === 'excel' ||
                    pendingReportConfirm.kind === 'send-whatsapp'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : pendingReportConfirm.kind === 'sheet-recap'
                      ? 'bg-[#00529B] hover:bg-[#003B73]'
                      : pendingReportConfirm.kind === 'send-email'
                      ? 'bg-sky-600 hover:bg-sky-700'
                      : 'bg-violet-600 hover:bg-violet-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {pendingReportConfirm.kind === 'send-email'
                      ? 'Ya, Lanjutkan Kirim Email'
                      : pendingReportConfirm.kind === 'send-whatsapp'
                      ? 'Ya, Lanjutkan Kirim WA'
                      : pendingReportConfirm.kind === 'sheet-recap'
                      ? 'Ya, Simpan ke Tab Sheet'
                      : pendingReportConfirm.kind === 'excel'
                      ? 'Ya, Unduh Excel'
                      : 'Ya, Cetak Laporan'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Embedded PDF A4 Preview Modal */}
      {pdfPreviewState && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/65 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setPdfPreviewState(null)}
        >
          <div
            className="flex flex-col w-full max-w-5xl max-h-[94dvh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  Pratinjau Dokumen PDF: {pdfPreviewState.title}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {pdfPreviewState.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={pdfPreviewState.blobUrl}
                  download={pdfPreviewState.filename}
                  onClick={() => {
                    onRecordActivity?.({
                      category: 'report',
                      action: 'Unduh PDF dari Pratinjau',
                      targetType: 'Laporan PDF',
                      targetName: pdfPreviewState.filename,
                      details: `Mengunduh PDF laporan "${pdfPreviewState.title}" dari pratinjau.`,
                    });
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 text-xs font-bold text-white hover:bg-violet-700 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh PDF</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPdfPreviewState(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                  aria-label="Tutup pratinjau PDF"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-slate-100 dark:bg-slate-950 flex-1">
              <iframe
                src={pdfPreviewState.blobUrl}
                title={pdfPreviewState.title}
                className="w-full h-[72vh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

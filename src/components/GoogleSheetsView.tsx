import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CloudDownload,
  CloudUpload,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Link2,
  Sheet,
  Trash2,
  Unlink,
} from 'lucide-react';
import {
  ActivityCategory,
  ActivityLog,
  AppSettings,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
} from '../types/inventory';
import {
  extractSpreadsheetId,
  readDatabaseFromSheet,
  writeDatabaseToSheet,
} from '../lib/googleSheets';
import {
  getPhotoSyncStats,
  readPublicSpreadsheetById,
} from '../lib/googleSheetsSimple';
import {
  APPS_SCRIPT_CODE_GS,
  isValidAppsScriptUrl,
  pullDatabaseViaAppsScript,
  pushDatabaseViaAppsScript,
} from '../lib/appsScriptTemplate';
import {
  isExternalShortOrHttpUrl,
  resolveAppsScriptInput,
  resolveSpreadsheetInput,
} from '../lib/shortLink';
import {
  downloadDatabaseSpreadsheetTemplateExcel,
  exportDatabaseSpreadsheetExcel,
} from '../lib/excelImportExport';
import { getAccessToken, requestGoogleWorkspaceToken } from '../lib/googleAuth';
import {
  clearStoredWaGatewayConfig,
  getStoredWaGatewayConfig,
  isValidGatewayUrl,
  saveStoredWaGatewayConfig,
  WA_GATEWAY_PRESETS,
  WaGatewayProvider,
} from '../lib/waGatewayConfig';

interface GoogleSheetsViewProps {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  activityLogs?: ActivityLog[];
  users?: StoredUserRecord[];
  onApplyDriveSyncResult: (payload: {
    spreadsheetId: string | null;
    spreadsheetTitle: string | null;
    appsScriptUrl?: string | null;
    driveFolderId: string | null;
    driveLogoFileId?: string | null;
    updatedItems?: InventoryItem[];
    syncedAt?: string | null;
  }) => Promise<void>;
  onReplaceAllFromSheet: (data: {
    spreadsheetId: string;
    locations: LocationRoom[];
    items: InventoryItem[];
    maintenanceLogs: MaintenanceLog[];
    activityLogs?: ActivityLog[];
    hasActivitiesTab?: boolean;
    settingsPatch: Partial<AppSettings>;
    users?: StoredUserRecord[];
    spreadsheetTitle: string;
    syncedAt: string;
  }) => Promise<void>;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onRecordActivity?: (
    entry: {
      category: ActivityCategory;
      action: string;
      targetType?: string;
      targetId?: string;
      targetName?: string;
      details: string;
    },
    options?: { skipDirty?: boolean }
  ) => void;
  onSyncStateChange?: (state: 'push' | 'pull' | null) => void;
}

type PendingMutation = {
  type: 'pull';
  spreadsheetId: string;
  title: string;
};

export const GoogleSheetsView: React.FC<GoogleSheetsViewProps> = ({
  settings,
  locations,
  items,
  maintenanceLogs,
  activityLogs = [],
  users = [],
  onApplyDriveSyncResult,
  onReplaceAllFromSheet,
  onNotify,
  onUpdateSettings,
  onRecordActivity,
  onSyncStateChange,
}) => {
  const photoStats = useMemo(() => getPhotoSyncStats(items), [items]);
  const [editLinkInput, setEditLinkInput] = useState('');
  const [appsScriptUrlInput, setAppsScriptUrlInput] = useState('');
  const [showScriptGuide, setShowScriptGuide] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingMutation | null>(
    null
  );
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [connectionCheckResult, setConnectionCheckResult] = useState<{
    ok: boolean;
    message: string;
    checkedAt: string;
  } | null>(null);

  const [waProvider, setWaProvider] = useState<WaGatewayProvider>(
    () => getStoredWaGatewayConfig().provider
  );
  const [waGatewayUrl, setWaGatewayUrl] = useState<string>(
    () => getStoredWaGatewayConfig().url
  );
  const [waGatewayToken, setWaGatewayToken] = useState<string>(
    () => getStoredWaGatewayConfig().token
  );
  const [showWaToken, setShowWaToken] = useState(false);

  const rawAutoSync = Number(settings.autoSyncMinutes);
  const autoSyncMinutes = Number.isFinite(rawAutoSync)
    ? Math.max(0, Math.min(10080, Math.round(rawAutoSync)))
    : 5;

  const [intervalUnit, setIntervalUnit] = useState<'minutes' | 'hours'>(
    autoSyncMinutes >= 60 && autoSyncMinutes % 60 === 0 ? 'hours' : 'minutes'
  );
  const [customIntervalValue, setCustomIntervalValue] = useState<string>(
    autoSyncMinutes >= 60 && autoSyncMinutes % 60 === 0
      ? String(autoSyncMinutes / 60)
      : String(autoSyncMinutes)
  );

  useEffect(() => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setConnectionCheckResult(null);
    setConfirmDisconnect(false);
    setCopiedScript(false);
    const gw = getStoredWaGatewayConfig();
    setWaProvider(gw.provider);
    setWaGatewayUrl(gw.url);
    setWaGatewayToken(gw.token);
    if (autoSyncMinutes >= 60 && autoSyncMinutes % 60 === 0) {
      setIntervalUnit('hours');
      setCustomIntervalValue(String(autoSyncMinutes / 60));
    } else {
      setIntervalUnit('minutes');
      setCustomIntervalValue(String(autoSyncMinutes));
    }
    setEditLinkInput(
      settings.spreadsheetId
        ? `https://docs.google.com/spreadsheets/d/${settings.spreadsheetId}/edit`
        : ''
    );
    setAppsScriptUrlInput(settings.appsScriptUrl || '');
  }, [settings.spreadsheetId, settings.appsScriptUrl, autoSyncMinutes]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = window.setTimeout(() => setErrorMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    if (!successMsg) return;
    const t = window.setTimeout(() => setSuccessMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [successMsg]);

  useEffect(() => {
    if (!connectionCheckResult) return;
    const t = window.setTimeout(() => setConnectionCheckResult(null), 5000);
    return () => window.clearTimeout(t);
  }, [connectionCheckResult]);

  const hasValidScript = isValidAppsScriptUrl(
    appsScriptUrlInput.trim() || settings.appsScriptUrl || ''
  );
  const hasOAuthToken = Boolean(getAccessToken());
  const autoSyncReady =
    hasValidScript || (Boolean(settings.spreadsheetId) && hasOAuthToken);

  const handleLinkEditUrl = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!editLinkInput.trim()) {
      setErrorMsg(
        'Tempel link Google Spreadsheet atau short link yang valid (contoh: https://docs.google.com/spreadsheets/d/.../edit atau s.id/...).'
      );
      return;
    }

    setBusyAction(true);
    try {
      const resolvedSheet = await resolveSpreadsheetInput(editLinkInput);
      const id = resolvedSheet.spreadsheetId;
      if (!id || id.length < 10) {
        setErrorMsg(
          'Tempel link edit Google Spreadsheet yang valid (contoh: https://docs.google.com/spreadsheets/d/.../edit atau s.id/...).'
        );
        return;
      }

      let scriptClean: string | null = null;
      if (appsScriptUrlInput.trim()) {
        const resolvedScript = await resolveAppsScriptInput(appsScriptUrlInput);
        scriptClean = resolvedScript.appsScriptUrl || null;
        if (resolvedScript.wasShortLink && scriptClean) {
          setAppsScriptUrlInput(scriptClean);
        }
      }

      if (resolvedSheet.resolvedUrl) {
        setEditLinkInput(`https://docs.google.com/spreadsheets/d/${id}/edit`);
      }

      await onApplyDriveSyncResult({
        spreadsheetId: id,
        spreadsheetTitle:
          settings.spreadsheetTitle || `Google Spreadsheet (${id.slice(0, 10)}...)`,
        appsScriptUrl: scriptClean,
        driveFolderId: settings.driveFolderId,
      });
      onRecordActivity?.({
        category: 'sync',
        action: 'Simpan Link Spreadsheet',
        targetType: 'Spreadsheet',
        targetId: id,
        targetName: settings.spreadsheetTitle || id,
        details: resolvedSheet.resolvedUrl
          ? `Menyimpan tautan Google Spreadsheet (${id}) dari short link.`
          : `Menyimpan tautan Google Spreadsheet (${id}).`,
      });
      const resolvedNote = resolvedSheet.resolvedUrl ? ' (short link berhasil diurai)' : '';
      const msg =
        autoSyncMinutes > 0
          ? `Link Google Spreadsheet berhasil disimpan${resolvedNote}! Auto-kirim otomatis setiap ${autoSyncMinutes} menit aktif selama terhubung.`
          : `Link Google Spreadsheet berhasil disimpan${resolvedNote}! (Mode kirim manual aktif — Anda dapat mengatur interval kapan saja).`;
      setSuccessMsg(msg);
      onNotify?.(msg, 'success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan link Google Spreadsheet.';
      setErrorMsg(msg);
      onNotify?.(msg, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveAppsScriptUrl = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusyAction(true);
    try {
      const rawScript = appsScriptUrlInput.trim();
      let cleaned: string | null = null;
      let wasShortScript = false;
      if (rawScript) {
        const resolvedScript = await resolveAppsScriptInput(rawScript);
        cleaned = resolvedScript.appsScriptUrl || null;
        wasShortScript = resolvedScript.wasShortLink;
        if (wasShortScript && cleaned) {
          setAppsScriptUrlInput(cleaned);
        }
      }

      let effectiveId = settings.spreadsheetId || null;
      if (editLinkInput.trim()) {
        const resolvedSheet = await resolveSpreadsheetInput(editLinkInput);
        if (resolvedSheet.spreadsheetId) {
          effectiveId = resolvedSheet.spreadsheetId;
          if (resolvedSheet.resolvedUrl) {
            setEditLinkInput(
              `https://docs.google.com/spreadsheets/d/${effectiveId}/edit`
            );
          }
        }
      }

      await onApplyDriveSyncResult({
        spreadsheetId: effectiveId,
        spreadsheetTitle: settings.spreadsheetTitle,
        appsScriptUrl: cleaned,
        driveFolderId: settings.driveFolderId,
      });
      onRecordActivity?.({
        category: 'sync',
        action: cleaned ? 'Simpan URL Apps Script' : 'Hapus URL Apps Script',
        targetType: 'Apps Script',
        details: cleaned
          ? wasShortScript
            ? 'Menyimpan URL Google Apps Script Web App v3.5 dari short link.'
            : 'Menyimpan URL Google Apps Script Web App v3.5.'
          : 'Menghapus URL Google Apps Script Web App.',
      });
      const msg = cleaned
        ? wasShortScript
          ? 'Short link berhasil diurai & URL Google Apps Script Web App tersimpan!'
          : 'URL Google Apps Script Web App berhasil disimpan!'
        : 'URL Google Apps Script dihapus.';
      setSuccessMsg(msg);
      onNotify?.(msg, 'success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'URL Apps Script atau short link tidak valid.';
      setErrorMsg(msg);
      onNotify?.(msg, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const formatIntervalLabel = (mins: number): string => {
    if (mins <= 0) return 'Manual (Auto-kirim nonaktif)';
    if (mins % 60 === 0) {
      const hrs = mins / 60;
      return `${hrs} jam sekali (${mins} mnt)`;
    }
    return `${mins} menit sekali`;
  };

  const handleSaveAutoSyncInterval = async (mins: number) => {
    const safeMins = Math.max(0, Math.min(10080, Math.round(mins)));
    await onUpdateSettings({ autoSyncMinutes: safeMins });
    onRecordActivity?.({
      category: 'settings',
      action: 'Ubah Interval Auto-Kirim',
      targetType: 'Pengaturan Sinkron',
      details: `Interval auto-kirim Spreadsheet diatur ke ${formatIntervalLabel(safeMins)}.`,
    });
    const msg =
      safeMins <= 0
        ? 'Auto-kirim Google Spreadsheet dinonaktifkan (mode kirim manual).'
        : `Interval auto-kirim Google Spreadsheet diatur ke ${formatIntervalLabel(safeMins)}.`;
    setSuccessMsg(msg);
    onNotify?.(msg, 'success');
  };

  const handleCopyScriptCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE_GS);
      setCopiedScript(true);
      setSuccessMsg('Kode Apps Script berhasil disalin ke clipboard!');
      window.setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setErrorMsg(
        'Gagal menyalin otomatis. Silakan blok kode di bawah lalu salin manual.'
      );
    }
  };

  const handleConfirmDisconnect = async () => {
    setBusyAction(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onApplyDriveSyncResult({
        spreadsheetId: null,
        spreadsheetTitle: null,
        appsScriptUrl: null,
        driveFolderId: settings.driveFolderId,
        syncedAt: null,
      });
      setEditLinkInput('');
      setAppsScriptUrlInput('');
      setConfirmDisconnect(false);
      onRecordActivity?.(
        {
          category: 'sync',
          action: 'Putus Koneksi Spreadsheet',
          targetType: 'Spreadsheet',
          details: 'Memutuskan tautan Google Spreadsheet dan Apps Script dari perangkat.',
        },
        { skipDirty: true }
      );
      const msg =
        'Koneksi Google Spreadsheet dan Apps Script berhasil diputuskan.';
      setSuccessMsg(msg);
      onNotify?.(msg, 'success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal memutuskan koneksi Spreadsheet.';
      setErrorMsg(msg);
      onNotify?.(msg, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleTestConnection = async () => {
    const rawScriptInput = appsScriptUrlInput.trim();
    const rawSheetInput = editLinkInput.trim();
    if (
      !settings.spreadsheetId &&
      !hasValidScript &&
      !rawScriptInput &&
      !rawSheetInput
    ) {
      return;
    }
    setBusyAction(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setConnectionCheckResult(null);
    const checkedAt = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    try {
      let scriptUrl = rawScriptInput || settings.appsScriptUrl || '';
      if (scriptUrl && !isValidAppsScriptUrl(scriptUrl)) {
        const resolvedScript = await resolveAppsScriptInput(scriptUrl);
        scriptUrl = resolvedScript.appsScriptUrl;
        if (resolvedScript.wasShortLink && scriptUrl) {
          setAppsScriptUrlInput(scriptUrl);
        }
      }
      let targetSheetId = settings.spreadsheetId || '';
      if (rawSheetInput && isExternalShortOrHttpUrl(rawSheetInput)) {
        const resolvedSheet = await resolveSpreadsheetInput(rawSheetInput);
        if (resolvedSheet.spreadsheetId) {
          targetSheetId = resolvedSheet.spreadsheetId;
          setEditLinkInput(
            `https://docs.google.com/spreadsheets/d/${targetSheetId}/edit`
          );
        }
      } else if (rawSheetInput) {
        targetSheetId = extractSpreadsheetId(rawSheetInput) || targetSheetId;
      }

      if (isValidAppsScriptUrl(scriptUrl)) {
        const res = await pullDatabaseViaAppsScript(
          scriptUrl,
          items,
          targetSheetId || null
        );
        const ver = res.scriptVersion ? `v${res.scriptVersion}` : 'versi lama (< v3.5)';
        const isVersionOlderThan35 = (raw?: string): boolean => {
          if (!raw) return true;
          const parts = raw.replace(/^v/i, '').split('.').map((n) => Number(n) || 0);
          const maj = parts[0] ?? 0;
          const min = parts[1] ?? 0;
          return maj < 3 || (maj === 3 && min < 5);
        };
        const isOutdated = isVersionOlderThan35(res.scriptVersion);
        const msg = isOutdated
          ? `Koneksi ke "${res.spreadsheetTitle}" aktif, namun Apps Script masih ${ver}. Perbarui kode ke v3.5 & pilih "Versi baru" saat Terapkan agar kolom Kode Yayasan, tab Log_Aktivitas, foto Drive, tab Pengguna, & Simpan Rekap bekerja penuh.`
          : `Koneksi Apps Script (${ver}) ke "${res.spreadsheetTitle}" aktif! Ditemukan ${res.items.length} aset, ${res.locations.length} ruangan, ${res.users.length} pengguna, ${res.activityLogs.length} log aktivitas.`;
        if (isOutdated) {
          setShowScriptGuide(true);
        }
        setConnectionCheckResult({ ok: !isOutdated, message: msg, checkedAt });
        onNotify?.(msg, isOutdated ? 'error' : 'success');
      } else if (targetSheetId) {
        const res = await readPublicSpreadsheetById(targetSheetId, items);
        const msg = `Koneksi ke Google Spreadsheet aktif! Ditemukan ${res.items.length} aset, ${res.locations.length} ruangan, ${res.users.length} pengguna, ${res.activityLogs.length} log aktivitas.`;
        setConnectionCheckResult({ ok: true, message: msg, checkedAt });
        onNotify?.(msg, 'success');
      }
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : 'Gagal menghubungi Google Spreadsheet. Periksa URL Apps Script atau izin akses link.';
      setConnectionCheckResult({ ok: false, message: errText, checkedAt });
      onNotify?.(errText, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handlePushToSpreadsheet = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const rawScriptInput = appsScriptUrlInput.trim();
    const rawSheetInput = editLinkInput.trim();

    setBusyAction(true);
    onSyncStateChange?.('push');
    try {
      let scriptUrl = rawScriptInput || settings.appsScriptUrl || '';
      if (scriptUrl && !isValidAppsScriptUrl(scriptUrl)) {
        const resolvedScript = await resolveAppsScriptInput(scriptUrl);
        scriptUrl = resolvedScript.appsScriptUrl;
        if (resolvedScript.wasShortLink && scriptUrl) {
          setAppsScriptUrlInput(scriptUrl);
        }
      }
      const hasScript = isValidAppsScriptUrl(scriptUrl);

      let effectiveSpreadsheetId = settings.spreadsheetId || null;
      if (rawSheetInput) {
        const resolvedSheet = await resolveSpreadsheetInput(rawSheetInput);
        effectiveSpreadsheetId = resolvedSheet.spreadsheetId || effectiveSpreadsheetId;
        if (resolvedSheet.resolvedUrl && effectiveSpreadsheetId) {
          setEditLinkInput(
            `https://docs.google.com/spreadsheets/d/${effectiveSpreadsheetId}/edit`
          );
        }
      }

      if (!effectiveSpreadsheetId && !hasScript) {
        setErrorMsg(
          'Tempel Link Google Spreadsheet, short link (seperti s.id/...), atau URL Google Apps Script terlebih dahulu sebelum mengirim data.'
        );
        return;
      }

      const effectiveSettings: AppSettings = {
        ...settings,
        spreadsheetId: effectiveSpreadsheetId,
        appsScriptUrl: hasScript ? scriptUrl : settings.appsScriptUrl,
      };
      if (hasScript) {
        const res = await pushDatabaseViaAppsScript(scriptUrl, {
          settings: effectiveSettings,
          locations,
          items,
          maintenanceLogs,
          activityLogs,
          users,
        });
        if (res.targetMismatch) {
          throw new Error(
            `Apps Script menulis ke Spreadsheet "${res.spreadsheetTitle}" (${res.spreadsheetId}), bukan ID target (${effectiveSpreadsheetId}). Pastikan script berada di Spreadsheet yang sama atau beri izin edit pada ID tujuan.`
          );
        }
        const uploadedMap = new Map(
          (res.uploadedPhotos ?? []).map((p) => [p.itemId, p.driveFileId])
        );
        const updatedItems =
          uploadedMap.size > 0
            ? items.map((item) => {
                const uploadedFileId = uploadedMap.get(item.id);
                return uploadedFileId
                  ? {
                      ...item,
                      drivePhotoFileId: uploadedFileId,
                      updatedAt: new Date().toISOString(),
                    }
                  : item;
              })
            : undefined;
        await onApplyDriveSyncResult({
          spreadsheetId: effectiveSpreadsheetId || res.spreadsheetId || null,
          spreadsheetTitle: res.spreadsheetTitle || settings.spreadsheetTitle || 'MAS.T3R',
          appsScriptUrl: scriptUrl,
          driveFolderId: settings.driveFolderId,
          updatedItems,
          syncedAt: res.syncedAt,
        });
        const uploadedNote =
          uploadedMap.size > 0
            ? ` + ${uploadedMap.size} foto aset otomatis disimpan ke Google Drive`
            : '';
        const actCount = res.counts?.activities ?? activityLogs.length;
        const msg = `Seluruh database (${res.counts?.users ?? users.length} pengguna, ${res.counts?.rooms ?? locations.length} ruangan, ${res.counts?.items ?? items.length} aset, ${actCount} aktivitas${uploadedNote}) berhasil dikirim ke Google Spreadsheet (${res.spreadsheetTitle})!`;
        onRecordActivity?.(
          {
            category: 'sync',
            action: 'Kirim Database ke Spreadsheet',
            targetType: 'Spreadsheet',
            targetId: effectiveSpreadsheetId || res.spreadsheetId || undefined,
            targetName: res.spreadsheetTitle || settings.spreadsheetTitle || 'MAS.T3R',
            details: `Mengirim ${res.counts?.rooms ?? locations.length} ruangan, ${res.counts?.items ?? items.length} aset, dan ${actCount} jejak aktivitas ke Google Sheets.`,
          },
          { skipDirty: true }
        );
        setSuccessMsg(msg);
        onNotify?.(msg, 'success');
        return;
      }

      if (!effectiveSpreadsheetId) {
        throw new Error('Link Spreadsheet ID belum diisi.');
      }

      let token = getAccessToken();
      if (!token) {
        token = await requestGoogleWorkspaceToken();
      }
      const res = await writeDatabaseToSheet(token, effectiveSpreadsheetId, {
        settings: effectiveSettings,
        locations,
        items,
        maintenanceLogs,
        activityLogs,
        users,
      });
      await onApplyDriveSyncResult({
        spreadsheetId: effectiveSpreadsheetId,
        spreadsheetTitle: res.spreadsheetTitle,
        appsScriptUrl: settings.appsScriptUrl ?? null,
        driveFolderId: res.driveFolderId,
        driveLogoFileId: res.driveLogoFileId,
        updatedItems: res.updatedItems,
        syncedAt: new Date().toISOString(),
      });
      const msg = `Seluruh database (${res.userCount} pengguna, ${locations.length} ruangan, ${items.length} aset, ${activityLogs.length} aktivitas) berhasil dikirim langsung ke Google Spreadsheet (${res.spreadsheetTitle})!`;
      onRecordActivity?.(
        {
          category: 'sync',
          action: 'Kirim Database ke Spreadsheet',
          targetType: 'Spreadsheet',
          targetId: effectiveSpreadsheetId,
          targetName: res.spreadsheetTitle,
          details: `Mengirim ${locations.length} ruangan, ${items.length} aset, dan ${activityLogs.length} jejak aktivitas via Google Workspace.`,
        },
        { skipDirty: true }
      );
      setSuccessMsg(msg);
      onNotify?.(msg, 'success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mengirim data ke Google Spreadsheet.';
      if (
        msg.toLowerCase().includes('apps script') ||
        msg.toLowerCase().includes('versi baru') ||
        msg.toLowerCase().includes('pengguna')
      ) {
        setShowScriptGuide(true);
      }
      setErrorMsg(msg);
      onNotify?.(msg, 'error');
    } finally {
      setBusyAction(false);
      onSyncStateChange?.(null);
    }
  };

  const handleDownloadDatabaseExcel = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const filename = exportDatabaseSpreadsheetExcel({
      settings,
      locations,
      items,
      maintenanceLogs,
      activityLogs,
      users,
    });
    onRecordActivity?.({
      category: 'backup',
      action: 'Unduh Excel Database',
      targetType: 'File Excel',
      targetName: filename,
      details: `Mengunduh Excel database 6-tab (${locations.length} ruangan, ${items.length} aset, ${activityLogs.length} aktivitas).`,
    });
    setSuccessMsg(
      `File Excel database berhasil diunduh (${filename}). Unggah ke Google Drive lalu simpan sebagai Google Spreadsheet.`
    );
  };

  const handleDownloadTemplateExcel = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const filename = downloadDatabaseSpreadsheetTemplateExcel(settings);
    onRecordActivity?.({
      category: 'backup',
      action: 'Unduh Template Excel 6-Tab',
      targetType: 'File Excel',
      targetName: filename,
      details: 'Mengunduh file Excel template kosongan 6-tab.',
    });
    setSuccessMsg(
      `File Excel database kosongan 6-tab berhasil diunduh (${filename}).`
    );
  };

  const handleSaveWaGateway = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const cleanUrl = waGatewayUrl.trim();
    const cleanToken = waGatewayToken.trim();
    if (!isValidGatewayUrl(cleanUrl)) {
      setErrorMsg('URL WhatsApp Gateway harus diawali https:// yang valid.');
      return;
    }
    if (!cleanToken) {
      setErrorMsg('Token API WhatsApp Gateway (Fonnte / Wablas) wajib diisi.');
      return;
    }
    saveStoredWaGatewayConfig({
      provider: waProvider,
      url: cleanUrl,
      token: cleanToken,
    });
    const msg =
      'Token WhatsApp Gateway tersimpan di perangkat ini. Kirim WhatsApp di menu Laporan kini berjalan langsung tanpa membuka wa.me!';
    setSuccessMsg(msg);
    onNotify?.(msg, 'success');
  };

  const handleClearWaGateway = () => {
    clearStoredWaGatewayConfig();
    setWaProvider('fonnte');
    setWaGatewayUrl(WA_GATEWAY_PRESETS.fonnte.defaultUrl);
    setWaGatewayToken('');
    setSuccessMsg('Token WhatsApp Gateway dihapus dari perangkat ini.');
  };

  const executeConfirmedPull = async () => {
    if (!pendingConfirm) return;
    setBusyAction(true);
    onSyncStateChange?.('pull');
    setErrorMsg(null);
    try {
      let scriptUrl = appsScriptUrlInput.trim() || settings.appsScriptUrl || '';
      if (scriptUrl && !isValidAppsScriptUrl(scriptUrl)) {
        const resolvedScript = await resolveAppsScriptInput(scriptUrl);
        scriptUrl = resolvedScript.appsScriptUrl;
        if (resolvedScript.wasShortLink && scriptUrl) {
          setAppsScriptUrlInput(scriptUrl);
        }
      }

      let targetSpreadsheetId = pendingConfirm.spreadsheetId || settings.spreadsheetId || '';
      const rawSheetInput = editLinkInput.trim();
      if (rawSheetInput) {
        const resolvedSheet = await resolveSpreadsheetInput(rawSheetInput);
        if (resolvedSheet.spreadsheetId) {
          targetSpreadsheetId = resolvedSheet.spreadsheetId;
          if (resolvedSheet.resolvedUrl) {
            setEditLinkInput(
              `https://docs.google.com/spreadsheets/d/${targetSpreadsheetId}/edit`
            );
          }
        }
      }

      let downloadedPhotoCount = 0;
      let photoPullUnsupported = false;

      if (isValidAppsScriptUrl(scriptUrl)) {
        const fetched = await pullDatabaseViaAppsScript(
          scriptUrl,
          items,
          targetSpreadsheetId || null,
          { includePhotos: true }
        );
        downloadedPhotoCount = fetched.downloadedPhotoCount;
        photoPullUnsupported = Boolean(fetched.photoPullUnsupported);
        await onReplaceAllFromSheet({
          spreadsheetId: targetSpreadsheetId || fetched.spreadsheetId || '',
          locations: fetched.locations,
          items: fetched.items,
          maintenanceLogs: fetched.maintenanceLogs,
          activityLogs: fetched.activityLogs,
          hasActivitiesTab: fetched.hasActivitiesTab,
          settingsPatch: {
            ...fetched.settingsPatch,
            appsScriptUrl: scriptUrl,
          },
          users: fetched.users,
          spreadsheetTitle: fetched.spreadsheetTitle || pendingConfirm.title,
          syncedAt: new Date().toISOString(),
        });
      } else {
        if (!targetSpreadsheetId) {
          throw new Error('Link Spreadsheet atau URL Apps Script belum diisi.');
        }
        const token = getAccessToken();
        if (token) {
          const fetched = await readDatabaseFromSheet(
            token,
            targetSpreadsheetId,
            items,
            settings.customLogo
          );
          downloadedPhotoCount = fetched.downloadedPhotoCount;
          await onReplaceAllFromSheet({
            spreadsheetId: targetSpreadsheetId,
            locations: fetched.locations,
            items: fetched.items,
            maintenanceLogs: fetched.maintenanceLogs,
            activityLogs: fetched.activityLogs,
            hasActivitiesTab: fetched.hasActivitiesTab,
            settingsPatch: fetched.settingsPatch,
            users: fetched.users,
            spreadsheetTitle: fetched.spreadsheetTitle || pendingConfirm.title,
            syncedAt: new Date().toISOString(),
          });
        } else {
          const fetched = await readPublicSpreadsheetById(
            targetSpreadsheetId,
            items
          );
          await onReplaceAllFromSheet({
            spreadsheetId: targetSpreadsheetId,
            locations: fetched.locations,
            items: fetched.items,
            maintenanceLogs: fetched.maintenanceLogs,
            activityLogs: fetched.activityLogs,
            hasActivitiesTab: fetched.hasActivitiesTab,
            settingsPatch: fetched.settingsPatch,
            users: fetched.users,
            spreadsheetTitle: pendingConfirm.title,
            syncedAt: new Date().toISOString(),
          });
        }
      }

      if (photoPullUnsupported) {
        setShowScriptGuide(true);
      }

      const photoNote =
        downloadedPhotoCount > 0
          ? ` (termasuk ${downloadedPhotoCount} foto aset dari Google Drive)`
          : '';
      const msg = photoPullUnsupported
        ? 'Data tabel berhasil ditarik, namun foto aset Google Drive belum terunduh ke lokal karena Apps Script masih versi lama. Perbarui Apps Script ke v3.5 ("Versi baru") agar Tarik dari Spreadsheet ikut mengunduh foto Drive dan Log_Aktivitas.'
        : `Data dari Google Spreadsheet${photoNote} berhasil ditarik dan diterapkan ke aplikasi.`;
      setSuccessMsg(msg);
      onNotify?.(msg, 'success');
      setPendingConfirm(null);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal menarik data dari Google Spreadsheet.';
      setErrorMsg(msg);
      onNotify?.(msg, 'error');
    } finally {
      setBusyAction(false);
      onSyncStateChange?.(null);
    }
  };

  return (
    <div className="space-y-5 w-full">
      {/* Header Banner */}
      <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/85 via-white to-sky-50/50 p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#00529B] text-white shadow-xs shrink-0">
            <Sheet className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Kelola Google Sheet, Drive Foto &amp; Interval Auto-Kirim
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
              Atur tautan Google Spreadsheet, URL Apps Script Web App v3.5 (6 tab inti + <code>Log_Aktivitas</code> + <code>Kode Yayasan</code>), penyimpanan otomatis foto aset ke Google Drive (<code>Foto_Aset</code>), serta interval waktu auto-sync.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 leading-relaxed">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Status Strip */}
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            autoSyncReady
              ? 'border-blue-200 bg-blue-50 text-[#003B73]'
              : settings.spreadsheetId
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0" />
            <span>
              {autoSyncMinutes <= 0
                ? 'Mode kirim manual aktif (auto-kirim dijeda sesuai pilihan Anda). Gunakan tombol "Kirim ke Spreadsheet" kapan saja.'
                : autoSyncReady
                ? `Auto-kirim otomatis setiap ${formatIntervalLabel(autoSyncMinutes)} AKTIF untuk Spreadsheet terhubung.`
                : settings.spreadsheetId
                ? `Spreadsheet terhubung. Isi URL Apps Script Web App atau izinkan Google Workspace agar auto-kirim (${formatIntervalLabel(autoSyncMinutes)}) berjalan.`
                : `Tempel Link Google Spreadsheet di bawah untuk mengaktifkan penyimpanan & auto-kirim (${formatIntervalLabel(autoSyncMinutes)}).`}
            </span>
          </div>
        </div>
      </section>

      {/* Auto-Sync Interval Settings Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#00529B] shrink-0" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Pengaturan Interval Auto-Kirim Google Spreadsheet
              </h2>
              <p className="text-xs text-slate-500">
                Bebas tentukan jadwal auto-kirim data (dalam satuan Menit atau Jam, hingga 7 hari / 10.080 menit), atau pilih 0 untuk mode kirim manual.
              </p>
            </div>
          </div>
          <span className="font-mono-tabular inline-flex items-center self-start rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#00529B] whitespace-nowrap">
            Aktif: {formatIntervalLabel(autoSyncMinutes)}
          </span>
        </div>

        <div className="space-y-3 pt-1 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-700">
            Pilihan Cepat Preset:
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { mins: 0, label: 'Manual (0)' },
              { mins: 1, label: '1 mnt' },
              { mins: 5, label: '5 mnt' },
              { mins: 15, label: '15 mnt' },
              { mins: 30, label: '30 mnt' },
              { mins: 60, label: '1 jam' },
              { mins: 180, label: '3 jam' },
              { mins: 360, label: '6 jam' },
              { mins: 1440, label: '24 jam' },
            ].map((preset) => {
              const active = autoSyncMinutes === preset.mins;
              return (
                <button
                  key={preset.mins}
                  type="button"
                  onClick={() => {
                    if (preset.mins >= 60 && preset.mins % 60 === 0) {
                      setIntervalUnit('hours');
                      setCustomIntervalValue(String(preset.mins / 60));
                    } else {
                      setIntervalUnit('minutes');
                      setCustomIntervalValue(String(preset.mins));
                    }
                    void handleSaveAutoSyncInterval(preset.mins);
                  }}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-mono-tabular font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#00529B] bg-[#00529B] text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-[#00529B]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setErrorMsg(null);
              const rawVal = Number(customIntervalValue);
              if (!Number.isFinite(rawVal) || rawVal < 0) {
                setErrorMsg('Masukkan angka interval yang valid (0 untuk manual, atau minimal 1).');
                return;
              }
              const computedMinutes =
                intervalUnit === 'hours' ? Math.round(rawVal * 60) : Math.round(rawVal);
              const safeMinutes = Math.max(0, Math.min(10080, computedMinutes));
              if (computedMinutes > 10080) {
                setErrorMsg('Maksimal interval adalah 10.080 menit (168 jam / 7 hari).');
                return;
              }
              void handleSaveAutoSyncInterval(safeMinutes);
            }}
            className="flex flex-wrap items-center gap-2.5 pt-2"
          >
            <label
              htmlFor="custom-sync-minutes"
              className="text-xs font-semibold text-slate-700 whitespace-nowrap"
            >
              Atur Interval Sendiri:
            </label>
            <input
              id="custom-sync-minutes"
              type="number"
              min={0}
              max={intervalUnit === 'hours' ? 168 : 10080}
              step={intervalUnit === 'hours' ? '0.5' : '1'}
              value={customIntervalValue}
              onChange={(e) => setCustomIntervalValue(e.target.value)}
              className="min-h-[40px] w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 text-center text-sm font-mono-tabular font-bold text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
              placeholder="0"
            />
            <select
              aria-label="Satuan waktu interval auto-kirim"
              value={intervalUnit}
              onChange={(e) => {
                const nextUnit = e.target.value as 'minutes' | 'hours';
                const currentNum = Number(customIntervalValue);
                if (Number.isFinite(currentNum) && currentNum > 0) {
                  if (nextUnit === 'hours' && intervalUnit === 'minutes') {
                    setCustomIntervalValue(String(Math.max(1, Math.round((currentNum / 60) * 10) / 10)));
                  } else if (nextUnit === 'minutes' && intervalUnit === 'hours') {
                    setCustomIntervalValue(String(Math.round(currentNum * 60)));
                  }
                }
                setIntervalUnit(nextUnit);
              }}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-[#00529B] focus:bg-white focus:outline-none"
            >
              <option value="minutes">Menit</option>
              <option value="hours">Jam</option>
            </select>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#00529B] px-4 text-xs font-bold text-white hover:bg-[#003B73] shadow-xs"
            >
              Terapkan Interval
            </button>
            <span className="text-[11px] text-slate-500">
              (Isi 0 untuk mematikan auto-kirim dan kirim manual kapan saja)
            </span>
          </form>
        </div>
      </section>

      {/* Link Spreadsheet & Apps Script */}
      <section className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 sm:p-6 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              1. Link Google Spreadsheet Database
            </h2>
            {settings.spreadsheetId && (
              <a
                href={`https://docs.google.com/spreadsheets/d/${settings.spreadsheetId}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00529B] hover:underline whitespace-nowrap"
              >
                <span>Buka Sheet</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={editLinkInput}
              onChange={(e) => setEditLinkInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/.../edit atau s.id/..."
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-900 focus:border-[#00529B] focus:outline-none"
            />
            <button
              type="button"
              disabled={busyAction}
              onClick={handleLinkEditUrl}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#00529B] px-4 text-xs font-semibold text-white hover:bg-[#003B73] whitespace-nowrap disabled:opacity-60"
            >
              <Link2 className="h-4 w-4" />
              <span>{busyAction ? 'Memproses...' : 'Simpan Link'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Mendukung link lengkap Google Sheets, ID Spreadsheet, maupun short link seperti <code>s.id/...</code> atau <code>bit.ly/...</code>.
          </p>
        </div>

        {/* Apps Script Web App URL */}
        <div className="space-y-2 pt-3 border-t border-blue-200/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">
              2. URL Apps Script Web App v3.5 ({autoSyncMinutes > 0 ? `Auto-Simpan ${formatIntervalLabel(autoSyncMinutes)}` : 'Mode Manual + Sinkron Foto Drive & Log Aktivitas'})
            </label>
            <button
              type="button"
              onClick={() => setShowScriptGuide((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00529B] hover:underline"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>
                {showScriptGuide
                  ? 'Sembunyikan Script & Tata Cara'
                  : 'Tampilkan Script Google v3.5 & Tata Cara'}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={appsScriptUrlInput}
              onChange={(e) => setAppsScriptUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec atau s.id/..."
              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-900 focus:border-[#00529B] focus:outline-none"
            />
            <button
              type="button"
              disabled={busyAction}
              onClick={handleSaveAppsScriptUrl}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-semibold text-[#00529B] hover:bg-blue-100 whitespace-nowrap disabled:opacity-60"
            >
              <span>{busyAction ? 'Memproses...' : 'Simpan URL Script'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Mendukung URL <code>script.google.com/macros/s/.../exec</code> maupun short link seperti <code>s.id/...</code> atau <code>bit.ly/...</code>.
          </p>

          {showScriptGuide && (
            <div className="rounded-xl border border-blue-200 bg-white p-4 space-y-3">
              <div className="space-y-1.5 text-[11px] text-slate-700 leading-relaxed">
                <p className="font-bold text-slate-900">
                  Tata Cara Membuat Google Apps Script v3.5 (Simpan Database 6-Tab, Kode Yayasan, Log Aktivitas, &amp; Foto Aset Google Drive):
                </p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>
                    Buka file <strong>Google Spreadsheet</strong> database sekolah Anda (pastikan sudah berbentuk Google Sheets).
                  </li>
                  <li>
                    Pilih menu <strong>Ekstensi</strong> &rarr; <strong>Apps Script</strong>.
                  </li>
                  <li>
                    Hapus seluruh isi editor bawaan, lalu klik <strong>Salin Kode Script</strong> di bawah dan tempelkan ke editor Apps Script.
                  </li>
                  <li>
                    Simpan proyek (Ctrl+S), lalu klik <strong>Terapkan</strong> &rarr; <strong>Deployment baru</strong> &rarr; pilih jenis <strong>Aplikasi web</strong>. (Jika memperbarui script lama: wajib pilih <strong>Terapkan</strong> &rarr; <strong>Kelola deployment</strong> &rarr; ikon <strong>Pensil (Edit)</strong> &rarr; pada kolom Versi pilih <strong>Versi baru</strong> &rarr; <strong>Terapkan</strong> agar fitur <code>Kode Yayasan</code>, <code>Log_Aktivitas</code>, &amp; foto Drive v3.5 aktif).
                  </li>
                  <li>
                    Atur <em>Jalankan sebagai</em> = <strong>Saya</strong> dan <em>Yang memiliki akses</em> = <strong>Siapa saja (Anyone)</strong>, lalu klik <strong>Terapkan</strong> dan setujui izin akses Google Sheets &amp; Google Drive.
                  </li>
                  <li>
                    Salin <strong>URL Aplikasi Web</strong> (<code>.../exec</code>) dan tempelkan ke kolom URL Apps Script di atas, lalu klik <strong>Simpan URL Script</strong>.
                  </li>
                </ol>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <p className="text-[11px] font-bold text-slate-800">
                  Kode Google Apps Script v3.5 (Code.gs):
                </p>
                <button
                  type="button"
                  onClick={handleCopyScriptCode}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#00529B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#003B73]"
                >
                  <Copy className="h-3 w-3" />
                  <span>{copiedScript ? 'Tersalin!' : 'Salin Kode Script'}</span>
                </button>
              </div>
              <pre className="max-h-48 overflow-auto rounded-lg bg-slate-950 p-3 text-[10px] text-sky-200 font-mono leading-relaxed">
                {APPS_SCRIPT_CODE_GS}
              </pre>
            </div>
          )}
        </div>

        {/* WhatsApp Gateway Configuration (Fonnte / Wablas / Custom) */}
        <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <KeyRound className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-slate-800">
                  3. WhatsApp Gateway (Fonnte / Wablas — Kirim Langsung Tanpa Buka WA)
                </p>
                <p className="text-[11px] text-slate-500">
                  Opsional: simpan Token API Gateway di perangkat ini agar tombol <strong>Kirim WhatsApp</strong> di menu Laporan langsung mengirim pesan tanpa membuka <code>wa.me</code>.
                </p>
              </div>
            </div>
            {isValidGatewayUrl(waGatewayUrl) && waGatewayToken.trim() && (
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                Gateway Siap
              </span>
            )}
          </div>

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
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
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
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-mono-tabular text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showWaToken ? 'text' : 'password'}
                value={waGatewayToken}
                onChange={(e) => setWaGatewayToken(e.target.value)}
                placeholder="Tempel Token API Fonnte / Wablas Anda..."
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-xs font-mono-tabular text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowWaToken((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                aria-label={showWaToken ? 'Sembunyikan token' : 'Tampilkan token'}
              >
                {showWaToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={handleSaveWaGateway}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              <span>Simpan Token WA</span>
            </button>
            {waGatewayToken && (
              <button
                type="button"
                onClick={handleClearWaGateway}
                className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                title="Hapus token tersimpan"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            {WA_GATEWAY_PRESETS[waProvider].hint} Token disimpan lokal di perangkat ini saja (tidak ditulis ke tab Pengaturan Spreadsheet publik).
          </p>
        </div>

        {(settings.spreadsheetId ||
          hasValidScript ||
          isExternalShortOrHttpUrl(editLinkInput) ||
          isExternalShortOrHttpUrl(appsScriptUrlInput)) && (
          <div className="space-y-3 pt-3 border-t border-blue-200/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-mono-tabular text-xs text-slate-700">
                  Terhubung:{' '}
                  <strong>
                    {settings.spreadsheetTitle ||
                      settings.spreadsheetId ||
                      'Apps Script Web App'}
                  </strong>
                </p>
                <p className="text-[11px] text-slate-500">
                  Siap dikirim: <strong>{users.length} akun pengguna</strong> (tab <code>Pengguna</code>),{' '}
                  <strong>{locations.length} ruangan</strong>, <strong>{items.length} aset</strong>,{' '}
                  <strong>{activityLogs.length} jejak aktivitas</strong> (tab <code>Log_Aktivitas</code>)
                  {photoStats.readyToSendCount > 0 ? (
                    <>
                      , <strong className="text-amber-700">siap dikirim {photoStats.readyToSendCount} foto ke Drive</strong>{' '}
                      ({photoStats.syncedDriveCount} di Drive)
                    </>
                  ) : (
                    <>
                      {' '}({photoStats.syncedDriveCount} foto tersimpan di Drive <code>Foto_Aset</code>)
                    </>
                  )}
                  .
                </p>
              </div>
              {settings.lastSyncedAt && (
                <span className="text-xs text-slate-500">
                  Sinkron terakhir: {new Date(settings.lastSyncedAt).toLocaleString('id-ID')}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={handlePushToSpreadsheet}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#00529B] px-4 text-xs font-bold text-white hover:bg-[#003B73] disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                <span>
                  {busyAction
                    ? 'Mengirim Data & Foto...'
                    : photoStats.readyToSendCount > 0
                    ? `Kirim ke Spreadsheet (+${photoStats.readyToSendCount} Foto)`
                    : 'Kirim ke Spreadsheet'}
                </span>
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() =>
                  setPendingConfirm({
                    type: 'pull',
                    spreadsheetId: settings.spreadsheetId || '',
                    title: settings.spreadsheetTitle || 'Spreadsheet Terhubung',
                  })
                }
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-[#00529B] hover:bg-blue-100 disabled:opacity-60"
              >
                <CloudDownload className="h-4 w-4" />
                <span>{busyAction ? 'Menarik Data & Foto...' : 'Tarik dari Spreadsheet'}</span>
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleTestConnection}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 text-xs font-semibold text-[#00529B] hover:bg-blue-50 disabled:opacity-60"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#00529B]" />
                <span>Cek Koneksi</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDisconnect(true)}
                disabled={busyAction}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 ml-auto disabled:opacity-60"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>Putus Koneksi</span>
              </button>
            </div>

            {connectionCheckResult && (
              <div
                role="status"
                className={`flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold leading-relaxed ${
                  connectionCheckResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      connectionCheckResult.ok ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  />
                  <div>
                    <p>{connectionCheckResult.message}</p>
                    <p className="text-[11px] font-medium opacity-75 mt-0.5">
                      Diperiksa pukul {connectionCheckResult.checkedAt}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConnectionCheckResult(null)}
                  className="text-[11px] font-bold opacity-70 hover:opacity-100 shrink-0"
                >
                  Tutup
                </button>
              </div>
            )}

            {confirmDisconnect && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 space-y-2">
                <p className="text-xs font-semibold text-rose-900">
                  Putuskan koneksi Google Spreadsheet &amp; Apps Script dari perangkat ini? Data lokal tidak terhapus, namun {autoSyncMinutes > 0 ? `auto-sync ${formatIntervalLabel(autoSyncMinutes)}` : 'sinkronisasi otomatis'} dihentikan.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => setConfirmDisconnect(false)}
                    className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleConfirmDisconnect}
                    className="min-h-[34px] rounded-lg bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {busyAction ? 'Memutuskan...' : 'Ya, Putus Koneksi'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Download Database Excel & Kosongan 6-Tab for Google Drive */}
        <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Unduh File Excel Database &amp; Kosongan (.xlsx)
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tersedia format <strong>Database Kosongan</strong> (header 6 tab inti bersih termasuk <strong>Log_Aktivitas</strong>, <strong>Aset</strong> 23 kolom incl. <strong>Kode Yayasan</strong>) maupun <strong>Database Aktif</strong> (6 tab inti + <strong>Rekap_Nama_Aset</strong> &amp; <strong>Jadwal_Servis</strong>).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadTemplateExcel}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Unduh Excel Kosongan</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadDatabaseExcel}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Excel Database</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Explicit Confirmation Modal */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4"
          onClick={() => !busyAction && setPendingConfirm(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Konfirmasi Tarik Data dari Spreadsheet
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Aplikasi akan membaca data <strong>Ruangan</strong>, <strong>Aset</strong>, <strong>Riwayat Perawatan</strong>, <strong>Pengaturan</strong>, <strong>Pengguna</strong>, <strong>Log Aktivitas</strong>, serta mengunduh <strong>foto aset dari Google Drive (<code>Foto_Aset</code>)</strong> untuk memperbarui data lokal saat ini.
            </p>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => setPendingConfirm(null)}
                className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={executeConfirmedPull}
                className="min-h-[44px] w-full sm:w-auto rounded-xl bg-[#00529B] px-5 text-xs font-semibold text-white hover:bg-[#003B73] disabled:opacity-60"
              >
                {busyAction ? 'Menarik Data & Foto...' : 'Ya, Tarik Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

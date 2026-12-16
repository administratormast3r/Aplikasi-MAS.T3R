import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudDownload,
  CloudUpload,
  Database,
  DatabaseBackup,
  FileSignature,
  FileSpreadsheet,
  Home,
  Info,
  KeyRound,
  Laptop,
  LogOut,
  Menu,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  RefreshCw,
  Save,
  Settings,
  Sheet,
  Sun,
  User as UserIcon,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  ActivityCategory,
  ActivityLog,
  AppSettings,
  AssignedRole,
  FullBackupData,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
  TabView,
  UserRole,
  UserStatus,
} from './types/inventory';
import {
  APP_EXPANSION,
  createDefaultReportSignatures,
  createDefaultSettings,
} from './data/seedData';
import {
  clearActivityLogsDB,
  clearAllToZeroDB,
  deleteItemDB,
  deleteItemsBatchDB,
  deleteLocationDB,
  deleteLocationsBatchDB,
  deleteUserDB,
  loadAllData,
  resetToTemplateDB,
  restoreFullBackupDB,
  saveActivityLogDB,
  saveItemDB,
  saveItemsBatchDB,
  saveLocationDB,
  saveLocationsBatchDB,
  saveMaintenanceLogDB,
  saveSettingsDB,
  saveUserDB,
  saveUsersBatchDB,
} from './lib/db';
import {
  addDaysISO,
  dedupeById,
  extractHighestSequentialNumber,
  formatDateID,
  formatRupiah,
  generateId,
  getMaintenanceStatus,
  normalizeLegacyBrandTitle,
  resolveImportCodeConflict,
  todayISO,
  triggerScheduledMaintenancePushReminders,
} from './lib/utils';
import type { ImportAssignedPrefixSummary } from './lib/excelImportExport';
import { exportReportToPDF } from './lib/reports';
import {
  exportAssetMonitoringCardPDF,
  exportBulkAssetMonitoringCardsPDF,
} from './lib/maintenanceCard';
import { exportRoomCleanlinessChecklistPDF } from './lib/cleanlinessChecklist';
import { saveTextFile } from './lib/fileDownload';
import { resolveAppPath } from './lib/appUrl';
import { BrandLogo } from './components/BrandLogo';
import { DashboardView } from './components/DashboardView';
import {
  ChecklistPrintScope,
  RoomCleanlinessChecklistModal,
} from './components/RoomCleanlinessChecklistModal';
import { ConditionFilter, InventoryView, MaintenanceFilter } from './components/InventoryView';
import { LocationsView } from './components/LocationsView';
import { ReportsView } from './components/ReportsView';
import { BackupRestoreView } from './components/BackupRestoreView';
import { SettingsView } from './components/SettingsView';
import { ReportSignaturesEditor } from './components/ReportSignaturesEditor';
import { AboutView } from './components/AboutView';
import { UserGuideView } from './components/UserGuideView';
import { AuthScreen } from './components/AuthScreen';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { UserManagementView } from './components/UserManagementView';
import { ItemFormModal } from './components/ItemFormModal';
import { ItemDetailModal } from './components/ItemDetailModal';
import { RoomFormModal } from './components/RoomFormModal';
import { RoomFastInputModal } from './components/RoomFastInputModal';
import { QRLabelModal } from './components/QRLabelModal';
import { QRScannerModal } from './components/QRScannerModal';
import { BatchQRPrintModal } from './components/BatchQRPrintModal';
import { LabelTargetScope } from './lib/batchLabels';
import { NotificationDrawer } from './components/NotificationDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { GoogleSheetsView } from './components/GoogleSheetsView';
import { SearchFilterField } from './components/GlobalSearchBar';
import { PullToRefresh } from './components/PullToRefresh';
import { UserProfileModal } from './components/UserProfileModal';
import { readDatabaseFromSheet, writeDatabaseToSheet } from './lib/googleSheets';
import {
  getPhotoSyncStats,
  readPublicSpreadsheetById,
  readPublicUsersFromSpreadsheet,
} from './lib/googleSheetsSimple';
import {
  isValidAppsScriptUrl,
  pullDatabaseViaAppsScript,
  pushDatabaseViaAppsScript,
  uploadAssetPhotoViaAppsScript,
} from './lib/appsScriptTemplate';
import { uploadAssetPhotoViaOAuth } from './lib/googleDrive';
import {
  clearWorkspaceAccessToken,
  getAccessToken,
  requestGoogleWorkspaceToken,
} from './lib/googleAuth';
import {
  clearStoredSession,
  createUserRecord,
  getStoredSession,
  getStoredSheetConnection,
  fetchServerSheetConnection,
  hashPassword,
  saveStoredSheetConnection,
  setStoredSession,
  verifyPassword,
} from './lib/authService';
import { getRolePermissions, ROLE_META } from './lib/roles';

interface QRModalState {
  title: string;
  code: string;
  foundationCode?: string;
  subtitle: string;
  typeLabel: 'Aset' | 'Ruangan';
}

interface ConfirmDeleteState {
  type: 'item' | 'room';
  id: string;
  title: string;
  description: string;
}

const NAV_STATE_KEY = 'mast3r_nav_state_v1';
const THEME_STORAGE_KEY = 'mast3r_theme';
const VALID_TABS: TabView[] = [
  'home',
  'items',
  'locations',
  'reports',
  'sheets',
  'backup',
  'settings',
  'signatures',
  'users',
  'about',
  'guide',
];

interface PersistedNavState {
  activeTab?: TabView;
  roomFilterId?: string;
  conditionFilter?: ConditionFilter;
  maintenanceFilter?: MaintenanceFilter;
  globalSearchQuery?: string;
  searchField?: SearchFilterField;
  scrollY?: number;
}

function loadPersistedNavState(): PersistedNavState {
  if (typeof window === 'undefined') return {};
  try {
    const hashTab = window.location.hash.replace(/^#/, '') as TabView;
    const raw = window.localStorage.getItem(NAV_STATE_KEY);
    const parsed: PersistedNavState = raw ? JSON.parse(raw) : {};
    const validHash = VALID_TABS.includes(hashTab) ? hashTab : undefined;
    const validStoredTab =
      parsed.activeTab && VALID_TABS.includes(parsed.activeTab)
        ? parsed.activeTab
        : undefined;
    return {
      ...parsed,
      activeTab: validHash ?? validStoredTab ?? 'home',
    };
  } catch {
    return {};
  }
}

function isInstalledMobileOrPWAApp(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  const capPlatform = Capacitor.getPlatform();
  if (capPlatform === 'android' || capPlatform === 'ios') return true;
  const w = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
    cordova?: unknown;
  };
  if (w.Capacitor?.isNativePlatform?.()) return true;
  if (typeof w.cordova !== 'undefined') return true;
  const nav = navigator as unknown as { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (document.referrer?.startsWith('android-app://')) return true;
  if (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches
  ) {
    return true;
  }
  return false;
}

function isMobileDeviceOrApp(): boolean {
  if (typeof window === 'undefined') return false;
  if (isInstalledMobileOrPWAApp()) return true;
  if (window.matchMedia?.('(max-width: 1023px)').matches) return true;
  if (window.matchMedia?.('(pointer: coarse)').matches) return true;
  if (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    )
  ) {
    return true;
  }
  return false;
}

function dedupeUsersByUid(list: StoredUserRecord[]): StoredUserRecord[] {
  const map = new Map<string, StoredUserRecord>();
  for (const user of list) {
    if (!user?.uid) continue;
    map.set(user.uid, user);
  }
  return Array.from(map.values());
}

function mergeStartupUsers(
  localUsers: StoredUserRecord[],
  pulledUsers: StoredUserRecord[],
  lastSyncedAt: string | null | undefined,
  activeSessionUid?: string | null
): { users: StoredUserRecord[]; hasUnsyncedLocal: boolean } {
  if (pulledUsers.length === 0) {
    return {
      users: dedupeUsersByUid(localUsers),
      hasUnsyncedLocal: localUsers.length > 0,
    };
  }
  const merged = [...pulledUsers];
  const pulledUids = new Set(pulledUsers.map((u) => u.uid));
  const pulledEmails = new Set(
    pulledUsers.map((u) => u.email.trim().toLowerCase())
  );
  let hasUnsyncedLocal = false;

  for (const localUser of localUsers) {
    const emailLower = localUser.email.trim().toLowerCase();
    const existsInPulled =
      pulledUids.has(localUser.uid) || pulledEmails.has(emailLower);
    const isCurrentSessionUser =
      Boolean(activeSessionUid) && localUser.uid === activeSessionUid;
    const isNewerThanLastSync =
      !lastSyncedAt ||
      (Boolean(localUser.updatedAt) && localUser.updatedAt > lastSyncedAt);
    if (!existsInPulled && (isNewerThanLastSync || isCurrentSessionUser)) {
      merged.push(localUser);
      hasUnsyncedLocal = true;
    }
  }

  return { users: dedupeUsersByUid(merged), hasUnsyncedLocal };
}

function mergeActivityLogsList(
  localLogs: ActivityLog[],
  pulledLogs: ActivityLog[],
  hasActivitiesTab?: boolean
): { logs: ActivityLog[]; hasUnsyncedLocal: boolean } {
  const sortDesc = (arr: ActivityLog[]) =>
    [...arr]
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
      .slice(0, 2500);

  if (!hasActivitiesTab && pulledLogs.length === 0) {
    const dedupedLocal = sortDesc(dedupeById(localLogs));
    return {
      logs: dedupedLocal,
      hasUnsyncedLocal: dedupedLocal.length > 0,
    };
  }

  const pulledIds = new Set(pulledLogs.map((a) => a.id));
  const localOnly = localLogs.filter((a) => !pulledIds.has(a.id));
  const merged = sortDesc(dedupeById([...localOnly, ...pulledLogs]));
  return {
    logs: merged,
    hasUnsyncedLocal: localOnly.length > 0,
  };
}

function mergePulledSettings(
  base: AppSettings,
  patch: Partial<AppSettings>
): AppSettings {
  const defaults = createDefaultSettings();
  const defaultSigs = createDefaultReportSignatures();
  const baseSigs = { ...defaultSigs, ...(base.reportSignatures ?? {}) };
  const incomingSigs = patch.reportSignatures;
  const rawAppName = patch.appName ?? base.appName;
  const rawSubtitle = patch.schoolSubtitle ?? base.schoolSubtitle;
  const rawLogo = patch.customLogo || base.customLogo || null;
  const normalizedLogo =
    !rawLogo ||
    rawLogo === '/tarakanita-logo.svg' ||
    rawLogo === '/assets/mas-t3r-icon.png' ||
    rawLogo ===
      '/assets/aistudio/cff8dc5b-e277-4b94-8e37-f200cbac956c_03c1ab8a.png'
      ? defaults.customLogo
      : rawLogo;

  const normalizedSpreadsheetTitle =
    patch.spreadsheetTitle !== undefined
      ? patch.spreadsheetTitle
        ? normalizeLegacyBrandTitle(patch.spreadsheetTitle, 'MAS.T3R')
        : null
      : base.spreadsheetTitle
      ? normalizeLegacyBrandTitle(base.spreadsheetTitle, 'MAS.T3R')
      : null;

  return {
    ...base,
    ...patch,
    appName: normalizeLegacyBrandTitle(rawAppName, defaults.appName),
    spreadsheetTitle: normalizedSpreadsheetTitle,
    schoolSubtitle:
      !rawSubtitle ||
      rawSubtitle === 'Jl. Pendidikan No. 45 · Bidang Sarana & Prasarana' ||
      rawSubtitle === 'Management Aset Sekolah · Bidang Sarana & Prasarana'
        ? defaults.schoolSubtitle
        : rawSubtitle,
    customLogo: normalizedLogo,
    appsScriptUrl: patch.appsScriptUrl || base.appsScriptUrl || null,
    reportSignatures: incomingSigs
      ? {
          ...baseSigs,
          ...incomingSigs,
          principalSignatureImage:
            incomingSigs.principalSignatureImage ||
            baseSigs.principalSignatureImage ||
            null,
          principalQrImage:
            incomingSigs.principalQrImage ||
            baseSigs.principalQrImage ||
            null,
          vicePrincipalSignatureImage:
            incomingSigs.vicePrincipalSignatureImage ||
            baseSigs.vicePrincipalSignatureImage ||
            null,
          vicePrincipalQrImage:
            incomingSigs.vicePrincipalQrImage ||
            baseSigs.vicePrincipalQrImage ||
            null,
          adminSarprasSignatureImage:
            incomingSigs.adminSarprasSignatureImage ||
            baseSigs.adminSarprasSignatureImage ||
            null,
          adminSarprasQrImage:
            incomingSigs.adminSarprasQrImage ||
            baseSigs.adminSarprasQrImage ||
            null,
        }
      : baseSigs,
  };
}

function syncCountersWithData(
  base: AppSettings,
  locsList: LocationRoom[],
  itemsList: InventoryItem[]
): AppSettings {
  const highestItemSeq = extractHighestSequentialNumber(
    itemsList.map((i) => i.code),
    base.itemCodePrefix
  );
  const highestRoomSeq = extractHighestSequentialNumber(
    locsList.map((l) => l.code),
    base.roomCodePrefix
  );
  const nextItemCounter = Math.max(base.itemCodeCounter ?? 0, highestItemSeq);
  const nextRoomCounter = Math.max(base.roomCodeCounter ?? 0, highestRoomSeq);
  if (
    nextItemCounter === (base.itemCodeCounter ?? 0) &&
    nextRoomCounter === (base.roomCodeCounter ?? 0)
  ) {
    return base;
  }
  return {
    ...base,
    itemCodeCounter: nextItemCounter,
    roomCodeCounter: nextRoomCounter,
    updatedAt: new Date().toISOString(),
  };
}

function recalculateCountersAfterDelete(
  base: AppSettings,
  locsList: LocationRoom[],
  itemsList: InventoryItem[]
): AppSettings {
  const nextItemCounter = extractHighestSequentialNumber(
    itemsList.map((i) => i.code),
    base.itemCodePrefix
  );
  const nextRoomCounter = extractHighestSequentialNumber(
    locsList.map((l) => l.code),
    base.roomCodePrefix
  );
  if (
    nextItemCounter === (base.itemCodeCounter ?? 0) &&
    nextRoomCounter === (base.roomCodeCounter ?? 0)
  ) {
    return base;
  }
  return {
    ...base,
    itemCodeCounter: nextItemCounter,
    roomCodeCounter: nextRoomCounter,
    updatedAt: new Date().toISOString(),
  };
}

export default function App() {
  const initialNav = useMemo(() => loadPersistedNavState(), []);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabView>(initialNav.activeTab ?? 'home');
  const [roomFilterId, setRoomFilterId] = useState<string>(initialNav.roomFilterId ?? 'ALL');
  const [conditionFilter, setConditionFilter] = useState<ConditionFilter>(
    initialNav.conditionFilter ?? 'ALL'
  );
  const [maintenanceFilter, setMaintenanceFilter] = useState<MaintenanceFilter>(
    initialNav.maintenanceFilter ?? 'ALL'
  );
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>(
    initialNav.globalSearchQuery ?? ''
  );
  const [searchField, setSearchField] = useState<SearchFilterField>(
    initialNav.searchField ?? 'all'
  );
  const restoredScrollRef = useRef(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('mast3r_sidebar_open');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const toggleDesktopSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mast3r_sidebar_open', String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const [settings, setSettings] = useState<AppSettings>(createDefaultSettings);
  const rawAutoSync = Number(settings.autoSyncMinutes);
  const autoSyncMinutes = Number.isFinite(rawAutoSync)
    ? Math.max(0, Math.min(10080, Math.round(rawAutoSync)))
    : 5;
  const [locations, setLocations] = useState<LocationRoom[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [recentItemIds, setRecentItemIds] = useState<string[]>([]);
  const [recentRoomIds, setRecentRoomIds] = useState<string[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [users, setUsers] = useState<StoredUserRecord[]>([]);
  const [sessionUid, setSessionUid] = useState<string | null>(() => {
    return getStoredSession()?.uid ?? null;
  });

  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [copyItem, setCopyItem] = useState<InventoryItem | null>(null);
  const [detailItem, setDetailItem] = useState<InventoryItem | null>(null);

  const [roomFormOpen, setRoomFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<LocationRoom | null>(null);
  const [copyRoom, setCopyRoom] = useState<LocationRoom | null>(null);

  const [fastInputOpen, setFastInputOpen] = useState(false);
  const [fastInputRoom, setFastInputRoom] = useState<LocationRoom | null>(null);

  const [qrModal, setQrModal] = useState<QRModalState | null>(null);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [batchQrState, setBatchQrState] = useState<{
    open: boolean;
    scope: LabelTargetScope;
    roomId: string;
    selectedItemIds?: string[];
  }>({ open: false, scope: 'items', roomId: 'ALL' });
  const [checklistModalState, setChecklistModalState] = useState<{
    open: boolean;
    scope: ChecklistPrintScope;
    roomIds: string[];
  }>({ open: false, scope: 'single', roomIds: [] });
  const [notifOpen, setNotifOpen] = useState(false);
  const [confirmPullSheets, setConfirmPullSheets] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState | null>(null);
  const [confirmExitAppOpen, setConfirmExitAppOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [settingsMenuOpen, setSettingsMenuOpen] = useState<boolean>(() =>
    ['settings', 'sheets', 'signatures', 'backup', 'users'].includes(initialNav.activeTab ?? 'home')
  );
  const [signatureDraft, setSignatureDraft] = useState(settings.reportSignatures);
  const [savingSignatures, setSavingSignatures] = useState(false);
  const [sigError, setSigError] = useState<string | null>(null);

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [userProfileOpen, setUserProfileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [topSettingsMenuOpen, setTopSettingsMenuOpen] = useState(false);
  const [syncingSheets, setSyncingSheets] = useState<'push' | 'pull' | null>(null);
  const [dbOnlineStatus, setDbOnlineStatus] = useState<'online' | 'offline' | 'checking'>('checking');
  const [dbStatusDetail, setDbStatusDetail] = useState<string>('Mengecek koneksi database...');
  const [dbLastCheckedAt, setDbLastCheckedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkDbStatus = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (!active) return;
        setDbOnlineStatus('offline');
        setDbStatusDetail('Perangkat sedang offline — tidak dapat menjangkau database.');
        setDbLastCheckedAt(new Date().toISOString());
        return;
      }

      const scriptUrl = (settings.appsScriptUrl || '').trim();
      const sheetId = (settings.spreadsheetId || '').trim();

      if (Capacitor.isNativePlatform()) {
        try {
          if (isValidAppsScriptUrl(scriptUrl)) {
            const sep = scriptUrl.includes('?') ? '&' : '?';
            const res = await fetch(`${scriptUrl}${sep}action=ping`, {
              signal: AbortSignal.timeout(8000),
            });
            if (!active) return;
            setDbOnlineStatus(res.ok ? 'online' : 'offline');
            setDbStatusDetail(
              res.ok
                ? 'Database Apps Script online & siap menerima sinkronisasi.'
                : `Apps Script mengembalikan HTTP ${res.status}.`
            );
          } else if (sheetId) {
            const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:json&tq=limit%201`;
            const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
            if (!active) return;
            setDbOnlineStatus(res.ok ? 'online' : 'offline');
            setDbStatusDetail(
              res.ok
                ? 'Google Spreadsheet dapat dijangkau.'
                : 'Google Spreadsheet tidak dapat diakses.'
            );
          } else {
            setDbOnlineStatus('offline');
            setDbStatusDetail('Database belum dihubungkan.');
          }
        } catch {
          if (!active) return;
          setDbOnlineStatus('offline');
          setDbStatusDetail('Gagal terhubung ke database.');
        } finally {
          if (active) setDbLastCheckedAt(new Date().toISOString());
        }
        return;
      }

      try {
        const params = new URLSearchParams();
        if (scriptUrl) params.set('appsScriptUrl', scriptUrl);
        if (sheetId) params.set('spreadsheetId', sheetId);
        const qs = params.toString();
        const res = await fetch(resolveAppPath(`api/db-status${qs ? `?${qs}` : ''}`), {
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        if (!active) return;
        if (res.ok) {
          const data = (await res.json()) as { online?: boolean; message?: string };
          setDbOnlineStatus(data.online ? 'online' : 'offline');
          setDbStatusDetail(
            data.message || (data.online ? 'Database Online' : 'Database Offline')
          );
        } else {
          setDbOnlineStatus('offline');
          setDbStatusDetail('Server lokal gagal mengecek status database.');
        }
      } catch {
        if (!active) return;
        setDbOnlineStatus('offline');
        setDbStatusDetail('Tidak dapat menjangkau server / database.');
      } finally {
        if (active) setDbLastCheckedAt(new Date().toISOString());
      }
    };

    void checkDbStatus();
    const interval = window.setInterval(() => {
      void checkDbStatus();
    }, 60000);
    const onOnline = () => void checkDbStatus();
    const onOffline = () => {
      if (!active) return;
      setDbOnlineStatus('offline');
      setDbStatusDetail('Koneksi jaringan terputus.');
      setDbLastCheckedAt(new Date().toISOString());
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [settings.appsScriptUrl, settings.spreadsheetId]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const userMenuDropdownRef = useRef<HTMLDivElement | null>(null);
  const desktopUserTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileUserTriggerRef = useRef<HTMLButtonElement | null>(null);
  const topSettingsDropdownRef = useRef<HTMLDivElement | null>(null);
  const desktopSettingsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileSettingsTriggerRef = useRef<HTMLButtonElement | null>(null);

  const [hasPendingSync, setHasPendingSync] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return (
        localStorage.getItem('mast3r_last_backup_at') ||
        localStorage.getItem('mas.t3r_last_backup_at')
      );
    } catch {
      return null;
    }
  });

  const pushBusyRef = useRef(false);
  const pushQueuedRef = useRef(false);
  const autoSyncBusyRef = useRef(false);
  const allowBrowserExitRef = useRef(false);
  const exitGuardTimeoutRef = useRef<number | null>(null);
  const exitGuardHasActivationRef = useRef(false);
  const confirmExitAppOpenRef = useRef(false);
  const backPressHandlerRef = useRef<
    () => 'handled_in_app' | 'opened_exit_confirm' | 'dismissed_exit_confirm'
  >(() => 'opened_exit_confirm');

  useEffect(() => {
    confirmExitAppOpenRef.current = confirmExitAppOpen;
  }, [confirmExitAppOpen]);

  useEffect(() => {
    setSignatureDraft(settings.reportSignatures);
  }, [settings.reportSignatures]);

  const showToast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
  }, []);

  const armExitGuard = useCallback((requireActivation = true) => {
    if (typeof window === 'undefined') return;
    if (Capacitor.isNativePlatform()) return;
    if (
      allowBrowserExitRef.current ||
      confirmExitAppOpenRef.current ||
      !isMobileDeviceOrApp()
    ) {
      return;
    }

    const navWithActivation = navigator as Navigator & {
      userActivation?: { isActive?: boolean; hasBeenActive?: boolean };
    };
    const hasActivationApi = typeof navWithActivation.userActivation !== 'undefined';
    const isUserActive = hasActivationApi
      ? Boolean(navWithActivation.userActivation?.isActive)
      : true;

    // On Chromium/Android WebAPK, history.pushState without user activation is skipped
    // by Chrome's History Manipulation Intervention on Back press.
    if (requireActivation && hasActivationApi && !isUserActive) {
      return;
    }

    if (
      window.history.state?.mast3rExitGuard &&
      (!hasActivationApi || exitGuardHasActivationRef.current)
    ) {
      return;
    }

    try {
      window.history.pushState(
        { ...(window.history.state || {}), mast3rExitGuard: true },
        '',
        window.location.href
      );
      exitGuardHasActivationRef.current = isUserActive || !hasActivationApi;
    } catch {
      // Ignore history restrictions
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!sigError) return;
    const timer = window.setTimeout(() => setSigError(null), 5000);
    return () => window.clearTimeout(timer);
  }, [sigError]);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0f172a' : '#00529B');
    }
  }, [theme]);

  useEffect(() => {
    if (!userMenuOpen && !topSettingsMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      const inUserMenu =
        userMenuDropdownRef.current?.contains(target) ||
        desktopUserTriggerRef.current?.contains(target) ||
        mobileUserTriggerRef.current?.contains(target);
      const inSettingsMenu =
        topSettingsDropdownRef.current?.contains(target) ||
        desktopSettingsTriggerRef.current?.contains(target) ||
        mobileSettingsTriggerRef.current?.contains(target);
      if (!inUserMenu) {
        setUserMenuOpen(false);
      }
      if (!inSettingsMenu) {
        setTopSettingsMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
        setTopSettingsMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen, topSettingsMenuOpen]);

  useEffect(() => {
    let mounted = true;
    loadAllData()
      .then(async (data) => {
        if (!mounted) return;
        let storedConn = getStoredSheetConnection();
        const serverConn = await fetchServerSheetConnection();
        const hasServerConn = Boolean(serverConn.spreadsheetId || serverConn.appsScriptUrl);
        const dedupedLocs = dedupeById(data.locations);
        const dedupedItems = dedupeById(data.items);
        const isLocalEmpty = dedupedLocs.length === 0 && dedupedItems.length === 0;
        const serverDiffersFromLocal =
          hasServerConn &&
          (serverConn.spreadsheetId !== storedConn.spreadsheetId ||
            serverConn.appsScriptUrl !== storedConn.appsScriptUrl);

        if (
          hasServerConn &&
          ((!storedConn.spreadsheetId && !storedConn.appsScriptUrl) ||
            isLocalEmpty ||
            serverDiffersFromLocal)
        ) {
          storedConn = serverConn;
          saveStoredSheetConnection(storedConn);
        }

        const preferServerConn = hasServerConn && (isLocalEmpty || serverDiffersFromLocal);
        const mergedSettings = syncCountersWithData(
          {
            ...data.settings,
            spreadsheetId: preferServerConn
              ? serverConn.spreadsheetId ?? data.settings.spreadsheetId ?? null
              : data.settings.spreadsheetId ?? storedConn.spreadsheetId ?? null,
            spreadsheetTitle: preferServerConn
              ? serverConn.spreadsheetTitle ?? data.settings.spreadsheetTitle ?? null
              : data.settings.spreadsheetTitle ?? storedConn.spreadsheetTitle ?? null,
            appsScriptUrl: preferServerConn
              ? serverConn.appsScriptUrl ?? data.settings.appsScriptUrl ?? null
              : data.settings.appsScriptUrl ?? storedConn.appsScriptUrl ?? null,
          },
          dedupedLocs,
          dedupedItems
        );

        if (
          mergedSettings.spreadsheetId !== data.settings.spreadsheetId ||
          mergedSettings.appsScriptUrl !== data.settings.appsScriptUrl ||
          mergedSettings.itemCodeCounter !== data.settings.itemCodeCounter ||
          mergedSettings.roomCodeCounter !== data.settings.roomCodeCounter
        ) {
          saveSettingsDB(mergedSettings).catch(() => {});
        }

        saveStoredSheetConnection({
          spreadsheetId: mergedSettings.spreadsheetId ?? null,
          spreadsheetTitle: mergedSettings.spreadsheetTitle ?? null,
          appsScriptUrl: mergedSettings.appsScriptUrl ?? null,
        });

        const dedupedMaintLogs = dedupeById(data.maintenanceLogs);
        const dedupedActivities = dedupeById(data.activityLogs ?? [])
          .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
          .slice(0, 2500);

        setSettings(mergedSettings);
        setLocations(dedupedLocs);
        setItems(dedupedItems);
        setMaintenanceLogs(dedupedMaintLogs);
        setActivityLogs(dedupedActivities);
        setUsers(dedupeUsersByUid(data.users));
        latestSyncRef.current = {
          settings: mergedSettings,
          locations: dedupedLocs,
          items: dedupedItems,
          maintenanceLogs: dedupedMaintLogs,
          activityLogs: dedupedActivities,
          users: dedupeUsersByUid(data.users),
          hasPendingSync: false,
        };

        // Silent startup refresh from linked Spreadsheet if available
        if (mergedSettings.spreadsheetId || isValidAppsScriptUrl(mergedSettings.appsScriptUrl || '')) {
          try {
            if (isValidAppsScriptUrl(mergedSettings.appsScriptUrl || '')) {
              const shouldFetchPhotosOnBoot =
                dedupedItems.length === 0 ||
                dedupedItems.some((it) => !it.photoDataUrl && Boolean(it.drivePhotoFileId));
              const pulled = await pullDatabaseViaAppsScript(
                mergedSettings.appsScriptUrl!,
                dedupedItems,
                mergedSettings.spreadsheetId,
                { includePhotos: shouldFetchPhotosOnBoot }
              );
              if (!mounted) return;
              const pulledHasUsers = pulled.users.length > 0;
              const pulledHasData =
                pulled.locations.length > 0 ||
                pulled.items.length > 0 ||
                pulledHasUsers ||
                pulled.hasActivitiesTab ||
                pulled.activityLogs.length > 0;
              if (pulledHasData) {
                const nextLocs = dedupeById(
                  pulled.locations.length > 0 ? pulled.locations : dedupedLocs
                );
                const nextItems = dedupeById(
                  pulled.items.length > 0 ? pulled.items : dedupedItems
                );
                const nextLogs = dedupeById(
                  pulled.maintenanceLogs.length > 0
                    ? pulled.maintenanceLogs
                    : dedupedMaintLogs
                );
                const actMerge = mergeActivityLogsList(
                  dedupedActivities,
                  pulled.activityLogs,
                  pulled.hasActivitiesTab
                );
                const userMerge = mergeStartupUsers(
                  data.users,
                  pulled.users,
                  mergedSettings.lastSyncedAt,
                  getStoredSession()?.uid ?? null
                );
                const nextUsers = userMerge.users;
                const merged = mergePulledSettings(mergedSettings, pulled.settingsPatch);
                const nextSettings = syncCountersWithData(
                  {
                    ...merged,
                    spreadsheetId: pulled.spreadsheetId || merged.spreadsheetId,
                    spreadsheetTitle: pulled.spreadsheetTitle || merged.spreadsheetTitle,
                    appsScriptUrl: mergedSettings.appsScriptUrl || merged.appsScriptUrl || null,
                  },
                  nextLocs,
                  nextItems
                );

                await restoreFullBackupDB({
                  version: 1,
                  exportedAt: new Date().toISOString(),
                  settings: nextSettings,
                  locations: nextLocs,
                  items: nextItems,
                  maintenanceLogs: nextLogs,
                  activityLogs: actMerge.logs,
                  users: nextUsers,
                });
                if (!mounted) return;
                const needsStartupPush =
                  userMerge.hasUnsyncedLocal || actMerge.hasUnsyncedLocal;
                latestSyncRef.current = {
                  settings: nextSettings,
                  locations: nextLocs,
                  items: nextItems,
                  maintenanceLogs: nextLogs,
                  activityLogs: actMerge.logs,
                  users: nextUsers,
                  hasPendingSync: needsStartupPush,
                };
                setSettings(nextSettings);
                setLocations(nextLocs);
                setItems(nextItems);
                setMaintenanceLogs(nextLogs);
                setActivityLogs(actMerge.logs);
                setUsers(nextUsers);
                if (needsStartupPush) {
                  setHasPendingSync(true);
                  if (isValidAppsScriptUrl(nextSettings.appsScriptUrl || '')) {
                    pushDatabaseViaAppsScript(nextSettings.appsScriptUrl!, {
                      settings: nextSettings,
                      locations: nextLocs,
                      items: nextItems,
                      maintenanceLogs: nextLogs,
                      activityLogs: actMerge.logs,
                      users: nextUsers,
                    })
                      .then((pushRes) => {
                        if (!mounted || pushRes.targetMismatch) return;
                        const syncedCfg: AppSettings = {
                          ...nextSettings,
                          lastSyncedAt: pushRes.syncedAt,
                        };
                        saveSettingsDB(syncedCfg).catch(() => {});
                        setSettings(syncedCfg);
                        latestSyncRef.current.settings = syncedCfg;
                        latestSyncRef.current.hasPendingSync = false;
                        setHasPendingSync(false);
                      })
                      .catch(() => {
                        // Keep hasPendingSync = true so user sees sync banner
                      });
                  }
                }
              }
            } else if (mergedSettings.spreadsheetId) {
              if (dedupedLocs.length === 0 && dedupedItems.length === 0) {
                const pulled = await readPublicSpreadsheetById(
                  mergedSettings.spreadsheetId,
                  dedupedItems
                );
                if (!mounted) return;
                const nextLocs = dedupeById(pulled.locations);
                const nextItems = dedupeById(pulled.items);
                const nextLogs = dedupeById(pulled.maintenanceLogs);
                const actMerge = mergeActivityLogsList(
                  dedupedActivities,
                  pulled.activityLogs,
                  pulled.hasActivitiesTab
                );
                const userMerge = mergeStartupUsers(
                  data.users,
                  pulled.users,
                  mergedSettings.lastSyncedAt,
                  getStoredSession()?.uid ?? null
                );
                const nextUsers = userMerge.users;
                const merged = mergePulledSettings(mergedSettings, pulled.settingsPatch);
                const nextSettings = syncCountersWithData(merged, nextLocs, nextItems);

                await restoreFullBackupDB({
                  version: 1,
                  exportedAt: new Date().toISOString(),
                  settings: nextSettings,
                  locations: nextLocs,
                  items: nextItems,
                  maintenanceLogs: nextLogs,
                  activityLogs: actMerge.logs,
                  users: nextUsers,
                });
                if (!mounted) return;
                latestSyncRef.current = {
                  settings: nextSettings,
                  locations: nextLocs,
                  items: nextItems,
                  maintenanceLogs: nextLogs,
                  activityLogs: actMerge.logs,
                  users: nextUsers,
                  hasPendingSync: false,
                };
                setSettings(nextSettings);
                setLocations(nextLocs);
                setItems(nextItems);
                setMaintenanceLogs(nextLogs);
                setActivityLogs(actMerge.logs);
                setUsers(nextUsers);
              } else if (data.users.length === 0) {
                const pubUsers = await readPublicUsersFromSpreadsheet(mergedSettings.spreadsheetId);
                if (mounted && pubUsers.length > 0) {
                  const deduped = dedupeUsersByUid(pubUsers);
                  await saveUsersBatchDB(deduped, true);
                  setUsers(deduped);
                }
              }
            }
          } catch {
            // Non-fatal offline/network startup error; local IndexedDB stays intact
          }
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const sessionUser = useMemo(
    () => users.find((u) => u.uid === sessionUid) ?? null,
    [users, sessionUid]
  );

  const isAuthenticatedActive = Boolean(
    sessionUser && sessionUser.status === 'active' && sessionUser.role !== 'pending'
  );

  const userProfile = isAuthenticatedActive ? sessionUser : null;
  const pendingUser = sessionUser && !isAuthenticatedActive ? sessionUser : null;

  const perms = useMemo(
    () => getRolePermissions(userProfile?.role ?? 'pending'),
    [userProfile?.role]
  );

  useEffect(() => {
    if (isAuthenticatedActive && !perms.allowedTabs.includes(activeTab)) {
      setActiveTab('home');
    }
  }, [isAuthenticatedActive, perms.allowedTabs, activeTab]);

  useEffect(() => {
    try {
      const existingRaw = window.localStorage.getItem(NAV_STATE_KEY);
      const existing: PersistedNavState = existingRaw ? JSON.parse(existingRaw) : {};
      const next: PersistedNavState = {
        ...existing,
        activeTab,
        roomFilterId,
        conditionFilter,
        maintenanceFilter,
        globalSearchQuery,
        searchField,
      };
      window.localStorage.setItem(NAV_STATE_KEY, JSON.stringify(next));
      if (window.location.hash !== `#${activeTab}`) {
        window.history.replaceState(window.history.state, '', `#${activeTab}`);
      }
    } catch {
      // Ignore storage/history errors
    }
  }, [
    activeTab,
    roomFilterId,
    conditionFilter,
    maintenanceFilter,
    globalSearchQuery,
    searchField,
  ]);

  useEffect(() => {
    const saveScroll = () => {
      try {
        const raw = window.localStorage.getItem(NAV_STATE_KEY);
        const parsed: PersistedNavState = raw ? JSON.parse(raw) : {};
        parsed.scrollY = window.scrollY;
        window.localStorage.setItem(NAV_STATE_KEY, JSON.stringify(parsed));
      } catch {
        // Ignore storage error
      }
    };

    let timer: number | null = null;
    const onScroll = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(saveScroll, 250);
    };
    const onVisibilityOrHide = () => {
      if (document.visibilityState === 'hidden') {
        saveScroll();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', saveScroll);
    document.addEventListener('visibilitychange', onVisibilityOrHide);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', saveScroll);
      document.removeEventListener('visibilitychange', onVisibilityOrHide);
    };
  }, []);

  useEffect(() => {
    if (
      !restoredScrollRef.current &&
      !loading &&
      isAuthenticatedActive &&
      typeof initialNav.scrollY === 'number' &&
      initialNav.scrollY > 0
    ) {
      restoredScrollRef.current = true;
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: initialNav.scrollY ?? 0, behavior: 'auto' });
      });
    }
  }, [loading, isAuthenticatedActive, initialNav.scrollY]);

  useEffect(() => {
    document.title = `${settings.appName} — ${settings.schoolName}`;
  }, [settings.appName, settings.schoolName]);

  const dueMaintenanceItems = useMemo(() => {
    return items.filter((item) => {
      const st = getMaintenanceStatus(item, settings.reminderDaysBefore);
      return st.urgency === 'overdue' || st.urgency === 'due-soon';
    });
  }, [items, settings.reminderDaysBefore]);

  const runMaintenancePushCheck = useCallback(
    (force = false) => {
      return triggerScheduledMaintenancePushReminders({
        enabled: settings.enableBrowserNotifications,
        items,
        reminderDaysBefore: settings.reminderDaysBefore,
        force,
      });
    },
    [settings.enableBrowserNotifications, items, settings.reminderDaysBefore]
  );

  useEffect(() => {
    if (loading || !isAuthenticatedActive) return;
    runMaintenancePushCheck(false);
    const timer = window.setInterval(() => {
      runMaintenancePushCheck(false);
    }, 15 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [loading, isAuthenticatedActive, runMaintenancePushCheck]);

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );

  // Keep latest state ref for configurable background auto-sync
  const latestSyncRef = useRef({
    settings,
    locations,
    items,
    maintenanceLogs,
    activityLogs,
    users,
    hasPendingSync,
  });

  useEffect(() => {
    latestSyncRef.current = {
      settings,
      locations,
      items,
      maintenanceLogs,
      activityLogs,
      users,
      hasPendingSync,
    };
  }, [settings, locations, items, maintenanceLogs, activityLogs, users, hasPendingSync]);

  const [syncingPhotos, setSyncingPhotos] = useState(false);

  const photoSyncStats = useMemo(() => getPhotoSyncStats(items), [items]);

  const syncSingleAssetPhotoToDrive = useCallback(
    async (
      targetItem: InventoryItem,
      options?: { silent?: boolean }
    ): Promise<InventoryItem | null> => {
      if (
        !targetItem.photoDataUrl ||
        !targetItem.photoDataUrl.startsWith('data:image/') ||
        targetItem.drivePhotoFileId
      ) {
        return null;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return null;
      }

      const snapSettings = latestSyncRef.current.settings;
      const scriptUrl = (snapSettings.appsScriptUrl ?? '').trim();
      const hasScript = isValidAppsScriptUrl(scriptUrl);
      const token = getAccessToken();
      const hasOAuthDrive = Boolean(
        token && (snapSettings.spreadsheetId || snapSettings.driveFolderId)
      );

      if (!hasScript && !hasOAuthDrive) {
        return null;
      }

      let resolvedDriveId: string | null = null;
      let resolvedFolderId: string | null = snapSettings.driveFolderId ?? null;

      if (hasScript) {
        try {
          const uploaded = await uploadAssetPhotoViaAppsScript(scriptUrl, {
            spreadsheetId: snapSettings.spreadsheetId,
            itemId: targetItem.id,
            itemCode: targetItem.code,
            photoDataUrl: targetItem.photoDataUrl,
            existingDriveFileId: targetItem.drivePhotoFileId,
          });
          resolvedDriveId = uploaded.driveFileId;
        } catch {
          if (hasOAuthDrive && token) {
            try {
              const oauthUploaded = await uploadAssetPhotoViaOAuth(
                token,
                snapSettings.driveFolderId,
                {
                  id: targetItem.id,
                  code: targetItem.code,
                  photoDataUrl: targetItem.photoDataUrl,
                  drivePhotoFileId: targetItem.drivePhotoFileId,
                }
              );
              resolvedDriveId = oauthUploaded.fileId;
              resolvedFolderId = oauthUploaded.driveFolderId;
            } catch {
              return null;
            }
          } else {
            return null;
          }
        }
      } else if (hasOAuthDrive && token) {
        try {
          const oauthUploaded = await uploadAssetPhotoViaOAuth(
            token,
            snapSettings.driveFolderId,
            {
              id: targetItem.id,
              code: targetItem.code,
              photoDataUrl: targetItem.photoDataUrl,
              drivePhotoFileId: targetItem.drivePhotoFileId,
            }
          );
          resolvedDriveId = oauthUploaded.fileId;
          resolvedFolderId = oauthUploaded.driveFolderId;
        } catch {
          return null;
        }
      }

      if (!resolvedDriveId) return null;

      const updatedItem: InventoryItem = {
        ...targetItem,
        drivePhotoFileId: resolvedDriveId,
        updatedAt: new Date().toISOString(),
      };
      await saveItemDB(updatedItem);
      const nextItems = dedupeById(
        latestSyncRef.current.items.map((it) =>
          it.id === updatedItem.id ? updatedItem : it
        )
      );
      latestSyncRef.current.items = nextItems;
      setItems(nextItems);
      setDetailItem((prev) => (prev?.id === updatedItem.id ? updatedItem : prev));

      if (resolvedFolderId && resolvedFolderId !== snapSettings.driveFolderId) {
        const nextSettings: AppSettings = {
          ...snapSettings,
          driveFolderId: resolvedFolderId,
          updatedAt: new Date().toISOString(),
        };
        await saveSettingsDB(nextSettings);
        latestSyncRef.current.settings = nextSettings;
        setSettings(nextSettings);
      }

      if (!options?.silent) {
        showToast(
          `Foto aset "${targetItem.name}" otomatis disimpan ke Google Drive!`
        );
      }
      return updatedItem;
    },
    [showToast]
  );

  const pushSnapshotToSpreadsheet = useCallback(
    async (
      snapshot: {
        settings: AppSettings;
        locations: LocationRoom[];
        items: InventoryItem[];
        maintenanceLogs: MaintenanceLog[];
        activityLogs?: ActivityLog[];
        users: StoredUserRecord[];
      },
      options?: { silent?: boolean }
    ): Promise<boolean> => {
      const targetSheetId = snapshot.settings.spreadsheetId;
      const scriptUrl = snapshot.settings.appsScriptUrl ?? '';
      const hasScript = isValidAppsScriptUrl(scriptUrl);
      const token = getAccessToken();

      if ((!targetSheetId && !hasScript) || (!hasScript && !token)) {
        return false;
      }

      if (hasScript) {
        const res = await pushDatabaseViaAppsScript(scriptUrl, snapshot);
        if (res.targetMismatch) {
          throw new Error(
            `URL Apps Script terhubung ke Spreadsheet "${res.spreadsheetTitle}" (${res.spreadsheetId}), berbeda dengan Link Spreadsheet yang tersimpan (${targetSheetId}). Periksa pengaturan di menu Kelola Database.`
          );
        }
        const uploadedMap = new Map(
          (res.uploadedPhotos ?? []).map((p) => [p.itemId, p.driveFileId])
        );
        let syncedItems = snapshot.items;
        if (uploadedMap.size > 0) {
          syncedItems = dedupeById(
            snapshot.items.map((it) => {
              const fid = uploadedMap.get(it.id);
              return fid ? { ...it, drivePhotoFileId: fid } : it;
            })
          );
          await saveItemsBatchDB(syncedItems);
          latestSyncRef.current.items = syncedItems;
          setItems(syncedItems);
          setDetailItem((prev) => {
            if (!prev) return prev;
            const matched = syncedItems.find((x) => x.id === prev.id);
            return matched ?? prev;
          });
        }

        const updatedSettings: AppSettings = {
          ...snapshot.settings,
          spreadsheetId: res.spreadsheetId || targetSheetId,
          spreadsheetTitle: res.spreadsheetTitle || snapshot.settings.spreadsheetTitle,
          lastSyncedAt: res.syncedAt,
          updatedAt: new Date().toISOString(),
        };
        await saveSettingsDB(updatedSettings);
        saveStoredSheetConnection({
          spreadsheetId: updatedSettings.spreadsheetId ?? null,
          spreadsheetTitle: updatedSettings.spreadsheetTitle ?? null,
          appsScriptUrl: updatedSettings.appsScriptUrl ?? null,
        });
        latestSyncRef.current.settings = updatedSettings;
        setSettings(updatedSettings);
        setHasPendingSync(false);
        if (!options?.silent) {
          const userCount = res.counts?.users ?? snapshot.users.length;
          const photoNote =
            uploadedMap.size > 0
              ? ` dan ${uploadedMap.size} foto disimpan ke Google Drive`
              : '';
          showToast(
            `Seluruh data (${userCount} pengguna, ${snapshot.locations.length} ruangan, ${syncedItems.length} aset${photoNote}) berhasil dikirim ke Google Spreadsheet!`
          );
        }
        return true;
      }

      if (token && targetSheetId) {
        const res = await writeDatabaseToSheet(token, targetSheetId, snapshot);
        const now = new Date().toISOString();
        const updatedSettings: AppSettings = {
          ...snapshot.settings,
          spreadsheetTitle: res.spreadsheetTitle,
          driveFolderId: res.driveFolderId,
          driveLogoFileId: res.driveLogoFileId ?? snapshot.settings.driveLogoFileId,
          lastSyncedAt: now,
          updatedAt: now,
        };
        const dedupedItems = dedupeById(res.updatedItems);
        await saveSettingsDB(updatedSettings);
        await saveItemsBatchDB(dedupedItems);
        latestSyncRef.current.settings = updatedSettings;
        latestSyncRef.current.items = dedupedItems;
        setSettings(updatedSettings);
        setItems(dedupedItems);
        setHasPendingSync(false);
        if (!options?.silent) {
          const photoNote =
            res.uploadedMediaCount > 0
              ? ` (+${res.uploadedMediaCount} media ke Google Drive)`
              : '';
          showToast(
            `Seluruh data (${res.userCount} pengguna, ${snapshot.locations.length} ruangan, ${dedupedItems.length} aset) berhasil dikirim ke Google Spreadsheet${photoNote}!`
          );
        }
        return true;
      }

      return false;
    },
    [showToast]
  );

  const handleSyncPendingPhotosToDrive = useCallback(async () => {
    const snap = latestSyncRef.current;
    const stats = getPhotoSyncStats(snap.items);
    if (stats.readyToSendCount === 0) {
      showToast('Semua foto aset sudah tersimpan di Google Drive.', 'info');
      return;
    }

    const scriptUrl = (snap.settings.appsScriptUrl ?? '').trim();
    const hasScript = isValidAppsScriptUrl(scriptUrl);
    let token = getAccessToken();

    if (!hasScript && !snap.settings.spreadsheetId) {
      showToast(
        'Hubungkan Link Google Spreadsheet atau URL Apps Script terlebih dahulu di menu Kelola Database.',
        'error'
      );
      return;
    }

    if (!hasScript && !token && snap.settings.spreadsheetId) {
      token = await requestGoogleWorkspaceToken();
    }

    setSyncingPhotos(true);
    try {
      let uploadedCount = 0;
      let needFullPushFallback = false;

      if (hasScript) {
        for (const item of stats.readyItems) {
          try {
            const res = await uploadAssetPhotoViaAppsScript(scriptUrl, {
              spreadsheetId: snap.settings.spreadsheetId,
              itemId: item.id,
              itemCode: item.code,
              photoDataUrl: item.photoDataUrl!,
              existingDriveFileId: item.drivePhotoFileId,
            });
            const updated: InventoryItem = {
              ...item,
              drivePhotoFileId: res.driveFileId,
              updatedAt: new Date().toISOString(),
            };
            await saveItemDB(updated);
            latestSyncRef.current.items = dedupeById(
              latestSyncRef.current.items.map((it) =>
                it.id === updated.id ? updated : it
              )
            );
            setItems(latestSyncRef.current.items);
            uploadedCount += 1;
          } catch {
            needFullPushFallback = true;
            break;
          }
        }

        if (needFullPushFallback) {
          await pushSnapshotToSpreadsheet({
            settings: snap.settings,
            locations: snap.locations,
            items: latestSyncRef.current.items,
            maintenanceLogs: snap.maintenanceLogs,
            activityLogs: snap.activityLogs,
            users: snap.users,
          });
          return;
        }
      } else if (token) {
        let folderId = snap.settings.driveFolderId ?? null;
        for (const item of stats.readyItems) {
          const uploaded = await uploadAssetPhotoViaOAuth(token, folderId, {
            id: item.id,
            code: item.code,
            photoDataUrl: item.photoDataUrl!,
            drivePhotoFileId: item.drivePhotoFileId,
          });
          folderId = uploaded.driveFolderId;
          const updated: InventoryItem = {
            ...item,
            drivePhotoFileId: uploaded.fileId,
            updatedAt: new Date().toISOString(),
          };
          await saveItemDB(updated);
          latestSyncRef.current.items = dedupeById(
            latestSyncRef.current.items.map((it) =>
              it.id === updated.id ? updated : it
            )
          );
          setItems(latestSyncRef.current.items);
          uploadedCount += 1;
        }
        if (folderId && folderId !== snap.settings.driveFolderId) {
          const nextSettings: AppSettings = {
            ...snap.settings,
            driveFolderId: folderId,
            updatedAt: new Date().toISOString(),
          };
          await saveSettingsDB(nextSettings);
          latestSyncRef.current.settings = nextSettings;
          setSettings(nextSettings);
        }
      }

      if (uploadedCount > 0) {
        showToast(
          `${uploadedCount} foto aset berhasil diunggah ke Google Drive (folder Foto_Aset)!`
        );
      } else {
        showToast('Tidak ada foto baru yang diunggah ke Google Drive.', 'info');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengirim foto ke Google Drive.',
        'error'
      );
    } finally {
      setSyncingPhotos(false);
    }
  }, [pushSnapshotToSpreadsheet, showToast]);

  const triggerImmediatePush = useCallback(async () => {
    const checkCanWrite = (snap: typeof latestSyncRef.current) => {
      const hasScript = isValidAppsScriptUrl(snap.settings.appsScriptUrl || '');
      return hasScript || (Boolean(snap.settings.spreadsheetId) && Boolean(getAccessToken()));
    };

    if (!checkCanWrite(latestSyncRef.current)) {
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }

    if (pushBusyRef.current) {
      pushQueuedRef.current = true;
      return;
    }

    pushBusyRef.current = true;
    setSyncingSheets('push');
    try {
      do {
        pushQueuedRef.current = false;
        const snap = latestSyncRef.current;
        if (!checkCanWrite(snap)) break;
        await pushSnapshotToSpreadsheet(
          {
            settings: snap.settings,
            locations: snap.locations,
            items: snap.items,
            maintenanceLogs: snap.maintenanceLogs,
            activityLogs: snap.activityLogs,
            users: snap.users,
          },
          { silent: true }
        );
      } while (pushQueuedRef.current);
    } catch (err) {
      showToast(
        err instanceof Error
          ? `Gagal mengirim perubahan ke database: ${err.message}`
          : 'Gagal mengirim perubahan ke database.',
        'error'
      );
    } finally {
      pushBusyRef.current = false;
      setSyncingSheets((prev) => (prev === 'push' ? null : prev));
    }
  }, [pushSnapshotToSpreadsheet, showToast]);

  // Automatic background sync safety net on configurable interval when offline changes queue up
  useEffect(() => {
    const hasScript = isValidAppsScriptUrl(settings.appsScriptUrl || '');
    const hasToken = Boolean(getAccessToken());
    if (!isAuthenticatedActive || autoSyncMinutes <= 0 || (!settings.spreadsheetId && !hasScript)) return;
    if (!hasScript && !hasToken) return;

    const intervalMs = autoSyncMinutes * 60 * 1000;
    const timer = window.setInterval(async () => {
      if (autoSyncBusyRef.current || pushBusyRef.current) return;
      const snap = latestSyncRef.current;
      const snapHasScript = isValidAppsScriptUrl(snap.settings.appsScriptUrl || '');
      if (!snap.hasPendingSync || (!snap.settings.spreadsheetId && !snapHasScript)) return;
      const canWrite = snapHasScript || Boolean(getAccessToken());
      if (!canWrite) return;

      autoSyncBusyRef.current = true;
      try {
        await pushSnapshotToSpreadsheet(
          {
            settings: snap.settings,
            locations: snap.locations,
            items: snap.items,
            maintenanceLogs: snap.maintenanceLogs,
            activityLogs: snap.activityLogs,
            users: snap.users,
          },
          { silent: true }
        );
      } catch {
        // Silent retry next cycle
      } finally {
        autoSyncBusyRef.current = false;
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    isAuthenticatedActive,
    settings.spreadsheetId,
    settings.appsScriptUrl,
    autoSyncMinutes,
    pushSnapshotToSpreadsheet,
  ]);

  const markDirtyOrPush = useCallback(
    (targetSettings?: AppSettings) => {
      if (targetSettings) {
        latestSyncRef.current.settings = targetSettings;
      }
      const s = targetSettings ?? latestSyncRef.current.settings;
      if (s.spreadsheetId || isValidAppsScriptUrl(s.appsScriptUrl || '')) {
        void triggerImmediatePush();
      }
    },
    [triggerImmediatePush]
  );

  const recordActivity = useCallback(
    (
      entry: {
        category: ActivityCategory;
        action: string;
        targetType?: string;
        targetId?: string;
        targetName?: string;
        details: string;
      },
      options?: {
        actor?: { uid: string; displayName: string; role: UserRole };
        skipDirty?: boolean;
      }
    ) => {
      const actor = options?.actor ?? userProfile;
      if (!actor) return;
      const logEntry: ActivityLog = {
        id: generateId('act'),
        timestamp: new Date().toISOString(),
        userId: actor.uid,
        userName: actor.displayName || 'Pengguna',
        userRole: actor.role,
        category: entry.category,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        targetName: entry.targetName,
        details: entry.details,
      };
      const nextLogs = [
        logEntry,
        ...latestSyncRef.current.activityLogs.filter((a) => a.id !== logEntry.id),
      ].slice(0, 2500);
      latestSyncRef.current.activityLogs = nextLogs;
      setActivityLogs(nextLogs);
      saveActivityLogDB(logEntry).catch(() => {});
      if (!options?.skipDirty) {
        const s = latestSyncRef.current.settings;
        if (s.spreadsheetId || isValidAppsScriptUrl(s.appsScriptUrl || '')) {
          void triggerImmediatePush();
        }
      }
    },
    [userProfile, triggerImmediatePush]
  );

  const handleNavigate = (tab: TabView, targetRoomId?: string) => {
    if (!perms.allowedTabs.includes(tab)) {
      showToast('Anda tidak memiliki izin akses untuk membuka menu tersebut.', 'error');
      return;
    }
    setTopSettingsMenuOpen(false);
    setUserMenuOpen(false);
    if (['settings', 'signatures', 'backup', 'users', 'sheets'].includes(tab)) {
      setSettingsMenuOpen(true);
    }
    if (targetRoomId !== undefined) {
      setRoomFilterId(targetRoomId);
    } else if (tab !== 'items') {
      setRoomFilterId('ALL');
      setConditionFilter('ALL');
      setMaintenanceFilter('ALL');
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ==================== AUTH & SPREADSHEET CONNECTION HANDLERS ====================

  const handleLoginSuccess = async (user: StoredUserRecord, upgradedHash?: string) => {
    let targetUser = user;
    if (upgradedHash) {
      targetUser = {
        ...user,
        passwordHash: upgradedHash,
        updatedAt: new Date().toISOString(),
      };
      await saveUserDB(targetUser);
      const nextUsers = dedupeUsersByUid(
        users.map((u) => (u.uid === targetUser.uid ? targetUser : u))
      );
      latestSyncRef.current.users = nextUsers;
      setUsers(nextUsers);
      try {
        await pushSnapshotToSpreadsheet(
          {
            settings: latestSyncRef.current.settings,
            locations: latestSyncRef.current.locations,
            items: latestSyncRef.current.items,
            maintenanceLogs: latestSyncRef.current.maintenanceLogs,
            activityLogs: latestSyncRef.current.activityLogs,
            users: nextUsers,
          },
          { silent: true }
        );
      } catch {
        markDirtyOrPush();
      }
    }
    setStoredSession(targetUser);
    setSessionUid(targetUser.uid);
    if (targetUser.status === 'active' && targetUser.role !== 'pending') {
      recordActivity(
        {
          category: 'auth',
          action: 'Masuk Aplikasi',
          targetType: 'Akun',
          targetId: targetUser.uid,
          targetName: targetUser.displayName,
          details: `${targetUser.displayName} (${targetUser.email}) masuk ke aplikasi.`,
        },
        { actor: targetUser, skipDirty: Boolean(upgradedHash) }
      );
      showToast(`Selamat datang kembali, ${targetUser.displayName}.`);
    }
  };

  const handleBootstrapAdmin = async (payload: {
    displayName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  }) => {
    const hasExistingAdmin = users.some((u) => u.role === 'admin' && u.status === 'active');
    if (hasExistingAdmin) {
      throw new Error('Admin utama sudah terdaftar. Silakan masuk atau minta Admin menambahkan akun.');
    }
    const adminRecord = await createUserRecord({
      displayName: payload.displayName,
      email: payload.email,
      password: payload.password,
      phoneNumber: payload.phoneNumber,
      role: 'admin',
      status: 'active',
    });
    await saveUserDB(adminRecord);
    const nextUsers = dedupeUsersByUid([adminRecord, ...users]);
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    setStoredSession(adminRecord);
    setSessionUid(adminRecord.uid);
    recordActivity(
      {
        category: 'auth',
        action: 'Buat Admin Utama',
        targetType: 'Akun',
        targetId: adminRecord.uid,
        targetName: adminRecord.displayName,
        details: `Akun Admin utama ${adminRecord.displayName} (${adminRecord.email}) dibuat.`,
      },
      { actor: adminRecord, skipDirty: true }
    );
    const hasSheetConfig = Boolean(
      latestSyncRef.current.settings.spreadsheetId ||
        isValidAppsScriptUrl(latestSyncRef.current.settings.appsScriptUrl || '')
    );
    let syncWarning: string | null = null;
    setSyncingSheets('push');
    try {
      const synced = await pushSnapshotToSpreadsheet(
        {
          settings: latestSyncRef.current.settings,
          locations: latestSyncRef.current.locations,
          items: latestSyncRef.current.items,
          maintenanceLogs: latestSyncRef.current.maintenanceLogs,
          activityLogs: latestSyncRef.current.activityLogs,
          users: nextUsers,
        },
        { silent: true }
      );
      if (!synced && hasSheetConfig) {
        syncWarning =
          'URL Apps Script Web App belum diisi sehingga akun Admin belum masuk ke tab Pengguna Google Sheets.';
      }
    } catch (err) {
      syncWarning =
        err instanceof Error
          ? err.message
          : 'Gagal mengirim akun Admin ke Google Sheets.';
    } finally {
      setSyncingSheets(null);
    }
    if (syncWarning) {
      showToast(
        `Akun Admin "${adminRecord.displayName}" dibuat di aplikasi, tetapi belum masuk ke Spreadsheet: ${syncWarning}`,
        'error'
      );
    } else {
      showToast(`Akun Admin "${adminRecord.displayName}" berhasil dibuat.`);
    }
  };

  const handleRegisterUser = async (payload: {
    displayName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  }): Promise<{ user: StoredUserRecord; syncError?: string }> => {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (users.some((u) => u.email.trim().toLowerCase() === cleanEmail)) {
      throw new Error('Alamat email tersebut sudah terdaftar di sistem.');
    }
    const newUser = await createUserRecord({
      displayName: payload.displayName,
      email: cleanEmail,
      password: payload.password,
      phoneNumber: payload.phoneNumber,
      role: 'pending',
      status: 'pending',
    });
    await saveUserDB(newUser);
    const nextUsers = dedupeUsersByUid([...users, newUser]);
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    setStoredSession(newUser);
    setSessionUid(newUser.uid);
    recordActivity(
      {
        category: 'auth',
        action: 'Daftar Akun Baru',
        targetType: 'Akun',
        targetId: newUser.uid,
        targetName: newUser.displayName,
        details: `Pendaftaran akun baru ${newUser.displayName} (${newUser.email}) menunggu aktivasi.`,
      },
      { actor: newUser, skipDirty: true }
    );

    const hasSheetConfig = Boolean(
      latestSyncRef.current.settings.spreadsheetId ||
        isValidAppsScriptUrl(latestSyncRef.current.settings.appsScriptUrl || '')
    );
    let syncError: string | undefined;
    setSyncingSheets('push');
    try {
      const synced = await pushSnapshotToSpreadsheet(
        {
          settings: latestSyncRef.current.settings,
          locations: latestSyncRef.current.locations,
          items: latestSyncRef.current.items,
          maintenanceLogs: latestSyncRef.current.maintenanceLogs,
          activityLogs: latestSyncRef.current.activityLogs,
          users: nextUsers,
        },
        { silent: true }
      );
      if (!synced && hasSheetConfig) {
        syncError =
          'URL Apps Script Web App belum aktif di Spreadsheet ini sehingga pendaftaran baru tersimpan di perangkat ini saja.';
      }
    } catch (err) {
      syncError =
        err instanceof Error
          ? err.message
          : 'Gagal mengirim pendaftaran pengguna ke Google Spreadsheet.';
    } finally {
      setSyncingSheets(null);
    }
    return { user: newUser, syncError };
  };

  const handleConnectSpreadsheetFromAuth = async (payload: {
    spreadsheetId: string | null;
    appsScriptUrl: string | null;
  }): Promise<{ userCount: number }> => {
    let pulledLocations = locations;
    let pulledItems = items;
    let pulledLogs = maintenanceLogs;
    let pulledActivities: ActivityLog[] = [];
    let hasPulledActivitiesTab = false;
    let pulledUsers = users;
    let pulledSettingsPatch: Partial<AppSettings> = {};
    let resolvedId = payload.spreadsheetId;
    let resolvedTitle = settings.spreadsheetTitle;

    if (payload.appsScriptUrl && isValidAppsScriptUrl(payload.appsScriptUrl)) {
      const pulled = await pullDatabaseViaAppsScript(
        payload.appsScriptUrl,
        items,
        resolvedId,
        { includePhotos: true }
      );
      resolvedId = pulled.spreadsheetId || resolvedId;
      resolvedTitle = pulled.spreadsheetTitle || resolvedTitle;
      pulledLocations = dedupeById(pulled.locations);
      pulledItems = dedupeById(pulled.items);
      pulledLogs = dedupeById(pulled.maintenanceLogs);
      pulledActivities = pulled.activityLogs;
      hasPulledActivitiesTab = pulled.hasActivitiesTab;
      pulledUsers = dedupeUsersByUid(pulled.users);
      pulledSettingsPatch = pulled.settingsPatch;
    } else if (resolvedId) {
      const token = getAccessToken();
      if (token) {
        const pulled = await readDatabaseFromSheet(
          token,
          resolvedId,
          items,
          settings.customLogo
        );
        resolvedTitle = pulled.spreadsheetTitle;
        pulledLocations = dedupeById(pulled.locations);
        pulledItems = dedupeById(pulled.items);
        pulledLogs = dedupeById(pulled.maintenanceLogs);
        pulledActivities = pulled.activityLogs;
        hasPulledActivitiesTab = pulled.hasActivitiesTab;
        pulledUsers = dedupeUsersByUid(pulled.users);
        pulledSettingsPatch = pulled.settingsPatch;
      } else {
        const pulled = await readPublicSpreadsheetById(resolvedId, items);
        resolvedTitle = resolvedTitle || `Spreadsheet (${resolvedId.slice(0, 10)}...)`;
        pulledLocations = dedupeById(pulled.locations);
        pulledItems = dedupeById(pulled.items);
        pulledLogs = dedupeById(pulled.maintenanceLogs);
        pulledActivities = pulled.activityLogs;
        hasPulledActivitiesTab = pulled.hasActivitiesTab;
        pulledUsers = dedupeUsersByUid(pulled.users);
        pulledSettingsPatch = pulled.settingsPatch;
      }
    }

    const pulledEmails = new Set(pulledUsers.map((u) => u.email.trim().toLowerCase()));
    const pulledUids = new Set(pulledUsers.map((u) => u.uid));
    const localOnlyUsers = users.filter(
      (u) => !pulledUids.has(u.uid) && !pulledEmails.has(u.email.trim().toLowerCase())
    );
    const hasUnsyncedUsers = localOnlyUsers.length > 0;
    const finalUsers = dedupeUsersByUid([...pulledUsers, ...localOnlyUsers]);
    const actMerge = mergeActivityLogsList(
      activityLogs,
      pulledActivities,
      hasPulledActivitiesTab
    );

    const merged = mergePulledSettings(settings, pulledSettingsPatch);
    const nextSettings = syncCountersWithData(
      {
        ...merged,
        spreadsheetId: resolvedId,
        spreadsheetTitle: resolvedTitle || null,
        appsScriptUrl: payload.appsScriptUrl || merged.appsScriptUrl || null,
        lastSyncedAt: hasUnsyncedUsers
          ? merged.lastSyncedAt ?? null
          : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      pulledLocations,
      pulledItems
    );

    const backupPayload: FullBackupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: nextSettings,
      locations: pulledLocations,
      items: pulledItems,
      maintenanceLogs: pulledLogs,
      activityLogs: actMerge.logs,
      users: finalUsers,
    };

    await restoreFullBackupDB(backupPayload);
    saveStoredSheetConnection({
      spreadsheetId: nextSettings.spreadsheetId ?? null,
      spreadsheetTitle: nextSettings.spreadsheetTitle ?? null,
      appsScriptUrl: nextSettings.appsScriptUrl ?? null,
    });

    latestSyncRef.current = {
      settings: nextSettings,
      locations: pulledLocations,
      items: pulledItems,
      maintenanceLogs: pulledLogs,
      activityLogs: actMerge.logs,
      users: finalUsers,
      hasPendingSync: hasUnsyncedUsers || actMerge.hasUnsyncedLocal,
    };
    setSettings(nextSettings);
    setLocations(pulledLocations);
    setItems(pulledItems);
    setMaintenanceLogs(pulledLogs);
    setActivityLogs(actMerge.logs);
    setUsers(finalUsers);
    setHasPendingSync(hasUnsyncedUsers || actMerge.hasUnsyncedLocal);

    if (hasUnsyncedUsers && isValidAppsScriptUrl(nextSettings.appsScriptUrl || '')) {
      try {
        await pushSnapshotToSpreadsheet(
          {
            settings: nextSettings,
            locations: pulledLocations,
            items: pulledItems,
            maintenanceLogs: pulledLogs,
            activityLogs: actMerge.logs,
            users: finalUsers,
          },
          { silent: true }
        );
      } catch {
        // Keep hasPendingSync = true
      }
    }

    return { userCount: finalUsers.length };
  };

  const handleDisconnectSpreadsheetFromAuth = async (): Promise<void> => {
    const nextSettings: AppSettings = {
      ...settings,
      spreadsheetId: null,
      spreadsheetTitle: null,
      appsScriptUrl: null,
      driveFolderId: null,
      lastSyncedAt: null,
      updatedAt: new Date().toISOString(),
    };
    await saveSettingsDB(nextSettings);
    saveStoredSheetConnection({
      spreadsheetId: null,
      spreadsheetTitle: null,
      appsScriptUrl: null,
    });
    setSettings(nextSettings);
    setHasPendingSync(false);
  };

  const handleRefreshUsersFromSheet = async (): Promise<StoredUserRecord[]> => {
    if (settings.appsScriptUrl && isValidAppsScriptUrl(settings.appsScriptUrl)) {
      const pulled = await pullDatabaseViaAppsScript(
        settings.appsScriptUrl,
        items,
        settings.spreadsheetId
      );
      const deduped = dedupeUsersByUid(pulled.users);
      if (deduped.length > 0) {
        await saveUsersBatchDB(deduped, true);
        setUsers(deduped);
      }
      return deduped;
    }

    if (settings.spreadsheetId) {
      const token = getAccessToken();
      if (token) {
        const pulled = await readDatabaseFromSheet(
          token,
          settings.spreadsheetId,
          items,
          settings.customLogo
        );
        const deduped = dedupeUsersByUid(pulled.users);
        if (deduped.length > 0) {
          await saveUsersBatchDB(deduped, true);
          setUsers(deduped);
        }
        return deduped;
      }
      const pubUsers = await readPublicUsersFromSpreadsheet(settings.spreadsheetId);
      const deduped = dedupeUsersByUid(pubUsers);
      if (deduped.length > 0) {
        await saveUsersBatchDB(deduped, true);
        setUsers(deduped);
      }
      return deduped;
    }

    return users;
  };

  const handleLogout = () => {
    setConfirmLogoutOpen(false);
    setConfirmExitAppOpen(false);
    if (userProfile) {
      recordActivity(
        {
          category: 'auth',
          action: 'Keluar Aplikasi',
          targetType: 'Akun',
          targetId: userProfile.uid,
          targetName: userProfile.displayName,
          details: `${userProfile.displayName} (${userProfile.email}) keluar dari sesi aplikasi.`,
        },
        { actor: userProfile }
      );
    }
    clearStoredSession();
    clearWorkspaceAccessToken();
    setSessionUid(null);
    setUserMenuOpen(false);
    try {
      window.localStorage.removeItem(NAV_STATE_KEY);
      window.history.replaceState(window.history.state, '', '#home');
    } catch {
      // Ignore storage error
    }
    setActiveTab('home');
    setRoomFilterId('ALL');
    setConditionFilter('ALL');
    setMaintenanceFilter('ALL');
    setGlobalSearchQuery('');
    showToast('Anda telah keluar dari akun.');
  };

  const handleRequestLogout = () => {
    setUserMenuOpen(false);
    setTopSettingsMenuOpen(false);
    setMobileMenuOpen(false);
    if (isMobileDeviceOrApp()) {
      setConfirmLogoutOpen(true);
      return;
    }
    handleLogout();
  };

  const handleCancelExitApp = useCallback(() => {
    setConfirmExitAppOpen(false);
    confirmExitAppOpenRef.current = false;
    allowBrowserExitRef.current = false;
    if (exitGuardTimeoutRef.current !== null) {
      window.clearTimeout(exitGuardTimeoutRef.current);
      exitGuardTimeoutRef.current = null;
    }
    armExitGuard(false);
  }, [armExitGuard]);

  const handleConfirmExitApp = useCallback(() => {
    const w = window as unknown as {
      Capacitor?: { Plugins?: { App?: { exitApp?: () => void } } };
    };
    const nav = navigator as unknown as {
      app?: { exitApp?: () => void };
    };

    if (Capacitor.isNativePlatform()) {
      setConfirmExitAppOpen(false);
      confirmExitAppOpenRef.current = false;
      CapacitorApp.exitApp().catch(() => {
        w.Capacitor?.Plugins?.App?.exitApp?.();
      });
      return;
    }
    if (typeof w.Capacitor?.Plugins?.App?.exitApp === 'function') {
      setConfirmExitAppOpen(false);
      confirmExitAppOpenRef.current = false;
      w.Capacitor.Plugins.App.exitApp();
      return;
    }
    if (typeof nav.app?.exitApp === 'function') {
      setConfirmExitAppOpen(false);
      confirmExitAppOpenRef.current = false;
      nav.app.exitApp();
      return;
    }

    allowBrowserExitRef.current = true;
    exitGuardHasActivationRef.current = false;
    setConfirmExitAppOpen(false);
    confirmExitAppOpenRef.current = false;
    if (exitGuardTimeoutRef.current !== null) {
      window.clearTimeout(exitGuardTimeoutRef.current);
      exitGuardTimeoutRef.current = null;
    }
    try {
      if (window.history.state?.mast3rExitGuard) {
        window.history.back();
      }
      window.close();
    } catch {
      // Ignore navigation/close restrictions
    }
    window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        showToast(
          'Tekan tombol Kembali perangkat Anda sekali lagi untuk menutup aplikasi.',
          'info'
        );
      }
    }, 300);
    exitGuardTimeoutRef.current = window.setTimeout(() => {
      allowBrowserExitRef.current = false;
    }, 6000);
  }, [showToast]);

  // ==================== USER MANAGEMENT HANDLERS ====================

  const syncUpdatedUsersToSheet = async (
    nextUsers: StoredUserRecord[]
  ): Promise<{ syncedToSheet: boolean; syncError?: string }> => {
    const snap = latestSyncRef.current;
    const hasScript = isValidAppsScriptUrl(snap.settings.appsScriptUrl || '');
    const hasTarget = Boolean(snap.settings.spreadsheetId) || hasScript;
    if (!hasTarget) {
      return { syncedToSheet: false };
    }
    setSyncingSheets('push');
    try {
      const synced = await pushSnapshotToSpreadsheet(
        {
          settings: snap.settings,
          locations: snap.locations,
          items: snap.items,
          maintenanceLogs: snap.maintenanceLogs,
          activityLogs: snap.activityLogs,
          users: nextUsers,
        },
        { silent: true }
      );
      if (!synced) {
        return {
          syncedToSheet: false,
          syncError:
            'Data akun tersimpan di perangkat, namun belum bisa dikirim otomatis ke tab Pengguna karena URL Apps Script Web App belum diisi atau izin Google Sheets belum aktif.',
        };
      }
      return { syncedToSheet: true };
    } catch (err) {
      return {
        syncedToSheet: false,
        syncError:
          err instanceof Error
            ? err.message
            : 'Gagal mengirim data pengguna ke Google Spreadsheet.',
      };
    } finally {
      setSyncingSheets(null);
    }
  };

  const handleCreateUser = async (payload: {
    displayName: string;
    email: string;
    password: string;
    phoneNumber?: string;
    role: AssignedRole;
  }): Promise<{ syncedToSheet: boolean; syncError?: string }> => {
    const cleanEmail = payload.email.trim().toLowerCase();
    if (users.some((u) => u.email.trim().toLowerCase() === cleanEmail)) {
      throw new Error(`Email ${cleanEmail} sudah terdaftar.`);
    }
    const newUser = await createUserRecord({
      displayName: payload.displayName,
      email: cleanEmail,
      password: payload.password,
      phoneNumber: payload.phoneNumber,
      role: payload.role,
      status: 'active',
    });
    await saveUserDB(newUser);
    const nextUsers = dedupeUsersByUid([...users, newUser]);
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    recordActivity(
      {
        category: 'user',
        action: 'Tambah Pengguna Baru',
        targetType: 'Akun',
        targetId: newUser.uid,
        targetName: newUser.displayName,
        details: `Membuat akun ${newUser.displayName} (${newUser.email}) dengan role ${ROLE_META[newUser.role].label}.`,
      },
      { skipDirty: true }
    );
    return await syncUpdatedUsersToSheet(nextUsers);
  };

  const handleUpdateUser = async (
    uid: string,
    updates: {
      displayName?: string;
      email?: string;
      phoneNumber?: string;
      role: UserRole;
      status: UserStatus;
    }
  ): Promise<{ syncedToSheet: boolean; syncError?: string }> => {
    if (!perms.canManageUsers) {
      throw new Error('Hanya Admin yang dapat mengubah data akun pengguna.');
    }
    const target = users.find((u) => u.uid === uid);
    if (!target) throw new Error('Data pengguna tidak ditemukan.');

    const nextDisplayName =
      updates.displayName !== undefined ? updates.displayName.trim() : target.displayName;
    if (!nextDisplayName) {
      throw new Error('Nama lengkap pengguna tidak boleh kosong.');
    }
    const nextEmail =
      updates.email !== undefined ? updates.email.trim().toLowerCase() : target.email;
    if (!nextEmail || !nextEmail.includes('@')) {
      throw new Error('Alamat email tidak valid.');
    }
    if (
      users.some(
        (u) => u.uid !== uid && u.email.trim().toLowerCase() === nextEmail
      )
    ) {
      throw new Error(`Email ${nextEmail} sudah digunakan oleh pengguna lain.`);
    }
    const nextPhoneNumber =
      updates.phoneNumber !== undefined ? updates.phoneNumber.trim() : target.phoneNumber;

    const updatedUser: StoredUserRecord = {
      ...target,
      displayName: nextDisplayName,
      email: nextEmail,
      phoneNumber: nextPhoneNumber,
      whatsappNumber: nextPhoneNumber,
      role: updates.role,
      status: updates.status,
      updatedAt: new Date().toISOString(),
    };
    await saveUserDB(updatedUser);
    if (uid === userProfile?.uid) {
      setStoredSession(updatedUser);
    }
    const nextUsers = dedupeUsersByUid(
      users.map((u) => (u.uid === uid ? updatedUser : u))
    );
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    recordActivity(
      {
        category: 'user',
        action: 'Perbarui Data Pengguna',
        targetType: 'Akun',
        targetId: updatedUser.uid,
        targetName: updatedUser.displayName,
        details: `Memperbarui pengguna ${updatedUser.displayName} (${ROLE_META[updatedUser.role].label}, status: ${updatedUser.status}).`,
      },
      { skipDirty: true }
    );
    return await syncUpdatedUsersToSheet(nextUsers);
  };

  const handleUpdateOwnProfile = async (updates: {
    displayName: string;
    email: string;
    phoneNumber?: string;
  }) => {
    if (!userProfile) throw new Error('Sesi pengguna tidak ditemukan.');
    const nextDisplayName = updates.displayName.trim();
    const nextEmail = updates.email.trim().toLowerCase();
    if (!nextDisplayName) {
      throw new Error('Nama lengkap tidak boleh kosong.');
    }
    if (!nextEmail || !nextEmail.includes('@')) {
      throw new Error('Alamat email tidak valid.');
    }
    if (
      users.some(
        (u) => u.uid !== userProfile.uid && u.email.trim().toLowerCase() === nextEmail
      )
    ) {
      throw new Error(`Email ${nextEmail} sudah digunakan oleh pengguna lain.`);
    }
    const nextPhoneNumber =
      updates.phoneNumber !== undefined
        ? updates.phoneNumber.trim()
        : userProfile.phoneNumber || userProfile.whatsappNumber || '';

    const updatedUser: StoredUserRecord = {
      ...userProfile,
      displayName: nextDisplayName,
      email: nextEmail,
      phoneNumber: nextPhoneNumber,
      whatsappNumber: nextPhoneNumber,
      updatedAt: new Date().toISOString(),
    };
    await saveUserDB(updatedUser);
    setStoredSession(updatedUser);
    const nextUsers = dedupeUsersByUid(
      users.map((u) => (u.uid === userProfile.uid ? updatedUser : u))
    );
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    recordActivity(
      {
        category: 'user',
        action: 'Ubah Profil Sendiri',
        targetType: 'Akun',
        targetId: updatedUser.uid,
        targetName: updatedUser.displayName,
        details: `Memperbarui profil akun pribadi (${updatedUser.displayName}, ${updatedUser.email}).`,
      },
      { skipDirty: true }
    );
    const syncRes = await syncUpdatedUsersToSheet(nextUsers);
    if (syncRes.syncError) {
      showToast(`Profil disimpan lokal, namun gagal kirim ke Sheets: ${syncRes.syncError}`, 'error');
    } else {
      showToast('Profil Anda berhasil diperbarui.');
    }
  };

  const handleResetUserPassword = async (
    uid: string,
    newPassword: string
  ): Promise<{ syncedToSheet: boolean; syncError?: string }> => {
    if (uid !== userProfile?.uid && !perms.canResetOtherUsersPassword) {
      throw new Error('Hanya Admin dan WKS yang dapat mereset password pengguna lain.');
    }
    const target = users.find((u) => u.uid === uid);
    if (!target) throw new Error('Data pengguna tidak ditemukan.');
    if (newPassword.trim().length < 6) {
      throw new Error('Kata sandi baru minimal 6 karakter.');
    }

    const newHash = await hashPassword(newPassword);
    const updatedUser: StoredUserRecord = {
      ...target,
      passwordHash: newHash,
      updatedAt: new Date().toISOString(),
    };
    await saveUserDB(updatedUser);
    const nextUsers = dedupeUsersByUid(
      users.map((u) => (u.uid === uid ? updatedUser : u))
    );
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    recordActivity(
      {
        category: 'user',
        action: 'Reset Password Pengguna',
        targetType: 'Akun',
        targetId: target.uid,
        targetName: target.displayName,
        details: `Mereset kata sandi untuk akun ${target.displayName} (${target.email}).`,
      },
      { skipDirty: true }
    );
    return await syncUpdatedUsersToSheet(nextUsers);
  };

  const handleDeleteUser = async (uid: string) => {
    if (!perms.canManageUsers) {
      throw new Error('Hanya Admin yang dapat menghapus akun pengguna.');
    }
    if (uid === userProfile?.uid) {
      throw new Error('Anda tidak dapat menghapus akun Anda sendiri.');
    }
    const target = users.find((u) => u.uid === uid);
    await deleteUserDB(uid);
    const nextUsers = users.filter((u) => u.uid !== uid);
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    recordActivity(
      {
        category: 'user',
        action: 'Hapus Akun Pengguna',
        targetType: 'Akun',
        targetId: uid,
        targetName: target?.displayName || uid,
        details: `Menghapus akun pengguna ${target ? `${target.displayName} (${target.email})` : uid}.`,
      },
      { skipDirty: true }
    );

    const res = await syncUpdatedUsersToSheet(nextUsers);
    if (res.syncError) {
      showToast(res.syncError, 'error');
    }
  };

  const handleChangeOwnPassword = async (
    currentPassword: string,
    newPassword: string
  ) => {
    if (!userProfile) throw new Error('Sesi pengguna tidak ditemukan.');
    const { valid } = await verifyPassword(currentPassword, userProfile.passwordHash);
    if (!valid) {
      throw new Error('Kata sandi saat ini tidak sesuai.');
    }
    if (newPassword.trim().length < 6) {
      throw new Error('Kata sandi baru minimal 6 karakter.');
    }
    const newHash = await hashPassword(newPassword);
    const updatedUser: StoredUserRecord = {
      ...userProfile,
      passwordHash: newHash,
      updatedAt: new Date().toISOString(),
    };
    await saveUserDB(updatedUser);
    const nextUsers = dedupeUsersByUid(
      users.map((u) => (u.uid === userProfile.uid ? updatedUser : u))
    );
    latestSyncRef.current.users = nextUsers;
    setUsers(nextUsers);
    recordActivity(
      {
        category: 'user',
        action: 'Ubah Password Sendiri',
        targetType: 'Akun',
        targetId: userProfile.uid,
        targetName: userProfile.displayName,
        details: `${userProfile.displayName} mengubah kata sandi pribadinya.`,
      },
      { skipDirty: true }
    );
    const syncRes = await syncUpdatedUsersToSheet(nextUsers);
    if (syncRes.syncError) {
      showToast(`Password diubah di perangkat, namun gagal kirim ke Sheets: ${syncRes.syncError}`, 'error');
    }
  };

  const handleSyncUsersToSheet = async (): Promise<{ userCount: number }> => {
    const snap = latestSyncRef.current;
    const hasScript = isValidAppsScriptUrl(snap.settings.appsScriptUrl || '');
    if (!snap.settings.spreadsheetId && !hasScript) {
      throw new Error('Link Google Spreadsheet atau URL Apps Script belum dihubungkan.');
    }
    if (!hasScript && !getAccessToken() && snap.settings.spreadsheetId) {
      await requestGoogleWorkspaceToken();
    }
    const pushed = await pushSnapshotToSpreadsheet(
      {
        settings: snap.settings,
        locations: snap.locations,
        items: snap.items,
        maintenanceLogs: snap.maintenanceLogs,
        activityLogs: snap.activityLogs,
        users: snap.users,
      },
      { silent: true }
    );
    if (!pushed) {
      throw new Error(
        'Untuk menulis ke Spreadsheet, isi URL Google Apps Script Web App atau hubungkan izin Google Sheets di menu Kelola Database.'
      );
    }
    recordActivity(
      {
        category: 'sync',
        action: 'Sinkron Tab Pengguna ke Sheets',
        targetType: 'Pengguna',
        details: `Mengirim ${snap.users.length} akun pengguna ke tab Pengguna Google Sheets.`,
      },
      { skipDirty: true }
    );
    return { userCount: snap.users.length };
  };

  // ==================== INVENTORY, ROOMS, SETTINGS & REPORTS ====================

  const handleSaveSettings = async (updated: AppSettings) => {
    await saveSettingsDB(updated);
    latestSyncRef.current.settings = updated;
    setSettings(updated);
    saveStoredSheetConnection({
      spreadsheetId: updated.spreadsheetId ?? null,
      spreadsheetTitle: updated.spreadsheetTitle ?? null,
      appsScriptUrl: updated.appsScriptUrl ?? null,
    });
    recordActivity(
      {
        category: 'settings',
        action: 'Simpan Pengaturan Aplikasi',
        targetType: 'Pengaturan',
        targetName: updated.schoolName,
        details: `Memperbarui pengaturan aplikasi & identitas sekolah (${updated.appName} — ${updated.schoolName}).`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(updated);
    showToast('Pengaturan aplikasi berhasil diperbarui.');
  };

  const persistItemCodeCounterIfHigher = async (nextCounter?: number) => {
    const base = latestSyncRef.current.settings;
    if (
      typeof nextCounter === 'number' &&
      nextCounter > (base.itemCodeCounter ?? 0)
    ) {
      const updatedSettings: AppSettings = {
        ...base,
        itemCodeCounter: nextCounter,
        updatedAt: new Date().toISOString(),
      };
      await saveSettingsDB(updatedSettings);
      latestSyncRef.current.settings = updatedSettings;
      setSettings(updatedSettings);
    }
  };

  const persistRoomCodeCounterIfHigher = async (nextCounter?: number) => {
    const base = latestSyncRef.current.settings;
    if (
      typeof nextCounter === 'number' &&
      nextCounter > (base.roomCodeCounter ?? 0)
    ) {
      const updatedSettings: AppSettings = {
        ...base,
        roomCodeCounter: nextCounter,
        updatedAt: new Date().toISOString(),
      };
      await saveSettingsDB(updatedSettings);
      latestSyncRef.current.settings = updatedSettings;
      setSettings(updatedSettings);
    }
  };

  const handleSaveItem = async (item: InventoryItem, nextCounter?: number) => {
    if (!userProfile) return;
    const isNew = !items.some((i) => i.id === item.id);
    await saveItemDB(item);
    const nextList = dedupeById(
      items.some((i) => i.id === item.id)
        ? items.map((i) => (i.id === item.id ? item : i))
        : [item, ...items]
    );
    latestSyncRef.current.items = nextList;
    setItems(nextList);
    if (isNew) {
      setRecentItemIds((prev) => [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 50));
    }
    if (detailItem?.id === item.id) {
      setDetailItem(item);
    }
    await persistItemCodeCounterIfHigher(nextCounter);
    recordActivity(
      {
        category: 'item',
        action: isNew ? 'Tambah Aset Baru' : 'Ubah Data Aset',
        targetType: 'Aset',
        targetId: item.id,
        targetName: `${item.name} (${item.code})`,
        details: `${isNew ? 'Menambahkan' : 'Memperbarui'} aset "${item.name}" kode ${item.code} (${item.quantity} ${item.unit}, kondisi: ${item.condition}).`,
      },
      { skipDirty: true }
    );
    if (item.photoDataUrl && item.photoDataUrl.startsWith('data:image/') && !item.drivePhotoFileId) {
      await syncSingleAssetPhotoToDrive(item, { silent: true });
    }
    markDirtyOrPush();
    showToast(`Aset "${item.name}" berhasil disimpan.`);
  };

  const handleFastRoomSaveItem = async (
    item: InventoryItem,
    nextCounter: number
  ) => {
    if (!userProfile || !perms.canWriteAssets) return;
    await saveItemDB(item);
    const nextList = dedupeById([item, ...latestSyncRef.current.items]);
    latestSyncRef.current.items = nextList;
    setItems(nextList);
    setRecentItemIds((prev) => [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 50));
    await persistItemCodeCounterIfHigher(nextCounter);
    recordActivity(
      {
        category: 'item',
        action: 'Input Cepat Aset Ruangan',
        targetType: 'Aset',
        targetId: item.id,
        targetName: `${item.name} (${item.code})`,
        details: `Input cepat aset "${item.name}" kode ${item.code} (${item.quantity} ${item.unit}) di ${locationMap.get(item.locationId)?.name ?? 'Tanpa Ruangan'}.`,
      },
      { skipDirty: true }
    );
    if (item.photoDataUrl && item.photoDataUrl.startsWith('data:image/') && !item.drivePhotoFileId) {
      await syncSingleAssetPhotoToDrive(item, { silent: true });
    }
    markDirtyOrPush();
  };

  const handleBulkUpdateItems = async (
    itemIds: string[],
    updates: {
      locationId?: string;
      category?: string;
      foundationCode?: string;
      condition?: InventoryItem['condition'];
      brandModel?: string;
      unitPrice?: number;
      isLegacyAsset?: boolean;
      maintenanceIntervalDays?: number;
      lastMaintenanceDate?: string | null;
      nextMaintenanceDate?: string | null;
    }
  ) => {
    if (!userProfile || !perms.canWriteAssets || itemIds.length === 0) return;
    const idSet = new Set(itemIds);
    const nowIso = new Date().toISOString();
    const updatedList: InventoryItem[] = [];

    const nextItems = dedupeById(
      items.map((item) => {
        if (!idSet.has(item.id)) return item;
        const nextItem: InventoryItem = {
          ...item,
          locationId:
            updates.locationId !== undefined ? updates.locationId : item.locationId,
          category:
            updates.category !== undefined ? updates.category : item.category,
          foundationCode:
            updates.foundationCode !== undefined
              ? updates.foundationCode
              : item.foundationCode,
          condition:
            updates.condition !== undefined ? updates.condition : item.condition,
          brandModel:
            updates.brandModel !== undefined ? updates.brandModel : item.brandModel,
          unitPrice:
            updates.unitPrice !== undefined ? updates.unitPrice : item.unitPrice,
          isLegacyAsset:
            updates.isLegacyAsset !== undefined ? updates.isLegacyAsset : item.isLegacyAsset,
          maintenanceIntervalDays:
            updates.maintenanceIntervalDays !== undefined
              ? updates.maintenanceIntervalDays
              : item.maintenanceIntervalDays,
          lastMaintenanceDate:
            updates.lastMaintenanceDate !== undefined
              ? updates.lastMaintenanceDate
              : item.lastMaintenanceDate,
          nextMaintenanceDate:
            updates.nextMaintenanceDate !== undefined
              ? updates.nextMaintenanceDate
              : item.nextMaintenanceDate,
          updatedAt: nowIso,
        };
        updatedList.push(nextItem);
        return nextItem;
      })
    );

    if (updatedList.length === 0) return;

    await saveItemsBatchDB(updatedList);
    latestSyncRef.current.items = nextItems;
    setItems(nextItems);
    if (detailItem && idSet.has(detailItem.id)) {
      const updatedDetail = updatedList.find((u) => u.id === detailItem.id);
      if (updatedDetail) setDetailItem(updatedDetail);
    }

    if (updates.category) {
      const baseSettings = latestSyncRef.current.settings;
      const currentCats = baseSettings.itemCategories ?? [];
      if (
        !currentCats.some(
          (c) => c.toLowerCase() === updates.category!.toLowerCase()
        )
      ) {
        const nextSettings: AppSettings = {
          ...baseSettings,
          itemCategories: [...currentCats, updates.category],
          updatedAt: nowIso,
        };
        await saveSettingsDB(nextSettings);
        latestSyncRef.current.settings = nextSettings;
        setSettings(nextSettings);
      }
    }

    const changedParts: string[] = [];
    if (updates.locationId !== undefined) {
      const roomName = updates.locationId
        ? locationMap.get(updates.locationId)?.name ?? 'Lokasi baru'
        : 'Tanpa Ruangan';
      changedParts.push(`lokasi → ${roomName}`);
    }
    if (updates.category !== undefined) {
      changedParts.push(`kategori → ${updates.category}`);
    }
    if (updates.condition !== undefined) {
      changedParts.push(`kondisi → ${updates.condition}`);
    }
    if (updates.brandModel !== undefined) {
      changedParts.push(`merek → ${updates.brandModel || '(kosong)'}`);
    }
    if (updates.unitPrice !== undefined || updates.isLegacyAsset !== undefined) {
      changedParts.push(
        updates.isLegacyAsset
          ? 'harga → Aset Lama (Rp 0)'
          : `harga → ${formatRupiah(updates.unitPrice ?? 0)}`
      );
    }
    if (updates.maintenanceIntervalDays !== undefined) {
      changedParts.push(
        updates.maintenanceIntervalDays > 0
          ? `jadwal servis → Setiap ${updates.maintenanceIntervalDays} hari`
          : 'jadwal servis → Tanpa Jadwal'
      );
    }
    recordActivity(
      {
        category: 'item',
        action: 'Edit Massal Aset',
        targetType: 'Aset',
        targetName: `${updatedList.length} aset`,
        details: `Memperbarui ${updatedList.length} aset secara massal (${changedParts.join(', ')}).`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush();
    showToast(
      `${updatedList.length} aset berhasil diperbarui (${changedParts.join(', ')}).`
    );
  };

  const handleBulkDeleteItems = async (itemIds: string[]) => {
    if (!userProfile || !perms.canDeleteAssets || itemIds.length === 0) return;
    await deleteItemsBatchDB(itemIds);
    const idSet = new Set(itemIds);
    const remainingItems = items.filter((i) => !idSet.has(i.id));
    latestSyncRef.current.items = remainingItems;
    setItems(remainingItems);
    if (detailItem && idSet.has(detailItem.id)) {
      setDetailItem(null);
    }
    const nextSettings = recalculateCountersAfterDelete(
      latestSyncRef.current.settings,
      locations,
      remainingItems
    );
    if (nextSettings !== latestSyncRef.current.settings) {
      await saveSettingsDB(nextSettings);
      latestSyncRef.current.settings = nextSettings;
      setSettings(nextSettings);
    }
    recordActivity(
      {
        category: 'item',
        action: 'Hapus Massal Aset',
        targetType: 'Aset',
        targetName: `${itemIds.length} aset`,
        details: `Menghapus ${itemIds.length} aset secara massal dari database.`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(nextSettings);
    showToast(`${itemIds.length} aset berhasil dihapus.`);
  };

  const handlePrintMaintenanceCard = async (item: InventoryItem) => {
    try {
      const itemLogs = maintenanceLogs.filter((l) => l.itemId === item.id);
      const filename = await exportAssetMonitoringCardPDF(
        item,
        locationMap.get(item.locationId),
        itemLogs,
        settings
      );
      recordActivity({
        category: 'report',
        action: 'Cetak Kartu Monitoring Servis',
        targetType: 'Aset',
        targetId: item.id,
        targetName: `${item.name} (${item.code})`,
        details: `Mencetak kartu monitoring servis aset ${item.name} -> ${filename}.`,
      });
      showToast(`Kartu monitoring servis dibuat: ${filename}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal membuat kartu monitoring servis.',
        'error'
      );
    }
  };

  const handlePrintBulkMaintenanceCards = async (
    targetItems: InventoryItem[],
    scopeLabel?: string
  ) => {
    if (targetItems.length === 0) {
      showToast('Tidak ada aset yang dipilih untuk dicetak kartu servisnya.', 'error');
      return;
    }
    try {
      const filename = await exportBulkAssetMonitoringCardsPDF(
        targetItems,
        locationMap,
        maintenanceLogs,
        settings,
        scopeLabel
      );
      recordActivity({
        category: 'report',
        action: 'Cetak Massal Kartu Servis',
        targetType: 'Kartu Servis PDF',
        targetName: `${targetItems.length} aset`,
        details: `Mencetak ${targetItems.length} kartu monitoring servis aset (${scopeLabel || 'Massal'}) -> ${filename}.`,
      });
      showToast(
        `${targetItems.length} kartu servis aset berhasil dibuat dalam 1 PDF: ${filename}`
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Gagal membuat PDF kartu servis massal.',
        'error'
      );
    }
  };

  const handleUpdateItemPhoto = async (
    item: InventoryItem,
    photoDataUrl: string | null
  ) => {
    if (!userProfile) return;
    const updatedItem: InventoryItem = {
      ...item,
      photoDataUrl,
      drivePhotoFileId: null,
      updatedAt: new Date().toISOString(),
    };
    await saveItemDB(updatedItem);
    const nextList = dedupeById(
      latestSyncRef.current.items.map((i) =>
        i.id === updatedItem.id ? updatedItem : i
      )
    );
    latestSyncRef.current.items = nextList;
    setItems(nextList);
    if (detailItem?.id === updatedItem.id) {
      setDetailItem(updatedItem);
    }
    recordActivity(
      {
        category: 'item',
        action: photoDataUrl ? 'Unggah Foto Aset' : 'Hapus Foto Aset',
        targetType: 'Aset',
        targetId: item.id,
        targetName: `${item.name} (${item.code})`,
        details: photoDataUrl
          ? `Memperbarui foto dokumentasi aset "${item.name}".`
          : `Menghapus foto aset "${item.name}".`,
      },
      { skipDirty: true }
    );
    if (photoDataUrl && photoDataUrl.startsWith('data:image/')) {
      await syncSingleAssetPhotoToDrive(updatedItem, { silent: true });
    }
    markDirtyOrPush();
    showToast(photoDataUrl ? 'Foto aset berhasil disimpan.' : 'Foto aset dihapus.');
  };

  const handleAddRoomCategory = async (newCategory: string) => {
    if (!userProfile || !perms.canEditSettings) return;
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    const base = latestSyncRef.current.settings;
    const current = base.roomCategories ?? [];
    if (current.some((c) => c.toLowerCase() === trimmed.toLowerCase())) return;
    const updated: AppSettings = {
      ...base,
      roomCategories: [...current, trimmed],
      updatedAt: new Date().toISOString(),
    };
    await saveSettingsDB(updated);
    latestSyncRef.current.settings = updated;
    setSettings(updated);
    recordActivity(
      {
        category: 'settings',
        action: 'Tambah Kategori Ruangan',
        targetType: 'Kategori Ruangan',
        targetName: trimmed,
        details: `Menambahkan kategori ruangan "${trimmed}".`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(updated);
    showToast(`Kategori ruangan "${trimmed}" ditambahkan.`);
  };

  const handleAddRoomFloor = async (newFloor: string) => {
    if (!userProfile || !perms.canEditSettings) return;
    const trimmed = newFloor.trim();
    if (!trimmed) return;
    const base = latestSyncRef.current.settings;
    const current = base.roomFloors ?? [];
    if (current.some((f) => f.toLowerCase() === trimmed.toLowerCase())) return;
    const updated: AppSettings = {
      ...base,
      roomFloors: [...current, trimmed],
      updatedAt: new Date().toISOString(),
    };
    await saveSettingsDB(updated);
    latestSyncRef.current.settings = updated;
    setSettings(updated);
    recordActivity(
      {
        category: 'settings',
        action: 'Tambah Lantai Ruangan',
        targetType: 'Lantai',
        targetName: trimmed,
        details: `Menambahkan daftar lantai "${trimmed}".`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(updated);
    showToast(`Lantai "${trimmed}" ditambahkan.`);
  };

  const handleAddItemCategory = async (newCategory: string) => {
    if (!userProfile || !perms.canEditSettings) return;
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    const base = latestSyncRef.current.settings;
    const current = base.itemCategories ?? [];
    if (current.some((c) => c.toLowerCase() === trimmed.toLowerCase())) return;
    const updated: AppSettings = {
      ...base,
      itemCategories: [...current, trimmed],
      updatedAt: new Date().toISOString(),
    };
    await saveSettingsDB(updated);
    latestSyncRef.current.settings = updated;
    setSettings(updated);
    recordActivity(
      {
        category: 'settings',
        action: 'Tambah Kategori Aset',
        targetType: 'Kategori Aset',
        targetName: trimmed,
        details: `Menambahkan kategori aset "${trimmed}".`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(updated);
    showToast(`Kategori aset "${trimmed}" ditambahkan.`);
  };

  const handleRequestDeleteItem = (item: InventoryItem) => {
    if (!perms.canDeleteAssets) return;
    setConfirmDelete({
      type: 'item',
      id: item.id,
      title: `Hapus "${item.name}"?`,
      description: `Data aset berkode ${item.code} akan dihapus permanen dari database.`,
    });
  };

  const handleSaveRoom = async (room: LocationRoom, nextCounter?: number) => {
    if (!userProfile) return;
    const isNew = !locations.some((l) => l.id === room.id);
    await saveLocationDB(room);
    const currentLocs = latestSyncRef.current.locations;
    const exists = currentLocs.some((l) => l.id === room.id);
    const nextLocations = dedupeById(
      exists ? currentLocs.map((l) => (l.id === room.id ? room : l)) : [room, ...currentLocs]
    );
    latestSyncRef.current.locations = nextLocations;
    setLocations(nextLocations);
    if (isNew) {
      setRecentRoomIds((prev) => [room.id, ...prev.filter((id) => id !== room.id)].slice(0, 50));
    }
    await persistRoomCodeCounterIfHigher(nextCounter);
    recordActivity(
      {
        category: 'room',
        action: isNew ? 'Tambah Ruangan Baru' : 'Ubah Data Ruangan',
        targetType: 'Ruangan',
        targetId: room.id,
        targetName: `${room.name} (${room.code})`,
        details: `${isNew ? 'Menambahkan' : 'Memperbarui'} ruangan "${room.name}" (${room.code}, ${room.category}, ${room.floor}).`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush();
    showToast(`Ruangan "${room.name}" berhasil disimpan.`);
  };

  const handleBulkUpdateRooms = async (
    roomIds: string[],
    updates: {
      category?: string;
      floor?: string;
      picName?: string;
    }
  ) => {
    if (!userProfile || !perms.canWriteAssets || roomIds.length === 0) return;
    const idSet = new Set(roomIds);
    const nowIso = new Date().toISOString();
    const updatedList: LocationRoom[] = [];

    const nextLocations = dedupeById(
      locations.map((room) => {
        if (!idSet.has(room.id)) return room;
        const nextRoom: LocationRoom = {
          ...room,
          category: updates.category !== undefined ? updates.category : room.category,
          floor: updates.floor !== undefined ? updates.floor : room.floor,
          picName: updates.picName !== undefined ? updates.picName : room.picName,
          updatedAt: nowIso,
        };
        updatedList.push(nextRoom);
        return nextRoom;
      })
    );

    if (updatedList.length === 0) return;

    await saveLocationsBatchDB(updatedList);
    latestSyncRef.current.locations = nextLocations;
    setLocations(nextLocations);

    const changedParts: string[] = [];
    if (updates.category !== undefined) changedParts.push(`kategori → ${updates.category}`);
    if (updates.floor !== undefined) changedParts.push(`lantai → ${updates.floor}`);
    if (updates.picName !== undefined) {
      changedParts.push(`PIC → ${updates.picName || '(kosong)'}`);
    }
    recordActivity(
      {
        category: 'room',
        action: 'Edit Massal Ruangan',
        targetType: 'Ruangan',
        targetName: `${updatedList.length} ruangan`,
        details: `Memperbarui ${updatedList.length} ruangan secara massal (${changedParts.join(', ')}).`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush();
    showToast(
      `${updatedList.length} ruangan berhasil diperbarui (${changedParts.join(', ')}).`
    );
  };

  const handleImportItemsBatch = async (
    importedItems: InventoryItem[],
    newCategories: string[],
    nextCounter?: number,
    conflictSummary?: {
      resolvedCount: number;
      assignedPrefixes: ImportAssignedPrefixSummary[];
    }
  ) => {
    if (!userProfile || importedItems.length === 0) return;
    await saveItemsBatchDB(importedItems);
    const nextItemsList = dedupeById([...importedItems, ...latestSyncRef.current.items]);
    latestSyncRef.current.items = nextItemsList;
    setItems(nextItemsList);
    const importedIds = importedItems.map((i) => i.id);
    setRecentItemIds((prev) =>
      [...importedIds, ...prev.filter((id) => !importedIds.includes(id))].slice(0, 100)
    );

    const baseSettings = latestSyncRef.current.settings;
    const currentCategories = baseSettings.itemCategories ?? [];
    const additions = newCategories.filter(
      (cat) => !currentCategories.some((c) => c.toLowerCase() === cat.toLowerCase())
    );
    const higherCounter = Math.max(
      baseSettings.itemCodeCounter ?? 0,
      typeof nextCounter === 'number' ? nextCounter : 0,
      extractHighestSequentialNumber(
        importedItems.map((i) => i.code),
        baseSettings.itemCodePrefix
      )
    );

    if (additions.length > 0 || higherCounter !== baseSettings.itemCodeCounter) {
      const updatedSettings: AppSettings = {
        ...baseSettings,
        itemCategories:
          perms.canEditSettings && additions.length > 0
            ? [...currentCategories, ...additions]
            : currentCategories,
        itemCodeCounter: higherCounter,
        updatedAt: new Date().toISOString(),
      };
      await saveSettingsDB(updatedSettings);
      latestSyncRef.current.settings = updatedSettings;
      setSettings(updatedSettings);
    }

    recordActivity(
      {
        category: 'item',
        action: 'Impor Batch Aset',
        targetType: 'Aset',
        targetName: `${importedItems.length} aset`,
        details:
          conflictSummary && conflictSummary.resolvedCount > 0
            ? `Mengimpor ${importedItems.length} aset (${conflictSummary.resolvedCount} kode bentrok otomatis diberi prefix baru).`
            : `Mengimpor ${importedItems.length} aset baru dari file Excel/Template.`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush();
    if (conflictSummary && conflictSummary.resolvedCount > 0) {
      const prefixNotes = conflictSummary.assignedPrefixes
        .map((p) => `${p.originalPrefix}->${p.newPrefix}`)
        .slice(0, 3)
        .join(', ');
      showToast(
        `${importedItems.length} aset diimpor (${conflictSummary.resolvedCount} kode bentrok otomatis diberi prefix baru: ${prefixNotes}).`
      );
    } else {
      showToast(`${importedItems.length} aset berhasil diimpor ke aplikasi.`);
    }
  };

  const handleImportRoomsBatch = async (
    importedRooms: LocationRoom[],
    newCategories: string[],
    newFloors: string[],
    nextCounter?: number,
    conflictSummary?: {
      resolvedCount: number;
      assignedPrefixes: ImportAssignedPrefixSummary[];
    }
  ) => {
    if (!userProfile || importedRooms.length === 0) return;
    await saveLocationsBatchDB(importedRooms);
    const nextLocList = dedupeById([...importedRooms, ...latestSyncRef.current.locations]);
    latestSyncRef.current.locations = nextLocList;
    setLocations(nextLocList);
    const importedRoomIds = importedRooms.map((r) => r.id);
    setRecentRoomIds((prev) =>
      [...importedRoomIds, ...prev.filter((id) => !importedRoomIds.includes(id))].slice(0, 100)
    );

    const baseSettings = latestSyncRef.current.settings;
    const currentCategories = baseSettings.roomCategories ?? [];
    const currentFloors = baseSettings.roomFloors ?? [];
    const categoryAdditions = newCategories.filter(
      (cat) => !currentCategories.some((c) => c.toLowerCase() === cat.toLowerCase())
    );
    const floorAdditions = newFloors.filter(
      (fl) => !currentFloors.some((f) => f.toLowerCase() === fl.toLowerCase())
    );
    const higherCounter = Math.max(
      baseSettings.roomCodeCounter ?? 0,
      typeof nextCounter === 'number' ? nextCounter : 0,
      extractHighestSequentialNumber(
        importedRooms.map((r) => r.code),
        baseSettings.roomCodePrefix
      )
    );

    if (
      categoryAdditions.length > 0 ||
      floorAdditions.length > 0 ||
      higherCounter !== baseSettings.roomCodeCounter
    ) {
      const updatedSettings: AppSettings = {
        ...baseSettings,
        roomCategories:
          perms.canEditSettings && categoryAdditions.length > 0
            ? [...currentCategories, ...categoryAdditions]
            : currentCategories,
        roomFloors:
          perms.canEditSettings && floorAdditions.length > 0
            ? [...currentFloors, ...floorAdditions]
            : currentFloors,
        roomCodeCounter: higherCounter,
        updatedAt: new Date().toISOString(),
      };
      await saveSettingsDB(updatedSettings);
      latestSyncRef.current.settings = updatedSettings;
      setSettings(updatedSettings);
    }

    recordActivity(
      {
        category: 'room',
        action: 'Impor Batch Ruangan',
        targetType: 'Ruangan',
        targetName: `${importedRooms.length} ruangan`,
        details:
          conflictSummary && conflictSummary.resolvedCount > 0
            ? `Mengimpor ${importedRooms.length} ruangan (${conflictSummary.resolvedCount} kode bentrok otomatis diberi prefix baru).`
            : `Mengimpor ${importedRooms.length} ruangan baru dari file Excel/Template.`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush();
    if (conflictSummary && conflictSummary.resolvedCount > 0) {
      const prefixNotes = conflictSummary.assignedPrefixes
        .map((p) => `${p.originalPrefix}->${p.newPrefix}`)
        .slice(0, 3)
        .join(', ');
      showToast(
        `${importedRooms.length} ruangan diimpor (${conflictSummary.resolvedCount} kode bentrok otomatis diberi prefix baru: ${prefixNotes}).`
      );
    } else {
      showToast(`${importedRooms.length} ruangan berhasil diimpor ke aplikasi.`);
    }
  };

  const handleBulkDeleteRooms = async (roomIds: string[]) => {
    if (!userProfile || !perms.canDeleteAssets || roomIds.length === 0) return;
    await deleteLocationsBatchDB(roomIds);
    const idSet = new Set(roomIds);
    const remainingLocations = locations.filter((l) => !idSet.has(l.id));
    latestSyncRef.current.locations = remainingLocations;
    setLocations(remainingLocations);

    const nowIso = new Date().toISOString();
    const affectedItems: InventoryItem[] = [];
    const nextItems = items.map((item) => {
      if (!idSet.has(item.locationId)) return item;
      const updated: InventoryItem = { ...item, locationId: '', updatedAt: nowIso };
      affectedItems.push(updated);
      return updated;
    });
    if (affectedItems.length > 0) {
      await saveItemsBatchDB(affectedItems);
      latestSyncRef.current.items = nextItems;
      setItems(nextItems);
      if (detailItem && idSet.has(detailItem.locationId)) {
        setDetailItem({ ...detailItem, locationId: '', updatedAt: nowIso });
      }
    }

    const nextSettings = recalculateCountersAfterDelete(
      latestSyncRef.current.settings,
      remainingLocations,
      affectedItems.length > 0 ? nextItems : items
    );
    if (nextSettings !== latestSyncRef.current.settings) {
      await saveSettingsDB(nextSettings);
      latestSyncRef.current.settings = nextSettings;
      setSettings(nextSettings);
    }

    recordActivity(
      {
        category: 'room',
        action: 'Hapus Massal Ruangan',
        targetType: 'Ruangan',
        targetName: `${roomIds.length} ruangan`,
        details: `Menghapus ${roomIds.length} ruangan secara massal dari database.`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(nextSettings);
    showToast(`${roomIds.length} ruangan berhasil dihapus.`);
  };

  const handleRequestDeleteRoom = (room: LocationRoom) => {
    if (!perms.canDeleteAssets) return;
    const count = items.filter((i) => i.locationId === room.id).length;
    setConfirmDelete({
      type: 'room',
      id: room.id,
      title: `Hapus ruangan "${room.name}"?`,
      description:
        count > 0
          ? `Perhatian: masih ada ${count} aset di ruangan ini. Hapus ruangan tidak menghapus aset, namun lokasi aset perlu diatur ulang.`
          : `Ruangan ${room.code} akan dihapus permanen dari database.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete || !perms.canDeleteAssets) return;
    try {
      let nextSettings = latestSyncRef.current.settings;
      if (confirmDelete.type === 'item') {
        const targetItem = items.find((i) => i.id === confirmDelete.id);
        await deleteItemDB(confirmDelete.id);
        const remainingItems = items.filter((i) => i.id !== confirmDelete.id);
        latestSyncRef.current.items = remainingItems;
        setItems(remainingItems);
        if (detailItem?.id === confirmDelete.id) {
          setDetailItem(null);
        }
        nextSettings = recalculateCountersAfterDelete(
          latestSyncRef.current.settings,
          locations,
          remainingItems
        );
        if (nextSettings !== latestSyncRef.current.settings) {
          await saveSettingsDB(nextSettings);
          latestSyncRef.current.settings = nextSettings;
          setSettings(nextSettings);
        }
        recordActivity(
          {
            category: 'item',
            action: 'Hapus Aset',
            targetType: 'Aset',
            targetId: confirmDelete.id,
            targetName: targetItem ? `${targetItem.name} (${targetItem.code})` : confirmDelete.title,
            details: `Menghapus aset ${targetItem ? `${targetItem.name} (${targetItem.code})` : confirmDelete.id}.`,
          },
          { skipDirty: true }
        );
        showToast('Aset berhasil dihapus.');
      } else {
        const deletedRoomId = confirmDelete.id;
        const targetRoom = locations.find((l) => l.id === deletedRoomId);
        await deleteLocationDB(deletedRoomId);
        const remainingLocations = locations.filter((l) => l.id !== deletedRoomId);
        latestSyncRef.current.locations = remainingLocations;
        setLocations(remainingLocations);

        const nowIso = new Date().toISOString();
        const affectedItems: InventoryItem[] = [];
        const nextItems = items.map((item) => {
          if (item.locationId !== deletedRoomId) return item;
          const updated: InventoryItem = { ...item, locationId: '', updatedAt: nowIso };
          affectedItems.push(updated);
          return updated;
        });
        if (affectedItems.length > 0) {
          await saveItemsBatchDB(affectedItems);
          latestSyncRef.current.items = nextItems;
          setItems(nextItems);
          if (detailItem && detailItem.locationId === deletedRoomId) {
            setDetailItem({ ...detailItem, locationId: '', updatedAt: nowIso });
          }
        }
        nextSettings = recalculateCountersAfterDelete(
          latestSyncRef.current.settings,
          remainingLocations,
          affectedItems.length > 0 ? nextItems : items
        );
        if (nextSettings !== latestSyncRef.current.settings) {
          await saveSettingsDB(nextSettings);
          latestSyncRef.current.settings = nextSettings;
          setSettings(nextSettings);
        }
        recordActivity(
          {
            category: 'room',
            action: 'Hapus Ruangan',
            targetType: 'Ruangan',
            targetId: deletedRoomId,
            targetName: targetRoom ? `${targetRoom.name} (${targetRoom.code})` : confirmDelete.title,
            details: `Menghapus ruangan ${targetRoom ? `${targetRoom.name} (${targetRoom.code})` : deletedRoomId}.`,
          },
          { skipDirty: true }
        );
        showToast('Ruangan berhasil dihapus.');
      }
      markDirtyOrPush(nextSettings);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus data.', 'error');
    } finally {
      setConfirmDelete(null);
    }
  };

  const handleRecordMaintenance = async (
    log: MaintenanceLog,
    updatedItem: InventoryItem
  ) => {
    if (!userProfile) return;
    await saveMaintenanceLogDB(log);
    await saveItemDB(updatedItem);
    const nextLogs = dedupeById([log, ...latestSyncRef.current.maintenanceLogs]);
    const nextItems = dedupeById(
      latestSyncRef.current.items.map((i) => (i.id === updatedItem.id ? updatedItem : i))
    );
    latestSyncRef.current.maintenanceLogs = nextLogs;
    latestSyncRef.current.items = nextItems;
    setMaintenanceLogs(nextLogs);
    setItems(nextItems);
    setDetailItem((prev) => (prev && prev.id === updatedItem.id ? updatedItem : prev));
    recordActivity(
      {
        category: 'maintenance',
        action: `Catat Servis (${log.type})`,
        targetType: 'Aset',
        targetId: updatedItem.id,
        targetName: `${updatedItem.name} (${updatedItem.code})`,
        details: `Perawatan ${log.type} oleh ${log.technician || '-'} (hasil: ${log.resultCondition}, biaya: ${formatRupiah(log.cost || 0)}).`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush();
    showToast(`Perawatan "${updatedItem.name}" dicatat & jadwal diperbarui.`);
  };

  const handleQuickCompleteMaintenance = async (item: InventoryItem) => {
    const today = todayISO();
    const log: MaintenanceLog = {
      id: generateId('log'),
      itemId: item.id,
      date: today,
      type: 'Rutin',
      technician: userProfile?.displayName || 'Petugas Sarpras',
      cost: 0,
      resultCondition: 'Baik',
      notes: 'Perawatan rutin diselesaikan melalui pusat pengingat.',
      createdAt: new Date().toISOString(),
    };
    const nextDate =
      item.maintenanceIntervalDays > 0
        ? addDaysISO(today, item.maintenanceIntervalDays)
        : null;
    const updatedItem: InventoryItem = {
      ...item,
      condition: 'Baik',
      lastMaintenanceDate: today,
      nextMaintenanceDate: nextDate,
      updatedAt: new Date().toISOString(),
    };
    await handleRecordMaintenance(log, updatedItem);
  };

  const handleExportBackup = () => {
    const exportedAt = new Date().toISOString();
    const filename = `cadangan-inventaris-${todayISO()}.json`;
    const payload: FullBackupData = {
      version: 1,
      exportedAt,
      settings,
      locations,
      items,
      maintenanceLogs,
      activityLogs,
      users,
    };
    saveTextFile(
      JSON.stringify(payload, null, 2),
      filename,
      'application/json'
    );
    setLastBackupAt(exportedAt);
    try {
      localStorage.setItem('mast3r_last_backup_at', exportedAt);
    } catch {
      // Ignore storage quota errors
    }
    recordActivity({
      category: 'backup',
      action: 'Ekspor Backup JSON',
      targetType: 'File Backup',
      targetName: filename,
      details: `Mengunduh cadangan penuh (${locations.length} ruangan, ${items.length} aset, ${activityLogs.length} aktivitas) -> ${filename}.`,
    });
    showToast('File cadangan JSON berhasil disimpan.');
  };

  const handleImportBackup = async (
    data: FullBackupData,
    mode: 'replace' | 'merge' = 'replace'
  ) => {
    if (!userProfile) return;
    const defaults = createDefaultSettings();

    if (mode === 'merge') {
      const existingLocIds = new Set(locations.map((l) => l.id));
      const usedLocCodesLower = new Set(locations.map((l) => l.code.trim().toLowerCase()));
      const locBatchPrefixMap = new Map<string, string>();
      let mergeCodeConflicts = 0;

      const incomingLocs: LocationRoom[] = [];
      for (const l of data.locations ?? []) {
        if (existingLocIds.has(l.id)) continue;
        let finalCode = l.code;
        if (usedLocCodesLower.has(finalCode.trim().toLowerCase())) {
          const res = resolveImportCodeConflict({
            explicitCode: finalCode,
            usedCodesLower: usedLocCodesLower,
            defaultPrefix: settings.roomCodePrefix || 'R',
            batchPrefixMap: locBatchPrefixMap,
            seqDigitsWidth: 4,
          });
          finalCode = res.code;
          mergeCodeConflicts += 1;
        }
        usedLocCodesLower.add(finalCode.trim().toLowerCase());
        incomingLocs.push(finalCode === l.code ? l : { ...l, code: finalCode });
      }

      const existingItemIds = new Set(items.map((i) => i.id));
      const usedItemCodesLower = new Set(items.map((i) => i.code.trim().toLowerCase()));
      const itemBatchPrefixMap = new Map<string, string>();

      const incomingItems: InventoryItem[] = [];
      for (const it of data.items ?? []) {
        if (existingItemIds.has(it.id)) continue;
        let finalCode = it.code;
        if (usedItemCodesLower.has(finalCode.trim().toLowerCase())) {
          const res = resolveImportCodeConflict({
            explicitCode: finalCode,
            usedCodesLower: usedItemCodesLower,
            defaultPrefix: settings.itemCodePrefix || 'INV-SKL',
            batchPrefixMap: itemBatchPrefixMap,
            seqDigitsWidth: 4,
          });
          finalCode = res.code;
          mergeCodeConflicts += 1;
        }
        usedItemCodesLower.add(finalCode.trim().toLowerCase());
        incomingItems.push(finalCode === it.code ? it : { ...it, code: finalCode });
      }

      const existingLogIds = new Set(maintenanceLogs.map((m) => m.id));
      const incomingLogs = (data.maintenanceLogs ?? []).filter(
        (m) => !existingLogIds.has(m.id)
      );

      const existingActIds = new Set(activityLogs.map((a) => a.id));
      const incomingActs = (data.activityLogs ?? []).filter(
        (a) => !existingActIds.has(a.id)
      );

      const mergedLocations = dedupeById([...locations, ...incomingLocs]);
      const mergedItems = dedupeById([...incomingItems, ...items]);
      const mergedLogs = dedupeById([...incomingLogs, ...maintenanceLogs]);
      const mergedActivities = dedupeById([...incomingActs, ...activityLogs])
        .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
        .slice(0, 2500);
      const syncedMergedSettings = syncCountersWithData(
        settings,
        mergedLocations,
        mergedItems
      );
      const payload: FullBackupData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        settings: syncedMergedSettings,
        locations: mergedLocations,
        items: mergedItems,
        maintenanceLogs: mergedLogs,
        activityLogs: mergedActivities,
        users,
      };

      await restoreFullBackupDB(payload);
      latestSyncRef.current = {
        ...latestSyncRef.current,
        settings: syncedMergedSettings,
        locations: mergedLocations,
        items: mergedItems,
        maintenanceLogs: mergedLogs,
        activityLogs: mergedActivities,
      };
      setSettings(syncedMergedSettings);
      setLocations(mergedLocations);
      setItems(mergedItems);
      setMaintenanceLogs(mergedLogs);
      setActivityLogs(mergedActivities);
      recordActivity(
        {
          category: 'backup',
          action: 'Restore Backup (Gabung)',
          targetType: 'Backup',
          details: `Menggabungkan data backup (+${incomingLocs.length} ruangan, +${incomingItems.length} aset, +${incomingActs.length} aktivitas).`,
        },
        { skipDirty: true }
      );
      markDirtyOrPush(syncedMergedSettings);
      showToast(
        mergeCodeConflicts > 0
          ? `Gabung data selesai: +${incomingLocs.length} ruangan, +${incomingItems.length} aset (${mergeCodeConflicts} kode bentrok diberi prefix baru).`
          : `Gabung data selesai: +${incomingLocs.length} ruangan, +${incomingItems.length} aset.`
      );
      return;
    }

    const nextLocs = dedupeById(data.locations ?? []);
    const nextItems = dedupeById(data.items ?? []);
    const nextLogs = dedupeById(data.maintenanceLogs ?? []);
    const nextActivities = Array.isArray(data.activityLogs)
      ? dedupeById(data.activityLogs)
          .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
          .slice(0, 2500)
      : activityLogs;
    const nextUsers =
      Array.isArray(data.users) && data.users.length > 0
        ? dedupeUsersByUid(data.users)
        : users;

    const restoredSettings = syncCountersWithData(
      {
        ...defaults,
        ...(data.settings ?? {}),
        roomCategories:
          data.settings?.roomCategories?.length > 0
            ? data.settings.roomCategories
            : defaults.roomCategories,
        roomFloors:
          data.settings?.roomFloors?.length > 0
            ? data.settings.roomFloors
            : defaults.roomFloors,
        itemCategories:
          data.settings?.itemCategories?.length > 0
            ? data.settings.itemCategories
            : defaults.itemCategories,
        reportSignatures: {
          ...defaults.reportSignatures,
          ...(data.settings?.reportSignatures ?? {}),
        },
      },
      nextLocs,
      nextItems
    );

    const payload: FullBackupData = {
      ...data,
      settings: restoredSettings,
      locations: nextLocs,
      items: nextItems,
      maintenanceLogs: nextLogs,
      activityLogs: nextActivities,
      users: nextUsers,
    };
    await restoreFullBackupDB(payload);
    latestSyncRef.current = {
      settings: restoredSettings,
      locations: nextLocs,
      items: nextItems,
      maintenanceLogs: nextLogs,
      activityLogs: nextActivities,
      users: nextUsers,
      hasPendingSync: false,
    };
    setSettings(restoredSettings);
    setLocations(nextLocs);
    setItems(nextItems);
    setMaintenanceLogs(nextLogs);
    setActivityLogs(nextActivities);
    setUsers(nextUsers);
    recordActivity(
      {
        category: 'backup',
        action: 'Restore Backup Penuh',
        targetType: 'Backup',
        details: `Memulihkan data penuh (${nextLocs.length} ruangan, ${nextItems.length} aset, ${nextActivities.length} aktivitas).`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(restoredSettings);
    showToast('Seluruh data dari file cadangan berhasil dipulihkan.');
  };

  const handleClearAllToZero = async () => {
    if (!userProfile) return;
    const data = await clearAllToZeroDB();
    const preservedSettings: AppSettings = {
      ...data.settings,
      spreadsheetId: settings.spreadsheetId ?? null,
      spreadsheetTitle: settings.spreadsheetTitle ?? null,
      appsScriptUrl: settings.appsScriptUrl ?? null,
    };
    await saveSettingsDB(preservedSettings);
    latestSyncRef.current = {
      ...latestSyncRef.current,
      settings: preservedSettings,
      locations: data.locations,
      items: data.items,
      maintenanceLogs: data.maintenanceLogs,
      activityLogs: [],
    };
    setSettings(preservedSettings);
    setLocations(data.locations);
    setItems(data.items);
    setMaintenanceLogs(data.maintenanceLogs);
    setActivityLogs([]);
    recordActivity(
      {
        category: 'backup',
        action: 'Kosongkan Database ke 0',
        targetType: 'Database',
        details: 'Mengosongkan seluruh ruangan, aset, dan riwayat perawatan menjadi 0.',
      },
      { skipDirty: true }
    );
    markDirtyOrPush(preservedSettings);
    showToast('Seluruh data inventaris berhasil dikosongkan ke 0.');
  };

  const handleResetTemplate = async () => {
    if (!userProfile) return;
    const data = await resetToTemplateDB();
    const preservedSettings: AppSettings = {
      ...data.settings,
      spreadsheetId: settings.spreadsheetId ?? null,
      spreadsheetTitle: settings.spreadsheetTitle ?? null,
      appsScriptUrl: settings.appsScriptUrl ?? null,
    };
    await saveSettingsDB(preservedSettings);
    const tplLocs = dedupeById(data.locations);
    const tplItems = dedupeById(data.items);
    const tplLogs = dedupeById(data.maintenanceLogs);
    latestSyncRef.current = {
      ...latestSyncRef.current,
      settings: preservedSettings,
      locations: tplLocs,
      items: tplItems,
      maintenanceLogs: tplLogs,
      activityLogs: [],
    };
    setSettings(preservedSettings);
    setLocations(tplLocs);
    setItems(tplItems);
    setMaintenanceLogs(tplLogs);
    setActivityLogs([]);
    recordActivity(
      {
        category: 'backup',
        action: 'Muat Contoh Data Awal',
        targetType: 'Database',
        details: `Memuat ulang contoh data sekolah (${tplLocs.length} ruangan, ${tplItems.length} aset).`,
      },
      { skipDirty: true }
    );
    markDirtyOrPush(preservedSettings);
    showToast('Contoh data awal sekolah berhasil dimuat.');
  };

  const handleClearActivityLogs = async () => {
    if (!userProfile) return;
    await clearActivityLogsDB();
    latestSyncRef.current.activityLogs = [];
    setActivityLogs([]);
    await triggerImmediatePush();
    showToast('Seluruh data log aktivitas berhasil dibersihkan.');
  };

  const handleDownloadRoomPDF = async (roomId: string) => {
    try {
      const targetRoom = locationMap.get(roomId);
      const filename = await exportReportToPDF({
        mode: 'by-room',
        settings,
        locations,
        items,
        selectedLocationId: roomId,
      });
      recordActivity({
        category: 'report',
        action: 'Unduh PDF Inventaris Ruangan',
        targetType: 'Ruangan',
        targetId: roomId,
        targetName: targetRoom ? `${targetRoom.name} (${targetRoom.code})` : roomId,
        details: `Mencetak laporan PDF inventaris ruangan ${targetRoom?.name || roomId} -> ${filename}.`,
      });
      showToast(`Laporan PDF ruangan dibuat: ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat PDF ruangan.', 'error');
    }
  };

  const handleDownloadCleanlinessChecklist = async (room: LocationRoom) => {
    try {
      const filename = await exportRoomCleanlinessChecklistPDF(room, settings);
      recordActivity({
        category: 'checklist',
        action: 'Unduh Checklist Kebersihan Ruangan',
        targetType: 'Ruangan',
        targetId: room.id,
        targetName: `${room.name} (${room.code})`,
        details: `Mencetak form checklist kebersihan 1 ruangan (${room.name}) -> ${filename}.`,
      });
      showToast(`Form Checklist Kebersihan PDF berhasil diunduh: ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat PDF checklist kebersihan.', 'error');
    }
  };

  const handleApplyDriveSyncResult = async (payload: {
    spreadsheetId: string | null;
    spreadsheetTitle: string | null;
    appsScriptUrl?: string | null;
    driveFolderId: string | null;
    driveLogoFileId?: string | null;
    updatedItems?: InventoryItem[];
    syncedAt?: string | null;
  }) => {
    if (!userProfile) return;
    const updated: AppSettings = {
      ...settings,
      spreadsheetId: payload.spreadsheetId,
      spreadsheetTitle: payload.spreadsheetTitle,
      appsScriptUrl:
        payload.appsScriptUrl !== undefined
          ? payload.appsScriptUrl
          : settings.appsScriptUrl,
      driveFolderId: payload.driveFolderId,
      driveLogoFileId:
        payload.driveLogoFileId !== undefined
          ? payload.driveLogoFileId
          : settings.driveLogoFileId,
      lastSyncedAt:
        payload.syncedAt !== undefined ? payload.syncedAt : settings.lastSyncedAt,
      updatedAt: new Date().toISOString(),
    };
    await saveSettingsDB(updated);
    saveStoredSheetConnection({
      spreadsheetId: updated.spreadsheetId ?? null,
      spreadsheetTitle: updated.spreadsheetTitle ?? null,
      appsScriptUrl: updated.appsScriptUrl ?? null,
    });
    latestSyncRef.current.settings = updated;
    setSettings(updated);

    if (payload.updatedItems) {
      const deduped = dedupeById(payload.updatedItems);
      await saveItemsBatchDB(deduped);
      latestSyncRef.current.items = deduped;
      setItems(deduped);
    }

    if (!payload.spreadsheetId || payload.syncedAt) {
      latestSyncRef.current.hasPendingSync = false;
      setHasPendingSync(false);
    }
  };

  const handleReplaceAllFromSheet = async (data: {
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
    downloadedPhotoCount?: number;
    photoPullUnsupported?: boolean;
  }) => {
    if (!userProfile) return;
    const nextLocations = dedupeById(data.locations);
    const nextItems = dedupeById(data.items);
    const nextLogs = dedupeById(data.maintenanceLogs);
    const actMerge = mergeActivityLogsList(
      latestSyncRef.current.activityLogs,
      data.activityLogs ?? [],
      data.hasActivitiesTab
    );
    let nextUsers =
      data.users && data.users.length > 0 ? dedupeUsersByUid(data.users) : users;
    const activeMissingFromPulled = Boolean(
      userProfile &&
        !nextUsers.some(
          (u) =>
            u.uid === userProfile.uid ||
            u.email.trim().toLowerCase() === userProfile.email.trim().toLowerCase()
        )
    );
    if (activeMissingFromPulled && userProfile) {
      nextUsers = dedupeUsersByUid([...nextUsers, userProfile]);
    }

    const merged = mergePulledSettings(settings, data.settingsPatch);
    const mergedSettings = syncCountersWithData(
      {
        ...merged,
        spreadsheetId: data.spreadsheetId,
        spreadsheetTitle: data.spreadsheetTitle,
        lastSyncedAt: data.syncedAt,
        updatedAt: new Date().toISOString(),
      },
      nextLocations,
      nextItems
    );

    const payload: FullBackupData = {
      version: 1,
      exportedAt: data.syncedAt,
      settings: mergedSettings,
      locations: nextLocations,
      items: nextItems,
      maintenanceLogs: nextLogs,
      activityLogs: actMerge.logs,
      users: nextUsers,
    };

    await restoreFullBackupDB(payload);
    saveStoredSheetConnection({
      spreadsheetId: mergedSettings.spreadsheetId ?? null,
      spreadsheetTitle: mergedSettings.spreadsheetTitle ?? null,
      appsScriptUrl: mergedSettings.appsScriptUrl ?? null,
    });

    latestSyncRef.current = {
      settings: mergedSettings,
      locations: nextLocations,
      items: nextItems,
      maintenanceLogs: nextLogs,
      activityLogs: actMerge.logs,
      users: nextUsers,
      hasPendingSync: activeMissingFromPulled,
    };
    setSettings(mergedSettings);
    setLocations(nextLocations);
    setItems(nextItems);
    setMaintenanceLogs(nextLogs);
    setActivityLogs(actMerge.logs);
    setUsers(nextUsers);
    setHasPendingSync(activeMissingFromPulled);
    recordActivity(
      {
        category: 'sync',
        action: 'Tarik Database dari Spreadsheet',
        targetType: 'Spreadsheet',
        targetId: data.spreadsheetId,
        targetName: data.spreadsheetTitle,
        details: `Menarik ${nextLocations.length} ruangan, ${nextItems.length} aset, dan ${actMerge.logs.length} aktivitas dari Google Sheets.`,
      },
      { skipDirty: !activeMissingFromPulled }
    );
    if (activeMissingFromPulled) {
      showToast(
        'Data aset/ruangan ditarik dari Spreadsheet dan akun Anda otomatis disinkronkan ke database.',
        'info'
      );
    } else if (data.photoPullUnsupported) {
      showToast(
        'Data tabel berhasil ditarik, namun foto Drive belum ikut terunduh karena Apps Script perlu diperbarui ke v3.5 (Kelola deployment -> Versi baru).',
        'info'
      );
    } else {
      const photoNote =
        data.downloadedPhotoCount && data.downloadedPhotoCount > 0
          ? ` (+${data.downloadedPhotoCount} foto aset dari Google Drive)`
          : '';
      showToast(`Data terbaru${photoNote} berhasil ditarik dari Google Spreadsheet.`);
    }
  };

  const handleHeaderPushSheets = async () => {
    setUserMenuOpen(false);
    const snap = latestSyncRef.current;
    const hasScript = isValidAppsScriptUrl(snap.settings.appsScriptUrl || '');
    if (!snap.settings.spreadsheetId && !hasScript) {
      showToast('Hubungkan Google Spreadsheet atau URL Apps Script terlebih dahulu.', 'error');
      handleNavigate('sheets');
      return;
    }
    if (syncingSheets) return;
    setSyncingSheets('push');
    try {
      if (!hasScript && !getAccessToken() && snap.settings.spreadsheetId) {
        try {
          await requestGoogleWorkspaceToken();
        } catch (authErr) {
          handleNavigate('sheets');
          showToast(
            authErr instanceof Error
              ? authErr.message
              : 'Tempel URL Apps Script Web App atau berikan izin Google Sheets untuk mengirim data.',
            'error'
          );
          return;
        }
      }
      const ok = await pushSnapshotToSpreadsheet({
        settings: snap.settings,
        locations: snap.locations,
        items: snap.items,
        maintenanceLogs: snap.maintenanceLogs,
        activityLogs: snap.activityLogs,
        users: snap.users,
      });
      if (ok) {
        recordActivity(
          {
            category: 'sync',
            action: 'Kirim Database ke Spreadsheet',
            targetType: 'Spreadsheet',
            targetId: snap.settings.spreadsheetId || undefined,
            targetName: snap.settings.spreadsheetTitle || 'MAS.T3R',
            details: `Mengirim ${snap.locations.length} ruangan, ${snap.items.length} aset, dan ${snap.activityLogs.length} jejak aktivitas ke Google Sheets.`,
          },
          { skipDirty: true }
        );
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengirim data ke Spreadsheet.',
        'error'
      );
    } finally {
      setSyncingSheets(null);
    }
  };

  const handleHeaderPullSheets = () => {
    setUserMenuOpen(false);
    if (!settings.spreadsheetId && !isValidAppsScriptUrl(settings.appsScriptUrl || '')) {
      showToast('Hubungkan link Google Spreadsheet terlebih dahulu.', 'error');
      handleNavigate('sheets');
      return;
    }
    if (syncingSheets) return;
    setConfirmPullSheets(true);
  };

  const executeHeaderPullSheets = async () => {
    setConfirmPullSheets(false);
    if (!settings.spreadsheetId && !isValidAppsScriptUrl(settings.appsScriptUrl || '')) {
      return;
    }
    if (syncingSheets) return;
    setSyncingSheets('pull');
    try {
      const now = new Date().toISOString();
      if (settings.appsScriptUrl && isValidAppsScriptUrl(settings.appsScriptUrl)) {
        const pulled = await pullDatabaseViaAppsScript(
          settings.appsScriptUrl,
          items,
          settings.spreadsheetId,
          { includePhotos: true }
        );
        await handleReplaceAllFromSheet({
          spreadsheetId:
            pulled.spreadsheetId || settings.spreadsheetId || 'apps-script',
          locations: pulled.locations,
          items: pulled.items,
          maintenanceLogs: pulled.maintenanceLogs,
          activityLogs: pulled.activityLogs,
          hasActivitiesTab: pulled.hasActivitiesTab,
          settingsPatch: pulled.settingsPatch,
          users: pulled.users,
          spreadsheetTitle:
            pulled.spreadsheetTitle || settings.spreadsheetTitle || 'Google Spreadsheet Sekolah',
          syncedAt: now,
          downloadedPhotoCount: pulled.downloadedPhotoCount,
          photoPullUnsupported: pulled.photoPullUnsupported,
        });
      } else if (settings.spreadsheetId) {
        const token = getAccessToken();
        if (token) {
          const pulled = await readDatabaseFromSheet(
            token,
            settings.spreadsheetId,
            items,
            settings.customLogo
          );
          await handleReplaceAllFromSheet({
            spreadsheetId: settings.spreadsheetId,
            locations: pulled.locations,
            items: pulled.items,
            maintenanceLogs: pulled.maintenanceLogs,
            activityLogs: pulled.activityLogs,
            hasActivitiesTab: pulled.hasActivitiesTab,
            settingsPatch: pulled.settingsPatch,
            users: pulled.users,
            spreadsheetTitle: pulled.spreadsheetTitle,
            syncedAt: now,
            downloadedPhotoCount: pulled.downloadedPhotoCount,
          });
        } else {
          const pulled = await readPublicSpreadsheetById(settings.spreadsheetId, items);
          await handleReplaceAllFromSheet({
            spreadsheetId: settings.spreadsheetId,
            locations: pulled.locations,
            items: pulled.items,
            maintenanceLogs: pulled.maintenanceLogs,
            activityLogs: pulled.activityLogs,
            hasActivitiesTab: pulled.hasActivitiesTab,
            settingsPatch: pulled.settingsPatch,
            users: pulled.users,
            spreadsheetTitle:
              settings.spreadsheetTitle ||
              `Google Spreadsheet (${settings.spreadsheetId.slice(0, 10)}...)`,
            syncedAt: now,
          });
        }
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menarik data dari Google Sheets.',
        'error'
      );
    } finally {
      setSyncingSheets(null);
    }
  };

  const TAB_THEME: Record<
    TabView,
    {
      activeNav: string;
      idleNavHover: string;
      activeIconWrap: string;
      idleIconWrap: string;
      activeIcon: string;
      idleIcon: string;
      mobileActive: string;
      pageBg: string;
    }
  > = {
    home: {
      activeNav: 'bg-blue-50 text-blue-900 border border-blue-200 shadow-2xs',
      idleNavHover: 'hover:bg-blue-50/50 hover:text-blue-900',
      activeIconWrap: 'bg-[#00529B] text-white',
      idleIconWrap: 'bg-blue-50 text-[#00529B] border border-blue-100',
      activeIcon: 'text-white',
      idleIcon: 'text-[#00529B]',
      mobileActive: 'text-[#00529B] bg-blue-50/90 border border-blue-200/80',
      pageBg: 'bg-blue-50/25',
    },
    items: {
      activeNav: 'bg-indigo-50 text-indigo-900 border border-indigo-200 shadow-2xs',
      idleNavHover: 'hover:bg-indigo-50/50 hover:text-indigo-900',
      activeIconWrap: 'bg-indigo-600 text-white',
      idleIconWrap: 'bg-indigo-50 text-indigo-600 border border-indigo-100',
      activeIcon: 'text-white',
      idleIcon: 'text-indigo-600',
      mobileActive: 'text-indigo-700 bg-indigo-50/90 border border-indigo-200/80',
      pageBg: 'bg-indigo-50/25',
    },
    locations: {
      activeNav: 'bg-amber-50 text-amber-900 border border-amber-200 shadow-2xs',
      idleNavHover: 'hover:bg-amber-50/50 hover:text-amber-900',
      activeIconWrap: 'bg-amber-600 text-white',
      idleIconWrap: 'bg-amber-50 text-amber-700 border border-amber-100',
      activeIcon: 'text-white',
      idleIcon: 'text-amber-600',
      mobileActive: 'text-amber-800 bg-amber-50/90 border border-amber-200/80',
      pageBg: 'bg-amber-50/25',
    },
    reports: {
      activeNav: 'bg-violet-50 text-violet-900 border border-violet-200 shadow-2xs',
      idleNavHover: 'hover:bg-violet-50/50 hover:text-violet-900',
      activeIconWrap: 'bg-violet-600 text-white',
      idleIconWrap: 'bg-violet-50 text-violet-700 border border-violet-100',
      activeIcon: 'text-white',
      idleIcon: 'text-violet-600',
      mobileActive: 'text-violet-800 bg-violet-50/90 border border-violet-200/80',
      pageBg: 'bg-violet-50/25',
    },
    settings: {
      activeNav: 'bg-rose-50 text-rose-900 border border-rose-200 shadow-2xs',
      idleNavHover: 'hover:bg-rose-50/50 hover:text-rose-900',
      activeIconWrap: 'bg-rose-600 text-white',
      idleIconWrap: 'bg-rose-50 text-rose-600 border border-rose-100',
      activeIcon: 'text-white',
      idleIcon: 'text-rose-600',
      mobileActive: 'text-rose-800 bg-rose-50/90 border border-rose-200/80',
      pageBg: 'bg-rose-50/25',
    },
    signatures: {
      activeNav: 'bg-purple-50 text-purple-900 border border-purple-200 shadow-2xs',
      idleNavHover: 'hover:bg-purple-50/50 hover:text-purple-900',
      activeIconWrap: 'bg-purple-600 text-white',
      idleIconWrap: 'bg-purple-50 text-purple-700 border border-purple-100',
      activeIcon: 'text-white',
      idleIcon: 'text-purple-600',
      mobileActive: 'text-purple-800 bg-purple-50/90 border border-purple-200/80',
      pageBg: 'bg-purple-50/25',
    },
    users: {
      activeNav: 'bg-fuchsia-50 text-fuchsia-900 border border-fuchsia-200 shadow-2xs',
      idleNavHover: 'hover:bg-fuchsia-50/50 hover:text-fuchsia-900',
      activeIconWrap: 'bg-fuchsia-600 text-white',
      idleIconWrap: 'bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-100',
      activeIcon: 'text-white',
      idleIcon: 'text-fuchsia-600',
      mobileActive: 'text-fuchsia-800 bg-fuchsia-50/90 border border-fuchsia-200/80',
      pageBg: 'bg-fuchsia-50/20',
    },
    sheets: {
      activeNav: 'bg-emerald-50 text-emerald-900 border border-emerald-200 shadow-2xs',
      idleNavHover: 'hover:bg-emerald-50/50 hover:text-emerald-900',
      activeIconWrap: 'bg-emerald-600 text-white',
      idleIconWrap: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
      activeIcon: 'text-white',
      idleIcon: 'text-emerald-600',
      mobileActive: 'text-emerald-800 bg-emerald-50/90 border border-emerald-200/80',
      pageBg: 'bg-emerald-50/25',
    },
    backup: {
      activeNav: 'bg-sky-50 text-sky-900 border border-sky-200 shadow-2xs',
      idleNavHover: 'hover:bg-sky-50/50 hover:text-sky-900',
      activeIconWrap: 'bg-sky-600 text-white',
      idleIconWrap: 'bg-sky-50 text-sky-700 border border-sky-100',
      activeIcon: 'text-white',
      idleIcon: 'text-sky-600',
      mobileActive: 'text-sky-800 bg-sky-50/90 border border-sky-200/80',
      pageBg: 'bg-sky-50/25',
    },
    guide: {
      activeNav: 'bg-teal-50 text-teal-900 border border-teal-200 shadow-2xs',
      idleNavHover: 'hover:bg-teal-50/50 hover:text-teal-900',
      activeIconWrap: 'bg-teal-600 text-white',
      idleIconWrap: 'bg-teal-50 text-teal-700 border border-teal-100',
      activeIcon: 'text-white',
      idleIcon: 'text-teal-600',
      mobileActive: 'text-teal-800 bg-teal-50/90 border border-teal-200/80',
      pageBg: 'bg-teal-50/25',
    },
    about: {
      activeNav: 'bg-cyan-50 text-cyan-900 border border-cyan-200 shadow-2xs',
      idleNavHover: 'hover:bg-cyan-50/50 hover:text-cyan-900',
      activeIconWrap: 'bg-cyan-600 text-white',
      idleIconWrap: 'bg-cyan-50 text-cyan-700 border border-cyan-100',
      activeIcon: 'text-white',
      idleIcon: 'text-cyan-600',
      mobileActive: 'text-cyan-800 bg-cyan-50/90 border border-cyan-200/80',
      pageBg: 'bg-cyan-50/25',
    },
  };

  const navItems: {
    id: TabView;
    label: string;
    mobileLabel?: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'items', label: 'Aset', icon: Package },
    { id: 'locations', label: 'Lokasi', icon: Building2 },
    { id: 'reports', label: 'Laporan', icon: FileSpreadsheet },
  ];

  const settingsSubItems: {
    id: TabView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'settings', label: 'Pengaturan Umum', icon: Settings },
    { id: 'signatures', label: 'Pejabat & TTD Laporan', icon: FileSignature },
    { id: 'users', label: 'Pengguna & Role', icon: Users },
    { id: 'sheets', label: 'Kelola Database', icon: Sheet },
    { id: 'backup', label: 'Backup & Restore', icon: DatabaseBackup },
  ];

  const visibleSettingsSubItems = settingsSubItems.filter((item) =>
    perms.allowedTabs.includes(item.id)
  );
  const isSettingsSubActive = ['settings', 'sheets', 'signatures', 'backup', 'users'].includes(
    activeTab
  );

  const visibleNavItems = navItems.filter((n) => perms.allowedTabs.includes(n.id));
  const mobileNavTotal = visibleNavItems.length + 1;
  const mobileGridClass =
    mobileNavTotal <= 2
      ? 'grid-cols-2'
      : mobileNavTotal === 3
      ? 'grid-cols-3'
      : mobileNavTotal === 4
      ? 'grid-cols-4'
      : 'grid-cols-5';

  const handlePullRefresh = useCallback(async () => {
    try {
      const raw = window.localStorage.getItem(NAV_STATE_KEY);
      const parsed: PersistedNavState = raw ? JSON.parse(raw) : {};
      parsed.scrollY = 0;
      window.localStorage.setItem(NAV_STATE_KEY, JSON.stringify(parsed));
    } catch {
      // Ignore storage error
    }
    await new Promise((resolve) => window.setTimeout(resolve, 250));
    window.location.reload();
  }, []);

  useEffect(() => {
    backPressHandlerRef.current = () => {
      if (syncingSheets) {
        return 'handled_in_app';
      }
      if (confirmExitAppOpen) {
        handleCancelExitApp();
        return 'dismissed_exit_confirm';
      }
      if (confirmLogoutOpen) {
        setConfirmLogoutOpen(false);
        return 'handled_in_app';
      }
      if (confirmDelete) {
        setConfirmDelete(null);
        return 'handled_in_app';
      }
      if (confirmPullSheets) {
        setConfirmPullSheets(false);
        return 'handled_in_app';
      }
      if (changePasswordOpen) {
        setChangePasswordOpen(false);
        return 'handled_in_app';
      }
      if (userProfileOpen) {
        setUserProfileOpen(false);
        return 'handled_in_app';
      }
      if (userMenuOpen) {
        setUserMenuOpen(false);
        return 'handled_in_app';
      }
      if (topSettingsMenuOpen) {
        setTopSettingsMenuOpen(false);
        return 'handled_in_app';
      }
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        return 'handled_in_app';
      }
      if (notifOpen) {
        setNotifOpen(false);
        return 'handled_in_app';
      }
      if (qrScannerOpen) {
        setQrScannerOpen(false);
        return 'handled_in_app';
      }
      if (qrModal) {
        setQrModal(null);
        return 'handled_in_app';
      }
      if (batchQrState.open) {
        setBatchQrState((prev) => ({ ...prev, open: false }));
        return 'handled_in_app';
      }
      if (checklistModalState.open) {
        setChecklistModalState((prev) => ({ ...prev, open: false }));
        return 'handled_in_app';
      }
      if (itemFormOpen) {
        setItemFormOpen(false);
        setEditingItem(null);
        setCopyItem(null);
        return 'handled_in_app';
      }
      if (roomFormOpen) {
        setRoomFormOpen(false);
        setEditingRoom(null);
        setCopyRoom(null);
        return 'handled_in_app';
      }
      if (fastInputOpen) {
        setFastInputOpen(false);
        setFastInputRoom(null);
        return 'handled_in_app';
      }
      if (detailItem) {
        setDetailItem(null);
        return 'handled_in_app';
      }
      if (
        isAuthenticatedActive &&
        userProfile &&
        activeTab !== 'home' &&
        perms.allowedTabs.includes('home')
      ) {
        setActiveTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return 'handled_in_app';
      }
      confirmExitAppOpenRef.current = true;
      setConfirmExitAppOpen(true);
      return 'opened_exit_confirm';
    };
  }, [
    syncingSheets,
    confirmExitAppOpen,
    handleCancelExitApp,
    confirmLogoutOpen,
    confirmDelete,
    confirmPullSheets,
    changePasswordOpen,
    userProfileOpen,
    userMenuOpen,
    topSettingsMenuOpen,
    mobileMenuOpen,
    notifOpen,
    qrScannerOpen,
    qrModal,
    batchQrState.open,
    checklistModalState.open,
    itemFormOpen,
    roomFormOpen,
    fastInputOpen,
    detailItem,
    isAuthenticatedActive,
    userProfile,
    activeTab,
    perms.allowedTabs,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleUserGesture = () => {
      armExitGuard(true);
    };

    const handlePopState = () => {
      if (Capacitor.isNativePlatform()) return;
      if (allowBrowserExitRef.current || !isMobileDeviceOrApp()) return;
      exitGuardHasActivationRef.current = false;
      const result = backPressHandlerRef.current();
      if (result === 'handled_in_app') {
        armExitGuard(true);
      }
    };

    const handleCordovaBackButton = (event: Event) => {
      event.preventDefault();
      backPressHandlerRef.current();
    };

    const isNativeCapacitor = Capacitor.isNativePlatform();
    if (!isNativeCapacitor) {
      // Legacy browsers without navigator.userActivation can arm immediately on mount;
      // Chromium/modern mobile PWAs arm on first pointer/touch/key activation.
      armExitGuard(true);
      window.addEventListener('popstate', handlePopState);
      window.addEventListener('resize', handleUserGesture);
      window.addEventListener('pointerdown', handleUserGesture, { capture: true, passive: true });
      window.addEventListener('pointerup', handleUserGesture, { capture: true, passive: true });
      window.addEventListener('touchend', handleUserGesture, { capture: true, passive: true });
      window.addEventListener('click', handleUserGesture, { capture: true, passive: true });
      window.addEventListener('keydown', handleUserGesture, { capture: true, passive: true });
    }
    document.addEventListener('backbutton', handleCordovaBackButton);

    let capListenerHandle: { remove?: () => Promise<void> | void } | null = null;
    if (isNativeCapacitor) {
      Promise.resolve(
        CapacitorApp.addListener('backButton', () => {
          backPressHandlerRef.current();
        })
      )
        .then((handle) => {
          if (handle) capListenerHandle = handle;
        })
        .catch(() => {});
    }

    return () => {
      if (exitGuardTimeoutRef.current !== null) {
        window.clearTimeout(exitGuardTimeoutRef.current);
      }
      if (!isNativeCapacitor) {
        window.removeEventListener('popstate', handlePopState);
        window.removeEventListener('resize', handleUserGesture);
        window.removeEventListener('pointerdown', handleUserGesture, true);
        window.removeEventListener('pointerup', handleUserGesture, true);
        window.removeEventListener('touchend', handleUserGesture, true);
        window.removeEventListener('click', handleUserGesture, true);
        window.removeEventListener('keydown', handleUserGesture, true);
      }
      document.removeEventListener('backbutton', handleCordovaBackButton);
      if (capListenerHandle && typeof capListenerHandle.remove === 'function') {
        Promise.resolve(capListenerHandle.remove()).catch(() => {});
      }
    };
  }, [armExitGuard]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-6">
        <div className="text-center space-y-3">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-3 border-[#00529B] border-t-transparent" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Memuat aplikasi &amp; database Spreadsheet...
          </p>
        </div>
      </div>
    );
  }

  const exitAppModalNode = confirmExitAppOpen ? (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 no-print"
      onClick={handleCancelExitApp}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-app-modal-title"
        className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 shrink-0 border border-rose-200 dark:border-rose-800">
              <LogOut className="h-5 w-5" />
            </div>
            <h3
              id="exit-app-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Tutup Aplikasi?
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCancelExitApp}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Tutup konfirmasi keluar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Apakah Anda yakin ingin menutup dan keluar dari aplikasi <strong>{settings.appName}</strong>?
          Data lokal Anda tetap tersimpan aman di perangkat.
        </p>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCancelExitApp}
            className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Batal (Tetap di Aplikasi)
          </button>
          <button
            type="button"
            onClick={handleConfirmExitApp}
            className="min-h-[44px] w-full sm:w-auto rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Ya, Tutup Aplikasi
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const logoutModalNode = confirmLogoutOpen ? (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 no-print"
      onClick={() => setConfirmLogoutOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0 border border-amber-200 dark:border-amber-800">
              <LogOut className="h-5 w-5" />
            </div>
            <h3
              id="logout-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100"
            >
              Keluar dari Akun?
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Tutup konfirmasi keluar akun"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Anda akan keluar dari sesi akun{' '}
          <strong>{sessionUser?.displayName || sessionUser?.email || 'aktif'}</strong> dan
          kembali ke halaman Login.
        </p>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(false)}
            className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] w-full sm:w-auto rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Ya, Keluar Akun
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const syncLockOverlayNode = syncingSheets ? (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-labelledby="sync-lock-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 no-print select-none animate-fadeIn"
    >
      <div className="w-full max-w-sm rounded-2xl border border-blue-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl text-center space-y-5">
        {/* Animated Halo + Orbital Ring + Floating Cloud Icon */}
        <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-1 rounded-full bg-blue-400/25 dark:bg-blue-500/20 animate-[syncPulseRing_1.8s_cubic-bezier(0,0,0.2,1)_infinite]" />
          <span className="absolute inset-0 rounded-full border-2 border-dashed border-blue-300/80 dark:border-blue-500/40 animate-[spin_5s_linear_infinite]" />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00529B] to-[#003B73] text-white shadow-lg shadow-blue-900/25 animate-[syncFloat_1.8s_ease-in-out_infinite]">
            {syncingSheets === 'pull' ? (
              <CloudDownload className="h-7 w-7" />
            ) : (
              <CloudUpload className="h-7 w-7" />
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <h3
            id="sync-lock-title"
            className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100"
          >
            {syncingSheets === 'pull'
              ? 'Sedang Menarik Data dari Database...'
              : 'Sedang Mengirim Data ke Database...'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Mohon tunggu dan jangan menutup halaman atau melakukan aksi lain hingga proses sinkronisasi selesai.
          </p>
        </div>

        {/* Visual Data-Transfer Flow & Sliding Progress Bar */}
        <div className="rounded-xl border border-blue-100 dark:border-slate-800 bg-blue-50/50 dark:bg-slate-800/70 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span
              className={`inline-flex items-center gap-1.5 ${
                syncingSheets === 'push'
                  ? 'text-[#00529B] dark:text-blue-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Laptop className="h-3.5 w-3.5 shrink-0" />
              <span>Perangkat</span>
            </span>

            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#00529B] dark:bg-blue-400 animate-bounce"
                style={{ animationDelay: '0ms' }}
              />
              <span
                className="h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-sky-400 animate-bounce"
                style={{ animationDelay: '150ms' }}
              />
              <span
                className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-cyan-300 animate-bounce"
                style={{ animationDelay: '300ms' }}
              />
            </div>

            <span
              className={`inline-flex items-center gap-1.5 ${
                syncingSheets === 'pull'
                  ? 'text-[#00529B] dark:text-blue-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>Database</span>
              <Database className="h-3.5 w-3.5 shrink-0" />
            </span>
          </div>

          <div className="relative h-2 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-slate-700">
            <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-[#00529B] via-sky-500 to-[#00529B] dark:from-blue-500 dark:via-cyan-400 dark:to-blue-500 animate-[syncProgressSlide_1.35s_ease-in-out_infinite]" />
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-[#00529B] dark:text-blue-300">
          <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
          <span>
            {syncingSheets === 'pull'
              ? 'Menyelaraskan data terbaru ke perangkat...'
              : 'Mengunggah & memverifikasi data ke cloud...'}
          </span>
        </div>
      </div>
    </div>
  ) : null;

  if (!isAuthenticatedActive || !userProfile) {
    return (
      <PullToRefresh
        onRefresh={handlePullRefresh}
        disabled={confirmExitAppOpen || confirmLogoutOpen || Boolean(syncingSheets)}
      >
        <AuthScreen
          settings={settings}
          users={users}
          pendingUser={pendingUser}
          onLoginSuccess={handleLoginSuccess}
          onBootstrapAdmin={handleBootstrapAdmin}
          onRegisterUser={handleRegisterUser}
          onConnectSpreadsheet={handleConnectSpreadsheetFromAuth}
          onDisconnectSpreadsheet={handleDisconnectSpreadsheetFromAuth}
          onRefreshUsersFromSheet={handleRefreshUsersFromSheet}
          onLogoutPending={handleRequestLogout}
        />
        {exitAppModalNode}
        {logoutModalNode}
        {syncLockOverlayNode}
        {toast && (
          <div
            role="status"
            className={`no-print fixed top-4 inset-x-3 sm:inset-x-auto sm:right-4 z-[80] flex max-w-md mx-auto sm:mx-0 items-start justify-between gap-2.5 rounded-xl border bg-white dark:bg-slate-900 px-4 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100 shadow-lg ${
              toast.type === 'error'
                ? 'border-rose-300 dark:border-rose-800'
                : toast.type === 'info'
                  ? 'border-sky-200 dark:border-sky-800'
                  : 'border-emerald-200 dark:border-emerald-800'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {toast.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              ) : toast.type === 'info' ? (
                <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              )}
              <span className="leading-relaxed break-words">{toast.msg}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="shrink-0 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </PullToRefresh>
    );
  }

  const currentRoleMeta = ROLE_META[userProfile.role];
  const isAnyModalOpen =
    Boolean(syncingSheets) ||
    itemFormOpen ||
    Boolean(detailItem) ||
    roomFormOpen ||
    fastInputOpen ||
    Boolean(qrModal) ||
    qrScannerOpen ||
    batchQrState.open ||
    checklistModalState.open ||
    notifOpen ||
    activeTab === 'sheets' ||
    confirmPullSheets ||
    changePasswordOpen ||
    userProfileOpen ||
    userMenuOpen ||
    topSettingsMenuOpen ||
    Boolean(confirmDelete) ||
    confirmExitAppOpen ||
    confirmLogoutOpen ||
    mobileMenuOpen;

  const isSheetConnected =
    Boolean(settings.spreadsheetId) || isValidAppsScriptUrl(settings.appsScriptUrl || '');
  const canAutoSync =
    isSheetConnected &&
    (isValidAppsScriptUrl(settings.appsScriptUrl || '') || Boolean(getAccessToken()));

  return (
    <PullToRefresh onRefresh={handlePullRefresh} disabled={isAnyModalOpen}>
      <div
        className={`min-h-screen ${TAB_THEME[activeTab].pageBg} dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-24 lg:pb-0 transition-colors duration-200`}
      >
        {/* Mobile Slide-Over Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-xs lg:hidden no-print"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Desktop Left Sidebar + Main Wrapper */}
        <div className={`lg:flex lg:min-h-screen ${batchQrState.open || qrModal ? 'no-print' : ''}`}>
          <aside
            aria-label="Menu samping"
            className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white shadow-xl lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:shadow-none lg:translate-x-0 transition-[transform,width,opacity] duration-200 ease-out no-print ${
              mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            } ${
              sidebarOpen
                ? 'lg:w-64 lg:opacity-100'
                : 'lg:w-0 lg:overflow-hidden lg:border-r-0 lg:opacity-0 lg:pointer-events-none'
            }`}
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-3.5 py-3.5">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-xl p-1 -m-1 hover:bg-slate-50 transition-colors"
                title="Kembali ke Dashboard"
              >
                <BrandLogo
                  logoDataUrl={settings.customLogo}
                  appName={settings.appName}
                  size="xl"
                />
                <span className="min-w-0 flex-1 flex flex-col justify-center">
                  <span className="text-base font-extrabold text-slate-900 leading-tight whitespace-normal break-words">
                    {settings.appName}
                  </span>
                  <span className="text-[10px] font-semibold text-[#00529B] leading-snug whitespace-normal break-words">
                    {APP_EXPANSION}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={toggleDesktopSidebar}
                className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors mt-0.5"
                aria-label="Tutup menu samping"
                title="Tutup Menu Samping"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                aria-label="Tutup menu samping"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sidebar Spreadsheet Sync Info Card (Above Pindai QR) */}
            <div className="px-3 pt-3 pb-2 space-y-2.5">
              <div className="rounded-xl border border-blue-200/80 dark:border-slate-700 bg-blue-50/50 dark:bg-slate-800/70 p-3 space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                    <Clock className="h-3.5 w-3.5 text-[#00529B] shrink-0" />
                    <span>Sinkronisasi Sheet</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border whitespace-nowrap ${
                      isSheetConnected
                        ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
                        : 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        isSheetConnected ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span>
                      {isSheetConnected
                        ? canAutoSync
                          ? autoSyncMinutes > 0
                            ? `Auto ${autoSyncMinutes >= 60 && autoSyncMinutes % 60 === 0 ? `${autoSyncMinutes / 60}j` : `${autoSyncMinutes}m`}`
                            : 'Manual'
                          : 'Terhubung'
                        : 'Belum Terhubung'}
                    </span>
                  </span>
                </div>

                <div className="space-y-0.5 text-[10px] leading-snug">
                  <p className="flex items-center justify-between gap-1">
                    <span className="text-slate-500 dark:text-slate-400">Hari Ini:</span>
                    <strong className="font-semibold text-slate-800 dark:text-slate-100 text-right">
                      {formatDateID(todayISO())}
                    </strong>
                  </p>
                  <p className="flex items-center justify-between gap-1">
                    <span className="text-slate-500 dark:text-slate-400">Sinkron:</span>
                    <strong className="font-medium text-slate-800 dark:text-slate-100 text-right">
                      {settings.lastSyncedAt
                        ? new Date(settings.lastSyncedAt).toLocaleString('id-ID', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })
                        : 'Belum pernah'}
                    </strong>
                  </p>
                  <p className="flex items-center justify-between gap-1 pt-0.5">
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Camera className="h-3 w-3 text-[#00529B]" />
                      <span>Foto ke Drive:</span>
                    </span>
                    <strong
                      className={`font-mono-tabular font-bold text-right ${
                        photoSyncStats.readyToSendCount > 0
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {photoSyncStats.readyToSendCount > 0
                        ? `Siap dikirim ${photoSyncStats.readyToSendCount} foto`
                        : `${photoSyncStats.syncedDriveCount} di Drive`}
                    </strong>
                  </p>
                </div>

                {photoSyncStats.readyToSendCount > 0 && isSheetConnected && (
                  <button
                    type="button"
                    disabled={syncingPhotos || Boolean(syncingSheets)}
                    onClick={() =>
                      perms.canManageGoogleSheets
                        ? void handleHeaderPushSheets()
                        : void handleSyncPendingPhotosToDrive()
                    }
                    className="flex min-h-[30px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#00529B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#003B73] disabled:opacity-60 transition-colors"
                  >
                    <CloudUpload className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {syncingPhotos || syncingSheets === 'push'
                        ? 'Mengirim...'
                        : perms.canManageGoogleSheets
                        ? `Kirim ke Sheets (+${photoSyncStats.readyToSendCount} Foto)`
                        : `Kirim ${photoSyncStats.readyToSendCount} Foto ke Drive`}
                    </span>
                  </button>
                )}

                {perms.canManageGoogleSheets && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('sheets')}
                    className="flex min-h-[32px] w-full items-center justify-center gap-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2.5 py-1 text-[11px] font-semibold text-blue-900 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                  >
                    <Sheet className="h-3.5 w-3.5 shrink-0" />
                    <span>Kelola Link Sheet</span>
                  </button>
                )}
              </div>

              {perms.allowedTabs.includes('items') && (
                <button
                  type="button"
                  onClick={() => {
                    setQrScannerOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 text-xs font-semibold text-[#00529B] hover:bg-blue-100/80 transition-colors"
                >
                  <QrCode className="h-4 w-4 text-[#00529B]" />
                  <span>Pindai QR</span>
                </button>
              )}
            </div>

            <nav className="flex-1 space-y-1.5 px-3 pb-4 overflow-y-auto pt-1">
              {visibleNavItems.map((nav) => {
                const Icon = nav.icon;
                const active = activeTab === nav.id;
                const style = TAB_THEME[nav.id];
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => handleNavigate(nav.id)}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-colors whitespace-normal break-words text-left ${
                      active
                        ? style.activeNav
                        : `text-slate-700 ${style.idleNavHover}`
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        active ? style.activeIconWrap : style.idleIconWrap
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 leading-snug">{nav.label}</span>
                  </button>
                );
              })}

              {visibleSettingsSubItems.length > 0 && (
                <div className="space-y-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setSettingsMenuOpen((prev) => !prev)}
                    aria-expanded={settingsMenuOpen}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-colors whitespace-normal break-words text-left ${
                      isSettingsSubActive
                        ? 'bg-rose-50 text-rose-900 border border-rose-200 shadow-2xs'
                        : 'text-slate-700 hover:bg-rose-50/50 hover:text-rose-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          isSettingsSubActive
                            ? 'bg-rose-600 text-white'
                            : 'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}
                      >
                        <Settings className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 leading-snug">Pengaturan</span>
                    </span>
                    {settingsMenuOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-rose-500" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>

                  {settingsMenuOpen && (
                    <div className="ml-3.5 pl-2.5 border-l border-slate-200 space-y-1">
                      {visibleSettingsSubItems.map((sub) => {
                        const SubIcon = sub.icon;
                        const active = activeTab === sub.id;
                        const style = TAB_THEME[sub.id];
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleNavigate(sub.id)}
                            className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-normal break-words text-left ${
                              active
                                ? style.activeNav
                                : `text-slate-600 ${style.idleNavHover}`
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                active ? style.activeIconWrap : style.idleIconWrap
                              }`}
                            >
                              <SubIcon className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 leading-snug">{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {perms.allowedTabs.includes('guide') && (
                <button
                  type="button"
                  onClick={() => handleNavigate('guide')}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-colors whitespace-normal break-words text-left ${
                    activeTab === 'guide'
                      ? TAB_THEME.guide.activeNav
                      : `text-slate-700 ${TAB_THEME.guide.idleNavHover}`
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      activeTab === 'guide'
                        ? TAB_THEME.guide.activeIconWrap
                        : TAB_THEME.guide.idleIconWrap
                    }`}
                  >
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 leading-snug">Buku Panduan</span>
                </button>
              )}

            </nav>

            {perms.allowedTabs.includes('about') && (
              <div className="border-t border-slate-100 p-3">
                <button
                  type="button"
                  onClick={() => handleNavigate('about')}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-colors whitespace-normal break-words text-left ${
                    activeTab === 'about'
                      ? TAB_THEME.about.activeNav
                      : `text-slate-700 ${TAB_THEME.about.idleNavHover}`
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      activeTab === 'about'
                        ? TAB_THEME.about.activeIconWrap
                        : TAB_THEME.about.idleIconWrap
                    }`}
                  >
                    <Info className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 leading-snug">Tentang Aplikasi</span>
                </button>
              </div>
            )}
          </aside>

          {/* Clickable Top-Right User Account Dropdown */}
          {userMenuOpen && (
            <div
              ref={userMenuDropdownRef}
              role="menu"
              aria-label="Informasi pengguna dan akun"
              className="fixed top-[60px] right-3 lg:top-[68px] lg:right-8 z-50 w-72 max-w-[calc(100vw-24px)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-xl space-y-3 no-print"
            >
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  setUserProfileOpen(true);
                }}
                className="flex w-full items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 p-1.5 -m-1.5 transition-colors"
                title="Buka Profil Pengguna"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#00529B] dark:text-blue-300 font-bold text-sm">
                    {(userProfile.displayName || userProfile.email || 'U')
                      .slice(0, 1)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {userProfile.displayName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {userProfile.email}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${currentRoleMeta.badgeClass}`}
                >
                  {currentRoleMeta.shortLabel}
                </span>
              </button>

              <div className="space-y-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setUserProfileOpen(true);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3 text-xs font-semibold text-blue-900 dark:text-blue-200 hover:bg-blue-100/70 transition-colors"
                >
                  <UserCheck className="h-4 w-4 text-[#00529B] shrink-0" />
                  <span>Profil Pengguna</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
                    setUserMenuOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 text-amber-500 shrink-0" />
                    ) : (
                      <Moon className="h-4 w-4 text-[#00529B] shrink-0" />
                    )}
                    <span>Tema: {theme === 'dark' ? 'Gelap' : 'Terang (Putih)'}</span>
                  </span>
                  <span className="rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                    Ganti
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setChangePasswordOpen(true);
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition-colors"
                >
                  <KeyRound className="h-4 w-4 text-[#00529B] shrink-0" />
                  <span>Ubah Password</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleRequestLogout}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/40 px-3 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100/70 transition-colors"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Keluar Akun</span>
                </button>
              </div>
            </div>
          )}

          {/* Clickable Top-Right Settings Dropdown */}
          {topSettingsMenuOpen && visibleSettingsSubItems.length > 0 && (
            <div
              ref={topSettingsDropdownRef}
              role="menu"
              aria-label="Menu Pengaturan"
              className="fixed top-[60px] right-3 lg:top-[68px] lg:right-20 z-50 w-64 max-w-[calc(100vw-24px)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 shadow-xl space-y-1 no-print"
            >
              <div className="flex items-center gap-2 px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                <Settings className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                  Menu Pengaturan
                </span>
              </div>
              {visibleSettingsSubItems.map((sub) => {
                const SubIcon = sub.icon;
                const active = activeTab === sub.id;
                const style = TAB_THEME[sub.id];
                return (
                  <button
                    key={sub.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleNavigate(sub.id)}
                    className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-normal break-words text-left ${
                      active
                        ? style.activeNav
                        : `text-slate-700 dark:text-slate-200 ${style.idleNavHover}`
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                        active ? style.activeIconWrap : style.idleIconWrap
                      }`}
                    >
                      <SubIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 leading-snug">{sub.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Main Content Area */}
          <div className="flex-1 min-w-0 overflow-x-clip lg:h-screen lg:overflow-y-auto flex flex-col">
            {/* Mobile Compact Sticky Top Header */}
            <header className="sticky top-0 z-30 flex min-h-[60px] pt-safe items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-3.5 sm:px-5 py-3 backdrop-blur-md shadow-2xs lg:hidden no-print">
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setTopSettingsMenuOpen(false);
                    setMobileMenuOpen((prev) => !prev);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Buka atau tutup menu samping"
                  title="Menu Samping"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className="flex items-center gap-2 min-w-0 flex-1 text-left rounded-xl px-1 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Kembali ke Dashboard"
                >
                  <BrandLogo
                    logoDataUrl={settings.customLogo}
                    appName={settings.appName}
                    size="sm"
                  />
                  <span className="min-w-0 flex-1 flex flex-col leading-tight">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate leading-tight">
                      {settings.appName}
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate leading-tight">
                      {settings.schoolName}
                    </span>
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                    dbOnlineStatus === 'online'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                      : dbOnlineStatus === 'checking'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                      : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                  }`}
                  title={`${dbStatusDetail}${
                    dbLastCheckedAt
                      ? ` (Cek terakhir: ${new Date(dbLastCheckedAt).toLocaleTimeString('id-ID')})`
                      : ''
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      dbOnlineStatus === 'online'
                        ? 'bg-emerald-500'
                        : dbOnlineStatus === 'checking'
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-rose-500'
                    }`}
                  />
                  <span>
                    {dbOnlineStatus === 'online'
                      ? 'DB On'
                      : dbOnlineStatus === 'checking'
                      ? 'Cek'
                      : 'DB Off'}
                  </span>
                </div>

                {perms.canManageGoogleSheets && isSheetConnected && (
                  <>
                    <button
                      type="button"
                      disabled={Boolean(syncingSheets)}
                      onClick={handleHeaderPushSheets}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[#00529B] hover:bg-blue-50 disabled:opacity-60"
                      aria-label="Kirim ke Spreadsheet"
                      title="Kirim ke Spreadsheet"
                    >
                      <CloudUpload
                        className={`h-4 w-4 ${syncingSheets === 'push' ? 'animate-pulse' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(syncingSheets)}
                      onClick={handleHeaderPullSheets}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-blue-700 hover:bg-blue-50 disabled:opacity-60"
                      aria-label="Tarik dari Spreadsheet"
                      title="Tarik dari Spreadsheet"
                    >
                      <CloudDownload
                        className={`h-4 w-4 ${syncingSheets === 'pull' ? 'animate-bounce' : ''}`}
                      />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setTopSettingsMenuOpen(false);
                    setNotifOpen(true);
                  }}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-slate-800"
                  aria-label="Notifikasi Servis"
                  title="Notifikasi Servis"
                >
                  <Bell className="h-4 w-4" />
                  {dueMaintenanceItems.length > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono-tabular text-[10px] font-bold text-white">
                      {dueMaintenanceItems.length}
                    </span>
                  )}
                </button>

                {visibleSettingsSubItems.length > 0 && (
                  <button
                    ref={mobileSettingsTriggerRef}
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setTopSettingsMenuOpen((prev) => !prev);
                    }}
                    aria-expanded={topSettingsMenuOpen}
                    aria-label="Menu Pengaturan"
                    title="Pengaturan"
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors shrink-0 ${
                      topSettingsMenuOpen || isSettingsSubActive
                        ? 'border-blue-300 bg-blue-50 text-[#00529B]'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                )}

                <button
                  ref={mobileUserTriggerRef}
                  type="button"
                  onClick={() => {
                    setTopSettingsMenuOpen(false);
                    setUserMenuOpen((prev) => !prev);
                  }}
                  aria-expanded={userMenuOpen}
                  aria-label="Informasi Pengguna"
                  title={`${userProfile.displayName} (${currentRoleMeta.label})`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#00529B] dark:text-blue-300 hover:bg-slate-100 shrink-0"
                >
                  <UserIcon className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Desktop Sticky Top Bar */}
            <header className="sticky top-0 z-30 hidden lg:flex h-18 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-6 sm:px-8 py-4 backdrop-blur-md shadow-2xs no-print">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setTopSettingsMenuOpen(false);
                    toggleDesktopSidebar();
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
                  aria-label={sidebarOpen ? 'Tutup menu samping' : 'Buka menu samping'}
                  title={sidebarOpen ? 'Tutup Menu Samping' : 'Buka Menu Samping'}
                >
                  {sidebarOpen ? (
                    <PanelLeftClose className="h-4 w-4 text-slate-600" />
                  ) : (
                    <>
                      <PanelLeftOpen className="h-4 w-4 text-[#00529B]" />
                      <span>Menu</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className="flex items-center gap-2 min-w-0 rounded-xl px-2 py-1 -mx-2 hover:bg-slate-100 transition-colors text-left"
                  title="Kembali ke Dashboard"
                >
                  {!sidebarOpen && (
                    <>
                      <BrandLogo
                        logoDataUrl={settings.customLogo}
                        appName={settings.appName}
                        size="sm"
                      />
                      <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 whitespace-normal break-words leading-tight">
                        {settings.appName}
                      </span>
                      <span className="text-slate-300 shrink-0">·</span>
                    </>
                  )}
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 whitespace-normal break-words leading-tight">
                    {settings.schoolName}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold ${
                    dbOnlineStatus === 'online'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : dbOnlineStatus === 'checking'
                      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                  title={`${dbStatusDetail}${
                    dbLastCheckedAt
                      ? ` (Update otomatis tiap 1 menit · Terakhir: ${new Date(dbLastCheckedAt).toLocaleTimeString('id-ID')})`
                      : ' (Update otomatis tiap 1 menit)'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      dbOnlineStatus === 'online'
                        ? 'bg-emerald-500'
                        : dbOnlineStatus === 'checking'
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-rose-500'
                    }`}
                  />
                  <span>
                    {dbOnlineStatus === 'online'
                      ? 'Database Online'
                      : dbOnlineStatus === 'checking'
                      ? 'Cek DB...'
                      : 'Database Offline'}
                  </span>
                </div>

                {perms.canManageGoogleSheets && isSheetConnected && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(syncingSheets)}
                      onClick={handleHeaderPushSheets}
                      title="Kirim Data ke Spreadsheet"
                      aria-label="Kirim ke Spreadsheet"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-blue-700 bg-[#00529B] text-white hover:bg-[#003B73] disabled:opacity-60"
                    >
                      <CloudUpload
                        className={`h-4 w-4 ${syncingSheets === 'push' ? 'animate-bounce' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(syncingSheets)}
                      onClick={handleHeaderPullSheets}
                      title="Tarik Data dari Spreadsheet"
                      aria-label="Tarik dari Spreadsheet"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200 bg-white text-[#00529B] hover:bg-blue-50 disabled:opacity-60"
                    >
                      <CloudDownload
                        className={`h-4 w-4 ${syncingSheets === 'pull' ? 'animate-bounce' : ''}`}
                      />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setTopSettingsMenuOpen(false);
                    setNotifOpen(true);
                  }}
                  title="Notifikasi Servis"
                  aria-label="Notifikasi Servis"
                  className="relative inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100/70 transition-colors shrink-0"
                >
                  <Bell className="h-4 w-4 text-amber-600" />
                  {dueMaintenanceItems.length > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono-tabular text-[10px] font-bold text-white">
                      {dueMaintenanceItems.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setTopSettingsMenuOpen(false);
                    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
                  }}
                  title={
                    theme === 'dark'
                      ? 'Ubah ke Tema Terang (Putih)'
                      : 'Ubah ke Tema Gelap (Dark)'
                  }
                  aria-label="Ganti tema tampilan"
                  className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Moon className="h-4 w-4 text-[#00529B]" />
                  )}
                </button>

                {visibleSettingsSubItems.length > 0 && (
                  <button
                    ref={desktopSettingsTriggerRef}
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setTopSettingsMenuOpen((prev) => !prev);
                    }}
                    aria-expanded={topSettingsMenuOpen}
                    aria-label="Menu Pengaturan"
                    title="Menu Pengaturan"
                    className={`inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border transition-colors shrink-0 ${
                      topSettingsMenuOpen || isSettingsSubActive
                        ? 'border-blue-300 bg-blue-50 text-[#00529B]'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                )}

                <button
                  ref={desktopUserTriggerRef}
                  type="button"
                  onClick={() => {
                    setTopSettingsMenuOpen(false);
                    setUserMenuOpen((prev) => !prev);
                  }}
                  aria-expanded={userMenuOpen}
                  aria-label="Informasi Pengguna"
                  title={`${userProfile.displayName} (${currentRoleMeta.label})`}
                  className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#00529B] hover:bg-slate-100 transition-colors shrink-0"
                >
                  <UserIcon className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Active Page View */}
            <main className="w-full p-3.5 sm:p-5 lg:p-6">

              {activeTab === 'home' && (
                <DashboardView
                  settings={settings}
                  locations={locations}
                  items={items}
                  onNavigate={handleNavigate}
                  onSelectItem={(item) => setDetailItem(item)}
                  onOpenNotifications={() => setNotifOpen(true)}
                  onViewDamagedItems={() => {
                    if (!perms.allowedTabs.includes('items')) {
                      handleNavigate('reports');
                      return;
                    }
                    setRoomFilterId('ALL');
                    setConditionFilter('DAMAGED');
                    setMaintenanceFilter('ALL');
                    handleNavigate('items');
                  }}
                  onViewMaintenanceStatus={(status) => {
                    if (!perms.allowedTabs.includes('items')) {
                      handleNavigate('reports');
                      return;
                    }
                    setRoomFilterId('ALL');
                    setConditionFilter('ALL');
                    setMaintenanceFilter(status);
                    handleNavigate('items');
                  }}
                  onViewCondition={(condition) => {
                    if (!perms.allowedTabs.includes('items')) {
                      handleNavigate('reports');
                      return;
                    }
                    setRoomFilterId('ALL');
                    setConditionFilter(condition);
                    setMaintenanceFilter('ALL');
                    handleNavigate('items');
                  }}
                  canOpenAssets={perms.allowedTabs.includes('items')}
                  userRoleLabel={currentRoleMeta.label}
                />
              )}

              {activeTab === 'items' && perms.allowedTabs.includes('items') && (
                <InventoryView
                  items={items}
                  locations={locations}
                  itemCategories={settings.itemCategories}
                  roomCategories={settings.roomCategories}
                  reminderDaysBefore={settings.reminderDaysBefore}
                  searchQuery={globalSearchQuery}
                  searchField={searchField}
                  onSearchQueryChange={setGlobalSearchQuery}
                  onSearchFieldChange={setSearchField}
                  onOpenQRScanner={() => setQrScannerOpen(true)}
                  roomFilterId={roomFilterId}
                  onRoomFilterChange={setRoomFilterId}
                  conditionFilter={conditionFilter}
                  onConditionFilterChange={setConditionFilter}
                  maintenanceFilter={maintenanceFilter}
                  onMaintenanceFilterChange={setMaintenanceFilter}
                  onAddItem={() => {
                    setEditingItem(null);
                    setCopyItem(null);
                    setItemFormOpen(true);
                  }}
                  onOpenFastRoomInput={
                    perms.canWriteAssets
                      ? () => {
                          const selectedRoom =
                            roomFilterId !== 'ALL'
                              ? locationMap.get(roomFilterId) ?? null
                              : null;
                          setFastInputRoom(selectedRoom);
                          setFastInputOpen(true);
                        }
                      : undefined
                  }
                  onSelectItem={(item) => setDetailItem(item)}
                  onCopyItem={(item) => {
                    setEditingItem(null);
                    setCopyItem(item);
                    setItemFormOpen(true);
                  }}
                  onShowQR={(item) => {
                    const room = locationMap.get(item.locationId);
                    setQrModal({
                      title: item.name,
                      code: item.code,
                      foundationCode: item.foundationCode,
                      subtitle: `${room?.name ?? 'Tanpa Ruangan'} · ${item.quantity} ${item.unit}`,
                      typeLabel: 'Aset',
                    });
                  }}
                  onPrintMaintenanceCard={handlePrintMaintenanceCard}
                  onPrintBulkMaintenanceCards={handlePrintBulkMaintenanceCards}
                  onOpenBatchQR={(selectedItemIds) =>
                    setBatchQrState({
                      open: true,
                      scope: 'items',
                      roomId: roomFilterId,
                      selectedItemIds,
                    })
                  }
                  canDelete={perms.canDeleteAssets}
                  canBulkEdit={perms.canWriteAssets}
                  onBulkUpdateItems={handleBulkUpdateItems}
                  onBulkDeleteItems={handleBulkDeleteItems}
                  onRecordMaintenance={
                    perms.canWriteAssets ? handleRecordMaintenance : undefined
                  }
                  onExportExcelSuccess={(filename, exportedCount, scopeLabel) => {
                    recordActivity({
                      category: 'report',
                      action: 'Ekspor Excel Aset',
                      targetType: 'aset',
                      targetName: filename,
                      details: `Mengekspor ${exportedCount} entri aset (${scopeLabel}) ke format impor Excel (.xlsx)`,
                    });
                    showToast(
                      `Berhasil ekspor ${exportedCount} aset (${scopeLabel}) ke ${filename}`
                    );
                  }}
                  currentUserName={userProfile.displayName}
                  recentItemIds={recentItemIds}
                />
              )}

              {activeTab === 'locations' && perms.allowedTabs.includes('locations') && (
                <LocationsView
                  locations={locations}
                  items={items}
                  roomCategories={settings.roomCategories}
                  roomFloors={settings.roomFloors}
                  onAddRoom={() => {
                    setEditingRoom(null);
                    setCopyRoom(null);
                    setRoomFormOpen(true);
                  }}
                  onEditRoom={(room) => {
                    setCopyRoom(null);
                    setEditingRoom(room);
                    setRoomFormOpen(true);
                  }}
                  onCopyRoom={(room) => {
                    setEditingRoom(null);
                    setCopyRoom(room);
                    setRoomFormOpen(true);
                  }}
                  onDeleteRoom={handleRequestDeleteRoom}
                  onViewRoomItems={(roomId) => handleNavigate('items', roomId)}
                  onShowRoomQR={(room) => {
                    setQrModal({
                      title: room.name,
                      code: room.code,
                      subtitle: `${room.category} · ${room.floor}`,
                      typeLabel: 'Ruangan',
                    });
                  }}
                  onDownloadRoomPDF={handleDownloadRoomPDF}
                  onOpenQRScanner={() => setQrScannerOpen(true)}
                  onOpenBatchQR={() =>
                    setBatchQrState({
                      open: true,
                      scope: 'rooms',
                      roomId: 'ALL',
                    })
                  }
                  canDelete={perms.canDeleteAssets}
                  canBulkEdit={perms.canWriteAssets}
                  onBulkUpdateRooms={handleBulkUpdateRooms}
                  onBulkDeleteRooms={handleBulkDeleteRooms}
                  onDownloadCleanlinessChecklist={handleDownloadCleanlinessChecklist}
                  onOpenCleanlinessChecklistModal={() =>
                    setChecklistModalState({ open: true, scope: 'single', roomIds: [] })
                  }
                  onOpenChecklistForSelected={(roomIds) =>
                    setChecklistModalState({ open: true, scope: 'selected', roomIds })
                  }
                  onOpenChecklistForAll={() =>
                    setChecklistModalState({ open: true, scope: 'all', roomIds: [] })
                  }
                  recentRoomIds={recentRoomIds}
                />
              )}

              {activeTab === 'reports' && perms.allowedTabs.includes('reports') && (
                <ReportsView
                  settings={settings}
                  locations={locations}
                  items={items}
                  maintenanceLogs={maintenanceLogs}
                  onSaveSettings={handleSaveSettings}
                  onOpenBatchQR={() =>
                    setBatchQrState({
                      open: true,
                      scope: 'both',
                      roomId: 'ALL',
                    })
                  }
                  canEditSignatures={perms.canEditReportSignatures}
                  currentUser={userProfile}
                  users={users}
                  onOpenSheetsSettings={
                    perms.allowedTabs.includes('sheets')
                      ? () => handleNavigate('sheets')
                      : undefined
                  }
                  onOpenCleanlinessChecklistModal={() =>
                    setChecklistModalState({ open: true, scope: 'single', roomIds: [] })
                  }
                  onPrintBulkMaintenanceCards={handlePrintBulkMaintenanceCards}
                  onNotify={(msg, type) => showToast(msg, type ?? 'success')}
                  onRecordActivity={(entry) => recordActivity(entry)}
                />
              )}

              {activeTab === 'sheets' && perms.allowedTabs.includes('sheets') && (
                <GoogleSheetsView
                  settings={settings}
                  locations={locations}
                  items={items}
                  maintenanceLogs={maintenanceLogs}
                  activityLogs={activityLogs}
                  users={users}
                  onApplyDriveSyncResult={handleApplyDriveSyncResult}
                  onReplaceAllFromSheet={handleReplaceAllFromSheet}
                  onNotify={(msg, type) => showToast(msg, type ?? 'success')}
                  onSyncStateChange={setSyncingSheets}
                  onUpdateSettings={async (patch) => {
                    await handleSaveSettings({
                      ...settings,
                      ...patch,
                      updatedAt: new Date().toISOString(),
                    });
                  }}
                  onRecordActivity={(entry, opts) => recordActivity(entry, opts)}
                />
              )}

              {activeTab === 'backup' && perms.allowedTabs.includes('backup') && (
                <BackupRestoreView
                  settings={settings}
                  locations={locations}
                  items={items}
                  maintenanceLogs={maintenanceLogs}
                  activityLogs={activityLogs}
                  users={users}
                  lastBackupAt={lastBackupAt}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                  onClearAllToZero={handleClearAllToZero}
                  onResetTemplate={handleResetTemplate}
                  onClearActivityLogs={handleClearActivityLogs}
                  onOpenGoogleSheets={() => handleNavigate('sheets')}
                />
              )}

              {activeTab === 'settings' && perms.allowedTabs.includes('settings') && (
                <SettingsView
                  settings={settings}
                  itemCodes={items.map((i) => i.code)}
                  roomCodes={locations.map((l) => l.code)}
                  onSaveSettings={handleSaveSettings}
                  dueMaintenanceCount={dueMaintenanceItems.length}
                  onRunMaintenancePushCheck={() => runMaintenancePushCheck(true)}
                  onOpenAbout={() => handleNavigate('about')}
                  onOpenGuide={() => handleNavigate('guide')}
                  theme={theme}
                  onChangeTheme={setTheme}
                />
              )}

              {activeTab === 'signatures' && perms.allowedTabs.includes('signatures') && (
                <section className="space-y-6">
                  <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50/75 via-white to-white p-5 flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-600 text-white">
                      <FileSignature className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                        Pejabat Penandatangan &amp; Tanda Tangan Laporan
                      </h1>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        Atur pejabat sekolah beserta stempel QR atau gambar tanda tangan untuk seluruh laporan PDF resmi.
                      </p>
                    </div>
                  </div>

                  {sigError && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      <span>{sigError}</span>
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                    <ReportSignaturesEditor
                      value={signatureDraft}
                      schoolName={settings.schoolName}
                      onChange={(next) => {
                        setSigError(null);
                        setSignatureDraft(next);
                      }}
                      onError={(msg) => setSigError(msg)}
                    />

                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setSigError(null);
                          setSignatureDraft(settings.reportSignatures);
                        }}
                        className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Reset Perubahan
                      </button>
                      <button
                        type="button"
                        disabled={savingSignatures}
                        onClick={async () => {
                          setSavingSignatures(true);
                          setSigError(null);
                          try {
                            await handleSaveSettings({
                              ...settings,
                              reportSignatures: signatureDraft,
                              updatedAt: new Date().toISOString(),
                            });
                          } catch (err) {
                            setSigError(
                              err instanceof Error
                                ? err.message
                                : 'Gagal menyimpan pengaturan tanda tangan.'
                            );
                          } finally {
                            setSavingSignatures(false);
                          }
                        }}
                        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#00529B] px-5 text-xs font-bold text-white hover:bg-[#003B73] disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" />
                        <span>
                          {savingSignatures
                            ? 'Menyimpan...'
                            : 'Simpan Pejabat & Tanda Tangan'}
                        </span>
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {activeTab === 'users' && perms.allowedTabs.includes('users') && (
                <UserManagementView
                  currentUser={userProfile}
                  users={users}
                  spreadsheetId={settings.spreadsheetId}
                  appsScriptUrl={settings.appsScriptUrl}
                  canManageUsers={perms.canManageUsers}
                  canResetOtherUsersPassword={perms.canResetOtherUsersPassword}
                  onCreateUser={handleCreateUser}
                  onUpdateUser={handleUpdateUser}
                  onResetUserPassword={handleResetUserPassword}
                  onDeleteUser={handleDeleteUser}
                  onSyncUsersToSheet={
                    isSheetConnected ? handleSyncUsersToSheet : undefined
                  }
                  onNotify={showToast}
                />
              )}

              {activeTab === 'guide' && perms.allowedTabs.includes('guide') && (
                <UserGuideView settings={settings} />
              )}

              {activeTab === 'about' && perms.allowedTabs.includes('about') && (
                <AboutView
                  settings={settings}
                  onOpenGuide={() => handleNavigate('guide')}
                />
              )}
            </main>
          </div>
        </div>

        {/* Mobile Bottom Tab Navigation */}
        <nav
          aria-label="Navigasi utama"
          className={`fixed bottom-0 left-0 right-0 z-40 grid min-h-[60px] py-1 pb-safe ${mobileGridClass} border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-[0_-4px_16px_rgba(15,23,42,0.06)] lg:hidden no-print`}
        >
          {visibleNavItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            const style = TAB_THEME[nav.id];
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => handleNavigate(nav.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl mx-0.5 px-1 transition-colors ${
                  active
                    ? style.mobileActive
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className={`h-5 w-5 ${style.idleIcon}`} />
                <span className="max-w-full truncate px-0.5 text-[10.5px] font-semibold tracking-tight whitespace-nowrap">
                  {nav.mobileLabel ?? nav.label}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setUserMenuOpen(false);
              setTopSettingsMenuOpen(false);
              setMobileMenuOpen((prev) => !prev);
            }}
            aria-expanded={mobileMenuOpen}
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl mx-0.5 px-1 transition-colors ${
              mobileMenuOpen || isSettingsSubActive || activeTab === 'guide' || activeTab === 'about'
                ? 'text-rose-700 bg-rose-50/90 border border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Menu className="h-5 w-5 text-rose-600 dark:text-rose-400" />
            <span className="max-w-full truncate px-0.5 text-[10.5px] font-semibold tracking-tight whitespace-nowrap">
              Menu
            </span>
          </button>
        </nav>

        {/* Modals & Drawers */}
        {perms.canWriteAssets && (
          <ItemFormModal
            isOpen={itemFormOpen}
            onClose={() => {
              setItemFormOpen(false);
              setEditingItem(null);
              setCopyItem(null);
            }}
            onSave={handleSaveItem}
            onImportItems={handleImportItemsBatch}
            initialItem={editingItem}
            copyFromItem={copyItem}
            locations={locations}
            existingCodes={items.map((i) => i.code)}
            existingItems={items}
            defaultLocationId={roomFilterId !== 'ALL' ? roomFilterId : undefined}
            itemCategories={settings.itemCategories}
            itemCodePrefix={settings.itemCodePrefix ?? 'INV-SKL'}
            itemCodeCounter={settings.itemCodeCounter ?? 0}
            onAddItemCategory={perms.canEditSettings ? handleAddItemCategory : undefined}
          />
        )}

        {perms.canWriteAssets && (
          <RoomFastInputModal
            isOpen={fastInputOpen}
            onClose={() => {
              setFastInputOpen(false);
              setFastInputRoom(null);
            }}
            initialRoom={fastInputRoom}
            locations={locations}
            existingCodes={items.map((i) => i.code)}
            itemCategories={settings.itemCategories}
            itemCodePrefix={settings.itemCodePrefix ?? 'INV-SKL'}
            itemCodeCounter={settings.itemCodeCounter ?? 0}
            onSaveSingleItem={handleFastRoomSaveItem}
            onAddItemCategory={perms.canEditSettings ? handleAddItemCategory : undefined}
          />
        )}

        <ItemDetailModal
          item={detailItem}
          room={detailItem ? locationMap.get(detailItem.locationId) : undefined}
          logs={maintenanceLogs}
          reminderDaysBefore={settings.reminderDaysBefore}
          onClose={() => setDetailItem(null)}
          onEdit={(item) => {
            setCopyItem(null);
            setEditingItem(item);
            setItemFormOpen(true);
          }}
          onCopy={(item) => {
            setEditingItem(null);
            setCopyItem(item);
            setItemFormOpen(true);
          }}
          onDelete={handleRequestDeleteItem}
          onShowQR={(item) => {
            const room = locationMap.get(item.locationId);
            setQrModal({
              title: item.name,
              code: item.code,
              foundationCode: item.foundationCode,
              subtitle: `${room?.name ?? 'Tanpa Ruangan'} · ${item.quantity} ${item.unit}`,
              typeLabel: 'Aset',
            });
          }}
          onPrintMaintenanceCard={handlePrintMaintenanceCard}
          onUpdateItemPhoto={handleUpdateItemPhoto}
          onRecordMaintenance={handleRecordMaintenance}
          canEdit={perms.canWriteAssets}
          canDelete={perms.canDeleteAssets}
        />

        {perms.canWriteAssets && (
          <RoomFormModal
            isOpen={roomFormOpen}
            onClose={() => {
              setRoomFormOpen(false);
              setEditingRoom(null);
              setCopyRoom(null);
            }}
            onSave={handleSaveRoom}
            onImportRooms={handleImportRoomsBatch}
            initialRoom={editingRoom}
            copyFromRoom={copyRoom}
            existingCodes={locations.map((l) => l.code)}
            existingLocations={locations}
            roomCategories={settings.roomCategories}
            roomFloors={settings.roomFloors}
            existingFloors={locations.map((l) => l.floor)}
            roomCodePrefix={settings.roomCodePrefix ?? 'R'}
            roomCodeCounter={settings.roomCodeCounter ?? 0}
            onAddRoomCategory={perms.canEditSettings ? handleAddRoomCategory : undefined}
            onAddRoomFloor={perms.canEditSettings ? handleAddRoomFloor : undefined}
          />
        )}

        <QRLabelModal
          isOpen={!!qrModal}
          onClose={() => setQrModal(null)}
          title={qrModal?.title ?? ''}
          code={qrModal?.code ?? ''}
          foundationCode={qrModal?.foundationCode}
          subtitle={qrModal?.subtitle ?? ''}
          schoolName={settings.schoolName}
          typeLabel={qrModal?.typeLabel ?? 'Aset'}
        />

        <QRScannerModal
          isOpen={qrScannerOpen}
          onClose={() => setQrScannerOpen(false)}
          items={items}
          locations={locations}
          onFoundItem={(item) => {
            setDetailItem(item);
            showToast(
              `Aset ditemukan: ${item.name} (${item.code}${
                item.foundationCode?.trim()
                  ? ` · Kd. Yayasan: ${item.foundationCode.trim()}`
                  : ''
              })`
            );
          }}
          onFoundRoom={(room) => {
            setGlobalSearchQuery('');
            handleNavigate('items', room.id);
            showToast(`Menampilkan aset di ruangan ${room.name} (${room.code})`);
          }}
          onFallbackSearch={(codeQuery) => {
            setSearchField('all');
            setGlobalSearchQuery(codeQuery);
            handleNavigate('items');
          }}
        />

        <BatchQRPrintModal
          isOpen={batchQrState.open}
          onClose={() =>
            setBatchQrState((prev) => ({
              ...prev,
              open: false,
              selectedItemIds: undefined,
            }))
          }
          initialScope={batchQrState.scope}
          initialRoomFilterId={batchQrState.roomId}
          initialSelectedItemIds={batchQrState.selectedItemIds}
          items={items}
          locations={locations}
          settings={settings}
        />

        <RoomCleanlinessChecklistModal
          isOpen={checklistModalState.open}
          onClose={() =>
            setChecklistModalState((prev) => ({ ...prev, open: false }))
          }
          locations={locations}
          settings={settings}
          initialScope={checklistModalState.scope}
          initialSelectedRoomIds={checklistModalState.roomIds}
          onNotify={(msg, type) => showToast(msg, type ?? 'success')}
          onPrinted={(info) => {
            recordActivity({
              category: 'checklist',
              action:
                info.rooms.length > 1
                  ? 'Cetak Checklist Kebersihan Massal'
                  : 'Cetak Checklist Kebersihan Ruangan',
              targetType: 'Checklist A4',
              targetId: info.rooms.length === 1 ? info.rooms[0].id : undefined,
              targetName:
                info.rooms.length === 1
                  ? `${info.rooms[0].name} (${info.rooms[0].code})`
                  : `${info.rooms.length} Ruangan`,
              details: `Mencetak ${info.rooms.length} lembar checklist kebersihan (${info.templateLabel}) periode ${info.monthTitle} (${info.daysInMonth} hari) -> ${info.filename}.`,
            });
          }}
        />

        <NotificationDrawer
          isOpen={notifOpen}
          onClose={() => setNotifOpen(false)}
          items={items}
          locations={locations}
          reminderDaysBefore={settings.reminderDaysBefore}
          onSelectItem={(item) => setDetailItem(item)}
          onQuickCompleteMaintenance={handleQuickCompleteMaintenance}
          canQuickComplete={perms.canWriteAssets}
        />



        <ChangePasswordModal
          isOpen={changePasswordOpen}
          onClose={() => setChangePasswordOpen(false)}
          currentUser={userProfile}
          onChangePassword={handleChangeOwnPassword}
          onNotify={showToast}
        />

        <UserProfileModal
          isOpen={userProfileOpen}
          onClose={() => setUserProfileOpen(false)}
          userProfile={userProfile}
          settings={settings}
          onOpenChangePassword={() => setChangePasswordOpen(true)}
          onUpdateOwnProfile={handleUpdateOwnProfile}
        />

        {/* Pull From Spreadsheet Confirmation Modal */}
        {confirmPullSheets && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setConfirmPullSheets(false)}
          >
            <div
              className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-xl space-y-4 max-h-[92dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#00529B] shrink-0">
                    <CloudDownload className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Tarik Data dari Spreadsheet?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmPullSheets(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Data ruangan, aset, riwayat perawatan, pengaturan, daftar pengguna, serta <strong>foto aset dari Google Drive (<code>Foto_Aset</code>)</strong> di perangkat ini akan{' '}
                <strong>diperbarui dengan versi terbaru</strong> dari Google Spreadsheet{' '}
                <strong>{settings.spreadsheetTitle || ''}</strong>.
              </p>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmPullSheets(false)}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={executeHeaderPullSheets}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl bg-[#00529B] px-4 text-xs font-semibold text-white hover:bg-[#003B73]"
                >
                  Ya, Tarik Data &amp; Foto
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {confirmDelete && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <div
              className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-xl space-y-4 max-h-[92dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {confirmDelete.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {confirmDelete.description}
              </p>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          </div>
        )}

        {exitAppModalNode}
        {logoutModalNode}
        {syncLockOverlayNode}

        {/* Toast Feedback */}
        {toast && (
          <div
            role="status"
            className={`no-print fixed top-16 lg:top-5 inset-x-3 sm:inset-x-auto sm:right-4 z-50 flex max-w-md mx-auto sm:mx-0 items-start justify-between gap-2.5 rounded-xl border bg-white dark:bg-slate-900 px-4 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100 shadow-lg ${
              toast.type === 'error'
                ? 'border-rose-300 dark:border-rose-800'
                : toast.type === 'info'
                  ? 'border-sky-200 dark:border-sky-800'
                  : 'border-emerald-200 dark:border-emerald-800'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0">
              {toast.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              ) : toast.type === 'info' ? (
                <Info className="h-4 w-4 shrink-0 text-sky-600 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              )}
              <span className="leading-relaxed break-words">{toast.msg}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="shrink-0 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <OfflineIndicator />
      </div>
    </PullToRefresh>
  );
}

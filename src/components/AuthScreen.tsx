import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Link2,
  LogIn,
  LogOut,
  MessageSquare,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Trash2,
  Unlink,
  UserPlus,
  X,
} from 'lucide-react';
import { AppSettings, StoredUserRecord } from '../types/inventory';
import { authenticateSpreadsheetUser } from '../lib/authService';
import { extractSpreadsheetId } from '../lib/googleSheets';
import {
  APPS_SCRIPT_CODE_GS,
  isValidAppsScriptUrl,
} from '../lib/appsScriptTemplate';
import {
  resolveAppsScriptInput,
  resolveSpreadsheetInput,
} from '../lib/shortLink';
import {
  clearStoredWaGatewayConfig,
  getStoredWaGatewayConfig,
  isValidGatewayUrl,
  saveStoredWaGatewayConfig,
  WA_GATEWAY_PRESETS,
  WaGatewayProvider,
} from '../lib/waGatewayConfig';
import { DEFAULT_LOGO_PATH } from '../data/seedData';

interface AuthScreenProps {
  settings: AppSettings;
  users: StoredUserRecord[];
  pendingUser: StoredUserRecord | null;
  onLoginSuccess: (
    user: StoredUserRecord,
    upgradedHash?: string
  ) => Promise<void>;
  onBootstrapAdmin: (payload: {
    displayName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  }) => Promise<void>;
  onRegisterUser: (payload: {
    displayName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  }) => Promise<{ user: StoredUserRecord; syncError?: string }>;
  onConnectSpreadsheet: (payload: {
    spreadsheetId: string | null;
    appsScriptUrl: string | null;
  }) => Promise<{ userCount: number }>;
  onDisconnectSpreadsheet: () => Promise<void>;
  onRefreshUsersFromSheet: () => Promise<StoredUserRecord[]>;
  onLogoutPending: () => void;
}

type AuthMode = 'login' | 'register' | 'connect' | 'setup' | 'wagateway';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  settings,
  users,
  pendingUser,
  onLoginSuccess,
  onBootstrapAdmin,
  onRegisterUser,
  onConnectSpreadsheet,
  onDisconnectSpreadsheet,
  onRefreshUsersFromSheet,
  onLogoutPending,
}) => {
  const hasExistingUsers = users.length > 0;
  const isSheetConnected = Boolean(settings.spreadsheetId || settings.appsScriptUrl);
  const rawAutoSync = Number(settings.autoSyncMinutes);
  const autoSyncMinutes = Number.isFinite(rawAutoSync)
    ? Math.max(0, Math.min(10080, Math.round(rawAutoSync)))
    : 5;
  const rightPanelRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<AuthMode>(() =>
    users.length === 0 && !settings.spreadsheetId && !settings.appsScriptUrl
      ? 'setup'
      : 'login'
  );
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [sheetLinkInput, setSheetLinkInput] = useState(
    settings.spreadsheetId
      ? settings.spreadsheetId === '1xpsU04z91VYnOVeHaB5Ap6Nkgp5gwMzuaWDRK-NEeKI'
        ? 'https://s.id/db-mast3r'
        : `https://docs.google.com/spreadsheets/d/${settings.spreadsheetId}/edit`
      : 'https://s.id/db-mast3r'
  );
  const [appsScriptInput, setAppsScriptInput] = useState(
    settings.appsScriptUrl
      ? settings.appsScriptUrl.includes('AKfycbzluIDq6vX9OEPGHW4Ub5alemtZXNCB6-yr8KErI4dEuDkYzi6RZyQzCTq1ZiLVGDnpYg')
        ? 'https://s.id/gs-mast3r'
        : settings.appsScriptUrl
      : 'https://s.id/gs-mast3r'
  );

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showScriptPanel, setShowScriptPanel] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const [waProvider, setWaProvider] = useState<WaGatewayProvider>(
    () => getStoredWaGatewayConfig().provider
  );
  const [waGatewayUrl, setWaGatewayUrl] = useState<string>(
    () => getStoredWaGatewayConfig().url
  );
  const [waGatewayToken, setWaGatewayToken] = useState<string>(
    () => getStoredWaGatewayConfig().token
  );
  const [isWaGatewaySaved, setIsWaGatewaySaved] = useState<boolean>(() => {
    const cfg = getStoredWaGatewayConfig();
    return isValidGatewayUrl(cfg.url) && Boolean(cfg.token.trim());
  });
  const [showWaToken, setShowWaToken] = useState(false);
  const isWaGatewayConfigured =
    isValidGatewayUrl(waGatewayUrl) && Boolean(waGatewayToken.trim());

  const autoPulledRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    if (
      !autoPulledRef.current &&
      users.length === 0 &&
      (settings.spreadsheetId || settings.appsScriptUrl)
    ) {
      autoPulledRef.current = true;
      onRefreshUsersFromSheet()
        .then((latest) => {
          if (isMounted && latest.length > 0) {
            setInfoMsg(
              `Terhubung ke database https://s.id/db-mast3r (memuat ${latest.length} akun pengguna).`
            );
          }
        })
        .catch(() => {
          // Abaikan jika offline / koneksi lambat
        });
    }
    return () => {
      isMounted = false;
    };
  }, [users.length, settings.spreadsheetId, settings.appsScriptUrl, onRefreshUsersFromSheet]);

  useEffect(() => {
    if (hasExistingUsers && mode === 'setup') {
      setMode('login');
    }
  }, [hasExistingUsers, mode]);

  useEffect(() => {
    setSheetLinkInput(
      settings.spreadsheetId
        ? settings.spreadsheetId === '1xpsU04z91VYnOVeHaB5Ap6Nkgp5gwMzuaWDRK-NEeKI'
          ? 'https://s.id/db-mast3r'
          : `https://docs.google.com/spreadsheets/d/${settings.spreadsheetId}/edit`
        : 'https://s.id/db-mast3r'
    );
    setAppsScriptInput(
      settings.appsScriptUrl
        ? settings.appsScriptUrl.includes('AKfycbzluIDq6vX9OEPGHW4Ub5alemtZXNCB6-yr8KErI4dEuDkYzi6RZyQzCTq1ZiLVGDnpYg')
          ? 'https://s.id/gs-mast3r'
          : settings.appsScriptUrl
        : 'https://s.id/gs-mast3r'
    );
  }, [settings.spreadsheetId, settings.appsScriptUrl]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = window.setTimeout(() => setErrorMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [errorMsg]);

  useEffect(() => {
    if (!infoMsg) return;
    const t = window.setTimeout(() => setInfoMsg(null), 5000);
    return () => window.clearTimeout(t);
  }, [infoMsg]);

  const handleToggleConnectFromStatus = () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setConfirmDisconnect(false);
    if (mode === 'connect') {
      setMode('login');
      return;
    }
    setMode('connect');
    window.setTimeout(() => {
      rightPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleToggleWaGatewayFromStatus = () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (mode === 'wagateway') {
      setMode('login');
      return;
    }
    setMode('wagateway');
    window.setTimeout(() => {
      rightPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      let candidateUsers = users;
      if (
        (settings.spreadsheetId || isValidAppsScriptUrl(settings.appsScriptUrl || '')) &&
        candidateUsers.length === 0
      ) {
        try {
          const refreshed = await onRefreshUsersFromSheet();
          if (refreshed.length > 0) candidateUsers = refreshed;
        } catch {
          // Proceed with local cached users if offline
        }
      }

      const { user, upgradedHash } = await authenticateSpreadsheetUser(
        email,
        password,
        candidateUsers
      );
      await onLoginSuccess(user, upgradedHash);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!displayName.trim()) {
      setErrorMsg('Nama lengkap wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setBusy(true);
    try {
      const regRes = await onRegisterUser({
        displayName: displayName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phoneNumber: phoneNumber.trim(),
      });
      await onLoginSuccess(regRes.user);
      if (regRes.syncError) {
        setErrorMsg(
          `Akun terdaftar di perangkat ini, namun gagal otomatis masuk ke tab Pengguna Google Sheets: ${regRes.syncError}`
        );
      } else {
        setInfoMsg(
          'Akun berhasil didaftarkan. Menunggu penetapan Role oleh Admin di tab Pengguna Spreadsheet / AppSheet.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mendaftarkan akun.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!displayName.trim()) {
      setErrorMsg('Nama lengkap Admin wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi Admin minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setBusy(true);
    try {
      await onBootstrapAdmin({
        displayName: displayName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phoneNumber: phoneNumber.trim(),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat akun Admin awal.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConnectSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const rawSheet = sheetLinkInput.trim();
    const rawScript = appsScriptInput.trim();

    if (!rawSheet && !rawScript) {
      setErrorMsg(
        'Masukkan link Google Spreadsheet, short link (seperti s.id/...), atau URL Google Apps Script Web App.'
      );
      return;
    }

    setBusy(true);
    try {
      let parsedId: string | null = null;
      if (rawSheet) {
        const resolvedSheet = await resolveSpreadsheetInput(rawSheet);
        parsedId = resolvedSheet.spreadsheetId || null;
        if (!parsedId || parsedId.length < 10) {
          throw new Error(
            'Link Google Spreadsheet tidak valid. Tempel link Google Sheets, ID Spreadsheet, atau short link (mis. s.id/...).'
          );
        }
        if (resolvedSheet.resolvedUrl) {
          setSheetLinkInput(`https://docs.google.com/spreadsheets/d/${parsedId}/edit`);
        }
      }

      let cleanScript: string | null = null;
      if (rawScript) {
        const resolvedScript = await resolveAppsScriptInput(rawScript);
        cleanScript = resolvedScript.appsScriptUrl || null;
        if (resolvedScript.wasShortLink && cleanScript) {
          setAppsScriptInput(cleanScript);
        }
      }

      const result = await onConnectSpreadsheet({
        spreadsheetId: parsedId,
        appsScriptUrl: cleanScript,
      });
      setInfoMsg(
        result.userCount > 0
          ? `Terhubung! ${result.userCount} akun pengguna ditemukan di tab Pengguna Spreadsheet. Silakan masuk.`
          : 'Spreadsheet berhasil dihubungkan. Jika belum ada akun Admin, buat akun Admin pertama atau tambahkan di tab Pengguna.'
      );
      setMode(result.userCount > 0 ? 'login' : 'setup');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungkan ke Google Spreadsheet / AppSheet.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnectSheet = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      await onDisconnectSpreadsheet();
      setSheetLinkInput('');
      setAppsScriptInput('');
      setConfirmDisconnect(false);
      setInfoMsg(
        'Koneksi Google Spreadsheet dan URL Apps Script berhasil diputuskan.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal memutuskan koneksi Spreadsheet.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyScript = async () => {
    setErrorMsg(null);
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE_GS);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setErrorMsg(
        'Gagal menyalin otomatis. Silakan blok kode di kotak skrip lalu salin secara manual.'
      );
    }
  };

  const handleSaveWaGateway = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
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
    setIsWaGatewaySaved(true);
    setInfoMsg(
      'Konfigurasi WhatsApp Gateway berhasil disimpan dan aktif! Tab WA Gateway ditutup otomatis — Anda dapat membukanya kembali lewat panel Status Koneksi Database.'
    );
    setMode('login');
  };

  const handleClearWaGateway = () => {
    setErrorMsg(null);
    setInfoMsg(null);
    clearStoredWaGatewayConfig();
    setWaProvider('fonnte');
    setWaGatewayUrl(WA_GATEWAY_PRESETS.fonnte.defaultUrl);
    setWaGatewayToken('');
    setIsWaGatewaySaved(false);
    setInfoMsg('Konfigurasi WhatsApp Gateway telah dihapus dari perangkat ini.');
  };

  // Pending / Suspended Gate
  if (
    pendingUser &&
    (pendingUser.status !== 'active' || pendingUser.role === 'pending')
  ) {
    const isSuspended = pendingUser.status === 'suspended';
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-sky-50 to-amber-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-blue-200 bg-white p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                isSuspended
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-blue-100 text-[#00529B]'
              }`}
            >
              {isSuspended ? (
                <AlertCircle className="h-6 w-6" />
              ) : (
                <Clock className="h-6 w-6" />
              )}
            </div>
            <div>
              <span
                className={`inline-block rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
                  isSuspended
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isSuspended ? 'Akun Dinonaktifkan' : 'Menunggu Penetapan Role'}
              </span>
              <h1 className="mt-1 text-lg font-bold text-slate-900">
                {isSuspended
                  ? 'Akses Akun Ditangguhkan'
                  : 'Menunggu Persetujuan Admin'}
              </h1>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
            <p className="text-slate-500">Akun Terdaftar:</p>
            <p className="font-bold text-slate-900 text-sm">
              {pendingUser.displayName}
            </p>
            <p className="font-mono-tabular text-slate-700">
              {pendingUser.email}
            </p>
            {(pendingUser.phoneNumber || pendingUser.whatsappNumber) && (
              <p className="font-mono-tabular text-emerald-700 font-semibold">
                WhatsApp: {pendingUser.phoneNumber || pendingUser.whatsappNumber}
              </p>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {isSuspended
              ? 'Akun Anda saat ini berstatus nonaktif di database Spreadsheet / AppSheet. Hubungi Admin sekolah untuk mengaktifkan kembali akses Anda.'
              : 'Akun Anda sudah tercatat. Mintalah Admin sekolah untuk menetapkan Role dan mengubah Status menjadi "active" di menu Manajemen Pengguna atau langsung di tab Pengguna Google Spreadsheet / AppSheet.'}
          </p>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              {infoMsg}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setErrorMsg(null);
                setInfoMsg(null);
                try {
                  const latestUsers = await onRefreshUsersFromSheet();
                  const latest = latestUsers.find(
                    (u) =>
                      u.uid === pendingUser.uid ||
                      u.email.toLowerCase() === pendingUser.email.toLowerCase()
                  );
                  if (
                    latest &&
                    latest.status === 'active' &&
                    latest.role !== 'pending'
                  ) {
                    await onLoginSuccess(latest);
                  } else {
                    setInfoMsg(
                      'Status role di Spreadsheet / AppSheet masih menunggu persetujuan Admin.'
                    );
                  }
                } catch (err) {
                  setErrorMsg(
                    err instanceof Error
                      ? err.message
                      : 'Gagal menyinkronkan status pengguna.'
                  );
                } finally {
                  setBusy(false);
                }
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-sm font-semibold text-white hover:bg-[#003B73] disabled:opacity-60"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Cek Status Role dari Spreadsheet</span>
            </button>

            <button
              type="button"
              onClick={onLogoutPending}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar / Ganti Akun</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const visibleTabs: {
    id: AuthMode;
    label: string;
    activeClass: string;
  }[] = [
    {
      id: 'login',
      label: 'Masuk',
      activeClass: 'bg-[#00529B] text-white shadow-xs',
    },
    ...((!isSheetConnected || mode === 'connect')
      ? [
          {
            id: 'connect' as AuthMode,
            label: 'Link Sheet',
            activeClass: 'bg-emerald-600 text-white shadow-xs',
          },
        ]
      : []),
    {
      id: 'register',
      label: 'Daftar Akun',
      activeClass: 'bg-blue-700 text-white shadow-xs',
    },
    ...((!isWaGatewaySaved || mode === 'wagateway')
      ? [
          {
            id: 'wagateway' as AuthMode,
            label: 'WA Gateway',
            activeClass: 'bg-emerald-600 text-white shadow-xs',
          },
        ]
      : []),
    ...(!hasExistingUsers && !isSheetConnected
      ? [
          {
            id: 'setup' as AuthMode,
            label: 'Admin Awal',
            activeClass: 'bg-amber-600 text-white shadow-xs',
          },
        ]
      : []),
  ];

  const tabGridClass =
    visibleTabs.length <= 2
      ? 'grid-cols-2'
      : visibleTabs.length === 3
      ? 'grid-cols-3'
      : visibleTabs.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-5';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-[#002855] to-[#00529B] flex items-center justify-center p-3 sm:p-5 lg:p-6">
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-white/15 dark:border-slate-800">
        {/* Left Brand, App Info, Interactive Connection Status & Developer */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#00529B] via-[#004482] to-[#002E5C] p-5 sm:p-6 lg:p-7 text-white flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={DEFAULT_LOGO_PATH}
                  alt="Logo MAS.T3R"
                  className="h-14 w-14 rounded-2xl object-contain bg-white p-1 border-2 border-white/40 shadow-md shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-base sm:text-lg font-extrabold leading-tight">
                    {settings.appName}
                  </p>
                  <p className="text-[11px] font-medium text-blue-100/95 leading-snug">
                    Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 border border-white/15 px-2.5 py-1 text-[10px] font-bold shrink-0">
                <FileSpreadsheet className="h-3 w-3" />
                <span>v1.0</span>
              </span>
            </div>

            <div className="space-y-2 rounded-2xl bg-white/10 border border-white/15 p-3.5 sm:p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-100">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Apa itu {settings.appName}?</span>
              </div>
              <p className="text-xs font-semibold text-amber-200 leading-snug">
                &ldquo;Kelola Aset Sekolah Lebih Pasti, Hingga ke Detail Terkecil.&rdquo;
              </p>
              <p className="text-xs text-blue-50/95 leading-relaxed">
                Aplikasi manajemen inventaris sarana dan prasarana sekolah untuk pendataan ruangan &amp; PIC, cetak label QR, pemantauan perawatan rutin hingga 3 tahun &amp; kartu servis, kirim laporan PDF/Excel lewat Email &amp; WhatsApp, serta sinkronisasi Google Spreadsheet &amp; Drive.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-semibold text-blue-50">
                <span className="rounded-md bg-slate-950/25 px-2 py-0.5">
                  Ruang &amp; PIC
                </span>
                <span className="rounded-md bg-slate-950/25 px-2 py-0.5">
                  Label QR &amp; Servis
                </span>
                <span className="rounded-md bg-slate-950/25 px-2 py-0.5">
                  PDF, Excel, Email &amp; WA
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {/* Interactive Connection Status Card (opens Link Sheet) */}
            <div
              className={`space-y-2.5 rounded-2xl p-3.5 sm:p-4 text-xs border transition-colors ${
                mode === 'connect'
                  ? 'bg-slate-950/40 border-emerald-300/70 ring-1 ring-emerald-300/50'
                  : 'bg-slate-950/25 border-white/15'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-blue-100 uppercase tracking-wide text-[10px]">
                  Status Koneksi Database
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isSheetConnected
                      ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/30'
                      : 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSheetConnected ? 'bg-emerald-300' : 'bg-amber-300'
                    }`}
                  />
                  <span>{isSheetConnected ? 'Terhubung' : 'Belum Terhubung'}</span>
                </span>
              </div>

              <div className="space-y-2 text-[11px] text-white/95 leading-relaxed">
                <div>
                  <span className="text-blue-200">Spreadsheet: </span>
                  <strong className="text-amber-200 break-all font-semibold">
                    {settings.spreadsheetTitle || 'database-spreadsheet-mast3r-2026-11-30'}
                  </strong>
                  <div className="text-[10px] text-amber-200/90 font-mono mt-0.5">
                    https://s.id/db-mast3r
                  </div>
                </div>
                <div>
                  <span className="text-blue-200">Google Apps Script: </span>
                  <strong className="text-sky-200 font-semibold">
                    {isValidAppsScriptUrl(settings.appsScriptUrl || '')
                      ? 'Aktif (Auto-Sync & Tulis Otomatis)'
                      : 'Menunggu koneksi'}
                  </strong>
                  <div className="text-[10px] text-sky-200/90 font-mono mt-0.5">
                    https://s.id/gs-mast3r
                  </div>
                </div>
                <div>
                  <span className="text-blue-200">Pengguna tersimpan: </span>
                  <strong className="text-emerald-200 font-mono-tabular font-semibold">
                    {users.length} akun
                  </strong>
                </div>
                <div>
                  <span className="text-blue-200">WA Gateway: </span>
                  <strong className={isWaGatewaySaved ? 'text-emerald-200 font-semibold' : 'text-amber-200 font-semibold'}>
                    {isWaGatewaySaved
                      ? `Aktif (Fonnte · Token: ${waGatewayToken ? `${waGatewayToken.slice(0, 4)}••••${waGatewayToken.slice(-4)}` : 'vVZYo3G7U9T6EEX6rnUL'})`
                      : 'Opsional (Pakai wa.me / Belum diatur)'}
                  </strong>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleToggleConnectFromStatus}
                  className={`flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    mode === 'connect'
                      ? 'bg-white text-[#003B73] hover:bg-blue-50'
                      : 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {mode === 'connect' ? (
                      <ArrowLeft className="h-3.5 w-3.5" />
                    ) : (
                      <Settings2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {mode === 'connect'
                        ? 'Kembali ke Halaman Masuk'
                        : isSheetConnected
                        ? 'Buka Pengaturan Link Sheet'
                        : 'Hubungkan Link Sheet'}
                    </span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleToggleWaGatewayFromStatus}
                  className={`flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    mode === 'wagateway'
                      ? 'bg-white text-emerald-900 hover:bg-emerald-50'
                      : 'bg-white/15 text-white hover:bg-white/25 border border-white/20'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {mode === 'wagateway' ? (
                      <ArrowLeft className="h-3.5 w-3.5" />
                    ) : (
                      <Settings2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {mode === 'wagateway'
                        ? 'Kembali ke Halaman Masuk'
                        : isWaGatewaySaved
                        ? 'Buka Pengaturan WA Gateway'
                        : 'Atur WA Gateway'}
                    </span>
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-2xl bg-white/10 px-3.5 py-2.5 text-[11px] border border-white/15 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wide font-bold text-blue-100">
                    Developer
                  </p>
                  <p className="font-bold text-white">
                    Antonius Seno Pratomo, S.Kom
                  </p>
                </div>
                <span className="rounded-lg bg-slate-950/25 px-2.5 py-1 text-[10px] font-semibold text-blue-100">
                  Versi 1.0 · 2026
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div
          ref={rightPanelRef}
          className="lg:col-span-7 p-4 sm:p-7 lg:p-8 flex flex-col justify-center space-y-4 bg-white dark:bg-slate-900"
        >
          {/* Logo MAS.T3R Permanen Lebih Besar di atas Tab Masuk & Daftar */}
          <div className="flex flex-col items-center justify-center text-center pb-3">
            <img
              src={DEFAULT_LOGO_PATH}
              alt="Logo Resmi MAS.T3R"
              className="h-24 w-24 sm:h-28 sm:w-28 md:h-32 md:w-32 rounded-3xl object-contain bg-white p-2 border-2 border-[#00529B]/30 dark:border-blue-500/30 shadow-xl mb-2.5 transition-transform duration-300 hover:scale-105"
            />
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              MAS.T3R
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#00529B] dark:text-blue-400 mt-0.5 max-w-md">
              Manajemen Aset Sekolah: Terdata, Terpantau, Terawat, dan Rinci.
            </p>
          </div>

          {/* Mode Tabs (Link Sheet tab is hidden when already connected) */}
          <div className={`grid gap-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 p-1 ${tabGridClass}`}>
            {visibleTabs.map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[42px] rounded-xl px-1.5 text-xs font-bold transition-colors ${
                    active
                      ? tab.activeClass
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-3 text-xs font-semibold text-rose-800 dark:text-rose-200 leading-relaxed">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-3 text-xs font-semibold text-emerald-800 dark:text-emerald-200 leading-relaxed">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Masuk ke {settings.appName}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Gunakan akun yang telah diinput oleh Admin pada tab <strong>Pengguna</strong> di Google Spreadsheet / AppSheet.
                </p>
              </div>

              {users.length === 0 && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40 px-3.5 py-3 text-xs text-blue-950 dark:text-blue-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-[#00529B] dark:text-blue-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>Database Sekolah Terkoneksi (https://s.id/db-mast3r)</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Akun pengguna dimuat otomatis dari Google Spreadsheet. Jika baru pertama kali dibuka di peramban ini, klik tombol <strong>Tarik Daftar Pengguna Terbaru dari Spreadsheet</strong> di bawah.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Alamat Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sekolah.sch.id"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3.5 pr-11 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label="Tampilkan atau sembunyikan kata sandi"
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-sm font-bold text-white hover:bg-[#003B73] disabled:opacity-60 transition-colors"
              >
                <LogIn className="h-4 w-4" />
                <span>{busy ? 'Memeriksa Akun...' : 'Masuk'}</span>
              </button>

              {isSheetConnected && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg(null);
                    setInfoMsg(null);
                    try {
                      const pulled = await onRefreshUsersFromSheet();
                      setInfoMsg(
                        `Berhasil menyinkronkan ${pulled.length} akun pengguna dari Google Spreadsheet.`
                      );
                    } catch (err) {
                      setErrorMsg(
                        err instanceof Error
                          ? err.message
                          : 'Gagal menarik daftar pengguna dari Spreadsheet.'
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 disabled:opacity-60"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Tarik Daftar Pengguna Terbaru dari Spreadsheet</span>
                </button>
              )}
            </form>
          )}

          {mode === 'connect' && (
            <div className="space-y-4">
              {isSheetConnected && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 px-3.5 py-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    <Link2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Pengaturan Link Sheet (Database Terhubung)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Tutup</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleConnectSheet} className="space-y-3.5">
                <div>
                  <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Hubungkan Google Spreadsheet / AppSheet
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Tempel link Google Spreadsheet / URL Apps Script atau short link (seperti <strong>s.id/...</strong>, <strong>bit.ly/...</strong>) agar mudah diingat untuk menarik tab <strong>Pengguna</strong>, pengaturan, dan seluruh data inventaris.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Link Google Spreadsheet / Short Link *
                  </label>
                  <input
                    type="text"
                    value={sheetLinkInput}
                    onChange={(e) => setSheetLinkInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/.../edit atau s.id/..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {autoSyncMinutes > 0
                      ? `URL Google Apps Script Web App / Short Link (Auto-Save ${autoSyncMinutes} Menit)`
                      : 'URL Google Apps Script Web App / Short Link (Mode Simpan Manual)'}
                  </label>
                  <input
                    type="text"
                    value={appsScriptInput}
                    onChange={(e) => setAppsScriptInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec atau s.id/..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex min-h-[46px] w-full sm:w-auto sm:flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 sm:px-4 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Link2 className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {busy
                        ? 'Menghubungkan & Menarik Data...'
                        : 'Hubungkan & Tarik Pengguna'}
                    </span>
                  </button>

                  {(settings.spreadsheetId || settings.appsScriptUrl) &&
                    !confirmDisconnect && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDisconnect(true)}
                        className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60 whitespace-nowrap"
                      >
                        <Unlink className="h-4 w-4 shrink-0" />
                        <span>Putus Koneksi</span>
                      </button>
                    )}
                </div>
              </form>

              {confirmDisconnect && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-rose-900 leading-relaxed">
                    Putuskan koneksi Google Spreadsheet dan URL Apps Script dari perangkat ini? Data lokal tetap tersimpan di perangkat, tetapi sinkronisasi otomatis akan dihentikan hingga Anda menghubungkannya kembali.
                  </p>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmDisconnect(false)}
                      className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDisconnectSheet}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      <Unlink className="h-3.5 w-3.5" />
                      <span>{busy ? 'Memutuskan...' : 'Ya, Putus Koneksi'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Toggle Google Apps Script Code & Step-by-step Tutorial */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowScriptPanel((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-[#00529B] shrink-0" />
                    <span className="text-xs font-bold text-[#003B73]">
                      {showScriptPanel
                        ? 'Sembunyikan Script Google & Tata Cara'
                        : 'Tampilkan Script Google & Tata Cara Membuatnya'}
                    </span>
                  </div>
                  {showScriptPanel ? (
                    <ChevronUp className="h-4 w-4 text-[#00529B] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#00529B] shrink-0" />
                  )}
                </button>

                {showScriptPanel && (
                  <div className="space-y-3 pt-1 border-t border-blue-200/70">
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-[11px] text-slate-700 leading-relaxed">
                      <p className="font-bold text-slate-900">
                        Tata Cara Membuat Google Apps Script (Simpan Otomatis ke Spreadsheet):
                      </p>
                      <ol className="list-decimal pl-4 space-y-1">
                        <li>
                          Buka file <strong>Google Spreadsheet</strong> database sekolah Anda (pastikan formatnya Google Sheets, bukan file .xlsx mentah).
                        </li>
                        <li>
                          Pada menu atas pilih <strong>Ekstensi</strong> &rarr; <strong>Apps Script</strong>.
                        </li>
                        <li>
                          Hapus seluruh kode bawaan (<code>function myFunction()</code>), lalu klik <strong>Salin Kode Script</strong> di bawah dan tempel (<em>Paste</em>) ke editor Apps Script.
                        </li>
                        <li>
                          Klik ikon <strong>Simpan</strong> (Ctrl+S) dan beri nama proyek, misalnya <em>MAS.T3R Sync</em>.
                        </li>
                        <li>
                          Klik tombol <strong>Terapkan</strong> (kanan atas) &rarr; <strong>Deployment baru</strong> &rarr; klik ikon roda gigi pada <em>Pilih jenis</em> &rarr; pilih <strong>Aplikasi web</strong>.
                        </li>
                        <li>
                          Pada bagian <em>Jalankan sebagai</em> pilih <strong>Saya (akun Google Anda)</strong>, dan pada <em>Yang memiliki akses</em> pilih <strong>Siapa saja (Anyone)</strong>, lalu klik <strong>Terapkan</strong> dan izinkan akses Google.
                        </li>
                        <li>
                          Salin <strong>URL Aplikasi Web</strong> yang berakhiran <code>/exec</code>, lalu tempel ke kolom <strong>URL Google Apps Script Web App</strong> di atas.
                        </li>
                      </ol>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-800">
                          Kode Script Google (Code.gs):
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyScript}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                        >
                          <Copy className="h-3 w-3" />
                          <span>
                            {copiedScript ? 'Tersalin!' : 'Salin Kode Script'}
                          </span>
                        </button>
                      </div>
                      <pre className="max-h-52 overflow-auto rounded-xl bg-slate-950 p-3 text-[10px] text-emerald-200 font-mono leading-relaxed">
                        {APPS_SCRIPT_CODE_GS}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {mode === 'wagateway' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Pengaturan WhatsApp Gateway</span>
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Atur layanan WA Gateway (Fonnte / Wablas / Webhook HTTPS) di perangkat ini agar tombol <strong>Kirim WhatsApp</strong> di menu Laporan langsung mengirim pesan tanpa membuka <code>wa.me</code>.
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                    isWaGatewayConfigured
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {isWaGatewayConfigured ? 'Gateway Siap' : 'Belum Diatur'}
                </span>
              </div>

              <form onSubmit={handleSaveWaGateway} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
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
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    >
                      <option value="fonnte">{WA_GATEWAY_PRESETS.fonnte.label}</option>
                      <option value="wablas">{WA_GATEWAY_PRESETS.wablas.label}</option>
                      <option value="custom">{WA_GATEWAY_PRESETS.custom.label}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      URL Endpoint Gateway *
                    </label>
                    <input
                      type="url"
                      required
                      value={waGatewayUrl}
                      onChange={(e) => setWaGatewayUrl(e.target.value)}
                      placeholder="https://api.fonnte.com/send"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-mono-tabular text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Token API Gateway *
                  </label>
                  <div className="relative">
                    <input
                      type={showWaToken ? 'text' : 'password'}
                      required
                      value={waGatewayToken}
                      onChange={(e) => setWaGatewayToken(e.target.value)}
                      placeholder="Tempel Token API Device dari Fonnte / Wablas..."
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3.5 pr-10 text-xs font-mono-tabular text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWaToken((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label={showWaToken ? 'Sembunyikan token' : 'Tampilkan token'}
                    >
                      {showWaToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {WA_GATEWAY_PRESETS[waProvider].hint} Token hanya disimpan secara lokal di perangkat ini.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" />
                    <span>Simpan Konfigurasi WA Gateway</span>
                  </button>
                  {waGatewayToken && (
                    <button
                      type="button"
                      onClick={handleClearWaGateway}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </form>

              {/* Tata Cara Pengaturan WA Gateway */}
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-2 text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                <p className="font-bold text-emerald-950 dark:text-emerald-200 text-xs">
                  Tata Cara Pengaturan &amp; Penggunaan WhatsApp Gateway:
                </p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>
                    Daftar atau masuk ke layanan WA Gateway pilihan sekolah, misalnya <strong>Fonnte</strong> (<code>fonnte.com</code>) atau <strong>Wablas</strong>.
                  </li>
                  <li>
                    Tambahkan perangkat baru di dashboard gateway, lalu pindai kode <strong>QR WhatsApp</strong> menggunakan nomor WA admin/sarpras hingga status perangkat berubah menjadi <strong>Connected</strong>.
                  </li>
                  <li>
                    Buka menu <strong>Device / API Token</strong> pada dashboard tersebut dan salin <strong>Token API</strong> perangkat Anda.
                  </li>
                  <li>
                    Pilih penyedia layanan pada kolom <strong>Layanan Gateway</strong> di atas (URL endpoint otomatis terisi untuk Fonnte/Wablas), tempelkan <strong>Token API</strong>, lalu klik <strong>Simpan Konfigurasi WA Gateway</strong>.
                  </li>
                  <li>
                    Setelah login, masuk ke menu <strong>Laporan &rarr; Kirim WhatsApp</strong> dan pilih metode <strong>Langsung Tanpa Buka WA</strong>. Sistem juga dapat mengirim via <code>wa.me</code> jika Anda belum memakai gateway berbayar.
                  </li>
                </ol>
                <p className="pt-1 border-t border-emerald-200/70 dark:border-emerald-800/60 text-[10.5px] text-emerald-900 dark:text-emerald-300">
                  <strong>Catatan Opsional (Apps Script):</strong> Admin juga dapat menyimpan <code>WA_GATEWAY_URL</code> dan <code>WA_GATEWAY_TOKEN</code> di <em>Setelan Proyek &rarr; Properti Skrip</em> pada Google Apps Script agar seluruh perangkat sekolah otomatis bisa mengirim via gateway tanpa mengisi token satu per satu.
                </p>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Daftar Akun Pengguna Baru
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Akun baru berstatus <strong>pending</strong> hingga Admin menetapkan Role pada menu Manajemen Pengguna atau tab Pengguna Spreadsheet / AppSheet.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Budi Santoso, S.Pd"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Alamat Email *
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sekolah.sch.id"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Contoh: 08123456789 atau 628123456789"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kata Sandi (min. 6) *
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 karakter"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3.5 pr-10 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Tampilkan atau sembunyikan kata sandi"
                    >
                      {showPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ulangi Kata Sandi *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3.5 pr-11 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
                    >
                      {showConfirmPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {(password.length > 0 || confirmPassword.length > 0) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-[11px] font-semibold">
                  <span
                    className={
                      password.length >= 6
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }
                  >
                    {password.length >= 6 ? '✓ Minimal 6 karakter' : '○ Minimal 6 karakter'}
                  </span>
                  {confirmPassword.length > 0 && (
                    <span
                      className={
                        password === confirmPassword
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {password === confirmPassword
                        ? '✓ Penulisan kata sandi cocok'
                        : '✗ Penulisan kata sandi tidak cocok'}
                    </span>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#00529B] px-4 text-sm font-bold text-white hover:bg-[#003B73] disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                <span>{busy ? 'Mendaftarkan...' : 'Daftarkan Akun'}</span>
              </button>
            </form>
          )}

          {mode === 'setup' && !hasExistingUsers && (
            <form onSubmit={handleBootstrapAdmin} className="space-y-3.5">
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Buat Akun Admin Pertama
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {users.some((u) => u.role === 'admin' && u.status === 'active')
                    ? 'Akun Admin sudah tersedia. Silakan masuk melalui tab Masuk atau hubungi Admin sekolah.'
                    : 'Siapkan akun Admin pertama untuk mulai mengelola pengguna, menghubungkan Spreadsheet, dan mengatur kode aset.'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Admin *
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Admin Sarpras Sekolah"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email Admin *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@sekolah.sch.id"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nomor WhatsApp Admin
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Contoh: 08123456789 atau 628123456789"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kata Sandi (min. 6) *
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3.5 pr-11 text-sm text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Tampilkan atau sembunyikan kata sandi"
                    >
                      {showPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Konfirmasi Kata Sandi *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang"
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3.5 pr-11 text-sm text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
                    >
                      {showConfirmPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {(password.length > 0 || confirmPassword.length > 0) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-[11px] font-semibold">
                  <span
                    className={
                      password.length >= 6
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }
                  >
                    {password.length >= 6 ? '✓ Minimal 6 karakter' : '○ Minimal 6 karakter'}
                  </span>
                  {confirmPassword.length > 0 && (
                    <span
                      className={
                        password === confirmPassword
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {password === confirmPassword
                        ? '✓ Penulisan kata sandi cocok'
                        : '✗ Penulisan kata sandi tidak cocok'}
                    </span>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={
                  busy ||
                  users.some((u) => u.role === 'admin' && u.status === 'active')
                }
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4" />
                <span>
                  {busy ? 'Membuat Admin...' : 'Buat Akun Admin Pertama'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

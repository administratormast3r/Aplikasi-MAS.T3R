import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Search,
  ShieldCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import { AppSettings } from '../types/inventory';
import { DEFAULT_LOGO_PATH } from '../data/seedData';
import {
  GUIDE_FAQ_ITEMS,
  GuideSection,
  QUICK_START_CHECKLIST,
  ROLE_PERMISSION_MATRIX,
  USER_GUIDE_SECTIONS,
} from '../data/userGuideData';
import { exportUserGuidePDF } from '../lib/guidePdf';
import {
  getGuideScreenshotMeta,
  renderGuideChapterScreenshot,
} from '../lib/guideScreenshots';

interface UserGuideViewProps {
  settings: AppSettings;
}

const QUICKSTART_STORAGE_KEY = 'mast3r_guide_quickstart_v1';

const ACCENT_STYLES: Record<
  GuideSection['accentColor'],
  {
    cardBorder: string;
    headerBg: string;
    badge: string;
    stepNum: string;
    pillActive: string;
    screenshotBorder: string;
  }
> = {
  teal: {
    cardBorder: 'border-teal-200',
    headerBg: 'bg-teal-50/70 hover:bg-teal-100/60',
    badge: 'bg-teal-100 text-teal-800 border border-teal-200',
    stepNum: 'bg-teal-600 text-white',
    pillActive: 'bg-teal-600 text-white',
    screenshotBorder: 'border-teal-200 bg-teal-50/30',
  },
  amber: {
    cardBorder: 'border-amber-200',
    headerBg: 'bg-amber-50/70 hover:bg-amber-100/60',
    badge: 'bg-amber-100 text-amber-800 border border-amber-200',
    stepNum: 'bg-amber-600 text-white',
    pillActive: 'bg-amber-600 text-white',
    screenshotBorder: 'border-amber-200 bg-amber-50/30',
  },
  indigo: {
    cardBorder: 'border-indigo-200',
    headerBg: 'bg-indigo-50/70 hover:bg-indigo-100/60',
    badge: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
    stepNum: 'bg-indigo-600 text-white',
    pillActive: 'bg-indigo-600 text-white',
    screenshotBorder: 'border-indigo-200 bg-indigo-50/30',
  },
  purple: {
    cardBorder: 'border-purple-200',
    headerBg: 'bg-purple-50/70 hover:bg-purple-100/60',
    badge: 'bg-purple-100 text-purple-800 border border-purple-200',
    stepNum: 'bg-purple-600 text-white',
    pillActive: 'bg-purple-600 text-white',
    screenshotBorder: 'border-purple-200 bg-purple-50/30',
  },
  violet: {
    cardBorder: 'border-violet-200',
    headerBg: 'bg-violet-50/70 hover:bg-violet-100/60',
    badge: 'bg-violet-100 text-violet-800 border border-violet-200',
    stepNum: 'bg-violet-600 text-white',
    pillActive: 'bg-violet-600 text-white',
    screenshotBorder: 'border-violet-200 bg-violet-50/30',
  },
  emerald: {
    cardBorder: 'border-emerald-200',
    headerBg: 'bg-emerald-50/70 hover:bg-emerald-100/60',
    badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    stepNum: 'bg-emerald-600 text-white',
    pillActive: 'bg-emerald-600 text-white',
    screenshotBorder: 'border-emerald-200 bg-emerald-50/30',
  },
  sky: {
    cardBorder: 'border-sky-200',
    headerBg: 'bg-sky-50/70 hover:bg-sky-100/60',
    badge: 'bg-sky-100 text-sky-800 border border-sky-200',
    stepNum: 'bg-sky-600 text-white',
    pillActive: 'bg-sky-600 text-white',
    screenshotBorder: 'border-sky-200 bg-sky-50/30',
  },
  rose: {
    cardBorder: 'border-rose-200',
    headerBg: 'bg-rose-50/70 hover:bg-rose-100/60',
    badge: 'bg-rose-100 text-rose-800 border border-rose-200',
    stepNum: 'bg-rose-600 text-white',
    pillActive: 'bg-rose-600 text-white',
    screenshotBorder: 'border-rose-200 bg-rose-50/30',
  },
  fuchsia: {
    cardBorder: 'border-fuchsia-200',
    headerBg: 'bg-fuchsia-50/70 hover:bg-fuchsia-100/60',
    badge: 'bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-200',
    stepNum: 'bg-fuchsia-600 text-white',
    pillActive: 'bg-fuchsia-600 text-white',
    screenshotBorder: 'border-fuchsia-200 bg-fuchsia-50/30',
  },
  cyan: {
    cardBorder: 'border-cyan-200',
    headerBg: 'bg-cyan-50/70 hover:bg-cyan-100/60',
    badge: 'bg-cyan-100 text-cyan-800 border border-cyan-200',
    stepNum: 'bg-cyan-600 text-white',
    pillActive: 'bg-cyan-600 text-white',
    screenshotBorder: 'border-cyan-200 bg-cyan-50/30',
  },
};

export const UserGuideView: React.FC<UserGuideViewProps> = ({ settings }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string>('ALL');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [showQuickStart, setShowQuickStart] = useState(true);
  const [showRoleMatrix, setShowRoleMatrix] = useState(true);
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({ 'faq-1': true });
  const [checkedQuickStart, setCheckedQuickStart] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(QUICKSTART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [screenshots, setScreenshots] = useState<Record<string, string>>({});
  const [zoomedSectionId, setZoomedSectionId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUICKSTART_STORAGE_KEY, JSON.stringify(checkedQuickStart));
    } catch {
      // Ignore storage error
    }
  }, [checkedQuickStart]);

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

  useEffect(() => {
    let cancelled = false;
    async function generateAllScreenshots() {
      const entries: [string, string][] = [];
      for (const sec of USER_GUIDE_SECTIONS) {
        try {
          const url = await renderGuideChapterScreenshot(sec.id, settings);
          if (cancelled) return;
          if (url) entries.push([sec.id, url]);
        } catch {
          // Skip screenshot if canvas rendering fails
        }
      }
      if (!cancelled) {
        setScreenshots(Object.fromEntries(entries));
      }
    }
    generateAllScreenshots();
    return () => {
      cancelled = true;
    };
  }, [
    settings.appName,
    settings.schoolName,
    settings.customLogo,
    settings.autoSyncMinutes,
  ]);

  const totalStepsCount = useMemo(
    () => USER_GUIDE_SECTIONS.reduce((sum, sec) => sum + sec.steps.length, 0),
    []
  );

  const completedQuickStartCount = useMemo(
    () => QUICK_START_CHECKLIST.filter((item) => checkedQuickStart[item.id]).length,
    [checkedQuickStart]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (activeSectionId === 'QUICKSTART' || activeSectionId === 'RBAC' || activeSectionId === 'FAQ') {
      return [];
    }
    return USER_GUIDE_SECTIONS.filter((sec) => {
      if (activeSectionId !== 'ALL' && sec.id !== activeSectionId) return false;
      if (!q) return true;
      const meta = getGuideScreenshotMeta(sec.id);
      const haystack = [
        sec.chapter,
        sec.title,
        sec.summary,
        sec.importantNote ?? '',
        meta.title,
        meta.caption,
        ...meta.callouts,
        ...sec.steps.map((s) => `${s.title} ${s.description}`),
        ...sec.tips,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, activeSectionId]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (
      activeSectionId !== 'ALL' &&
      activeSectionId !== 'FAQ'
    ) {
      return [];
    }
    if (!q) return GUIDE_FAQ_ITEMS;
    return GUIDE_FAQ_ITEMS.filter((faq) =>
      `${faq.category} ${faq.question} ${faq.answer}`.toLowerCase().includes(q)
    );
  }, [searchQuery, activeSectionId]);

  const showQuickStartSection = useMemo(() => {
    if (activeSectionId !== 'ALL' && activeSectionId !== 'QUICKSTART') return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return QUICK_START_CHECKLIST.some((item) =>
      `${item.title} ${item.description} ${item.menuPath}`.toLowerCase().includes(q)
    );
  }, [activeSectionId, searchQuery]);

  const showRoleMatrixSection = useMemo(() => {
    if (activeSectionId !== 'ALL' && activeSectionId !== 'RBAC') return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return ROLE_PERMISSION_MATRIX.some((row) =>
      `${row.feature} ${row.admin} ${row.wakasek} ${row.petugas} ${row.kepsek}`
        .toLowerCase()
        .includes(q)
    );
  }, [activeSectionId, searchQuery]);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllChapters = () => {
    setCollapsedIds({});
  };

  const collapseAllChapters = () => {
    const next: Record<string, boolean> = {};
    USER_GUIDE_SECTIONS.forEach((sec) => {
      next[sec.id] = true;
    });
    setCollapsedIds(next);
  };

  const toggleQuickStartItem = (id: string) => {
    setCheckedQuickStart((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const filename = await exportUserGuidePDF(settings);
      setFeedback(
        `Buku Panduan Lengkap PDF (Halaman Cover, Daftar Isi bernomor halaman, Mulai Cepat, Matriks Hak Akses, ${USER_GUIDE_SECTIONS.length} Bab & FAQ) berhasil diunduh: ${filename}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat file PDF Buku Panduan.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const zoomedSection = zoomedSectionId
    ? USER_GUIDE_SECTIONS.find((s) => s.id === zoomedSectionId) ?? null
    : null;
  const zoomedMeta = zoomedSectionId ? getGuideScreenshotMeta(zoomedSectionId) : null;
  const zoomedUrl = zoomedSectionId ? screenshots[zoomedSectionId] : undefined;

  const nothingFound =
    !showQuickStartSection &&
    !showRoleMatrixSection &&
    filteredSections.length === 0 &&
    filteredFaqs.length === 0;

  return (
    <div className="space-y-5 w-full pb-8">
      {/* Header & Download PDF Action — Tarakanita Blue */}
      <section className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/80 via-white to-sky-50/60 p-5 sm:p-8 text-center space-y-4">
        <div className="flex flex-col items-center justify-center space-y-3.5">
          <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl bg-white border-2 border-blue-300 shadow-md overflow-hidden p-2">
            <img
              src={DEFAULT_LOGO_PATH}
              alt="MAS.T3R Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900">
              Buku Panduan Pengguna Lengkap {settings.appName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Panduan operasional menyeluruh untuk {settings.schoolName} bernuansa Biru Tarakanita yang tersedia untuk <strong>seluruh 4 peran</strong> (<strong>Admin</strong>, <strong>Wakasek Sarpras</strong>, <strong>Petugas Sarpras</strong>, dan <strong>Kepala Sekolah</strong>) baik di akses publik (<code>http://tarakanita.ddns.net/mast3r/</code>) maupun server lokal (port <code>8520</code>): mencakup input opsional <strong>Kode Yayasan</strong> di samping Kode Aset (formulir, label QR T&amp;J 121, Kartu Servis, 11 mode laporan, &amp; Excel), tombol minimize banner &amp; grafik Dashboard, koneksi database terpusat 23 kolom lintas perangkat, sinkronisasi langsung tanpa jeda, status DB 1 menit, layar penguncian beranimasi, Filter Lanjutan lipat, Kartu Servis massal berkontras nyaman di Mode Gelap, pembersihan <code>Log_Aktivitas</code>, &amp; Apps Script v3.5. Dilengkapi Halaman Cover &amp; Daftar Isi PDF, Mulai Cepat (6 langkah), Matriks Hak Akses 4 Peran, {USER_GUIDE_SECTIONS.length} Bab lengkap ({totalStepsCount} langkah rinci dengan tangkapan layar beranotasi), serta {GUIDE_FAQ_ITEMS.length} FAQ.
            </p>
          </div>

          {/* Summary Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-2xl pt-1">
            <div className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-center">
              <p className="text-base font-extrabold text-[#00529B] font-mono-tabular">
                {USER_GUIDE_SECTIONS.length} Bab
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {totalStepsCount} Langkah Rinci
              </p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-white px-3 py-2 text-center">
              <p className="text-base font-extrabold text-sky-700 font-mono-tabular">
                {completedQuickStartCount}/{QUICK_START_CHECKLIST.length}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Checklist Setup Awal
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-center">
              <p className="text-base font-extrabold text-[#003B73] font-mono-tabular">
                4 Peran
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Matriks Hak Akses RBAC
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-center">
              <p className="text-base font-extrabold text-amber-700 font-mono-tabular">
                {GUIDE_FAQ_ITEMS.length} FAQ
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Tanya Jawab &amp; Solusi
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full sm:w-auto pt-1">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#00529B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#003B73] disabled:opacity-60 transition-colors shadow-xs"
            >
              <Download className="h-4 w-4" />
              <span>
                {downloadingPdf
                  ? 'Menyiapkan PDF + Cover...'
                  : 'Unduh Buku Panduan Lengkap (PDF)'}
              </span>
            </button>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
              <button
                type="button"
                onClick={expandAllChapters}
                className="min-h-[44px] flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Buka Semua Bab
              </button>
              <button
                type="button"
                onClick={collapseAllChapters}
                className="min-h-[44px] flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Ringkas Semua Bab
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800 text-left">
            {errorMsg}
          </div>
        )}

        {feedback && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 text-left">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Search & Chapter Filter */}
        <div className="space-y-3 pt-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00529B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari topik panduan atau FAQ (misal: Kode Yayasan, Minimize Grafik, /mast3r/, Port 8520, Role RBAC, Short Link s.id, Apps Script v3.5, Kartu Servis)..."
              className="min-h-[44px] w-full rounded-xl border border-blue-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-[#00529B] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveSectionId('ALL')}
              className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeSectionId === 'ALL'
                  ? 'bg-[#00529B] text-white'
                  : 'border border-blue-200 bg-white text-slate-600 hover:bg-blue-50'
              }`}
            >
              Semua Bagian
            </button>
            <button
              type="button"
              onClick={() => setActiveSectionId('QUICKSTART')}
              className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeSectionId === 'QUICKSTART'
                  ? 'bg-[#00529B] text-white'
                  : 'border border-blue-200 bg-white text-slate-600 hover:bg-blue-50'
              }`}
            >
              Mulai Cepat
            </button>
            <button
              type="button"
              onClick={() => setActiveSectionId('RBAC')}
              className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeSectionId === 'RBAC'
                  ? 'bg-[#003B73] text-white'
                  : 'border border-blue-200 bg-white text-slate-600 hover:bg-blue-50'
              }`}
            >
              Hak Akses (RBAC)
            </button>
            {USER_GUIDE_SECTIONS.map((sec) => {
              const active = activeSectionId === sec.id;
              const style = ACCENT_STYLES[sec.accentColor];
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveSectionId(sec.id);
                    setCollapsedIds((prev) => ({ ...prev, [sec.id]: false }));
                  }}
                  className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? style.pillActive
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sec.chapter}: {sec.title.split(',')[0].split('&')[0].trim()}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setActiveSectionId('FAQ')}
              className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeSectionId === 'FAQ'
                  ? 'bg-amber-600 text-white'
                  : 'border border-amber-200 bg-white text-slate-600 hover:bg-amber-50'
              }`}
            >
              FAQ ({GUIDE_FAQ_ITEMS.length})
            </button>
          </div>
        </div>
      </section>

      {/* Daftar Isi Interaktif */}
      {activeSectionId === 'ALL' && searchQuery.trim() === '' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#00529B] shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Daftar Isi Buku Panduan ({USER_GUIDE_SECTIONS.length + 3} Bagian Utama)
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              Klik bagian untuk langsung membuka pembahasan
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveSectionId('QUICKSTART');
                setShowQuickStart(true);
              }}
              className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-100/60 p-3 text-left transition-colors"
            >
              <span className="shrink-0 rounded-lg bg-[#00529B] px-2 py-0.5 text-[11px] font-bold text-white">
                Bagian A
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  Panduan Mulai Cepat (6 Langkah)
                </p>
                <p className="text-[11px] text-slate-600 truncate">
                  Urutan setup awal sekolah baru
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSectionId('RBAC');
                setShowRoleMatrix(true);
              }}
              className="flex items-start gap-2.5 rounded-xl border border-blue-300 bg-blue-50/70 hover:bg-blue-100/70 p-3 text-left transition-colors"
            >
              <span className="shrink-0 rounded-lg bg-[#003B73] px-2 py-0.5 text-[11px] font-bold text-white">
                Bagian B
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  Matriks Hak Akses (RBAC)
                </p>
                <p className="text-[11px] text-slate-600 truncate">
                  Kewenangan 4 peran pengguna
                </p>
              </div>
            </button>

            {USER_GUIDE_SECTIONS.map((sec) => {
              const style = ACCENT_STYLES[sec.accentColor];
              return (
                <button
                  key={`toc-${sec.id}`}
                  type="button"
                  onClick={() => {
                    setActiveSectionId(sec.id);
                    setCollapsedIds((prev) => ({ ...prev, [sec.id]: false }));
                  }}
                  className={`flex items-start gap-2.5 rounded-xl border ${style.cardBorder} bg-white hover:bg-slate-50 p-3 text-left transition-colors`}
                >
                  <span
                    className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-bold ${style.badge}`}
                  >
                    {sec.chapter}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {sec.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {sec.steps.length} langkah panduan
                    </p>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveSectionId('FAQ')}
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/60 p-3 text-left transition-colors"
            >
              <span className="shrink-0 rounded-lg bg-amber-600 px-2 py-0.5 text-[11px] font-bold text-white">
                Bagian C
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">
                  Tanya Jawab &amp; Solusi ({GUIDE_FAQ_ITEMS.length} FAQ)
                </p>
                <p className="text-[11px] text-slate-600 truncate">
                  Pemecahan masalah lapangan
                </p>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* Bagian A: Panduan Mulai Cepat (Checklist Setup Awal) */}
      {showQuickStartSection && (
        <section className="rounded-2xl border border-blue-200 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setShowQuickStart((prev) => !prev)}
            className="flex w-full items-center justify-between gap-4 bg-blue-50/70 hover:bg-blue-100/60 px-5 py-4 text-left transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00529B] text-white mt-0.5">
                <Compass className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-block rounded-lg bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-[#00529B]">
                    Mulai Cepat
                  </span>
                  <span className="text-[11px] font-bold text-[#00529B] font-mono-tabular">
                    Progres: {completedQuickStartCount} / {QUICK_START_CHECKLIST.length} Langkah
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Checklist Setup Awal Sekolah (6 Langkah Praktis)
                </h2>
                <p className="text-xs text-slate-600">
                  Tandai setiap langkah yang sudah selesai saat pertama kali menyiapkan aplikasi MAS.T3R untuk sekolah Anda.
                </p>
              </div>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
              {showQuickStart ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </button>

          {showQuickStart && (
            <div className="border-t border-slate-100 p-5 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {QUICK_START_CHECKLIST.map((item) => {
                  const done = Boolean(checkedQuickStart[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleQuickStartItem(item.id)}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                        done
                          ? 'border-emerald-300 bg-emerald-50/50'
                          : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {done ? <Check className="h-3.5 w-3.5" /> : item.stepNo}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3
                            className={`text-xs sm:text-sm font-bold ${
                              done ? 'text-emerald-900 line-through' : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {item.description}
                        </p>
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00529B]">
                          <ListChecks className="h-3 w-3 shrink-0" />
                          <span>Menu: {item.menuPath}</span>
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Bagian B: Matriks Hak Akses Peran (RBAC) */}
      {showRoleMatrixSection && (
        <section className="rounded-2xl border border-blue-200 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setShowRoleMatrix((prev) => !prev)}
            className="flex w-full items-center justify-between gap-4 bg-blue-50/70 hover:bg-blue-100/60 px-5 py-4 text-left transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#003B73] text-white mt-0.5">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <span className="inline-block rounded-lg bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-[#003B73]">
                  Hak Akses (RBAC)
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Matriks Kewenangan 4 Peran Pengguna
                </h2>
                <p className="text-xs text-slate-600">
                  Ringkasan fitur yang dapat diakses oleh Admin, Wakasek Sarpras, Petugas Sarpras, dan Kepala Sekolah.
                </p>
              </div>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
              {showRoleMatrix ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </button>

          {showRoleMatrix && (
            <div className="border-t border-slate-100 p-4 sm:p-5 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-blue-200 bg-blue-50/70 text-[#002E5C]">
                    <th className="py-2.5 px-3 font-bold">Fitur / Kewenangan</th>
                    <th className="py-2.5 px-3 font-bold">Admin</th>
                    <th className="py-2.5 px-3 font-bold">Wakasek (WKS)</th>
                    <th className="py-2.5 px-3 font-bold">Petugas Sarpras</th>
                    <th className="py-2.5 px-3 font-bold">Kepala Sekolah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ROLE_PERMISSION_MATRIX.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {row.feature}
                      </td>
                      <td className="py-2.5 px-3 text-emerald-700 font-semibold">
                        {row.admin}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{row.wakasek}</td>
                      <td className="py-2.5 px-3 text-slate-700">{row.petugas}</td>
                      <td className="py-2.5 px-3 text-slate-700">{row.kepsek}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Empty Search State */}
      {nothingFound ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Topik panduan tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba gunakan kata kunci lain atau tampilkan semua bagian panduan.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveSectionId('ALL');
            }}
            className="mt-4 min-h-[40px] rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-semibold text-[#00529B] hover:bg-blue-100"
          >
            Tampilkan Semua Panduan
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSections.map((section) => {
            const isCollapsed = Boolean(collapsedIds[section.id]);
            const style = ACCENT_STYLES[section.accentColor];
            const shotUrl = screenshots[section.id];
            const shotMeta = getGuideScreenshotMeta(section.id);

            return (
              <article
                key={section.id}
                className={`rounded-2xl border ${style.cardBorder} bg-white overflow-hidden`}
              >
                <button
                  type="button"
                  onClick={() => toggleCollapse(section.id)}
                  className={`flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors ${style.headerBg}`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}
                      >
                        {section.chapter}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {section.steps.length} langkah
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">
                      {section.title}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {section.summary}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500">
                    {isCollapsed ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronUp className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="border-t border-slate-100 p-5 space-y-5">
                    {/* Annotated Screenshot Preview */}
                    <div
                      className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${style.screenshotBorder}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <Camera className="h-4 w-4 text-slate-600 shrink-0" />
                          <span>{shotMeta.title}</span>
                        </div>
                        {shotUrl && (
                          <button
                            type="button"
                            onClick={() => setZoomedSectionId(section.id)}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                            <span>Perbesar Tangkapan Layar</span>
                          </button>
                        )}
                      </div>

                      {shotUrl ? (
                        <button
                          type="button"
                          onClick={() => setZoomedSectionId(section.id)}
                          className="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-[#00529B]"
                          title="Klik untuk memperbesar tangkapan layar"
                        >
                          <img
                            src={shotUrl}
                            alt={shotMeta.title}
                            className="w-full h-auto object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                          />
                        </button>
                      ) : (
                        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-xs text-slate-400">
                          Menyiapkan tangkapan layar fitur...
                        </div>
                      )}

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {shotMeta.caption}
                      </p>

                      {shotMeta.callouts.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {shotMeta.callouts.map((callout) => (
                            <div
                              key={callout}
                              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-medium text-slate-700 leading-snug"
                            >
                              {callout}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Numbered Steps */}
                    <ol className="space-y-3">
                      {section.steps.map((step, idx) => (
                        <li
                          key={step.title}
                          className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3.5"
                        >
                          <span
                            className={`font-mono-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${style.stepNum}`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 space-y-1">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                              {step.title}
                            </h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {step.description}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {/* Important Note Warning */}
                    {section.importantNote && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-xs text-rose-900">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="font-bold">Catatan Penting</p>
                          <p className="leading-relaxed">{section.importantNote}</p>
                        </div>
                      </div>
                    )}

                    {/* Tips Praktis */}
                    {section.tips.length > 0 && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                        <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-bold">Tips Praktis</p>
                          <ul className="space-y-1 list-disc pl-4">
                            {section.tips.map((tip) => (
                              <li key={tip} className="leading-relaxed">
                                {tip}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Bagian C: Tanya Jawab (FAQ) & Pemecahan Masalah */}
      {filteredFaqs.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-white overflow-hidden">
          <div className="flex items-start gap-3 bg-amber-50/70 px-5 py-4 border-b border-amber-100">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white mt-0.5">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <span className="inline-block rounded-lg bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                FAQ &amp; Solusi
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Tanya Jawab &amp; Pemecahan Masalah Umum ({filteredFaqs.length})
              </h2>
              <p className="text-xs text-slate-600">
                Klik pertanyaan di bawah ini untuk melihat solusi cepat kendala penggunaan maupun sinkronisasi.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredFaqs.map((faq) => {
              const isSearching = searchQuery.trim().length > 0;
              const isOpen = isSearching || Boolean(openFaqIds[faq.id]);
              return (
                <div key={faq.id} className="bg-white">
                  <button
                    type="button"
                    onClick={() => toggleFaq(faq.id)}
                    className="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {faq.category}
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {faq.question}
                      </p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 mt-1">
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-0.5">
                      <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs text-slate-700 leading-relaxed">
                        {faq.answer}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Zoom / Lightbox Modal */}
      {zoomedSection && zoomedMeta && zoomedUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-6"
          onClick={() => setZoomedSectionId(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl p-4 sm:p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#00529B]">
                  {zoomedSection.chapter} — {zoomedSection.title}
                </p>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {zoomedMeta.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomedSectionId(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                aria-label="Tutup pratinjau"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src={zoomedUrl}
                alt={zoomedMeta.title}
                className="w-full h-auto"
              />
            </div>

            <p className="text-xs text-slate-600">{zoomedMeta.caption}</p>

            {zoomedMeta.callouts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {zoomedMeta.callouts.map((c) => (
                  <div
                    key={c}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    {c}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

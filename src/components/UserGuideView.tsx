import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Lightbulb,
  Search,
  X,
  ZoomIn,
} from 'lucide-react';
import { AppSettings } from '../types/inventory';
import { GuideSection, USER_GUIDE_SECTIONS } from '../data/userGuideData';
import { exportUserGuidePDF } from '../lib/guidePdf';
import {
  getGuideScreenshotMeta,
  renderGuideChapterScreenshot,
} from '../lib/guideScreenshots';

interface UserGuideViewProps {
  settings: AppSettings;
}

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
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [screenshots, setScreenshots] = useState<Record<string, string>>({});
  const [zoomedSectionId, setZoomedSectionId] = useState<string | null>(null);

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

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return USER_GUIDE_SECTIONS.filter((sec) => {
      if (activeSectionId !== 'ALL' && sec.id !== activeSectionId) return false;
      if (!q) return true;
      const meta = getGuideScreenshotMeta(sec.id);
      const haystack = [
        sec.chapter,
        sec.title,
        sec.summary,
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

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const filename = await exportUserGuidePDF(settings);
      setFeedback(
        `Buku Panduan PDF (A4) beserta tangkapan layar berhasil diunduh: ${filename}`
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

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header & Download PDF Action */}
      <section className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/75 via-white to-teal-50/50 p-6 sm:p-8 text-center space-y-4">
        <div className="flex flex-col items-center justify-center space-y-3.5">
          <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl bg-white border-2 border-cyan-300 shadow-md overflow-hidden p-2">
            <img
              src="/assets/aistudio/Untitled_design_6a23ca98.png"
              alt="MAS.T3R Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-1 max-w-2xl">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Buku Panduan Pengguna {settings.appName}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Panduan berurutan dari awal hingga akhir ({settings.schoolName}) beserta tangkapan layar beranotasi untuk tampilan Web Desktop &amp; Daftar HP: mulai dari Halaman Login (Logo tetap MAS.T3R bersih di atas tab Masuk/Daftar Akun, Cek Penulisan Password &amp; Nomor WhatsApp), Beranda (Sidebar anti-terpotong, tombol Pengaturan dropdown di bilah atas sebelah Pengguna &amp; Sebaran Nilai), Manajemen Lokasi &amp; Aset (Interval Servis hingga 3 Tahun, Input Cepat, Kartu Servis, Aksi Massal &amp; Counter otomatis menyesuaikan saat hapus), Pindai QR &amp; T&amp;J 121, Kelola Database MAS.T3R (Interval Auto-Kirim bebas, Apps Script v2.2, hasil Cek Koneksi di bawah tombol &amp; Excel 5-Tab), Pengaturan Umum ringkas, Pengguna &amp; WA (angka 0 di depan terjaga &amp; cek penulisan password), Backup/Restore (.json &amp; pulihkan .xlsx), hingga Laporan Resmi A4 &amp; Kirim Email / WhatsApp (Pilih Pakai wa.me Tanpa Token atau Gateway Fonnte/Wablas langsung, tutup otomatis setelah terkirim).
            </p>
          </div>
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60 transition-colors shadow-xs mt-1"
          >
            <Download className="h-4 w-4" />
            <span>
              {downloadingPdf
                ? 'Menyiapkan PDF + Gambar...'
                : 'Unduh Buku Panduan (PDF)'}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {errorMsg}
          </div>
        )}

        {feedback && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Search & Chapter Filter */}
        <div className="space-y-3 pt-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-600" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari topik panduan (misal: MAS.T3R, WhatsApp, Kirim Email, Auto-Kirim, 3 Tahun, 1 Lembar)..."
              className="min-h-[44px] w-full rounded-xl border border-cyan-200 bg-white pl-10 pr-4 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveSectionId('ALL')}
              className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeSectionId === 'ALL'
                  ? 'bg-cyan-600 text-white'
                  : 'border border-cyan-200 bg-white text-slate-600 hover:bg-cyan-50'
              }`}
            >
              Semua Bab ({USER_GUIDE_SECTIONS.length})
            </button>
            {USER_GUIDE_SECTIONS.map((sec) => {
              const active = activeSectionId === sec.id;
              const style = ACCENT_STYLES[sec.accentColor];
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSectionId(sec.id)}
                  className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? style.pillActive
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sec.chapter}: {sec.title.split(',')[0].split('&')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Guide Chapters */}
      {filteredSections.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Topik panduan tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba gunakan kata kunci lain atau tampilkan semua bab.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveSectionId('ALL');
            }}
            className="mt-4 min-h-[40px] rounded-xl border border-cyan-200 bg-cyan-50 px-4 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
          >
            Tampilkan Semua Bab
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
                    <span
                      className={`inline-block rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}
                    >
                      {section.chapter}
                    </span>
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
                          className="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-cyan-500"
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

                    {section.tips.length > 0 && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                        <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-bold">Tips Praktis</p>
                          {section.tips.map((tip) => (
                            <p key={tip} className="leading-relaxed">
                              {tip}
                            </p>
                          ))}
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
                <p className="text-xs font-bold text-cyan-700">
                  {zoomedSection.chapter} — {zoomedSection.title}
                </p>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {zoomedMeta.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomedSectionId(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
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

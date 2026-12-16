import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Package,
  PieChart,
  ShieldAlert,
  Wallet,
  Wrench,
} from 'lucide-react';
import {
  AppSettings,
  InventoryItem,
  ItemCondition,
  LocationRoom,
  TabView,
} from '../types/inventory';
import {
  formatDateID,
  formatRupiah,
  getMaintenanceStatus,
  sortLocationsByNumber,
} from '../lib/utils';
import { APP_EXPANSION, APP_TAGLINE } from '../data/seedData';
import { BrandLogo } from './BrandLogo';
import {
  ConditionFilter,
  getMaintenanceFilterBucket,
  MaintenanceFilter,
} from './InventoryView';

interface DashboardViewProps {
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  onNavigate: (tab: TabView, roomIdFilter?: string) => void;
  onSelectItem: (item: InventoryItem) => void;
  onOpenNotifications: () => void;
  onViewDamagedItems: () => void;
  onViewMaintenanceStatus?: (status: MaintenanceFilter) => void;
  onViewCondition?: (condition: ConditionFilter) => void;
  canOpenAssets?: boolean;
  userRoleLabel?: string;
}

function formatCompactRupiah(amount: number): string {
  if (!amount) return 'Rp 0';
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)} Rb`;
  }
  return formatRupiah(amount);
}

const CONDITION_META: {
  key: ItemCondition;
  label: string;
  stroke: string;
  barClass: string;
  dotClass: string;
  textClass: string;
  rowHover: string;
}[] = [
  {
    key: 'Baik',
    label: 'Baik',
    stroke: '#10b981',
    barClass: 'bg-emerald-500',
    dotClass: 'bg-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    rowHover: 'hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30',
  },
  {
    key: 'Perlu Perawatan',
    label: 'Perlu Perawatan',
    stroke: '#f59e0b',
    barClass: 'bg-amber-500',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700 dark:text-amber-300',
    rowHover: 'hover:bg-amber-50/70 dark:hover:bg-amber-950/30',
  },
  {
    key: 'Rusak Ringan',
    label: 'Rusak Ringan',
    stroke: '#f97316',
    barClass: 'bg-orange-500',
    dotClass: 'bg-orange-500',
    textClass: 'text-orange-700 dark:text-orange-300',
    rowHover: 'hover:bg-orange-50/70 dark:hover:bg-orange-950/30',
  },
  {
    key: 'Rusak Berat',
    label: 'Rusak Berat',
    stroke: '#e11d48',
    barClass: 'bg-rose-600',
    dotClass: 'bg-rose-600',
    textClass: 'text-rose-700 dark:text-rose-300',
    rowHover: 'hover:bg-rose-50/70 dark:hover:bg-rose-950/30',
  },
];

const BAR_COLORS = [
  'bg-[#00529B]',
  'bg-blue-600',
  'bg-amber-500',
  'bg-sky-600',
  'bg-rose-500',
  'bg-emerald-600',
  'bg-violet-600',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  locations,
  items,
  onNavigate,
  onSelectItem,
  onOpenNotifications,
  onViewDamagedItems,
  onViewMaintenanceStatus,
  onViewCondition,
  canOpenAssets = true,
  userRoleLabel,
}) => {
  const [bannersExpanded, setBannersExpanded] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('mast3r_dashboard_banners_expanded') === 'true';
    } catch {
      return false;
    }
  });
  const toggleBanners = () => {
    setBannersExpanded((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mast3r_dashboard_banners_expanded', next ? 'true' : 'false');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const [chartState, setChartState] = useState<{
    health: boolean;
    donut: boolean;
    distribution: boolean;
  }>(() => {
    try {
      const raw = window.localStorage.getItem('mast3r_dashboard_charts_expanded');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<{
          health: boolean;
          donut: boolean;
          distribution: boolean;
        }>;
        return {
          health: parsed.health !== false,
          donut: parsed.donut !== false,
          distribution: parsed.distribution !== false,
        };
      }
    } catch {
      // ignore storage errors
    }
    return { health: true, donut: true, distribution: true };
  });

  const updateChartState = (
    updater:
      | Partial<{ health: boolean; donut: boolean; distribution: boolean }>
      | ((prev: { health: boolean; donut: boolean; distribution: boolean }) => {
          health: boolean;
          donut: boolean;
          distribution: boolean;
        })
  ) => {
    setChartState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      try {
        window.localStorage.setItem('mast3r_dashboard_charts_expanded', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const anyChartExpanded =
    chartState.health || chartState.donut || chartState.distribution;
  const toggleAllCharts = () => {
    const nextOpen = !anyChartExpanded;
    updateChartState({
      health: nextOpen,
      donut: nextOpen,
      distribution: nextOpen,
    });
  };

  const [chartGroupBy, setChartGroupBy] = useState<'category' | 'room' | 'itemName'>('category');
  const [chartMetric, setChartMetric] = useState<'value' | 'units'>('value');
  const [alertTab, setAlertTab] = useState<'maintenance' | 'damaged'>('maintenance');
  const [serviceListScope, setServiceListScope] = useState<'ALL' | 'URGENT' | 'SAFE'>('ALL');
  const [showAllServiceCardRows, setShowAllServiceCardRows] = useState(false);
  const [maintenanceTableFilter, setMaintenanceTableFilter] =
    useState<MaintenanceFilter>('ALL');
  const [maintenanceRoomFilter, setMaintenanceRoomFilter] = useState<string>('ALL');
  const [showAllMaintenanceRows, setShowAllMaintenanceRows] = useState(false);

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );

  const totalUnits = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const totalAssetValue = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0),
    [items]
  );

  const legacyItemsCount = useMemo(
    () => items.filter((item) => item.isLegacyAsset).length,
    [items]
  );

  const legacyUnitsCount = useMemo(
    () => items.filter((item) => item.isLegacyAsset).reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const scheduledServiceItems = useMemo(() => {
    const urgencyRank: Record<string, number> = {
      overdue: 0,
      'due-soon': 1,
      scheduled: 2,
      none: 3,
    };
    return items
      .map((item) => ({
        item,
        status: getMaintenanceStatus(item, settings.reminderDaysBefore),
      }))
      .filter(
        (e) =>
          e.status.urgency !== 'none' ||
          e.item.maintenanceIntervalDays > 0 ||
          Boolean(e.item.nextMaintenanceDate)
      )
      .sort((a, b) => {
        const rankDiff =
          (urgencyRank[a.status.urgency] ?? 9) - (urgencyRank[b.status.urgency] ?? 9);
        if (rankDiff !== 0) return rankDiff;
        return (a.status.daysRemaining ?? 99999) - (b.status.daysRemaining ?? 99999);
      });
  }, [items, settings.reminderDaysBefore]);

  const dueItems = useMemo(
    () =>
      scheduledServiceItems.filter(
        (e) => e.status.urgency === 'overdue' || e.status.urgency === 'due-soon'
      ),
    [scheduledServiceItems]
  );

  const overdueCount = useMemo(
    () => dueItems.filter((e) => e.status.urgency === 'overdue').length,
    [dueItems]
  );
  const dueSoonCount = dueItems.length - overdueCount;
  const scheduledSafeCount = Math.max(0, scheduledServiceItems.length - dueItems.length);

  const filteredServiceCardItems = useMemo(() => {
    if (serviceListScope === 'URGENT') return dueItems;
    if (serviceListScope === 'SAFE') {
      return scheduledServiceItems.filter(
        (e) => e.status.urgency !== 'overdue' && e.status.urgency !== 'due-soon'
      );
    }
    return scheduledServiceItems;
  }, [scheduledServiceItems, dueItems, serviceListScope]);

  const rusakRinganItems = useMemo(
    () => items.filter((i) => i.condition === 'Rusak Ringan'),
    [items]
  );
  const rusakBeratItems = useMemo(
    () => items.filter((i) => i.condition === 'Rusak Berat'),
    [items]
  );
  const damagedItems = useMemo(
    () => [...rusakBeratItems, ...rusakRinganItems],
    [rusakBeratItems, rusakRinganItems]
  );
  const damagedCount = damagedItems.length;
  const damagedUnits = damagedItems.reduce((acc, i) => acc + i.quantity, 0);
  const damagedValue = damagedItems.reduce(
    (acc, i) => acc + i.quantity * i.unitPrice,
    0
  );

  const activeRoomsCount = useMemo(() => {
    const ids = new Set(items.map((i) => i.locationId).filter(Boolean));
    return locations.filter((l) => ids.has(l.id)).length;
  }, [items, locations]);

  const conditionStats = useMemo(() => {
    return CONDITION_META.map((meta) => {
      const matching = items.filter((i) => i.condition === meta.key);
      const units = matching.reduce((acc, i) => acc + i.quantity, 0);
      const value = matching.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
      const pct = totalUnits > 0 ? Math.round((units / totalUnits) * 100) : 0;
      return {
        ...meta,
        itemCount: matching.length,
        units,
        value,
        pct,
      };
    });
  }, [items, totalUnits]);

  const goodPct = conditionStats.find((c) => c.key === 'Baik')?.pct ?? 0;

  const conditionHealthSummary = useMemo(() => {
    const baikItems = items.filter((i) => i.condition === 'Baik');
    const careItems = items.filter((i) => i.condition === 'Perlu Perawatan');
    const baikUnits = baikItems.reduce((acc, i) => acc + i.quantity, 0);
    const careUnits = careItems.reduce((acc, i) => acc + i.quantity, 0);
    const ringanUnits = rusakRinganItems.reduce((acc, i) => acc + i.quantity, 0);
    const beratUnits = rusakBeratItems.reduce((acc, i) => acc + i.quantity, 0);

    const calcPct = (units: number) =>
      totalUnits > 0 ? Math.round((units / totalUnits) * 100) : 0;

    return {
      baik: {
        units: baikUnits,
        itemCount: baikItems.length,
        value: baikItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
        pct: calcPct(baikUnits),
      },
      rusak: {
        units: damagedUnits,
        itemCount: damagedCount,
        ringanUnits,
        beratUnits,
        value: damagedValue,
        pct: calcPct(damagedUnits),
      },
      perluPerbaikan: {
        units: careUnits,
        itemCount: careItems.length,
        value: careItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
        pct: calcPct(careUnits),
      },
    };
  }, [
    items,
    rusakRinganItems,
    rusakBeratItems,
    damagedUnits,
    damagedCount,
    damagedValue,
    totalUnits,
  ]);

  const donutSegments = useMemo(() => {
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    let accumulated = 0;
    return conditionStats
      .filter((c) => c.units > 0 && totalUnits > 0)
      .map((c) => {
        const fraction = c.units / totalUnits;
        const dashLength = fraction * circumference;
        const offset = -accumulated;
        accumulated += dashLength;
        return {
          ...c,
          circumference,
          dashArray: `${dashLength} ${circumference - dashLength}`,
          dashOffset: offset,
        };
      });
  }, [conditionStats, totalUnits]);

  const distributionBars = useMemo(() => {
    const map = new Map<string, { label: string; value: number; units: number; count: number }>();

    if (chartGroupBy === 'category') {
      for (const item of items) {
        const key = item.category || 'Lainnya';
        const prev = map.get(key) ?? { label: key, value: 0, units: 0, count: 0 };
        prev.value += item.isLegacyAsset ? 0 : item.quantity * item.unitPrice;
        prev.units += item.quantity;
        prev.count += 1;
        map.set(key, prev);
      }
    } else if (chartGroupBy === 'itemName') {
      for (const item of items) {
        const rawLabel = item.name.trim() || 'Tanpa Nama';
        const key = rawLabel.toLowerCase();
        const prev = map.get(key) ?? { label: rawLabel, value: 0, units: 0, count: 0 };
        prev.value += item.isLegacyAsset ? 0 : item.quantity * item.unitPrice;
        prev.units += item.quantity;
        prev.count += 1;
        map.set(key, prev);
      }
    } else {
      for (const item of items) {
        const room = locationMap.get(item.locationId);
        const key = room ? room.id : 'unassigned';
        const label = room ? room.name : 'Tanpa Ruangan';
        const prev = map.get(key) ?? { label, value: 0, units: 0, count: 0 };
        prev.value += item.isLegacyAsset ? 0 : item.quantity * item.unitPrice;
        prev.units += item.quantity;
        prev.count += 1;
        map.set(key, prev);
      }
    }

    const sorted = Array.from(map.values()).sort((a, b) =>
      chartMetric === 'value' ? b.value - a.value : b.units - a.units
    );

    const top = sorted.slice(0, 6);
    if (sorted.length > 6) {
      const rest = sorted.slice(6).reduce(
        (acc, cur) => ({
          label: 'Lainnya',
          value: acc.value + cur.value,
          units: acc.units + cur.units,
          count: acc.count + cur.count,
        }),
        { label: 'Lainnya', value: 0, units: 0, count: 0 }
      );
      top.push(rest);
    }

    const maxMetric = Math.max(
      1,
      ...top.map((d) => (chartMetric === 'value' ? d.value : d.units))
    );

    return top.map((d) => {
      const metricVal = chartMetric === 'value' ? d.value : d.units;
      const totalBase = chartMetric === 'value' ? totalAssetValue : totalUnits;
      const sharePct = totalBase > 0 ? Math.round((metricVal / totalBase) * 100) : 0;
      const widthPct = Math.max(4, Math.round((metricVal / maxMetric) * 100));
      return {
        ...d,
        sharePct,
        widthPct,
      };
    });
  }, [items, locationMap, chartGroupBy, chartMetric, totalAssetValue, totalUnits]);

  const roomSummaries = useMemo(() => {
    return locations
      .map((room) => {
        const rItems = items.filter((i) => i.locationId === room.id);
        const units = rItems.reduce((acc, i) => acc + i.quantity, 0);
        const value = rItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
        const goodUnits = rItems
          .filter((i) => i.condition === 'Baik')
          .reduce((acc, i) => acc + i.quantity, 0);
        const careUnits = rItems
          .filter((i) => i.condition === 'Perlu Perawatan')
          .reduce((acc, i) => acc + i.quantity, 0);
        const brokenUnits = rItems
          .filter((i) => i.condition === 'Rusak Ringan' || i.condition === 'Rusak Berat')
          .reduce((acc, i) => acc + i.quantity, 0);
        return {
          room,
          itemCount: rItems.length,
          units,
          value,
          goodPct: units > 0 ? (goodUnits / units) * 100 : 0,
          carePct: units > 0 ? (careUnits / units) * 100 : 0,
          brokenPct: units > 0 ? (brokenUnits / units) * 100 : 0,
          brokenUnits,
        };
      })
      .sort((a, b) => b.value - a.value || b.units - a.units);
  }, [locations, items]);

  const maintenanceMonitorBase = useMemo(() => {
    const urgencyRank: Record<string, number> = {
      overdue: 0,
      'due-soon': 1,
      scheduled: 2,
      none: 3,
    };

    return items
      .filter(
        (item) => maintenanceRoomFilter === 'ALL' || item.locationId === maintenanceRoomFilter
      )
      .map((item) => {
        const { bucket, status } = getMaintenanceFilterBucket(
          item,
          settings.reminderDaysBefore
        );
        return { item, bucket, status };
      })
      .sort((a, b) => {
        const rankDiff =
          (urgencyRank[a.status.urgency] ?? 9) - (urgencyRank[b.status.urgency] ?? 9);
        if (rankDiff !== 0) return rankDiff;
        return (a.status.daysRemaining ?? 99999) - (b.status.daysRemaining ?? 99999);
      });
  }, [items, maintenanceRoomFilter, settings.reminderDaysBefore]);

  const maintenanceMonitorCounts = useMemo(() => {
    const counts = { ALL: maintenanceMonitorBase.length, OVERDUE: 0, DUE_SOON: 0, AMAN: 0 };
    for (const row of maintenanceMonitorBase) {
      counts[row.bucket] += 1;
    }
    return counts;
  }, [maintenanceMonitorBase]);

  const filteredMaintenanceRows = useMemo(() => {
    if (maintenanceTableFilter === 'ALL') return maintenanceMonitorBase;
    return maintenanceMonitorBase.filter((row) => row.bucket === maintenanceTableFilter);
  }, [maintenanceMonitorBase, maintenanceTableFilter]);

  const displayedMaintenanceRows = showAllMaintenanceRows
    ? filteredMaintenanceRows
    : filteredMaintenanceRows.slice(0, 8);

  return (
    <div className="space-y-5">
      {!bannersExpanded ? (
        <section
          aria-label="Ringkasan Atas Beranda (Minimized)"
          className="rounded-2xl border border-[#00529B]/20 bg-gradient-to-r from-[#00529B]/8 via-white to-sky-50/70 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#00529B] text-white">
                <Package className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {settings.schoolName}
              </span>
              {userRoleLabel && (
                <span className="hidden sm:inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#00529B] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                  {userRoleLabel}
                </span>
              )}
            </div>
            <span className="hidden md:inline text-slate-300 dark:text-slate-700">|</span>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              <span>
                <strong className="font-mono-tabular text-slate-900 dark:text-white">
                  {totalUnits.toLocaleString('id-ID')} unit
                </strong>{' '}
                ({items.length} jenis)
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span>
                <strong className="font-mono-tabular text-sky-700 dark:text-sky-300">
                  {activeRoomsCount}
                </strong>
                /{locations.length} ruangan
              </span>
              {legacyItemsCount > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    {legacyItemsCount} entri Aset Lama
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(canOpenAssets ? 'items' : 'reports')}
              className="hidden sm:inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#00529B] px-2.5 text-[11px] font-bold text-white hover:bg-[#003B73] transition-colors"
            >
              <span>{canOpenAssets ? 'Semua Aset' : 'Laporan'}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
            {canOpenAssets && (
              <button
                type="button"
                onClick={() => onNavigate('locations')}
                className="hidden sm:inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors"
              >
                <Building2 className="h-3 w-3 text-[#00529B]" />
                <span>Ruangan</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleAllCharts}
              aria-expanded={anyChartExpanded}
              className="hidden sm:inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-800 px-2.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-slate-700 transition-colors"
              title={
                anyChartExpanded
                  ? 'Sembunyikan / minimize semua grafik Beranda'
                  : 'Tampilkan semua grafik Beranda'
              }
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>{anyChartExpanded ? 'Minimize Grafik' : 'Tampilkan Grafik'}</span>
            </button>
            <button
              type="button"
              onClick={toggleBanners}
              aria-expanded={false}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800 px-2.5 text-[11px] font-semibold text-[#00529B] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
              title="Tampilkan banner lengkap Beranda"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Tampilkan Banner</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {/* Executive School Overview Header */}
          <section className="rounded-2xl border border-[#00529B]/20 bg-gradient-to-r from-[#00529B] via-[#004482] to-[#003B73] p-5 sm:p-6 text-white shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="rounded-xl bg-white p-1.5 shadow-sm shrink-0 hover:scale-[1.02] transition-transform"
                  title="Dashboard Utama"
                >
                  <BrandLogo
                    logoDataUrl={settings.customLogo}
                    appName={settings.appName}
                    size="lg"
                  />
                </button>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold tracking-wide text-blue-100">
                    <button
                      type="button"
                      onClick={() => onNavigate('home')}
                      className="font-bold uppercase tracking-wider hover:underline text-left"
                    >
                      {settings.appName}
                    </button>
                    <span className="opacity-60">•</span>
                    <span>{APP_EXPANSION}</span>
                    {userRoleLabel && (
                      <>
                        <span className="opacity-60">•</span>
                        <span className="text-amber-200 uppercase tracking-wider">
                          {userRoleLabel}
                        </span>
                      </>
                    )}
                  </div>
                  <h1 className="text-lg sm:text-2xl font-extrabold text-white break-words">
                    {settings.schoolName}
                  </h1>
                  <p className="text-xs text-sky-100/95 break-words">{APP_TAGLINE}</p>
                </div>
              </div>
              <div className="flex items-center justify-end shrink-0">
                <button
                  type="button"
                  onClick={toggleBanners}
                  aria-expanded={true}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
                  title="Sembunyikan / minimize banner Beranda"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Minimize Banner</span>
                </button>
              </div>
            </div>
          </section>

          {/* Total Semua Aset di Semua Ruangan Banner (#13) */}
          <section
            aria-label="Total Semua Aset di Semua Ruangan"
            className="rounded-2xl border border-sky-200 dark:border-sky-800 bg-gradient-to-r from-sky-50/90 via-white to-cyan-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-2xs"
          >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-sm">
                <Package className="h-6 w-6" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  Total Semua Aset di Semua Ruangan
                </p>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                    {totalUnits.toLocaleString('id-ID')} unit
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                    (<strong className="font-mono-tabular text-sky-700 dark:text-sky-300">{items.length}</strong> jenis barang) tersebar di{' '}
                    <strong className="font-mono-tabular text-cyan-700 dark:text-cyan-300">
                      {activeRoomsCount}
                    </strong>{' '}
                    dari {locations.length} ruangan
                    {legacyItemsCount > 0 && (
                      <span className="ml-1.5 inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {legacyItemsCount} entri ({legacyUnitsCount} unit) Aset Lama
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(canOpenAssets ? 'items' : 'reports')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-xs font-bold text-white hover:bg-sky-700 transition-colors"
              >
                <span>{canOpenAssets ? 'Lihat Semua Aset' : 'Lihat Laporan'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              {canOpenAssets && (
                <button
                  type="button"
                  onClick={() => onNavigate('locations')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-200 dark:border-sky-700 bg-white dark:bg-slate-800 px-3.5 text-xs font-semibold text-sky-800 dark:text-sky-200 hover:bg-sky-50 transition-colors"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Per Ruangan</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* 4-Card Executive KPI Grid */}
      <section
        aria-label="Ringkasan Eksekutif Sarpras"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* 1. Total Nilai Aset (Indigo) */}
        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="group relative overflow-hidden rounded-2xl border border-indigo-200/80 dark:border-slate-800 bg-gradient-to-br from-indigo-50/45 via-white to-white dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 text-left hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-indigo-600" />
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-2.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800">
                <Wallet className="h-4 w-4" />
              </span>
              <span>Total Nilai Aset</span>
            </span>
            <ArrowRight className="h-4 w-4 text-indigo-400 group-hover:text-indigo-700 group-hover:translate-x-0.5 transition-all" />
          </div>
          <p className="mt-3.5 font-mono-tabular text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 truncate">
            {formatRupiah(totalAssetValue)}
          </p>
          <div className="mt-2.5 pt-2.5 border-t border-indigo-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                {totalUnits}
              </strong>{' '}
              unit{legacyItemsCount > 0 ? ` (${legacyItemsCount} lama)` : ''}
            </span>
            <span>
              <strong className="font-mono-tabular text-indigo-700 dark:text-indigo-300">
                {items.length}
              </strong>{' '}
              jenis aset
            </span>
          </div>
        </button>

        {/* 2. Aset Kategori Rusak (Rose Frame + Semantic Value) */}
        <button
          type="button"
          onClick={canOpenAssets ? onViewDamagedItems : () => onNavigate('reports')}
          className="group relative overflow-hidden rounded-2xl border border-rose-200/80 dark:border-slate-800 bg-gradient-to-br from-rose-50/45 via-white to-white dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 text-left hover:border-rose-400 dark:hover:border-rose-500 transition-colors"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-rose-600" />
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-2.5 text-xs font-bold text-rose-900 dark:text-rose-200">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 border-rose-200/80 dark:border-rose-800">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <span>Aset Kategori Rusak</span>
            </span>
            <ArrowRight className="h-4 w-4 text-rose-400 group-hover:text-rose-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-3.5 flex items-baseline gap-2">
            <p
              className={`font-mono-tabular text-xl sm:text-2xl font-extrabold ${
                damagedCount > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {damagedCount} jenis
            </p>
            <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
              ({damagedUnits} unit)
            </span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-rose-100/80 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            <span>
              Ringan:{' '}
              <strong className="font-mono-tabular text-orange-700 dark:text-orange-300">
                {rusakRinganItems.length}
              </strong>{' '}
              · Berat:{' '}
              <strong className="font-mono-tabular text-rose-700 dark:text-rose-300">
                {rusakBeratItems.length}
              </strong>
            </span>
            <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
              {formatCompactRupiah(damagedValue)}
            </span>
          </div>
        </button>

        {/* 3. Jadwal Perawatan (Amber Frame + Semantic Value) */}
        <button
          type="button"
          onClick={canOpenAssets ? onOpenNotifications : () => onNavigate('reports')}
          className="group relative overflow-hidden rounded-2xl border border-amber-200/80 dark:border-slate-800 bg-gradient-to-br from-amber-50/45 via-white to-white dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 text-left hover:border-amber-400 dark:hover:border-amber-500 transition-colors"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-2.5 text-xs font-bold text-amber-900 dark:text-amber-200">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800">
                <Wrench className="h-4 w-4" />
              </span>
              <span>Jadwal Perawatan</span>
            </span>
            <ArrowRight className="h-4 w-4 text-amber-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <div className="mt-3.5 flex items-baseline gap-2">
            <p
              className={`font-mono-tabular text-xl sm:text-2xl font-extrabold ${
                dueItems.length > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {dueItems.length > 0 ? `${dueItems.length} mendesak` : `${scheduledServiceItems.length} terjadwal`}
            </p>
            {dueItems.length > 0 && (
              <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
                ({scheduledServiceItems.length} total)
              </span>
            )}
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-amber-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            <span>
              Terlambat:{' '}
              <strong className="font-mono-tabular text-rose-700 dark:text-rose-300">
                {overdueCount}
              </strong>{' '}
              · Segera:{' '}
              <strong className="font-mono-tabular text-amber-700 dark:text-amber-300">
                {dueSoonCount}
              </strong>
            </span>
            <span>
              Aman:{' '}
              <strong className="font-mono-tabular text-emerald-700 dark:text-emerald-300">
                {scheduledSafeCount}
              </strong>
            </span>
          </div>
        </button>

        {/* 4. Lokasi Ruangan (Teal) */}
        <button
          type="button"
          onClick={() => onNavigate(canOpenAssets ? 'locations' : 'reports')}
          className="group relative overflow-hidden rounded-2xl border border-teal-200/80 dark:border-slate-800 bg-gradient-to-br from-teal-50/45 via-white to-white dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 text-left hover:border-teal-400 dark:hover:border-teal-500 transition-colors"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-teal-600" />
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="inline-flex items-center gap-2.5 text-xs font-bold text-teal-900 dark:text-teal-200">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800">
                <Building2 className="h-4 w-4" />
              </span>
              <span>Lokasi &amp; Ruangan</span>
            </span>
            <ArrowRight className="h-4 w-4 text-teal-400 group-hover:text-teal-700 group-hover:translate-x-0.5 transition-all" />
          </div>
          <p className="mt-3.5 font-mono-tabular text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {locations.length} ruangan
          </p>
          <div className="mt-2.5 pt-2.5 border-t border-teal-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              <strong className="font-mono-tabular text-teal-700 dark:text-teal-300">
                {activeRoomsCount}
              </strong>{' '}
              terisi aset
            </span>
            <span>
              Baik:{' '}
              <strong className="font-mono-tabular text-emerald-700 dark:text-emerald-300">
                {goodPct}%
              </strong>
            </span>
          </div>
        </button>
      </section>

      {/* Visual Controls Bar for All Charts */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
          <BarChart3 className="h-4 w-4 text-[#00529B] dark:text-blue-300" />
          <span>Grafik &amp; Analitik Kondisi Aset</span>
        </div>
        <button
          type="button"
          onClick={toggleAllCharts}
          aria-expanded={anyChartExpanded}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          title={
            anyChartExpanded
              ? 'Minimize semua grafik di Beranda'
              : 'Tampilkan semua grafik di Beranda'
          }
        >
          {anyChartExpanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
              <span>Minimize Semua Grafik</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 text-[#00529B] dark:text-blue-300" />
              <span>Tampilkan Semua Grafik</span>
            </>
          )}
        </button>
      </div>

      {/* Ringkasan Kondisi Kesehatan Aset (Emerald Framing) */}
      <section
        aria-label="Ringkasan Kesehatan Kondisi Aset Sekolah"
        className="rounded-2xl border border-emerald-200/80 dark:border-slate-800 bg-gradient-to-br from-emerald-50/35 via-white to-white dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Ringkasan Kondisi Kesehatan Aset
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total{' '}
                <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                  {totalUnits}
                </strong>{' '}
                unit ·{' '}
                <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                  {items.length}
                </strong>{' '}
                jenis aset · Tingkat kelayakan{' '}
                <strong className="font-mono-tabular text-emerald-700 dark:text-emerald-300">
                  {goodPct}%
                </strong>
                {!chartState.health && (
                  <span className="ml-2 font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                    (Baik {conditionHealthSummary.baik.pct}% · Perawatan{' '}
                    {conditionHealthSummary.perluPerbaikan.pct}% · Rusak{' '}
                    {conditionHealthSummary.rusak.pct}%)
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                if (canOpenAssets && onViewCondition) {
                  onViewCondition('ALL');
                } else {
                  onNavigate(canOpenAssets ? 'items' : 'reports');
                }
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-emerald-50/70 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-slate-700 whitespace-nowrap transition-colors"
            >
              <span>{canOpenAssets ? 'Lihat Daftar Aset' : 'Buka Laporan'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateChartState((prev) => ({ ...prev, health: !prev.health }))}
              aria-expanded={chartState.health}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              title={chartState.health ? 'Minimize grafik kesehatan aset' : 'Tampilkan grafik kesehatan aset'}
            >
              {chartState.health ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Minimize</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tampilkan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {chartState.health && (
          <>
            {/* Proportional Health Ratio Bar */}
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 flex"
              role="img"
              aria-label={`Proporsi kondisi aset: ${conditionHealthSummary.baik.pct}% Baik, ${conditionHealthSummary.perluPerbaikan.pct}% Perlu Perawatan, ${conditionHealthSummary.rusak.pct}% Rusak`}
            >
              {conditionHealthSummary.baik.units > 0 && (
                <div
                  className="h-full bg-emerald-500 transition-all duration-500"
                  style={{
                    width: `${
                      totalUnits > 0
                        ? (conditionHealthSummary.baik.units / totalUnits) * 100
                        : 0
                    }%`,
                  }}
                />
              )}
              {conditionHealthSummary.perluPerbaikan.units > 0 && (
                <div
                  className="h-full bg-amber-500 transition-all duration-500"
                  style={{
                    width: `${
                      totalUnits > 0
                        ? (conditionHealthSummary.perluPerbaikan.units / totalUnits) * 100
                        : 0
                    }%`,
                  }}
                />
              )}
              {conditionHealthSummary.rusak.units > 0 && (
                <div
                  className="h-full bg-rose-600 transition-all duration-500"
                  style={{
                    width: `${
                      totalUnits > 0
                        ? (conditionHealthSummary.rusak.units / totalUnits) * 100
                        : 0
                    }%`,
                  }}
                />
              )}
            </div>

            {/* 3 Condition Metric Columns separated by crisp hairline borders */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              {/* Baik */}
              <button
                type="button"
                onClick={() => {
                  if (canOpenAssets && onViewCondition) {
                    onViewCondition('Baik');
                  } else {
                    onNavigate(canOpenAssets ? 'items' : 'reports');
                  }
                }}
                className="group flex flex-col justify-between gap-2 bg-emerald-50/35 dark:bg-slate-900 p-4 text-left hover:bg-emerald-50/75 dark:hover:bg-slate-800/80 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>Kondisi Baik</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {conditionHealthSummary.baik.pct}%
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-tabular text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                    {conditionHealthSummary.baik.units}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    unit
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                    {conditionHealthSummary.baik.itemCount}
                  </strong>{' '}
                  jenis ·{' '}
                  <span className="font-mono-tabular">
                    {formatCompactRupiah(conditionHealthSummary.baik.value)}
                  </span>
                </p>
              </button>

              {/* Perlu Perawatan */}
              <button
                type="button"
                onClick={() => {
                  if (canOpenAssets && onViewCondition) {
                    onViewCondition('Perlu Perawatan');
                  } else {
                    onNavigate(canOpenAssets ? 'items' : 'reports');
                  }
                }}
                className="group flex flex-col justify-between gap-2 bg-amber-50/35 dark:bg-slate-900 p-4 text-left hover:bg-amber-50/75 dark:hover:bg-slate-800/80 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                    <span>Perlu Perawatan</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-amber-700 dark:text-amber-300">
                    {conditionHealthSummary.perluPerbaikan.pct}%
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-tabular text-2xl font-extrabold text-amber-700 dark:text-amber-300">
                    {conditionHealthSummary.perluPerbaikan.units}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    unit
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                    {conditionHealthSummary.perluPerbaikan.itemCount}
                  </strong>{' '}
                  jenis ·{' '}
                  <span className="font-mono-tabular">
                    {formatCompactRupiah(conditionHealthSummary.perluPerbaikan.value)}
                  </span>
                </p>
              </button>

              {/* Rusak */}
              <button
                type="button"
                onClick={() => {
                  if (canOpenAssets && onViewCondition) {
                    onViewCondition('DAMAGED');
                  } else if (canOpenAssets) {
                    onViewDamagedItems();
                  } else {
                    onNavigate('reports');
                  }
                }}
                className="group flex flex-col justify-between gap-2 bg-rose-50/35 dark:bg-slate-900 p-4 text-left hover:bg-rose-50/75 dark:hover:bg-slate-800/80 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-600 shrink-0" />
                    <span>Rusak (Ringan &amp; Berat)</span>
                  </span>
                  <span className="font-mono-tabular text-xs font-bold text-rose-700 dark:text-rose-300">
                    {conditionHealthSummary.rusak.pct}%
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-tabular text-2xl font-extrabold text-rose-700 dark:text-rose-300">
                    {conditionHealthSummary.rusak.units}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    unit
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  Ringan:{' '}
                  <strong className="font-mono-tabular text-orange-700 dark:text-orange-300">
                    {conditionHealthSummary.rusak.ringanUnits}
                  </strong>{' '}
                  · Berat:{' '}
                  <strong className="font-mono-tabular text-rose-700 dark:text-rose-300">
                    {conditionHealthSummary.rusak.beratUnits}
                  </strong>{' '}
                  ·{' '}
                  <span className="font-mono-tabular">
                    {formatCompactRupiah(conditionHealthSummary.rusak.value)}
                  </span>
                </p>
              </button>
            </div>
          </>
        )}
      </section>

      {/* Visual Analytics Section (Donut Violet & Distribution Chart Blue) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Donut Chart: Asset Condition Health (Violet Accent) */}
        <div className="lg:col-span-5 rounded-2xl border border-violet-200/80 dark:border-slate-800 bg-gradient-to-br from-violet-50/40 via-white to-white dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 space-y-4">
          <div
            className={`flex items-center justify-between gap-2 ${
              chartState.donut
                ? 'border-b border-violet-100 dark:border-slate-800 pb-3'
                : ''
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                <PieChart className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                  Proporsi Kondisi Fisik
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {chartState.donut
                    ? 'Klik kategori untuk menyaring daftar aset'
                    : `Kondisi Baik ${goodPct}% (${totalUnits} unit)`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {canOpenAssets && (
                <button
                  type="button"
                  onClick={() => onNavigate('items')}
                  className="rounded-lg border border-violet-200 dark:border-slate-700 bg-violet-50/80 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  Detail
                </button>
              )}
              <button
                type="button"
                onClick={() => updateChartState((prev) => ({ ...prev, donut: !prev.donut }))}
                aria-expanded={chartState.donut}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                title={
                  chartState.donut
                    ? 'Minimize grafik Proporsi Kondisi Fisik'
                    : 'Tampilkan grafik Proporsi Kondisi Fisik'
                }
              >
                {chartState.donut ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {chartState.donut &&
            (totalUnits === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Package className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada data aset untuk divisualisasikan.
                </p>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-5">
                {/* SVG Donut Chart */}
                <div className="relative h-36 w-36 shrink-0">
                  <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
                    <circle
                      cx="55"
                      cy="55"
                      r="42"
                      fill="none"
                      strokeWidth="14"
                      className="stroke-slate-100 dark:stroke-slate-800"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.key}
                        cx="55"
                        cy="55"
                        r="42"
                        fill="none"
                        stroke={seg.stroke}
                        strokeWidth="14"
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        className="transition-all duration-500"
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono-tabular text-xl font-extrabold text-emerald-700 dark:text-emerald-300 leading-none">
                      {goodPct}%
                    </span>
                    <span className="mt-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      Kondisi Baik
                    </span>
                    <span className="font-mono-tabular text-[10px] text-slate-400 dark:text-slate-500">
                      {totalUnits} unit
                    </span>
                  </div>
                </div>

                {/* Clean Condition Breakdown List */}
                <div className="flex-1 w-full divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {conditionStats.map((stat) => (
                    <button
                      key={stat.key}
                      type="button"
                      onClick={() => {
                        if (canOpenAssets && onViewCondition) {
                          onViewCondition(stat.key);
                        } else {
                          onNavigate(canOpenAssets ? 'items' : 'reports');
                        }
                      }}
                      className={`w-full px-3 py-2 text-left transition-colors space-y-1 ${stat.rowHover}`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                          <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${stat.dotClass}`} />
                          <span>{stat.label}</span>
                        </span>
                        <span className="font-mono-tabular text-slate-600 dark:text-slate-400">
                          <strong className={stat.textClass}>{stat.units}</strong> unit ({stat.pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${stat.barClass}`}
                          style={{ width: `${stat.units > 0 ? Math.max(4, stat.pct) : 0}%` }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>

        {/* Horizontal Bar Chart: Asset Distribution (Tarakanita Blue Accent) */}
        <div className="lg:col-span-7 rounded-2xl border border-blue-200/80 dark:border-slate-800 bg-gradient-to-br from-blue-50/40 via-white to-white dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 space-y-4">
          <div
            className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
              chartState.distribution
                ? 'border-b border-blue-100 dark:border-slate-800 pb-3'
                : ''
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-950/60 text-[#00529B] dark:text-blue-300 border border-blue-200 dark:border-blue-800 mt-0.5">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                  Sebaran Nilai &amp; Jumlah Aset
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {chartState.distribution
                    ? chartGroupBy === 'category'
                      ? 'Dikelompokkan berdasarkan Kategori Aset'
                      : chartGroupBy === 'itemName'
                      ? 'Dikelompokkan berdasarkan Nama Barang yang sama'
                      : 'Top Ruangan dengan aset terbesar'
                    : distributionBars[0]
                    ? `Tertinggi: ${distributionBars[0].label} (${
                        chartMetric === 'value'
                          ? formatCompactRupiah(distributionBars[0].value)
                          : `${distributionBars[0].units} unit`
                      })`
                    : 'Grafik sedang diminimize'}
                </p>
              </div>
            </div>

            <div className="flex items-start justify-between sm:justify-end gap-2 shrink-0">
              {chartState.distribution && (
                <div className="flex flex-col sm:items-end gap-1.5 w-full sm:w-auto shrink-0">
                  <div className="grid grid-cols-3 sm:inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setChartGroupBy('category')}
                      className={`min-h-[38px] sm:min-h-[30px] rounded-lg px-2.5 py-1 transition-colors whitespace-nowrap ${
                        chartGroupBy === 'category'
                          ? 'bg-[#00529B] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Kategori
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartGroupBy('room')}
                      className={`min-h-[38px] sm:min-h-[30px] rounded-lg px-2.5 py-1 transition-colors whitespace-nowrap ${
                        chartGroupBy === 'room'
                          ? 'bg-[#00529B] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Ruangan
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartGroupBy('itemName')}
                      className={`min-h-[38px] sm:min-h-[30px] rounded-lg px-2.5 py-1 transition-colors whitespace-nowrap ${
                        chartGroupBy === 'itemName'
                          ? 'bg-[#00529B] text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Nama Barang
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setChartMetric('value')}
                      className={`min-h-[38px] sm:min-h-[30px] rounded-lg px-2.5 py-1 transition-colors whitespace-nowrap ${
                        chartMetric === 'value'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Nilai (Rp)
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMetric('units')}
                      className={`min-h-[38px] sm:min-h-[30px] rounded-lg px-2.5 py-1 transition-colors whitespace-nowrap ${
                        chartMetric === 'units'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Jumlah Unit
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  updateChartState((prev) => ({
                    ...prev,
                    distribution: !prev.distribution,
                  }))
                }
                aria-expanded={chartState.distribution}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
                title={
                  chartState.distribution
                    ? 'Minimize grafik Sebaran Nilai & Jumlah Aset'
                    : 'Tampilkan grafik Sebaran Nilai & Jumlah Aset'
                }
              >
                {chartState.distribution ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {chartState.distribution &&
            (distributionBars.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <BarChart3 className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada data aset untuk menampilkan grafik sebaran.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {distributionBars.map((row, idx) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-3 text-xs">
                      <div className="flex items-start gap-2 min-w-0 font-semibold text-slate-800 dark:text-slate-200">
                        <span className="font-mono-tabular text-[11px] text-slate-400 dark:text-slate-500 w-4 shrink-0 pt-0.5">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                            BAR_COLORS[idx % BAR_COLORS.length]
                          }`}
                        />
                        <span className="break-words leading-snug">
                          {row.label}{' '}
                          <span className="font-mono-tabular text-[11px] font-normal text-slate-400 dark:text-slate-500 whitespace-nowrap">
                            ({row.count} {chartGroupBy === 'itemName' ? 'entri' : 'jenis'})
                          </span>
                        </span>
                      </div>
                      <span className="font-mono-tabular text-slate-700 dark:text-slate-300 shrink-0 text-right whitespace-nowrap">
                        {chartMetric === 'value' ? (
                          <>
                            <strong className="text-slate-900 dark:text-white">
                              {formatCompactRupiah(row.value)}
                            </strong>{' '}
                            <span className="text-slate-400 dark:text-slate-500">
                              ({row.sharePct}%)
                            </span>
                          </>
                        ) : (
                          <>
                            <strong className="text-slate-900 dark:text-white">
                              {row.units} unit
                            </strong>{' '}
                            <span className="text-slate-400 dark:text-slate-500">
                              ({row.sharePct}%)
                            </span>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          BAR_COLORS[idx % BAR_COLORS.length]
                        }`}
                        style={{ width: `${row.widthPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ))}
        </div>
      </section>

      {/* Actionable Operational Split: Alerts (Amber/Rose) & Top Room Valuations (Teal) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Prioritas Perhatian: Servis & Aset Rusak */}
        <section
          className={`lg:col-span-6 rounded-2xl border p-4 sm:p-5 ${
            alertTab === 'maintenance'
              ? 'border-amber-200/80 bg-gradient-to-br from-amber-50/35 via-white to-white dark:border-slate-800 dark:from-slate-900 dark:to-slate-900'
              : 'border-rose-200/80 bg-gradient-to-br from-rose-50/35 via-white to-white dark:border-slate-800 dark:from-slate-900 dark:to-slate-900'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100/80 dark:border-slate-800 pb-3.5">
            <div className="grid grid-cols-2 sm:inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1 text-xs font-bold w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setAlertTab('maintenance')}
                className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 transition-colors whitespace-nowrap ${
                  alertTab === 'maintenance'
                    ? 'bg-amber-500 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-700'
                }`}
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Jadwal Servis ({scheduledServiceItems.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setAlertTab('damaged')}
                className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 transition-colors whitespace-nowrap ${
                  alertTab === 'damaged'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-slate-700'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Aset Rusak ({damagedCount})</span>
              </button>
            </div>

            {canOpenAssets && (
              <button
                type="button"
                onClick={alertTab === 'maintenance' ? onOpenNotifications : onViewDamagedItems}
                className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1 self-start sm:self-auto rounded-lg border border-amber-200 dark:border-slate-700 bg-amber-50/70 dark:bg-slate-800 px-3 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <span>Kelola Semua</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {alertTab === 'maintenance' ? (
            <div className="space-y-3 mt-3">
              {/* Filter scope so both urgent and upcoming scheduled service items are visible */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL' as const, label: 'Semua Terjadwal', count: scheduledServiceItems.length },
                  { id: 'URGENT' as const, label: 'Mendesak', count: dueItems.length },
                  { id: 'SAFE' as const, label: 'Terjadwal Aman', count: scheduledSafeCount },
                ].map((opt) => {
                  const active = serviceListScope === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setServiceListScope(opt.id);
                        setShowAllServiceCardRows(false);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`rounded px-1 font-mono-tabular text-[10px] ${
                          active
                            ? 'bg-white/25 text-white'
                            : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {filteredServiceCardItems.length === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {serviceListScope === 'URGENT'
                      ? 'Tidak ada jadwal servis mendesak'
                      : 'Belum ada aset dengan jadwal servis rutin'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {serviceListScope === 'URGENT'
                      ? 'Seluruh jadwal servis yang ada saat ini masih aman sesuai tenggat.'
                      : 'Atur interval perawatan rutin pada form Aset atau Edit Massal agar muncul di sini.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(showAllServiceCardRows
                      ? filteredServiceCardItems
                      : filteredServiceCardItems.slice(0, 6)
                    ).map(({ item, status }) => {
                      const room = locationMap.get(item.locationId);
                      const isOverdue = status.urgency === 'overdue';
                      const isDueSoon = status.urgency === 'due-soon';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className="flex min-h-[58px] w-full items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-xl text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                                  isOverdue
                                    ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                                    : isDueSoon
                                    ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                                    : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                                }`}
                              >
                                {isOverdue ? (
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                ) : isDueSoon ? (
                                  <Clock className="h-3 w-3 shrink-0" />
                                ) : (
                                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                                )}
                                <span>{status.label}</span>
                              </span>
                              <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                                {item.code}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {room?.name ?? 'Tanpa Ruangan'} · Jadwal{' '}
                              <span className="font-mono-tabular">
                                {formatDateID(item.nextMaintenanceDate)}
                              </span>
                              {item.maintenanceIntervalDays > 0 && (
                                <span> · Setiap {item.maintenanceIntervalDays} hr</span>
                              )}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                        </button>
                      );
                    })}
                  </div>

                  {filteredServiceCardItems.length > 6 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-mono-tabular">
                        Menampilkan{' '}
                        {showAllServiceCardRows ? filteredServiceCardItems.length : 6} dari{' '}
                        {filteredServiceCardItems.length} jadwal
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAllServiceCardRows((prev) => !prev)}
                        className="font-bold text-[#00529B] dark:text-blue-300 hover:underline"
                      >
                        {showAllServiceCardRows
                          ? 'Tampilkan Ringkas'
                          : `Lihat Semua (${filteredServiceCardItems.length})`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : damagedItems.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Tidak ada aset berstatus rusak
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Seluruh aset inventaris dalam kondisi baik atau layak pakai.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
              {damagedItems.slice(0, 5).map((item) => {
                const room = locationMap.get(item.locationId);
                const isSevere = item.condition === 'Rusak Berat';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="flex min-h-[58px] w-full items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-xl text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                            isSevere
                              ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                              : 'bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300'
                          }`}
                        >
                          <ShieldAlert className="h-3 w-3 shrink-0" />
                          <span>{item.condition}</span>
                        </span>
                        <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                          {item.code}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {room?.name ?? 'Tanpa Ruangan'} ·{' '}
                        <span className="font-mono-tabular">
                          {item.quantity} {item.unit}
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono-tabular">
                          {formatCompactRupiah(item.quantity * item.unitPrice)}
                        </span>
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Ringkasan Ruangan dengan Nilai & Mini Health Bar (Teal Accent) */}
        <section className="lg:col-span-6 rounded-2xl border border-teal-200/80 dark:border-slate-800 bg-gradient-to-br from-teal-50/35 via-white to-white dark:from-slate-900 dark:to-slate-900 p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-4 border-b border-teal-100 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                    Ringkasan Aset per Ruangan
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Top ruangan berdasarkan estimasi nilai aset tertinggi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(canOpenAssets ? 'locations' : 'reports')}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-teal-200 dark:border-slate-700 bg-teal-50/80 dark:bg-slate-800 px-3 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <span>{canOpenAssets ? 'Semua Lokasi' : 'Lihat Laporan'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {roomSummaries.length === 0 ? (
              <div className="py-10 text-center">
                <Package className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Belum ada data ruangan.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                {roomSummaries.slice(0, 5).map((entry) => (
                  <button
                    key={entry.room.id}
                    type="button"
                    onClick={() =>
                      canOpenAssets
                        ? onNavigate('items', entry.room.id)
                        : onNavigate('reports')
                    }
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-xl text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {entry.room.name}
                        </p>
                        <span className="font-mono-tabular text-xs font-extrabold text-[#00529B] dark:text-blue-300 shrink-0">
                          {formatCompactRupiah(entry.value)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                          {entry.room.code}
                        </span>
                        <span>·</span>
                        <span className="font-mono-tabular">
                          {entry.units} unit ({entry.itemCount} jenis)
                        </span>
                        {entry.brokenUnits > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-mono-tabular font-bold text-rose-700 dark:text-rose-400">
                              {entry.brokenUnits} rusak
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        {entry.goodPct > 0 && (
                          <div
                            className="bg-emerald-500"
                            style={{ width: `${entry.goodPct}%` }}
                          />
                        )}
                        {entry.carePct > 0 && (
                          <div
                            className="bg-amber-500"
                            style={{ width: `${entry.carePct}%` }}
                          />
                        )}
                        {entry.brokenPct > 0 && (
                          <div
                            className="bg-rose-600"
                            style={{ width: `${entry.brokenPct}%` }}
                          />
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {roomSummaries.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Baik
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Perlu Perawatan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-600" />
                Rusak
              </span>
            </div>
          )}
        </section>
      </div>

      {/* Tabel Pemantauan Status Perawatan Aset (Indigo Framing) */}
      <section
        aria-label="Tabel Pemantauan Status Perawatan"
        className="rounded-2xl border border-indigo-200/80 dark:border-slate-800 bg-gradient-to-br from-indigo-50/35 via-white to-white dark:from-slate-900 dark:to-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-indigo-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Wrench className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Pemantauan Jadwal Perawatan Aset
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Saring aset berdasarkan status{' '}
                <strong className="text-rose-700 dark:text-rose-400">Overdue</strong>,{' '}
                <strong className="text-amber-700 dark:text-amber-400">Due Soon</strong>, dan{' '}
                <strong className="text-emerald-700 dark:text-emerald-400">Aman</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={maintenanceRoomFilter}
              onChange={(e) => {
                setMaintenanceRoomFilter(e.target.value);
                setShowAllMaintenanceRows(false);
              }}
              aria-label="Filter ruangan pada tabel pemantauan perawatan"
              className="min-h-[38px] rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="ALL">Semua Ruangan ({locations.length})</option>
              {sortLocationsByNumber(locations).map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code})
                </option>
              ))}
            </select>

            {canOpenAssets && onViewMaintenanceStatus && (
              <button
                type="button"
                onClick={() => onViewMaintenanceStatus(maintenanceTableFilter)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white hover:bg-indigo-700 whitespace-nowrap"
              >
                <span>Buka di Daftar Aset</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Status Perawatan Filter Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            {
              id: 'ALL' as MaintenanceFilter,
              label: 'Semua',
              count: maintenanceMonitorCounts.ALL,
              active: 'bg-[#00529B] text-white border-[#00529B]',
              inactive:
                'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700',
              badge: 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200',
            },
            {
              id: 'OVERDUE' as MaintenanceFilter,
              label: 'Overdue',
              count: maintenanceMonitorCounts.OVERDUE,
              active: 'bg-rose-600 text-white border-rose-600',
              inactive:
                'bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-100/70',
              badge: 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200',
            },
            {
              id: 'DUE_SOON' as MaintenanceFilter,
              label: 'Due Soon',
              count: maintenanceMonitorCounts.DUE_SOON,
              active: 'bg-amber-500 text-white border-amber-500',
              inactive:
                'bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100/70',
              badge: 'bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200',
            },
            {
              id: 'AMAN' as MaintenanceFilter,
              label: 'Aman',
              count: maintenanceMonitorCounts.AMAN,
              active: 'bg-emerald-600 text-white border-emerald-600',
              inactive:
                'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/70',
              badge: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200',
            },
          ].map((btn) => {
            const isSelected = maintenanceTableFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  setMaintenanceTableFilter(btn.id);
                  setShowAllMaintenanceRows(false);
                }}
                className={`inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  isSelected ? btn.active : btn.inactive
                }`}
              >
                {btn.id === 'OVERDUE' && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                {btn.id === 'DUE_SOON' && <Clock className="h-3.5 w-3.5 shrink-0" />}
                {btn.id === 'AMAN' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                <span>{btn.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono-tabular text-[11px] font-extrabold ${
                    isSelected ? 'bg-white/25 text-white' : btn.badge
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredMaintenanceRows.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 py-10 text-center space-y-1.5">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Tidak ada aset dengan status{' '}
              {maintenanceTableFilter === 'OVERDUE'
                ? 'Overdue'
                : maintenanceTableFilter === 'DUE_SOON'
                ? 'Due Soon'
                : maintenanceTableFilter === 'AMAN'
                ? 'Aman'
                : 'yang dipilih'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ubah filter status perawatan atau ruangan untuk melihat daftar aset lainnya.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile List */}
            <div className="space-y-2 md:hidden">
              {displayedMaintenanceRows.map(({ item, bucket, status }) => {
                const room = locationMap.get(item.locationId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-3 text-left hover:border-[#00529B]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            bucket === 'OVERDUE'
                              ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                              : bucket === 'DUE_SOON'
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          {bucket === 'OVERDUE'
                            ? 'Overdue'
                            : bucket === 'DUE_SOON'
                            ? 'Due Soon'
                            : 'Aman'}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#00529B] dark:text-blue-300">
                          {item.code}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {room?.name ?? 'Tanpa Ruangan'} · {status.label}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-bold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-3">Aset</th>
                      <th className="px-4 py-3">Kode</th>
                      <th className="px-4 py-3">Lokasi Ruangan</th>
                      <th className="px-4 py-3">Kondisi Fisik</th>
                      <th className="px-4 py-3">Jadwal Servis</th>
                      <th className="px-4 py-3">Status Perawatan</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {displayedMaintenanceRows.map(({ item, bucket, status }) => {
                      const room = locationMap.get(item.locationId);
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="px-4 py-2.5">
                            <p className="font-semibold text-slate-900 dark:text-slate-100">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {item.brandModel || item.category} ·{' '}
                              <span className="font-mono-tabular">
                                {item.quantity} {item.unit}
                              </span>
                            </p>
                          </td>
                          <td className="px-4 py-2.5 font-mono-tabular text-xs font-semibold text-[#00529B] dark:text-blue-300 whitespace-nowrap">
                            {item.code}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">
                            {room?.name ?? 'Tanpa Ruangan'}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${
                                item.condition === 'Baik'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : item.condition === 'Perlu Perawatan'
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {item.condition}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <p className="font-mono-tabular text-xs text-slate-700 dark:text-slate-200">
                              {formatDateID(item.nextMaintenanceDate)}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {status.label}
                            </p>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold ${
                                bucket === 'OVERDUE'
                                  ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                                  : bucket === 'DUE_SOON'
                                  ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                              }`}
                            >
                              {bucket === 'OVERDUE' && (
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {bucket === 'DUE_SOON' && (
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {bucket === 'AMAN' && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              )}
                              <span>
                                {bucket === 'OVERDUE'
                                  ? 'Overdue'
                                  : bucket === 'DUE_SOON'
                                  ? 'Due Soon'
                                  : 'Aman'}
                              </span>
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item)}
                              className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {filteredMaintenanceRows.length > 8 && (
              <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono-tabular">
                  Menampilkan {displayedMaintenanceRows.length} dari{' '}
                  {filteredMaintenanceRows.length} aset
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllMaintenanceRows((prev) => !prev)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  {showAllMaintenanceRows
                    ? 'Tampilkan Lebih Sedikit'
                    : `Tampilkan Semua (${filteredMaintenanceRows.length})`}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

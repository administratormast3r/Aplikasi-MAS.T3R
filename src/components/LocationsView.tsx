import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Edit3,
  FileText,
  Layers,
  ListChecks,
  Package,
  Plus,
  Printer,
  QrCode,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { InventoryItem, LocationRoom } from '../types/inventory';
import { formatRupiah } from '../lib/utils';
import { RowActionItem, RowActionMenu } from './RowActionMenu';

const UNCHANGED_VALUE = '__UNCHANGED__';

type RoomSearchField = 'all' | 'name' | 'code' | 'pic';
type RoomSortBy =
  | 'newest'
  | 'updated'
  | 'name'
  | 'code'
  | 'category'
  | 'pic'
  | 'units'
  | 'value';

interface LocationsViewProps {
  locations: LocationRoom[];
  items: InventoryItem[];
  roomCategories: string[];
  roomFloors?: string[];
  onAddRoom: () => void;
  onEditRoom: (room: LocationRoom) => void;
  onCopyRoom: (room: LocationRoom) => void;
  onDeleteRoom: (room: LocationRoom) => void;
  onViewRoomItems: (roomId: string) => void;
  onShowRoomQR: (room: LocationRoom) => void;
  onDownloadRoomPDF: (roomId: string) => void;
  onOpenQRScanner: () => void;
  onOpenBatchQR: () => void;
  canDelete?: boolean;
  canBulkEdit?: boolean;
  onBulkUpdateRooms?: (
    roomIds: string[],
    updates: {
      category?: string;
      floor?: string;
      picName?: string;
    }
  ) => Promise<void>;
  onBulkDeleteRooms?: (roomIds: string[]) => Promise<void>;
  onDownloadCleanlinessChecklist?: (room: LocationRoom) => void;
  onOpenCleanlinessChecklistModal?: () => void;
  onOpenChecklistForSelected?: (roomIds: string[]) => void;
  onOpenChecklistForAll?: () => void;
  recentRoomIds?: string[];
}

interface RoomComputedStats {
  itemTypes: number;
  totalUnits: number;
  attentionCount: number;
  totalValue: number;
}

export const LocationsView: React.FC<LocationsViewProps> = ({
  locations,
  items,
  roomCategories,
  roomFloors = [],
  onAddRoom,
  onEditRoom,
  onCopyRoom,
  onDeleteRoom,
  onViewRoomItems,
  onShowRoomQR,
  onDownloadRoomPDF,
  onOpenQRScanner,
  onOpenBatchQR,
  canDelete = true,
  canBulkEdit = false,
  onBulkUpdateRooms,
  onBulkDeleteRooms,
  onDownloadCleanlinessChecklist,
  onOpenCleanlinessChecklistModal,
  onOpenChecklistForSelected,
  onOpenChecklistForAll,
  recentRoomIds = [],
}) => {
  const [search, setSearch] = useState('');
  const [searchField, setSearchField] = useState<RoomSearchField>('all');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [floorFilter, setFloorFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<RoomSortBy>('newest');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const prevRecentTopRef = useRef<string | undefined>(recentRoomIds[0]);

  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);

  // Bulk Edit & Delete state
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkCategory, setBulkCategory] = useState<string>(UNCHANGED_VALUE);
  const [bulkFloor, setBulkFloor] = useState<string>(UNCHANGED_VALUE);
  const [applyPicName, setApplyPicName] = useState(false);
  const [bulkPicName, setBulkPicName] = useState('');
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [applyingBulk, setApplyingBulk] = useState(false);
  const headerCheckboxRef = useRef<HTMLInputElement | null>(null);

  const roomStatsMap = useMemo(() => {
    const map = new Map<string, RoomComputedStats>();
    for (const room of locations) {
      map.set(room.id, {
        itemTypes: 0,
        totalUnits: 0,
        attentionCount: 0,
        totalValue: 0,
      });
    }
    for (const item of items) {
      const current = map.get(item.locationId);
      if (!current) continue;
      current.itemTypes += 1;
      current.totalUnits += item.quantity;
      if (item.condition !== 'Baik') {
        current.attentionCount += 1;
      }
      current.totalValue += item.quantity * item.unitPrice;
    }
    return map;
  }, [locations, items]);

  // Strictly restrict to roomCategories (never mix asset categories like Furnitur / Elektronik & TI)
  const availableCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cat of roomCategories) {
      if (cat && !counts.has(cat)) counts.set(cat, 0);
    }
    for (const loc of locations) {
      if (loc.category && counts.has(loc.category)) {
        counts.set(loc.category, (counts.get(loc.category) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [roomCategories, locations]);

  const availableFloors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const fl of roomFloors) {
      if (fl && !counts.has(fl)) counts.set(fl, 0);
    }
    for (const loc of locations) {
      const floor = loc.floor?.trim();
      if (floor) {
        counts.set(floor, (counts.get(floor) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) =>
        a.name.localeCompare(b.name, 'id', { numeric: true, sensitivity: 'base' })
      );
  }, [roomFloors, locations]);

  const recentRoomSet = useMemo(() => new Set(recentRoomIds), [recentRoomIds]);
  const recentRoomRank = useMemo(() => {
    const map = new Map<string, number>();
    recentRoomIds.forEach((id, idx) => map.set(id, idx));
    return map;
  }, [recentRoomIds]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = locations.filter((room) => {
      if (catFilter !== 'ALL' && room.category !== catFilter) return false;
      if (floorFilter !== 'ALL' && room.floor !== floorFilter) return false;
      if (!q) return true;

      const nameMatch = room.name.toLowerCase().includes(q);
      const codeMatch = room.code.toLowerCase().includes(q);
      const picMatch =
        room.picName.toLowerCase().includes(q) ||
        room.floor.toLowerCase().includes(q);

      if (searchField === 'name') return nameMatch;
      if (searchField === 'code') return codeMatch;
      if (searchField === 'pic') return picMatch;
      return (
        nameMatch ||
        codeMatch ||
        picMatch ||
        room.category.toLowerCase().includes(q)
      );
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortBy === 'name') return dir * a.name.localeCompare(b.name, 'id');
      if (sortBy === 'code') return dir * a.code.localeCompare(b.code, 'id');
      if (sortBy === 'category') {
        return (
          dir * `${a.category} ${a.floor}`.localeCompare(`${b.category} ${b.floor}`, 'id') ||
          a.name.localeCompare(b.name, 'id')
        );
      }
      if (sortBy === 'pic') {
        return dir * (a.picName || '').localeCompare(b.picName || '', 'id') || a.name.localeCompare(b.name, 'id');
      }
      if (sortBy === 'units') {
        const ua = roomStatsMap.get(a.id)?.totalUnits ?? 0;
        const ub = roomStatsMap.get(b.id)?.totalUnits ?? 0;
        return dir * (ua - ub) || a.name.localeCompare(b.name, 'id');
      }
      if (sortBy === 'value') {
        const va = roomStatsMap.get(a.id)?.totalValue ?? 0;
        const vb = roomStatsMap.get(b.id)?.totalValue ?? 0;
        return dir * (va - vb) || a.name.localeCompare(b.name, 'id');
      }
      if (sortBy === 'updated') {
        return dir * (a.updatedAt || '').localeCompare(b.updatedAt || '');
      }
      // 'newest': newly registered rooms stay at the very top
      const rankA = recentRoomRank.get(a.id);
      const rankB = recentRoomRank.get(b.id);
      if (rankA !== undefined && rankB !== undefined) return rankA - rankB;
      if (rankA !== undefined) return -1;
      if (rankB !== undefined) return 1;
      const createdDiff = (b.createdAt || b.updatedAt || '').localeCompare(
        a.createdAt || a.updatedAt || ''
      );
      if (createdDiff !== 0) return sortDir === 'asc' ? -createdDiff : createdDiff;
      const updatedDiff = (b.updatedAt || '').localeCompare(a.updatedAt || '');
      if (updatedDiff !== 0) return sortDir === 'asc' ? -updatedDiff : updatedDiff;
      return b.code.localeCompare(a.code);
    });

    return list;
  }, [
    locations,
    search,
    searchField,
    catFilter,
    floorFilter,
    sortBy,
    sortDir,
    roomStatsMap,
    recentRoomRank,
  ]);

  const handleHeaderSort = (column: RoomSortBy) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      const defaultDescCols: RoomSortBy[] = ['newest', 'updated', 'units', 'value'];
      setSortDir(defaultDescCols.includes(column) ? 'desc' : 'asc');
    }
  };

  // Whenever a new room is registered, jump to page 1 & sort newest so it appears right at the top
  useEffect(() => {
    const latestId = recentRoomIds[0];
    if (latestId && latestId !== prevRecentTopRef.current) {
      setSortBy('newest');
      setSortDir('desc');
      setCurrentPage(1);
    }
    prevRecentTopRef.current = latestId;
  }, [recentRoomIds]);

  // Reset to page 1 when filters/sort/pageSize change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, searchField, catFilter, floorFilter, sortBy, sortDir, pageSize]);

  const effectivePageSize = pageSize === 0 ? Math.max(1, filteredRooms.length) : pageSize;
  const totalPages =
    pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredRooms.length / effectivePageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = filteredRooms.length === 0 ? 0 : (safePage - 1) * effectivePageSize;
  const endIdx =
    pageSize === 0
      ? filteredRooms.length
      : Math.min(filteredRooms.length, startIdx + effectivePageSize);

  const paginatedRooms = useMemo(
    () => filteredRooms.slice(startIdx, endIdx),
    [filteredRooms, startIdx, endIdx]
  );

  // Prune any selected IDs that no longer exist in locations
  useEffect(() => {
    if (selectedIds.size === 0) return;
    const validIds = new Set(locations.map((l) => l.id));
    let changed = false;
    const next = new Set<string>();
    for (const id of selectedIds) {
      if (validIds.has(id)) {
        next.add(id);
      } else {
        changed = true;
      }
    }
    if (changed) setSelectedIds(next);
  }, [locations, selectedIds]);

  const visibleSelectedCount = useMemo(
    () => paginatedRooms.filter((r) => selectedIds.has(r.id)).length,
    [paginatedRooms, selectedIds]
  );

  const allVisibleSelected =
    paginatedRooms.length > 0 && visibleSelectedCount === paginatedRooms.length;
  const someVisibleSelected =
    visibleSelectedCount > 0 && visibleSelectedCount < paginatedRooms.length;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const resetBulkFields = () => {
    setBulkCategory(UNCHANGED_VALUE);
    setBulkFloor(UNCHANGED_VALUE);
    setApplyPicName(false);
    setBulkPicName('');
    setConfirmBulkDelete(false);
  };

  const toggleBulkMode = () => {
    setBulkMode((prev) => {
      const next = !prev;
      if (!next) {
        setSelectedIds(new Set());
        resetBulkFields();
      }
      return next;
    });
  };

  const toggleRoomSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const r of paginatedRooms) {
          next.delete(r.id);
        }
      } else {
        for (const r of paginatedRooms) {
          next.add(r.id);
        }
      }
      return next;
    });
  };

  const hasBulkChanges =
    bulkCategory !== UNCHANGED_VALUE ||
    bulkFloor !== UNCHANGED_VALUE ||
    applyPicName;

  const handleApplyBulkUpdate = async () => {
    if (!onBulkUpdateRooms || selectedIds.size === 0 || !hasBulkChanges || applyingBulk) {
      return;
    }
    const updates: {
      category?: string;
      floor?: string;
      picName?: string;
    } = {};

    if (bulkCategory !== UNCHANGED_VALUE) {
      updates.category = bulkCategory;
    }
    if (bulkFloor !== UNCHANGED_VALUE) {
      updates.floor = bulkFloor;
    }
    if (applyPicName) {
      updates.picName = bulkPicName.trim();
    }

    setApplyingBulk(true);
    try {
      await onBulkUpdateRooms(Array.from(selectedIds), updates);
      setSelectedIds(new Set());
      resetBulkFields();
      setBulkMode(false);
    } finally {
      setApplyingBulk(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!onBulkDeleteRooms || selectedIds.size === 0 || applyingBulk) return;
    setApplyingBulk(true);
    try {
      await onBulkDeleteRooms(Array.from(selectedIds));
      setSelectedIds(new Set());
      resetBulkFields();
      setBulkMode(false);
    } finally {
      setApplyingBulk(false);
    }
  };

  const fieldOptions: { id: RoomSearchField; label: string }[] = [
    { id: 'all', label: 'Semua' },
    { id: 'name', label: 'Nama Ruangan' },
    { id: 'code', label: 'Kode Ruangan' },
    { id: 'pic', label: 'PIC' },
  ];

  const searchPlaceholder =
    searchField === 'name'
      ? 'Cari berdasarkan nama ruangan...'
      : searchField === 'code'
      ? 'Cari berdasarkan kode ruangan (mis. R-0001)...'
      : searchField === 'pic'
      ? 'Cari berdasarkan nama PIC / penanggung jawab atau lantai...'
      : 'Cari nama ruangan, kode ruangan, atau PIC...';

  const hasAnyFilter =
    Boolean(search.trim()) ||
    catFilter !== 'ALL' ||
    floorFilter !== 'ALL';

  const trimmedSearch = search.trim();

  const activeAdvancedFilterCount =
    (catFilter !== 'ALL' ? 1 : 0) + (floorFilter !== 'ALL' ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* Header & Filter Controls */}
      <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Daftar Lokasi &amp; Ruangan
              </h1>
              <p className="text-xs text-slate-600">
                Menampilkan{' '}
                <strong className="font-mono-tabular text-amber-700">
                  {filteredRooms.length === 0 ? 0 : `${startIdx + 1}–${endIdx}`}
                </strong>{' '}
                dari <strong className="font-mono-tabular">{filteredRooms.length}</strong> hasil
                {filteredRooms.length !== locations.length && (
                  <span> (total {locations.length} ruangan)</span>
                )}
                {trimmedSearch && <span> · Kata kunci: &ldquo;{trimmedSearch}&rdquo;</span>}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap xl:justify-end items-center gap-2 xl:shrink-0">
            {(canBulkEdit && (onBulkUpdateRooms || (canDelete && onBulkDeleteRooms))) && (
              <button
                type="button"
                onClick={toggleBulkMode}
                aria-pressed={bulkMode}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  bulkMode
                    ? 'border-blue-300 bg-blue-50 text-[#003B73] hover:bg-blue-100'
                    : 'border-amber-200 bg-white text-amber-900 hover:bg-amber-50'
                }`}
              >
                {bulkMode ? (
                  <X className="h-4 w-4 text-[#00529B] shrink-0" />
                ) : (
                  <ListChecks className="h-4 w-4 text-amber-600 shrink-0" />
                )}
                <span className="truncate">{bulkMode ? 'Selesai Pilih' : 'Edit Massal'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenBatchQR}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-amber-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-amber-900 hover:bg-amber-50 whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="truncate">Cetak Barcode</span>
            </button>
            {onOpenCleanlinessChecklistModal && (
              <button
                type="button"
                onClick={onOpenCleanlinessChecklistModal}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-teal-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-teal-900 hover:bg-teal-50 whitespace-nowrap"
              >
                <ClipboardCheck className="h-4 w-4 text-teal-600 shrink-0" />
                <span className="truncate">Checklist Kebersihan A4</span>
              </button>
            )}
            <button
              type="button"
              onClick={onAddRoom}
              className="col-span-2 sm:col-span-1 inline-flex min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-amber-600 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Tambah Ruangan</span>
            </button>
          </div>
        </div>

        {/* Sort Bar + Collapsible Filter Lanjutan (Kategori Ruangan & Lantai) */}
        <div className="space-y-3 border-t border-amber-100 pt-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAdvancedFiltersOpen((prev) => !prev)}
                aria-expanded={advancedFiltersOpen}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-200 bg-white px-3.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-50 transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-amber-600" />
                <span>Filter Lanjutan (Kategori Ruangan &amp; Lantai)</span>
                {activeAdvancedFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-amber-600 px-1.5 font-mono-tabular text-[11px] font-bold text-white">
                    {activeAdvancedFilterCount}
                  </span>
                )}
                {advancedFiltersOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>

              {activeAdvancedFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCatFilter('ALL');
                    setFloorFilter('ALL');
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reset Filter</span>
                </button>
              )}
            </div>

            <div className="sm:w-72">
              <select
                value={sortBy}
                onChange={(e) => {
                  const next = e.target.value as RoomSortBy;
                  setSortBy(next);
                  setSortDir(
                    next === 'newest' || next === 'updated' || next === 'units' || next === 'value'
                      ? 'desc'
                      : 'asc'
                  );
                }}
                aria-label="Urutkan ruangan"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none"
              >
                <option value="newest">Urutkan: Terbaru Didaftarkan</option>
                <option value="updated">Urutkan: Terbaru Diubah</option>
                <option value="name">Urutkan: Nama Ruangan</option>
                <option value="code">Urutkan: Kode Ruangan</option>
                <option value="category">Urutkan: Kategori &amp; Lantai</option>
                <option value="pic">Urutkan: Penanggung Jawab (PIC)</option>
                <option value="units">Urutkan: Unit Aset</option>
                <option value="value">Urutkan: Estimasi Nilai</option>
              </select>
            </div>
          </div>

          {advancedFiltersOpen && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <select
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value)}
                    aria-label="Filter berdasarkan kategori ruangan"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none"
                  >
                    <option value="ALL">Semua Kategori ({availableCategories.length})</option>
                    {availableCategories.map((cat) => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name} ({cat.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={floorFilter}
                    onChange={(e) => setFloorFilter(e.target.value)}
                    aria-label="Filter berdasarkan lantai"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none"
                  >
                    <option value="ALL">Semua Lantai ({availableFloors.length})</option>
                    {availableFloors.map((fl) => (
                      <option key={fl.name} value={fl.name}>
                        {fl.name} ({fl.count})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Interactive Category Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="shrink-0 text-[11px] font-bold text-slate-500 mr-1">
                  Kategori:
                </span>
                <button
                  type="button"
                  onClick={() => setCatFilter('ALL')}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    catFilter === 'ALL'
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-800'
                  }`}
                >
                  Semua
                </button>
                {availableCategories.map((cat) => {
                  const active = catFilter === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setCatFilter(cat.name)}
                      className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-800'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bulk Selection Strip */}
      {bulkMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleSelectAllVisible}
              disabled={paginatedRooms.length === 0}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-amber-200 bg-white px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100/60 disabled:opacity-50"
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border ${
                  allVisibleSelected
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {allVisibleSelected && <Check className="h-3 w-3" />}
              </span>
              <span>
                {allVisibleSelected
                  ? `Batal Pilih Halaman Ini (${paginatedRooms.length})`
                  : `Pilih Semua yang Tampil (${paginatedRooms.length})`}
              </span>
            </button>

            <span className="inline-flex items-center rounded-lg bg-amber-600 px-2.5 py-1 font-mono-tabular text-xs font-bold text-white">
              {selectedIds.size} dipilih
            </span>

            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-semibold text-amber-800 hover:underline"
              >
                Bersihkan Pilihan
              </button>
            )}

            {onOpenChecklistForAll && locations.length > 0 && (
              <button
                type="button"
                onClick={onOpenChecklistForAll}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3 text-xs font-bold text-teal-800 hover:bg-teal-50 transition-colors"
              >
                <ClipboardCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                <span>Cetak Checklist Semua ({locations.length})</span>
              </button>
            )}
          </div>

          <p className="text-xs text-amber-950">
            Centang ruangan untuk mengubah <strong>kategori/lantai/PIC</strong>, <strong>cetak checklist terpilih/semua</strong>, atau <strong>hapus massal</strong>.
          </p>
        </div>
      )}

      {/* Search Bar Directly Above Locations Table / Cards */}
      <section aria-label="Pencarian lokasi dan ruangan" className="relative no-print">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 space-y-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#00529B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Input pencarian ruangan"
              className={`min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 ${
                search ? 'pr-36 sm:pr-52' : 'pr-14 sm:pr-32'
              } text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#00529B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00529B]/20`}
            />

            <div className="absolute right-2 flex items-center gap-1">
              {trimmedSearch && (
                <span className="font-mono-tabular text-xs font-semibold text-[#00529B] px-1.5 whitespace-nowrap">
                  {filteredRooms.length} hasil
                </span>
              )}
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  aria-label="Bersihkan pencarian"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenQRScanner}
                className="flex h-9 items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-2.5 text-xs font-semibold text-[#00529B] hover:bg-blue-100 whitespace-nowrap"
                title="Pindai QR Aset/Ruangan"
                aria-label="Pindai QR Aset atau Ruangan"
              >
                <QrCode className="h-4 w-4" />
                <span className="hidden sm:inline">Pindai QR</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1 whitespace-nowrap">
              Filter cari:
            </span>
            {fieldOptions.map((opt) => {
              const active = searchField === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSearchField(opt.id)}
                  className={`min-h-[38px] sm:min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#00529B] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Results List */}
      {filteredRooms.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Ruangan tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba ubah kata kunci pencarian, filter kategori, atau filter lantai.
          </p>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCatFilter('ALL');
                setFloorFilter('ALL');
              }}
              className="mt-4 min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset Semua Filter
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Vertical List View (no text cut-off) */}
          <div className="divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-white dark:bg-slate-900 lg:hidden">
            {paginatedRooms.map((room) => {
              const stats = roomStatsMap.get(room.id) ?? {
                itemTypes: 0,
                totalUnits: 0,
                attentionCount: 0,
                totalValue: 0,
              };
              const isSelected = selectedIds.has(room.id);
              const isRecent = recentRoomSet.has(room.id);

              return (
                <div
                  key={room.id}
                  className={`p-3.5 sm:p-4 space-y-2.5 transition-colors ${
                    bulkMode && isSelected
                      ? 'bg-amber-50/70 dark:bg-amber-950/60'
                      : isRecent
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/35'
                      : 'bg-white dark:bg-slate-900 even:bg-slate-50/40 dark:even:bg-slate-800/35'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {bulkMode && (
                      <div className="pt-1 shrink-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRoomSelection(room.id)}
                          aria-label={`Pilih ${room.name}`}
                          className="h-5 w-5 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        bulkMode ? toggleRoomSelection(room.id) : onViewRoomItems(room.id)
                      }
                      className="flex flex-1 min-w-0 items-start gap-3 text-left"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {isRecent && (
                            <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Baru
                            </span>
                          )}
                          <span className="font-mono-tabular font-semibold text-amber-700">
                            {room.code}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-slate-600 break-words">
                            {room.category} · {room.floor || 'Lt. 1'}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900 leading-snug break-words">
                          {room.name}
                        </h3>

                        {room.notes && (
                          <p className="text-xs text-slate-500 leading-snug break-words">
                            {room.notes}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {stats.itemTypes} jenis · {stats.totalUnits} unit
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {formatRupiah(stats.totalValue)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
                          <span className="break-words">
                            PIC: <strong className="font-semibold text-slate-800">{room.picName || 'Belum ada PIC'}</strong>
                          </span>
                          {stats.attentionCount > 0 && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="font-semibold text-amber-700">
                                {stats.attentionCount} aset perlu atensi
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  </div>

                  {!bulkMode && (
                    <div className="flex items-center justify-end border-t border-slate-100 pt-2.5">
                      <RowActionMenu
                        accent="amber"
                        fullWidth
                        ariaLabel={`Aksi untuk ${room.name}`}
                        items={[
                          {
                            id: 'view-items',
                            label: 'Lihat Aset di Ruangan',
                            icon: Package,
                            tone: 'amber',
                            onClick: () => onViewRoomItems(room.id),
                          },
                          {
                            id: 'edit',
                            label: 'Edit Ruangan',
                            icon: Edit3,
                            onClick: () => onEditRoom(room),
                          },
                          {
                            id: 'copy',
                            label: 'Salin / Duplikat Ruangan',
                            icon: Copy,
                            onClick: () => onCopyRoom(room),
                          },
                          {
                            id: 'qr',
                            label: 'Label QR Ruangan',
                            icon: QrCode,
                            tone: 'teal',
                            onClick: () => onShowRoomQR(room),
                          },
                          {
                            id: 'pdf',
                            label: 'Unduh PDF Ruangan',
                            icon: FileText,
                            onClick: () => onDownloadRoomPDF(room.id),
                          },
                          {
                            id: 'checklist',
                            label: 'Cetak Checklist Kebersihan A4',
                            icon: ClipboardCheck,
                            tone: 'teal',
                            onClick: () => {
                              if (onDownloadCleanlinessChecklist) {
                                onDownloadCleanlinessChecklist(room);
                              } else if (onOpenCleanlinessChecklistModal) {
                                onOpenCleanlinessChecklistModal();
                              }
                            },
                          },
                          ...(canDelete
                            ? [
                                {
                                  id: 'delete',
                                  label: 'Hapus Ruangan',
                                  icon: Trash2,
                                  tone: 'danger' as const,
                                  dividerBefore: true,
                                  onClick: () => onDeleteRoom(room),
                                },
                              ]
                            : []),
                        ] satisfies RowActionItem[]}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Structured Table (full content, no clipped columns) */}
          <div className="hidden lg:block overflow-hidden rounded-2xl border border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full table-auto text-left text-xs xl:text-sm">
                <thead className="border-b border-amber-200/80 dark:border-slate-700 bg-amber-50/80 dark:bg-slate-800/90 text-xs font-semibold text-amber-950 dark:text-slate-100">
                  <tr>
                    {bulkMode && (
                      <th className="w-10 px-2.5 py-3 text-center">
                        <input
                          ref={headerCheckboxRef}
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          aria-label="Pilih semua ruangan yang tampil"
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-amber-600 focus:ring-amber-500 cursor-pointer"
                        />
                      </th>
                    )}
                    {(
                      [
                        { key: 'name', label: 'Ruangan', align: 'left' },
                        { key: 'code', label: 'Kode', align: 'left' },
                        { key: 'category', label: 'Kategori & Lantai', align: 'left' },
                        { key: 'pic', label: 'Penanggung Jawab (PIC)', align: 'left' },
                        { key: 'units', label: 'Jumlah Aset', align: 'right' },
                        { key: 'value', label: 'Estimasi Nilai', align: 'right' },
                      ] as const
                    ).map((col) => {
                      const active = sortBy === col.key;
                      return (
                        <th
                          key={col.key}
                          className={`px-2.5 xl:px-3.5 py-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                        >
                          <button
                            type="button"
                            onClick={() => handleHeaderSort(col.key)}
                            className={`inline-flex items-center gap-1 font-semibold hover:text-amber-700 dark:hover:text-amber-300 transition-colors ${
                              col.align === 'right' ? 'flex-row-reverse' : ''
                            } ${active ? 'text-amber-800 dark:text-amber-300' : 'text-amber-950 dark:text-slate-100'}`}
                            title={`Urutkan berdasarkan ${col.label}`}
                          >
                            <span>{col.label}</span>
                            {active ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 shrink-0 opacity-45" />
                            )}
                          </button>
                        </th>
                      );
                    })}
                    <th className="px-2.5 xl:px-3.5 py-3 text-right text-amber-950 dark:text-slate-100">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {paginatedRooms.map((room) => {
                    const stats = roomStatsMap.get(room.id) ?? {
                      itemTypes: 0,
                      totalUnits: 0,
                      attentionCount: 0,
                      totalValue: 0,
                    };
                    const isSelected = selectedIds.has(room.id);
                    const isRecent = recentRoomSet.has(room.id);

                    return (
                      <tr
                        key={room.id}
                        className={`transition-colors ${
                          bulkMode && isSelected
                            ? 'bg-amber-50/80 dark:bg-amber-950/60'
                            : isRecent
                            ? 'bg-emerald-50/50 hover:bg-emerald-50/80 dark:bg-emerald-950/35 dark:hover:bg-emerald-950/55'
                            : 'even:bg-slate-50/60 hover:bg-amber-50/40 dark:bg-slate-900 dark:even:bg-slate-800/40 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        {bulkMode && (
                          <td className="px-2.5 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleRoomSelection(room.id)}
                              aria-label={`Pilih ${room.name}`}
                              className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="px-2.5 xl:px-3.5 py-3 align-top">
                          <button
                            type="button"
                            onClick={() =>
                              bulkMode
                                ? toggleRoomSelection(room.id)
                                : onViewRoomItems(room.id)
                            }
                            className="flex items-start gap-2.5 text-left min-w-[140px]"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5">
                              <Building2 className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-semibold text-slate-900 dark:text-slate-100 hover:text-amber-700 dark:hover:text-amber-300 leading-snug break-words">
                                  {room.name}
                                </p>
                                {isRecent && (
                                  <span className="inline-flex items-center rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-100 dark:bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 shrink-0">
                                    Baru
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug break-words">
                                {room.notes || room.category}
                              </p>
                            </div>
                          </button>
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top font-mono-tabular text-xs font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                          {room.code}
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-slate-700 dark:text-slate-300 min-w-[110px]">
                          <p className="font-medium text-slate-900 dark:text-slate-100 leading-snug break-words">
                            {room.category}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                            {room.floor || 'Lt. 1'}
                          </p>
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-slate-700 dark:text-slate-300 min-w-[110px]">
                          <p className="font-medium text-slate-900 dark:text-slate-100 leading-snug break-words">
                            {room.picName || 'Belum ada PIC'}
                          </p>
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-right whitespace-nowrap">
                          <p className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                            {stats.totalUnits} unit
                          </p>
                          <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                            {stats.itemTypes} jenis
                            {stats.attentionCount > 0 ? ` · ${stats.attentionCount} atensi` : ''}
                          </p>
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-right font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                          {formatRupiah(stats.totalValue)}
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-right">
                          <div className="inline-flex justify-end">
                            <RowActionMenu
                              accent="amber"
                              ariaLabel={`Aksi untuk ${room.name}`}
                              items={[
                                {
                                  id: 'view-items',
                                  label: 'Lihat Aset di Ruangan',
                                  icon: Package,
                                  tone: 'amber',
                                  onClick: () => onViewRoomItems(room.id),
                                },
                                {
                                  id: 'edit',
                                  label: 'Edit Ruangan',
                                  icon: Edit3,
                                  onClick: () => onEditRoom(room),
                                },
                                {
                                  id: 'copy',
                                  label: 'Salin / Duplikat Ruangan',
                                  icon: Copy,
                                  onClick: () => onCopyRoom(room),
                                },
                                {
                                  id: 'qr',
                                  label: 'Label QR Ruangan',
                                  icon: QrCode,
                                  tone: 'teal',
                                  onClick: () => onShowRoomQR(room),
                                },
                                {
                                  id: 'pdf',
                                  label: 'Unduh PDF Ruangan',
                                  icon: FileText,
                                  onClick: () => onDownloadRoomPDF(room.id),
                                },
                                {
                                  id: 'checklist',
                                  label: 'Cetak Checklist Kebersihan A4',
                                  icon: ClipboardCheck,
                                  tone: 'teal',
                                  onClick: () => {
                                    if (onDownloadCleanlinessChecklist) {
                                      onDownloadCleanlinessChecklist(room);
                                    } else if (onOpenCleanlinessChecklistModal) {
                                      onOpenCleanlinessChecklistModal();
                                    }
                                  },
                                },
                                ...(canDelete
                                  ? [
                                      {
                                        id: 'delete',
                                        label: 'Hapus Ruangan',
                                        icon: Trash2,
                                        tone: 'danger' as const,
                                        dividerBefore: true,
                                        onClick: () => onDeleteRoom(room),
                                      },
                                    ]
                                  : []),
                              ] satisfies RowActionItem[]}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination & Limit Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <span>
                Menampilkan{' '}
                <strong className="font-mono-tabular text-slate-900 dark:text-slate-100">
                  {startIdx + 1}–{endIdx}
                </strong>{' '}
                dari{' '}
                <strong className="font-mono-tabular text-slate-900 dark:text-slate-100">
                  {filteredRooms.length}
                </strong>{' '}
                ruangan
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <label className="inline-flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400">Batas tampilan:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  aria-label="Batas jumlah tampilan ruangan"
                  className="min-h-[42px] sm:min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value={10}>10 data</option>
                  <option value={20}>20 data</option>
                  <option value={50}>50 data</option>
                  <option value={0}>Semua ({filteredRooms.length})</option>
                </select>
              </label>
            </div>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex min-h-[42px] sm:min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 sm:px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-45"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>

                <span className="px-2 font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Hal {safePage} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex min-h-[42px] sm:min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 sm:px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-45"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Sticky Batch Action Bar */}
      {bulkMode && selectedIds.size > 0 && (
        <div
          role="region"
          aria-label="Aksi Edit Massal Ruangan"
          className="sticky bottom-[68px] lg:bottom-4 z-30 rounded-2xl border-2 border-amber-400 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 shadow-2xl space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 items-center rounded-lg bg-amber-600 px-2.5 font-mono-tabular text-xs font-bold text-white">
                {selectedIds.size} ruangan dipilih
              </span>
              <span className="text-xs font-semibold text-slate-700">
                Pilih perubahan kategori, lantai, atau penanggung jawab (PIC):
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Batalkan pilihan
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end">
            <div>
              <label
                htmlFor="bulk-room-category-select"
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mb-1"
              >
                <Tag className="h-3.5 w-3.5 text-amber-600" />
                <span>Kategori Ruangan</span>
              </label>
              <select
                id="bulk-room-category-select"
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                disabled={applyingBulk}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                <option value={UNCHANGED_VALUE}>— Tidak ubah kategori —</option>
                {availableCategories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bulk-room-floor-select"
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mb-1"
              >
                <Layers className="h-3.5 w-3.5 text-[#00529B]" />
                <span>Lantai</span>
              </label>
              <select
                id="bulk-room-floor-select"
                value={bulkFloor}
                onChange={(e) => setBulkFloor(e.target.value)}
                disabled={applyingBulk}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-amber-500 focus:outline-none"
              >
                <option value={UNCHANGED_VALUE}>— Tidak ubah lantai —</option>
                {availableFloors.map((fl) => (
                  <option key={fl.name} value={fl.name}>
                    {fl.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mb-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyPicName}
                  onChange={(e) => setApplyPicName(e.target.checked)}
                  disabled={applyingBulk}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <UserCheck className="h-3.5 w-3.5 text-[#00529B]" />
                <span>Ubah PIC Ruangan</span>
              </label>
              <input
                type="text"
                value={bulkPicName}
                onChange={(e) => {
                  setBulkPicName(e.target.value);
                  if (!applyPicName) setApplyPicName(true);
                }}
                disabled={applyingBulk}
                placeholder={applyPicName ? 'Nama PIC / kosongkan' : 'Centang untuk ubah PIC'}
                className={`min-h-[42px] w-full rounded-xl border px-3 text-xs font-semibold focus:border-amber-500 focus:outline-none ${
                  applyPicName
                    ? 'border-amber-300 bg-white text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenChecklistForSelected && (
                <button
                  type="button"
                  disabled={applyingBulk}
                  onClick={() => onOpenChecklistForSelected(Array.from(selectedIds))}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="h-4 w-4 shrink-0" />
                  <span>Checklist ({selectedIds.size})</span>
                </button>
              )}
              {onOpenChecklistForAll && locations.length > 0 && (
                <button
                  type="button"
                  disabled={applyingBulk}
                  onClick={onOpenChecklistForAll}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 text-xs font-bold text-teal-900 hover:bg-teal-100 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="h-4 w-4 text-teal-700 shrink-0" />
                  <span>Semua ({locations.length})</span>
                </button>
              )}
              {onBulkUpdateRooms && (
                <button
                  type="button"
                  disabled={!hasBulkChanges || applyingBulk}
                  onClick={handleApplyBulkUpdate}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Check className="h-4 w-4 shrink-0" />
                  <span>
                    {applyingBulk ? 'Menyimpan...' : `Terapkan (${selectedIds.size})`}
                  </span>
                </button>
              )}
              {canDelete && onBulkDeleteRooms && (
                <button
                  type="button"
                  disabled={applyingBulk}
                  onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 whitespace-nowrap"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus ({selectedIds.size})</span>
                </button>
              )}
              <button
                type="button"
                disabled={applyingBulk}
                onClick={toggleBulkMode}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Rooms Confirmation Modal */}
      {confirmBulkDelete && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !applyingBulk && setConfirmBulkDelete(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Hapus {selectedIds.size} Ruangan Terpilih?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Anda akan menghapus <strong>{selectedIds.size} ruangan</strong> sekaligus. Aset yang berada di ruangan tersebut tidak akan ikut terhapus, melainkan otomatis dipindahkan ke status <em>Tanpa Ruangan</em>.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={applyingBulk}
                onClick={() => setConfirmBulkDelete(false)}
                className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={applyingBulk}
                onClick={() => void handleConfirmBulkDelete()}
                className="min-h-[44px] w-full sm:w-auto rounded-xl bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {applyingBulk ? 'Menghapus...' : `Ya, Hapus ${selectedIds.size} Ruangan`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

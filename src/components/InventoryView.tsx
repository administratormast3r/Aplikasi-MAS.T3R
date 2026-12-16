import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  Eye,
  FileSpreadsheet,
  Layers,
  ListChecks,
  MapPin,
  Package,
  Plus,
  Printer,
  QrCode,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import {
  InventoryItem,
  ItemCondition,
  LocationRoom,
  MaintenanceLog,
} from '../types/inventory';
import {
  addDaysISO,
  formatDateID,
  formatRupiah,
  getMaintenanceStatus,
  parseNominalInput,
  sortLocationsByNumber,
  todayISO,
} from '../lib/utils';
import { getItemNameSummaryRecords } from '../lib/reports';
import {
  exportItemsToImportFormatExcel,
  ItemTemplateRoomScope,
} from '../lib/excelImportExport';
import { resolveAssetPhotoSrc } from '../lib/googleSheetsSimple';
import {
  GlobalSearchBar,
  matchesInventorySearch,
  SearchFilterField,
} from './GlobalSearchBar';
import { RowActionItem, RowActionMenu } from './RowActionMenu';
import { QuickMaintenanceModal } from './QuickMaintenanceModal';

export type ConditionFilter = 'ALL' | ItemCondition | 'DUE_MAINTENANCE' | 'DAMAGED';
export type MaintenanceFilter = 'ALL' | 'OVERDUE' | 'DUE_SOON' | 'AMAN';

const UNCHANGED_VALUE = '__UNCHANGED__';
const CONDITION_OPTIONS: ItemCondition[] = [
  'Baik',
  'Perlu Perawatan',
  'Rusak Ringan',
  'Rusak Berat',
];
const BULK_INTERVAL_PRESETS = [
  { label: 'Tanpa Jadwal Rutin', days: 0 },
  { label: 'Setiap 1 Bulan (30 hari)', days: 30 },
  { label: 'Setiap 2 Bulan (60 hari)', days: 60 },
  { label: 'Setiap 3 Bulan (90 hari)', days: 90 },
  { label: 'Setiap 4 Bulan (120 hari)', days: 120 },
  { label: 'Setiap 6 Bulan (180 hari)', days: 180 },
  { label: 'Setiap 1 Tahun (365 hari)', days: 365 },
  { label: 'Setiap 18 Bulan (540 hari)', days: 540 },
  { label: 'Setiap 2 Tahun (730 hari)', days: 730 },
  { label: 'Setiap 3 Tahun (1095 hari)', days: 1095 },
];

export function getMaintenanceFilterBucket(
  item: Pick<InventoryItem, 'maintenanceIntervalDays' | 'nextMaintenanceDate' | 'condition'>,
  reminderDaysBefore: number
): {
  bucket: Exclude<MaintenanceFilter, 'ALL'>;
  status: ReturnType<typeof getMaintenanceStatus>;
} {
  const status = getMaintenanceStatus(item, reminderDaysBefore);
  if (status.urgency === 'overdue') return { bucket: 'OVERDUE', status };
  if (status.urgency === 'due-soon') return { bucket: 'DUE_SOON', status };
  return { bucket: 'AMAN', status };
}

export type ItemSortBy =
  | 'newest'
  | 'updated'
  | 'name'
  | 'code'
  | 'foundationCode'
  | 'room'
  | 'quantity'
  | 'condition'
  | 'maintenance'
  | 'value';

interface InventoryViewProps {
  items: InventoryItem[];
  locations: LocationRoom[];
  itemCategories?: string[];
  roomCategories?: string[];
  reminderDaysBefore: number;
  searchQuery: string;
  searchField: SearchFilterField;
  onSearchQueryChange: (q: string) => void;
  onSearchFieldChange?: (field: SearchFilterField) => void;
  roomFilterId: string;
  onRoomFilterChange: (roomId: string) => void;
  conditionFilter?: ConditionFilter;
  onConditionFilterChange?: (filter: ConditionFilter) => void;
  maintenanceFilter?: MaintenanceFilter;
  onMaintenanceFilterChange?: (filter: MaintenanceFilter) => void;
  onAddItem: () => void;
  onOpenFastRoomInput?: () => void;
  onSelectItem: (item: InventoryItem) => void;
  onCopyItem: (item: InventoryItem) => void;
  onShowQR: (item: InventoryItem) => void;
  onPrintMaintenanceCard?: (item: InventoryItem) => Promise<void> | void;
  onPrintBulkMaintenanceCards?: (
    targetItems: InventoryItem[],
    scopeLabel: string
  ) => Promise<void> | void;
  onOpenBatchQR: (selectedItemIds?: string[]) => void;
  onOpenQRScanner?: () => void;
  canDelete?: boolean;
  canBulkEdit?: boolean;
  onBulkUpdateItems?: (
    itemIds: string[],
    updates: {
      locationId?: string;
      category?: string;
      foundationCode?: string;
      condition?: ItemCondition;
      brandModel?: string;
      unitPrice?: number;
      isLegacyAsset?: boolean;
      maintenanceIntervalDays?: number;
      lastMaintenanceDate?: string | null;
      nextMaintenanceDate?: string | null;
    }
  ) => Promise<void>;
  onBulkDeleteItems?: (itemIds: string[]) => Promise<void>;
  onRecordMaintenance?: (
    log: MaintenanceLog,
    updatedItem: InventoryItem
  ) => Promise<void>;
  onExportExcelSuccess?: (
    filename: string,
    exportedCount: number,
    scopeLabel: string
  ) => void;
  currentUserName?: string;
  recentItemIds?: string[];
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  locations,
  itemCategories = [],
  roomCategories = [],
  reminderDaysBefore,
  searchQuery,
  searchField,
  onSearchQueryChange,
  onSearchFieldChange,
  roomFilterId,
  onRoomFilterChange,
  conditionFilter: controlledConditionFilter,
  onConditionFilterChange,
  maintenanceFilter: controlledMaintenanceFilter,
  onMaintenanceFilterChange,
  onAddItem,
  onOpenFastRoomInput,
  onSelectItem,
  onCopyItem,
  onShowQR,
  onPrintMaintenanceCard,
  onPrintBulkMaintenanceCards,
  onOpenBatchQR,
  onOpenQRScanner,
  canDelete = true,
  canBulkEdit = false,
  onBulkUpdateItems,
  onBulkDeleteItems,
  onRecordMaintenance,
  onExportExcelSuccess,
  currentUserName,
  recentItemIds = [],
}) => {
  const [internalConditionFilter, setInternalConditionFilter] = useState<ConditionFilter>('ALL');
  const conditionFilter = controlledConditionFilter ?? internalConditionFilter;
  const setConditionFilter = (next: ConditionFilter) => {
    setInternalConditionFilter(next);
    onConditionFilterChange?.(next);
  };

  const [internalMaintenanceFilter, setInternalMaintenanceFilter] =
    useState<MaintenanceFilter>('ALL');
  const maintenanceFilter = controlledMaintenanceFilter ?? internalMaintenanceFilter;
  const setMaintenanceFilter = (next: MaintenanceFilter) => {
    setInternalMaintenanceFilter(next);
    onMaintenanceFilterChange?.(next);
  };

  const [roomCategoryFilter, setRoomCategoryFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [acquiredDateFilter, setAcquiredDateFilter] = useState<string>('ALL');
  const [priceFilter, setPriceFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<ItemSortBy>('newest');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const prevRecentTopRef = useRef<string | undefined>(recentItemIds[0]);

  // View mode: individual entries vs grouped by identical asset name
  const [viewMode, setViewMode] = useState<'entries' | 'name-summary'>('entries');
  const [nameSummaryScope, setNameSummaryScope] = useState<'filtered' | 'all'>('filtered');

  // Bulk Edit & Delete state
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkLocationId, setBulkLocationId] = useState<string>(UNCHANGED_VALUE);
  const [bulkCategory, setBulkCategory] = useState<string>(UNCHANGED_VALUE);
  const [bulkCustomCategory, setBulkCustomCategory] = useState('');
  const [bulkCondition, setBulkCondition] = useState<string>(UNCHANGED_VALUE);
  const [applyBulkBrand, setApplyBulkBrand] = useState(false);
  const [bulkBrandModel, setBulkBrandModel] = useState('');
  const [applyBulkFoundationCode, setApplyBulkFoundationCode] = useState(false);
  const [bulkFoundationCode, setBulkFoundationCode] = useState('');
  const [applyBulkPrice, setApplyBulkPrice] = useState(false);
  const [bulkPriceInput, setBulkPriceInput] = useState('');
  const [bulkIsLegacy, setBulkIsLegacy] = useState(false);
  const [applyBulkService, setApplyBulkService] = useState(false);
  const [bulkIntervalDays, setBulkIntervalDays] = useState<number>(180);
  const [bulkLastServiceDate, setBulkLastServiceDate] = useState<string>(() => todayISO());
  const [bulkNextServiceDate, setBulkNextServiceDate] = useState<string>(() =>
    addDaysISO(todayISO(), 180)
  );
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [applyingBulk, setApplyingBulk] = useState(false);
  const headerCheckboxRef = useRef<HTMLInputElement | null>(null);

  // Collapsible advanced filter state
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);

  // Bulk print service cards modal state
  const [bulkCardModalOpen, setBulkCardModalOpen] = useState(false);
  const [bulkCardScope, setBulkCardScope] = useState<'filtered' | 'room' | 'all'>('filtered');
  const [bulkCardRoomId, setBulkCardRoomId] = useState<string>('');
  const [printingBulkCards, setPrintingBulkCards] = useState(false);

  // Quick maintenance input modal (from header or direct row button)
  const [quickMaintOpen, setQuickMaintOpen] = useState(false);
  const [quickMaintTarget, setQuickMaintTarget] = useState<InventoryItem | null>(null);

  // Export Excel (matching import template format) modal state
  const [exportExcelModalOpen, setExportExcelModalOpen] = useState(false);
  const [exportExcelSource, setExportExcelSource] = useState<'all' | 'filtered'>('all');
  const [exportExcelLayout, setExportExcelLayout] = useState<ItemTemplateRoomScope>('all-rooms');
  const [exportExcelSelectedRoomIds, setExportExcelSelectedRoomIds] = useState<string[]>([]);
  const [exportingExcel, setExportingExcel] = useState(false);

  const openQuickMaintenance = (target: InventoryItem | null) => {
    setQuickMaintTarget(target);
    setQuickMaintOpen(true);
  };

  const sortedLocations = useMemo(() => sortLocationsByNumber(locations), [locations]);

  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );

  const availableRoomCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cat of roomCategories) {
      if (cat && !counts.has(cat)) counts.set(cat, 0);
    }
    for (const loc of sortedLocations) {
      if (loc.category) {
        counts.set(loc.category, (counts.get(loc.category) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [roomCategories, sortedLocations]);

  const filteredLocationsForSelect = useMemo(() => {
    if (roomCategoryFilter === 'ALL') return sortedLocations;
    return sortedLocations.filter((loc) => loc.category === roomCategoryFilter);
  }, [sortedLocations, roomCategoryFilter]);

  const availableCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cat of itemCategories) {
      if (cat && !counts.has(cat)) counts.set(cat, 0);
    }
    for (const item of items) {
      if (item.category) {
        counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [itemCategories, items]);

  const baseFilteredItems = useMemo(() => {
    return items.filter((item) => {
      if (roomCategoryFilter !== 'ALL') {
        const room = locationMap.get(item.locationId);
        if (!room || room.category !== roomCategoryFilter) {
          return false;
        }
      }

      if (roomFilterId !== 'ALL' && item.locationId !== roomFilterId) {
        return false;
      }

      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }

      if (acquiredDateFilter !== 'ALL') {
        const itemYear = (item.acquiredDate || '').slice(0, 4);
        if (acquiredDateFilter === '2026' && itemYear !== '2026') return false;
        if (acquiredDateFilter === '2025' && itemYear !== '2025') return false;
        if (acquiredDateFilter === '2024_older' && (!itemYear || Number(itemYear) >= 2025)) return false;
      }

      if (priceFilter !== 'ALL') {
        const totalVal = item.quantity * item.unitPrice;
        if (priceFilter === 'UNDER_1M' && totalVal >= 1_000_000) return false;
        if (priceFilter === '1M_10M' && (totalVal < 1_000_000 || totalVal > 10_000_000)) return false;
        if (priceFilter === 'OVER_10M' && totalVal <= 10_000_000) return false;
      }

      if (conditionFilter === 'DUE_MAINTENANCE') {
        const st = getMaintenanceStatus(item, reminderDaysBefore);
        if (st.urgency !== 'overdue' && st.urgency !== 'due-soon') return false;
      } else if (conditionFilter === 'DAMAGED') {
        if (item.condition !== 'Rusak Ringan' && item.condition !== 'Rusak Berat') {
          return false;
        }
      } else if (conditionFilter !== 'ALL' && item.condition !== conditionFilter) {
        return false;
      }

      return matchesInventorySearch(
        item,
        locationMap.get(item.locationId),
        searchQuery,
        searchField
      );
    });
  }, [
    items,
    locationMap,
    searchQuery,
    searchField,
    roomCategoryFilter,
    roomFilterId,
    categoryFilter,
    acquiredDateFilter,
    priceFilter,
    conditionFilter,
    reminderDaysBefore,
  ]);

  const maintenanceCounts = useMemo(() => {
    const counts = { ALL: baseFilteredItems.length, OVERDUE: 0, DUE_SOON: 0, AMAN: 0 };
    for (const item of baseFilteredItems) {
      const { bucket } = getMaintenanceFilterBucket(item, reminderDaysBefore);
      counts[bucket] += 1;
    }
    return counts;
  }, [baseFilteredItems, reminderDaysBefore]);

  const recentItemSet = useMemo(() => new Set(recentItemIds), [recentItemIds]);
  const recentItemRank = useMemo(() => {
    const map = new Map<string, number>();
    recentItemIds.forEach((id, idx) => map.set(id, idx));
    return map;
  }, [recentItemIds]);

  const filteredItems = useMemo(() => {
    const list = baseFilteredItems.filter((item) => {
      if (maintenanceFilter === 'ALL') return true;
      const { bucket } = getMaintenanceFilterBucket(item, reminderDaysBefore);
      return bucket === maintenanceFilter;
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortBy === 'name') return dir * a.name.localeCompare(b.name, 'id');
      if (sortBy === 'code') return dir * a.code.localeCompare(b.code, 'id');
      if (sortBy === 'foundationCode') {
        return (
          dir *
            (a.foundationCode || '').localeCompare(b.foundationCode || '', 'id', {
              numeric: true,
            }) || a.name.localeCompare(b.name, 'id')
        );
      }
      if (sortBy === 'room') {
        const ra = locationMap.get(a.locationId)?.name ?? 'Tanpa Ruangan';
        const rb = locationMap.get(b.locationId)?.name ?? 'Tanpa Ruangan';
        return dir * ra.localeCompare(rb, 'id') || a.name.localeCompare(b.name, 'id');
      }
      if (sortBy === 'quantity') {
        return dir * (a.quantity - b.quantity) || a.name.localeCompare(b.name, 'id');
      }
      if (sortBy === 'condition') {
        return dir * a.condition.localeCompare(b.condition, 'id') || a.name.localeCompare(b.name, 'id');
      }
      if (sortBy === 'value') {
        const va = a.quantity * a.unitPrice;
        const vb = b.quantity * b.unitPrice;
        return dir * (va - vb) || a.name.localeCompare(b.name, 'id');
      }
      if (sortBy === 'maintenance') {
        const da = a.nextMaintenanceDate ?? '9999-12-31';
        const db = b.nextMaintenanceDate ?? '9999-12-31';
        return dir * da.localeCompare(db);
      }
      if (sortBy === 'updated') {
        const diff = (a.updatedAt || '').localeCompare(b.updatedAt || '');
        return dir * diff;
      }
      // 'newest': newly registered items stay at the very top
      const rankA = recentItemRank.get(a.id);
      const rankB = recentItemRank.get(b.id);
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
    baseFilteredItems,
    maintenanceFilter,
    sortBy,
    sortDir,
    locationMap,
    reminderDaysBefore,
    recentItemRank,
  ]);

  const itemNameSummary = useMemo(() => {
    const source = nameSummaryScope === 'all' ? items : filteredItems;
    return getItemNameSummaryRecords(source);
  }, [nameSummaryScope, items, filteredItems]);

  const itemNameTotals = useMemo(() => {
    return itemNameSummary.reduce(
      (acc, r) => {
        acc.entries += r.itemCount;
        acc.units += r.totalUnits;
        acc.good += r.goodUnits;
        acc.care += r.careUnits;
        acc.broken += r.brokenUnits;
        acc.value += r.totalValue;
        return acc;
      },
      { entries: 0, units: 0, good: 0, care: 0, broken: 0, value: 0 }
    );
  }, [itemNameSummary]);

  const handleHeaderSort = (column: ItemSortBy) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      const defaultDescCols: ItemSortBy[] = ['newest', 'updated', 'quantity', 'value'];
      setSortDir(defaultDescCols.includes(column) ? 'desc' : 'asc');
    }
  };

  // Whenever a new item is registered, return to page 1 & sort newest so it is immediately visible at top
  useEffect(() => {
    const latestId = recentItemIds[0];
    if (latestId && latestId !== prevRecentTopRef.current) {
      setSortBy('newest');
      setSortDir('desc');
      setCurrentPage(1);
    }
    prevRecentTopRef.current = latestId;
  }, [recentItemIds]);

  // Reset to page 1 when filters/sort/pageSize change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    searchField,
    roomCategoryFilter,
    roomFilterId,
    categoryFilter,
    acquiredDateFilter,
    priceFilter,
    conditionFilter,
    maintenanceFilter,
    sortBy,
    sortDir,
    pageSize,
  ]);

  const effectivePageSize = pageSize === 0 ? Math.max(1, filteredItems.length) : pageSize;
  const totalPages =
    pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredItems.length / effectivePageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = filteredItems.length === 0 ? 0 : (safePage - 1) * effectivePageSize;
  const endIdx =
    pageSize === 0
      ? filteredItems.length
      : Math.min(filteredItems.length, startIdx + effectivePageSize);

  const paginatedItems = useMemo(
    () => filteredItems.slice(startIdx, endIdx),
    [filteredItems, startIdx, endIdx]
  );

  // Prune any selected IDs that no longer exist in items
  useEffect(() => {
    if (selectedIds.size === 0) return;
    const validIds = new Set(items.map((i) => i.id));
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
  }, [items, selectedIds]);

  const visibleSelectedCount = useMemo(
    () => paginatedItems.filter((item) => selectedIds.has(item.id)).length,
    [paginatedItems, selectedIds]
  );

  const allVisibleSelected =
    paginatedItems.length > 0 && visibleSelectedCount === paginatedItems.length;
  const someVisibleSelected =
    visibleSelectedCount > 0 && visibleSelectedCount < paginatedItems.length;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const resetBulkFields = () => {
    setBulkLocationId(UNCHANGED_VALUE);
    setBulkCategory(UNCHANGED_VALUE);
    setBulkCustomCategory('');
    setBulkCondition(UNCHANGED_VALUE);
    setApplyBulkBrand(false);
    setBulkBrandModel('');
    setApplyBulkFoundationCode(false);
    setBulkFoundationCode('');
    setApplyBulkPrice(false);
    setBulkPriceInput('');
    setBulkIsLegacy(false);
    setApplyBulkService(false);
    const today = todayISO();
    setBulkIntervalDays(180);
    setBulkLastServiceDate(today);
    setBulkNextServiceDate(addDaysISO(today, 180));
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

  const toggleItemSelection = (id: string) => {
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
        for (const item of paginatedItems) {
          next.delete(item.id);
        }
      } else {
        for (const item of paginatedItems) {
          next.add(item.id);
        }
      }
      return next;
    });
  };

  const resolvedBulkCategory =
    bulkCategory === '__CUSTOM__'
      ? bulkCustomCategory.trim()
      : bulkCategory !== UNCHANGED_VALUE
      ? bulkCategory
      : '';

  const hasBulkChanges =
    bulkLocationId !== UNCHANGED_VALUE ||
    Boolean(resolvedBulkCategory) ||
    bulkCondition !== UNCHANGED_VALUE ||
    applyBulkBrand ||
    applyBulkFoundationCode ||
    applyBulkPrice ||
    applyBulkService;

  const handleApplyBulkUpdate = async () => {
    if (!onBulkUpdateItems || selectedIds.size === 0 || !hasBulkChanges || applyingBulk) {
      return;
    }
    const updates: {
      locationId?: string;
      category?: string;
      foundationCode?: string;
      condition?: ItemCondition;
      brandModel?: string;
      unitPrice?: number;
      isLegacyAsset?: boolean;
      maintenanceIntervalDays?: number;
      lastMaintenanceDate?: string | null;
      nextMaintenanceDate?: string | null;
    } = {};
    if (bulkLocationId !== UNCHANGED_VALUE) {
      updates.locationId = bulkLocationId;
    }
    if (resolvedBulkCategory) {
      updates.category = resolvedBulkCategory;
    }
    if (bulkCondition !== UNCHANGED_VALUE) {
      updates.condition = bulkCondition as ItemCondition;
    }
    if (applyBulkBrand) {
      updates.brandModel = bulkBrandModel.trim();
    }
    if (applyBulkFoundationCode) {
      updates.foundationCode = bulkFoundationCode.trim();
    }
    if (applyBulkPrice) {
      updates.isLegacyAsset = bulkIsLegacy;
      updates.unitPrice = bulkIsLegacy ? 0 : parseNominalInput(bulkPriceInput).numeric;
    }
    if (applyBulkService) {
      updates.maintenanceIntervalDays = bulkIntervalDays;
      updates.lastMaintenanceDate = bulkIntervalDays > 0 ? bulkLastServiceDate || null : null;
      updates.nextMaintenanceDate = bulkIntervalDays > 0 ? bulkNextServiceDate || null : null;
    }

    setApplyingBulk(true);
    try {
      await onBulkUpdateItems(Array.from(selectedIds), updates);
      setSelectedIds(new Set());
      resetBulkFields();
      setBulkMode(false);
    } finally {
      setApplyingBulk(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!onBulkDeleteItems || selectedIds.size === 0 || applyingBulk) return;
    setApplyingBulk(true);
    try {
      await onBulkDeleteItems(Array.from(selectedIds));
      setSelectedIds(new Set());
      resetBulkFields();
      setBulkMode(false);
    } finally {
      setApplyingBulk(false);
    }
  };

  const filterButtons: { id: ConditionFilter; label: string }[] = [
    { id: 'ALL', label: 'Semua' },
    { id: 'Baik', label: 'Baik' },
    { id: 'DUE_MAINTENANCE', label: 'Jadwal Servis' },
    { id: 'Perlu Perawatan', label: 'Perlu Perawatan' },
    { id: 'DAMAGED', label: 'Semua Rusak' },
    { id: 'Rusak Ringan', label: 'Rusak Ringan' },
    { id: 'Rusak Berat', label: 'Rusak Berat' },
  ];

  const maintenanceFilterButtons: {
    id: MaintenanceFilter;
    label: string;
    count: number;
    activeClass: string;
    inactiveClass: string;
    badgeClass: string;
  }[] = [
    {
      id: 'ALL',
      label: 'Semua Status',
      count: maintenanceCounts.ALL,
      activeClass: 'bg-[#00529B] text-white border-[#00529B]',
      inactiveClass: 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-[#00529B]',
      badgeClass: 'bg-white/20 text-white',
    },
    {
      id: 'OVERDUE',
      label: 'Overdue',
      count: maintenanceCounts.OVERDUE,
      activeClass: 'bg-rose-600 text-white border-rose-600',
      inactiveClass: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
      badgeClass: 'bg-rose-100 text-rose-800',
    },
    {
      id: 'DUE_SOON',
      label: 'Due Soon',
      count: maintenanceCounts.DUE_SOON,
      activeClass: 'bg-amber-500 text-white border-amber-500',
      inactiveClass: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100',
      badgeClass: 'bg-amber-100 text-amber-900',
    },
    {
      id: 'AMAN',
      label: 'Aman',
      count: maintenanceCounts.AMAN,
      activeClass: 'bg-emerald-600 text-white border-emerald-600',
      inactiveClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
      badgeClass: 'bg-emerald-100 text-emerald-800',
    },
  ];

  const activeAdvancedFilterCount =
    (acquiredDateFilter !== 'ALL' ? 1 : 0) +
    (priceFilter !== 'ALL' ? 1 : 0) +
    (conditionFilter !== 'ALL' ? 1 : 0) +
    (maintenanceFilter !== 'ALL' ? 1 : 0);

  const bulkCardTargetItems = useMemo(() => {
    if (bulkCardScope === 'all') return items;
    if (bulkCardScope === 'room') {
      const targetId = bulkCardRoomId || sortedLocations[0]?.id || '';
      return items.filter((it) => it.locationId === targetId);
    }
    return filteredItems;
  }, [bulkCardScope, bulkCardRoomId, items, filteredItems, sortedLocations]);

  const handleConfirmBulkPrintCards = async () => {
    if (!onPrintBulkMaintenanceCards || bulkCardTargetItems.length === 0 || printingBulkCards) {
      return;
    }
    const targetRoomId = bulkCardRoomId || sortedLocations[0]?.id || '';
    const targetRoom = locationMap.get(targetRoomId);
    const scopeLabel =
      bulkCardScope === 'all'
        ? 'Semua Aset'
        : bulkCardScope === 'room'
        ? targetRoom
          ? `Ruang ${targetRoom.name} (${targetRoom.code})`
          : 'Berdasarkan Ruangan'
        : 'Sesuai Filter Tabel';
    setPrintingBulkCards(true);
    try {
      await onPrintBulkMaintenanceCards(bulkCardTargetItems, scopeLabel);
      setBulkCardModalOpen(false);
    } finally {
      setPrintingBulkCards(false);
    }
  };

  const exportExcelBaseItems = useMemo(
    () => (exportExcelSource === 'filtered' ? filteredItems : items),
    [exportExcelSource, filteredItems, items]
  );

  const exportExcelTargetItems = useMemo(() => {
    if (exportExcelLayout === 'selected-rooms') {
      const idSet = new Set(exportExcelSelectedRoomIds);
      return exportExcelBaseItems.filter((it) => idSet.has(it.locationId));
    }
    return exportExcelBaseItems;
  }, [exportExcelBaseItems, exportExcelLayout, exportExcelSelectedRoomIds]);

  const handleConfirmExportExcel = async () => {
    if (exportingExcel || exportExcelTargetItems.length === 0) return;
    if (
      exportExcelLayout === 'selected-rooms' &&
      exportExcelSelectedRoomIds.length === 0
    ) {
      return;
    }
    setExportingExcel(true);
    try {
      const filename = await exportItemsToImportFormatExcel(
        exportExcelTargetItems,
        sortedLocations,
        itemCategories,
        {
          scope:
            exportExcelLayout === 'single-combined'
              ? 'single-combined'
              : exportExcelLayout === 'selected-rooms'
              ? 'selected-rooms'
              : 'all-rooms',
          selectedLocationIds: exportExcelSelectedRoomIds,
          fileSlug: exportExcelSource === 'filtered' ? 'filter' : 'semua',
        }
      );
      const scopeLabel =
        exportExcelLayout === 'single-combined'
          ? '1 Sheet Gabungan (Import_Aset)'
          : exportExcelLayout === 'selected-rooms'
          ? `${exportExcelSelectedRoomIds.length} Ruangan Terpilih`
          : 'Per Ruangan (Format Import)';
      onExportExcelSuccess?.(filename, exportExcelTargetItems.length, scopeLabel);
      setExportExcelModalOpen(false);
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Filter Controls */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/85 via-white to-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3.5">
          <div className="flex items-start gap-3 min-w-0 shrink-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00529B] text-white">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Daftar Aset Inventaris
              </h1>
              <p className="text-xs text-slate-600">
                Menampilkan{' '}
                <strong className="font-mono-tabular text-[#00529B]">
                  {filteredItems.length === 0 ? 0 : `${startIdx + 1}–${endIdx}`}
                </strong>{' '}
                dari <strong className="font-mono-tabular">{filteredItems.length}</strong> hasil
                {filteredItems.length !== items.length && (
                  <span> (total {items.length} entri)</span>
                )}
                {searchQuery.trim() && (
                  <span> · Kata kunci: &ldquo;{searchQuery.trim()}&rdquo;</span>
                )}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap xl:justify-end items-center gap-2 xl:flex-1">
            <button
              type="button"
              onClick={() => {
                const nextMode = viewMode === 'name-summary' ? 'entries' : 'name-summary';
                setViewMode(nextMode);
                if (nextMode === 'name-summary' && bulkMode) {
                  setBulkMode(false);
                }
              }}
              aria-pressed={viewMode === 'name-summary'}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'name-summary'
                  ? 'border-[#00529B] bg-[#00529B] text-white hover:bg-[#003B73]'
                  : 'border-blue-200 bg-blue-50/70 text-[#00529B] hover:bg-blue-100'
              }`}
            >
              <Layers className={`h-4 w-4 shrink-0 ${viewMode === 'name-summary' ? 'text-white' : 'text-[#00529B]'}`} />
              <span className="truncate">
                {viewMode === 'name-summary' ? 'Daftar Entri Aset' : 'Rekap Nama Aset'}
              </span>
            </button>
            {(canBulkEdit && (onBulkUpdateItems || (canDelete && onBulkDeleteItems))) && (
              <button
                type="button"
                onClick={() => {
                  if (viewMode === 'name-summary') setViewMode('entries');
                  toggleBulkMode();
                }}
                aria-pressed={bulkMode}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  bulkMode
                    ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    : 'border-blue-200 bg-white text-[#00529B] hover:bg-blue-50'
                }`}
              >
                {bulkMode ? (
                  <X className="h-4 w-4 text-amber-700 shrink-0" />
                ) : (
                  <ListChecks className="h-4 w-4 text-[#00529B] shrink-0" />
                )}
                <span className="truncate">{bulkMode ? 'Selesai Pilih' : 'Edit Massal'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenBatchQR()}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-[#00529B] hover:bg-blue-50 whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-[#00529B] shrink-0" />
              <span className="truncate">Cetak Barcode</span>
            </button>
            {onPrintBulkMaintenanceCards && (
              <button
                type="button"
                onClick={() => {
                  setBulkCardScope(
                    filteredItems.length > 0 && filteredItems.length !== items.length
                      ? 'filtered'
                      : 'all'
                  );
                  setBulkCardRoomId(
                    roomFilterId !== 'ALL' ? roomFilterId : sortedLocations[0]?.id ?? ''
                  );
                  setBulkCardModalOpen(true);
                }}
                disabled={items.length === 0}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/75 dark:!border-teal-800/70 dark:!bg-teal-950/65 px-3 py-2 text-xs font-semibold text-teal-800 dark:!text-teal-200 hover:bg-teal-100 dark:hover:!bg-teal-900/65 disabled:opacity-50 whitespace-nowrap"
                title="Cetak massal kartu pemantauan & riwayat servis aset (PDF)"
              >
                <ClipboardList className="h-4 w-4 text-teal-700 dark:!text-teal-300 shrink-0" />
                <span className="truncate">Kartu Servis</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setExportExcelSource(
                  filteredItems.length > 0 && filteredItems.length !== items.length
                    ? 'filtered'
                    : 'all'
                );
                setExportExcelLayout(
                  sortedLocations.length > 0 ? 'all-rooms' : 'single-combined'
                );
                if (roomFilterId !== 'ALL') {
                  setExportExcelSelectedRoomIds([roomFilterId]);
                } else {
                  setExportExcelSelectedRoomIds(sortedLocations.map((l) => l.id));
                }
                setExportExcelModalOpen(true);
              }}
              disabled={items.length === 0}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/75 dark:!border-emerald-800/70 dark:!bg-emerald-950/60 px-3 py-2 text-xs font-semibold text-emerald-800 dark:!text-emerald-200 hover:bg-emerald-100 dark:hover:!bg-emerald-900/60 disabled:opacity-50 whitespace-nowrap"
              title="Ekspor data aset ke Excel (.xlsx) sesuai format impor (Referensi_Input & dropdown)"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:!text-emerald-300 shrink-0" />
              <span className="truncate">Ekspor Excel</span>
            </button>
            {onOpenFastRoomInput && (
              <button
                type="button"
                onClick={onOpenFastRoomInput}
                disabled={locations.length === 0}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap"
              >
                <MapPin className="h-4 w-4 text-amber-600 shrink-0" />
                <span className="truncate">Input Cepat Ruang</span>
              </button>
            )}
            {onRecordMaintenance && (
              <button
                type="button"
                onClick={() => openQuickMaintenance(null)}
                disabled={items.length === 0}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap"
                title="Input cepat perawatan/servis aset tanpa membuka Detail Aset"
              >
                <Wrench className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="truncate">Catat Servis</span>
              </button>
            )}
            <button
              type="button"
              onClick={onAddItem}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#00529B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003B73] whitespace-nowrap ${
                !onOpenFastRoomInput && !onRecordMaintenance ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Tambah Aset</span>
            </button>
          </div>
        </div>

        {/* Room Category, Location, Asset Category & Sort Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <select
              value={roomCategoryFilter}
              onChange={(e) => {
                const nextCat = e.target.value;
                setRoomCategoryFilter(nextCat);
                if (nextCat !== 'ALL' && roomFilterId !== 'ALL') {
                  const selectedRoom = locationMap.get(roomFilterId);
                  if (!selectedRoom || selectedRoom.category !== nextCat) {
                    onRoomFilterChange('ALL');
                  }
                }
              }}
              aria-label="Filter berdasarkan kategori ruangan"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none transition-all duration-200 hover:border-slate-300"
            >
              <option value="ALL">
                Semua Kategori Ruangan ({availableRoomCategories.length})
              </option>
              {availableRoomCategories.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count} ruang)
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={roomFilterId}
              onChange={(e) => onRoomFilterChange(e.target.value)}
              aria-label="Filter berdasarkan ruangan"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none transition-all duration-200 hover:border-slate-300"
            >
              <option value="ALL">
                {roomCategoryFilter === 'ALL'
                  ? `Semua Ruangan (${sortedLocations.length})`
                  : `Semua Ruangan Kategori Ini (${filteredLocationsForSelect.length})`}
              </option>
              {filteredLocationsForSelect.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter berdasarkan kategori aset"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none transition-all duration-200 hover:border-slate-300"
            >
              <option value="ALL">Semua Kategori Aset ({availableCategories.length})</option>
              {availableCategories.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={sortBy}
              onChange={(e) => {
                const next = e.target.value as ItemSortBy;
                setSortBy(next);
                setSortDir(
                  next === 'newest' || next === 'updated' || next === 'quantity' || next === 'value'
                    ? 'desc'
                    : 'asc'
                );
              }}
              aria-label="Urutkan aset"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none transition-all duration-200 hover:border-slate-300"
            >
              <option value="newest">Urutkan: Terbaru Didaftarkan</option>
              <option value="updated">Urutkan: Terbaru Diubah</option>
              <option value="name">Urutkan: Nama Aset</option>
              <option value="code">Urutkan: Kode Aset</option>
              <option value="foundationCode">Urutkan: Kode Yayasan</option>
              <option value="room">Urutkan: Lokasi Ruangan</option>
              <option value="quantity">Urutkan: Jumlah Unit</option>
              <option value="condition">Urutkan: Kondisi</option>
              <option value="maintenance">Urutkan: Jadwal Servis</option>
              <option value="value">Urutkan: Total Nilai</option>
            </select>
          </div>
        </div>

        {/* Collapsible Filter Lanjutan (Kondisi, Status Perawatan, Tahun & Nilai) */}
        <div className="space-y-3 border-t border-blue-100/80 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setAdvancedFiltersOpen((prev) => !prev)}
              aria-expanded={advancedFiltersOpen}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-[#003B73] hover:bg-blue-50 transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#00529B]" />
              <span>Filter Lanjutan (Kondisi, Perawatan, Tahun &amp; Harga)</span>
              {activeAdvancedFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-[#00529B] px-1.5 font-mono-tabular text-[11px] font-bold text-white">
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
                  setAcquiredDateFilter('ALL');
                  setPriceFilter('ALL');
                  setConditionFilter('ALL');
                  setMaintenanceFilter('ALL');
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset Filter Lanjutan</span>
              </button>
            )}
          </div>

          {advancedFiltersOpen && (
            <div className="space-y-3 pt-1">
              {/* Date & Value Range Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <select
                    value={acquiredDateFilter}
                    onChange={(e) => setAcquiredDateFilter(e.target.value)}
                    aria-label="Filter berdasarkan tanggal perolehan"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none transition-all duration-200 hover:border-slate-300"
                  >
                    <option value="ALL">Semua Tahun Perolehan</option>
                    <option value="2026">Tahun Perolehan 2026</option>
                    <option value="2025">Tahun Perolehan 2025</option>
                    <option value="2024_older">Tahun Perolehan 2024 &amp; Sebelumnya</option>
                  </select>
                </div>

                <div>
                  <select
                    value={priceFilter}
                    onChange={(e) => setPriceFilter(e.target.value)}
                    aria-label="Filter berdasarkan nilai perolehan"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 focus:border-[#00529B] focus:outline-none transition-all duration-200 hover:border-slate-300"
                  >
                    <option value="ALL">Semua Nilai Perolehan / Harga</option>
                    <option value="UNDER_1M">&lt; Rp 1 Juta (&lt; Rp 1.000.000)</option>
                    <option value="1M_10M">Rp 1 Juta – 10 Juta (Rp 1 Jt – 10 Jt)</option>
                    <option value="OVER_10M">&gt; Rp 10 Juta (&gt; Rp 10.000.000)</option>
                  </select>
                </div>
              </div>

              {/* Interactive Condition Filter Tabs */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <span className="shrink-0 text-[11px] font-bold text-slate-500 mr-1">
                    Kondisi:
                  </span>
                  {filterButtons.map((btn) => {
                    const active = conditionFilter === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => setConditionFilter(btn.id)}
                        className={`min-h-[40px] sm:min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#00529B] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[#00529B]'
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>

                {/* Maintenance Status Filter Tabs (Overdue / Due Soon / Aman) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-blue-100/80">
                  <span className="inline-flex items-center gap-1 shrink-0 text-[11px] font-bold text-[#003B73] mr-1">
                    <Wrench className="h-3.5 w-3.5 text-[#00529B]" />
                    <span>Status Perawatan:</span>
                  </span>
                  {maintenanceFilterButtons.map((btn) => {
                    const active = maintenanceFilter === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => setMaintenanceFilter(btn.id)}
                        className={`inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          active ? btn.activeClass : btn.inactiveClass
                        }`}
                      >
                        {btn.id === 'OVERDUE' && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                        {btn.id === 'DUE_SOON' && <Clock className="h-3.5 w-3.5 shrink-0" />}
                        {btn.id === 'AMAN' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                        <span>{btn.label}</span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono-tabular text-[11px] font-extrabold ${
                            active ? 'bg-white/25 text-white' : btn.badgeClass
                          }`}
                        >
                          {btn.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bulk Selection Strip */}
      {bulkMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-300 bg-blue-50/90 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleSelectAllVisible}
              disabled={paginatedItems.length === 0}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-blue-200 bg-white px-3 text-xs font-semibold text-[#00529B] hover:bg-blue-100/60 disabled:opacity-50"
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border ${
                  allVisibleSelected
                    ? 'border-[#00529B] bg-[#00529B] text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {allVisibleSelected && <Check className="h-3 w-3" />}
              </span>
              <span>
                {allVisibleSelected
                  ? `Batal Pilih Halaman Ini (${paginatedItems.length})`
                  : `Pilih Semua yang Tampil (${paginatedItems.length})`}
              </span>
            </button>

            <span className="inline-flex items-center rounded-lg bg-[#00529B] px-2.5 py-1 font-mono-tabular text-xs font-bold text-white">
              {selectedIds.size} dipilih
            </span>

            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-semibold text-[#00529B] hover:underline"
              >
                Bersihkan Pilihan
              </button>
            )}
          </div>

          <p className="text-xs text-[#003B73]">
            Centang aset di bawah untuk mengubah <strong>lokasi</strong>, <strong>merek</strong>, <strong>kondisi</strong>, cetak <strong>Kartu Servis</strong>, atau <strong>hapus massal</strong> sekaligus.
          </p>
        </div>
      )}

      {/* Search Bar Directly Above Asset Table */}
      <GlobalSearchBar
        query={searchQuery}
        onQueryChange={onSearchQueryChange}
        searchField={searchField}
        onSearchFieldChange={onSearchFieldChange ?? (() => {})}
        items={items}
        locations={locations}
        activeTab="items"
        onJumpToInventory={() => {}}
        onSelectItem={onSelectItem}
        onOpenQRScanner={onOpenQRScanner}
      />

      {/* View Switcher Tabs: Individual Entries vs Grouped By Identical Asset Name */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2">
        <div className="grid grid-cols-2 sm:inline-flex gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setViewMode('entries')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
              viewMode === 'entries'
                ? 'bg-[#00529B] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Package className="h-4 w-4 shrink-0" />
            <span>Daftar Entri ({filteredItems.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('name-summary');
              if (bulkMode) setBulkMode(false);
            }}
            className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
              viewMode === 'name-summary'
                ? 'bg-[#00529B] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="h-4 w-4 shrink-0" />
            <span>Jumlah per Nama Sama ({itemNameSummary.length})</span>
          </button>
        </div>

        {viewMode === 'name-summary' && (
          <div className="flex flex-wrap items-center gap-2 px-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Cakupan:
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setNameSummaryScope('filtered')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  nameSummaryScope === 'filtered'
                    ? 'bg-white dark:bg-slate-900 text-[#00529B] dark:text-blue-300 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Sesuai Filter ({filteredItems.length})
              </button>
              <button
                type="button"
                onClick={() => setNameSummaryScope('all')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  nameSummaryScope === 'all'
                    ? 'bg-white dark:bg-slate-900 text-[#00529B] dark:text-blue-300 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Semua Aset ({items.length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results List */}
      {viewMode === 'name-summary' ? (
        itemNameSummary.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center">
            <Layers className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Belum ada data nama aset untuk direkap
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tambahkan aset terlebih dahulu atau pilih cakupan Semua Aset.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/35 px-4 py-3 text-xs">
              <p className="font-semibold text-[#003B73] dark:text-blue-100">
                Rekap Jumlah Aset Berdasarkan Nama yang Sama:{' '}
                <strong className="font-mono-tabular">{itemNameSummary.length} nama unik</strong> ·{' '}
                <strong className="font-mono-tabular">{itemNameTotals.entries} entri</strong> ·{' '}
                <strong className="font-mono-tabular">{itemNameTotals.units} unit</strong>
              </p>
              <p className="font-mono-tabular font-bold text-[#00529B] dark:text-blue-300">
                Total Nilai: {formatRupiah(itemNameTotals.value)}
              </p>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden rounded-2xl border border-blue-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 lg:hidden">
              {itemNameSummary.map((rec, idx) => (
                <div key={rec.name} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono-tabular text-[11px] font-bold text-[#00529B] dark:text-blue-300">
                        #{idx + 1} · {rec.category}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                        {rec.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {rec.itemCount} entri · {rec.roomCount} ruangan
                      </p>
                    </div>
                    <span className="rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2.5 py-1 font-mono-tabular text-xs font-extrabold text-[#00529B] dark:text-blue-200 shrink-0">
                      {rec.totalUnits} unit
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <span>{rec.conditionsText}</span>
                    <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                      {formatRupiah(rec.totalValue)}
                    </span>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSearchQueryChange(rec.name);
                        setViewMode('entries');
                      }}
                      className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 px-3 text-xs font-bold text-[#00529B] dark:text-blue-300 hover:bg-blue-100"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Lihat {rec.itemCount} Entri Aset Ini</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-hidden rounded-2xl border border-blue-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs xl:text-sm">
                  <thead className="border-b border-blue-200/80 dark:border-slate-700 bg-blue-50/80 dark:bg-slate-800/90 text-xs font-semibold text-[#003B73] dark:text-slate-100">
                    <tr>
                      <th className="px-3.5 py-3 w-12 text-center">No</th>
                      <th className="px-3.5 py-3">Nama Aset (Sama)</th>
                      <th className="px-3.5 py-3">Kategori</th>
                      <th className="px-3.5 py-3 text-right">Jml Entri</th>
                      <th className="px-3.5 py-3 text-right">Sebaran Ruangan</th>
                      <th className="px-3.5 py-3 text-right">Total Unit</th>
                      <th className="px-3.5 py-3">Rincian Kondisi</th>
                      <th className="px-3.5 py-3 text-right">Total Nilai</th>
                      <th className="px-3.5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900">
                    {itemNameSummary.map((rec, idx) => (
                      <tr
                        key={rec.name}
                        className="even:bg-slate-50/60 hover:bg-blue-50/40 dark:bg-slate-900 dark:even:bg-slate-800/40 dark:hover:bg-slate-800/80 transition-colors"
                      >
                        <td className="px-3.5 py-3 text-center font-mono-tabular text-slate-500 dark:text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-3.5 py-3 font-bold text-slate-900 dark:text-slate-100">
                          {rec.name}
                        </td>
                        <td className="px-3.5 py-3 text-slate-600 dark:text-slate-300">
                          {rec.category}
                        </td>
                        <td className="px-3.5 py-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                          {rec.itemCount}
                        </td>
                        <td className="px-3.5 py-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                          {rec.roomCount} ruang
                        </td>
                        <td className="px-3.5 py-3 text-right font-mono-tabular font-extrabold text-[#00529B] dark:text-blue-300 whitespace-nowrap">
                          {rec.totalUnits} unit
                        </td>
                        <td className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {rec.conditionsText}
                        </td>
                        <td className="px-3.5 py-3 text-right font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatRupiah(rec.totalValue)}
                        </td>
                        <td className="px-3.5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              onSearchQueryChange(rec.name);
                              setViewMode('entries');
                            }}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/50 px-2.5 text-xs font-semibold text-[#00529B] dark:text-blue-300 hover:bg-blue-100 whitespace-nowrap"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Lihat Entri</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/60 text-xs xl:text-sm font-bold text-[#003B73] dark:text-blue-200">
                    <tr>
                      <td className="px-3.5 py-3"></td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        TOTAL ({itemNameSummary.length} Nama Aset)
                      </td>
                      <td className="px-3.5 py-3"></td>
                      <td className="px-3.5 py-3 text-right font-mono-tabular">
                        {itemNameTotals.entries}
                      </td>
                      <td className="px-3.5 py-3"></td>
                      <td className="px-3.5 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {itemNameTotals.units} unit
                      </td>
                      <td className="px-3.5 py-3 text-xs font-medium">
                        Baik: {itemNameTotals.good} · Perawatan: {itemNameTotals.care} · Rusak: {itemNameTotals.broken}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {formatRupiah(itemNameTotals.value)}
                      </td>
                      <td className="px-3.5 py-3"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-900">
            Aset tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba ubah kata kunci pencarian, filter kategori, filter kondisi, status perawatan, atau pilih ruangan lain.
          </p>
          {(searchQuery ||
            roomFilterId !== 'ALL' ||
            categoryFilter !== 'ALL' ||
            acquiredDateFilter !== 'ALL' ||
            priceFilter !== 'ALL' ||
            conditionFilter !== 'ALL' ||
            maintenanceFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                onSearchQueryChange('');
                onRoomFilterChange('ALL');
                setCategoryFilter('ALL');
                setAcquiredDateFilter('ALL');
                setPriceFilter('ALL');
                setConditionFilter('ALL');
                setMaintenanceFilter('ALL');
              }}
              className="mt-4 min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all duration-200 hover:shadow-xs"
            >
              Reset Semua Filter
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Vertical List View (no text cut-off) */}
          <div className="divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden rounded-2xl border border-blue-200/80 dark:border-blue-900/60 bg-white dark:bg-slate-900 lg:hidden">
            {paginatedItems.map((item) => {
              const room = locationMap.get(item.locationId);
              const { bucket, status: mStatus } = getMaintenanceFilterBucket(
                item,
                reminderDaysBefore
              );
              const isSelected = selectedIds.has(item.id);
              const isRecent = recentItemSet.has(item.id);
              const photoSrc = resolveAssetPhotoSrc(item);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 sm:p-4 space-y-2.5 transition-colors ${
                    bulkMode && isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/60'
                      : isRecent
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/35'
                      : 'bg-white dark:bg-slate-900 odd:bg-slate-50/40 dark:odd:bg-slate-900 even:bg-white dark:even:bg-slate-800/35'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {bulkMode && (
                      <div className="pt-1 shrink-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleItemSelection(item.id)}
                          aria-label={`Pilih ${item.name}`}
                          className="h-5 w-5 rounded border-slate-300 text-[#00529B] focus:ring-blue-600 cursor-pointer"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        bulkMode ? toggleItemSelection(item.id) : onSelectItem(item)
                      }
                      className="flex flex-1 min-w-0 items-start gap-3 text-left"
                    >
                      {photoSrc ? (
                        <img
                          src={photoSrc}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#00529B] shrink-0">
                          <Package className="h-5 w-5" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {isRecent && (
                            <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Baru
                            </span>
                          )}
                          <span className="font-mono-tabular font-semibold text-[#00529B]">
                            {item.code}
                          </span>
                          {item.foundationCode && (
                            <span className="rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                              YYS: {item.foundationCode}
                            </span>
                          )}
                          <span className="text-slate-300">·</span>
                          <span className="font-medium text-slate-600 break-words">
                            {room?.name ?? 'Tanpa Ruangan'}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900 leading-snug break-words">
                          {item.name}
                        </h3>

                        {(item.brandModel || item.category) && (
                          <p className="text-xs text-slate-500 break-words">
                            {item.brandModel ? `${item.brandModel} · ` : ''}
                            {item.category}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                          <span className="font-mono-tabular font-semibold text-slate-800">
                            {item.quantity} {item.unit}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span
                            className={`font-semibold ${
                              item.condition === 'Baik'
                                ? 'text-emerald-700'
                                : item.condition === 'Perlu Perawatan'
                                ? 'text-amber-700'
                                : 'text-rose-700'
                            }`}
                          >
                            {item.condition}
                          </span>
                          <span className="text-slate-300">·</span>
                          {item.isLegacyAsset && item.unitPrice === 0 ? (
                            <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              Aset Lama
                            </span>
                          ) : (
                            <span className="font-mono-tabular font-semibold text-slate-800">
                              {formatRupiah(item.quantity * item.unitPrice)}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
                          <span
                            className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              bucket === 'OVERDUE'
                                ? 'bg-rose-100 text-rose-800'
                                : bucket === 'DUE_SOON'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {bucket === 'OVERDUE'
                              ? 'Overdue'
                              : bucket === 'DUE_SOON'
                              ? 'Due Soon'
                              : 'Aman'}
                          </span>
                          <span className="text-slate-600 break-words">
                            {mStatus.label}
                            {item.nextMaintenanceDate
                              ? ` (${formatDateID(item.nextMaintenanceDate)})`
                              : ''}
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>

                  {!bulkMode && (
                    <div className="flex items-center justify-end border-t border-slate-100 pt-2.5">
                      <RowActionMenu
                        accent="indigo"
                        fullWidth
                        ariaLabel={`Aksi untuk ${item.name}`}
                        items={[
                          {
                            id: 'detail',
                            label: 'Detail Aset',
                            icon: Eye,
                            tone: 'primary',
                            onClick: () => onSelectItem(item),
                          },
                          ...(onRecordMaintenance
                            ? [
                                {
                                  id: 'service',
                                  label: 'Catat Servis / Perawatan',
                                  icon: Wrench,
                                  tone: 'teal' as const,
                                  onClick: () => openQuickMaintenance(item),
                                },
                              ]
                            : []),
                          {
                            id: 'copy',
                            label: 'Salin / Duplikat Aset',
                            icon: Copy,
                            tone: 'indigo',
                            onClick: () => onCopyItem(item),
                          },
                          ...(onPrintMaintenanceCard
                            ? [
                                {
                                  id: 'card',
                                  label: 'Cetak Kartu Servis',
                                  icon: ClipboardList,
                                  tone: 'teal' as const,
                                  onClick: () => onPrintMaintenanceCard(item),
                                },
                              ]
                            : []),
                          {
                            id: 'qr',
                            label: 'Label QR Aset',
                            icon: QrCode,
                            onClick: () => onShowQR(item),
                          },
                        ] satisfies RowActionItem[]}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Structured Table (full content, no clipped columns) */}
          <div className="hidden lg:block overflow-hidden rounded-2xl border border-blue-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full table-auto text-left text-xs xl:text-sm">
                <thead className="border-b border-blue-200/80 dark:border-slate-700 bg-blue-50/80 dark:bg-slate-800/90 text-xs font-semibold text-[#003B73] dark:text-slate-100">
                  <tr>
                    {bulkMode && (
                      <th className="w-10 px-2.5 py-3 text-center">
                        <input
                          ref={headerCheckboxRef}
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          aria-label="Pilih semua aset yang tampil"
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-[#00529B] focus:ring-blue-600 cursor-pointer"
                        />
                      </th>
                    )}
                    {(
                      [
                        { key: 'name', label: 'Aset', align: 'left' },
                        { key: 'code', label: 'Kode', align: 'left' },
                        { key: 'foundationCode', label: 'Kode Yayasan', align: 'left' },
                        { key: 'room', label: 'Lokasi Ruangan', align: 'left' },
                        { key: 'quantity', label: 'Jml', align: 'right' },
                        { key: 'condition', label: 'Kondisi', align: 'left' },
                        { key: 'maintenance', label: 'Jadwal Servis', align: 'left' },
                        { key: 'value', label: 'Total Nilai', align: 'right' },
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
                            className={`inline-flex items-center gap-1 font-semibold hover:text-[#00529B] dark:hover:text-blue-300 transition-colors ${
                              col.align === 'right' ? 'flex-row-reverse' : ''
                            } ${active ? 'text-[#00529B] dark:text-blue-300' : 'text-[#003B73] dark:text-slate-100'}`}
                            title={`Urutkan berdasarkan ${col.label}`}
                          >
                            <span>{col.label}</span>
                            {active ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[#00529B] dark:text-blue-400" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[#00529B] dark:text-blue-400" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 shrink-0 opacity-45" />
                            )}
                          </button>
                        </th>
                      );
                    })}
                    <th className="px-2.5 xl:px-3.5 py-3 text-right text-[#003B73] dark:text-slate-100">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900">
                  {paginatedItems.map((item) => {
                    const room = locationMap.get(item.locationId);
                    const { bucket, status: mStatus } = getMaintenanceFilterBucket(
                      item,
                      reminderDaysBefore
                    );
                    const isSelected = selectedIds.has(item.id);
                    const isRecent = recentItemSet.has(item.id);
                    const photoSrc = resolveAssetPhotoSrc(item);
                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors ${
                          bulkMode && isSelected
                            ? 'bg-blue-50/80 dark:bg-blue-950/60'
                            : isRecent
                            ? 'bg-emerald-50/50 hover:bg-emerald-50/80 dark:bg-emerald-950/35 dark:hover:bg-emerald-950/55'
                            : 'even:bg-slate-50/60 hover:bg-blue-50/40 dark:bg-slate-900 dark:even:bg-slate-800/40 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        {bulkMode && (
                          <td className="px-2.5 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleItemSelection(item.id)}
                              aria-label={`Pilih ${item.name}`}
                              className="h-4 w-4 rounded border-slate-300 text-[#00529B] focus:ring-blue-600 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="px-2.5 xl:px-3.5 py-3 align-top">
                          <button
                            type="button"
                            onClick={() =>
                              bulkMode ? toggleItemSelection(item.id) : onSelectItem(item)
                            }
                            className="flex items-start gap-2.5 text-left min-w-[140px]"
                          >
                            {photoSrc ? (
                              <img
                                src={photoSrc}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="h-9 w-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 mt-0.5"
                              />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/70 text-[#00529B] dark:text-blue-300 shrink-0 mt-0.5">
                                <Package className="h-4 w-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-semibold text-slate-900 dark:text-slate-100 hover:text-[#00529B] dark:hover:text-blue-300 leading-snug break-words">
                                  {item.name}
                                </p>
                                {isRecent && (
                                  <span className="inline-flex items-center rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-100 dark:bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300 shrink-0">
                                    Baru
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                                {item.brandModel || item.category}
                              </p>
                            </div>
                          </button>
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top font-mono-tabular text-xs font-semibold text-[#00529B] dark:text-blue-300 whitespace-nowrap">
                          {item.code}
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top font-mono-tabular text-xs font-medium text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                          {item.foundationCode?.trim() || '-'}
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-slate-700 dark:text-slate-300 min-w-[115px]">
                          <p className="font-medium text-slate-900 dark:text-slate-100 leading-snug break-words">
                            {room?.name ?? 'Tanpa Ruangan'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                            {room ? `${room.category} · ${room.floor}` : '-'}
                          </p>
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-right font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top">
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
                        <td className="px-2.5 xl:px-3.5 py-3 align-top min-w-[130px]">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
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
                            <span className="font-mono-tabular text-[11px] text-slate-700 dark:text-slate-200">
                              {formatDateID(item.nextMaintenanceDate)}
                            </span>
                          </div>
                          <p
                            className={`mt-0.5 text-[11px] font-medium leading-snug break-words ${
                              bucket === 'OVERDUE'
                                ? 'text-rose-700 dark:text-rose-400'
                                : bucket === 'DUE_SOON'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {mStatus.label}
                          </p>
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-right font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                          {item.isLegacyAsset && item.unitPrice === 0 ? (
                            <span className="inline-flex items-center rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/70 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                              Aset Lama
                            </span>
                          ) : (
                            formatRupiah(item.quantity * item.unitPrice)
                          )}
                        </td>
                        <td className="px-2.5 xl:px-3.5 py-3 align-top text-right">
                          <div className="inline-flex justify-end">
                            <RowActionMenu
                              accent="indigo"
                              ariaLabel={`Aksi untuk ${item.name}`}
                              items={[
                                {
                                  id: 'detail',
                                  label: 'Detail Aset',
                                  icon: Eye,
                                  tone: 'primary',
                                  onClick: () => onSelectItem(item),
                                },
                                ...(onRecordMaintenance
                                  ? [
                                      {
                                        id: 'service',
                                        label: 'Catat Servis / Perawatan',
                                        icon: Wrench,
                                        tone: 'teal' as const,
                                        onClick: () => openQuickMaintenance(item),
                                      },
                                    ]
                                  : []),
                                {
                                  id: 'copy',
                                  label: 'Salin / Duplikat Aset',
                                  icon: Copy,
                                  tone: 'indigo',
                                  onClick: () => onCopyItem(item),
                                },
                                ...(onPrintMaintenanceCard
                                  ? [
                                      {
                                        id: 'card',
                                        label: 'Cetak Kartu Servis',
                                        icon: ClipboardList,
                                        tone: 'teal' as const,
                                        onClick: () => onPrintMaintenanceCard(item),
                                      },
                                    ]
                                  : []),
                                {
                                  id: 'qr',
                                  label: 'Label QR Aset',
                                  icon: QrCode,
                                  onClick: () => onShowQR(item),
                                },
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
                  {filteredItems.length}
                </strong>{' '}
                aset
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <label className="inline-flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400">Batas tampilan:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  aria-label="Batas jumlah tampilan aset"
                  className="min-h-[42px] sm:min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
                >
                  <option value={10}>10 data</option>
                  <option value={20}>20 data</option>
                  <option value={50}>50 data</option>
                  <option value={0}>Semua ({filteredItems.length})</option>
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
          aria-label="Aksi Edit dan Hapus Massal"
          className="sticky bottom-[68px] lg:bottom-4 z-30 max-h-[75dvh] overflow-y-auto rounded-2xl border-2 border-[#00529B] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-4 shadow-2xl space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 items-center rounded-lg bg-[#00529B] px-2.5 font-mono-tabular text-xs font-bold text-white">
                {selectedIds.size} aset dipilih
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Ubah lokasi, kategori, merek/tipe, kondisi, harga, jadwal servis, atau hapus aset terpilih sekaligus:
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Batalkan pilihan
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
            <div>
              <label
                htmlFor="bulk-location-select"
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1"
              >
                <MapPin className="h-3.5 w-3.5 text-amber-600" />
                <span>Lokasi Ruangan Baru</span>
              </label>
              <select
                id="bulk-location-select"
                value={bulkLocationId}
                onChange={(e) => setBulkLocationId(e.target.value)}
                disabled={applyingBulk}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
              >
                <option value={UNCHANGED_VALUE}>— Tidak ubah lokasi —</option>
                <option value="">Tanpa Ruangan (Kosongkan Lokasi)</option>
                {sortedLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bulk-category-select"
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1"
              >
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                <span>Kategori Aset Baru</span>
              </label>
              <select
                id="bulk-category-select"
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                disabled={applyingBulk}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
              >
                <option value={UNCHANGED_VALUE}>— Tidak ubah kategori —</option>
                {availableCategories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
                <option value="__CUSTOM__">+ Ketik kategori baru...</option>
              </select>
              {bulkCategory === '__CUSTOM__' && (
                <input
                  type="text"
                  value={bulkCustomCategory}
                  onChange={(e) => setBulkCustomCategory(e.target.value)}
                  disabled={applyingBulk}
                  placeholder="Nama kategori baru"
                  className="mt-1.5 min-h-[38px] w-full rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="bulk-condition-select"
                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1"
              >
                <Wrench className="h-3.5 w-3.5 text-[#00529B]" />
                <span>Status Kondisi Baru</span>
              </label>
              <select
                id="bulk-condition-select"
                value={bulkCondition}
                onChange={(e) => setBulkCondition(e.target.value)}
                disabled={applyingBulk}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
              >
                <option value={UNCHANGED_VALUE}>— Tidak ubah kondisi —</option>
                {CONDITION_OPTIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyBulkBrand}
                  onChange={(e) => setApplyBulkBrand(e.target.checked)}
                  disabled={applyingBulk}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#00529B] focus:ring-blue-600"
                />
                <Tag className="h-3.5 w-3.5 text-[#00529B]" />
                <span>Ubah Merek / Tipe</span>
              </label>
              <input
                type="text"
                value={bulkBrandModel}
                onChange={(e) => {
                  setBulkBrandModel(e.target.value);
                  if (!applyBulkBrand) setApplyBulkBrand(true);
                }}
                disabled={applyingBulk}
                placeholder={applyBulkBrand ? 'Contoh: Daikin / Epson' : 'Centang untuk ubah merek'}
                className={`min-h-[42px] w-full rounded-xl border px-3 text-xs font-semibold focus:border-[#00529B] focus:outline-none ${
                  applyBulkBrand
                    ? 'border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                }`}
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyBulkFoundationCode}
                  onChange={(e) => setApplyBulkFoundationCode(e.target.checked)}
                  disabled={applyingBulk}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                />
                <Tag className="h-3.5 w-3.5 text-indigo-600" />
                <span>Ubah Kode Yayasan</span>
              </label>
              <input
                type="text"
                value={bulkFoundationCode}
                onChange={(e) => {
                  setBulkFoundationCode(e.target.value);
                  if (!applyBulkFoundationCode) setApplyBulkFoundationCode(true);
                }}
                disabled={applyingBulk}
                placeholder={
                  applyBulkFoundationCode
                    ? 'Kosongkan untuk hapus atau isi kode yayasan'
                    : 'Centang untuk ubah kode yayasan'
                }
                className={`min-h-[42px] w-full rounded-xl border px-3 text-xs font-mono-tabular font-semibold focus:border-[#00529B] focus:outline-none ${
                  applyBulkFoundationCode
                    ? 'border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                }`}
              />
            </div>

            {/* Bulk Edit Harga Satuan */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyBulkPrice}
                    onChange={(e) => setApplyBulkPrice(e.target.checked)}
                    disabled={applyingBulk}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#00529B] focus:ring-blue-600"
                  />
                  <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Ubah Harga Satuan (Rp)</span>
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bulkIsLegacy}
                    onChange={(e) => {
                      const nextLegacy = e.target.checked;
                      setBulkIsLegacy(nextLegacy);
                      if (!applyBulkPrice) setApplyBulkPrice(true);
                      if (nextLegacy) setBulkPriceInput('');
                    }}
                    disabled={applyingBulk}
                    className="h-3.5 w-3.5 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Aset Lama (Rp 0)</span>
                </label>
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={bulkIsLegacy ? '0 (Aset Lama)' : bulkPriceInput}
                onChange={(e) => {
                  const parsed = parseNominalInput(e.target.value);
                  setBulkPriceInput(parsed.display);
                  if (!applyBulkPrice) setApplyBulkPrice(true);
                  if (bulkIsLegacy) setBulkIsLegacy(false);
                }}
                disabled={applyingBulk || bulkIsLegacy}
                placeholder={applyBulkPrice ? 'Contoh: 1.500.000' : 'Centang untuk ubah harga'}
                className={`min-h-[42px] w-full rounded-xl border px-3 text-xs font-mono-tabular font-semibold focus:border-[#00529B] focus:outline-none ${
                  applyBulkPrice
                    ? 'border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                }`}
              />
            </div>

            {/* Bulk Edit Jadwal Servis */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyBulkService}
                  onChange={(e) => setApplyBulkService(e.target.checked)}
                  disabled={applyingBulk}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#00529B] focus:ring-blue-600"
                />
                <Calendar className="h-3.5 w-3.5 text-[#00529B]" />
                <span>Ubah Jadwal Servis</span>
              </label>
              <select
                value={bulkIntervalDays}
                onChange={(e) => {
                  const days = Number(e.target.value);
                  setBulkIntervalDays(days);
                  if (!applyBulkService) setApplyBulkService(true);
                  if (days > 0 && bulkLastServiceDate) {
                    setBulkNextServiceDate(addDaysISO(bulkLastServiceDate, days));
                  }
                }}
                disabled={applyingBulk}
                aria-label="Interval jadwal servis massal"
                className={`min-h-[42px] w-full rounded-xl border px-3 text-xs font-semibold focus:border-[#00529B] focus:outline-none ${
                  applyBulkService
                    ? 'border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                }`}
              >
                {BULK_INTERVAL_PRESETS.map((opt) => (
                  <option key={opt.days} value={opt.days}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {applyBulkService && bulkIntervalDays > 0 && (
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <div>
                    <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                      Servis Terakhir
                    </span>
                    <input
                      type="date"
                      value={bulkLastServiceDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBulkLastServiceDate(val);
                        if (val && bulkIntervalDays > 0) {
                          setBulkNextServiceDate(addDaysISO(val, bulkIntervalDays));
                        }
                      }}
                      disabled={applyingBulk}
                      className="min-h-[36px] w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-[11px] font-semibold text-slate-800 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                      Jadwal Berikutnya
                    </span>
                    <input
                      type="date"
                      value={bulkNextServiceDate}
                      onChange={(e) => setBulkNextServiceDate(e.target.value)}
                      disabled={applyingBulk}
                      className="min-h-[36px] w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-[11px] font-semibold text-slate-800 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:pt-5">
              <button
                type="button"
                disabled={applyingBulk}
                onClick={() => onOpenBatchQR(Array.from(selectedIds))}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 dark:!border-blue-800/70 dark:!bg-blue-950/65 px-3 text-xs font-bold text-[#00529B] dark:!text-blue-200 hover:bg-blue-100 dark:hover:!bg-blue-900/65 disabled:opacity-50 whitespace-nowrap"
                title="Cetak stiker barcode (termasuk Kode Yayasan) untuk aset yang dicentang"
              >
                <QrCode className="h-4 w-4 shrink-0" />
                <span>Barcode ({selectedIds.size})</span>
              </button>
              {onPrintBulkMaintenanceCards && (
                <button
                  type="button"
                  disabled={applyingBulk}
                  onClick={() => {
                    const selectedItems = items.filter((it) => selectedIds.has(it.id));
                    void onPrintBulkMaintenanceCards(
                      selectedItems,
                      `Pilihan Tercentang (${selectedItems.length} aset)`
                    );
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 dark:!border-teal-800/70 dark:!bg-teal-950/65 px-3 text-xs font-bold text-teal-800 dark:!text-teal-200 hover:bg-teal-100 dark:hover:!bg-teal-900/65 disabled:opacity-50 whitespace-nowrap"
                >
                  <ClipboardList className="h-4 w-4 text-teal-700 dark:!text-teal-300 shrink-0" />
                  <span>Kartu Servis ({selectedIds.size})</span>
                </button>
              )}
              {onBulkUpdateItems && (
                <button
                  type="button"
                  disabled={!hasBulkChanges || applyingBulk}
                  onClick={handleApplyBulkUpdate}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#00529B] px-3 text-xs font-bold text-white hover:bg-[#003B73] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <Check className="h-4 w-4 shrink-0" />
                  <span>
                    {applyingBulk ? 'Menyimpan...' : `Terapkan (${selectedIds.size})`}
                  </span>
                </button>
              )}
              {canDelete && onBulkDeleteItems && (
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
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Print Service Cards Modal */}
      {bulkCardModalOpen && onPrintBulkMaintenanceCards && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !printingBulkCards && setBulkCardModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Cetak Massal Kartu Servis Aset (PDF)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Gabungkan kartu pemantauan &amp; riwayat servis beberapa aset ke dalam satu file PDF A4 siap cetak.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={printingBulkCards}
                onClick={() => setBulkCardModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tutup modal cetak kartu servis"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Pilih Cakupan Aset:
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setBulkCardScope('filtered')}
                  className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                    bulkCardScope === 'filtered'
                      ? 'border-teal-600 bg-teal-50/75 dark:!border-teal-600 dark:!bg-teal-950/55'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Sesuai Filter &amp; Pencarian Saat Ini
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Mencetak seluruh aset yang lolos filter aktif di halaman ini.
                    </p>
                  </div>
                  <span className="font-mono-tabular rounded-lg bg-teal-100 dark:bg-teal-900/60 px-2.5 py-1 text-xs font-bold text-teal-800 dark:text-teal-200">
                    {filteredItems.length} aset
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setBulkCardScope('room')}
                  className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                    bulkCardScope === 'room'
                      ? 'border-teal-600 bg-teal-50/75 dark:!border-teal-600 dark:!bg-teal-950/55'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Berdasarkan Satu Ruangan Tertentu
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Pilih ruangan untuk mencetak seluruh kartu servis aset di ruangan tersebut.
                    </p>
                  </div>
                  <MapPin className="h-4 w-4 text-teal-600 shrink-0" />
                </button>

                {bulkCardScope === 'room' && (
                  <div className="pl-2">
                    <select
                      value={bulkCardRoomId || sortedLocations[0]?.id || ''}
                      onChange={(e) => setBulkCardRoomId(e.target.value)}
                      aria-label="Pilih ruangan target kartu servis massal"
                      className="min-h-[42px] w-full rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none"
                    >
                      {sortedLocations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.code})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setBulkCardScope('all')}
                  className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                    bulkCardScope === 'all'
                      ? 'border-teal-600 bg-teal-50/75 dark:!border-teal-600 dark:!bg-teal-950/55'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Semua Aset Sekolah
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Mencetak kartu pemantauan &amp; servis untuk seluruh inventaris terdaftar.
                    </p>
                  </div>
                  <span className="font-mono-tabular rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200">
                    {items.length} aset
                  </span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
              Total kartu servis yang akan dicetak:{' '}
              <strong className="font-mono-tabular text-teal-700 dark:text-teal-300">
                {bulkCardTargetItems.length} lembar (A4 Portrait)
              </strong>
              . Tip: Anda juga dapat memakai fitur <strong>Edit Massal</strong> untuk memilih aset secara manual lalu menekan tombol <strong>Kartu Servis</strong>.
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={printingBulkCards}
                onClick={() => setBulkCardModalOpen(false)}
                className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={printingBulkCards || bulkCardTargetItems.length === 0}
                onClick={() => void handleConfirmBulkPrintCards()}
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                <span>
                  {printingBulkCards
                    ? 'Menyiapkan PDF...'
                    : `Cetak ${bulkCardTargetItems.length} Kartu Servis`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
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
              Hapus {selectedIds.size} Aset Terpilih?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Anda akan menghapus <strong>{selectedIds.size} entri aset inventaris</strong> sekaligus beserta riwayat perawatannya. Tindakan ini tidak dapat dibatalkan.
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
                {applyingBulk ? 'Menghapus...' : `Ya, Hapus ${selectedIds.size} Aset`}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Export Excel (Import Format) Modal */}
      {exportExcelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !exportingExcel && setExportExcelModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Ekspor Excel Aset (Format Impor)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    File Excel menyertakan sheet <strong>Referensi_Input</strong> dan dropdown validasi sehingga dapat langsung diedit maupun diimpor ulang.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => setExportExcelModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tutup modal ekspor Excel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  1. Sumber Data Aset
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setExportExcelSource('all')}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                      exportExcelSource === 'all'
                        ? 'border-emerald-600 bg-emerald-50/75 dark:border-emerald-600 dark:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Semua Aset
                    </span>
                    <span className="font-mono-tabular rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      {items.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportExcelSource('filtered')}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                      exportExcelSource === 'filtered'
                        ? 'border-emerald-600 bg-emerald-50/75 dark:border-emerald-600 dark:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Sesuai Filter Tabel
                    </span>
                    <span className="font-mono-tabular rounded-lg bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                      {filteredItems.length}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  2. Susunan Sheet Excel (Sesuai Format Import)
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setExportExcelLayout('all-rooms')}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                      exportExcelLayout === 'all-rooms'
                        ? 'border-emerald-600 bg-emerald-50/75 dark:border-emerald-600 dark:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Per Ruangan (1 Sheet per Ruangan)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Otomatis membuat sheet terpisah untuk setiap ruangan yang berisi aset.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExportExcelLayout('selected-rooms')}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                      exportExcelLayout === 'selected-rooms'
                        ? 'border-emerald-600 bg-emerald-50/75 dark:border-emerald-600 dark:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        Pilih Ruangan Tertentu (1 atau Beberapa Sheet)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Ekspor aset hanya dari ruangan yang dicentang di bawah ini.
                      </p>
                    </div>
                    <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
                  </button>

                  {exportExcelLayout === 'selected-rooms' && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-slate-800/70 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Terpilih: {exportExcelSelectedRoomIds.length} dari {sortedLocations.length} ruangan
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExportExcelSelectedRoomIds(sortedLocations.map((l) => l.id))
                            }
                            className="font-bold text-[#00529B] hover:underline"
                          >
                            Pilih Semua
                          </button>
                          <button
                            type="button"
                            onClick={() => setExportExcelSelectedRoomIds([])}
                            className="font-semibold text-slate-500 hover:underline"
                          >
                            Kosongkan
                          </button>
                        </div>
                      </div>
                      <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                        {sortedLocations.map((loc) => {
                          const checked = exportExcelSelectedRoomIds.includes(loc.id);
                          return (
                            <label
                              key={loc.id}
                              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] cursor-pointer transition-colors ${
                                checked
                                  ? 'border-emerald-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold'
                                  : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setExportExcelSelectedRoomIds((prev) =>
                                    prev.includes(loc.id)
                                      ? prev.filter((id) => id !== loc.id)
                                      : [...prev, loc.id]
                                  )
                                }
                                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="truncate">
                                {loc.name} ({loc.code})
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setExportExcelLayout('single-combined')}
                    className={`flex items-center justify-between rounded-xl border p-3 text-left transition-colors ${
                      exportExcelLayout === 'single-combined'
                        ? 'border-emerald-600 bg-emerald-50/75 dark:border-emerald-600 dark:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        1 Sheet Gabungan (Import_Aset + Kolom Dropdown Ruangan)
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Seluruh aset dalam 1 tabel lengkap dengan kolom Ruangan ber-dropdown.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
              Total aset yang akan diekspor:{' '}
              <strong className="font-mono-tabular text-emerald-700 dark:text-emerald-300">
                {exportExcelTargetItems.length} entri aset
              </strong>
              . Format kolom identik dengan template di <strong>Tambah Aset → Import Excel</strong>.
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => setExportExcelModalOpen(false)}
                className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  exportingExcel ||
                  exportExcelTargetItems.length === 0 ||
                  (exportExcelLayout === 'selected-rooms' &&
                    exportExcelSelectedRoomIds.length === 0)
                }
                onClick={() => void handleConfirmExportExcel()}
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>
                  {exportingExcel
                    ? 'Menyiapkan Excel...'
                    : `Unduh Excel (${exportExcelTargetItems.length} Aset)`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Asset Maintenance Modal (Direct Input without opening Detail Aset) */}
      {onRecordMaintenance && (
        <QuickMaintenanceModal
          isOpen={quickMaintOpen}
          items={items}
          locations={locations}
          reminderDaysBefore={reminderDaysBefore}
          initialItem={quickMaintTarget}
          defaultTechnician={currentUserName}
          onClose={() => {
            setQuickMaintOpen(false);
            setQuickMaintTarget(null);
          }}
          onSave={onRecordMaintenance}
        />
      )}
    </div>
  );
};

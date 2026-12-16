import React, { useMemo } from 'react';
import { ArrowRight, Package, QrCode, Search, X } from 'lucide-react';
import { InventoryItem, LocationRoom, TabView } from '../types/inventory';
import { resolveAssetPhotoSrc } from '../lib/googleSheetsSimple';

export type SearchFilterField = 'all' | 'name' | 'code' | 'room';

interface GlobalSearchBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  searchField: SearchFilterField;
  onSearchFieldChange: (field: SearchFilterField) => void;
  items: InventoryItem[];
  locations: LocationRoom[];
  activeTab: TabView;
  onJumpToInventory: () => void;
  onSelectItem: (item: InventoryItem) => void;
  onOpenQRScanner?: () => void;
}

export function matchesInventorySearch(
  item: InventoryItem,
  room: LocationRoom | undefined,
  query: string,
  field: SearchFilterField
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const nameMatch =
    item.name.toLowerCase().includes(q) ||
    item.brandModel.toLowerCase().includes(q);
  const codeMatch =
    item.code.toLowerCase().includes(q) ||
    (item.foundationCode ?? '').toLowerCase().includes(q);
  const roomMatch =
    (room?.name ?? '').toLowerCase().includes(q) ||
    (room?.code ?? '').toLowerCase().includes(q);

  if (field === 'name') return nameMatch;
  if (field === 'code') return codeMatch;
  if (field === 'room') return roomMatch;
  return nameMatch || codeMatch || roomMatch;
}

export const GlobalSearchBar: React.FC<GlobalSearchBarProps> = ({
  query,
  onQueryChange,
  searchField,
  onSearchFieldChange,
  items,
  locations,
  activeTab,
  onJumpToInventory,
  onSelectItem,
  onOpenQRScanner,
}) => {
  const locationMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );

  const trimmed = query.trim();

  const matches = useMemo(() => {
    if (!trimmed) return [];
    return items.filter((item) =>
      matchesInventorySearch(item, locationMap.get(item.locationId), trimmed, searchField)
    );
  }, [trimmed, items, locationMap, searchField]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && trimmed && activeTab !== 'items') {
      e.preventDefault();
      onJumpToInventory();
    }
  };

  const fieldOptions: { id: SearchFilterField; label: string }[] = [
    { id: 'all', label: 'Semua' },
    { id: 'name', label: 'Nama Aset' },
    { id: 'code', label: 'Kode Aset / Yayasan' },
    { id: 'room', label: 'Nama Ruangan' },
  ];

  const placeholderText =
    searchField === 'name'
      ? 'Cari berdasarkan nama aset...'
      : searchField === 'code'
      ? 'Cari berdasarkan kode aset atau kode yayasan...'
      : searchField === 'room'
      ? 'Cari berdasarkan nama ruangan (mis. Lab Komputer)...'
      : 'Cari nama aset, kode aset, kode yayasan, atau nama ruangan...';

  return (
    <section
      aria-label="Pencarian aset global"
      className="relative no-print"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 space-y-2.5">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#00529B]" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholderText}
            aria-label="Input pencarian aset global"
            className={`min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 ${
              onOpenQRScanner
                ? query
                  ? 'pr-36 sm:pr-52'
                  : 'pr-14 sm:pr-32'
                : query
                ? 'pr-24'
                : 'pr-4'
            } text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#00529B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20`}
          />

          <div className="absolute right-2 flex items-center gap-1">
            {trimmed && (
              <span className="font-mono-tabular text-xs font-semibold text-[#00529B] px-1.5 whitespace-nowrap">
                {matches.length} hasil
              </span>
            )}
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                aria-label="Bersihkan pencarian"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {onOpenQRScanner && (
              <button
                type="button"
                onClick={onOpenQRScanner}
                className="flex h-9 items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-2.5 text-xs font-semibold text-[#00529B] hover:bg-blue-100"
                title="Pindai QR Aset/Ruangan"
                aria-label="Pindai QR Aset atau Ruangan"
              >
                <QrCode className="h-4 w-4" />
                <span className="hidden sm:inline">Pindai QR</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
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
                  onClick={() => onSearchFieldChange(opt.id)}
                  className={`min-h-[38px] sm:min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#00529B] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[#00529B]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {trimmed && activeTab !== 'items' && (
            <button
              type="button"
              onClick={onJumpToInventory}
              className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#00529B] hover:text-[#003B73] whitespace-nowrap"
            >
              <span>Filter di Daftar Aset</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Global Results Dropdown when outside InventoryView */}
      {trimmed && activeTab !== 'items' && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <span className="text-xs font-semibold text-slate-600">
              Hasil pencarian global ({matches.length} aset)
            </span>
            <button
              type="button"
              onClick={onJumpToInventory}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#00529B] hover:text-[#003B73] whitespace-nowrap"
            >
              <span>Buka di Daftar Aset</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {matches.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-slate-500">
              Tidak ada aset yang cocok dengan &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {matches.slice(0, 6).map((item) => {
                const room = locationMap.get(item.locationId);
                const photoSrc = resolveAssetPhotoSrc(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {photoSrc ? (
                        <img
                          src={photoSrc}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-lg object-cover border border-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#00529B] shrink-0">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          <span className="font-mono-tabular font-semibold text-[#00529B]">
                            {item.code}
                          </span>
                          {item.foundationCode && (
                            <>
                              {' · '}
                              <span className="font-mono-tabular font-semibold text-indigo-700">
                                YYS: {item.foundationCode}
                              </span>
                            </>
                          )}
                          {' · '}
                          <span>{room?.name ?? 'Tanpa Ruangan'}</span>
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-700 shrink-0">
                      {item.quantity} {item.unit}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

import React from 'react';
import { AlertTriangle, Bell, CheckCircle2, Clock, Wrench, X } from 'lucide-react';
import { InventoryItem, LocationRoom } from '../types/inventory';
import { formatDateID, getMaintenanceStatus } from '../lib/utils';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
  locations: LocationRoom[];
  reminderDaysBefore: number;
  onSelectItem: (item: InventoryItem) => void;
  onQuickCompleteMaintenance: (item: InventoryItem) => Promise<void>;
  canQuickComplete?: boolean;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  items,
  locations,
  reminderDaysBefore,
  onSelectItem,
  onQuickCompleteMaintenance,
  canQuickComplete = true,
}) => {
  if (!isOpen) return null;

  const locationMap = new Map(locations.map((l) => [l.id, l]));

  const alertItems = items
    .map((item) => ({
      item,
      status: getMaintenanceStatus(item, reminderDaysBefore),
    }))
    .filter((entry) => entry.status.urgency === 'overdue' || entry.status.urgency === 'due-soon')
    .sort((a, b) => {
      const da = a.status.daysRemaining ?? 9999;
      const db = b.status.daysRemaining ?? 9999;
      return da - db;
    });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#00529B]" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Notifikasi Perawatan Rutin
              </h2>
              <p className="text-xs text-slate-500">
                {alertItems.length > 0
                  ? `${alertItems.length} aset perlu perawatan atau mendekati jadwal servis`
                  : 'Semua jadwal perawatan aset dalam kondisi aman'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Tutup panel notifikasi"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-4 space-y-3">
          {alertItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-600" />
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Tidak ada jadwal perawatan mendesak
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Pengingat akan otomatis muncul di sini saat jadwal perawatan aset memasuki {reminderDaysBefore} hari sebelum jatuh tempo.
              </p>
            </div>
          ) : (
            alertItems.map(({ item, status }) => {
              const room = locationMap.get(item.locationId);
              const isOverdue = status.urgency === 'overdue';
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectItem(item);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-2 text-xs">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>{status.label}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{status.label}</span>
                          </span>
                        )}
                        <span className="text-slate-300">·</span>
                        <span className="font-mono-tabular text-slate-500">{item.code}</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {room ? room.name : 'Tanpa Ruangan'} · Jadwal: {formatDateID(item.nextMaintenanceDate)}
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectItem(item);
                      }}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Lihat Detail
                    </button>
                    {canQuickComplete && (
                      <button
                        type="button"
                        onClick={() => onQuickCompleteMaintenance(item)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#00529B] px-3.5 text-xs font-semibold text-white hover:bg-[#003B73] transition-colors"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        <span>Tandai Selesai Servis</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

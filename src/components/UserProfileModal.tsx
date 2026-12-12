import React, { useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Edit3,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { AppSettings, UserProfile } from '../types/inventory';
import { ROLE_META } from '../lib/roles';
import {
  normalizePhonePreserveLeadingZero,
  normalizeWhatsAppInternational,
} from '../lib/utils';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  settings: AppSettings;
  onOpenChangePassword: () => void;
  onUpdateOwnProfile?: (updates: {
    displayName: string;
    email: string;
    phoneNumber?: string;
  }) => Promise<void>;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  settings,
  onOpenChangePassword,
  onUpdateOwnProfile,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [email, setEmail] = useState(userProfile.email);
  const [phoneNumber, setPhoneNumber] = useState(
    userProfile.phoneNumber || userProfile.whatsappNumber || ''
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setEditingProfile(false);
      setDisplayName(userProfile.displayName);
      setEmail(userProfile.email);
      setPhoneNumber(userProfile.phoneNumber || userProfile.whatsappNumber || '');
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [
    isOpen,
    userProfile.displayName,
    userProfile.email,
    userProfile.phoneNumber,
    userProfile.whatsappNumber,
  ]);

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

  if (!isOpen) return null;

  const roleMeta = ROLE_META[userProfile.role];
  const initial = (userProfile.displayName || userProfile.email || 'U')
    .trim()
    .slice(0, 1)
    .toUpperCase();

  const statusLabel =
    userProfile.status === 'active'
      ? 'Aktif'
      : userProfile.status === 'pending'
      ? 'Menunggu Persetujuan'
      : 'Nonaktif';

  const statusClass =
    userProfile.status === 'active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
      : userProfile.status === 'pending'
      ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
      : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';

  const formattedCreatedAt = (() => {
    try {
      return new Date(userProfile.createdAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '-';
    }
  })();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateOwnProfile) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const nextName = displayName.trim();
    const nextEmail = email.trim().toLowerCase();
    if (!nextName) {
      setErrorMsg('Nama tampilan tidak boleh kosong.');
      return;
    }
    if (!nextEmail || !nextEmail.includes('@')) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }

    setSaving(true);
    try {
      await onUpdateOwnProfile({
        displayName: nextName,
        email: nextEmail,
        phoneNumber: normalizePhonePreserveLeadingZero(phoneNumber),
      });
      setEditingProfile(false);
      setSuccessMsg('Profil akun Anda berhasil diperbarui.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />

        {/* Header Banner */}
        <div className="bg-gradient-to-br from-[#00529B] via-[#003B73] to-sky-700 px-6 py-5 text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 border border-white/30 text-xl font-extrabold text-white shadow-xs">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-100">
                Profil Pengguna
              </p>
              <h2 className="text-lg font-bold leading-tight truncate">
                {userProfile.displayName}
              </h2>
              <p className="text-xs text-blue-50/90 truncate">{userProfile.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
            aria-label="Tutup profil pengguna"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body Details */}
        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${roleMeta.badgeClass}`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{roleMeta.label}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${statusClass}`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Status: {statusLabel}</span>
              </span>
            </div>

            {onUpdateOwnProfile && !editingProfile && (
              <button
                type="button"
                onClick={() => {
                  setDisplayName(userProfile.displayName);
                  setEmail(userProfile.email);
                  setPhoneNumber(userProfile.phoneNumber || userProfile.whatsappNumber || '');
                  setEditingProfile(true);
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 text-xs font-semibold text-[#003B73] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60"
              >
                <Edit3 className="h-3 w-3" />
                <span>Edit Profil</span>
              </button>
            )}
          </div>

          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="space-y-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/30 p-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Alamat Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Contoh: 08123456789 atau 628123456789"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-mono-tabular text-slate-900 dark:text-slate-100 focus:border-[#00529B] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setEditingProfile(false)}
                  className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#00529B] px-4 text-xs font-bold text-white hover:bg-[#003B73] disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Profil'}</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p className="font-bold text-slate-800 dark:text-slate-100 mb-1">
                  Hak Akses Peran ({roleMeta.label})
                </p>
                <p>{roleMeta.description}</p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40 px-3.5 py-2.5">
                  <Mail className="h-4 w-4 text-[#00529B] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Alamat Email</p>
                    <p className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {userProfile.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40 px-3.5 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <Phone className="h-4 w-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Nomor WhatsApp</p>
                      <p className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {userProfile.phoneNumber || userProfile.whatsappNumber || '-'}
                      </p>
                    </div>
                  </div>
                  {(userProfile.phoneNumber || userProfile.whatsappNumber) && (
                    <a
                      href={`https://wa.me/${normalizeWhatsAppInternational(
                        userProfile.phoneNumber || userProfile.whatsappNumber || ''
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900"
                    >
                      Buka Chat
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40 px-3.5 py-2.5">
                  <Building2 className="h-4 w-4 text-[#00529B] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Unit Sekolah</p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {settings.schoolName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-800/40 px-3.5 py-2.5">
                  <Calendar className="h-4 w-4 text-amber-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Terdaftar Sejak</p>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {formattedCreatedAt}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenChangePassword();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 px-4 text-xs font-semibold text-[#00529B] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Ubah / Reset Password</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl bg-[#00529B] px-5 text-xs font-semibold text-white hover:bg-[#003B73]"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  MessageSquare,
  RefreshCw,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AssignedRole,
  StoredUserRecord,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types/inventory';
import { ASSIGNABLE_ROLES, ROLE_META } from '../lib/roles';
import {
  normalizePhonePreserveLeadingZero,
  normalizeWhatsAppInternational,
} from '../lib/utils';

interface UserManagementViewProps {
  currentUser: UserProfile;
  users: StoredUserRecord[];
  spreadsheetId: string | null;
  appsScriptUrl?: string | null;
  canManageUsers?: boolean;
  canResetOtherUsersPassword?: boolean;
  onCreateUser: (payload: {
    displayName: string;
    email: string;
    password: string;
    role: AssignedRole;
    phoneNumber?: string;
  }) => Promise<{ syncedToSheet: boolean; syncError?: string } | void>;
  onUpdateUser: (
    uid: string,
    updates: {
      displayName?: string;
      email?: string;
      phoneNumber?: string;
      role: UserRole;
      status: UserStatus;
    }
  ) => Promise<{ syncedToSheet: boolean; syncError?: string } | void>;
  onResetUserPassword: (
    uid: string,
    newPassword: string
  ) => Promise<{ syncedToSheet: boolean; syncError?: string } | void>;
  onDeleteUser: (uid: string) => Promise<void>;
  onSyncUsersToSheet?: () => Promise<{ userCount: number } | void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  currentUser,
  users,
  spreadsheetId,
  appsScriptUrl,
  canManageUsers = true,
  canResetOtherUsersPassword = true,
  onCreateUser,
  onUpdateUser,
  onResetUserPassword,
  onDeleteUser,
  onSyncUsersToSheet,
  onNotify,
}) => {
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteRole, setInviteRole] = useState<AssignedRole>('petugas_sarpras');
  const [invitePassword, setInvitePassword] = useState('');
  const [inviteConfirmPassword, setInviteConfirmPassword] = useState('');
  const [showInvitePass, setShowInvitePass] = useState(false);
  const [showInviteConfirmPass, setShowInviteConfirmPass] = useState(false);

  const [busy, setBusy] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit Account modal state
  const [editTargetUser, setEditTargetUser] =
    useState<StoredUserRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('petugas_sarpras');
  const [editStatus, setEditStatus] = useState<UserStatus>('active');
  const [editBusy, setEditBusy] = useState(false);

  // Direct password reset modal state
  const [resetTargetUser, setResetTargetUser] =
    useState<StoredUserRecord | null>(null);
  const [newDirectPassword, setNewDirectPassword] = useState('');
  const [confirmDirectPassword, setConfirmDirectPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showResetConfirmPass, setShowResetConfirmPass] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  // Delete confirmation modal state
  const [deleteTargetUser, setDeleteTargetUser] =
    useState<StoredUserRecord | null>(null);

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

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);

    const email = inviteEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      const msg = 'Masukkan alamat email yang valid.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }
    if (invitePassword.length < 6) {
      const msg = 'Kata sandi awal wajib minimal 6 karakter.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }
    if (invitePassword !== inviteConfirmPassword) {
      const msg = 'Konfirmasi kata sandi tidak cocok. Periksa kembali penulisan kata sandi.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }
    if (users.some((u) => u.email.trim().toLowerCase() === email)) {
      const msg = `Email ${email} sudah terdaftar di daftar pengguna.`;
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }

    setBusy(true);
    try {
      const syncRes = await onCreateUser({
        email,
        displayName: inviteName.trim() || email.split('@')[0],
        password: invitePassword,
        role: inviteRole,
        phoneNumber: normalizePhonePreserveLeadingZero(invitePhone),
      });
      setInviteName('');
      setInviteEmail('');
      setInvitePhone('');
      setInvitePassword('');
      setInviteConfirmPassword('');
      setShowInvitePass(false);
      setShowInviteConfirmPass(false);

      if (syncRes && syncRes.syncError) {
        const warnMsg = `Akun ${email} tersimpan di aplikasi, tetapi GAGAL masuk ke tab Pengguna Google Sheets: ${syncRes.syncError}`;
        setErrorMsg(warnMsg);
        onNotify(warnMsg, 'error');
      } else {
        const msg = `Akun ${email} (${ROLE_META[inviteRole].label}) berhasil ditambahkan${
          syncRes?.syncedToSheet ? ' dan tersimpan ke tab Pengguna Google Sheets' : ''
        }.`;
        setFeedback(msg);
        onNotify(msg, 'success');
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menambahkan pengguna.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenEditUser = (u: StoredUserRecord) => {
    setEditTargetUser(u);
    setEditName(u.displayName);
    setEditEmail(u.email);
    setEditPhone(u.phoneNumber || u.whatsappNumber || '');
    setEditRole(u.role);
    setEditStatus(u.status);
  };

  const handleSubmitEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTargetUser) return;
    setErrorMsg(null);
    setFeedback(null);

    const trimmedName = editName.trim();
    const cleanedEmail = editEmail.trim().toLowerCase();
    if (!trimmedName) {
      const msg = 'Nama lengkap pengguna tidak boleh kosong.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }
    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      const msg = 'Masukkan alamat email yang valid.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }
    if (
      users.some(
        (u) => u.uid !== editTargetUser.uid && u.email.trim().toLowerCase() === cleanedEmail
      )
    ) {
      const msg = `Email ${cleanedEmail} sudah digunakan oleh akun lain.`;
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }

    setEditBusy(true);
    try {
      const syncRes = await onUpdateUser(editTargetUser.uid, {
        displayName: trimmedName,
        email: cleanedEmail,
        phoneNumber: normalizePhonePreserveLeadingZero(editPhone),
        role: editRole,
        status: editStatus,
      });
      setEditTargetUser(null);
      if (syncRes && syncRes.syncError) {
        const warnMsg = `Data akun ${trimmedName} diperbarui di aplikasi, tetapi GAGAL terkirim ke tab Pengguna Google Sheets: ${syncRes.syncError}`;
        setErrorMsg(warnMsg);
        onNotify(warnMsg, 'error');
      } else {
        const msg = `Data akun ${trimmedName} (${cleanedEmail}) berhasil diperbarui${
          syncRes?.syncedToSheet ? ' dan disinkronkan ke Google Sheets' : ''
        }.`;
        setFeedback(msg);
        onNotify(msg, 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui data akun.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setEditBusy(false);
    }
  };

  const handleUpdateUser = async (
    user: StoredUserRecord,
    nextRole: UserRole,
    nextStatus: UserStatus
  ) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      const syncRes = await onUpdateUser(user.uid, {
        role: nextRole,
        status: nextStatus,
      });
      if (syncRes && syncRes.syncError) {
        const warnMsg = `Peran ${user.displayName} diperbarui di aplikasi, tetapi GAGAL terkirim ke tab Pengguna Google Sheets: ${syncRes.syncError}`;
        setErrorMsg(warnMsg);
        onNotify(warnMsg, 'error');
      } else {
        const msg = `Peran ${user.displayName} diperbarui menjadi ${
          ROLE_META[nextRole].label
        } (${
          nextStatus === 'active'
            ? 'Aktif'
            : nextStatus === 'pending'
            ? 'Menunggu'
            : 'Nonaktif'
        })${syncRes?.syncedToSheet ? ' dan tersinkron ke Sheets' : ''}.`;
        setFeedback(msg);
        onNotify(msg, 'success');
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memperbarui role pengguna.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    }
  };

  const handleDirectResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    setErrorMsg(null);
    setFeedback(null);

    if (newDirectPassword.length < 6) {
      const msg = 'Password baru minimal 6 karakter.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }
    if (newDirectPassword !== confirmDirectPassword) {
      const msg = 'Konfirmasi password baru tidak cocok.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
      return;
    }

    setResetBusy(true);
    try {
      const targetUser = resetTargetUser;
      const syncRes = await onResetUserPassword(
        targetUser.uid,
        newDirectPassword
      );
      setResetTargetUser(null);
      setNewDirectPassword('');
      setConfirmDirectPassword('');
      if (syncRes && syncRes.syncError) {
        const warnMsg = `Password ${targetUser.displayName} berhasil direset di aplikasi, tetapi GAGAL terkirim ke tab Pengguna Google Sheets: ${syncRes.syncError}`;
        setErrorMsg(warnMsg);
        onNotify(warnMsg, 'error');
      } else {
        const msg = `Password untuk ${targetUser.displayName} (${targetUser.email}) berhasil direset${
          syncRes?.syncedToSheet ? ' dan disimpan ke Google Sheets' : ''
        }.`;
        setFeedback(msg);
        onNotify(msg, 'success');
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal mereset password pengguna.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setResetBusy(false);
    }
  };

  const [deleteBusy, setDeleteBusy] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deleteTargetUser || deleteBusy) return;
    const target = deleteTargetUser;
    setDeleteBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await onDeleteUser(target.uid);
      setDeleteTargetUser(null);
      const msg = `Akun ${target.displayName} (${target.email}) berhasil dihapus.`;
      setFeedback(msg);
      onNotify(msg, 'success');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menghapus pengguna.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleManualSyncUsers = async () => {
    if (!onSyncUsersToSheet) return;
    setErrorMsg(null);
    setFeedback(null);
    setSyncingSheet(true);
    try {
      const res = await onSyncUsersToSheet();
      const count = res?.userCount ?? users.length;
      const msg = `Daftar ${count} akun pengguna berhasil dikirim ke tab Pengguna di Google Spreadsheet.`;
      setFeedback(msg);
      onNotify(msg, 'success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mengirim data pengguna ke Spreadsheet.';
      setErrorMsg(msg);
      onNotify(msg, 'error');
    } finally {
      setSyncingSheet(false);
    }
  };

  return (
    <div className="space-y-5 w-full">
      {/* Header & Spreadsheet / AppSheet Overview */}
      <section className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50/75 via-white to-blue-50/40 p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Manajemen Pengguna (Spreadsheet / AppSheet)
              </h1>
              <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                Kelola akun guru/petugas sekolah langsung di aplikasi atau melalui Google Spreadsheet / AppSheet pada tab <strong>Pengguna</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>
                {spreadsheetId || appsScriptUrl
                  ? 'Spreadsheet / AppSheet Siap'
                  : 'Mode Lokal (Belum Linked)'}
              </span>
            </span>

            {onSyncUsersToSheet && (spreadsheetId || appsScriptUrl) && (
              <button
                type="button"
                disabled={syncingSheet}
                onClick={handleManualSyncUsers}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#00529B] px-3.5 text-xs font-bold text-white hover:bg-[#003B73] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
                <span>{syncingSheet ? 'Mengirim...' : 'Kirim Pengguna ke Sheets'}</span>
              </button>
            )}
          </div>
        </div>

        {/* AppSheet Column Mapping Strip */}
        <div className="rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-[11px] text-slate-600">
          <span className="font-bold text-slate-800">Struktur Kolom Tab &ldquo;Pengguna&rdquo; (Google Sheets / AppSheet): </span>
          <span className="font-mono-tabular text-[#00529B]">
            UID | Email | Nama Lengkap | Nomor WhatsApp | Role | Status | Password_Hash | Dibuat | Diperbarui
          </span>
        </div>

        {/* Role Matrix Legend */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          {ASSIGNABLE_ROLES.map((r) => {
            const meta = ROLE_META[r];
            return (
              <div
                key={r}
                className="rounded-xl border border-slate-200 bg-white p-3 space-y-1"
              >
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
                <p className="text-[11px] text-slate-600 leading-snug">
                  {meta.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedback && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Add User Form (Admin Only) */}
      {canManageUsers ? (
        <form
          onSubmit={handleCreateUser}
          className="rounded-2xl border border-blue-200 bg-white p-5 space-y-4"
        >
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00529B] text-white">
            <UserPlus className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Tambah Pengguna Baru (Tersimpan ke Spreadsheet)
            </h2>
            <p className="text-[11px] text-slate-500">
              Kata sandi otomatis di-hash aman sebelum disimpan dan disinkronkan ke tab Pengguna.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Contoh: Sr. Maria / Pak Budi"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:text-sm text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Pengguna *
            </label>
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="petugas@sekolah.sch.id"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:text-sm text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor WhatsApp
            </label>
            <input
              type="tel"
              value={invitePhone}
              onChange={(e) => setInvitePhone(e.target.value)}
              placeholder="081234567890"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:text-sm text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tetapkan Role *
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as AssignedRole)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:text-sm font-semibold text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
            >
              {ASSIGNABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Sandi Awal (min. 6) *
            </label>
            <div className="relative">
              <input
                type={showInvitePass ? 'text' : 'password'}
                required
                minLength={6}
                value={invitePassword}
                onChange={(e) => setInvitePassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-10 text-xs sm:text-sm text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowInvitePass((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Tampilkan atau sembunyikan kata sandi awal"
              >
                {showInvitePass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ulangi Kata Sandi *
            </label>
            <div className="relative">
              <input
                type={showInviteConfirmPass ? 'text' : 'password'}
                required
                minLength={6}
                value={inviteConfirmPassword}
                onChange={(e) => setInviteConfirmPassword(e.target.value)}
                placeholder="Ketik ulang kata sandi"
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-10 text-xs sm:text-sm text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowInviteConfirmPass((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Tampilkan atau sembunyikan ulangi kata sandi"
              >
                {showInviteConfirmPass ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {(invitePassword.length > 0 || inviteConfirmPassword.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] font-semibold">
            <span
              className={
                invitePassword.length >= 6 ? 'text-emerald-700' : 'text-amber-700'
              }
            >
              {invitePassword.length >= 6 ? '✓ Minimal 6 karakter' : '○ Minimal 6 karakter'}
            </span>
            {inviteConfirmPassword.length > 0 && (
              <span
                className={
                  invitePassword === inviteConfirmPassword
                    ? 'text-emerald-700'
                    : 'text-rose-600'
                }
              >
                {invitePassword === inviteConfirmPassword
                  ? '✓ Penulisan password cocok'
                  : '✗ Penulisan password tidak cocok'}
              </span>
            )}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#00529B] px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#003B73] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            <span>{busy ? 'Menyimpan...' : 'Tambah & Simpan Pengguna'}</span>
          </button>
        </div>
      </form>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <strong>Akses Wakil Kepala Sekolah (WKS):</strong> Anda dapat melihat daftar akun dan membantu <strong>mereset password pengguna lain</strong>. Penambahan, perubahan role, atau penghapusan akun hanya dapat dilakukan oleh <strong>Admin</strong>.
        </div>
      )}

      {/* Registered Users List */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#00529B]" />
            <h2 className="text-sm font-bold text-slate-900">
              Daftar Akun Terdaftar ({users.length})
            </h2>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {users.map((u) => {
            const isSelf = u.uid === currentUser.uid;
            const meta = ROLE_META[u.role];
            return (
              <div
                key={u.uid}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {u.displayName}
                    </p>
                    {isSelf && (
                      <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#003B73]">
                        Akun Anda
                      </span>
                    )}
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        u.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : u.status === 'pending'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {u.status === 'active'
                        ? 'Aktif'
                        : u.status === 'pending'
                        ? 'Menunggu Persetujuan'
                        : 'Nonaktif'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tabular text-slate-500">
                    <span>{u.email}</span>
                    {(u.phoneNumber || u.whatsappNumber) && (
                      <a
                        href={`https://wa.me/${normalizeWhatsAppInternational(
                          u.phoneNumber || u.whatsappNumber || ''
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2 py-0.5 font-bold transition-colors"
                        title="Buka Chat WhatsApp"
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>WA: {u.phoneNumber || u.whatsappNumber}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
                  {canManageUsers && (
                    <>
                      <select
                        aria-label={`Ubah role untuk ${u.displayName}`}
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) =>
                          void handleUpdateUser(
                            u,
                            e.target.value as UserRole,
                            e.target.value === 'pending' ? 'pending' : 'active'
                          )
                        }
                        className="min-h-[38px] max-w-full flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 disabled:opacity-60"
                      >
                        <option value="pending">Menunggu Persetujuan</option>
                        {ASSIGNABLE_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`Ubah status untuk ${u.displayName}`}
                        disabled={isSelf}
                        value={u.status}
                        onChange={(e) =>
                          void handleUpdateUser(
                            u,
                            u.role,
                            e.target.value as UserStatus
                          )
                        }
                        className="min-h-[38px] max-w-full flex-1 sm:flex-initial rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 disabled:opacity-60"
                      >
                        <option value="active">Aktif</option>
                        <option value="pending">Pending</option>
                        <option value="suspended">Nonaktif</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleOpenEditUser(u)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-[#003B73] hover:bg-blue-100"
                        title="Edit nama, email, atau role akun"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    </>
                  )}

                  {(canResetOtherUsersPassword || isSelf) && (
                    <button
                      type="button"
                      onClick={() => {
                        setResetTargetUser(u);
                        setNewDirectPassword('');
                        setConfirmDirectPassword('');
                        setShowPass(false);
                        setShowResetConfirmPass(false);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      title={
                        isSelf
                          ? 'Reset password akun Anda sendiri'
                          : 'Reset password langsung di Spreadsheet / AppSheet (Khusus Admin & WKS)'
                      }
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Reset Pass</span>
                    </button>
                  )}

                  {canManageUsers && !isSelf && (
                    <button
                      type="button"
                      onClick={() => setDeleteTargetUser(u)}
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Hapus profil pengguna"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Direct Reset Password Modal */}
      {resetTargetUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !resetBusy && setResetTargetUser(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden max-h-[92dvh] overflow-y-auto pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 sm:hidden">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 bg-amber-50 dark:bg-slate-800/70 px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Reset Password Pengguna
                  </h3>
                  <p className="text-[11px] text-amber-900 truncate">
                    {resetTargetUser.displayName} ({resetTargetUser.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={resetBusy}
                onClick={() => setResetTargetUser(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleDirectResetSubmit} className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Masukkan kata sandi baru untuk pengguna ini. Perubahan akan langsung tersimpan di database lokal dan dikirim ke tab <strong>Pengguna</strong> di Google Spreadsheet / AppSheet.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi Baru (min. 6 karakter) *
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newDirectPassword}
                    onChange={(e) => setNewDirectPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-10 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konfirmasi Kata Sandi Baru *
                </label>
                <div className="relative">
                  <input
                    type={showResetConfirmPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmDirectPassword}
                    onChange={(e) => setConfirmDirectPassword(e.target.value)}
                    placeholder="Ketik ulang kata sandi baru"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-10 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetConfirmPass((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi baru"
                  >
                    {showResetConfirmPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {(newDirectPassword.length > 0 || confirmDirectPassword.length > 0) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold">
                  <span
                    className={
                      newDirectPassword.length >= 6 ? 'text-emerald-700' : 'text-amber-700'
                    }
                  >
                    {newDirectPassword.length >= 6
                      ? '✓ Minimal 6 karakter'
                      : '○ Minimal 6 karakter'}
                  </span>
                  {confirmDirectPassword.length > 0 && (
                    <span
                      className={
                        newDirectPassword === confirmDirectPassword
                          ? 'text-emerald-700'
                          : 'text-rose-600'
                      }
                    >
                      {newDirectPassword === confirmDirectPassword
                        ? '✓ Penulisan password cocok'
                        : '✗ Penulisan password tidak cocok'}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={() => setResetTargetUser(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetBusy}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl bg-amber-600 px-5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {resetBusy ? 'Menyimpan...' : 'Simpan Password Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete User Modal */}
      {deleteTargetUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !deleteBusy && setDeleteTargetUser(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-safe shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Hapus Akun Pengguna?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Yakin ingin menghapus akun{' '}
              <strong>{deleteTargetUser.displayName}</strong> (
              {deleteTargetUser.email}) dari daftar pengguna sekolah?
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setDeleteTargetUser(null)}
                className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => void handleConfirmDelete()}
                className="min-h-[44px] w-full sm:w-auto rounded-xl bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleteBusy ? 'Menghapus...' : 'Ya, Hapus Akun'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Account Modal */}
      {editTargetUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !editBusy && setEditTargetUser(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden max-h-[92dvh] overflow-y-auto pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 sm:hidden">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 bg-blue-50 dark:bg-slate-800/70 px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00529B] text-white">
                  <Edit3 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Edit Akun Pengguna
                  </h3>
                  <p className="text-[11px] text-[#003B73] truncate">
                    {editTargetUser.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={editBusy}
                onClick={() => setEditTargetUser(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEditUser} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Pengguna *
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="Contoh: 081234567890 / 6281234567890"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono-tabular text-slate-900 focus:border-[#00529B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Role Akses
                  </label>
                  <select
                    disabled={editTargetUser.uid === currentUser.uid}
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 disabled:opacity-60"
                  >
                    <option value="pending">Menunggu Persetujuan</option>
                    {ASSIGNABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Akun
                  </label>
                  <select
                    disabled={editTargetUser.uid === currentUser.uid}
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as UserStatus)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 disabled:opacity-60"
                  >
                    <option value="active">Aktif</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={editBusy}
                  onClick={() => setEditTargetUser(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editBusy}
                  className="min-h-[44px] w-full sm:w-auto rounded-xl bg-[#00529B] px-5 text-xs font-bold text-white hover:bg-[#003B73] disabled:opacity-60"
                >
                  {editBusy ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

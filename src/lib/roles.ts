import { AssignedRole, TabView, UserRole } from '../types/inventory';

export interface RoleMetadata {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
}

export const ROLE_META: Record<UserRole, RoleMetadata> = {
  admin: {
    id: 'admin',
    label: 'Admin',
    shortLabel: 'Admin',
    description:
      'Akses penuh seluruh menu, pengelolaan akun & role pengguna, pengaturan, backup/restore, serta laporan.',
    badgeClass: 'bg-rose-100 text-rose-800 border border-rose-200',
    dotClass: 'bg-rose-600',
  },
  wakasek_sarpras: {
    id: 'wakasek_sarpras',
    label: 'Wakil Kepala Sekolah',
    shortLabel: 'Wakasek',
    description:
      'Dapat menginput/mengelola aset & lokasi, membuat laporan, mengedit pengaturan, serta backup & restore data.',
    badgeClass: 'bg-violet-100 text-violet-800 border border-violet-200',
    dotClass: 'bg-violet-600',
  },
  petugas_sarpras: {
    id: 'petugas_sarpras',
    label: 'Petugas Sarpras',
    shortLabel: 'Sarpras',
    description:
      'Dapat menginput/memperbarui aset & ruangan, mencetak QR, mencatat perawatan, membuat/mengirim laporan, dan membuka Buku Panduan.',
    badgeClass: 'bg-blue-100 text-[#00529B] border border-blue-200',
    dotClass: 'bg-[#00529B]',
  },
  kepala_sekolah: {
    id: 'kepala_sekolah',
    label: 'Kepala Sekolah',
    shortLabel: 'Kepsek',
    description:
      'Dapat melihat ringkasan Beranda eksekutif, melihat/mengunduh/mengirim Laporan sekolah, serta membuka Buku Panduan.',
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  pending: {
    id: 'pending',
    label: 'Menunggu Persetujuan',
    shortLabel: 'Pending',
    description: 'Akun menunggu penetapan peran oleh Admin.',
    badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export const ASSIGNABLE_ROLES: AssignedRole[] = [
  'admin',
  'wakasek_sarpras',
  'petugas_sarpras',
  'kepala_sekolah',
];

export interface RolePermissions {
  allowedTabs: TabView[];
  canWriteAssets: boolean;
  canDeleteAssets: boolean;
  canViewReports: boolean;
  canEditSettings: boolean;
  canEditReportSignatures: boolean;
  canBackupRestore: boolean;
  canManageGoogleSheets: boolean;
  canManageUsers: boolean;
  canResetOtherUsersPassword: boolean;
}

export function getRolePermissions(role: UserRole): RolePermissions {
  switch (role) {
    case 'admin':
      return {
        allowedTabs: [
          'home',
          'items',
          'locations',
          'reports',
          'sheets',
          'backup',
          'settings',
          'signatures',
          'users',
          'guide',
          'about',
        ],
        canWriteAssets: true,
        canDeleteAssets: true,
        canViewReports: true,
        canEditSettings: true,
        canEditReportSignatures: true,
        canBackupRestore: true,
        canManageGoogleSheets: true,
        canManageUsers: true,
        canResetOtherUsersPassword: true,
      };
    case 'wakasek_sarpras':
      return {
        allowedTabs: [
          'home',
          'items',
          'locations',
          'reports',
          'sheets',
          'backup',
          'settings',
          'signatures',
          'users',
          'guide',
          'about',
        ],
        canWriteAssets: true,
        canDeleteAssets: true,
        canViewReports: true,
        canEditSettings: true,
        canEditReportSignatures: true,
        canBackupRestore: true,
        canManageGoogleSheets: true,
        canManageUsers: false,
        canResetOtherUsersPassword: true,
      };
    case 'petugas_sarpras':
      return {
        allowedTabs: ['home', 'items', 'locations', 'reports', 'guide', 'about'],
        canWriteAssets: true,
        canDeleteAssets: false,
        canViewReports: true,
        canEditSettings: false,
        canEditReportSignatures: false,
        canBackupRestore: false,
        canManageGoogleSheets: false,
        canManageUsers: false,
        canResetOtherUsersPassword: false,
      };
    case 'kepala_sekolah':
      return {
        allowedTabs: ['home', 'reports', 'guide', 'about'],
        canWriteAssets: false,
        canDeleteAssets: false,
        canViewReports: true,
        canEditSettings: false,
        canEditReportSignatures: false,
        canBackupRestore: false,
        canManageGoogleSheets: false,
        canManageUsers: false,
        canResetOtherUsersPassword: false,
      };
    default:
      return {
        allowedTabs: [],
        canWriteAssets: false,
        canDeleteAssets: false,
        canViewReports: false,
        canEditSettings: false,
        canEditReportSignatures: false,
        canBackupRestore: false,
        canManageGoogleSheets: false,
        canManageUsers: false,
        canResetOtherUsersPassword: false,
      };
  }
}

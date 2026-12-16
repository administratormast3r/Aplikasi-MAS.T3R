export type ItemCondition = 'Baik' | 'Perlu Perawatan' | 'Rusak Ringan' | 'Rusak Berat';

export type RoomCategory = string;

export type ItemCategory = string;

export type MaintenanceType = 'Rutin' | 'Perbaikan' | 'Inspeksi';

export type UserRole =
  | 'admin'
  | 'petugas_sarpras'
  | 'wakasek_sarpras'
  | 'kepala_sekolah'
  | 'pending';

export type AssignedRole = Exclude<UserRole, 'pending'>;

export type UserStatus = 'active' | 'pending' | 'suspended';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phoneNumber?: string;
  whatsappNumber?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StoredUserRecord extends UserProfile {
  passwordHash?: string;
}

export type TabView =
  | 'home'
  | 'items'
  | 'locations'
  | 'reports'
  | 'sheets'
  | 'backup'
  | 'settings'
  | 'signatures'
  | 'users'
  | 'about'
  | 'guide';

export type ReportMode =
  | 'by-room'
  | 'by-category'
  | 'category-summary'
  | 'by-date-range'
  | 'all-items'
  | 'room-summary'
  | 'maintenance'
  | 'by-item-name'
  | 'damaged-items'
  | 'legacy-assets'
  | 'maintenance-history'
  | 'stock-opname';

export type SignatureMode = 'image' | 'qr' | 'blank';

export interface ReportSignatorySettings {
  reportCity: string;
  principalName: string;
  principalNip: string;
  principalSignatureMode: SignatureMode;
  principalSignatureImage: string | null;
  principalQrImage?: string | null;
  vicePrincipalSarprasName: string;
  vicePrincipalNip: string;
  vicePrincipalSignatureMode: SignatureMode;
  vicePrincipalSignatureImage: string | null;
  vicePrincipalQrImage?: string | null;
  adminSarprasName: string;
  adminSarprasNip: string;
  adminSarprasSignatureMode: SignatureMode;
  adminSarprasSignatureImage: string | null;
  adminSarprasQrImage?: string | null;
}

export type ItemReportColumnKey =
  | 'no'
  | 'code'
  | 'foundationCode'
  | 'name'
  | 'brandModel'
  | 'category'
  | 'room'
  | 'quantity'
  | 'condition'
  | 'unitPrice'
  | 'totalValue'
  | 'createdDate'
  | 'acquiredDate'
  | 'lastMaintenance'
  | 'nextMaintenance'
  | 'maintenanceStatus'
  | 'notes';

export type RoomSummaryColumnKey =
  | 'no'
  | 'code'
  | 'name'
  | 'category'
  | 'floor'
  | 'picName'
  | 'itemTypes'
  | 'totalUnits'
  | 'goodUnits'
  | 'careUnits'
  | 'brokenUnits'
  | 'totalValue';

export interface AppSettings {
  id: string;
  appName: string;
  schoolName: string;
  schoolSubtitle: string;
  customLogo: string | null;
  roomCategories: string[];
  roomFloors: string[];
  itemCategories: string[];
  itemCodePrefix: string;
  roomCodePrefix: string;
  itemCodeCounter: number;
  roomCodeCounter: number;
  reminderDaysBefore: number;
  autoSyncMinutes?: number;
  enableBrowserNotifications: boolean;
  reportSignatures: ReportSignatorySettings;
  spreadsheetId: string | null;
  spreadsheetTitle: string | null;
  appsScriptUrl?: string | null;
  driveFolderId: string | null;
  driveLogoFileId: string | null;
  lastSyncedAt: string | null;
  updatedAt: string;
}

export interface LocationRoom {
  id: string;
  code: string;
  name: string;
  category: RoomCategory;
  building: string;
  floor: string;
  picName: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  code: string;
  foundationCode?: string;
  name: string;
  brandModel: string;
  category: ItemCategory;
  locationId: string;
  quantity: number;
  unit: string;
  condition: ItemCondition;
  acquiredDate: string;
  unitPrice: number;
  isLegacyAsset?: boolean;
  photoDataUrl: string | null;
  drivePhotoFileId?: string | null;
  maintenanceIntervalDays: number;
  lastMaintenanceDate: string | null;
  nextMaintenanceDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceLog {
  id: string;
  itemId: string;
  date: string;
  type: MaintenanceType;
  technician: string;
  cost: number;
  resultCondition: ItemCondition;
  notes: string;
  createdAt: string;
}

export type MaintenanceUrgency = 'overdue' | 'due-soon' | 'scheduled' | 'none';

export interface MaintenanceStatusInfo {
  urgency: MaintenanceUrgency;
  daysRemaining: number | null;
  label: string;
}

export type ActivityCategory =
  | 'auth'
  | 'item'
  | 'room'
  | 'maintenance'
  | 'checklist'
  | 'report'
  | 'backup'
  | 'sync'
  | 'settings'
  | 'user';

export interface ActivityLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  category: ActivityCategory;
  action: string;
  targetType?: string;
  targetId?: string;
  targetName?: string;
  details: string;
}

export interface FullBackupData {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  activityLogs?: ActivityLog[];
  users?: StoredUserRecord[];
}

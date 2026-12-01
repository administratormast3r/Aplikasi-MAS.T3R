import {
  AppSettings,
  FullBackupData,
  InventoryItem,
  LocationRoom,
  MaintenanceLog,
  StoredUserRecord,
} from '../types/inventory';
import {
  createDefaultSettings,
  createEmptyInitialData,
  createSeedData,
} from '../data/seedData';
import { dedupeById } from './utils';

const DB_NAME = 'mast3r_school_inventory_v1';
const DB_VERSION = 2;

const STORES = {
  SETTINGS: 'settings',
  LOCATIONS: 'locations',
  ITEMS: 'items',
  LOGS: 'maintenanceLogs',
  USERS: 'users',
} as const;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak didukung di browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.LOCATIONS)) {
        db.createObjectStore(STORES.LOCATIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.ITEMS)) {
        db.createObjectStore(STORES.ITEMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.LOGS)) {
        db.createObjectStore(STORES.LOGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.USERS)) {
        db.createObjectStore(STORES.USERS, { keyPath: 'uid' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Gagal membuka database lokal.'));
  });
}

function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

function putToStore<T>(db: IDBDatabase, storeName: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function deleteFromStore(db: IDBDatabase, storeName: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function seedDatabase(
  db: IDBDatabase,
  useSampleTemplate = false
): Promise<{
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users: StoredUserRecord[];
}> {
  const seed = useSampleTemplate ? createSeedData() : createEmptyInitialData();
  const existingUsers = await getAllFromStore<StoredUserRecord>(db, STORES.USERS);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(
      [STORES.SETTINGS, STORES.LOCATIONS, STORES.ITEMS, STORES.LOGS],
      'readwrite'
    );
    tx.objectStore(STORES.SETTINGS).clear();
    tx.objectStore(STORES.LOCATIONS).clear();
    tx.objectStore(STORES.ITEMS).clear();
    tx.objectStore(STORES.LOGS).clear();

    tx.objectStore(STORES.SETTINGS).put(seed.settings);
    for (const loc of seed.locations) tx.objectStore(STORES.LOCATIONS).put(loc);
    for (const item of seed.items) tx.objectStore(STORES.ITEMS).put(item);
    for (const log of seed.maintenanceLogs) tx.objectStore(STORES.LOGS).put(log);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return { ...seed, users: existingUsers };
}

export async function loadAllData(): Promise<{
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
  users: StoredUserRecord[];
}> {
  const db = await openDatabase();
  const [settingsList, rawLocations, rawItems, rawLogs, users] = await Promise.all([
    getAllFromStore<AppSettings>(db, STORES.SETTINGS),
    getAllFromStore<LocationRoom>(db, STORES.LOCATIONS),
    getAllFromStore<InventoryItem>(db, STORES.ITEMS),
    getAllFromStore<MaintenanceLog>(db, STORES.LOGS),
    getAllFromStore<StoredUserRecord>(db, STORES.USERS),
  ]);

  if (settingsList.length === 0 && rawLocations.length === 0 && rawItems.length === 0) {
    return await seedDatabase(db, false);
  }

  const locations = dedupeById(rawLocations);
  const items = dedupeById(rawItems);
  const maintenanceLogs = dedupeById(rawLogs);

  const defaultSettings = createDefaultSettings();
  const storedSettings = settingsList[0];
  const mergedSettings: AppSettings = storedSettings
    ? {
        ...defaultSettings,
        ...storedSettings,
        roomCategories:
          Array.isArray(storedSettings.roomCategories) && storedSettings.roomCategories.length > 0
            ? storedSettings.roomCategories
            : defaultSettings.roomCategories,
        roomFloors:
          Array.isArray(storedSettings.roomFloors) && storedSettings.roomFloors.length > 0
            ? storedSettings.roomFloors
            : defaultSettings.roomFloors,
        itemCategories:
          Array.isArray(storedSettings.itemCategories) && storedSettings.itemCategories.length > 0
            ? storedSettings.itemCategories
            : defaultSettings.itemCategories,
        itemCodePrefix:
          storedSettings.itemCodePrefix || defaultSettings.itemCodePrefix,
        roomCodePrefix:
          storedSettings.roomCodePrefix || defaultSettings.roomCodePrefix,
        itemCodeCounter:
          typeof storedSettings.itemCodeCounter === 'number'
            ? storedSettings.itemCodeCounter
            : defaultSettings.itemCodeCounter,
        roomCodeCounter:
          typeof storedSettings.roomCodeCounter === 'number'
            ? storedSettings.roomCodeCounter
            : defaultSettings.roomCodeCounter,
        appName:
          !storedSettings.appName ||
          /^(mas[\s._-]*t3r|mast3r)$/i.test(storedSettings.appName.trim())
            ? defaultSettings.appName
            : storedSettings.appName,
        spreadsheetTitle:
          storedSettings.spreadsheetTitle &&
          /^(database[\s._-]*)?(mas[\s._-]*t3r|mast3r)$/i.test(
            storedSettings.spreadsheetTitle.trim()
          )
            ? 'MAS.T3R'
            : storedSettings.spreadsheetTitle,
        schoolName:
          storedSettings.schoolName === 'SMA Negeri 1 Harapan Bangsa'
            ? defaultSettings.schoolName
            : storedSettings.schoolName,
        schoolSubtitle:
          !storedSettings.schoolSubtitle ||
          storedSettings.schoolSubtitle === 'Jl. Pendidikan No. 45 · Bidang Sarana & Prasarana' ||
          storedSettings.schoolSubtitle === 'Management Aset Sekolah · Bidang Sarana & Prasarana'
            ? defaultSettings.schoolSubtitle
            : storedSettings.schoolSubtitle,
        customLogo:
          !storedSettings.customLogo ||
          storedSettings.customLogo === '/tarakanita-logo.svg' ||
          storedSettings.customLogo === '/assets/mas.t3r-icon.png' ||
          storedSettings.customLogo ===
            '/assets/aistudio/cff8dc5b-e277-4b94-8e37-f200cbac956c_03c1ab8a.png'
            ? defaultSettings.customLogo
            : storedSettings.customLogo,
        reportSignatures: {
          ...defaultSettings.reportSignatures,
          ...(storedSettings.reportSignatures ?? {}),
        },
      }
    : defaultSettings;

  return {
    settings: mergedSettings,
    locations,
    items,
    maintenanceLogs,
    users,
  };
}

export async function saveSettingsDB(settings: AppSettings): Promise<void> {
  const db = await openDatabase();
  await putToStore(db, STORES.SETTINGS, settings);
}

export async function saveLocationDB(location: LocationRoom): Promise<void> {
  const db = await openDatabase();
  await putToStore(db, STORES.LOCATIONS, location);
}

export async function saveLocationsBatchDB(locations: LocationRoom[]): Promise<void> {
  if (locations.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORES.LOCATIONS, 'readwrite');
    const store = tx.objectStore(STORES.LOCATIONS);
    for (const loc of dedupeById(locations)) {
      store.put(loc);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteLocationDB(id: string): Promise<void> {
  const db = await openDatabase();
  await deleteFromStore(db, STORES.LOCATIONS, id);
}

export async function deleteLocationsBatchDB(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORES.LOCATIONS, 'readwrite');
    const store = tx.objectStore(STORES.LOCATIONS);
    for (const id of ids) {
      store.delete(id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveItemDB(item: InventoryItem): Promise<void> {
  const db = await openDatabase();
  await putToStore(db, STORES.ITEMS, item);
}

export async function saveItemsBatchDB(items: InventoryItem[]): Promise<void> {
  if (items.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORES.ITEMS, 'readwrite');
    const store = tx.objectStore(STORES.ITEMS);
    for (const item of dedupeById(items)) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteItemDB(id: string): Promise<void> {
  const db = await openDatabase();
  await deleteFromStore(db, STORES.ITEMS, id);
}

export async function deleteItemsBatchDB(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORES.ITEMS, 'readwrite');
    const store = tx.objectStore(STORES.ITEMS);
    for (const id of ids) {
      store.delete(id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveMaintenanceLogDB(log: MaintenanceLog): Promise<void> {
  const db = await openDatabase();
  await putToStore(db, STORES.LOGS, log);
}

export async function saveUserDB(user: StoredUserRecord): Promise<void> {
  const db = await openDatabase();
  await putToStore(db, STORES.USERS, user);
}

export async function saveUsersBatchDB(
  users: StoredUserRecord[],
  replaceAll = false
): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORES.USERS, 'readwrite');
    const store = tx.objectStore(STORES.USERS);
    if (replaceAll) store.clear();
    const seen = new Set<string>();
    for (const u of users) {
      if (!u.uid || seen.has(u.uid)) continue;
      seen.add(u.uid);
      store.put(u);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteUserDB(uid: string): Promise<void> {
  const db = await openDatabase();
  await deleteFromStore(db, STORES.USERS, uid);
}

export async function clearAllToZeroDB(): Promise<{
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
}> {
  const db = await openDatabase();
  const res = await seedDatabase(db, false);
  return {
    settings: res.settings,
    locations: res.locations,
    items: res.items,
    maintenanceLogs: res.maintenanceLogs,
  };
}

export async function resetToTemplateDB(): Promise<{
  settings: AppSettings;
  locations: LocationRoom[];
  items: InventoryItem[];
  maintenanceLogs: MaintenanceLog[];
}> {
  const db = await openDatabase();
  const res = await seedDatabase(db, true);
  return {
    settings: res.settings,
    locations: res.locations,
    items: res.items,
    maintenanceLogs: res.maintenanceLogs,
  };
}

export async function restoreFullBackupDB(backup: FullBackupData): Promise<void> {
  const db = await openDatabase();
  const storesToWrite: string[] = [
    STORES.SETTINGS,
    STORES.LOCATIONS,
    STORES.ITEMS,
    STORES.LOGS,
  ];
  const hasUsers = Array.isArray(backup.users);
  if (hasUsers) storesToWrite.push(STORES.USERS);

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storesToWrite, 'readwrite');
    tx.objectStore(STORES.SETTINGS).clear();
    tx.objectStore(STORES.LOCATIONS).clear();
    tx.objectStore(STORES.ITEMS).clear();
    tx.objectStore(STORES.LOGS).clear();

    tx.objectStore(STORES.SETTINGS).put(backup.settings);
    for (const loc of dedupeById(backup.locations ?? [])) {
      tx.objectStore(STORES.LOCATIONS).put(loc);
    }
    for (const item of dedupeById(backup.items ?? [])) {
      tx.objectStore(STORES.ITEMS).put(item);
    }
    for (const log of dedupeById(backup.maintenanceLogs ?? [])) {
      tx.objectStore(STORES.LOGS).put(log);
    }
    if (hasUsers && backup.users) {
      const userStore = tx.objectStore(STORES.USERS);
      userStore.clear();
      for (const u of backup.users) {
        if (u.uid) userStore.put(u);
      }
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

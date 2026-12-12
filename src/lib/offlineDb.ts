import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AgriculturalGuideItem,
  CropKnowledgeItem,
  DiseaseReportRecord,
  ScanRecord,
  WeatherAdvisoryResponse,
} from '../types';

export interface PendingSyncItem {
  id: string;
  kind: 'scan' | 'report';
  payload: ScanRecord | DiseaseReportRecord;
  queuedAt: string;
}

interface AgroPulseDB extends DBSchema {
  scans: {
    key: string;
    value: ScanRecord;
    indexes: { 'by-date': string };
  };
  crops: {
    key: string;
    value: CropKnowledgeItem;
  };
  guides: {
    key: string;
    value: AgriculturalGuideItem;
  };
  weatherCache: {
    key: string;
    value: WeatherAdvisoryResponse & { cacheKey: string };
  };
  draftReports: {
    key: string;
    value: DiseaseReportRecord;
  };
  syncQueue: {
    key: string;
    value: PendingSyncItem;
  };
}

let dbPromise: Promise<IDBPDatabase<AgroPulseDB>> | null = null;

function getDb(): Promise<IDBPDatabase<AgroPulseDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AgroPulseDB>('agropulse-offline-v1', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('scans')) {
          const scanStore = db.createObjectStore('scans', { keyPath: 'id' });
          scanStore.createIndex('by-date', 'createdAt');
        }
        if (!db.objectStoreNames.contains('crops')) {
          db.createObjectStore('crops', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('guides')) {
          db.createObjectStore('guides', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('weatherCache')) {
          db.createObjectStore('weatherCache', { keyPath: 'cacheKey' });
        }
        if (!db.objectStoreNames.contains('draftReports')) {
          db.createObjectStore('draftReports', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveScanOffline(scan: ScanRecord): Promise<void> {
  const db = await getDb();
  await db.put('scans', scan);
}

export async function getAllOfflineScans(): Promise<ScanRecord[]> {
  const db = await getDb();
  const all = await db.getAll('scans');
  return all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function getOfflineScanById(id: string): Promise<ScanRecord | undefined> {
  const db = await getDb();
  return db.get('scans', id);
}

export async function deleteOfflineScan(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('scans', id);
}

export async function cacheCropsOffline(crops: CropKnowledgeItem[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('crops', 'readwrite');
  for (const crop of crops) {
    await tx.store.put(crop);
  }
  await tx.done;
}

export async function getCachedCropsOffline(): Promise<CropKnowledgeItem[]> {
  const db = await getDb();
  return db.getAll('crops');
}

export async function saveGuideOffline(guide: AgriculturalGuideItem): Promise<void> {
  const db = await getDb();
  await db.put('guides', guide);
}

export async function removeSavedGuideOffline(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('guides', id);
}

export async function getSavedGuidesOffline(): Promise<AgriculturalGuideItem[]> {
  const db = await getDb();
  return db.getAll('guides');
}

export async function saveWeatherCacheOffline(
  cacheKey: string,
  weather: WeatherAdvisoryResponse
): Promise<void> {
  const db = await getDb();
  await db.put('weatherCache', { ...weather, cacheKey });
}

export async function getWeatherCacheOffline(
  cacheKey: string
): Promise<(WeatherAdvisoryResponse & { cacheKey: string }) | undefined> {
  const db = await getDb();
  return db.get('weatherCache', cacheKey);
}

export async function saveDraftReportOffline(report: DiseaseReportRecord): Promise<void> {
  const db = await getDb();
  await db.put('draftReports', report);
}

export async function getDraftReportsOffline(): Promise<DiseaseReportRecord[]> {
  const db = await getDb();
  const list = await db.getAll('draftReports');
  return list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function deleteDraftReportOffline(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('draftReports', id);
}

export async function queuePendingSync(item: PendingSyncItem): Promise<void> {
  const db = await getDb();
  await db.put('syncQueue', item);
}

export async function getPendingSyncItems(): Promise<PendingSyncItem[]> {
  const db = await getDb();
  return db.getAll('syncQueue');
}

export async function removePendingSyncItem(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('syncQueue', id);
}

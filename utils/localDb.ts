// BuildFlow local database
//
// All business records live on this device. There is no server, no account,
// and nothing is transmitted anywhere. This file is the only thing that
// touches persistent storage for business data.
//
// Storage: a single JSON document in the app's document directory, written
// through expo-file-system. The document directory is included in the user's
// iCloud/iTunes device backup, so a restored phone keeps its records.
//
// SecureStore is deliberately NOT used here: iOS Keychain items are capped at
// a small size and a contractor's invoice history will exceed it quickly.

import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import type {
  Customer, Estimate, Job, JobNote, TimeEntry, JobPhoto,
  Invoice, Payment, LineItem,
} from './mockData';

export type EstimateLineItem = LineItem & { estimate_id: string };
export type InvoiceLineItem = LineItem & { invoice_id: string };

export interface Db {
  customers: Customer[];
  estimates: Estimate[];
  estimate_line_items: EstimateLineItem[];
  jobs: Job[];
  job_notes: JobNote[];
  time_entries: TimeEntry[];
  job_photos: JobPhoto[];
  invoices: Invoice[];
  invoice_line_items: InvoiceLineItem[];
  payments: Payment[];
}

export const EMPTY_DB: Db = {
  customers: [],
  estimates: [],
  estimate_line_items: [],
  jobs: [],
  job_notes: [],
  time_entries: [],
  job_photos: [],
  invoices: [],
  invoice_line_items: [],
  payments: [],
};

const FILE_NAME = 'buildflow-data.json';
const WEB_KEY = 'buildflow_data_v1';

const dir = FileSystem.documentDirectory;
const filePath = dir ? dir + FILE_NAME : null;

/** Photos are written beside the data file so they survive restarts. */
export const PHOTO_DIR = dir ? dir + 'photos/' : null;

let cache: Db | null = null;

/**
 * Serializes every write. Two screens saving at once would otherwise
 * read-modify-write over each other and silently drop a record.
 */
let queue: Promise<unknown> = Promise.resolve();

function normalize(raw: unknown): Db {
  const parsed = (raw && typeof raw === 'object' ? raw : {}) as Partial<Db>;
  // Spread over EMPTY_DB so a document written by an older version that
  // lacks a collection still loads instead of throwing on undefined.
  const out = { ...EMPTY_DB } as Db;
  (Object.keys(EMPTY_DB) as (keyof Db)[]).forEach((k) => {
    const v = parsed[k];
    if (Array.isArray(v)) (out[k] as unknown[]) = v;
  });
  return out;
}

async function readRaw(): Promise<Db> {
  try {
    if (Platform.OS === 'web') {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(WEB_KEY) : null;
      return raw ? normalize(JSON.parse(raw)) : { ...EMPTY_DB };
    }
    if (!filePath) return { ...EMPTY_DB };
    const info = await FileSystem.getInfoAsync(filePath);
    if (!info.exists) return { ...EMPTY_DB };
    const raw = await FileSystem.readAsStringAsync(filePath);
    return normalize(JSON.parse(raw));
  } catch (e) {
    // A corrupt or unreadable document must not brick the app. Start clean.
    console.error('[localDb] read failed, starting empty', e);
    return { ...EMPTY_DB };
  }
}

async function writeRaw(db: Db): Promise<void> {
  const raw = JSON.stringify(db);
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(WEB_KEY, raw);
    return;
  }
  if (!filePath) return;
  await FileSystem.writeAsStringAsync(filePath, raw);
}

/** Reads the whole document. Cached after the first call. */
export async function getDb(): Promise<Db> {
  if (cache) return cache;
  cache = await readRaw();
  return cache;
}

/**
 * Applies a change and persists it. The mutation runs inside the write queue,
 * so concurrent callers are applied one after another, never interleaved.
 */
export async function mutate<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await getDb();
    const result = await fn(db);
    await writeRaw(db);
    return result;
  });
  // Keep the chain alive even if this mutation rejects, otherwise one failure
  // would block every future write.
  queue = run.catch(() => undefined);
  return run;
}

/** Wipes every business record and stored photo. Used by Settings. */
export async function resetDb(): Promise<void> {
  await mutate((db) => {
    (Object.keys(EMPTY_DB) as (keyof Db)[]).forEach((k) => {
      (db[k] as unknown[]).length = 0;
    });
  });
  if (Platform.OS !== 'web' && PHOTO_DIR) {
    try {
      await FileSystem.deleteAsync(PHOTO_DIR, { idempotent: true });
    } catch {
      // Nothing to delete.
    }
  }
}

/** Writes a base64 image to disk and returns a file:// URI the app can render. */
export async function savePhoto(id: string, base64: string, contentType: string): Promise<string> {
  if (Platform.OS === 'web') return `data:${contentType};base64,${base64}`;
  if (!PHOTO_DIR) return `data:${contentType};base64,${base64}`;
  const info = await FileSystem.getInfoAsync(PHOTO_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
  const ext = contentType.includes('png') ? 'png' : 'jpg';
  const uri = `${PHOTO_DIR}${id}.${ext}`;
  await FileSystem.writeAsStringAsync(uri, base64, { encoding: 'base64' });
  return uri;
}

/** Sortable, collision-resistant id. */
export function generateId(): string {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 10)
  );
}

/** Test seam: drops the in-memory cache so the next read hits disk. */
export function __clearCache(): void {
  cache = null;
}

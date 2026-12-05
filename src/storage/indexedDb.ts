import type { PdfDocumentMeta } from '../types/library';
import { mergeLibraryDocuments, normalizeManifestEntries } from '../utils/libraryLogic';
import { buildSeedDocuments } from './seedLibrary';

const DB_NAME = 'siddharth_studies_library_db';
const DB_VERSION = 1;
const STORE_DOCS = 'documents';
const STORE_SETTINGS = 'settings';
const DEFAULT_ADMIN_PASSCODE = 'siddharth2026';

interface StoredDocumentRow {
  meta: PdfDocumentMeta;
  pdfBuffer: ArrayBuffer;
}

interface SettingRow {
  key: string;
  value: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        db.createObjectStore(STORE_DOCS, { keyPath: 'meta.id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

async function hashPasscode(passcode: string): Promise<string> {
  const salted = `siddharth-studies::${passcode}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(salted);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for restricted non-secure contexts
  let hash = 2166136261;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

async function ensureSeeded(db: IDBDatabase): Promise<void> {
  const [seededV1, seededV2] = await new Promise<[boolean, boolean]>((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const store = tx.objectStore(STORE_SETTINGS);
    const req1 = store.get('seeded_v1');
    const req2 = store.get('seeded_pw_nt_v2');
    let r1 = false;
    let r2 = false;
    req1.onsuccess = () => {
      r1 = Boolean(req1.result);
    };
    req2.onsuccess = () => {
      r2 = Boolean(req2.result);
    };
    tx.oncomplete = () => resolve([r1, r2]);
    tx.onerror = () => reject(tx.error);
  });

  if (seededV1 && seededV2) return;

  const seeds = buildSeedDocuments();
  const defaultHash = await hashPasscode(DEFAULT_ADMIN_PASSCODE);

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_DOCS, STORE_SETTINGS], 'readwrite');
    const docStore = tx.objectStore(STORE_DOCS);
    const settingsStore = tx.objectStore(STORE_SETTINGS);

    if (!seededV1) {
      for (const seed of seeds) {
        docStore.put({
          meta: seed.meta,
          pdfBuffer: seed.pdfBuffer,
        } satisfies StoredDocumentRow);
      }
      settingsStore.put({ key: 'seeded_v1', value: 'true' } satisfies SettingRow);
      settingsStore.put({ key: 'admin_passcode_hash', value: defaultHash } satisfies SettingRow);
    } else if (!seededV2) {
      for (const seed of seeds) {
        if (seed.meta.id.startsWith('seed-pw-') || seed.meta.id === 'seed-nt-sci-10-2026') {
          docStore.put({
            meta: seed.meta,
            pdfBuffer: seed.pdfBuffer,
          } satisfies StoredDocumentRow);
        }
      }
    }

    settingsStore.put({ key: 'seeded_pw_nt_v2', value: 'true' } satisfies SettingRow);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to seed starter PDFs.'));
  });
}

async function getStaticDownloadDeltas(db: IDBDatabase): Promise<Record<string, number>> {
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const store = tx.objectStore(STORE_SETTINGS);
    const req = store.get('static_downloads_map');
    req.onsuccess = () => {
      const raw = (req.result as SettingRow | undefined)?.value;
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {});
      } catch {
        resolve({});
      }
    };
    req.onerror = () => resolve({});
  });
}

async function fetchStaticManifestDocs(): Promise<PdfDocumentMeta[]> {
  if (typeof fetch === 'undefined') return [];
  try {
    const res = await fetch('/pdfs/manifest.json', { cache: 'no-cache' });
    if (!res.ok) return [];
    const data: unknown = await res.json();
    return normalizeManifestEntries(data);
  } catch {
    return [];
  }
}

export async function getAllDocumentsMeta(): Promise<PdfDocumentMeta[]> {
  const db = await openDb();
  await ensureSeeded(db);

  const [localDocs, staticDocs, staticDeltas] = await Promise.all([
    new Promise<PdfDocumentMeta[]>((resolve, reject) => {
      const tx = db.transaction(STORE_DOCS, 'readonly');
      const store = tx.objectStore(STORE_DOCS);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as StoredDocumentRow[]) ?? [];
        resolve(rows.map((row) => row.meta));
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to load documents.'));
    }),
    fetchStaticManifestDocs(),
    getStaticDownloadDeltas(db),
  ]);

  return mergeLibraryDocuments(localDocs, staticDocs, staticDeltas);
}

export async function getDocumentBlob(id: string, staticPdfUrl?: string): Promise<Blob | null> {
  if (staticPdfUrl) {
    const res = await fetch(staticPdfUrl);
    if (!res.ok) {
      throw new Error(`Unable to fetch PDF from ${staticPdfUrl} (HTTP ${res.status}).`);
    }
    const rawBlob = await res.blob();
    return rawBlob.type === 'application/pdf'
      ? rawBlob
      : new Blob([rawBlob], { type: 'application/pdf' });
  }

  const db = await openDb();
  await ensureSeeded(db);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readonly');
    const store = tx.objectStore(STORE_DOCS);
    const req = store.get(id);
    req.onsuccess = () => {
      const row = req.result as StoredDocumentRow | undefined;
      if (!row) {
        resolve(null);
        return;
      }
      if (row.pdfBuffer instanceof Blob) {
        resolve(row.pdfBuffer);
      } else {
        resolve(new Blob([row.pdfBuffer], { type: 'application/pdf' }));
      }
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to read PDF binary.'));
  });
}

export async function saveNewDocument(
  meta: PdfDocumentMeta,
  file: File | null
): Promise<PdfDocumentMeta> {
  const db = await openDb();
  const pdfBuffer = file ? await file.arrayBuffer() : new ArrayBuffer(0);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    store.put({ meta, pdfBuffer } satisfies StoredDocumentRow);
    tx.oncomplete = () => resolve(meta);
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save PDF to IndexedDB.'));
  });
}

export async function updateDocumentMeta(
  id: string,
  updates: Partial<PdfDocumentMeta>,
  newFile?: File | null
): Promise<PdfDocumentMeta> {
  const db = await openDb();
  const nextBuffer = newFile ? await newFile.arrayBuffer() : null;

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    const getReq = store.get(id);

    getReq.onsuccess = () => {
      const existing = getReq.result as StoredDocumentRow | undefined;
      if (!existing) {
        reject(new Error('Document not found in IndexedDB.'));
        return;
      }
      const updatedMeta: PdfDocumentMeta = {
        ...existing.meta,
        ...updates,
        id: existing.meta.id,
        updatedAt: Date.now(),
      };
      store.put({
        meta: updatedMeta,
        pdfBuffer: nextBuffer ?? existing.pdfBuffer,
      } satisfies StoredDocumentRow);
      tx.oncomplete = () => resolve(updatedMeta);
    };

    getReq.onerror = () => reject(getReq.error ?? new Error('Failed to load document for update.'));
    tx.onerror = () => reject(tx.error ?? new Error('Failed to update document.'));
  });
}

export async function incrementDocumentDownloads(
  id: string,
  fallbackMeta?: PdfDocumentMeta
): Promise<PdfDocumentMeta | null> {
  const db = await openDb();

  if (fallbackMeta?.isStaticManifest) {
    const deltas = await getStaticDownloadDeltas(db);
    const nextDeltas = {
      ...deltas,
      [id]: (deltas[id] ?? 0) + 1,
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      const store = tx.objectStore(STORE_SETTINGS);
      store.put({
        key: 'static_downloads_map',
        value: JSON.stringify(nextDeltas),
      } satisfies SettingRow);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to increment download counter.'));
    });
    return {
      ...fallbackMeta,
      downloads: fallbackMeta.downloads + 1,
    };
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    const getReq = store.get(id);
    let updated: PdfDocumentMeta | null = null;

    getReq.onsuccess = () => {
      const existing = getReq.result as StoredDocumentRow | undefined;
      if (!existing) {
        resolve(null);
        return;
      }
      updated = {
        ...existing.meta,
        downloads: existing.meta.downloads + 1,
      };
      store.put({
        meta: updated,
        pdfBuffer: existing.pdfBuffer,
      } satisfies StoredDocumentRow);
    };

    tx.oncomplete = () => resolve(updated);
    tx.onerror = () => reject(tx.error ?? new Error('Failed to increment download counter.'));
  });
}

export async function deleteDocumentById(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete document.'));
  });
}

export async function resetStarterLibrary(): Promise<PdfDocumentMeta[]> {
  const db = await openDb();
  const seeds = buildSeedDocuments();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_DOCS, 'readwrite');
    const store = tx.objectStore(STORE_DOCS);
    for (const seed of seeds) {
      store.put({
        meta: seed.meta,
        pdfBuffer: seed.pdfBuffer,
      } satisfies StoredDocumentRow);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to restore starter documents.'));
  });

  return getAllDocumentsMeta();
}

export async function verifyAdminPasscode(passcode: string): Promise<boolean> {
  const db = await openDb();
  await ensureSeeded(db);

  const storedHash = await new Promise<string | null>((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const store = tx.objectStore(STORE_SETTINGS);
    const req = store.get('admin_passcode_hash');
    req.onsuccess = () => resolve((req.result as SettingRow | undefined)?.value ?? null);
    req.onerror = () => reject(req.error);
  });

  const candidateHash = await hashPasscode(passcode);
  if (!storedHash) {
    return passcode === DEFAULT_ADMIN_PASSCODE;
  }
  return candidateHash === storedHash;
}

export async function updateAdminPasscode(newPasscode: string): Promise<void> {
  const db = await openDb();
  const nextHash = await hashPasscode(newPasscode);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readwrite');
    const store = tx.objectStore(STORE_SETTINGS);
    store.put({ key: 'admin_passcode_hash', value: nextHash } satisfies SettingRow);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to update admin passcode.'));
  });
}

export { DEFAULT_ADMIN_PASSCODE };

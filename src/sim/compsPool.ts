import type { CompMetaSnapshot } from './compOptimizer';
import {
  COMPS_POOL_VERSION,
  type CompsPoolFile,
  type SerializedCompMetaSnapshot,
  hydrateCompSnapshot,
  serializeCompSnapshot,
} from './compsPoolKey';

export { makeCompsPoolKey } from './compsPoolKey';

const LOCAL_POOL_STORAGE_KEY = `dow4_comps_pool_local_v${COMPS_POOL_VERSION}`;
const MAX_LOCAL_ENTRIES = 6;

interface LocalPoolStore {
  version: number;
  entries: Record<
    string,
    {
      updatedAt: number;
      snapshot: SerializedCompMetaSnapshot;
    }
  >;
}

let cachedSharedPool: CompsPoolFile | null = null;
let sharedPoolPromise: Promise<CompsPoolFile | null> | null = null;

/** Retourne le pool partagé pré-calculé de façon synchrone s'il est déjà chargé en mémoire. */
export function getLoadedSharedPool(): CompsPoolFile | null {
  return cachedSharedPool;
}

/** Charge paresseusement le pool Elo partagé pré-calculé (chunk Vite dédié, mis en cache mémoire). */
export async function loadSharedCompsPool(): Promise<CompsPoolFile | null> {
  if (cachedSharedPool) return cachedSharedPool;
  if (!sharedPoolPromise) {
    sharedPoolPromise = import('../data/compsPool.json')
      .then((mod) => {
        const data = (mod.default ?? mod) as unknown as CompsPoolFile;
        if (data && data.version === COMPS_POOL_VERSION && data.presets) {
          cachedSharedPool = data;
          return data;
        }
        return null;
      })
      .catch(() => null);
  }
  return sharedPoolPromise;
}

export function getSharedSnapshot(
  pool: CompsPoolFile | null,
  key: string
): { snapshot: CompMetaSnapshot; generatedAt: string } | null {
  if (!pool) return null;
  const raw = pool.presets[key];
  if (!raw) return null;
  return {
    snapshot: hydrateCompSnapshot(raw),
    generatedAt: pool.generatedAt,
  };
}

function readLocalStore(): LocalPoolStore {
  try {
    const raw = localStorage.getItem(LOCAL_POOL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalPoolStore;
      if (parsed && parsed.version === COMPS_POOL_VERSION && parsed.entries) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return { version: COMPS_POOL_VERSION, entries: {} };
}

function writeLocalStore(store: LocalPoolStore): void {
  try {
    // Garde uniquement les N clés les plus récentes pour ne pas saturer localStorage
    const sortedKeys = Object.keys(store.entries).sort(
      (a, b) => (store.entries[b]?.updatedAt ?? 0) - (store.entries[a]?.updatedAt ?? 0)
    );
    const trimmed: LocalPoolStore['entries'] = {};
    for (const k of sortedKeys.slice(0, MAX_LOCAL_ENTRIES)) {
      trimmed[k] = store.entries[k];
    }
    localStorage.setItem(
      LOCAL_POOL_STORAGE_KEY,
      JSON.stringify({ version: COMPS_POOL_VERSION, entries: trimmed })
    );
  } catch {
    // ignore quota / storage errors
  }
}

export function loadLocalCompSnapshot(key: string): CompMetaSnapshot | null {
  const store = readLocalStore();
  const entry = store.entries[key];
  if (!entry?.snapshot) return null;
  try {
    return hydrateCompSnapshot(entry.snapshot);
  } catch {
    return null;
  }
}

export function saveLocalCompSnapshot(key: string, snapshot: CompMetaSnapshot): void {
  const store = readLocalStore();
  store.entries[key] = {
    updatedAt: Date.now(),
    snapshot: serializeCompSnapshot(snapshot),
  };
  writeLocalStore(store);
}

export function clearLocalCompSnapshot(key: string): void {
  const store = readLocalStore();
  if (!(key in store.entries)) return;
  delete store.entries[key];
  writeLocalStore(store);
}

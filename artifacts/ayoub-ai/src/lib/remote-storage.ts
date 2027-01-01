const ENDPOINT = "/api/client-storage";
const SCOPE = "shared";
const MAX_VALUE_BYTES = 12 * 1024 * 1024;
const excludedKeyPatterns = [
  /^__supabase/i,
  /supabase/i,
  /token/i,
  /password/i,
  /secret/i,
  /^__supabase_migration_backup_/i,
  /^qadri-admin-session$/i,
  /^sidebar-state$/i,
  /^debug/i,
];
let bootstrapped = false;
let flushTimer: number | undefined;
let recoveryTimer: number | undefined;
let retryDelay = 500;
const pendingWrites = new Map<string, string>();
const pendingDeletes = new Set<string>();

export function mergeRemoteEntries(
  entries: Array<{ key: string; value: string }>,
  localWrites: ReadonlyMap<string, string>,
  localDeletes: ReadonlySet<string>,
): Array<{ key: string; value: string }> {
  return entries.filter((entry) => !localWrites.has(entry.key) && !localDeletes.has(entry.key));
}

function notifyStorageReady(): void {
  window.setTimeout(() => {
    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new Event("supabase-storage-recovered"));
  }, 0);
}

function shouldPersist(key: string): boolean {
  return Boolean(key) && key.length <= 512 && !excludedKeyPatterns.some((pattern) => pattern.test(key));
}

class MemoryStorage implements Storage {
  private readonly data = new Map<string, string>();
  get length(): number { return this.data.size; }
  clear(): void {
    for (const key of this.data.keys()) this.removeItem(key);
  }
  getItem(key: string): string | null { return this.data.get(String(key)) ?? null; }
  key(index: number): string | null { return Array.from(this.data.keys())[index] ?? null; }
  removeItem(key: string): void {
    const normalized = String(key);
    this.data.delete(normalized);
    if (bootstrapped && shouldPersist(normalized)) {
      pendingWrites.delete(normalized);
      pendingDeletes.add(normalized);
      scheduleFlush();
    }
  }
  setItem(key: string, value: string): void {
    const normalized = String(key);
    const serialized = String(value);
    if (new TextEncoder().encode(serialized).byteLength > MAX_VALUE_BYTES) throw new DOMException("Storage value is too large", "QuotaExceededError");
    this.data.set(normalized, serialized);
    if (bootstrapped && shouldPersist(normalized)) {
      pendingDeletes.delete(normalized);
      pendingWrites.set(normalized, serialized);
      scheduleFlush();
    }
  }
  seed(entries: Array<{ key: string; value: string }>, preservePendingChanges = false): void {
    const safeEntries = preservePendingChanges
      ? mergeRemoteEntries(entries, pendingWrites, pendingDeletes)
      : entries;
    for (const entry of safeEntries) this.data.set(entry.key, entry.value);
  }
}

const memoryStorage = new MemoryStorage();

/** Supabase access token for admin-protected writes (null when signed out). */
async function authHeaders(): Promise<Record<string, string>> {
  try {
    // Lazy import: keeps module init order simple (main.tsx loads this first)
    // and avoids pulling React/Supabase into the lightweight unit tests.
    const { getCurrentAccessToken } = await import("./supabase");
    const token = await getCurrentAccessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

// Capture any pre-existing browser localStorage data BEFORE it is replaced.
// Older builds stored admin data (quotes, letters, certificates, plants...)
// only in the real browser localStorage. Once this module installs the
// in-memory replacement, that data would be unreachable, so snapshot every
// persistable key here and let bootstrapRemoteStorage() merge it into
// Supabase: non-empty legacy values win over empty remote defaults, and
// legacy-only keys are uploaded. The snapshot itself is kept under a
// backup key that is excluded from sync (see excludedKeyPatterns).
const LEGACY_BACKUP_PREFIX = "__supabase_migration_backup_";
function captureLegacyBrowserStorage(): Array<{ key: string; value: string }> {
  if (typeof window === "undefined") return [];
  let realStorage: Storage;
  try {
    realStorage = window.localStorage;
  } catch {
    return [];
  }
  const entries: Array<{ key: string; value: string }> = [];
  try {
    for (let index = 0; index < realStorage.length; index += 1) {
      const key = realStorage.key(index);
      if (!key || !shouldPersist(key)) continue;
      const value = realStorage.getItem(key);
      if (typeof value === "string" && value.length > 0) entries.push({ key, value });
    }
  } catch {
    return entries;
  }
  return entries;
}
const legacyBrowserEntries = captureLegacyBrowserStorage();

function installMemoryOnlyStorage(): void {
  if (typeof window === "undefined") return;
  Object.defineProperty(window, "localStorage", { configurable: true, value: memoryStorage });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: new MemoryStorage() });
}
installMemoryOnlyStorage();
if (typeof window !== "undefined") window.addEventListener("pagehide", () => { void flushPendingWrites(true); });

async function fetchRemoteEntries(): Promise<Array<{ key: string; value: string }>> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(`${ENDPOINT}?scope=${encodeURIComponent(SCOPE)}`, {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json", ...(await authHeaders()) },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`تعذر تحميل البيانات المحفوظة من Supabase (HTTP ${response.status}).`);
      const body = (await response.json()) as { entries?: Array<{ key?: unknown; value?: unknown }> };
      return (body.entries ?? []).flatMap((entry) =>
        typeof entry.key === "string" && typeof entry.value === "string" && shouldPersist(entry.key)
          ? [{ key: entry.key, value: entry.value }]
          : [],
      );
    } catch (error) {
      lastError = error instanceof Error && error.name === "AbortError"
        ? new Error("انتهت مهلة الاتصال بقاعدة البيانات.")
        : error instanceof Error ? error : new Error("تعذر الاتصال بقاعدة البيانات.");
      if (attempt < 3) await new Promise((resolve) => window.setTimeout(resolve, 500 * 2 ** attempt));
    } finally {
      window.clearTimeout(timeout);
    }
  }
  throw lastError ?? new Error("تعذر الاتصال بقاعدة البيانات.");
}

async function uploadEntries(entries: Array<{ key: string; value: string }>, keepalive = false): Promise<void> {
  const batches: Array<Array<{ key: string; value: string }>> = [];
  let batch: Array<{ key: string; value: string }> = [];
  let batchBytes = 0;
  for (const entry of entries) {
    const entryBytes = new TextEncoder().encode(JSON.stringify(entry)).byteLength;
    if (batch.length && (batch.length >= 100 || batchBytes + entryBytes > 20 * 1024 * 1024)) {
      batches.push(batch);
      batch = [];
      batchBytes = 0;
    }
    batch.push(entry);
    batchBytes += entryBytes;
  }
  if (batch.length) batches.push(batch);
  for (const entriesBatch of batches) {
    const response = await fetch(`${ENDPOINT}/bulk`, {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ scope: SCOPE, entries: entriesBatch }),
      keepalive,
    });
    if (!response.ok) throw new Error(`تعذر حفظ البيانات في Supabase (HTTP ${response.status}).`);
  }
}

function scheduleFlush(delay = 250): void {
  if (!bootstrapped || typeof window === "undefined") return;
  if (flushTimer !== undefined) window.clearTimeout(flushTimer);
  flushTimer = window.setTimeout(() => {
    flushTimer = undefined;
    void flushPendingWrites();
  }, delay);
}

function scheduleRemoteRecovery(delay = 5_000): void {
  if (!bootstrapped || typeof window === "undefined") return;
  if (recoveryTimer !== undefined) window.clearTimeout(recoveryTimer);
  recoveryTimer = window.setTimeout(() => {
    recoveryTimer = undefined;
    void recoverRemoteStorage();
  }, delay);
}

async function recoverRemoteStorage(): Promise<void> {
  try {
    const entries = await fetchRemoteEntries();
    memoryStorage.seed(entries, true);
    retryDelay = 500;
    notifyStorageReady();
  } catch {
    retryDelay = Math.min(retryDelay * 2, 30_000);
    scheduleRemoteRecovery(retryDelay);
  }
}

async function flushPendingWrites(keepalive = false): Promise<void> {
  if (!bootstrapped || (!pendingWrites.size && !pendingDeletes.size)) return;
  const writes = Array.from(pendingWrites.entries());
  const deletes = Array.from(pendingDeletes);
  for (const [key] of writes) pendingWrites.delete(key);
  for (const key of deletes) pendingDeletes.delete(key);
  try {
    await uploadEntries(writes.map(([key, value]) => ({ key, value })), keepalive);
    await Promise.all(deletes.map(async (key) => {
      const response = await fetch(`${ENDPOINT}?scope=${encodeURIComponent(SCOPE)}&key=${encodeURIComponent(key)}`, {
        method: "DELETE", credentials: "same-origin", keepalive, headers: await authHeaders(),
      });
      if (!response.ok) throw new Error(`تعذر حذف البيانات من Supabase (HTTP ${response.status}).`);
    }));
    retryDelay = 500;
    window.dispatchEvent(new Event("supabase-storage-recovered"));
  } catch (error) {
    for (const [key, value] of writes) if (!pendingWrites.has(key)) pendingWrites.set(key, value);
    for (const key of deletes) if (!pendingWrites.has(key)) pendingDeletes.add(key);
    window.dispatchEvent(new CustomEvent("supabase-storage-error", { detail: error }));
    retryDelay = Math.min(retryDelay * 2, 30_000);
    scheduleFlush(retryDelay);
  }
}

/** Loads durable values from Supabase. During an outage, writes stay in memory and retry; browser storage is never used as a durable source. */
export async function bootstrapRemoteStorage(): Promise<void> {
  if (typeof window === "undefined" || bootstrapped) return;
  let remoteEntries: Array<{ key: string; value: string }> = [];
  let remoteLoaded = false;
  try {
    remoteEntries = await fetchRemoteEntries();
    // Merge legacy browser data (one-time migration from the old
    // localStorage-only builds): a non-empty legacy value wins over an
    // empty remote default ("[]", "{}"), and legacy-only keys are added.
    // Remote values that already hold real data are never overwritten.
    const remoteByKey = new Map(remoteEntries.map((entry) => [entry.key, entry.value]));
    const isEmptyValue = (value: string) => {
      const trimmed = value.trim();
      return trimmed === "" || trimmed === "[]" || trimmed === "{}";
    };
    const migratedEntries = remoteEntries.filter((entry) => !isEmptyValue(entry.value));
    for (const legacy of legacyBrowserEntries) {
      const remoteValue = remoteByKey.get(legacy.key);
      if (remoteValue === undefined || (isEmptyValue(remoteValue) && !isEmptyValue(legacy.value))) {
        migratedEntries.push(legacy);
        pendingWrites.set(legacy.key, legacy.value);
      }
    }
    memoryStorage.seed(migratedEntries);
    remoteLoaded = true;
  } catch (error) {
    // A short outage must not make the UI unusable, but no browser copy is treated as durable data.
    window.dispatchEvent(new CustomEvent("supabase-storage-error", { detail: error }));
  }
  bootstrapped = true;
  if (remoteLoaded) notifyStorageReady();
  else scheduleRemoteRecovery(1_000);
  // Flush migrated legacy values to Supabase right away (no-op when empty).
  if (pendingWrites.size || pendingDeletes.size) scheduleFlush(0);
}

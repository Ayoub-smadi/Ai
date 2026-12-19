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
let durableLocalStorage: Storage | null = null;
let durableSessionStorage: Storage | null = null;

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
  seed(entries: Array<{ key: string; value: string }>): void {
    for (const entry of entries) this.data.set(entry.key, entry.value);
  }
}

const memoryStorage = new MemoryStorage();
function installMemoryOnlyStorage(): void {
  if (typeof window === "undefined") return;
  try { durableLocalStorage = window.localStorage; } catch { durableLocalStorage = null; }
  try { durableSessionStorage = window.sessionStorage; } catch { durableSessionStorage = null; }
  Object.defineProperty(window, "localStorage", { configurable: true, value: memoryStorage });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: new MemoryStorage() });
}
installMemoryOnlyStorage();
if (typeof window !== "undefined") window.addEventListener("pagehide", () => { void flushPendingWrites(true); });

function legacyEntries(storage: Storage | null): Array<{ key: string; value: string }> {
  if (!storage) return [];
  const entries: Array<{ key: string; value: string }> = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!key || !shouldPersist(key)) continue;
      const value = storage.getItem(key);
      if (value !== null) {
        if (new TextEncoder().encode(value).byteLength > MAX_VALUE_BYTES) {
          throw new Error(`القيمة القديمة للمفتاح ${key} أكبر من حد النقل الآمن إلى Supabase.`);
        }
        entries.push({ key, value });
      }
    }
  } catch (error) {
    throw error instanceof Error ? error : new Error("تعذرت قراءة كل بيانات المتصفح القديمة بأمان.");
  }
  return entries;
}

async function fetchRemoteEntries(): Promise<Array<{ key: string; value: string }>> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(`${ENDPOINT}?scope=${encodeURIComponent(SCOPE)}`, {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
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
      headers: { "Content-Type": "application/json" },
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
    memoryStorage.seed(entries);
    retryDelay = 500;
    window.dispatchEvent(new Event("supabase-storage-recovered"));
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
        method: "DELETE", credentials: "same-origin", keepalive,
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

/** Loads durable values from Supabase, then falls back to the browser copy and retries in the background. */
export async function bootstrapRemoteStorage(): Promise<void> {
  if (typeof window === "undefined" || bootstrapped) return;
  const oldLocal = legacyEntries(durableLocalStorage);
  const oldSession = legacyEntries(durableSessionStorage);
  let remoteEntries: Array<{ key: string; value: string }> = [];
  try {
    remoteEntries = await fetchRemoteEntries();
    const remoteValues = new Map(remoteEntries.map((entry) => [entry.key, entry.value]));
    const legacyEntriesToMigrate = [...oldLocal, ...oldSession].filter((entry) => remoteValues.get(entry.key) !== entry.value);
    const migrationTime = new Date().toISOString();
    const backups = legacyEntriesToMigrate
      .filter((entry) => remoteValues.has(entry.key))
      .flatMap((entry, index) => {
        const archiveId = `${Date.now()}_${index}_${Math.random().toString(36).slice(2, 8)}`;
        return [
          { key: `__supabase_migration_backup_data_${archiveId}`, value: remoteValues.get(entry.key)! },
          { key: `__supabase_migration_backup_meta_${archiveId}`, value: JSON.stringify({ originalKey: entry.key, archivedAt: migrationTime }) },
        ];
      });
    if (backups.length) await uploadEntries(backups);
    if (legacyEntriesToMigrate.length) await uploadEntries(legacyEntriesToMigrate);
    memoryStorage.seed([...remoteEntries, ...legacyEntriesToMigrate]);
    try { durableLocalStorage?.clear(); } catch { /* Keep the browser copy if cleanup is temporarily blocked. */ }
    try { durableSessionStorage?.clear(); } catch { /* Keep the browser copy if cleanup is temporarily blocked. */ }
  } catch (error) {
    // A Supabase cold start or short outage must not make the whole site unusable.
    memoryStorage.seed([...remoteEntries, ...oldLocal, ...oldSession]);
    window.dispatchEvent(new CustomEvent("supabase-storage-error", { detail: error }));
    scheduleRemoteRecovery(1_000);
  }
  bootstrapped = true;
}

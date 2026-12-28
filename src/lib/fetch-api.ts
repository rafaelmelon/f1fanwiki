const BASE = "https://api.jolpi.ca/ergast/f1";
const CACHE_TTL = 5 * 60 * 1000;
// Jolpica is rate-limited (~4 req/s burst). Cap concurrency to stay polite
// while still letting independent requests run in parallel.
const MAX_CONCURRENT = 4;

const MAX_PER_SECOND = 4;
const RETRY_DELAYS_MS = [1000, 2000, 4000];
/** Largest page the API accepts; without a limit it returns only 30 rows. */
const PAGE_SIZE = 100;

interface CacheEntry {
  data: unknown;
  ts: number;
}

const STORAGE_PREFIX = "f1wiki_cache:";
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

function readCache(path: string): CacheEntry | undefined {
  const mem = cache.get(path);
  if (mem) return mem;
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + path);
    if (!raw) return undefined;
    const entry = JSON.parse(raw) as CacheEntry;
    cache.set(path, entry); // promote into memory
    return entry;
  } catch {
    return undefined;
  }
}

function writeCache(path: string, entry: CacheEntry): void {
  cache.set(path, entry);
  try {
    sessionStorage.setItem(STORAGE_PREFIX + path, JSON.stringify(entry));
  } catch {
    // Quota exceeded or storage unavailable — in-memory cache still works.
  }
}

let active = 0;
const waiters: Array<() => void> = [];

function acquire(): Promise<void> {
  if (active < MAX_CONCURRENT) {
    active++;
    return Promise.resolve();
  }
  return new Promise((resolve) => waiters.push(resolve));
}

function release(): void {
  active--;
  const next = waiters.shift();
  if (next) {
    active++;
    next();
  }
}

/** Drop cached entries whose path contains `substring` (used by live polling). */
export function invalidateCache(substring: string): void {
  for (const key of cache.keys()) {
    if (key.includes(substring)) cache.delete(key);
  }
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const key = sessionStorage.key(i);
      if (key?.startsWith(STORAGE_PREFIX) && key.includes(substring)) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // ignore storage errors
  }
}

/** Start times of the latest requests, including those still waiting their turn. */
let recentStarts: number[] = [];

/** Waits until starting a request keeps us within MAX_PER_SECOND. */
async function waitForTurn(): Promise<void> {
  const now = performance.now();
  const oldest = recentStarts.length < MAX_PER_SECOND ? 0 : recentStarts[0] + 1000;
  const start = Math.max(now, oldest);
  recentStarts = [...recentStarts, start].slice(-MAX_PER_SECOND);
  if (start > now) await new Promise((resolve) => setTimeout(resolve, start - now));
}

/** Retries only when rate-limited, waiting longer each time. */
async function fetchWithRetry(url: string): Promise<Response> {
  await waitForTurn();
  let res = await fetch(url);
  for (const delay of RETRY_DELAYS_MS) {
    if (res.status !== 429) break;
    await new Promise((resolve) => setTimeout(resolve, delay));
    await waitForTurn();
    res = await fetch(url);
  }
  return res;
}

export async function fetchApi<T>(path: string): Promise<T> {
  const cached = readCache(path);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.data as T;
  }

  // Dedupe concurrent requests for the same path (e.g. current driver ids
  // requested by several pages at once).
  const pending = inflight.get(path);
  if (pending) return pending as Promise<T>;

  const request = (async () => {
    await acquire();
    try {
      const res = await fetchWithRetry(`${BASE}${path}`);
      if (res.status === 429) {
        throw new Error("The F1 data service is busy. Please try again in a minute.");
      }
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const json = await res.json();
      const data = json.MRData as T;
      writeCache(path, { data, ts: Date.now() });
      return data;
    } finally {
      release();
      inflight.delete(path);
    }
  })();

  inflight.set(path, request);
  return request;
}

/** Fetches every page of a list and returns its rows in order. */
export async function fetchAll<T, Row>(
  path: string,
  rowsOf: (data: T) => Row[] | undefined
): Promise<Row[]> {
  const page = (offset: number) =>
    fetchApi<T & { total: string }>(`${path}?limit=${PAGE_SIZE}&offset=${offset}`);

  const first = await page(0);
  const rows = [...(rowsOf(first) ?? [])];
  const total = parseInt(first.total, 10);

  const offsets: number[] = [];
  for (let offset = PAGE_SIZE; offset < total; offset += PAGE_SIZE) offsets.push(offset);
  const rest = await Promise.all(offsets.map(page));

  return rows.concat(...rest.map((data) => rowsOf(data) ?? []));
}

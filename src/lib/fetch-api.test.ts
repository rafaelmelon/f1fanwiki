import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const limited = { ok: false, status: 429, headers: new Headers() };
const success = { ok: true, status: 200, json: async () => ({ MRData: { total: "1" } }) };

/** Shared cache out of service: only requests to the F1 API reach `direct`. */
function withoutSharedCache(direct: (url: string) => Promise<unknown>) {
  return async (url: string) => {
    if (url.startsWith("/api/f1")) throw new TypeError("Failed to fetch");
    return direct(url);
  };
}

describe("shared cache", () => {
  let fetchApi: typeof import("./fetch-api").fetchApi;

  beforeEach(async () => {
    vi.resetModules();
    sessionStorage.clear();
    ({ fetchApi } = await import("./fetch-api"));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("AC-FONE-022 uses the shared answer without asking the F1 API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(success);
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchApi("/2025.json?limit=100&offset=0")).resolves.toEqual({ total: "1" });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/f1?path=/2025.json&limit=100&offset=0",
    ]);
  });

  it.each([
    ["it is unreachable", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["it answers with an error", async () => ({ ok: false, status: 503 })],
    [
      "it answers with a web page",
      async () => ({ ok: true, json: async () => JSON.parse("<!doctype html>") }),
    ],
    ["it answers without data", async () => ({ ok: true, json: async () => ({}) })],
  ])("AC-FONE-022 asks the F1 API when %s", async (_, shared) => {
    const fetchMock = vi.fn((url: string) =>
      url.startsWith("/api/f1") ? shared() : Promise.resolve(success)
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchApi("/2025.json")).resolves.toEqual({ total: "1" });
    expect(fetchMock).toHaveBeenLastCalledWith("https://api.jolpi.ca/ergast/f1/2025.json");
  });
});

describe("rate limiting", () => {
  let fetchApi: typeof import("./fetch-api").fetchApi;

  // A fresh module per test: request pacing is module state tied to the clock.
  beforeEach(async () => {
    vi.resetModules();
    sessionStorage.clear();
    ({ fetchApi } = await import("./fetch-api"));
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("AC-FONE-004 retries a rate-limited request, waiting longer each time", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(limited)
      .mockResolvedValueOnce(limited)
      .mockResolvedValue(success);
    vi.stubGlobal("fetch", withoutSharedCache(fetchMock));

    const request = fetchApi("/retry.json");
    await vi.advanceTimersByTimeAsync(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);

    await expect(request).resolves.toEqual({ total: "1" });
  });

  it("AC-FONE-004 gives up with a readable message", async () => {
    const fetchMock = vi.fn().mockResolvedValue(limited);
    vi.stubGlobal("fetch", withoutSharedCache(fetchMock));

    const outcome = expect(fetchApi("/busy.json")).rejects.toThrow(
      "The F1 data service is busy. Please try again in a minute."
    );
    await vi.advanceTimersByTimeAsync(10_000);
    await outcome;
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("AC-FONE-004 does not retry other errors", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal("fetch", withoutSharedCache(fetchMock));

    await expect(fetchApi("/broken.json")).rejects.toThrow("API error: 500");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("AC-FONE-004 never starts more than four requests in one second", async () => {
    const starts: number[] = [];
    vi.stubGlobal(
      "fetch",
      withoutSharedCache(async () => {
        starts.push(Date.now());
        return success;
      })
    );

    const all = Promise.all(Array.from({ length: 9 }, (_, i) => fetchApi(`/burst${i}.json`)));
    await vi.advanceTimersByTimeAsync(5000);
    await all;

    expect(starts).toHaveLength(9);
    for (let i = 4; i < starts.length; i++) {
      expect(starts[i] - starts[i - 4]).toBeGreaterThanOrEqual(1000);
    }
  });
});

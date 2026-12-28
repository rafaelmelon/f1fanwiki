import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const limited = { ok: false, status: 429, headers: new Headers() };
const success = { ok: true, status: 200, json: async () => ({ MRData: { total: "1" } }) };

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
    vi.stubGlobal("fetch", fetchMock);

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
    vi.stubGlobal("fetch", fetchMock);

    const outcome = expect(fetchApi("/busy.json")).rejects.toThrow(
      "The F1 data service is busy. Please try again in a minute."
    );
    await vi.advanceTimersByTimeAsync(10_000);
    await outcome;
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("AC-FONE-004 does not retry other errors", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchApi("/broken.json")).rejects.toThrow("API error: 500");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("AC-FONE-004 never starts more than four requests in one second", async () => {
    const starts: number[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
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

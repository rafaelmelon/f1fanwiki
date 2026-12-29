import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { GET } from "../../api/f1";
import { waitForTurn } from "./rate-limit";

vi.mock("./rate-limit");

const ask = (query: string) => GET(new Request(`https://site.test/api/f1?${query}`));

describe("api/f1 function", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-06-15T12:00:00Z"), toFake: ["Date"] });
    fetchMock.mockReset().mockImplementation(async () => Response.json({ MRData: { total: "1" } }));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([
    ["path=/seasons.json&limit=100&offset=0", "/seasons.json?limit=100&offset=0"],
    ["path=/current/drivers.json&limit=100&offset=0", "/current/drivers.json?limit=100&offset=0"],
    ["path=/2025/24/pitstops.json&limit=100&offset=100", "/2025/24/pitstops.json?limit=100&offset=100"],
    ["path=/drivers/max_verstappen/grid/1/results.json&limit=0", "/drivers/max_verstappen/grid/1/results.json?limit=0"],
    ["path=/2026/results.json&limit=100&offset=400", "/2026/results.json?limit=100&offset=400"],
    ["path=/constructors/cooper-climax/results/2.json&limit=100&offset=0", "/constructors/cooper-climax/results/2.json?limit=100&offset=0"],
    ["path=/current/constructors/ferrari/drivers.json", "/current/constructors/ferrari/drivers.json"],
    ["path=/circuits/monza/results/1.json&limit=100&offset=0", "/circuits/monza/results/1.json?limit=100&offset=0"],
    ["path=/2026/sprint.json&limit=100&offset=100", "/2026/sprint.json?limit=100&offset=100"],
    ["path=/2026/5.json", "/2026/5.json"],
  ])("AC-FONE-020 passes on %s", async (query, expected) => {
    const res = await ask(query);

    expect(fetchMock.mock.calls[0][0]).toBe(`https://api.jolpi.ca/ergast/f1${expected}`);
    expect(await res.json()).toEqual({ MRData: { total: "1" } });
  });

  it("AC-FONE-020 waits for its turn before asking the API", async () => {
    let start = () => {};
    vi.mocked(waitForTurn).mockReturnValueOnce(new Promise((resolve) => (start = resolve)));

    const answer = ask("path=/2025.json");
    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();
    start();
    await answer;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("AC-FONE-020 tells the API which app is asking", async () => {
    await ask("path=/2025.json");

    expect(fetchMock.mock.calls[0][1].headers["User-Agent"]).toMatch(/^[\w-]+\/\d+\.\d+$/);
  });

  it.each([
    "",
    "path=/2025/laps.json",
    "path=/../../admin.json",
    "path=//evil.test/2025.json",
    "path=/2025.json%3Flimit=5",
    "path=/2025.json%0A",
    "path=/2025.json&path=/2024.json",
    "path=/2025.json&limit=7",
    "path=/2025.json&offset=150",
    "path=/2025.json&limit=100&limit=0",
    "path=/2025.json&nocache=1",
  ])("AC-FONE-020 rejects '%s' without calling the API", async (query) => {
    const res = await ask(query);

    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["/2025/24/results.json", 86_400],
    ["/2025.json", 86_400],
    ["/2026/5/results.json", 120],
    ["/2026/driverStandings.json", 120],
    ["/current/drivers.json", 1800],
    ["/drivers/hamilton/results.json", 1800],
    ["/circuits/monza/results/1.json", 1800],
  ])("AC-FONE-021 shares %s for %i seconds", async (path, seconds) => {
    const res = await ask(`path=${path}`);

    expect(res.headers.get("Cache-Control")).toContain(`max-age=0, s-maxage=${seconds},`);
  });

  it.each([
    ["is rate-limited", async () => new Response("", { status: 429 }), 503],
    ["fails", async () => new Response("", { status: 500 }), 502],
    ["is unreachable", () => Promise.reject(new TypeError("fetch failed")), 502],
    ["sends something else", async () => new Response("<html>"), 502],
  ])("AC-FONE-021 never caches the answer when the API %s", async (_, answer, status) => {
    fetchMock.mockImplementation(answer);

    const res = await ask("path=/2025.json");

    expect(res.status).toBe(status);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});

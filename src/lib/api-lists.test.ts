import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  getCurrentDriverIds,
  getDriverStandings,
  getPitStops,
  latestSeasonWithData,
} from "./api";
import { invalidateCache } from "./fetch-api";

type Table = (rows: unknown[]) => object;

/** Behaves like Jolpica: 30 rows by default, never more than 100. */
function pagedApi(rows: unknown[], table: Table) {
  return vi.fn(async (input: string) => {
    const params = new URL(input).searchParams;
    const limit = Math.min(Number(params.get("limit") ?? 30), 100);
    const offset = Number(params.get("offset") ?? 0);
    const page = rows.slice(offset, offset + limit);
    return {
      ok: true,
      json: async () => ({
        MRData: { total: String(rows.length), ...table(page) },
      }),
    };
  });
}

describe("complete lists", () => {
  beforeEach(() => invalidateCache("/"));
  afterEach(() => vi.unstubAllGlobals());

  it("AC-FONE-001 returns every driver of a season with more than 100", async () => {
    const rows = Array.from({ length: 108 }, (_, i) => ({ position: `${i + 1}` }));
    vi.stubGlobal(
      "fetch",
      pagedApi(rows, (page) => ({
        StandingsTable: { StandingsLists: [{ DriverStandings: page }] },
      }))
    );

    const standings = await getDriverStandings("1953");

    expect(standings.map((s) => s.position)).toEqual(rows.map((r) => r.position));
  });

  it("AC-FONE-001 returns every current driver", async () => {
    const rows = Array.from({ length: 37 }, (_, i) => ({ driverId: `d${i}` }));
    vi.stubGlobal(
      "fetch",
      pagedApi(rows, (page) => ({ DriverTable: { Drivers: page } }))
    );

    const ids = await getCurrentDriverIds();

    expect(ids.size).toBe(37);
    expect(ids.has("d36")).toBe(true);
  });

  it("AC-FONE-001 returns every pit stop of a race with more than 100", async () => {
    const rows = Array.from({ length: 120 }, (_, i) => ({ stop: `${i}` }));
    vi.stubGlobal(
      "fetch",
      pagedApi(rows, (page) => ({ RaceTable: { Races: [{ PitStops: page }] } }))
    );

    expect(await getPitStops("2023", "13")).toHaveLength(120);
  });

  it("AC-FONE-001 returns an empty list when the season has no standings", async () => {
    vi.stubGlobal(
      "fetch",
      pagedApi([], () => ({ StandingsTable: { StandingsLists: [] } }))
    );

    expect(await getDriverStandings("2027")).toEqual([]);
  });
});

describe("latestSeasonWithData", () => {
  it("AC-FONE-003 falls back to the previous season when the year is empty", async () => {
    const load = vi.fn(async (year: string) => (year === "2026" ? ["row"] : []));

    expect(await latestSeasonWithData(load, "2027")).toEqual({
      year: "2026",
      data: ["row"],
    });
  });

  it("AC-FONE-003 keeps the requested season when it has data", async () => {
    const load = vi.fn(async () => ["row"]);

    expect((await latestSeasonWithData(load, "2026")).year).toBe("2026");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("AC-FONE-003 does not hide an error behind the previous season", async () => {
    const load = vi.fn().mockRejectedValue(new Error("API error: 500"));

    await expect(latestSeasonWithData(load, "2027")).rejects.toThrow("API error: 500");
    expect(load).toHaveBeenCalledTimes(1);
  });
});

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  getChampionStats,
  getDriverSeasons,
  getRaces,
  getSeasonLeader,
  getSeasonResults,
} from "./api";
import { getSeasonTopConstructor } from "./api-profiles";
import { LISTED_CHAMPIONS, loadChampions, loadConstructorTitles } from "./champion-updates";
import { CONSTRUCTOR_CHAMPIONS } from "./constructor-champions";
import { GREATEST_DRIVERS } from "./greatest";
import { loadGreatest } from "./greatest-updates";
import type { Driver, Race, RaceResult } from "./types";

vi.mock("./api");
vi.mock("./api-profiles");

const person = (driverId: string, givenName: string, familyName: string): Driver => ({
  driverId,
  givenName,
  familyName,
  nationality: "Test",
  dateOfBirth: "2000-01-01",
  url: `http://en.wikipedia.org/wiki/${givenName}_${familyName}`,
});
const piastri = person("piastri", "Oscar", "Piastri");
const race = (round: string, date: string) => ({ round, date }) as Race;

/** Season with a final race on 5 December, led by `leader` after `round`. */
function season(leader: Driver, round = "24") {
  vi.mocked(getRaces).mockResolvedValue([race("23", "2027-11-28"), race("24", "2027-12-05")]);
  vi.mocked(getSeasonLeader).mockResolvedValue({ round, driver: leader });
}

const on = (date: string) => vi.useFakeTimers({ now: new Date(date), toFake: ["Date"] });

beforeEach(() => void vi.resetAllMocks());
afterEach(() => void vi.useRealTimers());

describe("automatic champions", () => {
  it("AC-FONE-023 adds a new champion once the season is over", async () => {
    on("2027-12-06T08:00:00Z");
    season(piastri);

    const champions = await loadChampions();

    expect(champions.get("piastri")).toMatchObject({ titles: 1, years: [2027] });
    expect(champions.size).toBe(LISTED_CHAMPIONS.size + 1);
  });

  it("AC-FONE-023 adds a title to a listed champion", async () => {
    on("2027-12-06T08:00:00Z");
    season(person("max_verstappen", "Max", "Verstappen"));

    const champions = await loadChampions();

    expect(champions.get("max_verstappen")).toMatchObject({
      titles: 5,
      years: [2021, 2022, 2023, 2024, 2027],
    });
    expect(LISTED_CHAMPIONS.get("max_verstappen")?.titles).toBe(4);
  });

  it.each([
    ["mid-season", "2027-07-01T08:00:00Z", "12"],
    ["between the last sprint and the last race", "2027-12-04T20:00:00Z", "24"],
    ["on the day of the last race", "2027-12-05T20:00:00Z", "24"],
    ["while the last results are missing", "2027-12-06T08:00:00Z", "23"],
  ])("AC-FONE-023 crowns nobody %s", async (_, now, round) => {
    on(now);
    season(piastri, round);

    expect(await loadChampions()).toEqual(LISTED_CHAMPIONS);
  });

  it("AC-FONE-023 asks nothing while every finished season is listed", async () => {
    on("2026-12-29T08:00:00Z");

    expect(await loadChampions()).toEqual(LISTED_CHAMPIONS);
    expect(getRaces).not.toHaveBeenCalled();
  });
});

describe("constructors' titles", () => {
  it("AC-FONE-033 stores exactly one champion per season from 1958 to 2026", () => {
    const years = Object.values(CONSTRUCTOR_CHAMPIONS).flat().sort((a, b) => a - b);
    expect(years).toEqual(Array.from({ length: 69 }, (_, i) => 1958 + i));
  });

  it.each([
    ["once the season is over", "2027-12-06T08:00:00Z", "mclaren", true],
    ["but not before", "2027-12-04T20:00:00Z", "mclaren", false],
    ["and only to the winner", "2027-12-06T08:00:00Z", "ferrari", false],
  ])("AC-FONE-033 adds a title %s", async (_, now, id, added) => {
    on(now);
    season(piastri);
    vi.mocked(getSeasonTopConstructor).mockResolvedValue({ round: "24", id: "mclaren" });

    expect(await loadConstructorTitles(id)).toEqual([
      ...CONSTRUCTOR_CHAMPIONS[id],
      ...(added ? [2027] : []),
    ]);
  });
});

describe("Greatest Drivers figures", () => {
  const result = (driverId: string, position: string, grid: string) =>
    ({ position, grid, Driver: { driverId } }) as RaceResult;
  const stored = (id: string) => GREATEST_DRIVERS.find((d) => d.driverId === id)!;
  const career = { wins: 11, podiums: 22, poles: 9, races: 99 };

  it("AC-FONE-024 adds the results of later seasons to the stored figures", async () => {
    on("2027-05-01T08:00:00Z");
    vi.mocked(getSeasonResults).mockResolvedValue([
      result("hamilton", "1", "2"),
      result("norris", "2", "1"),
      result("hamilton", "3", "1"),
      result("hamilton", "14", "5"),
    ]);

    const drivers = await loadGreatest(LISTED_CHAMPIONS);

    const { wins, podiums, poles, races } = stored("hamilton");
    expect(drivers.find((d) => d.driverId === "hamilton")).toEqual({
      ...stored("hamilton"),
      wins: wins + 1,
      podiums: podiums + 2,
      poles: poles + 1,
      races: races + 3,
    });
    expect(drivers.find((d) => d.driverId === "senna")).toEqual(stored("senna"));
    expect(vi.mocked(getSeasonResults).mock.calls).toEqual([["2027"]]);
  });

  it("AC-FONE-024 asks nothing until a season after the stored ones", async () => {
    on("2026-12-29T08:00:00Z");

    expect(await loadGreatest(LISTED_CHAMPIONS)).toEqual(GREATEST_DRIVERS);
    expect(getSeasonResults).not.toHaveBeenCalled();
    expect(getChampionStats).not.toHaveBeenCalled();
  });

  it("AC-FONE-024 keeps the stored figures if the API fails", async () => {
    on("2027-05-01T08:00:00Z");
    vi.mocked(getSeasonResults).mockRejectedValue(new Error("busy"));

    expect(await loadGreatest(LISTED_CHAMPIONS)).toEqual(GREATEST_DRIVERS);
  });

  it("AC-FONE-024 shows a new champion with figures, or not at all", async () => {
    on("2027-12-06T08:00:00Z");
    const champion = { driverId: "piastri", titles: 1, years: [2027], driver: piastri };
    const champions = new Map([...LISTED_CHAMPIONS, ["piastri", champion]]);
    vi.mocked(getSeasonResults).mockResolvedValue([]);
    vi.mocked(getDriverSeasons).mockResolvedValue([{ season: "2023", url: "" }]);
    vi.mocked(getChampionStats).mockResolvedValue(career);

    expect((await loadGreatest(champions)).find((d) => d.driverId === "piastri")).toMatchObject({
      ...career,
      familyName: "Piastri",
      championshipYears: [2027],
      era: "2020s–present",
    });

    vi.mocked(getChampionStats).mockRejectedValue(new Error("busy"));
    expect((await loadGreatest(champions)).some((d) => d.driverId === "piastri")).toBe(false);
  });
});

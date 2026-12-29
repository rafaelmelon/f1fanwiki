import { fetchAll } from "./fetch-api";
import type { Driver, DriverStanding, Race, RaceResult } from "./types";

/** First season with sprints, which also award points. */
const FIRST_SPRINT_SEASON = 2021;

type RaceRows = Pick<Race, "round" | "raceName"> & {
  Results?: RaceResult[];
  SprintResults?: RaceResult[];
};

export interface DriverPoints {
  driver: Driver;
  /** Three letters, as shown on timing screens. */
  code: string;
  /** Points scored up to and including each round. */
  totals: number[];
  /** Points in the final standings, which may leave results out. */
  official: number;
}

export interface SeasonPoints {
  rounds: { round: string; raceName: string }[];
  drivers: DriverPoints[];
}

/** Races and sprints of a season. A race may come in two parts, one per page. */
export async function getScoringRaces(year: string): Promise<RaceRows[]> {
  const load = (kind: string) =>
    fetchAll<{ RaceTable: { Races: RaceRows[] } }, RaceRows>(
      `/${year}/${kind}.json`,
      (data) => data.RaceTable.Races
    );
  const lists = await Promise.all([
    load("results"),
    Number(year) >= FIRST_SPRINT_SEASON ? load("sprint") : [],
  ]);
  return lists.flat();
}

function driverCode(driver: Driver): string {
  const plain = driver.familyName.normalize("NFD").replace(/[^A-Za-z]/g, "");
  return driver.code ?? plain.slice(0, 3).toUpperCase();
}

/** Running points of the drivers in `standings` after every round. */
export function accumulatePoints(
  races: RaceRows[],
  standings: DriverStanding[]
): SeasonPoints {
  const names = new Map(races.map((r) => [r.round, r.raceName]));
  const rounds = [...names]
    .map(([round, raceName]) => ({ round, raceName }))
    .sort((a, b) => Number(a.round) - Number(b.round));

  const scored = new Map<string, number>();
  for (const race of races) {
    for (const result of [...(race.Results ?? []), ...(race.SprintResults ?? [])]) {
      const key = `${race.round}:${result.Driver.driverId}`;
      scored.set(key, (scored.get(key) ?? 0) + parseFloat(result.points));
    }
  }

  const drivers = standings.map(({ Driver: driver, points }) => {
    let total = 0;
    const totals = rounds.map(({ round }) => {
      total += scored.get(`${round}:${driver.driverId}`) ?? 0;
      return total;
    });
    return { driver, code: driverCode(driver), totals, official: parseFloat(points) };
  });
  return { rounds, drivers };
}

/** Points of a driver as text: old seasons awarded fractions. */
export function formatPoints(points: number): string {
  return String(Math.round(points * 100) / 100);
}

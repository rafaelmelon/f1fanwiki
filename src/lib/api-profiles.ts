import { fetchAll, fetchApi } from "./fetch-api";
import type { Circuit, Constructor, Driver, RaceWithResults, Season } from "./types";

type RaceTableData = { RaceTable: { Races: RaceWithResults[] } };

function getResults(path: string): Promise<RaceWithResults[]> {
  return fetchAll<RaceTableData, RaceWithResults>(path, (data) => data.RaceTable.Races);
}

/**
 * Different races in a list of results. The API's own total counts a car shared
 * by two drivers twice, which was common in the 1950s.
 */
export function countRaces(races: Pick<RaceWithResults, "season" | "round">[]): number {
  return new Set(races.map((r) => `${r.season}-${r.round}`)).size;
}

export async function getConstructor(id: string): Promise<Constructor | null> {
  const data = await fetchApi<{ ConstructorTable: { Constructors: Constructor[] } }>(
    `/constructors/${id}.json`
  );
  return data.ConstructorTable.Constructors[0] ?? null;
}

export function getConstructorSeasons(id: string): Promise<Season[]> {
  return fetchAll<{ SeasonTable: { Seasons: Season[] } }, Season>(
    `/constructors/${id}/seasons.json`,
    (data) => data.SeasonTable.Seasons
  );
}

/** Everyone who has raced for the constructor in the current season. */
export function getConstructorDrivers(id: string): Promise<Driver[]> {
  return fetchAll<{ DriverTable: { Drivers: Driver[] } }, Driver>(
    `/current/constructors/${id}/drivers.json`,
    (data) => data.DriverTable.Drivers
  );
}

/**
 * Races where the constructor got this result: the API's total minus the cars
 * counted twice. Drivers stopped sharing cars in the early 1960s, so for every
 * constructor all of those are within the first page, and one request is enough.
 */
async function countConstructorRaces(id: string, filter: string): Promise<number> {
  const data = await fetchApi<RaceTableData & { total: string }>(
    `/constructors/${id}/${filter}.json?limit=100&offset=0`
  );
  const races = data.RaceTable.Races;
  const results = races.reduce((sum, race) => sum + race.Results.length, 0);
  return parseInt(data.total, 10) - (results - countRaces(races));
}

export interface ConstructorStats {
  wins: number;
  podiums: number;
  poles: number;
}

export async function getConstructorStats(id: string): Promise<ConstructorStats> {
  const [wins, seconds, thirds, poles] = await Promise.all([
    countConstructorRaces(id, "results/1"),
    countConstructorRaces(id, "results/2"),
    countConstructorRaces(id, "results/3"),
    countConstructorRaces(id, "grid/1/results"),
  ]);
  return { wins, podiums: wins + seconds + thirds, poles };
}

/** Leading constructor of a season and the round the standings belong to. */
export async function getSeasonTopConstructor(
  year: string
): Promise<{ round: string; id: string } | null> {
  const data = await fetchApi<{
    StandingsTable: {
      StandingsLists: {
        round: string;
        ConstructorStandings: { position: string; Constructor: Constructor }[];
      }[];
    };
  }>(`/${year}/constructorStandings.json`);
  const list = data.StandingsTable.StandingsLists[0];
  const top = list?.ConstructorStandings.find((s) => s.position === "1");
  return top ? { round: list.round, id: top.Constructor.constructorId } : null;
}

export async function getCircuit(id: string): Promise<Circuit | null> {
  const data = await fetchApi<{ CircuitTable: { Circuits: Circuit[] } }>(`/circuits/${id}.json`);
  return data.CircuitTable.Circuits[0] ?? null;
}

/** Every race held at the circuit with its winner (two, if they shared the car). */
export function getCircuitWinners(id: string): Promise<RaceWithResults[]> {
  return getResults(`/circuits/${id}/results/1.json`);
}

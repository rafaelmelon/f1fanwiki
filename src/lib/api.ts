import type {
  Season,
  Race,
  RaceWithResults,
  DriverStanding,
  ConstructorStanding,
  Driver,
  Circuit,
  RaceResult,
  QualifyingResult,
  PitStop,
} from "./types";

import { fetchAll, fetchApi } from "./fetch-api";

export { invalidateCache } from "./fetch-api";

export function getSeasons(): Promise<Season[]> {
  return fetchAll<{ SeasonTable: { Seasons: Season[] } }, Season>(
    "/seasons.json",
    (data) => data.SeasonTable.Seasons
  );
}

export function getRaces(year: string): Promise<Race[]> {
  return fetchAll<{ RaceTable: { Races: Race[] } }, Race>(
    `/${year}.json`,
    (data) => data.RaceTable.Races
  );
}

/**
 * Loads a list for `year`, or for the season before it when the new season has
 * nothing published yet (every January).
 */
export async function latestSeasonWithData<T>(
  load: (year: string) => Promise<T[]>,
  year: string = new Date().getFullYear().toString()
): Promise<{ year: string; data: T[] }> {
  const data = await load(year);
  if (data.length > 0) return { year, data };
  const previous = (Number(year) - 1).toString();
  return { year: previous, data: await load(previous) };
}

export async function getRaceResults(
  year: string,
  round: string
): Promise<RaceWithResults | null> {
  const data = await fetchApi<{ RaceTable: { Races: RaceWithResults[] } }>(
    `/${year}/${round}/results.json?limit=100`
  );
  return data.RaceTable.Races[0] ?? null;
}

export function getDriverStandings(year: string): Promise<DriverStanding[]> {
  return fetchAll<
    { StandingsTable: { StandingsLists: { DriverStandings: DriverStanding[] }[] } },
    DriverStanding
  >(
    `/${year}/driverStandings.json`,
    (data) => data.StandingsTable.StandingsLists[0]?.DriverStandings
  );
}

export async function getConstructorStandings(
  year: string
): Promise<ConstructorStanding[]> {
  const data = await fetchApi<{
    StandingsTable: {
      StandingsLists: {
        ConstructorStandings: ConstructorStanding[];
      }[];
    };
  }>(`/${year}/constructorStandings.json`);
  return data.StandingsTable.StandingsLists[0]?.ConstructorStandings ?? [];
}

type DriverTableData = { DriverTable: { Drivers: Driver[] } };

export function getAllDrivers(): Promise<Driver[]> {
  return fetchAll<DriverTableData, Driver>(
    "/drivers.json",
    (data) => data.DriverTable.Drivers
  );
}

type CircuitTableData = { CircuitTable: { Circuits: Circuit[] } };

export function getAllCircuits(): Promise<Circuit[]> {
  return fetchAll<CircuitTableData, Circuit>(
    "/circuits.json",
    (data) => data.CircuitTable.Circuits
  );
}

export async function getCurrentCircuitIds(): Promise<Set<string>> {
  const circuits = await fetchAll<CircuitTableData, Circuit>(
    "/current/circuits.json",
    (data) => data.CircuitTable.Circuits
  );
  return new Set(circuits.map((c) => c.circuitId));
}

export async function getRace(
  year: string,
  round: string
): Promise<Race | null> {
  const data = await fetchApi<{ RaceTable: { Races: Race[] } }>(
    `/${year}/${round}.json`
  );
  return data.RaceTable.Races[0] ?? null;
}

export async function getQualifyingResults(
  year: string,
  round: string
): Promise<QualifyingResult[]> {
  const data = await fetchApi<{
    RaceTable: { Races: { QualifyingResults?: QualifyingResult[] }[] };
  }>(`/${year}/${round}/qualifying.json`);
  return data.RaceTable.Races[0]?.QualifyingResults ?? [];
}

export async function getSprintResults(
  year: string,
  round: string
): Promise<RaceResult[]> {
  const data = await fetchApi<{
    RaceTable: { Races: { SprintResults?: RaceResult[] }[] };
  }>(`/${year}/${round}/sprint.json`);
  return data.RaceTable.Races[0]?.SprintResults ?? [];
}

export function getPitStops(year: string, round: string): Promise<PitStop[]> {
  return fetchAll<{ RaceTable: { Races: { PitStops?: PitStop[] }[] } }, PitStop>(
    `/${year}/${round}/pitstops.json`,
    (data) => data.RaceTable.Races[0]?.PitStops
  );
}

export async function getDriver(driverId: string): Promise<Driver | null> {
  const data = await fetchApi<{ DriverTable: { Drivers: Driver[] } }>(
    `/drivers/${driverId}.json`
  );
  return data.DriverTable.Drivers[0] ?? null;
}

export async function getDriverSeasons(driverId: string): Promise<Season[]> {
  const data = await fetchApi<{ SeasonTable: { Seasons: Season[] } }>(
    `/drivers/${driverId}/seasons.json`
  );
  return data.SeasonTable.Seasons;
}

export async function getCurrentDriverIds(): Promise<Set<string>> {
  const drivers = await fetchAll<DriverTableData, Driver>(
    "/current/drivers.json",
    (data) => data.DriverTable.Drivers
  );
  return new Set(drivers.map((d) => d.driverId));
}

export interface DriverStats {
  races: number;
  wins: number;
  podiums: number;
  seasons: number;
}

export async function getDriverStats(driverId: string): Promise<DriverStats> {
  const [racesData, winsData, p2Data, p3Data, seasonsData] = await Promise.all([
    fetchApi<{ total: string }>(`/drivers/${driverId}/results.json?limit=0`),
    fetchApi<{ total: string }>(`/drivers/${driverId}/results/1.json?limit=0`),
    fetchApi<{ total: string }>(`/drivers/${driverId}/results/2.json?limit=0`),
    fetchApi<{ total: string }>(`/drivers/${driverId}/results/3.json?limit=0`),
    fetchApi<{ SeasonTable: { Seasons: Season[] } }>(
      `/drivers/${driverId}/seasons.json`
    ),
  ]);

  const wins = parseInt(winsData.total, 10);
  const p2 = parseInt(p2Data.total, 10);
  const p3 = parseInt(p3Data.total, 10);

  return {
    races: parseInt(racesData.total, 10),
    wins,
    podiums: wins + p2 + p3,
    seasons: seasonsData.SeasonTable.Seasons.length,
  };
}

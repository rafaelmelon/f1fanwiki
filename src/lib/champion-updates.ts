import { getRaces, getSeasonLeader } from "./api";
import { getSeasonTopConstructor } from "./api-profiles";
import { LAST_LISTED_SEASON, WORLD_CHAMPIONS, type ChampionRecord } from "./champions";
import { CONSTRUCTOR_CHAMPIONS } from "./constructor-champions";
import type { Driver } from "./types";

export interface Champion extends ChampionRecord {
  /** Personal details, only for champions read from the API. */
  driver?: Driver;
}

export type Champions = ReadonlyMap<string, Champion>;

export const LISTED_CHAMPIONS: Champions = new Map(WORLD_CHAMPIONS.map((c) => [c.driverId, c]));

/**
 * Last round of a season, or null while it is not over. Comparing it with the
 * standings' round is not enough: a sprint updates them the day before the race.
 */
async function finalRound(year: number): Promise<string | null> {
  const lastRace = (await getRaces(`${year}`)).at(-1);
  const today = new Date().toISOString().slice(0, 10);
  return lastRace && lastRace.date < today ? lastRace.round : null;
}

/** Leader of the final standings, or null while there are none. */
async function seasonChampion<T extends { round: string }>(
  year: number,
  getLeader: (year: string) => Promise<T | null>
): Promise<T | null> {
  const round = await finalRound(year);
  if (!round) return null;
  const leader = await getLeader(`${year}`);
  return leader?.round === round ? leader : null;
}

function unlistedSeasons(): number[] {
  const count = Math.max(0, new Date().getUTCFullYear() - LAST_LISTED_SEASON);
  return Array.from({ length: count }, (_, i) => LAST_LISTED_SEASON + 1 + i);
}

/** Years in which a constructor won the championship. */
export async function loadConstructorTitles(id: string): Promise<number[]> {
  const years = [...(CONSTRUCTOR_CHAMPIONS[id] ?? [])];
  for (const year of unlistedSeasons()) {
    const champion = await seasonChampion(year, getSeasonTopConstructor);
    if (champion?.id === id) years.push(year);
  }
  return years;
}

/** Adds the champions of the seasons that ended after the listed ones. */
export async function loadChampions(): Promise<Champions> {
  const champions = new Map(LISTED_CHAMPIONS);

  for (const year of unlistedSeasons()) {
    const driver = (await seasonChampion(year, getSeasonLeader))?.driver;
    if (!driver) continue;
    const years = [...(champions.get(driver.driverId)?.years ?? []), year];
    champions.set(driver.driverId, {
      driverId: driver.driverId,
      titles: years.length,
      years,
      driver,
    });
  }
  return champions;
}

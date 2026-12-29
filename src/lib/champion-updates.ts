import { getRaces, getSeasonLeader } from "./api";
import { LAST_LISTED_SEASON, WORLD_CHAMPIONS, type ChampionRecord } from "./champions";
import type { Driver } from "./types";

export interface Champion extends ChampionRecord {
  /** Personal details, only for champions read from the API. */
  driver?: Driver;
}

export type Champions = ReadonlyMap<string, Champion>;

export const LISTED_CHAMPIONS: Champions = new Map(WORLD_CHAMPIONS.map((c) => [c.driverId, c]));

/**
 * Champion of a season, or null while it is not over. Leading after the last
 * round is not enough: a sprint updates the standings the day before the race.
 */
async function seasonChampion(year: number): Promise<Driver | null> {
  const lastRace = (await getRaces(`${year}`)).at(-1);
  const today = new Date().toISOString().slice(0, 10);
  if (!lastRace || lastRace.date >= today) return null;

  const leader = await getSeasonLeader(`${year}`);
  return leader?.round === lastRace.round ? leader.driver : null;
}

/** Adds the champions of the seasons that ended after the listed ones. */
export async function loadChampions(): Promise<Champions> {
  const champions = new Map(LISTED_CHAMPIONS);
  const thisYear = new Date().getUTCFullYear();

  for (let year = LAST_LISTED_SEASON + 1; year <= thisYear; year++) {
    const driver = await seasonChampion(year);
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

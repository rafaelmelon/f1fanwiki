import { getChampionStats, getDriverSeasons, getSeasonResults } from "./api";
import type { Champion, Champions } from "./champion-updates";
import { LAST_LISTED_SEASON } from "./champions";
import { GREATEST_DRIVERS, type GreatestDriver } from "./greatest";
import type { RaceResult } from "./types";

const STILL_RACING = "–present";

/** A champion crowned after the stored list, before their figures are known. */
function newcomer({ driverId, titles, years, driver }: Champion): GreatestDriver | null {
  if (!driver) return null;
  return {
    driverId,
    givenName: driver.givenName,
    familyName: driver.familyName,
    nationality: driver.nationality,
    titles,
    championshipYears: years,
    wins: 0,
    podiums: 0,
    poles: 0,
    races: 0,
    era: STILL_RACING,
    wikipediaTitle: decodeURIComponent(driver.url.split("/wiki/")[1] ?? "") || undefined,
  };
}

type Figures = Pick<GreatestDriver, "races" | "wins" | "podiums" | "poles">;

function figuresOf(driverId: string, results: RaceResult[]): Figures {
  const own = results.filter((r) => r.Driver.driverId === driverId);
  return {
    races: own.length,
    wins: own.filter((r) => r.position === "1").length,
    podiums: own.filter((r) => Number(r.position) <= 3).length,
    poles: own.filter((r) => r.grid === "1").length,
  };
}

/** Results of every season that is not in the stored figures yet. */
async function resultsSinceStored(): Promise<RaceResult[]> {
  const seasons: Promise<RaceResult[]>[] = [];
  for (let year = LAST_LISTED_SEASON + 1; year <= new Date().getUTCFullYear(); year++) {
    seasons.push(getSeasonResults(`${year}`));
  }
  return (await Promise.all(seasons)).flat();
}

async function withCareer(driver: GreatestDriver): Promise<GreatestDriver | null> {
  try {
    const [stats, seasons] = await Promise.all([
      getChampionStats(driver.driverId),
      getDriverSeasons(driver.driverId),
    ]);
    const decade = seasons[0].season.slice(0, 3);
    return { ...driver, ...stats, era: `${decade}0s${STILL_RACING}` };
  } catch {
    return null;
  }
}

/**
 * Greatest Drivers brought up to date: the stored figures plus the results of
 * later seasons, and the whole career of champions who were not stored. If the
 * API fails, stored figures stay and new champions are left out.
 */
export async function loadGreatest(champions: Champions): Promise<GreatestDriver[]> {
  const stored = new Set(GREATEST_DRIVERS.map((d) => d.driverId));
  const newcomers = [...champions.values()]
    .filter((c) => !stored.has(c.driverId))
    .map(newcomer)
    .filter((d) => d !== null);

  const [results, careers] = await Promise.all([
    resultsSinceStored().catch(() => []),
    Promise.all(newcomers.map(withCareer)),
  ]);

  const listed = GREATEST_DRIVERS.map((d) => {
    const { titles, years } = champions.get(d.driverId)!;
    const recent = figuresOf(d.driverId, results);
    return {
      ...d,
      titles,
      championshipYears: years,
      races: d.races + recent.races,
      wins: d.wins + recent.wins,
      podiums: d.podiums + recent.podiums,
      poles: d.poles + recent.poles,
    };
  });
  return [...listed, ...careers.filter((d) => d !== null)];
}

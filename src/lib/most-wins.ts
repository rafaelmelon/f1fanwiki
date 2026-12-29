import type { RaceWithResults } from "./types";

export interface WinCount {
  id: string;
  name: string;
  wins: number;
}

function ranking(entries: { id: string; name: string }[]): WinCount[] {
  const counts = new Map<string, WinCount>();
  for (const { id, name } of entries) {
    const wins = (counts.get(id)?.wins ?? 0) + 1;
    counts.set(id, { id, name, wins });
  }
  return [...counts.values()].sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name));
}

export function driversByWins(races: RaceWithResults[]): WinCount[] {
  return ranking(
    races.flatMap((race) =>
      race.Results.map(({ Driver: d }) => ({
        id: d.driverId,
        name: `${d.givenName} ${d.familyName}`,
      }))
    )
  );
}

/** A car shared by two drivers is one win for its constructor. */
export function constructorsByWins(races: RaceWithResults[]): WinCount[] {
  return ranking(
    races.flatMap((race) => {
      const teams = race.Results.map((r) => r.Constructor);
      return [...new Map(teams.map((t) => [t.constructorId, t.name]))].map(([id, name]) => ({
        id,
        name,
      }));
    })
  );
}

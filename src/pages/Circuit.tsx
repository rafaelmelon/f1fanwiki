import { useMemo } from "react";
import { useParams } from "react-router-dom";
import BackLink from "@/components/BackLink";
import ConstructorLink from "@/components/ConstructorLink";
import ErrorMessage from "@/components/ErrorMessage";
import Loader from "@/components/Loader";
import StatCards from "@/components/StatCards";
import TextLink from "@/components/TextLink";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import WikipediaLink from "@/components/WikipediaLink";
import { countRaces, getCircuit, getCircuitWinners } from "@/lib/api-profiles";
import { constructorsByWins, driversByWins, type WinCount } from "@/lib/most-wins";
import type { RaceWithResults } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

const RANKING_SIZE = 5;

function MostWins({ title, path, ranking }: { title: string; path: string; ranking: WinCount[] }) {
  const shown = ranking.slice(0, RANKING_SIZE);
  const lowest = shown.at(-1)?.wins ?? 0;
  const tied = ranking.slice(RANKING_SIZE).filter((entry) => entry.wins === lowest).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2 text-sm">
          {shown.map((entry) => (
            <li key={entry.id} className="flex justify-between gap-4">
              <TextLink to={`${path}/${entry.id}`}>{entry.name}</TextLink>
              <span className="font-semibold tabular-nums">{entry.wins}</span>
            </li>
          ))}
        </ol>
        {tied > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            and {tied} more with {lowest} {lowest === 1 ? "win" : "wins"}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Winners({ races }: { races: RaceWithResults[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-14">Year</TableHead>
          <TableHead className="hidden sm:table-cell">Race</TableHead>
          <TableHead>Winner</TableHead>
          <TableHead>Team</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...races].reverse().map((race) => {
          const to = `/season/${race.season}/race/${race.round}`;
          return (
            <TableRow key={`${race.season}-${race.round}`}>
              <TableCell className="tabular-nums">
                <TextLink to={to} aria-label={`${race.season} ${race.raceName}`}>
                  {race.season}
                </TextLink>
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <TextLink to={to}>{race.raceName}</TextLink>
              </TableCell>
              <TableCell>
                {race.Results.map(({ Driver: d }) => (
                  <TextLink key={d.driverId} to={`/driver/${d.driverId}`} className="block">
                    {d.givenName} {d.familyName}
                  </TextLink>
                ))}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {race.Results[0] && <ConstructorLink team={race.Results[0].Constructor} />}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export default function Circuit() {
  const id = useParams<{ circuitId: string }>().circuitId!;

  const { data: circuit, loading: cl, error: ce } = useFetch(() => getCircuit(id), [id]);
  const { data: races, loading: rl, error: re } = useFetch(() => getCircuitWinners(id), [id]);

  usePageTitle(circuit?.circuitName ?? "Circuit");

  const drivers = useMemo(() => driversByWins(races ?? []), [races]);
  const teams = useMemo(() => constructorsByWins(races ?? []), [races]);

  const loading = cl || rl;
  const error = ce || re;

  return (
    <div>
      <BackLink to="/circuits">All Circuits</BackLink>

      {error && <ErrorMessage message={error} />}
      {loading && <Loader />}

      {!loading && !error && circuit && races && (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-bold">{circuit.circuitName}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {circuit.Location.locality}, {circuit.Location.country}
            </p>
            <WikipediaLink url={circuit.url} />
          </div>

          {races.length === 0 ? (
            <p className="text-muted-foreground">No races held here yet.</p>
          ) : (
            <>
              <StatCards
                stats={[
                  { label: "Races", value: countRaces(races) },
                  { label: "First Race", value: races[0].season },
                  { label: "Latest Race", value: races.at(-1)?.season },
                  { label: "Different Winners", value: drivers.length },
                ]}
              />
              <div className="mb-8 grid items-start gap-6 sm:grid-cols-2">
                <MostWins title="Most Wins: Drivers" path="/driver" ranking={drivers} />
                <MostWins title="Most Wins: Constructors" path="/constructor" ranking={teams} />
              </div>
              <h2 className="mb-4 text-lg font-bold">Winners</h2>
              <Winners races={races} />
            </>
          )}
        </>
      )}

      {!loading && !error && !circuit && (
        <p className="text-muted-foreground">Circuit not found.</p>
      )}
    </div>
  );
}

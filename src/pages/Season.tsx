import type { ReactNode } from "react";
import { useParams } from "react-router-dom";
import BackLink from "@/components/BackLink";
import SeasonPoints from "@/components/season/SeasonPoints";
import ErrorMessage from "@/components/ErrorMessage";
import { ConstructorStandingsTable, DriverStandingsTable } from "@/components/StandingsTable";
import TableSkeleton from "@/components/TableSkeleton";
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
import { getConstructorStandings, getDriverStandings, getRaces } from "@/lib/api";
import type { ConstructorStanding, DriverStanding, Race } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

function StandingsCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Calendar({ year, races }: { year: string; races: Race[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">Rd</TableHead>
          <TableHead>Race</TableHead>
          <TableHead className="hidden sm:table-cell">Circuit</TableHead>
          <TableHead className="text-right">Date</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {races.map((r) => (
          <TableRow key={r.round}>
            <TableCell className="text-muted-foreground tabular-nums">{r.round}</TableCell>
            <TableCell>
              <TextLink to={`/season/${year}/race/${r.round}`}>{r.raceName}</TextLink>
            </TableCell>
            <TableCell className="hidden text-muted-foreground sm:table-cell">
              <TextLink to={`/circuit/${r.Circuit.circuitId}`}>
                {r.Circuit.Location.locality}, {r.Circuit.Location.country}
              </TextLink>
            </TableCell>
            <TableCell className="text-right whitespace-nowrap text-muted-foreground">
              {new Date(r.date).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function Season() {
  const { year } = useParams<{ year: string }>();
  usePageTitle(`${year} Season`);

  const { data: races, loading: rl, error: re } = useFetch<Race[]>(
    () => getRaces(year!),
    [year]
  );
  const { data: drivers, loading: dl, error: de } = useFetch<DriverStanding[]>(
    () => getDriverStandings(year!),
    [year]
  );
  const { data: constructors, loading: cl, error: ce } = useFetch<ConstructorStanding[]>(
    () => getConstructorStandings(year!),
    [year]
  );

  const loading = rl || dl || cl;
  const error = re || de || ce;

  return (
    <div>
      <BackLink to="/seasons">All Seasons</BackLink>
      <h1 className="mb-6 text-2xl font-bold">{year} Season</h1>

      {error && <ErrorMessage message={error} />}
      {loading && <TableSkeleton rows={16} />}

      {!loading && !error && (
        <div className="space-y-8">
          <section>
            <h2 className="mb-4 text-lg font-bold">Race Calendar</h2>
            {races && <Calendar year={year!} races={races} />}
          </section>

          {drivers && drivers.length > 0 && (
            <section>
              <h2 className="mb-4 text-lg font-bold">Points by Race</h2>
              <SeasonPoints year={year!} standings={drivers} />
            </section>
          )}

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <StandingsCard title="Driver Championship">
              {drivers && <DriverStandingsTable standings={drivers} />}
            </StandingsCard>
            <StandingsCard title="Constructor Championship">
              {constructors && constructors.length > 0 ? (
                <ConstructorStandingsTable standings={constructors} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  No constructor standings for this season.
                </p>
              )}
            </StandingsCard>
          </div>
        </div>
      )}
    </div>
  );
}

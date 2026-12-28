import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import ErrorMessage from "@/components/ErrorMessage";
import SectionLinks from "@/components/SectionLinks";
import { ConstructorStandingsTable, DriverStandingsTable } from "@/components/StandingsTable";
import TableSkeleton from "@/components/TableSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getConstructorStandings,
  getDriverStandings,
  getRaces,
  latestSeasonWithData,
} from "@/lib/api";
import type { ConstructorStanding, DriverStanding, Race } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

interface SeasonData<T> {
  year: string;
  data: T[];
}

function NextRaceCard({ races }: { races: Race[] }) {
  const now = new Date();
  const next = races.find((r) => new Date(`${r.date}T${r.time ?? "00:00:00Z"}`) > now);
  if (!next) return null;

  const raceDate = new Date(`${next.date}T${next.time ?? "00:00:00Z"}`);

  return (
    <Link to={`/season/${next.season}/race/${next.round}`} className="group block rounded-xl">
      <Card className="transition-colors group-hover:border-primary/50">
        <CardContent>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium tracking-wider text-primary uppercase">Next Race</p>
            <span className="text-xs text-muted-foreground">View weekend &rarr;</span>
          </div>
          <h2 className="mt-1 text-lg font-bold">{next.raceName}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {next.Circuit.circuitName} &middot; {next.Circuit.Location.locality},{" "}
            {next.Circuit.Location.country}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {raceDate.toLocaleDateString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}

function StandingsCard({
  title,
  year,
  children,
}: {
  title: string;
  year: string | undefined;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {year && (
          <CardAction>
            <Button asChild variant="link" size="xs" className="h-4 px-0">
              <Link to={`/season/${year}`}>View all</Link>
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default function Home() {
  const { data: driverSeason, loading: dl, error: de } = useFetch<SeasonData<DriverStanding>>(
    () => latestSeasonWithData(getDriverStandings)
  );
  const { data: constructorSeason, loading: cl, error: ce } = useFetch<
    SeasonData<ConstructorStanding>
  >(() => latestSeasonWithData(getConstructorStandings));
  const { data: calendar, loading: rl, error: re } = useFetch<SeasonData<Race>>(
    () => latestSeasonWithData(getRaces)
  );

  // The calendar can be a season ahead of the standings until the first race.
  const standingsYear = driverSeason?.year;
  usePageTitle(standingsYear ? `${standingsYear} Season` : null);

  const loading = dl || cl || rl;
  const error = de || ce || re;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">
          <span className="text-primary">F1</span> Wiki
        </h1>
        <p className="mt-1 min-h-6 text-muted-foreground">
          {standingsYear && `${standingsYear} Season`}
        </p>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="space-y-8">
        {!error && (
          <>
            {!loading && calendar && <NextRaceCard races={calendar.data} />}
            <div className="grid gap-6 md:grid-cols-2">
              <StandingsCard title="Driver Standings" year={driverSeason?.year}>
                {loading || !driverSeason ? (
                  <TableSkeleton />
                ) : (
                  <DriverStandingsTable standings={driverSeason.data} compact />
                )}
              </StandingsCard>
              <StandingsCard title="Constructor Standings" year={constructorSeason?.year}>
                {loading || !constructorSeason ? (
                  <TableSkeleton />
                ) : (
                  <ConstructorStandingsTable standings={constructorSeason.data} compact />
                )}
              </StandingsCard>
            </div>
          </>
        )}
        <SectionLinks latestYear={calendar?.year} />
      </div>
    </div>
  );
}

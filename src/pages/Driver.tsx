import { ExternalLink } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import BackLink from "@/components/BackLink";
import DriverLabels from "@/components/DriverLabels";
import DriverPhoto from "@/components/DriverPhoto";
import ErrorMessage from "@/components/ErrorMessage";
import Loader from "@/components/Loader";
import PinButton from "@/components/PinButton";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getCurrentDriverIds,
  getDriver,
  getDriverSeasons,
  getDriverStats,
  type DriverStats,
} from "@/lib/api";
import { getChampionRecord } from "@/lib/champions";
import type { Driver as DriverType, Season } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

const STATS: { label: string; key: keyof DriverStats }[] = [
  { label: "Races", key: "races" },
  { label: "Wins", key: "wins" },
  { label: "Podiums", key: "podiums" },
  { label: "Seasons", key: "seasons" },
];

function StatCards({ stats }: { stats: DriverStats | null }) {
  return (
    <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {STATS.map(({ label, key }) => (
        <Card key={key} className="gap-0 rounded-lg py-3 text-center">
          {stats ? (
            <p className="text-2xl font-bold tabular-nums">{stats[key]}</p>
          ) : (
            <Skeleton className="mx-auto h-8 w-16" />
          )}
          <p className="text-xs text-muted-foreground">{label}</p>
        </Card>
      ))}
    </div>
  );
}

export default function Driver() {
  const { driverId } = useParams<{ driverId: string }>();

  const { data: driver, loading: dl, error: de } = useFetch<DriverType | null>(
    () => getDriver(driverId!),
    [driverId]
  );
  const { data: seasons, loading: sl, error: se } = useFetch<Season[]>(
    () => getDriverSeasons(driverId!),
    [driverId]
  );
  const { data: stats, loading: stl, error: ste } = useFetch<DriverStats>(
    () => getDriverStats(driverId!),
    [driverId]
  );
  const { data: activeIds } = useFetch<Set<string>>(getCurrentDriverIds);

  usePageTitle(driver ? `${driver.givenName} ${driver.familyName}` : "Driver");

  const loading = dl || sl;
  const error = de || se;
  const champion = driverId ? getChampionRecord(driverId) : undefined;
  const isActive = activeIds?.has(driverId!) ?? false;

  const facts = driver
    ? [
        driver.nationality,
        driver.dateOfBirth && `Born ${driver.dateOfBirth}`,
        driver.permanentNumber && `#${driver.permanentNumber}`,
        driver.code,
      ].filter(Boolean)
    : [];

  return (
    <div>
      <BackLink to="/drivers">All Drivers</BackLink>

      {error && <ErrorMessage message={error} />}
      {loading && <Loader />}

      {!loading && !error && driver && (
        <>
          <div className="mb-6 flex items-start justify-between gap-4">
            <div className="flex gap-4">
              <DriverPhoto
                wikipediaUrl={driver.url}
                name={`${driver.givenName} ${driver.familyName}`}
                size="lg"
              />
              <div>
                <h1 className="text-2xl font-bold">
                  {driver.givenName} {driver.familyName}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">{facts.join(" · ")}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <DriverLabels
                    driverId={driver.driverId}
                    isActive={isActive}
                    wins={stats?.wins}
                  />
                  {champion && (
                    <span className="text-xs text-amber-400/70">
                      ({champion.years.join(", ")})
                    </span>
                  )}
                </div>
                <Button asChild variant="link" className="mt-2 h-auto p-0 has-[>svg]:px-0">
                  <a href={driver.url} target="_blank" rel="noopener noreferrer">
                    Wikipedia
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              </div>
            </div>
            <PinButton
              driver={{
                driverId: driver.driverId,
                givenName: driver.givenName,
                familyName: driver.familyName,
                code: driver.code,
                nationality: driver.nationality,
                url: driver.url,
              }}
            />
          </div>

          {ste ? <ErrorMessage message={ste} /> : <StatCards stats={stl ? null : stats} />}

          {seasons && seasons.length > 0 && (
            <section>
              <h2 className="mb-4 text-lg font-bold">Seasons ({seasons.length})</h2>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
                {[...seasons].reverse().map((s) => (
                  <Button key={s.season} asChild variant="outline" className="tabular-nums">
                    <Link to={`/season/${s.season}`}>{s.season}</Link>
                  </Button>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {!loading && !error && !driver && (
        <p className="text-muted-foreground">Driver not found.</p>
      )}
    </div>
  );
}

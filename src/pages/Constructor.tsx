import { Link, useParams } from "react-router-dom";
import BackLink from "@/components/BackLink";
import ErrorMessage from "@/components/ErrorMessage";
import Loader from "@/components/Loader";
import SeasonGrid from "@/components/SeasonGrid";
import StatCards from "@/components/StatCards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import WikipediaLink from "@/components/WikipediaLink";
import {
  getConstructor,
  getConstructorDrivers,
  getConstructorSeasons,
  getConstructorStats,
} from "@/lib/api-profiles";
import { loadConstructorTitles } from "@/lib/champion-updates";
import type { Driver } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

function CurrentDrivers({ drivers }: { drivers: Driver[] }) {
  return (
    <section className="mb-8">
      <h2 className="mb-4 text-lg font-bold">Drivers This Season</h2>
      <div className="flex flex-wrap gap-2">
        {drivers.map((d) => (
          <Button key={d.driverId} asChild variant="outline">
            <Link to={`/driver/${d.driverId}`}>
              {d.givenName} {d.familyName}
            </Link>
          </Button>
        ))}
      </div>
    </section>
  );
}

export default function Constructor() {
  const id = useParams<{ constructorId: string }>().constructorId!;

  const { data: team, loading: tl, error: te } = useFetch(() => getConstructor(id), [id]);
  const { data: seasons, loading: sl, error: se } = useFetch(
    () => getConstructorSeasons(id),
    [id]
  );
  const { data: titles, error: tie } = useFetch(() => loadConstructorTitles(id), [id]);
  const { data: stats, error: ste } = useFetch(() => getConstructorStats(id), [id]);
  const { data: drivers } = useFetch(() => getConstructorDrivers(id), [id]);

  usePageTitle(team?.name ?? "Constructor");

  const loading = tl || sl;
  const error = te || se;
  const statsError = ste || tie;
  const latest = seasons?.at(-1)?.season;

  return (
    <div>
      {latest ? (
        <BackLink to={`/season/${latest}`}>{latest} Season</BackLink>
      ) : (
        <BackLink to="/seasons">All Seasons</BackLink>
      )}

      {error && <ErrorMessage message={error} />}
      {loading && <Loader />}

      {!loading && !error && team && (
        <>
          <div className="mb-6">
            <h1 className="text-2xl font-bold">{team.name}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{team.nationality}</p>
            {titles && titles.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="gold">{titles.length}x Constructors' Champion</Badge>
                <span className="text-xs text-amber-400/70">({titles.join(", ")})</span>
              </div>
            )}
            <WikipediaLink url={team.url} />
          </div>

          {statsError ? (
            <ErrorMessage message={statsError} />
          ) : (
            <StatCards
              stats={[
                { label: "Titles", value: titles?.length },
                { label: "Wins", value: stats?.wins },
                { label: "Podiums", value: stats?.podiums },
                { label: "Poles", value: stats?.poles },
              ]}
            />
          )}

          {drivers && drivers.length > 0 && <CurrentDrivers drivers={drivers} />}
          {seasons && <SeasonGrid seasons={seasons} />}

          <p className="mt-6 text-xs text-muted-foreground">
            Poles count starts from first on the grid. The data source lists some teams under
            several names, one per engine or owner; each has its own page. The constructors'
            championship began in 1958.
          </p>
        </>
      )}

      {!loading && !error && !team && (
        <p className="text-muted-foreground">Constructor not found.</p>
      )}
    </div>
  );
}

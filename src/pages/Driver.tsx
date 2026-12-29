import { useParams } from "react-router-dom";
import BackLink from "@/components/BackLink";
import DriverLabels from "@/components/DriverLabels";
import DriverPhoto from "@/components/DriverPhoto";
import ErrorMessage from "@/components/ErrorMessage";
import Loader from "@/components/Loader";
import PinButton from "@/components/PinButton";
import SeasonGrid from "@/components/SeasonGrid";
import StatCards from "@/components/StatCards";
import WikipediaLink from "@/components/WikipediaLink";
import {
  getCurrentDriverIds,
  getDriver,
  getDriverSeasons,
  getDriverStats,
  type DriverStats,
} from "@/lib/api";
import type { Driver as DriverType, Season } from "@/lib/types";
import { useChampions } from "@/lib/useChampions";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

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
  const { data: stats, error: ste } = useFetch<DriverStats>(
    () => getDriverStats(driverId!),
    [driverId]
  );
  const { data: activeIds } = useFetch<Set<string>>(getCurrentDriverIds);

  usePageTitle(driver ? `${driver.givenName} ${driver.familyName}` : "Driver");

  const loading = dl || sl;
  const error = de || se;
  const champion = useChampions().get(driverId!);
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
                <WikipediaLink url={driver.url} />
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

          {ste ? (
            <ErrorMessage message={ste} />
          ) : (
            <StatCards
              stats={[
                { label: "Races", value: stats?.races },
                { label: "Wins", value: stats?.wins },
                { label: "Podiums", value: stats?.podiums },
                { label: "Seasons", value: stats?.seasons },
              ]}
            />
          )}

          {seasons && <SeasonGrid seasons={seasons} />}
        </>
      )}

      {!loading && !error && !driver && (
        <p className="text-muted-foreground">Driver not found.</p>
      )}
    </div>
  );
}

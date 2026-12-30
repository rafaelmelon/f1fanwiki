import { useCallback, useEffect, useState } from "react";
import { cn } from "cn";
import { Link } from "react-router-dom";
import DriverPhoto from "@/components/DriverPhoto";
import ErrorMessage from "@/components/ErrorMessage";
import Loader from "@/components/Loader";
import TextLink from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getComparisonStats, type ComparisonStats } from "@/lib/api";
import { getPinnedDrivers, unpinDriver, type PinnedDriver } from "@/lib/favorites";
import { usePageTitle } from "@/lib/usePageTitle";

const STAT_ROWS: { label: string; key: keyof ComparisonStats; unit?: "%" }[] = [
  { label: "Races", key: "races" },
  { label: "Wins", key: "wins" },
  { label: "Win %", key: "winRate", unit: "%" },
  { label: "Podiums", key: "podiums" },
  { label: "Poles", key: "poles" },
  { label: "Seasons", key: "seasons" },
];

interface DriverWithStats extends PinnedDriver {
  stats: ComparisonStats | null;
  loading: boolean;
}

export default function Compare() {
  usePageTitle("Compare Drivers");
  const [drivers, setDrivers] = useState<DriverWithStats[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [initialLoad, setInitialLoad] = useState(true);

  const loadDrivers = useCallback(async () => {
    const pinned = getPinnedDrivers();
    if (pinned.length === 0) {
      setDrivers([]);
      setInitialLoad(false);
      return;
    }

    setDrivers(pinned.map((d) => ({ ...d, stats: null, loading: true })));
    setError(null);

    for (const driver of pinned) {
      try {
        const stats = await getComparisonStats(driver.driverId);
        setDrivers((prev) =>
          prev.map((d) =>
            d.driverId === driver.driverId ? { ...d, stats, loading: false } : d
          )
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load stats");
        setDrivers((prev) =>
          prev.map((d) =>
            d.driverId === driver.driverId ? { ...d, loading: false } : d
          )
        );
      }
    }
    setInitialLoad(false);
  }, []);

  useEffect(() => {
    loadDrivers();
  }, [loadDrivers]);

  const handleRemove = (driverId: string) => {
    unpinDriver(driverId);
    setDrivers((prev) => prev.filter((d) => d.driverId !== driverId));
  };

  if (initialLoad && drivers.length === 0) {
    return <Loader />;
  }

  if (drivers.length === 0) {
    return (
      <div className="py-20 text-center">
        <h1 className="mb-4 text-2xl font-bold">Compare Drivers</h1>
        <p className="mb-6 text-muted-foreground">
          No drivers pinned yet. Pin drivers to compare them here.
        </p>
        <Button asChild>
          <Link to="/drivers">Choose drivers</Link>
        </Button>
      </div>
    );
  }

  const allLoaded = drivers.every((d) => !d.loading);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Compare Drivers</h1>

      {error && <ErrorMessage message={error} />}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="sm:w-28">
              <span className="sr-only">Statistic</span>
            </TableHead>
            {drivers.map((d) => (
              <TableHead key={d.driverId} className="h-auto py-4 text-center whitespace-normal">
                <div className="flex flex-col items-center gap-2">
                  {d.url && (
                    <DriverPhoto
                      wikipediaUrl={d.url}
                      name={`${d.givenName} ${d.familyName}`}
                      size="lg"
                    />
                  )}
                  <TextLink to={`/driver/${d.driverId}`} className="font-bold text-foreground">
                    {d.givenName} {d.familyName}
                  </TextLink>
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="text-muted-foreground">Nationality</TableCell>
            {drivers.map((d) => (
              <TableCell key={d.driverId} className="text-center">
                {d.nationality}
              </TableCell>
            ))}
          </TableRow>
          {STAT_ROWS.map(({ label, key, unit }) => {
            const best = Math.max(...drivers.map((d) => d.stats?.[key] ?? 0));
            return (
              <TableRow key={key}>
                <TableCell className="text-muted-foreground">{label}</TableCell>
                {drivers.map((d) => {
                  const value = d.stats?.[key];
                  const text = unit && value !== undefined ? `${value.toFixed(1)}${unit}` : value;
                  const isBest = allLoaded && best > 0 && value === best;
                  return (
                    <TableCell
                      key={d.driverId}
                      className={cn("text-center tabular-nums", isBest && "font-bold text-primary")}
                    >
                      {d.loading ? <Skeleton className="mx-auto h-5 w-10" /> : (text ?? "-")}
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
          <TableRow>
            <TableCell />
            {drivers.map((d) => (
              <TableCell key={d.driverId} className="text-center">
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground"
                  aria-label={`Remove ${d.givenName} ${d.familyName}`}
                  onClick={() => handleRemove(d.driverId)}
                >
                  Remove
                </Button>
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>

      <p className="mt-6 text-xs text-muted-foreground">
        Poles count starts from first on the grid.
      </p>
    </div>
  );
}

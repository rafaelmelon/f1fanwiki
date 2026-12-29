import { useMemo, useState } from "react";
import ErrorMessage from "@/components/ErrorMessage";
import PointsChart, { CHART_SERIES } from "@/components/season/PointsChart";
import PointsTable from "@/components/season/PointsTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { accumulatePoints, formatPoints, getScoringRaces } from "@/lib/season-points";
import type { DriverStanding } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";

/** Until then each driver dropped their worst results. */
const LAST_BEST_RESULTS_SEASON = 1990;

interface SeasonPointsProps {
  year: string;
  standings: DriverStanding[];
}

export default function SeasonPoints({ year, standings }: SeasonPointsProps) {
  const [showTable, setShowTable] = useState(false);
  const { data: races, loading, error } = useFetch(() => getScoringRaces(year), [year]);
  const points = useMemo(
    () => races && accumulatePoints(races, standings.slice(0, CHART_SERIES)),
    [races, standings]
  );

  if (error) return <ErrorMessage message={error} />;
  if (loading || !points) return <Skeleton className="h-96 rounded-xl" />;
  if (points.rounds.length === 0) {
    return <p className="text-sm text-muted-foreground">No races held yet.</p>;
  }

  const different = points.drivers.filter(
    (d) => formatPoints(d.totals[d.totals.length - 1]) !== formatPoints(d.official)
  );

  return (
    <Card>
      <CardContent>
        {showTable ? <PointsTable points={points} /> : <PointsChart points={points} />}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <p className="max-w-prose text-xs text-muted-foreground">
            Points scored by the leading {points.drivers.length} drivers.
            {different.length > 0 &&
              ` The official standings differ: ${different
                .map((d) => `${d.driver.familyName} ${formatPoints(d.official)}`)
                .join(", ")}.`}
            {different.length > 0 &&
              Number(year) <= LAST_BEST_RESULTS_SEASON &&
              " Until 1990 only each driver's best results counted."}
          </p>
          <Button variant="outline" size="sm" onClick={() => setShowTable(!showTable)}>
            {showTable ? "Show chart" : "Show table"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

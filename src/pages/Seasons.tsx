import { Link } from "react-router-dom";
import ErrorMessage from "@/components/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSeasons } from "@/lib/api";
import type { Season } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";

const gridClass = "grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8";

export default function Seasons() {
  usePageTitle("All Seasons");
  const { data: seasons, loading, error } = useFetch<Season[]>(getSeasons);

  const sorted = seasons ? [...seasons].sort((a, b) => +b.season - +a.season) : [];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">All Seasons</h1>

      {error && <ErrorMessage message={error} />}
      {loading && (
        <div role="status" aria-label="Loading" className={gridClass}>
          {Array.from({ length: 40 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      )}

      {!loading && !error && (
        <div className={gridClass}>
          {sorted.map((s) => (
            <Button
              key={s.season}
              asChild
              variant="outline"
              className="h-14 text-lg font-bold tabular-nums"
            >
              <Link to={`/season/${s.season}`}>{s.season}</Link>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

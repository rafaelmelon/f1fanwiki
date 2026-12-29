import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { Season } from "@/lib/types";

/** Links to every season, newest first. */
export default function SeasonGrid({ seasons }: { seasons: Season[] }) {
  if (seasons.length === 0) return null;

  return (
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
  );
}

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export interface Stat {
  label: string;
  /** Undefined while it loads. */
  value: string | number | undefined;
}

export default function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map(({ label, value }) => (
        <Card key={label} className="gap-0 rounded-lg py-3 text-center">
          {value === undefined ? (
            <Skeleton className="mx-auto h-8 w-16" />
          ) : (
            <p className="text-2xl font-bold tabular-nums">{value}</p>
          )}
          <p className="text-xs text-muted-foreground">{label}</p>
        </Card>
      ))}
    </div>
  );
}

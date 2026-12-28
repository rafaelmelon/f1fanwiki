import { Badge } from "@/components/ui/badge";
import { getChampionRecord } from "@/lib/champions";

interface DriverLabelsProps {
  driverId: string;
  isActive: boolean;
  wins?: number;
}

export default function DriverLabels({ driverId, isActive, wins }: DriverLabelsProps) {
  const champion = getChampionRecord(driverId);

  if (!isActive && !champion && !wins) return null;

  return (
    <span className="inline-flex flex-wrap gap-1">
      {isActive && <Badge variant="success">Active</Badge>}
      {champion && <Badge variant="gold">{champion.titles}x WDC</Badge>}
      {wins !== undefined && wins > 0 && (
        <Badge variant="info">
          {wins} {wins === 1 ? "victory" : "victories"}
        </Badge>
      )}
    </span>
  );
}

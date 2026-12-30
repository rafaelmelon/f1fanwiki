import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPoints, type SeasonPoints } from "@/lib/season-points";

/** The figures behind the points chart. */
export default function PointsTable({ points }: { points: SeasonPoints }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-8">Rd</TableHead>
          <TableHead className="hidden sm:table-cell">Race</TableHead>
          {points.drivers.map((d) => (
            <TableHead
              key={d.driver.driverId}
              className="text-right"
              title={`${d.driver.givenName} ${d.driver.familyName}`}
            >
              {d.code}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {points.rounds.map(({ round, raceName }, i) => (
          <TableRow key={round}>
            <TableCell className="text-muted-foreground tabular-nums">{round}</TableCell>
            <TableCell className="hidden sm:table-cell">{raceName}</TableCell>
            {points.drivers.map((d) => (
              <TableCell key={d.driver.driverId} className="text-right tabular-nums">
                {formatPoints(d.totals[i])}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

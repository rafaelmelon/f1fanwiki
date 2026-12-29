import ConstructorLink from "@/components/ConstructorLink";
import TextLink from "@/components/TextLink";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DriverStanding, ConstructorStanding } from "@/lib/types";

export function DriverStandingsTable({
  standings,
  compact = false,
}: {
  standings: DriverStanding[];
  compact?: boolean;
}) {
  const items = compact ? standings.slice(0, 10) : standings;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">#</TableHead>
          <TableHead>Driver</TableHead>
          {!compact && <TableHead className="hidden sm:table-cell">Team</TableHead>}
          <TableHead className="text-right">Pts</TableHead>
          <TableHead className="text-right">Wins</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((s) => (
          <TableRow key={s.Driver.driverId}>
            <TableCell className="text-muted-foreground tabular-nums">{s.position}</TableCell>
            <TableCell>
              <TextLink to={`/driver/${s.Driver.driverId}`}>
                {s.Driver.givenName} {s.Driver.familyName}
              </TextLink>
            </TableCell>
            {!compact && (
              <TableCell className="hidden text-muted-foreground sm:table-cell">
                {s.Constructors[0] && <ConstructorLink team={s.Constructors[0]} />}
              </TableCell>
            )}
            <TableCell className="text-right font-semibold tabular-nums">{s.points}</TableCell>
            <TableCell className="text-right tabular-nums">{s.wins}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function ConstructorStandingsTable({
  standings,
  compact = false,
}: {
  standings: ConstructorStanding[];
  compact?: boolean;
}) {
  const items = compact ? standings.slice(0, 10) : standings;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">#</TableHead>
          <TableHead>Constructor</TableHead>
          <TableHead className="text-right">Pts</TableHead>
          <TableHead className="text-right">Wins</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((s) => (
          <TableRow key={s.Constructor.constructorId}>
            <TableCell className="text-muted-foreground tabular-nums">{s.position}</TableCell>
            <TableCell>
              <ConstructorLink team={s.Constructor} />
            </TableCell>
            <TableCell className="text-right font-semibold tabular-nums">{s.points}</TableCell>
            <TableCell className="text-right tabular-nums">{s.wins}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

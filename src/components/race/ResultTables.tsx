import ConstructorLink from "@/components/ConstructorLink";
import TextLink from "@/components/TextLink";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Driver, PitStop, QualifyingResult, RaceResult } from "@/lib/types";

const mutedRight = "text-right text-muted-foreground tabular-nums";

function DriverLink({ driver }: { driver: Driver }) {
  return (
    <TextLink to={`/driver/${driver.driverId}`}>
      {driver.givenName} {driver.familyName}
    </TextLink>
  );
}

function Position({ result }: { result: RaceResult }) {
  if (result.positionText === "R") return <span className="text-primary">RET</span>;
  if (result.positionText === "D") return <span className="text-primary">DSQ</span>;
  if (/^\d+$/.test(result.positionText)) return result.position;
  return <span className="text-muted-foreground">{result.positionText}</span>;
}

/** Results of a race or a sprint. */
export function ResultsTable({ results }: { results: RaceResult[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">Pos</TableHead>
          <TableHead>Driver</TableHead>
          <TableHead className="hidden sm:table-cell">Team</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Grid</TableHead>
          <TableHead className="hidden text-right md:table-cell">Laps</TableHead>
          <TableHead className="text-right">Time</TableHead>
          <TableHead className="text-right">Pts</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map((r) => (
          <TableRow key={r.position + r.Driver.driverId}>
            <TableCell className="tabular-nums">
              <Position result={r} />
            </TableCell>
            <TableCell>
              <DriverLink driver={r.Driver} />
              {r.FastestLap?.rank === "1" && (
                <Badge
                  className="ml-2 bg-purple-500/15 text-purple-400"
                  title={`Fastest lap: ${r.FastestLap.Time?.time ?? ""}`}
                >
                  FL
                </Badge>
              )}
            </TableCell>
            <TableCell className="hidden text-muted-foreground sm:table-cell">
              <ConstructorLink team={r.Constructor} />
            </TableCell>
            <TableCell className={`hidden sm:table-cell ${mutedRight}`}>{r.grid}</TableCell>
            <TableCell className={`hidden md:table-cell ${mutedRight}`}>{r.laps}</TableCell>
            <TableCell className={mutedRight}>{r.Time?.time ?? r.status}</TableCell>
            <TableCell className="text-right font-semibold tabular-nums">
              {r.points !== "0" ? r.points : ""}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function QualifyingTable({ results }: { results: QualifyingResult[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">Pos</TableHead>
          <TableHead>Driver</TableHead>
          <TableHead className="hidden sm:table-cell">Team</TableHead>
          <TableHead className="text-right">Q1</TableHead>
          <TableHead className="hidden text-right sm:table-cell">Q2</TableHead>
          <TableHead className="text-right">Q3</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map((r) => (
          <TableRow key={r.position + r.Driver.driverId}>
            <TableCell className="tabular-nums">{r.position}</TableCell>
            <TableCell>
              <DriverLink driver={r.Driver} />
            </TableCell>
            <TableCell className="hidden text-muted-foreground sm:table-cell">
              <ConstructorLink team={r.Constructor} />
            </TableCell>
            <TableCell className={mutedRight}>{r.Q1 ?? "-"}</TableCell>
            <TableCell className={`hidden sm:table-cell ${mutedRight}`}>{r.Q2 ?? "-"}</TableCell>
            <TableCell className="text-right tabular-nums">{r.Q3 ?? "-"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** The API identifies pit stops by driver id only; names come from the race entries. */
export function PitStopsTable({ stops, drivers }: { stops: PitStop[]; drivers: Driver[] }) {
  const byId = new Map(drivers.map((d) => [d.driverId, d]));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Driver</TableHead>
          <TableHead className="text-right">Stop</TableHead>
          <TableHead className="text-right">Lap</TableHead>
          <TableHead className="text-right">Duration</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stops.map((s) => {
          const driver = byId.get(s.driverId);
          return (
            <TableRow key={s.driverId + s.stop}>
              <TableCell>
                {driver ? (
                  <DriverLink driver={driver} />
                ) : (
                  <TextLink to={`/driver/${s.driverId}`}>{s.driverId}</TextLink>
                )}
              </TableCell>
              <TableCell className={mutedRight}>{s.stop}</TableCell>
              <TableCell className={mutedRight}>{s.lap}</TableCell>
              <TableCell className="text-right tabular-nums">{s.duration}s</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

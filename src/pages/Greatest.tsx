import { useMemo, useState } from "react";
import DriverPhoto from "@/components/DriverPhoto";
import FilterSelect, { ALL } from "@/components/FilterSelect";
import PinButton from "@/components/PinButton";
import SearchInput from "@/components/SearchInput";
import SortableHeader from "@/components/SortableHeader";
import TextLink from "@/components/TextLink";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GREATEST_DRIVERS, wikipediaUrl, type GreatestDriver } from "@/lib/greatest";
import { loadGreatest } from "@/lib/greatest-updates";
import { useChampions } from "@/lib/useChampions";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";
import { useSort } from "@/lib/useSort";

type SortKey = "titles" | "wins" | "podiums" | "poles" | "races" | "name" | "winRate";

function TitleStars({ count }: { count: number }) {
  return (
    <span role="img" aria-label={`${count}`} className="text-xs whitespace-nowrap text-amber-400">
      <span className="sm:hidden">{count}★</span>
      <span className="hidden sm:inline">{"★".repeat(count)}</span>
    </span>
  );
}

function winRate(d: GreatestDriver): number {
  return d.races > 0 ? (d.wins / d.races) * 100 : 0;
}

export default function Greatest() {
  usePageTitle("Greatest Drivers");
  const { sort, headerProps } = useSort<SortKey>("titles", "desc");
  const [era, setEra] = useState(ALL);
  const [search, setSearch] = useState("");

  // The stored list shows at once; current figures replace it when they arrive.
  const champions = useChampions();
  const { data } = useFetch(() => loadGreatest(champions), [champions]);
  const drivers = data ?? GREATEST_DRIVERS;
  const eras = useMemo(() => [...new Set(drivers.map((d) => d.era))].sort(), [drivers]);

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = drivers.filter(
      (d) =>
        (era === ALL || d.era === era) &&
        `${d.givenName} ${d.familyName} ${d.nationality}`.toLowerCase().includes(q)
    );

    const dir = sort.dir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      switch (sort.key) {
        case "name":
          return a.familyName.localeCompare(b.familyName) * dir;
        case "titles":
          return (a.titles - b.titles || a.wins - b.wins) * dir;
        case "wins":
          return (a.wins - b.wins) * dir;
        case "podiums":
          return (a.podiums - b.podiums) * dir;
        case "poles":
          return (a.poles - b.poles) * dir;
        case "races":
          return (a.races - b.races) * dir;
        case "winRate":
          return (winRate(a) - winRate(b)) * dir;
        default:
          return 0;
      }
    });

    return list;
  }, [drivers, search, era, sort]);

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Greatest Drivers</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        All {drivers.length} Formula 1 World Champions ranked by career achievements
      </p>

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto]">
        <SearchInput
          label="Search champions"
          placeholder="Search by name or nationality..."
          value={search}
          onChange={setSearch}
        />
        <FilterSelect
          label="Era"
          allLabel="All Eras"
          value={era}
          options={eras.map((e) => ({ value: e, label: e }))}
          onChange={setEra}
        />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="hidden w-8 sm:table-cell">#</TableHead>
            <SortableHeader label="Driver" {...headerProps("name")} />
            <SortableHeader label="Titles" {...headerProps("titles")} />
            <SortableHeader label="Wins" {...headerProps("wins")} />
            <SortableHeader
              label="Podiums"
              {...headerProps("podiums")}
              className="hidden sm:table-cell"
            />
            <SortableHeader
              label="Poles"
              {...headerProps("poles")}
              className="hidden md:table-cell"
            />
            <SortableHeader
              label="Races"
              {...headerProps("races")}
              className="hidden md:table-cell"
            />
            <SortableHeader
              label="Win %"
              {...headerProps("winRate")}
              className="hidden lg:table-cell"
            />
            <TableHead className="hidden lg:table-cell">Championships</TableHead>
            <TableHead className="sm:w-16">
              <span className="sr-only">Compare</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                No drivers match your search.
              </TableCell>
            </TableRow>
          )}
          {sorted.map((d, i) => (
            <TableRow key={d.driverId}>
              <TableCell className="hidden text-xs text-muted-foreground tabular-nums sm:table-cell">
                {i + 1}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2 sm:gap-3">
                  <DriverPhoto
                    wikipediaUrl={wikipediaUrl(d)}
                    name={`${d.givenName} ${d.familyName}`}
                    size="sm"
                  />
                  <div>
                    <TextLink to={`/driver/${d.driverId}`} className="font-medium">
                      {d.givenName} {d.familyName}
                    </TextLink>
                    <div className="text-xs text-muted-foreground">{d.nationality}</div>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <TitleStars count={d.titles} />
              </TableCell>
              <TableCell className="font-semibold tabular-nums">{d.wins}</TableCell>
              <TableCell className="hidden tabular-nums sm:table-cell">{d.podiums}</TableCell>
              <TableCell className="hidden tabular-nums md:table-cell">{d.poles}</TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
                {d.races}
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
                {winRate(d).toFixed(1)}%
              </TableCell>
              <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                {d.championshipYears.join(", ")}
              </TableCell>
              <TableCell className="text-right">
                <PinButton
                  driver={{
                    driverId: d.driverId,
                    givenName: d.givenName,
                    familyName: d.familyName,
                    nationality: d.nationality,
                    url: wikipediaUrl(d),
                  }}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <p className="mt-6 text-xs text-muted-foreground">
        Figures of champions who still race are updated during the season; retired drivers are
        final. Active drivers' poles count starts from first on the grid.
      </p>
    </div>
  );
}

import { ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import ErrorMessage from "@/components/ErrorMessage";
import FilterSelect, { ALL } from "@/components/FilterSelect";
import SearchInput from "@/components/SearchInput";
import SortableHeader from "@/components/SortableHeader";
import TableSkeleton from "@/components/TableSkeleton";
import TextLink from "@/components/TextLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAllCircuits, getCurrentCircuitIds } from "@/lib/api";
import type { Circuit } from "@/lib/types";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";
import { useSort } from "@/lib/useSort";

type SortKey = "name" | "country" | "locality";

const STATUS_OPTIONS = [
  { value: "active", label: "Active (Current Calendar)" },
  { value: "historic", label: "Historic (No Longer Used)" },
];

const COMPARE: Record<SortKey, (a: Circuit, b: Circuit) => number> = {
  name: (a, b) => a.circuitName.localeCompare(b.circuitName),
  locality: (a, b) => a.Location.locality.localeCompare(b.Location.locality),
  country: (a, b) =>
    a.Location.country.localeCompare(b.Location.country) ||
    a.Location.locality.localeCompare(b.Location.locality),
};

function CircuitRow({ circuit: c, isActive }: { circuit: Circuit; isActive: boolean }) {
  return (
    <TableRow>
      <TableCell>
        <TextLink to={`/circuit/${c.circuitId}`} className="font-medium">
          {c.circuitName}
        </TextLink>
        {isActive && (
          <Badge variant="success" className="ml-2 sm:hidden">
            Active
          </Badge>
        )}
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        {isActive ? (
          <Badge variant="success">Active</Badge>
        ) : (
          <Badge variant="outline" className="text-muted-foreground">
            Historic
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground">{c.Location.locality}</TableCell>
      <TableCell className="text-muted-foreground">{c.Location.country}</TableCell>
      <TableCell className="hidden md:table-cell">
        <a
          href={`https://www.google.com/maps?q=${c.Location.lat},${c.Location.long}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-muted-foreground tabular-nums transition-colors hover:text-primary"
          title="Open in Google Maps"
        >
          {parseFloat(c.Location.lat).toFixed(2)}°, {parseFloat(c.Location.long).toFixed(2)}°
        </a>
      </TableCell>
      <TableCell className="text-right">
        <Button asChild variant="outline" size="xs" className="text-muted-foreground">
          <a
            href={c.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${c.circuitName} on Wikipedia`}
          >
            <span className="hidden sm:inline">Wikipedia</span>
            <ExternalLink />
          </a>
        </Button>
      </TableCell>
    </TableRow>
  );
}

export default function Circuits() {
  usePageTitle("Circuits");
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const { sort, headerProps } = useSort<SortKey>("name");

  const { data: circuits, loading, error } = useFetch<Circuit[]>(getAllCircuits);
  const { data: activeIds } = useFetch<Set<string>>(getCurrentCircuitIds);

  const countries = useMemo(
    () => [...new Set((circuits ?? []).map((c) => c.Location.country))].sort(),
    [circuits]
  );

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sign = sort.dir === "asc" ? 1 : -1;
    return (circuits ?? [])
      .filter((c) => {
        const { locality, country: place } = c.Location;
        if (![c.circuitName, locality, place].some((f) => f.toLowerCase().includes(q))) {
          return false;
        }
        if (country !== ALL && place !== country) return false;
        if (status === ALL) return true;
        return (activeIds?.has(c.circuitId) ?? false) === (status === "active");
      })
      .sort((a, b) => COMPARE[sort.key](a, b) * sign);
  }, [circuits, search, country, status, activeIds, sort]);

  const hasFilters = search !== "" || country !== ALL || status !== ALL;

  const clearFilters = () => {
    setSearch("");
    setCountry(ALL);
    setStatus(ALL);
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Circuits</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        All {circuits?.length ?? "..."} circuits that have hosted a Formula 1 race
      </p>

      <div className="mb-6 space-y-3">
        <SearchInput
          label="Search circuits"
          placeholder="Search by name, city, or country..."
          value={search}
          onChange={setSearch}
        />
        <div className="grid gap-3 sm:flex sm:flex-wrap">
          <FilterSelect
            label="Status"
            allLabel="All Circuits"
            value={status}
            options={STATUS_OPTIONS}
            onChange={setStatus}
          />
          <FilterSelect
            label="Country"
            allLabel="All Countries"
            value={country}
            options={countries.map((c) => ({ value: c, label: c }))}
            onChange={setCountry}
          />
          {hasFilters && (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorMessage message={error} />}
      {loading && <TableSkeleton rows={12} />}

      {!loading && !error && circuits && (
        <>
          <p className="mb-3 text-xs text-muted-foreground" role="status">
            {sorted.length} circuit{sorted.length !== 1 ? "s" : ""} found
            {sorted.length < circuits.length && ` (filtered from ${circuits.length})`}
          </p>

          <Table>
            <TableHeader>
              <TableRow>
                <SortableHeader label="Circuit" {...headerProps("name")} />
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                <SortableHeader label="City" {...headerProps("locality")} />
                <SortableHeader label="Country" {...headerProps("country")} />
                <TableHead className="hidden md:table-cell">Coordinates</TableHead>
                <TableHead className="text-right">Wiki</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No circuits match the current filters.
                  </TableCell>
                </TableRow>
              )}
              {sorted.map((c) => (
                <CircuitRow
                  key={c.circuitId}
                  circuit={c}
                  isActive={activeIds?.has(c.circuitId) ?? false}
                />
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}

import { useMemo, useState } from "react";
import DriverLabels from "@/components/DriverLabels";
import ErrorMessage from "@/components/ErrorMessage";
import FilterSelect from "@/components/FilterSelect";
import Pagination from "@/components/Pagination";
import PinButton from "@/components/PinButton";
import SearchInput from "@/components/SearchInput";
import SortableHeader from "@/components/SortableHeader";
import TableSkeleton from "@/components/TableSkeleton";
import TextLink from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAllDrivers, getCurrentDriverIds } from "@/lib/api";
import {
  NO_FILTERS,
  birthDecade,
  filterDrivers,
  sortDrivers,
  type DriverFilters,
  type DriverSortKey,
} from "@/lib/driver-list";
import type { Driver } from "@/lib/types";
import { useChampions } from "@/lib/useChampions";
import { useFetch } from "@/lib/useFetch";
import { usePageTitle } from "@/lib/usePageTitle";
import { useSort } from "@/lib/useSort";

const PAGE_SIZE = 50;

const STATUS_OPTIONS = [
  { value: "active", label: "Active Drivers" },
  { value: "champion", label: "World Champions" },
];

function uniqueSorted(values: (string | null | undefined)[]): string[] {
  return [...new Set(values.filter((v): v is string => !!v))].sort();
}

export default function Drivers() {
  usePageTitle("Drivers");
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<DriverFilters>(NO_FILTERS);
  const { sort, headerProps } = useSort<DriverSortKey>("name", "asc", () => setPage(1));

  const { data: allDrivers, loading, error } = useFetch<Driver[]>(getAllDrivers);
  const champions = useChampions();
  const { data: activeIds } = useFetch<Set<string>>(getCurrentDriverIds);

  const updateFilters = (change: Partial<DriverFilters>) => {
    setFilters((f) => ({ ...f, ...change }));
    setPage(1);
  };

  const nationalities = useMemo(
    () => uniqueSorted((allDrivers ?? []).map((d) => d.nationality)),
    [allDrivers]
  );
  const decades = useMemo(
    () => uniqueSorted((allDrivers ?? []).map(birthDecade)),
    [allDrivers]
  );
  const drivers = useMemo(
    () =>
      sortDrivers(
        filterDrivers(allDrivers ?? [], filters, activeIds, champions),
        sort.key,
        sort.dir
      ),
    [allDrivers, filters, activeIds, champions, sort]
  );

  const totalPages = Math.max(1, Math.ceil(drivers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = drivers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const hasFilters = (Object.keys(NO_FILTERS) as (keyof DriverFilters)[]).some(
    (key) => filters[key] !== NO_FILTERS[key]
  );

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Drivers</h1>

      <div className="mb-6 space-y-3">
        <SearchInput
          label="Search drivers"
          placeholder="Search by name, code, nationality, or number..."
          value={filters.search}
          onChange={(search) => updateFilters({ search })}
        />
        <div className="grid gap-3 sm:flex sm:flex-wrap">
          <FilterSelect
            label="Status"
            allLabel="All Status"
            value={filters.status}
            options={STATUS_OPTIONS}
            onChange={(status) => updateFilters({ status })}
          />
          <FilterSelect
            label="Nationality"
            allLabel="All Nationalities"
            value={filters.nationality}
            options={nationalities.map((n) => ({ value: n, label: n }))}
            onChange={(nationality) => updateFilters({ nationality })}
          />
          <FilterSelect
            label="Decade of birth"
            allLabel="All Decades (DOB)"
            value={filters.decade}
            options={decades.map((d) => ({ value: d, label: `${d}s` }))}
            onChange={(decade) => updateFilters({ decade })}
          />
          {hasFilters && (
            <Button variant="outline" onClick={() => updateFilters(NO_FILTERS)}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorMessage message={error} />}
      {loading && <TableSkeleton rows={12} />}

      {!loading && !error && allDrivers && (
        <>
          <p className="mb-3 text-xs text-muted-foreground" role="status">
            {drivers.length} driver{drivers.length !== 1 ? "s" : ""} found
            {drivers.length < allDrivers.length && ` (filtered from ${allDrivers.length})`}
          </p>

          <Table>
            <TableHeader>
              <TableRow>
                <SortableHeader label="Name" {...headerProps("name")} />
                <SortableHeader
                  label="Code"
                  {...headerProps("code")}
                  className="hidden lg:table-cell"
                />
                <TableHead className="hidden md:table-cell">Labels</TableHead>
                <SortableHeader label="Nationality" {...headerProps("nationality")} />
                <SortableHeader
                  label="DOB"
                  {...headerProps("dob")}
                  className="hidden sm:table-cell"
                />
                <SortableHeader
                  label="No."
                  {...headerProps("number")}
                  className="hidden sm:table-cell"
                  align="right"
                />
                <TableHead className="w-20">
                  <span className="sr-only">Compare</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paged.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No drivers match the current filters.
                  </TableCell>
                </TableRow>
              )}
              {paged.map((d) => {
                const labels = (
                  <DriverLabels
                    driverId={d.driverId}
                    isActive={activeIds?.has(d.driverId) ?? false}
                  />
                );
                return (
                  <TableRow key={d.driverId}>
                    <TableCell>
                      <TextLink to={`/driver/${d.driverId}`}>
                        {d.givenName} {d.familyName}
                      </TextLink>
                      <span className="ml-2 empty:hidden md:hidden">{labels}</span>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground lg:table-cell">
                      {d.code ?? "-"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{labels}</TableCell>
                    <TableCell className="text-muted-foreground">{d.nationality}</TableCell>
                    <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                      {d.dateOfBirth}
                    </TableCell>
                    <TableCell className="hidden text-right text-muted-foreground tabular-nums sm:table-cell">
                      {d.permanentNumber ?? "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <PinButton
                        driver={{
                          driverId: d.driverId,
                          givenName: d.givenName,
                          familyName: d.familyName,
                          code: d.code,
                          nationality: d.nationality,
                          url: d.url,
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

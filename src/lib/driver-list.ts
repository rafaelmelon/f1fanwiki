import { CHAMPION_DRIVER_IDS } from "./champions";
import type { Driver } from "./types";

/** Filter value that lets every driver through. */
const ALL = "all";

export type DriverSortKey = "name" | "code" | "nationality" | "dob" | "number";

export interface DriverFilters {
  search: string;
  status: string;
  nationality: string;
  decade: string;
}

export const NO_FILTERS: DriverFilters = {
  search: "",
  status: ALL,
  nationality: ALL,
  decade: ALL,
};

function compareDob(a: string | undefined, b: string | undefined): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
}

function compareNum(a: string | undefined, b: string | undefined): number {
  const na = a ? parseInt(a, 10) : Infinity;
  const nb = b ? parseInt(b, 10) : Infinity;
  return na - nb;
}

/** Decade of birth ("1990"), or null when the date is unknown. */
export function birthDecade(driver: Driver): string | null {
  if (!driver.dateOfBirth) return null;
  const year = parseInt(driver.dateOfBirth.slice(0, 4), 10);
  return (Math.floor(year / 10) * 10).toString();
}

export function filterDrivers(
  drivers: Driver[],
  filters: DriverFilters,
  activeIds: Set<string> | null
): Driver[] {
  const q = filters.search.trim().toLowerCase();

  return drivers.filter((d) => {
    if (q) {
      const fields = [
        `${d.givenName} ${d.familyName}`,
        d.nationality,
        d.code,
        d.permanentNumber,
      ];
      if (!fields.some((f) => f?.toLowerCase().includes(q))) return false;
    }
    if (filters.nationality !== ALL && d.nationality !== filters.nationality) return false;
    if (filters.status === "active" && !activeIds?.has(d.driverId)) return false;
    if (filters.status === "champion" && !CHAMPION_DRIVER_IDS.has(d.driverId)) return false;
    if (filters.decade !== ALL && birthDecade(d) !== filters.decade) return false;
    return true;
  });
}

export function sortDrivers(
  drivers: Driver[],
  key: DriverSortKey,
  dir: "asc" | "desc"
): Driver[] {
  const compare: Record<DriverSortKey, (a: Driver, b: Driver) => number> = {
    name: (a, b) =>
      a.familyName.localeCompare(b.familyName) || a.givenName.localeCompare(b.givenName),
    code: (a, b) => (a.code ?? "ZZZ").localeCompare(b.code ?? "ZZZ"),
    nationality: (a, b) => (a.nationality ?? "").localeCompare(b.nationality ?? ""),
    dob: (a, b) => compareDob(a.dateOfBirth, b.dateOfBirth),
    number: (a, b) => compareNum(a.permanentNumber, b.permanentNumber),
  };
  const sign = dir === "asc" ? 1 : -1;
  return [...drivers].sort((a, b) => compare[key](a, b) * sign);
}

import { describe, it, expect } from "vitest";
import { LISTED_CHAMPIONS } from "./champion-updates";
import { WORLD_CHAMPIONS } from "./champions";
import { GREATEST_DRIVERS } from "./greatest";

describe("champions data", () => {
  it("AC-FONE-002 has exactly one champion for every season from 1950 to 2026", () => {
    const years = WORLD_CHAMPIONS.flatMap((c) => c.years).sort((a, b) => a - b);
    expect(years).toEqual(Array.from({ length: 77 }, (_, i) => 1950 + i));
  });

  it("AC-FONE-002 lists the same champions and years on Greatest Drivers", () => {
    const summary = (id: string, titles: number, years: number[]) =>
      `${id}:${titles}:${years.join(",")}`;
    expect(
      GREATEST_DRIVERS.map((d) => summary(d.driverId, d.titles, d.championshipYears)).sort()
    ).toEqual(WORLD_CHAMPIONS.map((c) => summary(c.driverId, c.titles, c.years)).sort());
  });

  it("AC-FONE-002 counts one title per championship year", () => {
    for (const c of WORLD_CHAMPIONS) expect(c.titles, c.driverId).toBe(c.years.length);
  });

  // Ids as published by the API: the obvious guess is another driver or nobody.
  it.each([
    ["hill", "Graham", 1968],
    ["rosberg", "Nico", 2016],
    ["keke_rosberg", "Keke", 1982],
    ["mario_andretti", "Mario", 1978],
  ])("AC-FONE-002 links %s to %s, champion in %i", (id, givenName, year) => {
    expect(GREATEST_DRIVERS.find((d) => d.driverId === id)?.givenName).toBe(givenName);
    expect(LISTED_CHAMPIONS.get(id)?.years).toContain(year);
  });
});

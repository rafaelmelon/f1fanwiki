import { describe, it, expect } from "vitest";
import { axisTicks, spreadLabels } from "./chart-scale";
import { accumulatePoints, formatPoints } from "./season-points";
import type { DriverStanding, RaceResult } from "./types";

const driver = (driverId: string, familyName: string, code?: string) => ({
  driverId,
  familyName,
  givenName: "",
  code,
});
const row = (driverId: string, points: string) =>
  ({ points, Driver: { driverId } }) as RaceResult;
const standing = (d: object, points: string) => ({ Driver: d, points }) as DriverStanding;

describe("season points", () => {
  const standings = [
    standing(driver("max", "Verstappen", "VER"), "41"),
    standing(driver("perez", "Pérez"), "20.5"),
  ];

  it("AC-FONE-040 adds races and sprints round by round, and carries points forward", () => {
    const points = accumulatePoints(
      [
        { round: "10", raceName: "Late", Results: [row("perez", "2.5")] },
        { round: "1", raceName: "First", Results: [row("max", "25"), row("perez", "18")] },
        { round: "2", raceName: "Second", Results: [row("other", "25"), row("max", "8")] },
        { round: "2", raceName: "Second", SprintResults: [row("max", "8")] },
      ],
      standings
    );

    expect(points.rounds.map((r) => r.round)).toEqual(["1", "2", "10"]);
    expect(points.drivers.map((d) => d.totals)).toEqual([
      [25, 41, 41],
      [18, 18, 20.5],
    ]);
    expect(points.drivers.map((d) => d.code)).toEqual(["VER", "PER"]);
  });

  it("AC-FONE-040 joins a race split between two pages", () => {
    const points = accumulatePoints(
      [
        { round: "1", raceName: "First", Results: [row("max", "25")] },
        { round: "1", raceName: "First", Results: [row("perez", "1")] },
      ],
      standings
    );

    expect(points.rounds).toHaveLength(1);
    expect(points.drivers.map((d) => d.totals)).toEqual([[25], [1]]);
  });

  it("AC-FONE-041 writes fractions of a point without rounding noise", () => {
    expect(formatPoints(8.14 + 1 / 7)).toBe("8.28");
    expect(formatPoints(0.1 + 0.2)).toBe("0.3");
    expect(formatPoints(442)).toBe("442");
  });
});

describe("chart scale", () => {
  it.each([
    [442, [0, 200, 400, 600]],
    [94, [0, 50, 100]],
    [400, [0, 100, 200, 300, 400]],
    [0, [0, 0.5, 1]],
  ])("AC-FONE-040 covers %i points with round values", (max, ticks) => {
    expect(axisTicks(max)).toEqual(ticks);
  });

  it("AC-FONE-042 separates labels that would overlap, in order and inside the chart", () => {
    expect(spreadLabels([10, 50, 12], 7)).toEqual([10, 50, 17]);
    expect(spreadLabels([98, 99, 100], 7)).toEqual([86, 93, 100]);
  });
});

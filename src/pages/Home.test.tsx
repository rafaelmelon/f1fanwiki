import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Home from "./Home";
import { invalidateCache } from "../lib/api";

const antonelli = {
  position: "1",
  points: "442",
  wins: "10",
  Driver: { driverId: "antonelli", givenName: "Andrea Kimi", familyName: "Antonelli" },
  Constructors: [],
};

function tables(url: string) {
  const hasData = url.includes("/2026/driverStandings");
  if (url.includes("driverStandings")) {
    return {
      StandingsTable: { StandingsLists: hasData ? [{ DriverStandings: [antonelli] }] : [] },
    };
  }
  if (url.includes("constructorStandings")) return { StandingsTable: { StandingsLists: [] } };
  return { RaceTable: { Races: [] } };
}

describe("Home", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    invalidateCache("/");
  });

  it("AC-FONE-003 shows and links last season's standings in January", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-02T12:00:00Z"), toFake: ["Date"] });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => ({
        ok: true,
        status: 200,
        json: async () => ({ MRData: { total: "1", ...tables(url) } }),
      }))
    );

    render(<Home />, { wrapper: MemoryRouter });

    // Six requests: the last ones wait a second to respect the API's rate limit.
    expect(
      await screen.findByText("Andrea Kimi Antonelli", {}, { timeout: 3000 })
    ).toBeInTheDocument();
    expect(screen.getByText("2026 Season")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "View all" })[0]).toHaveAttribute(
      "href",
      "/season/2026"
    );
  });
});

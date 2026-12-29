import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Circuit from "./Circuit";
import Constructor from "./Constructor";
import { ConstructorStandingsTable, DriverStandingsTable } from "@/components/StandingsTable";
import { ResultsTable } from "@/components/race/ResultTables";
import { invalidateCache } from "@/lib/fetch-api";
import type { ConstructorStanding, DriverStanding, RaceResult } from "@/lib/types";

const ferrari = { constructorId: "ferrari", name: "Ferrari", nationality: "Italian", url: "" };
const person = (driverId: string, givenName: string, familyName: string) => ({
  driverId,
  givenName,
  familyName,
});
const fangio = person("fangio", "Juan", "Fangio");
const musso = person("musso", "Luigi", "Musso");
const moss = person("moss", "Stirling", "Moss");
const race = (season: string, round: string, ...drivers: object[]) => ({
  season,
  round,
  raceName: "Test Grand Prix",
  Results: drivers.map((Driver) => ({ position: "1", Driver, Constructor: ferrari })),
});

/** 1956 was won by two drivers who shared the car. */
const wins = [race("1955", "3", fangio), race("1956", "1", musso, fangio), race("1957", "2", moss)];

let answers: Record<string, object>;

beforeEach(() => {
  answers = {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const path = new URL(url, "https://site.test").searchParams.get("path");
      const data = path && answers[path];
      if (!data) return { ok: false, status: 500 };
      return { ok: true, status: 200, json: async () => ({ MRData: { total: "1", ...data } }) };
    })
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  invalidateCache("/");
});

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="constructor/:constructorId" element={<Constructor />} />
        <Route path="circuit/:circuitId" element={<Circuit />} />
      </Routes>
    </MemoryRouter>
  );
}

const card = (label: string) => screen.getByText(label).parentElement!;
const races = (list: { Results: object[] }[], total = list.flatMap((r) => r.Results).length) => ({
  total: `${total}`,
  RaceTable: { Races: list },
});

function ferrariAnswers(id = "ferrari") {
  answers[`/constructors/${id}.json`] = { ConstructorTable: { Constructors: [ferrari] } };
  answers[`/constructors/${id}/seasons.json`] = {
    SeasonTable: { Seasons: [{ season: "1961" }, { season: "2026" }] },
  };
  answers[`/current/constructors/${id}/drivers.json`] = { DriverTable: { Drivers: [moss] } };
  answers[`/constructors/${id}/results/1.json`] = races(wins, 251); // the API sends the first page
  answers[`/constructors/${id}/results/2.json`] = races([race("1958", "1", moss)]);
  answers[`/constructors/${id}/results/3.json`] = races([]);
  answers[`/constructors/${id}/grid/1/results.json`] = races([race("1958", "1", moss)]);
}

describe("constructor page", () => {
  it("AC-FONE-030 shows figures, titles, drivers and seasons, counting a shared win once", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-29T12:00:00Z"), toFake: ["Date"] });
    ferrariAnswers();
    open("/constructor/ferrari");

    expect(await screen.findByRole("heading", { name: "Ferrari" })).toBeInTheDocument();
    expect(await within(card("Wins")).findByText("250")).toBeInTheDocument();
    expect(card("Podiums")).toHaveTextContent("251");
    expect(card("Poles")).toHaveTextContent("1");
    expect(card("Titles")).toHaveTextContent("16");
    expect(screen.getByRole("link", { name: "Stirling Moss" })).toHaveAttribute(
      "href",
      "/driver/moss"
    );
    expect(screen.getByRole("link", { name: "1961" })).toHaveAttribute("href", "/season/1961");
  });

  it("AC-FONE-034 says when the constructor does not exist", async () => {
    ferrariAnswers("nobody");
    answers["/constructors/nobody.json"] = { ConstructorTable: { Constructors: [] } };
    open("/constructor/nobody");

    expect(await screen.findByText("Constructor not found.")).toBeInTheDocument();
  });

  it("AC-FONE-034 shows an error when the request fails", async () => {
    open("/constructor/ferrari");

    expect(await screen.findByRole("alert")).toHaveTextContent("API error: 500");
    expect(screen.queryByText("Constructor not found.")).toBeNull();
  });
});

describe("circuit page", () => {
  const place = { locality: "Monza", country: "Italy" };

  it("AC-FONE-031 lists every winner, newest first, and who has won most", async () => {
    answers["/circuits/monza.json"] = {
      CircuitTable: { Circuits: [{ circuitId: "monza", circuitName: "Monza", url: "", Location: place }] },
    };
    answers["/circuits/monza/results/1.json"] = races(wins);
    open("/circuit/monza");

    expect(await screen.findByRole("heading", { name: "Monza" })).toBeInTheDocument();
    expect(card("Races")).toHaveTextContent("3");
    const rankings = screen.getAllByRole("list").map((list) =>
      within(list).getAllByRole("listitem").map((item) => item.textContent)
    );
    expect(rankings).toEqual([["Juan Fangio2", "Luigi Musso1", "Stirling Moss1"], ["Ferrari3"]]);

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("cell")[0].textContent)).toEqual([
      "1957",
      "1956",
      "1955",
    ]);
    expect(rows[1]).toHaveTextContent("Luigi MussoJuan Fangio");
    expect(within(rows[1]).getAllByRole("link")[0]).toHaveAttribute(
      "href",
      "/season/1956/race/1"
    );
  });

  it("AC-FONE-031 says how many more are tied with the last one shown", async () => {
    const winners = ["a", "b", "c", "d", "e", "f", "g"].map((id) => person(id, id, "Driver"));
    answers["/circuits/monza.json"] = {
      CircuitTable: { Circuits: [{ circuitId: "monza", circuitName: "Monza", url: "", Location: place }] },
    };
    answers["/circuits/monza/results/1.json"] = races(
      winners.map((d, i) => race(`${1950 + i}`, "1", d))
    );
    open("/circuit/monza");

    expect(await screen.findByText("and 2 more with 1 win")).toBeInTheDocument();
  });

  it("AC-FONE-034 says when the circuit does not exist", async () => {
    answers["/circuits/nowhere.json"] = { CircuitTable: { Circuits: [] } };
    answers["/circuits/nowhere/results/1.json"] = races([]);
    open("/circuit/nowhere");

    expect(await screen.findByText("Circuit not found.")).toBeInTheDocument();
  });
});

describe("links to constructors", () => {
  const standing = { position: "1", points: "1", wins: "0" };
  const result = { ...standing, positionText: "1", Driver: moss, Constructor: ferrari };

  it.each([
    [
      "constructor standings",
      <ConstructorStandingsTable
        standings={[{ ...standing, Constructor: ferrari } as ConstructorStanding]}
      />,
    ],
    [
      "driver standings",
      <DriverStandingsTable
        standings={[{ ...standing, Driver: moss, Constructors: [ferrari] } as unknown as DriverStanding]}
      />,
    ],
    ["race results", <ResultsTable results={[result as unknown as RaceResult]} />],
  ])("AC-FONE-032 links from %s", (_, table) => {
    render(table, { wrapper: MemoryRouter });

    expect(screen.getByRole("link", { name: "Ferrari" })).toHaveAttribute(
      "href",
      "/constructor/ferrari"
    );
  });
});

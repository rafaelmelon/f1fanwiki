import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Race from "./Race";
import * as api from "@/lib/api";
import type { QualifyingResult, Race as RaceType, RaceResult, RaceWithResults } from "@/lib/types";

vi.mock("@/lib/api");

const Driver = { driverId: "norris", givenName: "Lando", familyName: "Norris" };
const Constructor = { constructorId: "mclaren", name: "McLaren" };

const race = {
  season: "2026",
  round: "1",
  raceName: "Test Grand Prix",
  date: "2026-03-08",
  time: "04:00:00Z",
  Qualifying: { date: "2026-03-07", time: "05:00:00Z" },
  Circuit: { circuitName: "Track", Location: { locality: "City", country: "Land" } },
} as unknown as RaceType;

const result = {
  position: "1",
  positionText: "R",
  points: "0",
  grid: "3",
  laps: "10",
  status: "Engine",
  Driver,
  Constructor,
} as unknown as RaceResult;

const qualifying = { position: "3", Q1: "1:20.0", Driver, Constructor } as unknown as QualifyingResult;

function renderRace() {
  render(
    <MemoryRouter initialEntries={["/season/2026/race/1"]}>
      <Routes>
        <Route path="season/:year/race/:round" element={<Race />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Race", () => {
  beforeEach(() => {
    vi.mocked(api.getRace).mockResolvedValue(race);
    vi.mocked(api.getRaceResults).mockResolvedValue({
      ...race,
      Results: [result],
    } as RaceWithResults);
    vi.mocked(api.getQualifyingResults).mockResolvedValue([qualifying]);
    vi.mocked(api.getSprintResults).mockResolvedValue([]);
    vi.mocked(api.getPitStops).mockResolvedValue([
      { driverId: "norris", stop: "1", lap: "9", time: "", duration: "2.5" },
    ]);
  });

  afterEach(cleanup);

  it("AC-FONE-012 moves between tabs with the arrow keys", async () => {
    const user = userEvent.setup();
    renderRace();

    const raceTab = await screen.findByRole("tab", { name: "Race", selected: true });
    await user.click(raceTab);
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "Qualifying", selected: true })).toHaveFocus();
    expect(within(screen.getByRole("tabpanel")).getByText("1:20.0")).toBeInTheDocument();
  });

  it("AC-FONE-011 opens a session's results from the schedule", async () => {
    const user = userEvent.setup();
    renderRace();

    await user.click(await screen.findByRole("tab", { name: "Schedule" }));
    await user.click(screen.getByRole("button", { name: /Qualifying/ }));

    expect(screen.getByRole("tab", { name: "Qualifying", selected: true })).toBeInTheDocument();
  });

  it("AC-FONE-011 marks a retirement and hides tabs without data", async () => {
    renderRace();

    expect(await screen.findByText("RET")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Sprint" })).toBeNull();
  });

  it("AC-FONE-011 shows the driver's name in pit stops, not the internal id", async () => {
    const user = userEvent.setup();
    renderRace();

    await user.click(await screen.findByRole("tab", { name: "Pit Stops" }));

    expect(screen.getByRole("link", { name: "Lando Norris" })).toBeInTheDocument();
  });

  it("AC-FONE-011 opens on the schedule when nothing is published", async () => {
    vi.mocked(api.getRaceResults).mockResolvedValue(null);
    vi.mocked(api.getQualifyingResults).mockResolvedValue([]);
    vi.mocked(api.getPitStops).mockResolvedValue([]);
    renderRace();

    expect(await screen.findByRole("heading", { name: "Weekend Schedule" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(1);
  });
});
